// Cliente Supabase falso para os testes. Uso em cada arquivo:
//   jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
// Um mock do Supabase só prova o mapeamento e os ramos do cliente; RLS, RPCs
// e constraints do banco não são testados aqui.

type Result = { data?: unknown; error?: { message: string } | null };
type Call = [method: string, args: unknown[]];

const queues = new Map<string, Result[]>();
// Toda consulta feita com from(): tabela + cadeia de métodos chamados
export const queries: { table: string; calls: Call[] }[] = [];

// Próximas respostas de uma tabela, na ordem das consultas; sem resposta = { data: null, error: null }
export function mockTable(table: string, ...results: Result[]) {
  queues.set(table, [...(queues.get(table) ?? []), ...results]);
}

// Builder encadeável: qualquer método (select, eq, order, upsert...) devolve
// ele mesmo e o await entrega a próxima resposta da tabela
function queryBuilder(table: string) {
  const query = { table, calls: [] as Call[] };
  queries.push(query);
  const builder: object = new Proxy(
    {},
    {
      get(_, prop: string) {
        if (prop === "then") {
          const next = queues.get(table)?.shift() ?? {};
          const value = { data: next.data ?? null, error: next.error ?? null };
          return (resolve: any, reject: any) =>
            Promise.resolve(value).then(resolve, reject);
        }
        return (...args: unknown[]) => {
          query.calls.push([prop, args]);
          return builder;
        };
      },
    },
  );
  return builder;
}

// any: cada teste devolve o formato da sua RPC/consulta
const ok = (..._args: any[]): Promise<any> =>
  Promise.resolve({ data: null, error: null });
let currentSession: { user: { id: string; user_metadata: object } } | null = null;

export const supabase = {
  from: jest.fn(queryBuilder),
  rpc: jest.fn(ok),
  functions: { invoke: jest.fn(ok) },
  auth: {
    getSession: jest.fn(async () => ({
      data: { session: currentSession },
      error: null,
    })),
    getUser: jest.fn(async () => ({
      data: { user: currentSession?.user ?? null },
      error: null,
    })),
    onAuthStateChange: jest.fn((_listener: (event: string) => void) => ({
      data: { subscription: { unsubscribe: jest.fn() } },
    })),
    signInWithPassword: jest.fn(ok),
    signUp: jest.fn(ok),
    signOut: jest.fn(ok),
    resend: jest.fn(ok),
    exchangeCodeForSession: jest.fn(ok),
    signInWithOAuth: jest.fn(ok),
  },
};

// Sessão guardada no aparelho (null = deslogado)
export function signIn(id = "user-1", metadata: object = { name: "Ana" }) {
  currentSession = { user: { id, user_metadata: metadata } };
}

// Implementações padrão, restauradas antes de cada teste (mockResolvedValue de um
// teste não vaza para o próximo)
const mocks: jest.Mock[] = [
  supabase.from,
  supabase.rpc,
  supabase.functions.invoke,
  ...Object.values(supabase.auth),
];
const defaults = mocks.map((fn) => fn.getMockImplementation()!);

// Cada teste começa deslogado, sem respostas pendentes e com os mocks limpos.
// Carregado já dentro de um teste (depois de jest.resetModules) a cópia nasce
// limpa, e registrar hook ali é proibido
if (!expect.getState().currentTestName) beforeEach(() => {
  currentSession = null;
  queues.clear();
  queries.length = 0;
  mocks.forEach((fn, i) => fn.mockReset().mockImplementation(defaults[i]));
});
