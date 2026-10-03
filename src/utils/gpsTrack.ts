// Cálculo puro da trilha de GPS do cardio: distância, splits e ritmo. Sem imports,
// para rodar no app e no teste (scripts/check-gps-track.mjs)

export type GpsFix = {
  lat: number;
  lon: number;
  t: number; // ms (relógio do aparelho)
  accuracy: number | null; // metros
};

export type GpsTrack = {
  startedAt: number;
  splitMeters: number; // 1000 (km) ou 1609.344 (mi)
  maxSpeed: number; // m/s acima disso é salto de GPS
  distanceM: number;
  last: { lat: number; lon: number; t: number } | null;
  pausedSince: number | null;
  pausedTotalMs: number;
  // Distância acumulada nos últimos segundos, para o ritmo atual
  recent: { t: number; d: number }[];
  splits: number[]; // tempo em movimento (ms) de cada split completo
  lastSplitMovingMs: number;
  accuracy: number | null; // precisão do último fix recebido
  lastFixAt: number | null;
  // Trajeto para o mini mapa: um trecho por período sem pausa, pontos a cada ~10 m
  path?: [number, number][][];
};

export const MAX_ACCURACY_M = 25;
const MIN_STEP_M = 3;
const RECENT_WINDOW_MS = 60_000;
const PACE_WINDOW_MS = 30_000;
const STALE_MS = 15_000;
const PATH_STEP_M = 10;

export function createTrack(
  startedAt: number,
  splitMeters: number,
  maxSpeed: number,
): GpsTrack {
  return {
    startedAt,
    splitMeters,
    maxSpeed,
    distanceM: 0,
    last: null,
    pausedSince: null,
    pausedTotalMs: 0,
    recent: [],
    splits: [],
    lastSplitMovingMs: 0,
    accuracy: null,
    lastFixAt: null,
    path: [],
  };
}

const EARTH_RADIUS_M = 6_371_000;
const toRad = (deg: number) => (deg * Math.PI) / 180;

export function haversineM(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number },
) {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

// Tempo em movimento num instante (o relógio do treino desconta as pausas)
const movingMsAt = (track: GpsTrack, t: number) =>
  t - track.startedAt - track.pausedTotalMs;

// Aplica os fixes em ordem. Ignora: pausado, precisão ruim, tremida parado
// (passo menor que a incerteza) e saltos impossíveis para a modalidade
export function applyFixes(track: GpsTrack, fixes: GpsFix[]): GpsTrack {
  const next: GpsTrack = {
    ...track,
    recent: [...track.recent],
    splits: [...track.splits],
    path: [...(track.path ?? [])],
  };
  const path = next.path!;
  // Copia só o trecho que muda (os outros são reaproveitados)
  const appendToPath = (lat: number, lon: number, newSegment: boolean) => {
    if (newSegment || path.length === 0) {
      path.push([[lat, lon]]);
      return;
    }
    const segment = path[path.length - 1];
    const [prevLat, prevLon] = segment[segment.length - 1];
    if (haversineM({ lat: prevLat, lon: prevLon }, { lat, lon }) < PATH_STEP_M) return;
    path[path.length - 1] = [...segment, [lat, lon]];
  };

  for (const fix of [...fixes].sort((a, b) => a.t - b.t)) {
    next.accuracy = fix.accuracy;
    next.lastFixAt = fix.t;

    if (next.pausedSince !== null) continue;
    if (fix.t < next.startedAt) continue;
    if (fix.accuracy === null || fix.accuracy > MAX_ACCURACY_M) continue;

    if (!next.last) {
      next.last = { lat: fix.lat, lon: fix.lon, t: fix.t };
      next.recent.push({ t: fix.t, d: next.distanceM });
      appendToPath(fix.lat, fix.lon, true);
      continue;
    }

    const dtSec = (fix.t - next.last.t) / 1000;
    if (dtSec <= 0) continue;
    const step = haversineM(next.last, fix);
    // Mantém o último ponto: passos curtos vão somando até passar do limite
    if (step < Math.max(MIN_STEP_M, fix.accuracy * 0.4)) continue;
    if (step / dtSec > next.maxSpeed) continue;

    // Fecha os splits cruzados neste trecho, interpolando o instante
    while (next.distanceM + step >= (next.splits.length + 1) * next.splitMeters) {
      const boundary = (next.splits.length + 1) * next.splitMeters;
      const fraction = (boundary - next.distanceM) / step;
      const crossT = next.last.t + fraction * (fix.t - next.last.t);
      const moving = movingMsAt(next, crossT);
      next.splits.push(Math.max(0, moving - next.lastSplitMovingMs));
      next.lastSplitMovingMs = moving;
    }

    next.distanceM += step;
    next.last = { lat: fix.lat, lon: fix.lon, t: fix.t };
    next.recent.push({ t: fix.t, d: next.distanceM });
    appendToPath(fix.lat, fix.lon, false);
  }

  // Guarda só a janela recente (e um ponto antes dela, de referência)
  const cutoff = (next.recent[next.recent.length - 1]?.t ?? 0) - RECENT_WINDOW_MS;
  const firstInside = next.recent.findIndex((point) => point.t >= cutoff);
  if (firstInside > 1) next.recent = next.recent.slice(firstInside - 1);

  return next;
}

// Pausa zera o último ponto: ao retomar, o caminho feito parado não conta
export const pauseTrack = (track: GpsTrack, now: number): GpsTrack =>
  track.pausedSince !== null ? track : (
    { ...track, pausedSince: now, last: null, recent: [] }
  );

export const resumeTrack = (track: GpsTrack, now: number): GpsTrack =>
  track.pausedSince === null ? track : (
    {
      ...track,
      pausedTotalMs: track.pausedTotalMs + (now - track.pausedSince),
      pausedSince: null,
    }
  );

// Velocidade atual (m/s) nos últimos 30 s; null se parado ou sem sinal recente
export function currentSpeed(track: GpsTrack, now: number): number | null {
  const latest = track.recent[track.recent.length - 1];
  if (!latest || now - latest.t > STALE_MS) return null;
  const start =
    [...track.recent].reverse().find((p) => latest.t - p.t >= PACE_WINDOW_MS) ??
    track.recent[0];
  const dt = (latest.t - start.t) / 1000;
  const dd = latest.d - start.d;
  if (dt < 10 || dd < 15) return null;
  return dd / dt;
}

export type GpsSignal = "searching" | "weak" | "good";

export function gpsSignal(track: GpsTrack, now: number): GpsSignal {
  if (track.lastFixAt === null || now - track.lastFixAt > STALE_MS) {
    return "searching";
  }
  if (track.accuracy === null || track.accuracy > MAX_ACCURACY_M) return "weak";
  return "good";
}
