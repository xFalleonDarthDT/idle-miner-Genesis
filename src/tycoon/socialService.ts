import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase';
import { OperationType, handleFirestoreError, sanitizeStations } from './cloudSave';
import {
  buildFactorySnapshot,
  type FactorySnapshot,
  type TycoonSaveState,
} from './economy';

export interface PublicPlayerProfile {
  uid: string;
  displayName: string;
  isPublic: boolean;
  isOnline: boolean;
  lastSeenMs: number;
  cash: number;
  lifetimeCash: number;
  rubies: number;
  playTimeSeconds: number;
  prestigeStars: number;
  unlockedCount: number;
  totalLevels: number;
  factorySnapshot: FactorySnapshot;
}

export interface MailMessage {
  id: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  type: 'friend_request' | 'letter' | 'trade_notice';
  subject: string;
  body: string;
  status: 'unread' | 'read' | 'accepted' | 'declined';
  createdAtMs: number;
}

export interface TradeOffer {
  status: 'none' | 'pending' | 'accepted' | 'completed' | 'declined';
  offerType: 'sell' | 'swap';
  sellerUid: string;
  buyerUid: string;
  rubyPrice: number;
  sellerSnapshot?: FactorySnapshot;
  buyerSnapshot?: FactorySnapshot;
}

export interface FriendshipDoc {
  pairId: string;
  userA: string;
  userB: string;
  nameA: string;
  nameB: string;
  rightsAtoB: boolean;
  rightsBtoA: boolean;
  tradeOffer: TradeOffer;
}

export interface ChatMessageDoc {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  createdAtMs: number;
}

export function deriveDisplayName(user: User): string {
  const raw = (user.displayName || '').trim();
  if (raw.length > 0) return raw.slice(0, 40);
  return `Магнат-${user.uid.slice(0, 6)}`;
}

export function buildFriendshipId(uid1: string, uid2: string): string {
  return uid1 < uid2 ? `${uid1}__${uid2}` : `${uid2}__${uid1}`;
}

function makeClientId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

const knownPlayerDocs = new Set<string>();

export async function syncPublicPlayerProfile(
  user: User,
  state: TycoonSaveState,
  isOnline = true,
): Promise<void> {
  const uid = user.uid;
  const path = `players/${uid}`;
  const ref = doc(db, 'players', uid);
  const snapshot = buildFactorySnapshot(state);
  const displayName = deriveDisplayName(user);
  const nowMs = Date.now();

  const updateFields = {
    displayName,
    isOnline,
    lastSeenMs: nowMs,
    cash: Math.max(0, state.cash),
    lifetimeCash: Math.max(0, state.lifetimeCash),
    rubies: Math.max(0, state.rubies),
    playTimeSeconds: Math.max(0, Math.floor(state.playTimeSeconds)),
    prestigeStars: Math.max(0, state.prestigeStars),
    unlockedCount: snapshot.unlockedCount,
    totalLevels: snapshot.totalLevels,
    factorySnapshot: snapshot,
    updatedAt: serverTimestamp(),
  };

  let exists = knownPlayerDocs.has(uid);
  if (!exists) {
    try {
      const snap = await getDoc(ref);
      exists = snap.exists();
      if (exists) knownPlayerDocs.add(uid);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  if (!exists) {
    try {
      await setDoc(ref, {
        uid,
        isPublic: true,
        ...updateFields,
        createdAt: serverTimestamp(),
      });
      knownPlayerDocs.add(uid);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    try {
      await updateDoc(ref, updateFields);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

function parseSnapshot(raw: unknown): FactorySnapshot {
  if (!raw || typeof raw !== 'object') {
    return {
      stations: sanitizeStations(null),
      purchasedUpgrades: [],
      prestigeStars: 0,
      unlockedCount: 1,
      totalLevels: 1,
      rubyValuation: 1,
    };
  }
  const obj = raw as Record<string, unknown>;
  return {
    stations: sanitizeStations(obj.stations),
    purchasedUpgrades: Array.isArray(obj.purchasedUpgrades)
      ? obj.purchasedUpgrades.filter((x): x is string => typeof x === 'string').slice(0, 64)
      : [],
    prestigeStars: Math.max(0, Number(obj.prestigeStars) || 0),
    unlockedCount: Math.max(0, Number(obj.unlockedCount) || 1),
    totalLevels: Math.max(0, Number(obj.totalLevels) || 1),
    rubyValuation: Math.max(1, Number(obj.rubyValuation) || 1),
  };
}

export async function fetchLeaderboardPlayers(): Promise<PublicPlayerProfile[]> {
  const path = 'players';
  try {
    const q = query(
      collection(db, 'players'),
      where('isPublic', '==', true),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        uid: String(data.uid || d.id),
        displayName: String(data.displayName || 'Игрок'),
        isPublic: Boolean(data.isPublic),
        isOnline: Boolean(data.isOnline),
        lastSeenMs: Number(data.lastSeenMs) || 0,
        cash: Number(data.cash) || 0,
        lifetimeCash: Number(data.lifetimeCash) || 0,
        rubies: Number(data.rubies) || 0,
        playTimeSeconds: Number(data.playTimeSeconds) || 0,
        prestigeStars: Number(data.prestigeStars) || 0,
        unlockedCount: Number(data.unlockedCount) || 1,
        totalLevels: Number(data.totalLevels) || 1,
        factorySnapshot: parseSnapshot(data.factorySnapshot),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeIncomingMail(
  uid: string,
  onData: (items: MailMessage[]) => void,
): Unsubscribe {
  const path = 'mail';
  const q = query(
    collection(db, 'mail'),
    where('toUid', '==', uid),
    limit(40),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: MailMessage[] = snap.docs
        .map((d) => {
          const r = d.data() as Record<string, unknown>;
          const ts = r.createdAt instanceof Timestamp ? r.createdAt.toMillis() : Date.now();
          return {
            id: d.id,
            fromUid: String(r.fromUid || ''),
            fromName: String(r.fromName || 'Игрок'),
            toUid: String(r.toUid || ''),
            toName: String(r.toName || ''),
            type: (r.type as MailMessage['type']) || 'letter',
            subject: String(r.subject || ''),
            body: String(r.body || ''),
            status: (r.status as MailMessage['status']) || 'unread',
            createdAtMs: ts,
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (error) => {
      console.error('Mail subscription error:', error);
      onData([]);
    },
  );
}

export async function sendMailOrFriendRequest(params: {
  fromUser: User;
  toUid: string;
  toName: string;
  type: 'friend_request' | 'letter' | 'trade_notice';
  subject: string;
  body: string;
}): Promise<void> {
  const mailId = makeClientId('mail');
  const path = `mail/${mailId}`;
  try {
    await setDoc(doc(db, 'mail', mailId), {
      fromUid: params.fromUser.uid,
      fromName: deriveDisplayName(params.fromUser),
      toUid: params.toUid,
      toName: params.toName.slice(0, 48) || 'Игрок',
      type: params.type,
      subject: params.subject.trim().slice(0, 100) || 'Сообщение',
      body: params.body.trim().slice(0, 600) || 'Привет!',
      status: 'unread',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markMailRead(mailId: string): Promise<void> {
  const path = `mail/${mailId}`;
  try {
    await updateDoc(doc(db, 'mail', mailId), {
      status: 'read',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function respondToFriendRequest(
  me: User,
  mail: MailMessage,
  accept: boolean,
): Promise<void> {
  const mailPath = `mail/${mail.id}`;
  try {
    await updateDoc(doc(db, 'mail', mail.id), {
      status: accept ? 'accepted' : 'declined',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, mailPath);
  }

  if (!accept) return;

  const pairId = buildFriendshipId(me.uid, mail.fromUid);
  const pairPath = `friendships/${pairId}`;
  const isMeFirst = me.uid < mail.fromUid;
  const userA = isMeFirst ? me.uid : mail.fromUid;
  const userB = isMeFirst ? mail.fromUid : me.uid;
  const myName = deriveDisplayName(me);
  const nameA = isMeFirst ? myName : mail.fromName.slice(0, 48);
  const nameB = isMeFirst ? mail.fromName.slice(0, 48) : myName;

  try {
    const existingSnap = await getDoc(doc(db, 'friendships', pairId));
    if (!existingSnap.exists()) {
      await setDoc(doc(db, 'friendships', pairId), {
        userA,
        userB,
        nameA,
        nameB,
        rightsAtoB: false,
        rightsBtoA: false,
        tradeOffer: {
          status: 'none',
          offerType: 'sell',
          sellerUid: '',
          buyerUid: '',
          rubyPrice: 0,
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, pairPath);
  }
}

function parseTradeOffer(raw: unknown): TradeOffer {
  if (!raw || typeof raw !== 'object') {
    return { status: 'none', offerType: 'sell', sellerUid: '', buyerUid: '', rubyPrice: 0 };
  }
  const o = raw as Record<string, unknown>;
  const offer: TradeOffer = {
    status: (o.status as TradeOffer['status']) || 'none',
    offerType: (o.offerType as TradeOffer['offerType']) || 'sell',
    sellerUid: String(o.sellerUid || ''),
    buyerUid: String(o.buyerUid || ''),
    rubyPrice: Math.max(0, Number(o.rubyPrice) || 0),
  };
  if (o.sellerSnapshot) offer.sellerSnapshot = parseSnapshot(o.sellerSnapshot);
  if (o.buyerSnapshot) offer.buyerSnapshot = parseSnapshot(o.buyerSnapshot);
  return offer;
}

function parseFriendshipDoc(id: string, data: Record<string, unknown>): FriendshipDoc {
  return {
    pairId: id,
    userA: String(data.userA || ''),
    userB: String(data.userB || ''),
    nameA: String(data.nameA || 'Игрок A'),
    nameB: String(data.nameB || 'Игрок B'),
    rightsAtoB: Boolean(data.rightsAtoB),
    rightsBtoA: Boolean(data.rightsBtoA),
    tradeOffer: parseTradeOffer(data.tradeOffer),
  };
}

export function subscribeFriendships(
  uid: string,
  onData: (pairs: FriendshipDoc[]) => void,
): Unsubscribe {
  const mapA = new Map<string, FriendshipDoc>();
  const mapB = new Map<string, FriendshipDoc>();

  const emit = () => {
    const merged = new Map<string, FriendshipDoc>([...mapA, ...mapB]);
    onData(Array.from(merged.values()));
  };

  const unsubA = onSnapshot(
    query(collection(db, 'friendships'), where('userA', '==', uid), limit(30)),
    (snap) => {
      mapA.clear();
      snap.docs.forEach((d) => {
        mapA.set(d.id, parseFriendshipDoc(d.id, d.data() as Record<string, unknown>));
      });
      emit();
    },
    () => emit(),
  );

  const unsubB = onSnapshot(
    query(collection(db, 'friendships'), where('userB', '==', uid), limit(30)),
    (snap) => {
      mapB.clear();
      snap.docs.forEach((d) => {
        mapB.set(d.id, parseFriendshipDoc(d.id, d.data() as Record<string, unknown>));
      });
      emit();
    },
    () => emit(),
  );

  return () => {
    unsubA();
    unsubB();
  };
}

export function subscribeChatMessages(
  pairId: string,
  onData: (messages: ChatMessageDoc[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'friendships', pairId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(60),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: ChatMessageDoc[] = snap.docs.map((d) => {
        const r = d.data() as Record<string, unknown>;
        const ts = r.createdAt instanceof Timestamp ? r.createdAt.toMillis() : Date.now();
        return {
          id: d.id,
          senderUid: String(r.senderUid || ''),
          senderName: String(r.senderName || 'Игрок'),
          text: String(r.text || ''),
          createdAtMs: ts,
        };
      });
      onData(list);
    },
    () => onData([]),
  );
}

export async function sendChatMessage(
  pairId: string,
  user: User,
  text: string,
): Promise<void> {
  const trimmed = text.trim().slice(0, 500);
  if (!trimmed) return;
  const msgId = makeClientId('msg');
  const path = `friendships/${pairId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'friendships', pairId, 'messages', msgId), {
      senderUid: user.uid,
      senderName: deriveDisplayName(user),
      text: trimmed,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleFactoryRights(
  pair: FriendshipDoc,
  myUid: string,
  granted: boolean,
): Promise<void> {
  const path = `friendships/${pair.pairId}`;
  const isA = pair.userA === myUid;
  try {
    await updateDoc(doc(db, 'friendships', pair.pairId), {
      ...(isA ? { rightsAtoB: granted } : { rightsBtoA: granted }),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function postFactoryTradeOffer(
  pair: FriendshipDoc,
  sellerUid: string,
  buyerUid: string,
  offerType: 'sell' | 'swap',
  rubyPrice: number,
  sellerState: TycoonSaveState,
): Promise<void> {
  const path = `friendships/${pair.pairId}`;
  const sellerSnapshot = buildFactorySnapshot(sellerState);
  try {
    await updateDoc(doc(db, 'friendships', pair.pairId), {
      tradeOffer: {
        status: 'pending',
        offerType,
        sellerUid,
        buyerUid,
        rubyPrice: Math.max(0, Math.round(rubyPrice)),
        sellerSnapshot,
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function acceptFactoryTradeOffer(
  pair: FriendshipDoc,
  buyerState: TycoonSaveState,
): Promise<void> {
  const path = `friendships/${pair.pairId}`;
  const offer = pair.tradeOffer;
  const buyerSnapshot = buildFactorySnapshot(buyerState);
  try {
    await updateDoc(doc(db, 'friendships', pair.pairId), {
      tradeOffer: {
        status: 'accepted',
        offerType: offer.offerType,
        sellerUid: offer.sellerUid,
        buyerUid: offer.buyerUid,
        rubyPrice: offer.rubyPrice,
        ...(offer.sellerSnapshot ? { sellerSnapshot: offer.sellerSnapshot } : {}),
        buyerSnapshot,
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTradeOfferStatus(
  pair: FriendshipDoc,
  status: 'completed' | 'declined' | 'none',
): Promise<void> {
  const path = `friendships/${pair.pairId}`;
  const offer = pair.tradeOffer;
  try {
    await updateDoc(doc(db, 'friendships', pair.pairId), {
      tradeOffer:
        status === 'none'
          ? {
              status: 'none',
              offerType: 'sell',
              sellerUid: '',
              buyerUid: '',
              rubyPrice: 0,
            }
          : {
              ...offer,
              status,
            },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
