import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeftRight,
  Check,
  Clock,
  Coins,
  Gem,
  KeyRound,
  LogIn,
  Mail,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldCheck,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  buildFactorySnapshot,
  formatCompactNumber,
  formatDuration,
  formatMoney,
  formatRubies,
  type TycoonSaveState,
} from '../tycoon/economy';
import {
  acceptFactoryTradeOffer,
  fetchLeaderboardPlayers,
  markMailRead,
  postFactoryTradeOffer,
  respondToFriendRequest,
  sendChatMessage,
  sendMailOrFriendRequest,
  subscribeChatMessages,
  toggleFactoryRights,
  updateTradeOfferStatus,
  type ChatMessageDoc,
  type FriendshipDoc,
  type MailMessage,
  type PublicPlayerProfile,
} from '../tycoon/socialService';

export type SocialTab = 'leaderboard' | 'mail' | 'chat';
export type LeaderboardSubTab = 'coins' | 'playtime' | 'online';

interface SocialHubModalProps {
  open: boolean;
  initialTab?: SocialTab;
  user: User | null;
  state: TycoonSaveState;
  mail: MailMessage[];
  friendships: FriendshipDoc[];
  onSignInGoogle: () => void;
  onAcceptTradeAsBuyer: (pair: FriendshipDoc) => Promise<void>;
  onClose: () => void;
}

export function SocialHubModal({
  open,
  initialTab = 'leaderboard',
  user,
  state,
  mail,
  friendships,
  onSignInGoogle,
  onAcceptTradeAsBuyer,
  onClose,
}: SocialHubModalProps) {
  const [tab, setTab] = useState<SocialTab>(initialTab);
  const [lbTab, setLbTab] = useState<LeaderboardSubTab>('coins');
  const [players, setPlayers] = useState<PublicPlayerProfile[]>([]);
  const [loadingLb, setLoadingLb] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  // Mail compose
  const [composeTargetUid, setComposeTargetUid] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');

  // Chat & Left-side Trade
  const [selectedPairId, setSelectedPairId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessageDoc[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [offerType, setOfferType] = useState<'sell' | 'swap'>('sell');
  const [offerRubyPrice, setOfferRubyPrice] = useState('5');
  const [busyAction, setBusyAction] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  const loadLeaderboard = async () => {
    if (!user) return;
    setLoadingLb(true);
    try {
      const list = await fetchLeaderboardPlayers();
      setPlayers(list);
    } catch {
      setStatusNote('Не удалось загрузить рейтинг');
    } finally {
      setLoadingLb(false);
    }
  };

  useEffect(() => {
    if (open && user && tab === 'leaderboard') {
      void loadLeaderboard();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user, tab]);

  useEffect(() => {
    if (!selectedPairId && friendships.length > 0) {
      setSelectedPairId(friendships[0].pairId);
    }
  }, [friendships, selectedPairId]);

  useEffect(() => {
    if (!open || !user || tab !== 'chat' || !selectedPairId) {
      setChatMessages([]);
      return;
    }
    const unsub = subscribeChatMessages(selectedPairId, setChatMessages);
    return unsub;
  }, [open, user, tab, selectedPairId]);

  if (!open) return null;

  const nowMs = Date.now();
  const mySnapshot = buildFactorySnapshot(state);
  const localProfile: PublicPlayerProfile | null = user
    ? {
        uid: user.uid,
        isPublic: true,
        displayName: (user.displayName || user.email?.split('@')[0] || 'Игрок').slice(0, 32),
        cash: Math.max(0, state.cash),
        lifetimeCash: Math.max(0, state.lifetimeCash),
        playTimeSeconds: Math.max(0, state.playTimeSeconds),
        prestigeStars: Math.max(0, state.prestigeStars),
        rubies: Math.max(0, state.rubies),
        unlockedCount: mySnapshot.unlockedCount,
        totalLevels: mySnapshot.totalLevels,
        isOnline: true,
        lastSeenMs: nowMs,
        factorySnapshot: mySnapshot,
      }
    : null;
  const mergedPlayers: PublicPlayerProfile[] = localProfile
    ? players.some((p) => p.uid === localProfile.uid)
      ? players.map((p) => (p.uid === localProfile.uid ? { ...p, ...localProfile } : p))
      : [localProfile, ...players]
    : players;

  const onlinePlayers = mergedPlayers.filter((p) => p.isOnline && nowMs - p.lastSeenMs <= 180_000);
  const sortedPlayers =
    lbTab === 'coins'
      ? [...mergedPlayers].sort((a, b) => b.lifetimeCash - a.lifetimeCash)
      : lbTab === 'playtime'
      ? [...mergedPlayers].sort((a, b) => b.playTimeSeconds - a.playTimeSeconds)
      : [...onlinePlayers].sort((a, b) => b.lifetimeCash - a.lifetimeCash);

  const unreadCount = mail.filter((m) => m.status === 'unread').length;
  const activePair = friendships.find((f) => f.pairId === selectedPairId) ?? friendships[0] ?? null;

  const friendUids = new Set(
    friendships.map((f) => (f.userA === user?.uid ? f.userB : f.userA)),
  );

  const handleAddFriend = async (target: PublicPlayerProfile) => {
    if (!user) return;
    setBusyAction(true);
    try {
      await sendMailOrFriendRequest({
        fromUser: user,
        toUid: target.uid,
        toName: target.displayName,
        type: 'friend_request',
        subject: 'Запрос в друзья',
        body: `Игрок хочет добавить вас в друзья для чата и обмена заводами!`,
      });
      setStatusNote(`Заявка отправлена игроку ${target.displayName} ✓`);
    } catch {
      setStatusNote('Ошибка отправки заявки в друзья');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSendLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !composeTargetUid || !composeBody.trim()) return;
    const targetPlayer =
      players.find((p) => p.uid === composeTargetUid) ||
      friendships
        .map((f) =>
          f.userA === user.uid
            ? { uid: f.userB, displayName: f.nameB }
            : { uid: f.userA, displayName: f.nameA },
        )
        .find((x) => x.uid === composeTargetUid);
    if (!targetPlayer) return;

    setBusyAction(true);
    try {
      await sendMailOrFriendRequest({
        fromUser: user,
        toUid: targetPlayer.uid,
        toName: targetPlayer.displayName,
        type: 'letter',
        subject: composeSubject.trim() || 'Письмо с завода',
        body: composeBody.trim(),
      });
      setComposeSubject('');
      setComposeBody('');
      setStatusNote(`Письмо отправлено игроку ${targetPlayer.displayName} ✓`);
    } catch {
      setStatusNote('Не удалось отправить письмо');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activePair || !chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput('');
    try {
      await sendChatMessage(activePair.pairId, user, text);
    } catch {
      setStatusNote('Ошибка отправки сообщения');
    }
  };

  const handleSendTradeOffer = async () => {
    if (!user || !activePair) return;
    const friendUid = activePair.userA === user.uid ? activePair.userB : activePair.userA;
    const price = Math.max(1, Math.min(9999, Math.round(Number(offerRubyPrice) || 1)));
    setBusyAction(true);
    try {
      await postFactoryTradeOffer(activePair, user.uid, friendUid, offerType, price, state);
      setStatusNote(
        offerType === 'sell'
          ? `Вы выставили свой завод на продажу за ${price} ♦ Руб.`
          : `Вы предложили обмен заводами с доплатой ${price} ♦ Руб.`,
      );
    } catch {
      setStatusNote('Ошибка отправки предложения');
    } finally {
      setBusyAction(false);
    }
  };

  const handleAcceptTrade = async () => {
    if (!user || !activePair) return;
    const offer = activePair.tradeOffer;
    if (state.rubies < offer.rubyPrice) {
      setStatusNote(`Не хватает Рубинов (нужно ${offer.rubyPrice} ♦)`);
      return;
    }
    setBusyAction(true);
    try {
      await acceptFactoryTradeOffer(activePair, state);
      await onAcceptTradeAsBuyer(activePair);
      setStatusNote('Сделка совершена! Новый завод уже работает на вас ✓');
    } catch {
      setStatusNote('Ошибка совершения сделки');
    } finally {
      setBusyAction(false);
    }
  };

  const isUserA = Boolean(user && activePair && activePair.userA === user.uid);
  const friendUid = activePair ? (isUserA ? activePair.userB : activePair.userA) : '';
  const friendName = activePair ? (isUserA ? activePair.nameB : activePair.nameA) : '';
  const myRightsGranted = activePair ? (isUserA ? activePair.rightsAtoB : activePair.rightsBtoA) : false;
  const friendRightsGranted = activePair ? (isUserA ? activePair.rightsBtoA : activePair.rightsAtoB) : false;
  const activeOffer = activePair?.tradeOffer;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Онлайн-центр: Рейтинг, Почта и Торговля"
        className="workspace-iridescent flex h-[min(90vh,720px)] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-cyan-400/30 shadow-2xl shadow-cyan-950/60"
      >
        {/* Header + Main Social Tabs */}
        <div className="workspace-bar-iridescent flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-cyan-400/20 px-4 py-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-base sm:text-lg font-extrabold text-white">
              Онлайн-Империя · Живые игроки
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'leaderboard', label: 'Рейтинг', icon: Trophy },
                { id: 'mail', label: unreadCount > 0 ? `Почта (${unreadCount})` : 'Почта', icon: Mail },
                { id: 'chat', label: friendships.length > 0 ? `Чат и Обмен (${friendships.length})` : 'Чат и Обмен', icon: MessageSquare },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`social-tab-${item.id}`}
                  onClick={() => setTab(item.id)}
                  className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-[#0f1318] shadow'
                      : 'border border-cyan-400/25 bg-[#121c36] text-cyan-100 hover:bg-[#1a294d]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              aria-label="Закрыть онлайн-центр"
              onClick={onClose}
              className="ml-1 flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/25 bg-[#121c36] text-cyan-200 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Auth Gate if not signed in */}
        {!user ? (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/40 bg-cyan-500/15 text-cyan-300">
              <Users className="h-8 w-8" />
            </div>
            <h3 className="font-display text-xl font-bold text-white">
              Войдите через Google для живого онлайна
            </h3>
            <p className="max-w-md text-xs sm:text-sm text-cyan-100/80">
              В таблице лидеров участвуют только реальные игроки (без ботов). Войдите, чтобы попасть в рейтинг по монетам и времени, добавлять друзей по почте, общаться в чате и покупать целые заводы за Рубины!
            </p>
            <button
              type="button"
              onClick={onSignInGoogle}
              className="flex min-h-[46px] items-center gap-2 rounded-lg border border-sky-300/70 border-b-[3px] border-b-sky-800 bg-gradient-to-b from-sky-400 to-sky-600 px-6 py-2.5 text-sm font-extrabold text-[#061321] shadow-lg shadow-sky-500/25 hover:brightness-110"
            >
              <LogIn className="h-4 w-4" />
              <span>Войти через Google</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
            {statusNote && (
              <div className="flex shrink-0 items-center justify-between border-b border-amber-400/30 bg-amber-500/15 px-4 py-1.5 text-xs font-semibold text-amber-200">
                <span>{statusNote}</span>
                <button type="button" onClick={() => setStatusNote(null)} className="text-amber-300 hover:text-white">
                  ✕
                </button>
              </div>
            )}

            {/* TAB 1: LEADERBOARD (NO BOTS) */}
            {tab === 'leaderboard' && (
              <div className="flex flex-1 min-h-0 flex-col p-3 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 rounded-lg border border-cyan-400/25 bg-[#0c142a] p-1">
                    <button
                      type="button"
                      onClick={() => setLbTab('coins')}
                      className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold ${
                        lbTab === 'coins' ? 'bg-amber-400 text-[#0f1318]' : 'text-cyan-100 hover:bg-white/10'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" /> Монеты
                    </button>
                    <button
                      type="button"
                      onClick={() => setLbTab('playtime')}
                      className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold ${
                        lbTab === 'playtime' ? 'bg-cyan-400 text-[#071521]' : 'text-cyan-100 hover:bg-white/10'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" /> Время игры
                    </button>
                    <button
                      type="button"
                      onClick={() => setLbTab('online')}
                      className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold ${
                        lbTab === 'online' ? 'bg-emerald-400 text-[#051610]' : 'text-cyan-100 hover:bg-white/10'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" /> В сети ({onlinePlayers.length})
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={loadLeaderboard}
                    disabled={loadingLb}
                    className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-[#121e3b] px-3 py-1.5 text-xs font-bold text-cyan-200 hover:border-cyan-300"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingLb ? 'animate-spin' : ''}`} />
                    <span>Обновить</span>
                  </button>
                </div>

                <div className="tycoon-scroll flex-1 overflow-y-auto space-y-2 pr-1">
                  {sortedPlayers.length === 0 ? (
                    <div className="rounded-xl border border-cyan-400/20 bg-[#0d162e]/80 p-6 text-center text-xs text-cyan-200/80">
                      {loadingLb ? 'Загрузка реальных игроков...' : 'Пока нет игроков в этой категории.'}
                    </div>
                  ) : (
                    sortedPlayers.map((p, idx) => {
                      const isMe = p.uid === user.uid;
                      const isFriend = friendUids.has(p.uid);
                      const isOnlineNow = p.isOnline && nowMs - p.lastSeenMs <= 180_000;
                      return (
                        <div
                          key={p.uid}
                          className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 ${
                            isMe
                              ? 'border-amber-400/55 bg-gradient-to-r from-amber-500/18 to-indigo-900/40'
                              : 'border-cyan-400/25 bg-gradient-to-r from-[#121e3b]/90 to-[#1c163a]/90'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/35 font-mono-num text-xs font-extrabold text-amber-300">
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-sm font-bold text-white truncate">
                                <span
                                  className={`h-2 w-2 shrink-0 rounded-full ${
                                    isOnlineNow ? 'bg-emerald-400' : 'bg-slate-500'
                                  }`}
                                />
                                <span className="truncate">
                                  {p.displayName} {isMe ? '(Вы)' : ''}
                                </span>
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[11px] font-mono-num text-cyan-200/85">
                                <span>Цехов: {p.unlockedCount}/50</span>
                                <span>·</span>
                                <span>Уровней: {p.totalLevels}</span>
                                <span>·</span>
                                <span>★ {formatCompactNumber(p.prestigeStars)}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="text-right font-mono-num">
                              {lbTab === 'playtime' ? (
                                <div className="text-sm font-extrabold text-cyan-300">
                                  {formatDuration(p.playTimeSeconds)}
                                </div>
                              ) : (
                                <div className="text-sm font-extrabold text-amber-300">
                                  {formatMoney(p.lifetimeCash)}
                                </div>
                              )}
                              <div className="text-[11px] text-rose-300">♦ {formatRubies(p.rubies)} Руб.</div>
                            </div>

                            {!isMe && !isFriend && (
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() => handleAddFriend(p)}
                                className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-300/60 border-b-2 border-b-emerald-900 bg-gradient-to-b from-emerald-400 to-emerald-600 px-3 py-1.5 text-xs font-extrabold text-[#051610] hover:brightness-110"
                              >
                                <UserPlus className="h-3.5 w-3.5" />
                                <span>Добавить в друзья</span>
                              </button>
                            )}
                            {!isMe && isFriend && (
                              <button
                                type="button"
                                onClick={() => {
                                  const pair = friendships.find((f) => f.userA === p.uid || f.userB === p.uid);
                                  if (pair) setSelectedPairId(pair.pairId);
                                  setTab('chat');
                                }}
                                className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-cyan-300/50 bg-cyan-500/20 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/30"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                                <span>Чат</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: IN-GAME MAIL (FRIEND REQUESTS & LETTERS) */}
            {tab === 'mail' && (
              <div className="grid flex-1 min-h-0 grid-cols-1 md:grid-cols-[1.3fr_1fr] gap-3 p-3 sm:p-4 overflow-hidden">
                {/* Inbox */}
                <div className="tycoon-scroll flex flex-col gap-2 overflow-y-auto pr-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                    Входящая почта и заявки в друзья ({mail.length})
                  </h3>
                  {mail.length === 0 ? (
                    <div className="rounded-lg border border-cyan-400/20 bg-[#0d162e]/80 p-5 text-center text-xs text-cyan-200/75">
                      Почтовый ящик пуст. Добавляйте игроков во вкладке «Рейтинг → В сети»!
                    </div>
                  ) : (
                    mail.map((m) => (
                      <div
                        key={m.id}
                        onClick={() => m.status === 'unread' && void markMailRead(m.id)}
                        className={`rounded-lg border p-3 space-y-2 ${
                          m.status === 'unread'
                            ? 'border-amber-400/60 bg-gradient-to-r from-amber-500/15 to-[#17213d]'
                            : 'border-cyan-400/25 bg-[#101933]/85'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-extrabold text-amber-300">
                            {m.type === 'friend_request' ? 'Заявка в друзья' : 'Письмо'} · от {m.fromName}
                          </div>
                          <span className="text-[11px] font-mono-num text-cyan-200/70">
                            {m.status === 'accepted'
                              ? 'Принято ✓'
                              : m.status === 'declined'
                              ? 'Отклонено'
                              : m.status === 'unread'
                              ? 'Новое'
                              : 'Прочитано'}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-white">{m.subject}</div>
                        <p className="text-xs text-cyan-100/85">{m.body}</p>

                        {m.type === 'friend_request' && m.status !== 'accepted' && m.status !== 'declined' && (
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void respondToFriendRequest(user, m, true).then(() => {
                                  setStatusNote(`${m.fromName} добавлен в друзья! Перейдите в «Чат и Обмен» ✓`);
                                });
                              }}
                              className="flex min-h-[36px] items-center gap-1 rounded-lg bg-gradient-to-b from-emerald-400 to-emerald-600 px-3 py-1.5 text-xs font-extrabold text-[#051610]"
                            >
                              <Check className="h-3.5 w-3.5" /> Принять в друзья
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void respondToFriendRequest(user, m, false);
                              }}
                              className="min-h-[36px] rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/15"
                            >
                              Отклонить
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* Compose Letter */}
                <form
                  onSubmit={handleSendLetter}
                  className="flex flex-col gap-2.5 rounded-xl border border-cyan-400/25 bg-[#0f1833]/90 p-3.5 self-start"
                >
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Отправить письмо игроку
                  </h3>
                  <select
                    value={composeTargetUid}
                    onChange={(e) => setComposeTargetUid(e.target.value)}
                    className="rounded-lg border border-cyan-400/30 bg-[#091022] px-3 py-2 text-xs text-white"
                  >
                    <option value="">Выберите получателя...</option>
                    {players
                      .filter((p) => p.uid !== user.uid)
                      .map((p) => (
                        <option key={p.uid} value={p.uid}>
                          {p.displayName}
                        </option>
                      ))}
                    {friendships.map((f) => {
                      const fUid = f.userA === user.uid ? f.userB : f.userA;
                      const fName = f.userA === user.uid ? f.nameB : f.nameA;
                      if (players.some((p) => p.uid === fUid)) return null;
                      return (
                        <option key={fUid} value={fUid}>
                          {fName} (Друг)
                        </option>
                      );
                    })}
                  </select>
                  <input
                    type="text"
                    placeholder="Тема письма"
                    maxLength={80}
                    value={composeSubject}
                    onChange={(e) => setComposeSubject(e.target.value)}
                    className="rounded-lg border border-cyan-400/30 bg-[#091022] px-3 py-2 text-xs text-white placeholder:text-cyan-200/40"
                  />
                  <textarea
                    rows={4}
                    placeholder="Текст письма..."
                    maxLength={500}
                    value={composeBody}
                    onChange={(e) => setComposeBody(e.target.value)}
                    className="rounded-lg border border-cyan-400/30 bg-[#091022] px-3 py-2 text-xs text-white placeholder:text-cyan-200/40"
                  />
                  <button
                    type="submit"
                    disabled={busyAction || !composeTargetUid || !composeBody.trim()}
                    className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 px-4 py-2 text-xs font-extrabold text-[#0f1318] disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Отправить письмо</span>
                  </button>
                </form>
              </div>
            )}

            {/* TAB 3: FRIEND CHAT + SEPARATE LEFT-SIDE FACTORY RIGHTS & RUBY TRADE PANEL */}
            {tab === 'chat' && (
              <div className="flex flex-1 min-h-0 flex-col p-3 sm:p-4 gap-2.5 overflow-hidden">
                {friendships.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-cyan-400/25 bg-[#0e1730]/80 p-6 text-center space-y-2">
                    <Users className="h-8 w-8 text-cyan-300" />
                    <div className="text-sm font-bold text-white">У вас пока нет друзей</div>
                    <p className="max-w-sm text-xs text-cyan-200/80">
                      Добавьте игроков во вкладке «Рейтинг → В сети» и дождитесь принятия заявки в «Почте». После этого откроется чат, выдача прав и продажа/обмен заводами за Рубины!
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Friends Selector Strip */}
                    <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto pb-1">
                      {friendships.map((f) => {
                        const fName = f.userA === user.uid ? f.nameB : f.nameA;
                        const active = f.pairId === activePair?.pairId;
                        return (
                          <button
                            key={f.pairId}
                            type="button"
                            onClick={() => setSelectedPairId(f.pairId)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                              active
                                ? 'bg-gradient-to-r from-cyan-400 to-sky-500 text-[#061321]'
                                : 'border border-cyan-400/25 bg-[#121d3a] text-cyan-100 hover:bg-[#1a294d]'
                            }`}
                          >
                            {fName}
                          </button>
                        );
                      })}
                    </div>

                    {activePair && (
                      <div className="grid flex-1 min-h-0 grid-cols-1 md:grid-cols-[0.95fr_1.35fr] gap-3 overflow-hidden">
                        {/* LEFT PANEL (SEPARATE FROM CHAT MESSAGES): RIGHTS & FACTORY TRADE FOR RUBIES */}
                        <div
                          data-testid="chat-left-trade-panel"
                          className="tycoon-scroll flex flex-col gap-3 overflow-y-auto rounded-xl border border-rose-400/35 bg-gradient-to-b from-[#1f1234] via-[#171636] to-[#101c33] p-3"
                        >
                          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                            <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-rose-300">
                              <ArrowLeftRight className="h-3.5 w-3.5" /> Обмен и Права
                            </span>
                            <span className="font-mono-num text-xs font-bold text-rose-300">
                              ♦ {formatRubies(state.rubies)} Руб.
                            </span>
                          </div>

                          {/* Co-op Factory Rights */}
                          <div className="rounded-lg border border-cyan-400/25 bg-black/25 p-2.5 space-y-2">
                            <div className="flex items-center justify-between text-xs font-bold text-cyan-200">
                              <span className="flex items-center gap-1.5">
                                <KeyRound className="h-3.5 w-3.5 text-amber-300" />
                                Права на ваш завод
                              </span>
                              <span className={myRightsGranted ? 'text-emerald-300' : 'text-stone-400'}>
                                {myRightsGranted ? 'Выданы' : 'Закрыты'}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => void toggleFactoryRights(activePair, user.uid, !myRightsGranted)}
                              className={`flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold ${
                                myRightsGranted
                                  ? 'border border-rose-400/40 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                                  : 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-[#051610]'
                              }`}
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              <span>
                                {myRightsGranted
                                  ? `Отозвать права у ${friendName}`
                                  : `Выдать права ${friendName}`}
                              </span>
                            </button>
                            {friendRightsGranted && (
                              <div className="text-[11px] font-semibold text-emerald-300">
                                ✓ {friendName} выдал вам права управления!
                              </div>
                            )}
                          </div>

                          {/* Active Incoming / Outgoing Offer */}
                          {activeOffer && activeOffer.status === 'pending' ? (
                            <div className="rounded-lg border border-amber-400/50 bg-amber-500/12 p-3 space-y-2">
                              <div className="text-xs font-extrabold text-amber-300">
                                {activeOffer.offerType === 'sell'
                                  ? 'Продажа всего завода'
                                  : 'Обмен заводами + доплата'}
                              </div>
                                {activeOffer.sellerSnapshot && (
                                <div className="text-[11px] font-mono-num text-white/90 space-y-0.5">
                                  <div>Цехов открыто: {activeOffer.sellerSnapshot.unlockedCount}/50</div>
                                  <div>Сумма уровней: {activeOffer.sellerSnapshot.totalLevels}</div>
                                  <div>Престиж: ★ {formatCompactNumber(activeOffer.sellerSnapshot.prestigeStars)}</div>
                                </div>
                              )}
                              <div className="font-mono-num text-sm font-extrabold text-rose-300">
                                Цена: {activeOffer.rubyPrice} ♦ Рубинов
                              </div>

                              {activeOffer.buyerUid === user.uid ? (
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    disabled={busyAction || state.rubies < activeOffer.rubyPrice}
                                    onClick={handleAcceptTrade}
                                    className="flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-lg bg-gradient-to-b from-rose-400 to-rose-600 px-3 py-1.5 text-xs font-extrabold text-white disabled:opacity-50"
                                  >
                                    <Gem className="h-3.5 w-3.5" />
                                    <span>
                                      {activeOffer.offerType === 'sell' ? 'Купить завод' : 'Обменять'} ({activeOffer.rubyPrice} ♦)
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => void updateTradeOfferStatus(activePair, 'declined')}
                                    className="min-h-[38px] rounded-lg border border-white/15 px-3 py-1.5 text-xs text-stone-300"
                                  >
                                    Нет
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => void updateTradeOfferStatus(activePair, 'none')}
                                  className="min-h-[36px] w-full rounded-lg border border-white/15 bg-white/5 text-xs font-semibold text-stone-200"
                                >
                                  Отменить предложение
                                </button>
                              )}
                            </div>
                          ) : (
                            <div className="rounded-lg border border-rose-400/25 bg-black/25 p-2.5 space-y-2.5">
                              <div className="text-xs font-bold text-white">
                                Продать / обменять ваш завод
                              </div>
                              <div className="text-[11px] font-mono-num text-cyan-200/80">
                                Ваш завод: {mySnapshot.unlockedCount}/50 цехов · {mySnapshot.totalLevels} ур. · ★ {formatCompactNumber(mySnapshot.prestigeStars)}
                              </div>
                              <div className="grid grid-cols-2 gap-1">
                                <button
                                  type="button"
                                  onClick={() => setOfferType('sell')}
                                  className={`rounded-md py-1.5 text-[11px] font-bold ${
                                    offerType === 'sell'
                                      ? 'bg-rose-500 text-white'
                                      : 'bg-white/5 text-cyan-100'
                                  }`}
                                >
                                  Продать завод
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setOfferType('swap')}
                                  className={`rounded-md py-1.5 text-[11px] font-bold ${
                                    offerType === 'swap'
                                      ? 'bg-rose-500 text-white'
                                      : 'bg-white/5 text-cyan-100'
                                  }`}
                                >
                                  Обмен + доплата
                                </button>
                              </div>
                              <label className="block text-[11px] text-rose-200">
                                Цена / доплата в Рубинах (♦):
                                <input
                                  type="number"
                                  min={1}
                                  max={9999}
                                  value={offerRubyPrice}
                                  onChange={(e) => setOfferRubyPrice(e.target.value)}
                                  className="mt-1 w-full rounded-lg border border-rose-400/35 bg-[#091022] px-2.5 py-1.5 font-mono-num text-xs text-white"
                                />
                              </label>
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={handleSendTradeOffer}
                                className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-rose-300/60 border-b-2 border-b-rose-900 bg-gradient-to-b from-rose-400 to-rose-600 px-3 py-1.5 text-xs font-extrabold text-white hover:brightness-110"
                              >
                                <ArrowLeftRight className="h-3.5 w-3.5" />
                                <span>Предложить {friendName}</span>
                              </button>
                            </div>
                          )}
                        </div>

                        {/* RIGHT PANEL: REAL-TIME FRIEND CHAT MESSAGES */}
                        <div className="flex min-h-0 flex-col rounded-xl border border-cyan-400/25 bg-[#0c142a]/90 p-3">
                          <div className="mb-2 flex shrink-0 items-center justify-between border-b border-white/10 pb-2 text-xs font-bold text-cyan-200">
                            <span>Чат с {friendName}</span>
                            <span className="text-[11px] text-cyan-300/70">Живой канал</span>
                          </div>

                          <div className="tycoon-scroll flex-1 space-y-2 overflow-y-auto pr-1">
                            {chatMessages.length === 0 ? (
                              <div className="py-8 text-center text-xs text-cyan-200/60">
                                Начните переписку или предложите обмен заводом слева!
                              </div>
                            ) : (
                              chatMessages.map((msg) => {
                                const mine = msg.senderUid === user.uid;
                                return (
                                  <div
                                    key={msg.id}
                                    className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                                  >
                                    <div
                                      className={`max-w-[85%] rounded-lg px-3 py-2 text-xs ${
                                        mine
                                          ? 'bg-gradient-to-r from-cyan-500 to-sky-600 text-white'
                                          : 'border border-cyan-400/25 bg-[#152244] text-cyan-50'
                                      }`}
                                    >
                                      <div className="mb-0.5 text-[10px] font-bold opacity-75">
                                        {msg.senderName}
                                      </div>
                                      <div>{msg.text}</div>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>

                          <form onSubmit={handleSendChat} className="mt-2.5 flex shrink-0 gap-2">
                            <input
                              type="text"
                              placeholder={`Написать ${friendName}...`}
                              maxLength={400}
                              value={chatInput}
                              onChange={(e) => setChatInput(e.target.value)}
                              className="flex-1 rounded-lg border border-cyan-400/30 bg-[#081020] px-3 py-2 text-xs text-white placeholder:text-cyan-200/40"
                            />
                            <button
                              type="submit"
                              disabled={!chatInput.trim()}
                              className="flex min-h-[38px] items-center gap-1 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 px-3.5 py-2 text-xs font-extrabold text-[#0f1318] disabled:opacity-50"
                            >
                              <Send className="h-3.5 w-3.5" />
                            </button>
                          </form>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
