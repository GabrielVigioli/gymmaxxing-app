// Teste rápido de conversão de unidades: node scripts/check-units.mjs
import assert from "node:assert/strict";
import {
  cmToFeetInches,
  feetInchesToCm,
  formatHeight,
  formatWeight,
  fromDisplayWeight,
  toDisplayWeight,
  metersToDisplay,
  displayToMeters,
} from "../src/utils/units.ts";

// Métrico: arredonda em 0,1; imperial: libras inteiras
assert.equal(toDisplayWeight(82.46, "metric"), 82.5);
assert.equal(toDisplayWeight(100, "imperial"), 220);
assert.equal(formatWeight(60, "imperial"), "132 lbs");
assert.equal(formatWeight(60, "metric"), "60 kg");

// Ida e volta não pode deslocar o peso salvo (sempre em kg no banco)
assert.equal(fromDisplayWeight(80, "metric"), 80);
assert.ok(Math.abs(fromDisplayWeight(225, "imperial") - 102.0582) < 1e-3);

// Altura
assert.deepEqual(cmToFeetInches(180), { feet: 5, inches: 11 });
assert.equal(formatHeight(180, "imperial"), `5'11"`);
assert.equal(formatHeight(180, "metric"), "180 cm");
assert.ok(Math.abs(feetInchesToCm(6, 0) - 182.88) < 1e-9);

// Distância
assert.equal(metersToDisplay(5000, "metric"), 5);
assert.equal(metersToDisplay(1609.344, "imperial"), 1);
assert.ok(Math.abs(displayToMeters(1, "imperial") - 1609.344) < 1e-9);

console.log("units: ok");
