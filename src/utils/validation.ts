import type { UtilityRecordInput } from '../types/utility';

// Blueprint constraints synchronized with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  ID_MAX_LEN: 128,
  MONTH_LABEL_MIN: 3,
  MONTH_LABEL_MAX: 40,
  NOTE_MAX: 300,
  SOURCE_REF_MAX: 120,
  FACULTY_NAME_MIN: 1,
  FACULTY_NAME_MAX: 120,
  FISCAL_YEAR_MIN: 2500,
  FISCAL_YEAR_MAX: 2650,
  MAX_UNIT: 10_000_000,
  MAX_COST: 100_000_000,
  MAX_TOTAL_UNIT: 40_000_000,
  MAX_TOTAL_COST: 400_000_000,
  MAX_ELEC_BUDGET: 500_000_000,
  MAX_WATER_BUDGET: 100_000_000,
} as const;

export function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val) || Number.isNaN(val)) return min;
  return Math.min(Math.max(Math.round(val * 100) / 100, min), max);
}

export function sanitizeUtilityRecordInput(raw: UtilityRecordInput): UtilityRecordInput {
  const fiscalYear = Math.min(
    Math.max(Math.trunc(raw.fiscalYear), BLUEPRINT_LIMITS.FISCAL_YEAR_MIN),
    BLUEPRINT_LIMITS.FISCAL_YEAR_MAX
  );
  const monthIndex = Math.min(Math.max(Math.trunc(raw.monthIndex), 1), 12);
  const monthLabel = raw.monthLabel.trim().slice(0, BLUEPRINT_LIMITS.MONTH_LABEL_MAX);

  const mongkutUnits = clampNum(raw.mongkutUnits, 0, BLUEPRINT_LIMITS.MAX_UNIT);
  const mongkutCost = clampNum(raw.mongkutCost, 0, BLUEPRINT_LIMITS.MAX_COST);
  const bldg1Units = clampNum(raw.bldg1Units, 0, BLUEPRINT_LIMITS.MAX_UNIT);
  const bldg1Cost = clampNum(raw.bldg1Cost, 0, BLUEPRINT_LIMITS.MAX_COST);
  const bldg2Units = clampNum(raw.bldg2Units, 0, BLUEPRINT_LIMITS.MAX_UNIT);
  const bldg2Cost = clampNum(raw.bldg2Cost, 0, BLUEPRINT_LIMITS.MAX_COST);
  const renewableUnits = clampNum(raw.renewableUnits, 0, BLUEPRINT_LIMITS.MAX_UNIT);
  const renewableCost = clampNum(raw.renewableCost, 0, BLUEPRINT_LIMITS.MAX_COST);

  const computedTotalUnits = clampNum(
    mongkutUnits + bldg1Units + bldg2Units + renewableUnits,
    0,
    BLUEPRINT_LIMITS.MAX_TOTAL_UNIT
  );
  const computedTotalCost = clampNum(
    mongkutCost + bldg1Cost + bldg2Cost + renewableCost,
    0,
    BLUEPRINT_LIMITS.MAX_TOTAL_COST
  );

  const totalElecUnits = raw.totalElecUnits > 0
    ? clampNum(raw.totalElecUnits, 0, BLUEPRINT_LIMITS.MAX_TOTAL_UNIT)
    : computedTotalUnits;
  const totalElecCost = raw.totalElecCost > 0
    ? clampNum(raw.totalElecCost, 0, BLUEPRINT_LIMITS.MAX_TOTAL_COST)
    : computedTotalCost;

  const waterUnits = clampNum(raw.waterUnits, 0, BLUEPRINT_LIMITS.MAX_UNIT);
  const waterCost = clampNum(raw.waterCost, 0, BLUEPRINT_LIMITS.MAX_COST);

  return {
    fiscalYear,
    monthIndex,
    monthLabel: monthLabel.length >= BLUEPRINT_LIMITS.MONTH_LABEL_MIN ? monthLabel : `เดือนที่ ${monthIndex} ${fiscalYear}`,
    mongkutUnits,
    mongkutCost,
    bldg1Units,
    bldg1Cost,
    bldg2Units,
    bldg2Cost,
    renewableUnits,
    renewableCost,
    totalElecUnits,
    totalElecCost,
    waterUnits,
    waterCost,
    note: raw.note.trim().slice(0, BLUEPRINT_LIMITS.NOTE_MAX),
    sourceRef: raw.sourceRef.trim().slice(0, BLUEPRINT_LIMITS.SOURCE_REF_MAX),
  };
}

export function formatNumber(val: number, decimals = 0): string {
  return val.toLocaleString('th-TH', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatBaht(val: number): string {
  return val.toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
