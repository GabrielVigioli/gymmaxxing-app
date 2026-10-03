export type UnitSystem = "metric" | "imperial";

export const KG_PER_LB = 0.45359237;
export const CM_PER_INCH = 2.54;

export const kgToLbs = (kg: number) => kg / KG_PER_LB;
export const lbsToKg = (lbs: number) => lbs * KG_PER_LB;

export const weightUnit = (system: UnitSystem) =>
  system === "imperial" ? "lbs" : "kg";

export const weightStep = (system: UnitSystem) =>
  system === "imperial" ? KG_PER_LB : 1;

export const toDisplayWeight = (kg: number, system: UnitSystem) =>
  system === "imperial" ?
    Math.round(kgToLbs(kg))
  : Math.round(kg * 10) / 10;

export const fromDisplayWeight = (value: number, system: UnitSystem) =>
  system === "imperial" ? lbsToKg(value) : value;

export const formatWeight = (kg: number, system: UnitSystem) =>
  `${toDisplayWeight(kg, system)} ${weightUnit(system)}`;

export const formatVolume = (kg: number, system: UnitSystem) => {
  const value = system === "imperial" ? kgToLbs(kg) : kg;
  return `${Math.round(value).toLocaleString()} ${weightUnit(system)}`;
};

export const cmToFeetInches = (cm: number) => {
  const totalInches = Math.round(cm / CM_PER_INCH);
  return { feet: Math.floor(totalInches / 12), inches: totalInches % 12 };
};

export const feetInchesToCm = (feet: number, inches: number) =>
  (feet * 12 + inches) * CM_PER_INCH;

export const formatHeight = (cm: number, system: UnitSystem) => {
  if (system === "metric") return `${Math.round(cm)} cm`;
  const { feet, inches } = cmToFeetInches(cm);
  return `${feet}'${inches}"`;
};

export const KM_PER_MILE = 1.609344;

export const distanceUnit = (system: UnitSystem) =>
  system === "imperial" ? "mi" : "km";

export const metersToDisplay = (m: number, system: UnitSystem) =>
  Math.round((m / 1000 / (system === "imperial" ? KM_PER_MILE : 1)) * 100) / 100;

export const displayToMeters = (value: number, system: UnitSystem) =>
  value * 1000 * (system === "imperial" ? KM_PER_MILE : 1);
