jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.mock("expo-notifications", () => ({
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(async () => ({ granted: false })),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: "ExponentPushToken[abc]" })),
  clearLastNotificationResponse: jest.fn(),
  AndroidImportance: { HIGH: 4 },
}));
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.spyOn(console, "log").mockImplementation(() => {});

// Token registrado e última notificação aberta ficam no módulo: cópia nova por teste
let lib: typeof import("@/lib/pushNotifications");
let Notifications: jest.Mocked<typeof import("expo-notifications")>;
let router: { push: jest.Mock };
let supabase: typeof import("@/test/supabaseMock").supabase;

beforeEach(() => {
  jest.resetModules();
  Notifications = require("expo-notifications");
  router = require("expo-router").router;
  supabase = require("@/test/supabaseMock").supabase;
  lib = require("@/lib/pushNotifications");
  Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true } as any);
});

describe("registerPush", () => {
  test("registra o token do aparelho com o idioma", async () => {
    await lib.registerPush();
    expect(supabase.rpc).toHaveBeenCalledWith("register_push_token", {
      p_token: "ExponentPushToken[abc]",
      p_locale: require("@/i18n").getLanguage(),
    });
  });

  test("sem permissão não pede token", async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false } as any);
    await lib.registerPush();
    expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  test("falha do FCM não lança (app segue sem push)", async () => {
    Notifications.getExpoPushTokenAsync.mockRejectedValueOnce(new Error("no FCM"));
    await expect(lib.registerPush()).resolves.toBeUndefined();
  });
});

describe("unregisterPush", () => {
  test("sem registro não chama o servidor", async () => {
    await lib.unregisterPush();
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  test("remove o token registrado uma vez só", async () => {
    await lib.registerPush();
    await lib.unregisterPush();
    await lib.unregisterPush();
    expect(supabase.rpc).toHaveBeenLastCalledWith("unregister_push_token", {
      p_token: "ExponentPushToken[abc]",
    });
    expect(supabase.rpc).toHaveBeenCalledTimes(2);
  });

  test("registro recusado pelo servidor não deixa token para remover", async () => {
    supabase.rpc.mockResolvedValueOnce({ data: null, error: { message: "boom" } });
    await lib.registerPush();
    await lib.unregisterPush();
    expect(supabase.rpc).toHaveBeenCalledTimes(1);
  });
});

describe("openFromNotification", () => {
  const response = (url: unknown, identifier = "n1") =>
    ({ notification: { request: { identifier, content: { data: { url } } } } }) as any;

  test.each(["/Friends", "/FriendProfile?id=u2", "/SessionDetail?id=s1", "/Challenge?id=c1", "/Workout"])(
    "abre a rota permitida %p",
    (url) => {
      lib.openFromNotification(response(url));
      expect(router.push).toHaveBeenCalledWith(url);
    },
  );

  test.each(["/Settings", "/FriendsEvil", "https://evil.com", "//Friends"])(
    "ignora a url fora da lista %p",
    (url) => {
      lib.openFromNotification(response(url));
      expect(router.push).not.toHaveBeenCalled();
    },
  );

  test("a mesma notificação abre uma vez só", () => {
    lib.openFromNotification(response("/Friends"));
    lib.openFromNotification(response("/Friends"));
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  test("sem resposta ou url não-texto não faz nada", () => {
    lib.openFromNotification(null);
    lib.openFromNotification(response(42));
    expect(router.push).not.toHaveBeenCalled();
  });
});
