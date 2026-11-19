import AsyncStorage from "@react-native-async-storage/async-storage";
import { getPostLoginRoute } from "@/lib/profile";
import { savePendingInvite } from "@/lib/social";
import { mockTable, signIn } from "@/test/supabaseMock";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.spyOn(console, "log").mockImplementation(() => {});

beforeEach(() => AsyncStorage.clear());

describe("getPostLoginRoute", () => {
  test("sem sessão vai para a Home", async () => {
    expect(await getPostLoginRoute()).toBe("/(tabs)/Home");
  });

  test("erro ao ler o perfil vai para a Home (não prende no onboarding)", async () => {
    signIn();
    mockTable("profiles", { error: { message: "offline" } });
    expect(await getPostLoginRoute()).toBe("/(tabs)/Home");
  });

  test("sem perfil vai para o Onboarding", async () => {
    signIn();
    mockTable("profiles", { data: null });
    expect(await getPostLoginRoute()).toBe("/Onboarding");
  });

  test("com perfil e sem convite vai para a Home", async () => {
    signIn();
    mockTable("profiles", { data: { user_id: "user-1" } });
    expect(await getPostLoginRoute()).toBe("/(tabs)/Home");
  });

  test("convite pendente volta para a tela do convite, codificado, uma vez só", async () => {
    signIn();
    await savePendingInvite("ana bia");
    mockTable("profiles", { data: { user_id: "user-1" } }, { data: { user_id: "user-1" } });

    expect(await getPostLoginRoute()).toBe("/invite/ana%20bia");
    expect(await getPostLoginRoute()).toBe("/(tabs)/Home");
  });

  test("sem perfil o convite fica guardado para depois do onboarding", async () => {
    signIn();
    await savePendingInvite("ana");
    mockTable("profiles", { data: null });

    expect(await getPostLoginRoute()).toBe("/Onboarding");
    expect(await AsyncStorage.getItem("pending_invite")).toBe("ana");
  });
});
