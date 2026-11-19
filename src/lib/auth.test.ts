import { createSessionFromUrl } from "@/lib/auth";
import { supabase } from "@/test/supabaseMock";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.mock("expo-web-browser", () => ({ maybeCompleteAuthSession: jest.fn() }));
jest.mock("expo-linking", () => ({ createURL: (path: string) => `gymmaxxing://${path}` }));

// Link de volta do login (Google ou confirmação de email)
describe("createSessionFromUrl", () => {
  test("troca o code PKCE da query pela sessão", async () => {
    expect(await createSessionFromUrl("gymmaxxing://auth-callback?code=abc123")).toBe(true);
    expect(supabase.auth.exchangeCodeForSession).toHaveBeenCalledWith("abc123");
  });

  test("lê parâmetros também do fragmento (#)", async () => {
    await createSessionFromUrl("gymmaxxing://auth-callback#code=xyz");
    expect(supabase.auth.exchangeCodeForSession).toHaveBeenCalledWith("xyz");
  });

  test("erro no link lança a descrição decodificada", async () => {
    await expect(
      createSessionFromUrl(
        "gymmaxxing://auth-callback#error=access_denied&error_description=Email+link+is%20invalid",
      ),
    ).rejects.toThrow("Email link is invalid");
  });

  test("erro sem descrição lança o código", async () => {
    await expect(createSessionFromUrl("x://cb?error=server_error")).rejects.toThrow("server_error");
  });

  test("tokens crus no link são ignorados (login CSRF)", async () => {
    expect(
      await createSessionFromUrl("x://cb#access_token=evil&refresh_token=evil"),
    ).toBe(false);
    expect(supabase.auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });

  test("link sem parâmetros não cria sessão", async () => {
    expect(await createSessionFromUrl("gymmaxxing://auth-callback")).toBe(false);
  });

  test("code recusado pelo servidor lança", async () => {
    supabase.auth.exchangeCodeForSession.mockResolvedValueOnce({
      data: null,
      error: new Error("invalid grant"),
    });
    await expect(createSessionFromUrl("x://cb?code=old")).rejects.toThrow("invalid grant");
  });
});
