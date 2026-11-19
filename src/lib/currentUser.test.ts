import { getCurrentUser } from "@/lib/currentUser";
import { signIn, supabase } from "@/test/supabaseMock";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));

describe("getCurrentUser", () => {
  test("lê a sessão do aparelho, sem chamada de rede (funciona offline)", async () => {
    signIn("user-9");
    expect((await getCurrentUser())?.id).toBe("user-9");
    expect(supabase.auth.getUser).not.toHaveBeenCalled();
  });

  test("sem sessão devolve null", async () => {
    expect(await getCurrentUser()).toBeNull();
  });
});
