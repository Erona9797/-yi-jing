import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GAME_META, GAME_ORDER, IMAGES } from '../data/initialData';
import { getLocalizedProfileHonorTitle, getLocalizedRankTitle } from '../i18n/gameTerms';
import { canUserMessageTarget, isPlayerRecentlyOnline } from '../services/socialService';
import type {
  FriendRequestItem,
  FriendRequestSource,
  PublicPlayerProfile,
} from '../types';
import { MiniTierMedal } from './MedalArt';
import { ResilientImage } from './ResilientImage';
import { AnimatedModal } from './AnimatedOverlay';

interface PlayerProfileModalProps {
  open: boolean;
  loading?: boolean;
  player: PublicPlayerProfile | null;
  notFoundName?: string | null;
  source: FriendRequestSource;
  relationship: {
    status: 'self' | 'friends' | 'incoming_pending' | 'outgoing_pending' | 'none';
    request?: FriendRequestItem;
  };
  busy?: boolean;
  feedback?: { tone: 'success' | 'error'; text: string } | null;
  onClose: () => void;
  onAddFriend: (player: PublicPlayerProfile, source: FriendRequestSource) => void;
  onAcceptRequest: (req: FriendRequestItem) => void;
  onDeclineRequest: (requestId: string) => void;
  onCancelRequest: (requestId: string) => void;
  onRemoveFriend: (targetUid: string) => void;
  onStartChat: (player: PublicPlayerProfile) => void;
  onGoSearch?: () => void;
}

export function PlayerProfileModal({
  open,
  loading = false,
  player,
  notFoundName,
  source,
  relationship,
  busy = false,
  feedback,
  onClose,
  onAddFriend,
  onAcceptRequest,
  onDeclineRequest,
  onCancelRequest,
  onRemoveFriend,
  onStartChat,
  onGoSearch,
}: PlayerProfileModalProps) {
  const { t, i18n } = useTranslation();
  const [confirmUnfriend, setConfirmUnfriend] = useState(false);

  const isOnline = isPlayerRecentlyOnline(player);
  const isFriend = relationship.status === 'friends';
  const msgPerm = canUserMessageTarget(player, isFriend);
  const nationalityLabel = player?.nationality
    ? (() => {
        const key = `nationalities.${player.nationality}`;
        const translated = t(key, { defaultValue: '' });
        if (translated) return translated;
        try {
          if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
            const dn = new Intl.DisplayNames([i18n.language || 'zh-TW'], { type: 'region' });
            const resolved = dn.of(player.nationality);
            if (resolved) return resolved;
          }
        } catch {
          // ignore invalid region code
        }
        return player.nationality;
      })()
    : null;

  return (
    <AnimatedModal
      open={open}
      variant="sheet"
      backdropClassName="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#140D07]/65 backdrop-blur-xs p-0 sm:p-4"
      cardClassName="w-full max-w-md imperial-card rounded-t-3xl sm:rounded-2xl px-5 pt-5 sm:px-6 sm:pt-6 pb-[max(2.25rem,calc(env(safe-area-inset-bottom)+1.5rem))] shadow-2xl flex flex-col gap-4 max-h-[88dvh] overflow-y-auto overscroll-contain"
      role="dialog"
      ariaLabelledBy="other-player-profile-title"
      onBackdropClick={() => {
        setConfirmUnfriend(false);
        onClose();
      }}
    >
        <div className="sm:hidden w-10 h-1 rounded-full bg-line mx-auto -mt-1.5" />

        <div className="flex items-center justify-between gap-2">
          <h2 id="other-player-profile-title" className="font-headline text-headline-sm text-ink truncate">
            {player ? player.name : t('social.viewProfile')}
          </h2>
          <button
            type="button"
            onClick={() => {
              setConfirmUnfriend(false);
              onClose();
            }}
            aria-label={t('common.closeWindow')}
            className="w-10 h-10 rounded-full bg-surface-2 text-ink inline-flex items-center justify-center cursor-pointer hover:bg-primary-soft shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {loading ? (
          <div className="py-10 flex flex-col items-center justify-center gap-3 text-ink-2">
            <span className="material-symbols-outlined text-[28px] text-primary animate-spin">
              progress_activity
            </span>
            <p className="font-body text-body-md">{t('social.searchingPlayer')}</p>
          </div>
        ) : !player ? (
          <div className="py-6 flex flex-col items-center text-center gap-3.5">
            <span className="w-14 h-14 rounded-2xl bg-surface-2 border border-line text-ink-2 inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-[28px]">person_search</span>
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="font-headline text-headline-sm text-ink">
                {t('social.playerNotFoundTitle')}
              </h3>
              <p className="font-body text-body-md text-ink-2 leading-relaxed">
                {t('social.playerNotFoundDesc', { name: notFoundName || t('common.opponent') })}
              </p>
            </div>
            {onGoSearch && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoSearch();
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl btn-imperial-gold font-label text-label-md font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">search</span>
                <span>{t('social.goSearchPlayers')}</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Obsidian Player Crest */}
            <div className="relative overflow-hidden imperial-obsidian rounded-2xl p-4 text-[#FFF6DE] flex flex-col gap-3.5">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative shrink-0">
                  <div className="p-[2px] rounded-full bg-gradient-to-br from-[#F3D180] via-[#C18931] to-[#6E4916]">
                    <ResilientImage
                      src={player.avatarUrl || IMAGES.avatar_lin}
                      alt={player.name}
                      className="w-14 h-14 rounded-full object-cover border border-[#FFF4D6]/60"
                    />
                  </div>
                  {player.showOnlineStatus && (
                    <span
                      title={isOnline ? t('social.online') : t('social.offline')}
                      className={`absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full ring-2 ring-[#1A120A] ${
                        isOnline ? 'bg-emerald-400' : 'bg-[#8E7B62]'
                      }`}
                    />
                  )}
                </div>

                <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-headline text-headline-sm text-[#FFF9E8] truncate">
                      {player.name}
                    </span>
                    {player.showOnlineStatus && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-label font-semibold shrink-0 ${
                          isOnline
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                            : 'bg-white/10 text-[#C9B391]'
                        }`}
                      >
                        {isOnline ? t('social.online') : t('social.offline')}
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-sm text-[#E3CFAF] truncate">
                    {getLocalizedProfileHonorTitle(t, player.rankTitle)}
                    {nationalityLabel ? ` · ${nationalityLabel}` : ''}
                  </p>
                  {player.bio && (
                    <p className="font-body text-[12px] text-[#CDB792] leading-snug line-clamp-2 pt-0.5">
                      {player.bio}
                    </p>
                  )}
                </div>
              </div>

              {/* Career Summary */}
              <div className="grid grid-cols-3 gap-2 border-t border-[#E9C479]/25 pt-3">
                <div className="rounded-xl bg-white/5 border border-[#E9C479]/18 py-1.5 px-1 flex flex-col items-center text-center">
                  <span className="font-headline text-headline-sm text-[#FCE2A6] tabular-nums">
                    {player.totalGames}
                  </span>
                  <span className="font-label text-[10px] text-[#E0C89B] truncate max-w-full">
                    {t('profile.totalEightGames')}
                  </span>
                </div>
                <div className="rounded-xl bg-white/5 border border-[#E9C479]/18 py-1.5 px-1 flex flex-col items-center text-center">
                  <span className="font-headline text-headline-sm text-[#FFF9E8] tabular-nums">
                    {player.winRate}%
                  </span>
                  <span className="font-label text-[10px] text-[#E0C89B] truncate max-w-full">
                    {t('profile.overallWinRate')}
                  </span>
                </div>
                <div className="rounded-xl bg-white/5 border border-[#E9C479]/18 py-1.5 px-1 flex flex-col items-center text-center">
                  <span className="font-headline text-headline-sm text-[#FFF9E8] tabular-nums">
                    {player.unlockedBadges}
                  </span>
                  <span className="font-label text-[10px] text-[#E0C89B] truncate max-w-full">
                    {t('profile.unlockedMedals')}
                  </span>
                </div>
              </div>

              {(player.goldBadges > 0 || player.silverBadges > 0 || player.bronzeBadges > 0) && (
                <div className="flex items-center justify-center gap-4 text-[11px] font-label text-[#E8D5B3] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <MiniTierMedal tier="gold" className="w-3.5 h-4" />
                    <span>{t('profile.gold', { count: player.goldBadges })}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MiniTierMedal tier="silver" className="w-3.5 h-4" />
                    <span>{t('profile.silver', { count: player.silverBadges })}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MiniTierMedal tier="bronze" className="w-3.5 h-4" />
                    <span>{t('profile.bronze', { count: player.bronzeBadges })}</span>
                  </span>
                </div>
              )}
            </div>

            {/* 8-Game Compact Ranks */}
            {player.gameRanks && Object.keys(player.gameRanks).length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="font-label text-label-md text-ink-2">
                  {t('profile.gameRanksTitle')}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {GAME_ORDER.map((gType) => {
                    const summary = player.gameRanks?.[gType];
                    if (!summary) return null;
                    const gName = t(`games.${gType}.shortName`, {
                      defaultValue: GAME_META[gType].shortName,
                    });
                    return (
                      <div
                        key={gType}
                        className="rounded-xl bg-background border border-line/80 px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex flex-col min-w-0">
                          <span className="font-title text-[13px] text-ink truncate">{gName}</span>
                          <span className="font-label text-[11px] text-primary truncate">
                            {getLocalizedRankTitle(t, summary.rankTitle, summary.elo)}
                          </span>
                        </div>
                        <span className="font-label text-[12px] font-bold text-ink tabular-nums shrink-0">
                          {summary.elo}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Inline Feedback */}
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

            {/* Social Action Controls */}
            {relationship.status !== 'self' && (
              <div className="flex flex-col gap-2.5 pt-1">
                {/* Primary Row: Friend State + Message Button */}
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

                  {/* Message Button */}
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

                {/* Decline button if incoming request */}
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

                {/* Privacy notices when actions are restricted */}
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

                {/* Unfriend two-step confirmation */}
                {relationship.status === 'friends' && (
                  <div className="pt-1 border-t border-line/70">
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
              </div>
            )}
          </>
        )}
        <div aria-hidden="true" className="h-2 shrink-0" />
    </AnimatedModal>
  );
}
