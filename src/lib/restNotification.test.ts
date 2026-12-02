import { tr } from "@/i18n";

jest.mock("expo-notifications", () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  setNotificationCategoryAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(async () => "notif-1"),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { TIME_INTERVAL: "timeInterval" },
}));
jest.spyOn(console, "log").mockImplementation(() => {});

// O módulo guarda estado (permissão já pedida, handler já registrado): cada
// teste carrega uma cópia nova
let lib: typeof import("@/lib/restNotification");
let Notifications: jest.Mocked<typeof import("expo-notifications")>;

beforeEach(() => {
  jest.resetModules();
  Notifications = require("expo-notifications");
  lib = require("@/lib/restNotification");
  Notifications.getPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true } as any);
  Notifications.requestPermissionsAsync.mockResolvedValue({ granted: false } as any);
});

describe("canNotify", () => {
  test("permissão já dada não pergunta de novo", async () => {
    expect(await lib.canNotify()).toBe(true);
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  test("pede uma vez só, mesmo se negar", async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true } as any);
    expect(await lib.canNotify()).toBe(false);
    expect(await lib.canNotify()).toBe(false);
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  test("não pergunta quando o sistema bloqueou", async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false } as any);
    expect(await lib.canNotify()).toBe(false);
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });
});

describe("scheduleRestEnd", () => {
  test("agenda com segundos arredondados no canal do descanso", async () => {
    expect(await lib.scheduleRestEnd(89.6, "Bench Press")).toBe("notif-1");
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith({
      content: { title: tr().stats.notification.restOver, body: "Bench Press", sound: true },
      trigger: { type: "timeInterval", seconds: 90, channelId: "rest-timer" },
    });
  });

  test("descanso menor que 1 s não agenda", async () => {
    expect(await lib.scheduleRestEnd(0.5, "x")).toBeNull();
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  test("sem permissão não agenda", async () => {
    Notifications.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false } as any);
    expect(await lib.scheduleRestEnd(60, "x")).toBeNull();
  });

  test("erro do sistema devolve null em vez de lançar", async () => {
    Notifications.scheduleNotificationAsync.mockRejectedValueOnce(new Error("x"));
    expect(await lib.scheduleRestEnd(60, "x")).toBeNull();
  });
});

test("cancelRestEnd ignora id nulo e cancela o id dado", () => {
  lib.cancelRestEnd(null);
  expect(Notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  lib.cancelRestEnd("notif-1");
  expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith("notif-1");
});

describe("setupRestNotifications", () => {
  const handle = (data: object) => {
    const { handleNotification } = Notifications.setNotificationHandler.mock.calls[0][0]!;
    return handleNotification({ request: { content: { data } } } as any);
  };

  test("registra o handler uma vez só", () => {
    lib.setupRestNotifications();
    lib.setupRestNotifications();
    expect(Notifications.setNotificationHandler).toHaveBeenCalledTimes(1);
  });

  test("push social (com url) aparece; aviso de descanso com o app aberto não", async () => {
    lib.setupRestNotifications();
    expect(await handle({ url: "/Friends" })).toMatchObject({ shouldShowBanner: true, shouldShowList: true });
    expect(await handle({})).toMatchObject({ shouldShowBanner: false, shouldShowList: false });
  });
});
