import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { GpsTrack, applyFixes, createTrack } from "@/utils/gpsTrack";
import { tr } from "@/i18n";

// Rastreio de GPS do cardio. Os pontos chegam numa task (também com a tela
// apagada, via serviço em primeiro plano) e só a trilha resumida fica guardada
// no aparelho; nada da localização vai para o servidor
export const GPS_TASK = "cardio-gps";
const STORAGE_KEY = "active-cardio-track";

// Task e tela leem e gravam a mesma trilha: uma fila evita perder uma pausa
// gravada no meio de um lote de pontos
let queue: Promise<unknown> = Promise.resolve();

function serialized<T>(work: () => Promise<T>): Promise<T> {
  const run = queue.then(work, work);
  queue = run.catch(() => undefined);
  return run;
}

export async function loadTrack(): Promise<GpsTrack | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GpsTrack) : null;
  } catch (error) {
    console.log("Erro ao ler trilha de GPS:", error);
    return null;
  }
}

async function saveTrack(track: GpsTrack) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(track));
  } catch (error) {
    console.log("Erro ao salvar trilha de GPS:", error);
  }
}

// Altera a trilha guardada; sem trilha (cardio já terminou) não faz nada
export const updateTrack = (change: (track: GpsTrack) => GpsTrack) =>
  serialized(async () => {
    const track = await loadTrack();
    if (!track) return null;
    const next = change(track);
    await saveTrack(next);
    return next;
  });

export const beginTrack = (startedAt: number, splitMeters: number, maxSpeed: number) =>
  serialized(() => saveTrack(createTrack(startedAt, splitMeters, maxSpeed)));

export const clearTrack = () =>
  serialized(async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.log("Erro ao limpar trilha de GPS:", error);
    }
  });

// Precisa ficar no escopo do módulo (importado pelo _layout) para existir
// quando o sistema entregar pontos com o app em segundo plano
TaskManager.defineTask<{ locations: Location.LocationObject[] }>(
  GPS_TASK,
  async ({ data, error }) => {
    if (error) {
      console.log("Erro na task de GPS:", error);
      return;
    }
    const fixes = (data?.locations ?? []).map((location) => ({
      lat: location.coords.latitude,
      lon: location.coords.longitude,
      t: location.timestamp,
      accuracy: location.coords.accuracy,
    }));
    if (fixes.length === 0) return;

    const updated = await updateTrack((track) => applyFixes(track, fixes));
    // Trilha apagada (salvou ou descartou) e o serviço ficou ligado: desliga
    if (!updated) stopGps();
  },
);

// Liga o GPS. Pede só a permissão "durante o uso": o serviço em primeiro plano
// mantém o rastreio com a tela apagada. false = sem permissão ou GPS desligado
export async function startGps(kindLabel: string): Promise<boolean> {
  try {
    if (!(await TaskManager.isAvailableAsync())) return false;
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return false;
    if (!(await Location.hasServicesEnabledAsync())) return false;
    if (await Location.hasStartedLocationUpdatesAsync(GPS_TASK)) return true;

    const text = tr().progress.cardio;
    await Location.startLocationUpdatesAsync(GPS_TASK, {
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: 1000,
      distanceInterval: 0,
      activityType: Location.ActivityType.Fitness,
      pausesUpdatesAutomatically: false,
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: text.notificationTitle(kindLabel),
        notificationBody: text.notificationBody,
        notificationColor: "#22c55e",
        killServiceOnDestroy: false,
      },
    });
    return true;
  } catch (error) {
    console.log("Erro ao ligar o GPS:", error);
    return false;
  }
}

export async function stopGps() {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(GPS_TASK)) {
      await Location.stopLocationUpdatesAsync(GPS_TASK);
    }
  } catch (error) {
    console.log("Erro ao desligar o GPS:", error);
  }
}
