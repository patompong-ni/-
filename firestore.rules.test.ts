import type { Timestamp } from 'firebase/firestore';

/**
 * Payload-First Security Test Suite for Utility Records & Faculty Settings
 * Verifies the "Dirty Dozen" adversarial payloads against security_spec.md invariants.
 * Run with @firebase/rules-unit-testing in an emulator environment.
 */
export interface DirtyDozenPayload {
  id: string;
  description: string;
  collection: 'utilityRecords' | 'facultySettings';
  operation: 'create' | 'update' | 'get' | 'list';
  auth: { uid: string; email_verified: boolean } | null;
  docId: string;
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

const VALID_TIMESTAMP_SENTINEL = 'SERVER_TIME' as unknown as Timestamp;

export const baseValidUtilityRecord = (uid: string) => ({
  ownerId: uid,
  fiscalYear: 2569,
  monthIndex: 1,
  monthLabel: 'ตุลาคม 2568',
  mongkutUnits: 26400,
  mongkutCost: 120120,
  bldg1Units: 22680,
  bldg1Cost: 103194,
  bldg2Units: 8720,
  bldg2Cost: 39676,
  renewableUnits: 5619.76,
  renewableCost: 17371,
  totalElecUnits: 63419.76,
  totalElecCost: 280361,
  waterUnits: 480,
  waterCost: 8253.12,
  note: '',
  sourceRef: 'http://www.prm.chula.ac.th',
  createdAt: VALID_TIMESTAMP_SENTINEL,
  updatedAt: VALID_TIMESTAMP_SENTINEL,
});

export const dirtyDozenTestCases: DirtyDozenPayload[] = [
  {
    id: 'DD-01',
    description: 'Unauthenticated create on utilityRecords',
    collection: 'utilityRecords',
    operation: 'create',
    auth: null,
    docId: 'userA_2569_1',
    payload: baseValidUtilityRecord('userA'),
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Unverified email write attempt',
    collection: 'utilityRecords',
    operation: 'create',
    auth: { uid: 'userA', email_verified: false },
    docId: 'userA_2569_1',
    payload: baseValidUtilityRecord('userA'),
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Owner spoofing on create',
    collection: 'utilityRecords',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    docId: 'userB_2569_1',
    payload: baseValidUtilityRecord('userB'),
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Shadow / ghost field injection on create',
    collection: 'utilityRecords',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    docId: 'userA_2569_1',
    payload: { ...baseValidUtilityRecord('userA'), isAdmin: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'Client-forged createdAt timestamp',
    collection: 'utilityRecords',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    docId: 'userA_2569_1',
    payload: { ...baseValidUtilityRecord('userA'), createdAt: new Date('2020-01-01T00:00:00Z') },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'Negative consumption poisoning',
    collection: 'utilityRecords',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    docId: 'userA_2569_1',
    payload: { ...baseValidUtilityRecord('userA'), mongkutUnits: -500 },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Path / ID poisoning with invalid characters',
    collection: 'utilityRecords',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    docId: 'invalid id with spaces!',
    payload: baseValidUtilityRecord('userA'),
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    description: 'Cross-tenant get on unowned utilityRecord',
    collection: 'utilityRecords',
    operation: 'get',
    auth: { uid: 'userB', email_verified: true },
    docId: 'userA_2569_1',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'Immutable ownerId mutation on update',
    collection: 'utilityRecords',
    operation: 'update',
    auth: { uid: 'userA', email_verified: true },
    docId: 'userA_2569_1',
    payload: { ownerId: 'userB' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    description: 'Oversized note string overflow (>300 chars)',
    collection: 'utilityRecords',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    docId: 'userA_2569_1',
    payload: { ...baseValidUtilityRecord('userA'), note: 'x'.repeat(301) },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Unbounded seededFiscalYears array (>10 items)',
    collection: 'facultySettings',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    docId: 'userA',
    payload: {
      ownerId: 'userA',
      facultyName: 'คณะวิศวกรรมศาสตร์',
      annualElecBudget: 3500000,
      annualWaterBudget: 120000,
      seededFiscalYears: [2560, 2561, 2562, 2563, 2564, 2565, 2566, 2567, 2568, 2569, 2570],
      updatedAt: VALID_TIMESTAMP_SENTINEL,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Cross-user facultySettings hijack',
    collection: 'facultySettings',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    docId: 'userB',
    payload: {
      ownerId: 'userB',
      facultyName: 'คณะ',
      annualElecBudget: 100,
      annualWaterBudget: 100,
      seededFiscalYears: [2569],
      updatedAt: VALID_TIMESTAMP_SENTINEL,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
