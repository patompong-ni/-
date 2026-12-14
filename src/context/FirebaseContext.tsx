import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { BASELINE_2569_PREVIEW, BASELINE_2569_RECORDS } from '../data/baseline2569';
import type { FacultySettings, UtilityRecord, UtilityRecordInput } from '../types/utility';
import { BLUEPRINT_LIMITS, clampNum, sanitizeUtilityRecordInput } from '../utils/validation';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  loadingData: boolean;
  syncing: boolean;
  authError: string | null;
  records: UtilityRecord[];
  isShowingPreview: boolean;
  settings: FacultySettings;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  saveRecord: (input: UtilityRecordInput, existingId?: string) => Promise<void>;
  removeRecord: (recordId: string) => Promise<void>;
  importBaseline2569: () => Promise<void>;
  updateFacultySettings: (next: {
    facultyName: string;
    annualElecBudget: number;
    annualWaterBudget: number;
  }) => Promise<void>;
}

const DEFAULT_SETTINGS: FacultySettings = {
  ownerId: 'preview',
  facultyName: 'คณะนิเทศศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย',
  annualElecBudget: 3600000,
  annualWaterBudget: 120000,
  seededFiscalYears: [2569],
};

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudRecords, setCloudRecords] = useState<UtilityRecord[]>([]);
  const [guestRecords, setGuestRecords] = useState<UtilityRecord[]>(BASELINE_2569_PREVIEW);
  const [settings, setSettings] = useState<FacultySettings>(DEFAULT_SETTINGS);
  const [loadingData, setLoadingData] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setCloudRecords([]);
        setSettings(DEFAULT_SETTINGS);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid) return;

    setLoadingData(true);
    const recordsPath = 'utilityRecords';
    const q = query(
      collection(db, recordsPath),
      where('ownerId', '==', uid),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: UtilityRecord[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(data.ownerId ?? uid),
            fiscalYear: Number(data.fiscalYear ?? 2569),
            monthIndex: Number(data.monthIndex ?? 1),
            monthLabel: String(data.monthLabel ?? ''),
            mongkutUnits: Number(data.mongkutUnits ?? 0),
            mongkutCost: Number(data.mongkutCost ?? 0),
            bldg1Units: Number(data.bldg1Units ?? 0),
            bldg1Cost: Number(data.bldg1Cost ?? 0),
            bldg2Units: Number(data.bldg2Units ?? 0),
            bldg2Cost: Number(data.bldg2Cost ?? 0),
            renewableUnits: Number(data.renewableUnits ?? 0),
            renewableCost: Number(data.renewableCost ?? 0),
            totalElecUnits: Number(data.totalElecUnits ?? 0),
            totalElecCost: Number(data.totalElecCost ?? 0),
            waterUnits: Number(data.waterUnits ?? 0),
            waterCost: Number(data.waterCost ?? 0),
            note: String(data.note ?? ''),
            sourceRef: String(data.sourceRef ?? ''),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        items.sort((a, b) => a.fiscalYear - b.fiscalYear || a.monthIndex - b.monthIndex);
        setCloudRecords(items);
        setLoadingData(false);
      },
      (error) => {
        setLoadingData(false);
        handleFirestoreError(error, OperationType.LIST, recordsPath);
      }
    );

    // Load per-user settings once
    const settingsPath = `facultySettings/${uid}`;
    getDoc(doc(db, 'facultySettings', uid))
      .then((snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setSettings({
            ownerId: uid,
            facultyName: String(d.facultyName ?? DEFAULT_SETTINGS.facultyName),
            annualElecBudget: Number(d.annualElecBudget ?? DEFAULT_SETTINGS.annualElecBudget),
            annualWaterBudget: Number(d.annualWaterBudget ?? DEFAULT_SETTINGS.annualWaterBudget),
            seededFiscalYears: Array.isArray(d.seededFiscalYears)
              ? d.seededFiscalYears.map(Number)
              : [],
            updatedAt: d.updatedAt,
          });
        } else {
          setSettings({
            ...DEFAULT_SETTINGS,
            ownerId: uid,
            seededFiscalYears: [],
          });
        }
      })
      .catch((error) => {
        handleFirestoreError(error, OperationType.GET, settingsPath);
      });

    return unsubscribe;
  }, [authReady, uid]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้';
      setAuthError(message);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const saveRecord = useCallback(
    async (input: UtilityRecordInput, existingId?: string) => {
      const clean = sanitizeUtilityRecordInput(input);

      if (!uid) {
        // Local working session before sign-in
        setGuestRecords((prev) => {
          const targetId = existingId || `preview_${clean.fiscalYear}_${clean.monthIndex}`;
          const nextItem: UtilityRecord = {
            ...clean,
            id: targetId,
            ownerId: 'preview',
            isBaselinePreview: true,
          };
          const exists = prev.some((r) => r.id === targetId);
          const updated = exists
            ? prev.map((r) => (r.id === targetId ? nextItem : r))
            : [...prev, nextItem];
          return [...updated].sort((a, b) => a.fiscalYear - b.fiscalYear || a.monthIndex - b.monthIndex);
        });
        return;
      }

      setSyncing(true);
      const docId = existingId && BLUEPRINT_LIMITS.ID_PATTERN.test(existingId)
        ? existingId.slice(0, BLUEPRINT_LIMITS.ID_MAX_LEN)
        : `${uid}_${clean.fiscalYear}_${clean.monthIndex}`;
      const docPath = `utilityRecords/${docId}`;

      try {
        const ref = doc(db, 'utilityRecords', docId);
        const alreadyExists = cloudRecords.some((r) => r.id === docId);

        if (alreadyExists) {
          await updateDoc(ref, {
            ...clean,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ...clean,
            ownerId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.WRITE, docPath);
      } finally {
        setSyncing(false);
      }
    },
    [uid, cloudRecords]
  );

  const removeRecord = useCallback(
    async (recordId: string) => {
      if (!uid) {
        setGuestRecords((prev) => prev.filter((r) => r.id !== recordId));
        return;
      }
      setSyncing(true);
      const docPath = `utilityRecords/${recordId}`;
      try {
        await deleteDoc(doc(db, 'utilityRecords', recordId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      } finally {
        setSyncing(false);
      }
    },
    [uid]
  );

  const importBaseline2569 = useCallback(async () => {
    if (!uid) {
      setGuestRecords(BASELINE_2569_PREVIEW);
      return;
    }

    setSyncing(true);
    try {
      const batch = writeBatch(db);
      for (const row of BASELINE_2569_RECORDS) {
        const clean = sanitizeUtilityRecordInput(row);
        const docId = `${uid}_${clean.fiscalYear}_${clean.monthIndex}`;
        const ref = doc(db, 'utilityRecords', docId);
        const existing = cloudRecords.find((r) => r.id === docId);
        if (existing && existing.createdAt) {
          batch.update(ref, {
            ...clean,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(ref, {
            ...clean,
            ownerId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      const nextSeeded = Array.from(new Set([...settings.seededFiscalYears, 2569])).slice(0, 10);
      const settingsRef = doc(db, 'facultySettings', uid);
      batch.set(settingsRef, {
        ownerId: uid,
        facultyName: settings.facultyName.slice(0, BLUEPRINT_LIMITS.FACULTY_NAME_MAX) || 'คณะ',
        annualElecBudget: clampNum(settings.annualElecBudget, 0, BLUEPRINT_LIMITS.MAX_ELEC_BUDGET),
        annualWaterBudget: clampNum(settings.annualWaterBudget, 0, BLUEPRINT_LIMITS.MAX_WATER_BUDGET),
        seededFiscalYears: nextSeeded,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setSettings((prev) => ({ ...prev, seededFiscalYears: nextSeeded }));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'utilityRecords/batch_2569');
    } finally {
      setSyncing(false);
    }
  }, [uid, cloudRecords, settings]);

  const updateFacultySettings = useCallback(
    async (next: { facultyName: string; annualElecBudget: number; annualWaterBudget: number }) => {
      const cleanName =
        next.facultyName.trim().slice(0, BLUEPRINT_LIMITS.FACULTY_NAME_MAX) || 'คณะ';
      const cleanElec = clampNum(next.annualElecBudget, 0, BLUEPRINT_LIMITS.MAX_ELEC_BUDGET);
      const cleanWater = clampNum(next.annualWaterBudget, 0, BLUEPRINT_LIMITS.MAX_WATER_BUDGET);

      if (!uid) {
        setSettings((prev) => ({
          ...prev,
          facultyName: cleanName,
          annualElecBudget: cleanElec,
          annualWaterBudget: cleanWater,
        }));
        return;
      }

      setSyncing(true);
      const path = `facultySettings/${uid}`;
      try {
        const ref = doc(db, 'facultySettings', uid);
        const seeded = settings.seededFiscalYears.slice(0, 10);
        await setDoc(ref, {
          ownerId: uid,
          facultyName: cleanName,
          annualElecBudget: cleanElec,
          annualWaterBudget: cleanWater,
          seededFiscalYears: seeded,
          updatedAt: serverTimestamp(),
        });
        setSettings({
          ownerId: uid,
          facultyName: cleanName,
          annualElecBudget: cleanElec,
          annualWaterBudget: cleanWater,
          seededFiscalYears: seeded,
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      } finally {
        setSyncing(false);
      }
    },
    [uid, settings.seededFiscalYears]
  );

  // When signed in and cloud has records, show cloud records; if signed in with 0 records yet, fall back to preview flag so user can import with 1 click
  const isShowingPreview = !uid || cloudRecords.length === 0;
  const records = uid ? (cloudRecords.length > 0 ? cloudRecords : BASELINE_2569_PREVIEW) : guestRecords;

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        loadingData,
        syncing,
        authError,
        records,
        isShowingPreview,
        settings,
        signInWithGoogle,
        logout,
        saveRecord,
        removeRecord,
        importBaseline2569,
        updateFacultySettings,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
