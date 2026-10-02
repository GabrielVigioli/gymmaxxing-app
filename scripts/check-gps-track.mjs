// Teste rápido da lógica de GPS do cardio: node scripts/check-gps-track.mjs
import assert from "node:assert/strict";
import {
  applyFixes,
  createTrack,
  currentSpeed,
  haversineM,
  pauseTrack,
  resumeTrack,
} from "../src/utils/gpsTrack.ts";

// 1 grau de latitude ≈ 111.195 km
const METERS_PER_DEG = 111_195;
const fixAt = (meters, seconds, accuracy = 5) => ({
  lat: meters / METERS_PER_DEG,
  lon: 0,
  t: seconds * 1000,
  accuracy,
});

assert.ok(Math.abs(haversineM({ lat: 0, lon: 0 }, { lat: 1, lon: 0 }) - METERS_PER_DEG) < 5);

// Corrida reta a 3 m/s por 700 s (2.1 km), um fix por segundo
const run = Array.from({ length: 701 }, (_, s) => fixAt(s * 3, s));
let track = applyFixes(createTrack(0, 1000, 10), run);
assert.ok(Math.abs(track.distanceM - 2100) < 2, `distância ${track.distanceM}`);
assert.equal(track.splits.length, 2);
// Trajeto: um trecho, um ponto a cada ~10 m (4 passos de 3 m)
assert.equal(track.path.length, 1);
assert.ok(Math.abs(track.path[0].length - 176) <= 2, `pontos ${track.path[0].length}`);
assert.ok(Math.abs(track.splits[0] - 333_333) < 1000, `split ${track.splits[0]}`);
assert.ok(Math.abs(currentSpeed(track, 700_000) - 3) < 0.05);
assert.equal(currentSpeed(track, 800_000), null, "sem sinal recente: sem ritmo");

// Parado com GPS tremendo 2 m em volta do mesmo ponto: não soma
const jitter = Array.from({ length: 120 }, (_, s) => fixAt(s % 2 ? 2 : 0, s));
track = applyFixes(createTrack(0, 1000, 10), jitter);
assert.equal(track.distanceM, 0);

// Precisão ruim e salto impossível são ignorados
track = applyFixes(createTrack(0, 1000, 10), [
  fixAt(0, 0),
  fixAt(50, 1, 80),
  fixAt(500, 2),
  fixAt(9, 3),
]);
assert.ok(Math.abs(track.distanceM - 9) < 0.5, `distância ${track.distanceM}`);

// Pausa: deslocamento durante a pausa não conta, e o tempo pausado sai do split
track = applyFixes(createTrack(0, 1000, 10), [fixAt(0, 0), fixAt(300, 100)]);
track = pauseTrack(track, 100_000);
track = applyFixes(track, [fixAt(800, 200)]);
track = resumeTrack(track, 300_000);
track = applyFixes(track, [fixAt(800, 300), fixAt(1600, 400)]);
assert.ok(Math.abs(track.distanceM - 1100) < 2, `distância ${track.distanceM}`);
assert.equal(track.splits.length, 1);
assert.equal(track.path.length, 2, "pausa abre outro trecho no trajeto");
// Cruza 1 km a 7/8 do último trecho: 100 s em movimento antes + 87,5 s
assert.ok(Math.abs(track.splits[0] - 187_500) < 1000, `split ${track.splits[0]}`);

console.log("gpsTrack ok");
