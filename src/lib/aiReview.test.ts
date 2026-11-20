import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";
import {
  askAiReview,
  fetchAiMessages,
  fetchChatUsage,
  generateAiReview,
} from "@/lib/aiReview";
import { mockTable, supabase } from "@/test/supabaseMock";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.spyOn(console, "log").mockImplementation(() => {});

const invoke = supabase.functions.invoke as jest.Mock;
const httpError = (status: number, body: unknown) =>
  new FunctionsHttpError(new Response(JSON.stringify(body), { status }));

test("pergunta manda o modelo e devolve pergunta e resposta", async () => {
  invoke.mockResolvedValue({
    data: {
      messages: [
        {
          id: "m1",
          role: "user",
          content: "E o supino?",
          created_at: "2026-11-19T10:00:00Z",
        },
        {
          id: "m2",
          role: "assistant",
          content: "Suba 2,5 kg.",
          created_at: "2026-11-19T10:00:01Z",
        },
      ],
    },
    error: null,
  });

  const result = await askAiReview("r-1", "E o supino?", "haiku", "pt-BR");

  expect(invoke.mock.calls[0][1].body).toMatchObject({
    action: "chat",
    reviewId: "r-1",
    question: "E o supino?",
    model: "haiku",
    language: "pt-BR",
  });
  expect(result).toEqual({
    messages: [
      {
        id: "m1",
        role: "user",
        content: "E o supino?",
        createdAt: "2026-11-19T10:00:00Z",
      },
      {
        id: "m2",
        role: "assistant",
        content: "Suba 2,5 kg.",
        createdAt: "2026-11-19T10:00:01Z",
      },
    ],
  });
});

test("erros da função viram códigos da tela", async () => {
  invoke.mockResolvedValueOnce({
    data: null,
    error: httpError(429, { error: "chat_limit" }),
  });
  expect(await askAiReview("r-1", "oi", "opus", "en")).toEqual({
    error: "chat_limit",
  });

  invoke.mockResolvedValueOnce({
    data: null,
    error: httpError(503, { error: "ai_busy" }),
  });
  expect(await askAiReview("r-1", "oi", "opus", "en")).toEqual({
    error: "busy",
  });

  invoke.mockResolvedValueOnce({
    data: null,
    error: new FunctionsFetchError("sem rede"),
  });
  expect(await askAiReview("r-1", "oi", "opus", "en")).toEqual({
    error: "offline",
  });
});

test("histórico e uso do dia", async () => {
  mockTable(
    "ai_messages",
    { data: [{ id: "m1", role: "user", content: "oi", created_at: "x" }] },
    { error: { message: "offline" } },
  );
  expect(await fetchAiMessages("r-1")).toEqual([
    { id: "m1", role: "user", content: "oi", createdAt: "x" },
  ]);
  expect(await fetchAiMessages("r-1")).toBeNull();

  mockTable("ai_chat_usage", {
    data: [
      { model: "opus", count: 2 },
      { model: "x", count: 9 },
    ],
  });
  expect(await fetchChatUsage()).toEqual({ opus: 2, sonnet: 0, haiku: 0 });
});

// Linha de ai_reviews como o banco devolve
const reviewRow = (id: string) => ({
  id,
  created_at: "2026-11-20T00:10:22Z",
  language: "pt-BR",
  included_photos: false,
  period_days: 30,
  content: "Análise",
  model: "claude-opus-5-5",
  structured: null,
});

test("conexão cai depois de muito tempo: acha a análise que o servidor salvou", async () => {
  const now = jest
    .spyOn(Date, "now")
    .mockReturnValueOnce(0)
    .mockReturnValue(100_000);
  mockTable(
    "ai_reviews",
    { data: [reviewRow("antiga")] },
    { data: [reviewRow("nova"), reviewRow("antiga")] },
  );
  mockTable("custom_exercises", { data: [] });
  invoke.mockResolvedValueOnce({
    data: null,
    error: new FunctionsFetchError("caiu"),
  });

  const result = await generateAiReview("pt-BR", [], 30);
  expect(result).toEqual({ review: expect.objectContaining({ id: "nova" }) });
  now.mockRestore();
});

test("sem rede desde o início: mostra offline na hora, sem procurar", async () => {
  const now = jest.spyOn(Date, "now").mockReturnValue(0);
  mockTable("ai_reviews", { data: [reviewRow("antiga")] });
  mockTable("custom_exercises", { data: [] });
  invoke.mockResolvedValueOnce({
    data: null,
    error: new FunctionsFetchError("sem rede"),
  });

  expect(await generateAiReview("pt-BR", [], 30)).toEqual({ error: "offline" });
  now.mockRestore();
});
