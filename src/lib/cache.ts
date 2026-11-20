import AsyncStorage from "@react-native-async-storage/async-storage";

// Cache das leituras para usar o app sem internet: rede primeiro; deu certo,
// guarda a resposta no aparelho; falhou, devolve a última guardada.
// Chave por usuário para uma conta nunca ver os dados de outra
const PREFIX = "cache:";

export const cacheKey = (userId: string, name: string) =>
  `${PREFIX}${userId}:${name}`;

// fromCache = veio do aparelho (sem rede); a tela mostra o aviso de offline
export type Cached<T> = { data: T; fromCache: boolean };

export async function readCache<T>(
  userId: string,
  name: string,
): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(userId, name));
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch (error) {
    console.log("Erro ao ler cache:", error);
    return null;
  }
}

export async function writeCache(userId: string, name: string, data: unknown) {
  try {
    await AsyncStorage.setItem(cacheKey(userId, name), JSON.stringify(data));
  } catch (error) {
    // o Android limita cada item a ~2 MB; histórico enorme deixa de
    // ser guardado (só perde o offline). Se acontecer, guardar só os recentes
    console.log("Erro ao gravar cache:", error);
  }
}

// O fetcher precisa lançar erro quando falha (sem rede, erro do servidor).
// Sem rede e sem nada guardado, o erro sobe para a tela tratar
export async function cached<T>(
  userId: string,
  name: string,
  fetcher: () => Promise<T>,
): Promise<Cached<T>> {
  try {
    const data = await fetcher();
    await writeCache(userId, name, data);
    return { data, fromCache: false };
  } catch (error) {
    const saved = await readCache<T>(userId, name);
    if (saved === null) throw error;
    return { data: saved, fromCache: true };
  }
}

// As funções antigas devolvem null no erro; isso vira erro para o cached()
export function orThrow<T>(value: T | null): T {
  if (value === null) throw new Error("Falha ao buscar dados");
  return value;
}

// Treino e cardio em andamento não guardam de quem são: outra conta no mesmo
// aparelho poderia retomar e salvar como seu. A fila de envio fica (tem userId
// e só envia para a conta dona; apagar perderia treinos ainda não enviados)
const ACCOUNT_STATE = ["active-workout", "active-cardio", "active-cardio-track"];

// Logout e conta apagada: nada de dados da conta fica no aparelho
export async function clearCache() {
  try {
    const keys = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(
      keys.filter((key) => key.startsWith(PREFIX) || ACCOUNT_STATE.includes(key)),
    );
  } catch (error) {
    console.log("Erro ao limpar cache:", error);
  }
}
