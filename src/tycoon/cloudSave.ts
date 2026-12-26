import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import {
  STATIONS,
  createInitialSaveState,
  type StationProgress,
  type TycoonSaveState,
} from './economy';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function clampNonNeg(n: unknown, fallback = 0): number {
  const val = Number(n);
  return Number.isFinite(val) ? Math.max(0, val) : fallback;
}

export function sanitizeStations(
  raw: unknown,
): Record<string, StationProgress> {
  const base = createInitialSaveState().stations;
  if (!raw || typeof raw !== 'object') return base;
  const record = raw as Record<string, unknown>;
  const clean: Record<string, StationProgress> = {};
  for (const def of STATIONS) {
    const item = record[def.id];
    if (item && typeof item === 'object') {
      const s = item as Partial<StationProgress>;
      clean[def.id] = {
        unlocked: Boolean(s.unlocked ?? def.floorIndex === 0),
        level: clampNonNeg(s.level, def.floorIndex === 0 ? 1 : 0),
        hasManager: Boolean(s.hasManager),
        cycleProgress: Math.min(1, clampNonNeg(s.cycleProgress, 0)),
        boostRemaining: clampNonNeg(s.boostRemaining, 0),
        boostCooldown: clampNonNeg(s.boostCooldown, 0),
      };
    } else {
      clean[def.id] = base[def.id];
    }
  }
  return clean;
}

export function parseCloudPayload(raw: Record<string, unknown>): TycoonSaveState {
  const now = Date.now();
  return {
    cash: clampNonNeg(raw.cash, 0),
    lifetimeCash: clampNonNeg(raw.lifetimeCash, 0),
    gems: clampNonNeg(raw.gems, 10),
    rubies: clampNonNeg(raw.rubies, 0),
    prestigeStars: clampNonNeg(raw.prestigeStars, 0),
    totalClicks: clampNonNeg(raw.totalClicks, 0),
    playTimeSeconds: clampNonNeg(raw.playTimeSeconds, 0),
    adBoostRemaining: clampNonNeg(raw.adBoostRemaining, 0),
    feverEnergy: Math.min(100, clampNonNeg(raw.feverEnergy, 0)),
    feverRemaining: clampNonNeg(raw.feverRemaining, 0),
    cratesOpened: clampNonNeg(raw.cratesOpened, 0),
    nextFreeCrateAt: clampNonNeg(raw.nextFreeCrateAt, now),
    autoUpgradeEnabled: raw.autoUpgradeEnabled !== false,
    purchasedUpgrades: Array.isArray(raw.purchasedUpgrades)
      ? raw.purchasedUpgrades.filter((x): x is string => typeof x === 'string').slice(0, 48)
      : [],
    rubyUpgrades: Array.isArray(raw.rubyUpgrades)
      ? raw.rubyUpgrades.filter((x): x is string => typeof x === 'string').slice(0, 16)
      : [],
    claimedQuests: Array.isArray(raw.claimedQuests)
      ? raw.claimedQuests.filter((x): x is string => typeof x === 'string').slice(0, 32)
      : [],
    stations: sanitizeStations(raw.stations),
    lastSavedAt: clampNonNeg(raw.lastSavedAt, now),
  };
}

function buildUpdateFields(state: TycoonSaveState) {
  return {
    cash: clampNonNeg(state.cash, 0),
    lifetimeCash: clampNonNeg(state.lifetimeCash, 0),
    gems: clampNonNeg(state.gems, 0),
    rubies: clampNonNeg(state.rubies, 0),
    prestigeStars: clampNonNeg(state.prestigeStars, 0),
    totalClicks: clampNonNeg(state.totalClicks, 0),
    playTimeSeconds: clampNonNeg(state.playTimeSeconds, 0),
    adBoostRemaining: clampNonNeg(state.adBoostRemaining, 0),
    feverEnergy: Math.min(100, clampNonNeg(state.feverEnergy, 0)),
    feverRemaining: clampNonNeg(state.feverRemaining, 0),
    cratesOpened: clampNonNeg(state.cratesOpened, 0),
    nextFreeCrateAt: clampNonNeg(state.nextFreeCrateAt, Date.now()),
    autoUpgradeEnabled: Boolean(state.autoUpgradeEnabled),
    purchasedUpgrades: state.purchasedUpgrades.slice(0, 48),
    rubyUpgrades: state.rubyUpgrades.slice(0, 16),
    claimedQuests: state.claimedQuests.slice(0, 32),
    stations: sanitizeStations(state.stations),
    lastSavedAt: Date.now(),
  };
}

const knownDocsCache = new Set<string>();

export async function signInWithGoogle(): Promise<User> {
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function signOutGoogle(): Promise<void> {
  knownDocsCache.clear();
  await signOut(auth);
}

export async function loadCloudSave(uid: string): Promise<TycoonSaveState | null> {
  const path = `saves/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'saves', uid));
    if (!snap.exists()) return null;
    knownDocsCache.add(uid);
    return parseCloudPayload(snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudState(uid: string, state: TycoonSaveState): Promise<void> {
  const path = `saves/${uid}`;
  const docRef = doc(db, 'saves', uid);
  const fields = buildUpdateFields(state);

  let exists = knownDocsCache.has(uid);
  if (!exists) {
    try {
      const snap = await getDoc(docRef);
      exists = snap.exists();
      if (exists) knownDocsCache.add(uid);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  if (!exists) {
    try {
      await setDoc(docRef, {
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      knownDocsCache.add(uid);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    try {
      await updateDoc(docRef, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}
