export type BuildingKey = 'mongkut' | 'bldg1' | 'bldg2' | 'renewable';

export interface BuildingMeta {
  key: BuildingKey;
  label: string;
  shortLabel: string;
  roleLabel: string;
  color: string;
  lightBg: string;
  tintClass: string;
  textClass: string;
  fallbackGradient: string;
  imagePath: string;
  unitsField: keyof UtilityRecordInput;
  costField: keyof UtilityRecordInput;
}

export interface UtilityRecordInput {
  fiscalYear: number;
  monthIndex: number; // 1 = ตุลาคม .. 12 = กันยายน
  monthLabel: string;
  mongkutUnits: number;
  mongkutCost: number;
  bldg1Units: number;
  bldg1Cost: number;
  bldg2Units: number;
  bldg2Cost: number;
  renewableUnits: number;
  renewableCost: number;
  totalElecUnits: number;
  totalElecCost: number;
  waterUnits: number;
  waterCost: number;
  note: string;
  sourceRef: string;
}

export interface UtilityRecord extends UtilityRecordInput {
  id: string;
  ownerId: string;
  isBaselinePreview?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FacultySettings {
  ownerId: string;
  facultyName: string;
  annualElecBudget: number;
  annualWaterBudget: number;
  seededFiscalYears: number[];
  updatedAt?: unknown;
}

export const BUILDINGS: BuildingMeta[] = [
  {
    key: 'mongkut',
    label: 'อาคารมงกุฎสมมติวงศ์',
    shortLabel: 'มงกุฎสมมติวงศ์',
    roleLabel: 'อาคารหลักและสำนักงานคณะนิเทศศาสตร์',
    color: '#1D4ED8',
    lightBg: '#EFF6FF',
    tintClass: 'from-white to-blue-50/60 border-blue-200/80',
    textClass: 'text-blue-700',
    fallbackGradient: 'from-blue-700 to-slate-900',
    imagePath: '/assets/aistudio/____________________12f51aa9.jpg',
    unitsField: 'mongkutUnits',
    costField: 'mongkutCost',
  },
  {
    key: 'bldg1',
    label: 'อาคาร 1',
    shortLabel: 'อาคาร 1',
    roleLabel: 'อาคารเรียนรวมคณะนิเทศศาสตร์',
    color: '#0F766E',
    lightBg: '#F0FDFA',
    tintClass: 'from-white to-teal-50/60 border-teal-200/80',
    textClass: 'text-teal-700',
    fallbackGradient: 'from-teal-700 to-slate-900',
    imagePath: '/assets/aistudio/_____1_8455887e.jpg',
    unitsField: 'bldg1Units',
    costField: 'bldg1Cost',
  },
  {
    key: 'bldg2',
    label: 'อาคาร 2',
    shortLabel: 'อาคาร 2',
    roleLabel: 'อาคารปฏิบัติการและสตูดิโอ',
    color: '#D97706',
    lightBg: '#FFFBEB',
    tintClass: 'from-white to-amber-50/60 border-amber-200/80',
    textClass: 'text-amber-700',
    fallbackGradient: 'from-amber-600 to-slate-900',
    imagePath: '/assets/aistudio/_____2_4ff8ed05.jpg',
    unitsField: 'bldg2Units',
    costField: 'bldg2Cost',
  },
  {
    key: 'renewable',
    label: 'พลังงานทดแทน',
    shortLabel: 'พลังงานทดแทน',
    roleLabel: 'ระบบผลิตไฟฟ้าพลังงานแสงอาทิตย์',
    color: '#16A34A',
    lightBg: '#F0FDF4',
    tintClass: 'from-white to-emerald-50/60 border-emerald-200/80',
    textClass: 'text-emerald-700',
    fallbackGradient: 'from-emerald-700 to-slate-900',
    imagePath: '/src/assets/images/solar_renewable_thumb_1797234024834.jpg',
    unitsField: 'renewableUnits',
    costField: 'renewableCost',
  },
];

export const FISCAL_MONTHS = [
  { index: 1, name: 'ตุลาคม', shortName: 'ต.ค.', yearOffset: -1 },
  { index: 2, name: 'พฤศจิกายน', shortName: 'พ.ย.', yearOffset: -1 },
  { index: 3, name: 'ธันวาคม', shortName: 'ธ.ค.', yearOffset: -1 },
  { index: 4, name: 'มกราคม', shortName: 'ม.ค.', yearOffset: 0 },
  { index: 5, name: 'กุมภาพันธ์', shortName: 'ก.พ.', yearOffset: 0 },
  { index: 6, name: 'มีนาคม', shortName: 'มี.ค.', yearOffset: 0 },
  { index: 7, name: 'เมษายน', shortName: 'เม.ย.', yearOffset: 0 },
  { index: 8, name: 'พฤษภาคม', shortName: 'พ.ค.', yearOffset: 0 },
  { index: 9, name: 'มิถุนายน', shortName: 'มิ.ย.', yearOffset: 0 },
  { index: 10, name: 'กรกฎาคม', shortName: 'ก.ค.', yearOffset: 0 },
  { index: 11, name: 'สิงหาคม', shortName: 'ส.ค.', yearOffset: 0 },
  { index: 12, name: 'กันยายน', shortName: 'ก.ย.', yearOffset: 0 },
] as const;

export function buildMonthLabel(fiscalYear: number, monthIndex: number): string {
  const m = FISCAL_MONTHS.find((item) => item.index === monthIndex);
  if (!m) return `เดือนที่ ${monthIndex} ${fiscalYear}`;
  return `${m.name} ${fiscalYear + m.yearOffset}`;
}

export function getShortMonthLabel(monthIndex: number): string {
  return FISCAL_MONTHS.find((item) => item.index === monthIndex)?.shortName ?? `${monthIndex}`;
}
