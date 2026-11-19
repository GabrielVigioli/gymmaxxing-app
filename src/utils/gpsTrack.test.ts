import {
  GpsFix,
  applyFixes,
  createTrack,
  currentSpeed,
  gpsSignal,
  haversineM,
  pauseTrack,
  resumeTrack,
} from "@/utils/gpsTrack";

// 1 grau de latitude ≈ 111.195 km
const METERS_PER_DEG = 111_195;
const fixAt = (
  meters: number,
  seconds: number,
  accuracy: number | null = 5,
): GpsFix => ({
  lat: meters / METERS_PER_DEG,
  lon: 0,
  t: seconds * 1000,
  accuracy,
});
const newTrack = () => createTrack(0, 1000, 10);

describe("haversineM", () => {
  test("1 grau de latitude ≈ 111 km", () => {
    expect(
      Math.abs(haversineM({ lat: 0, lon: 0 }, { lat: 1, lon: 0 }) - METERS_PER_DEG),
    ).toBeLessThan(5);
  });

  test("mesmo ponto: zero", () => {
    expect(haversineM({ lat: -23.5, lon: -46.6 }, { lat: -23.5, lon: -46.6 })).toBe(0);
  });
});

describe("applyFixes", () => {
  test("corrida reta: distância, splits, trajeto e ritmo", () => {
    // 3 m/s por 700 s (2,1 km), um fix por segundo
    const run = Array.from({ length: 701 }, (_, s) => fixAt(s * 3, s));
    const track = applyFixes(newTrack(), run);

    expect(Math.abs(track.distanceM - 2100)).toBeLessThan(2);
    expect(track.splits).toHaveLength(2);
    expect(Math.abs(track.splits[0] - 333_333)).toBeLessThan(1000);
    // Um trecho, um ponto a cada ~10 m (4 passos de 3 m)
    expect(track.path).toHaveLength(1);
    expect(Math.abs(track.path![0].length - 176)).toBeLessThanOrEqual(2);
    expect(Math.abs(currentSpeed(track, 700_000)! - 3)).toBeLessThan(0.05);
  });

  test("parado com GPS tremendo 2 m em volta do mesmo ponto não soma", () => {
    const jitter = Array.from({ length: 120 }, (_, s) => fixAt(s % 2 ? 2 : 0, s));
    expect(applyFixes(newTrack(), jitter).distanceM).toBe(0);
  });

  test("passos curtos acumulam até passar do mínimo", () => {
    // 2 m por fix: o terceiro fix já está a 4 m do último ponto aceito
    const track = applyFixes(newTrack(), [fixAt(0, 0), fixAt(2, 1), fixAt(4, 2)]);
    expect(track.distanceM).toBeCloseTo(4, 1);
  });

  test("precisão ruim e salto impossível são ignorados", () => {
    const track = applyFixes(newTrack(), [
      fixAt(0, 0),
      fixAt(50, 1, 80),
      fixAt(500, 2),
      fixAt(9, 3),
    ]);
    expect(Math.abs(track.distanceM - 9)).toBeLessThan(0.5);
  });

  test("fix sem precisão é ignorado, mas atualiza o sinal", () => {
    const track = applyFixes(newTrack(), [fixAt(0, 0, null)]);
    expect(track.last).toBeNull();
    expect(track.lastFixAt).toBe(0);
    expect(track.accuracy).toBeNull();
  });

  test("fix anterior ao início do treino é ignorado", () => {
    const track = applyFixes(createTrack(10_000, 1000, 10), [fixAt(0, 5)]);
    expect(track.last).toBeNull();
    expect(track.path).toEqual([]);
  });

  test("fixes fora de ordem são aplicados em ordem de tempo", () => {
    const track = applyFixes(newTrack(), [fixAt(60, 20), fixAt(0, 0), fixAt(30, 10)]);
    expect(track.distanceM).toBeCloseTo(60, 0);
  });

  test("fix repetido no mesmo instante não soma", () => {
    const track = applyFixes(newTrack(), [fixAt(0, 0), fixAt(50, 0)]);
    expect(track.distanceM).toBe(0);
  });

  test("não altera a trilha recebida", () => {
    const before = applyFixes(newTrack(), [fixAt(0, 0), fixAt(30, 10)]);
    const snapshot = JSON.parse(JSON.stringify(before));
    applyFixes(before, [fixAt(60, 20), fixAt(90, 30)]);
    expect(before).toEqual(snapshot);
  });

  test("lista vazia mantém a trilha", () => {
    const track = applyFixes(newTrack(), []);
    expect(track.distanceM).toBe(0);
    expect(track.lastFixAt).toBeNull();
  });

  test("guarda só a janela recente para o ritmo", () => {
    const run = Array.from({ length: 301 }, (_, s) => fixAt(s * 3, s));
    const track = applyFixes(newTrack(), run);
    const latest = track.recent[track.recent.length - 1].t;
    // Um ponto de referência antes da janela de 60 s, o resto dentro dela
    expect(track.recent[1].t).toBeGreaterThanOrEqual(latest - 60_000);
    expect(track.recent[0].t).toBeLessThan(latest - 60_000);
  });
});

describe("pausa", () => {
  test("deslocamento na pausa não conta e o tempo pausado sai do split", () => {
    let track = applyFixes(newTrack(), [fixAt(0, 0), fixAt(300, 100)]);
    track = pauseTrack(track, 100_000);
    track = applyFixes(track, [fixAt(800, 200)]);
    track = resumeTrack(track, 300_000);
    track = applyFixes(track, [fixAt(800, 300), fixAt(1600, 400)]);

    expect(Math.abs(track.distanceM - 1100)).toBeLessThan(2);
    expect(track.splits).toHaveLength(1);
    // Pausa abre outro trecho no trajeto
    expect(track.path).toHaveLength(2);
    // Cruza 1 km a 7/8 do último trecho: 100 s em movimento antes + 87,5 s
    expect(Math.abs(track.splits[0] - 187_500)).toBeLessThan(1000);
  });

  test("pausar duas vezes mantém o início da primeira pausa", () => {
    const paused = pauseTrack(newTrack(), 1000);
    expect(pauseTrack(paused, 5000)).toBe(paused);
  });

  test("retomar sem pausa não muda nada", () => {
    const track = newTrack();
    expect(resumeTrack(track, 5000)).toBe(track);
  });

  test("retomar soma o tempo pausado", () => {
    const track = resumeTrack(pauseTrack(newTrack(), 1000), 4000);
    expect(track.pausedTotalMs).toBe(3000);
    expect(track.pausedSince).toBeNull();
  });
});

describe("currentSpeed", () => {
  test("sem pontos: null", () => {
    expect(currentSpeed(newTrack(), 0)).toBeNull();
  });

  test("sem sinal recente: null", () => {
    const run = Array.from({ length: 101 }, (_, s) => fixAt(s * 3, s));
    const track = applyFixes(newTrack(), run);
    expect(currentSpeed(track, 100_000)).not.toBeNull();
    expect(currentSpeed(track, 100_000 + 15_001)).toBeNull();
  });

  test("pouco deslocamento conta como parado", () => {
    // 1 m/s por 12 s: só 12 m
    const walk = Array.from({ length: 4 }, (_, i) => fixAt(i * 4, i * 4));
    expect(currentSpeed(applyFixes(newTrack(), walk), 12_000)).toBeNull();
  });
});

describe("gpsSignal", () => {
  test("sem fix: procurando", () => {
    expect(gpsSignal(newTrack(), 0)).toBe("searching");
  });

  test("fix antigo: procurando", () => {
    const track = applyFixes(newTrack(), [fixAt(0, 0)]);
    expect(gpsSignal(track, 15_001)).toBe("searching");
  });

  test("precisão ruim ou ausente: fraco", () => {
    expect(gpsSignal(applyFixes(newTrack(), [fixAt(0, 0, 26)]), 0)).toBe("weak");
    expect(gpsSignal(applyFixes(newTrack(), [fixAt(0, 0, null)]), 0)).toBe("weak");
  });

  test("precisão no limite: bom", () => {
    expect(gpsSignal(applyFixes(newTrack(), [fixAt(0, 0, 25)]), 0)).toBe("good");
  });
});
