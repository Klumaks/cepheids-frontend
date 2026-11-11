import type {
  CepheidCalibrationRange,
  SpectralClass,
} from "../types/spectralClass.ts";
export const CEPHEID_COEFFICIENTS = [
  { title: "Наклон a", field: "pl_slope", min: "min_slope", max: "max_slope" },
  { title: "Свободный член b", field: "pl_intercept", min: "min_b", max: "max_b" },
] as const;

export function cepheidBounds(classes: SpectralClass[]): Partial<CepheidCalibrationRange> {
  const bounds: Partial<CepheidCalibrationRange> = {};
  for (const { field, min, max } of CEPHEID_COEFFICIENTS) {
    for (const entry of classes) {
      const value = entry[field];
      if (value === null) continue;
      bounds[min] = Math.min(bounds[min] ?? value, value);
      bounds[max] = Math.max(bounds[max] ?? value, value);
    }
  }
  return bounds;
}

export function fitCepheidRange(
  range: Partial<CepheidCalibrationRange> | null,
  bounds: Partial<CepheidCalibrationRange>,
): Partial<CepheidCalibrationRange> {
  const fitted: Partial<CepheidCalibrationRange> = {};
  for (const { min, max } of CEPHEID_COEFFICIENTS) {
    const lower = bounds[min];
    const upper = bounds[max];
    if (lower === undefined || upper === undefined) continue;
    const clamp = (value: number) => Math.min(upper, Math.max(lower, value));
    fitted[min] = clamp(range?.[min] ?? lower);
    fitted[max] = clamp(range?.[max] ?? upper);
  }
  return fitted;
}

export function cepheidRangeError(range: Partial<CepheidCalibrationRange>): string {
  if (range.min_slope !== undefined && range.max_slope !== undefined && range.min_slope > range.max_slope)
    return "Минимальный наклон a не должен превышать максимальный.";
  if (range.min_b !== undefined && range.max_b !== undefined && range.min_b > range.max_b)
    return "Минимальный свободный член b не должен превышать максимальный.";
  return "";
}
export function filterCepheidClasses(
  classes: SpectralClass[],
  range: Partial<CepheidCalibrationRange> | null,
): SpectralClass[] {
  if (!range) return classes;
  return classes.filter((entry) => CEPHEID_COEFFICIENTS.every(({ field, min, max }) => {
    const lower = range[min];
    const upper = range[max];
    if (lower === undefined && upper === undefined) return true;
    const value = entry[field];
    return value !== null && (lower === undefined || value >= lower) &&
      (upper === undefined || value <= upper);
  }));
}

export function nextCepheidClass(
  classes: SpectralClass[],
  currentID: number,
): SpectralClass | undefined {
  if (!classes.length) return undefined;
  const index = classes.findIndex((c) => c.id === currentID);
  return classes[(index + 1) % classes.length];
}
