import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HeaderActionIcon } from '../components/NavTabIcon';
import { getLocalizedProfileHonorTitle } from '../i18n/gameTerms';
import { canUserMessageTarget, isPlayerRecentlyOnline } from '../services/socialService';
import type {
  FriendRequestItem,
  FriendRequestSource,
  GameType,
  MatchRecord,
  PublicPlayerProfile,
} from '../types';
import type { VisitedPlayerProfileBundle } from '../utils/visitedPlayerProfile';
import { ProfileScreen } from './ProfileScreen';

interface PlayerProfileHeaderProps {
  player: PublicPlayerProfile | null;
  loading?: boolean;
  onBack: () => void;
}

export function PlayerProfileHeader({
  player,
  loading = false,
  onBack,
}: PlayerProfileHeaderProps) {
  const { t } = useTranslation();
  const isOnline = isPlayerRecentlyOnline(player);
  const subtitle = loading
    ? t('social.searchingPlayer')
    : player
    ? [
        getLocalizedProfileHonorTitle(t, player.rankTitle),
        player.showOnlineStatus ? (isOnline ? t('social.online') : t('social.offline')) : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : t('social.viewProfile');

  return (
    <header className="sticky top-0 z-30 imperial-topbar backdrop-blur-md px-page-margin sm:px-5 md:px-6 py-2.5 flex items-center justify-between gap-2.5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-4 h-[1px] bg-gradient-to-r from-transparent via-[#D7A74E]/80 to-transparent"
      />
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label={t('common.back')}
          className="inline-flex items-center justify-center w-11 h-11 rounded-full imperial-topbar-btn cursor-pointer shrink-0"
        >
          <HeaderActionIcon kind="back" className="w-[20px] h-[20px]" />
        </button>
        <span
          aria-hidden="true"
          className="w-[3px] h-8 rounded-full bg-gradient-to-b from-[#E7BC66] via-[#B88028] to-[#8C5B14] shrink-0"
        />
        <div className="flex flex-col min-w-0">
          <h1 className="font-serif text-[19px] sm:text-[21px] font-bold tracking-[0.06em] text-[#231507] truncate leading-tight">
            {player ? player.name : t('social.viewProfile')}
          </h1>
          <span className="font-label text-[11.5px] sm:text-label-md text-[#855C22] tracking-[0.03em] truncate mt-0.5">
            {subtitle}
          </span>
        </div>
      </div>
    </header>
  );
}

interface PlayerProfilePageProps {
  loading?: boolean;
  player: PublicPlayerProfile | null;
  bundle: VisitedPlayerProfileBundle | null;
  notFoundName?: string | null;
  source: FriendRequestSource;
  relationship: {
    status: 'self' | 'friends' | 'incoming_pending' | 'outgoing_pending' | 'none';
    request?: FriendRequestItem;
  };
  busy?: boolean;
  feedback?: { tone: 'success' | 'error'; text: string } | null;
  onAddFriend: (player: PublicPlayerProfile, source: FriendRequestSource) => void;
  onAcceptRequest: (req: FriendRequestItem) => void;
  onDeclineRequest: (requestId: string) => void;
  onCancelRequest: (requestId: string) => void;
  onRemoveFriend: (targetUid: string) => void;
  onStartChat: (player: PublicPlayerProfile) => void;
  onGoSearch?: () => void;
  onOpenGameProfile: (gameType: GameType) => void;
  onOpenReplay: (record: MatchRecord) => void;
  onInspectOpponent?: (opponentName: string, opponentUid?: string) => void;
}

export function PlayerProfilePage({
  loading = false,
  player,
  bundle,
  notFoundName,
  source,
  relationship,
  busy = false,
  feedback,
  onAddFriend,
  onAcceptRequest,
  onDeclineRequest,
  onCancelRequest,
  onRemoveFriend,
  onStartChat,
  onGoSearch,
  onOpenGameProfile,
  onOpenReplay,
  onInspectOpponent,
}: PlayerProfilePageProps) {
  const { t } = useTranslation();
  const [confirmUnfriend, setConfirmUnfriend] = useState(false);

  useEffect(() => {
    setConfirmUnfriend(false);
  }, [player?.uid]);

  if (loading) {
    return (
      <div className="imperial-card rounded-2xl py-16 px-6 flex flex-col items-center justify-center gap-3 text-ink-2">
        <span className="material-symbols-outlined text-[32px] text-primary animate-spin">
          progress_activity
        </span>
        <p className="font-body text-body-md">{t('social.searchingPlayer')}</p>
      </div>
    );
  }

  if (!player || !bundle) {
    return (
      <div className="imperial-card rounded-2xl py-12 px-6 flex flex-col items-center text-center gap-4">
        <span className="w-16 h-16 rounded-2xl bg-surface-2 border border-line text-ink-2 inline-flex items-center justify-center">
          <span className="material-symbols-outlined text-[30px]">person_search</span>
        </span>
        <div className="flex flex-col gap-1.5 max-w-md">
          <h2 className="font-headline text-headline-sm text-ink">
            {t('social.playerNotFoundTitle')}
          </h2>
          <p className="font-body text-body-md text-ink-2 leading-relaxed">
            {t('social.playerNotFoundDesc', { name: notFoundName || t('common.opponent') })}
          </p>
        </div>
        {onGoSearch && (
          <button
            type="button"
            onClick={onGoSearch}
            className="min-h-[44px] px-5 py-2.5 rounded-xl btn-imperial-gold font-label text-label-md font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">search</span>
            <span>{t('social.goSearchPlayers')}</span>
          </button>
        )}
      </div>
    );
  }

  const isOnline = isPlayerRecentlyOnline(player);
  const isFriend = relationship.status === 'friends';
  const msgPerm = canUserMessageTarget(player, isFriend);

  const visitorActionSlot =
    relationship.status === 'self' ? null : (
      <section className="imperial-card rounded-2xl p-3.5 sm:p-4 flex flex-col gap-2.5">
        {feedback && (
          <div
            role="status"
            className={`rounded-xl px-3.5 py-2.5 font-body text-body-sm border ${
              feedback.tone === 'success'
                ? 'bg-success/10 border-success/35 text-success'
                : 'bg-danger/10 border-danger/35 text-danger'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          {relationship.status === 'none' && (
            <button
              type="button"
              disabled={busy || !player.allowFriendRequests}
              onClick={() => onAddFriend(player, source)}
              className={`min-h-[46px] px-3.5 py-2 rounded-xl font-label text-label-md font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                player.allowFriendRequests
                  ? 'btn-imperial-gold'
                  : 'bg-surface-2 border border-line text-ink-2 opacity-65 cursor-not-allowed'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">
                {player.allowFriendRequests ? 'person_add' : 'lock'}
              </span>
              <span className="truncate">{t('social.addFriend')}</span>
            </button>
          )}

          {relationship.status === 'outgoing_pending' && relationship.request && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onCancelRequest(relationship.request!.id)}
              className="min-h-[46px] px-3.5 py-2 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-md font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-primary-soft cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">hourglass_top</span>
              <span className="truncate">{t('social.cancelRequest')}</span>
            </button>
          )}

          {relationship.status === 'incoming_pending' && relationship.request && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onAcceptRequest(relationship.request!)}
              className="min-h-[46px] px-3.5 py-2 rounded-xl btn-imperial-gold font-label text-label-md font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">check</span>
              <span className="truncate">{t('social.accept')}</span>
            </button>
          )}

          {relationship.status === 'friends' && (
            <div className="min-h-[46px] px-3.5 py-2 rounded-xl bg-success/10 border border-success/35 text-success font-label text-label-md font-semibold inline-flex items-center justify-center gap-1.5">
              <span className="material-symbols-outlined text-[18px]">how_to_reg</span>
              <span className="truncate">{t('social.alreadyFriends')}</span>
            </div>
          )}

          <button
            type="button"
            disabled={busy || !msgPerm.allowed}
            onClick={() => onStartChat(player)}
            className={`min-h-[46px] px-3.5 py-2 rounded-xl font-label text-label-md font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              msgPerm.allowed
                ? 'btn-imperial-walnut'
                : 'bg-surface-2 border border-line text-ink-2 opacity-65 cursor-not-allowed'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">chat</span>
            <span className="truncate">{t('social.startChat')}</span>
          </button>
        </div>

        {relationship.status === 'incoming_pending' && relationship.request && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onDeclineRequest(relationship.request!.id)}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-surface-2 border border-line text-ink-2 font-label text-label-md hover:text-ink cursor-pointer"
          >
            {t('social.decline')}
          </button>
        )}

        {relationship.status === 'none' && !player.allowFriendRequests && (
          <p className="font-body text-body-sm text-ink-2 text-center">
            {t('social.friendReqDisabled')}
          </p>
        )}
        {!msgPerm.allowed && (
          <p className="font-body text-body-sm text-ink-2 text-center">
            {msgPerm.reason === 'disabled'
              ? t('social.msgDisabledNotice')
              : t('social.msgFriendsOnlyNotice')}
          </p>
        )}

        {relationship.status === 'friends' && (
          <div className="pt-1.5 border-t border-line/70">
            {!confirmUnfriend ? (
              <button
                type="button"
                onClick={() => setConfirmUnfriend(true)}
                className="w-full min-h-[40px] rounded-xl text-danger/85 hover:bg-danger/8 font-label text-label-md inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">person_remove</span>
                <span>{t('social.unfriend')}</span>
              </button>
            ) : (
              <div className="rounded-xl bg-danger/8 border border-danger/30 p-3 flex flex-col gap-2">
                <p className="font-body text-body-sm text-ink text-center">
                  {t('social.unfriendConfirm', { name: player.name })}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmUnfriend(false)}
                    className="min-h-[38px] rounded-lg bg-surface border border-line text-ink font-label text-label-sm cursor-pointer"
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setConfirmUnfriend(false);
                      onRemoveFriend(player.uid);
                    }}
                    className="min-h-[38px] rounded-lg bg-danger text-white font-label text-label-sm font-bold cursor-pointer"
                  >
                    {t('social.unfriend')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    );

  return (
    <ProfileScreen
      key={player.uid}
      profile={bundle.profile}
      gameStats={bundle.gameStats}
      badges={bundle.badges}
      records={bundle.records}
      activities={bundle.activities}
      showOnlineStatus={player.showOnlineStatus}
      isOnline={isOnline}
      visitorActionSlot={visitorActionSlot}
      onOpenGameProfile={onOpenGameProfile}
      onOpenReview={onOpenReplay}
      onInspectOpponent={onInspectOpponent}
    />
  );
}
