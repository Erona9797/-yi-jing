import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import { BACKDROP_MOTION, SHEET_CARD_MOTION } from '../components/AnimatedOverlay';
import { ResilientImage } from '../components/ResilientImage';
import { GAME_META, GAME_ORDER } from '../data/initialData';
import { GENDER_OPTIONS, NATIONALITY_CODES } from '../data/profileOptions';
import {
  getLocalizedProfileTagLabel,
  MAX_PROFILE_TAGS,
  sanitizeProfileTags,
} from '../data/profileTags';
import { applyAppLanguage, SUPPORTED_LANGUAGES } from '../i18n';
import {
  getLocalizedPreferredGame,
  getLocalizedProfileHonorTitle,
} from '../i18n/gameTerms';
import { submitUserFeedback, subscribeMyFeedback } from '../services/feedbackService';
import {
  checkNicknameAvailability,
  claimUniqueNickname,
  normalizeNickname,
  normalizeNicknameLower,
  type NicknameAvailability,
} from '../services/usernameService';
import type {
  FeedbackCategory,
  FeedbackItem,
  GenderOption,
  MessagePrivacy,
  SoundStyle,
  UserProfile,
  UserSettings,
} from '../types';
import { processAvatarFile } from '../utils/logoUpload';
import { useBackHandler } from '../utils/mobileBackNav';
import { PRESET_AVATAR_GALLERY } from '../utils/botAvatars';
import { PWAInstallCard } from '../components/PWAInstallButton';
import { normalizeSoundStyle, soundEngine } from '../utils/sound';
import type { LegalPageSlug } from './LegalPageScreen';

export interface ProfileEditDraft {
  name: string;
  rankTitle: string;
  preferredGame: string;
  birthday: string;
  gender: GenderOption | '';
  nationality: string;
  bio: string;
  avatarUrl: string;
}

interface SettingsScreenProps {
  userUid?: string | null;
  userEmail?: string | null;
  profile: UserProfile;
  settings: UserSettings;
  authBusy?: boolean;
  isAdmin?: boolean;
  adminOpenFeedbackCount?: number;
  pendingEditDraft?: ProfileEditDraft | null;
  onConsumePendingEditDraft?: () => void;
  onOpenTagPicker?: (draft: ProfileEditDraft) => void;
  onOpenAdmin?: () => void;
  onOpenOnboardingGuide?: () => void;
  onOpenLegalPage?: (slug: LegalPageSlug) => void;
  onSignOut: () => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void | Promise<boolean | void>;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

const SOUND_STYLE_META: { id: Exclude<SoundStyle, 'mute'>; icon: string }[] = [
  { id: 'wood', icon: 'forest' },
  { id: 'jade', icon: 'diamond' },
  { id: 'bamboo', icon: 'park' },
  { id: 'bronze', icon: 'notifications_active' },
  { id: 'guzheng', icon: 'music_note' },
  { id: 'arcade', icon: 'sports_esports' },
];

export function SettingsScreen({
  userUid,
  userEmail,
  profile,
  settings,
  authBusy = false,
  isAdmin = false,
  adminOpenFeedbackCount = 0,
  pendingEditDraft = null,
  onConsumePendingEditDraft,
  onOpenTagPicker,
  onOpenAdmin,
  onOpenOnboardingGuide,
  onOpenLegalPage,
  onSignOut,
  onUpdateProfile,
  onUpdateSettings,
}: SettingsScreenProps) {
  const { t, i18n } = useTranslation();
  const [picker, setPicker] = useState<'language' | 'sound' | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  useBackHandler(editOpen, () => setEditOpen(false));
  useBackHandler(picker !== null, () => setPicker(null));

  const [editName, setEditName] = useState(profile.name);
  const [editRank, setEditRank] = useState(profile.rankTitle);
  const [editPreferred, setEditPreferred] = useState(profile.preferredGame);
  const [editBirthday, setEditBirthday] = useState(profile.birthday ?? '');
  const [editGender, setEditGender] = useState<GenderOption | ''>(profile.gender ?? '');
  const [editNationality, setEditNationality] = useState(profile.nationality ?? '');
  const [editBio, setEditBio] = useState(profile.bio ?? '');
  const [editAvatar, setEditAvatar] = useState(profile.avatarUrl);
  const [avatarCategory, setAvatarCategory] = useState<'all' | 'male' | 'female'>('all');
  const [hoveredAvatarId, setHoveredAvatarId] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [nameStatus, setNameStatus] = useState<'idle' | 'checking' | NicknameAvailability>('idle');
  const [nameError, setNameError] = useState<string | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const todayIso = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    if (!pendingEditDraft) return;
    setEditName(pendingEditDraft.name);
    setEditRank(pendingEditDraft.rankTitle);
    setEditPreferred(pendingEditDraft.preferredGame);
    setEditBirthday(pendingEditDraft.birthday);
    setEditGender(pendingEditDraft.gender);
    setEditNationality(pendingEditDraft.nationality);
    setEditBio(pendingEditDraft.bio);
    setEditAvatar(pendingEditDraft.avatarUrl);
    setAvatarError(null);
    setNameError(null);
    setProfileSaving(false);
    setEditOpen(true);
    onConsumePendingEditDraft?.();
  }, [pendingEditDraft, onConsumePendingEditDraft]);

  // User Feedback & Suggestions state
  const [fbCategory, setFbCategory] = useState<FeedbackCategory>('feature');
  const [fbTitle, setFbTitle] = useState('');
  const [fbContent, setFbContent] = useState('');
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbNotice, setFbNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [myFeedback, setMyFeedback] = useState<FeedbackItem[]>([]);
  const [showMyFeedback, setShowMyFeedback] = useState(false);

  useEffect(() => {
    if (!userUid) {
      setMyFeedback([]);
      return;
    }
    const unsub = subscribeMyFeedback(
      userUid,
      (items) => setMyFeedback(items),
      () => {
        // Ignore silent read error if rules not yet published
      }
    );
    return unsub;
  }, [userUid]);

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userUid || !fbContent.trim() || fbSubmitting) return;
    setFbSubmitting(true);
    setFbNotice(null);
    const res = await submitUserFeedback({
      uid: userUid,
      userName: profile.name,
      userEmail,
      category: fbCategory,
      title: fbTitle,
      content: fbContent,
    });
    setFbSubmitting(false);
    if (res.ok) {
      setFbTitle('');
      setFbContent('');
      setShowMyFeedback(true);
      setFbNotice({ tone: 'success', text: t('feedback.submitSuccess') });
    } else if (res.code === 'permission_denied') {
      setFbNotice({ tone: 'error', text: t('feedback.submitPermissionErr') });
    } else {
      setFbNotice({ tone: 'error', text: t('feedback.submitErr') });
    }
  };

  const currentLangOption =
    SUPPORTED_LANGUAGES.find((l) => l.code === settings.language) ?? SUPPORTED_LANGUAGES[0];
  const activeSoundStyle = normalizeSoundStyle(settings.soundStyle);
  const isAudioOn = settings.soundEnabled && settings.soundStyle !== 'mute' && settings.volume > 0;
  const soundLabel = t(`settings.soundStyles.${activeSoundStyle}.label`);
  const nationalityLabel = profile.nationality
    ? t(`nationalities.${profile.nationality}`, { defaultValue: profile.nationality })
    : null;
  const genderLabel = profile.gender ? t(`profile.genders.${profile.gender}`) : null;

  useEffect(() => {
    if (!editOpen) {
      setNameStatus('idle');
      return;
    }
    const cleaned = normalizeNickname(editName);
    if (!cleaned || normalizeNicknameLower(cleaned) === normalizeNicknameLower(profile.name)) {
      setNameStatus('idle');
      return;
    }
    let cancelled = false;
    setNameStatus('checking');
    const timer = window.setTimeout(() => {
      void checkNicknameAvailability(cleaned, userUid ?? undefined).then((status) => {
        if (!cancelled) {
          setNameStatus(status);
        }
      });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [editOpen, editName, profile.name, userUid]);

  const openEditProfile = () => {
    setEditName(profile.name);
    setEditRank(profile.rankTitle);
    setEditPreferred(profile.preferredGame);
    setEditBirthday(profile.birthday ?? '');
    setEditGender(profile.gender ?? '');
    setEditNationality(profile.nationality ?? '');
    setEditBio(profile.bio ?? '');
    setEditAvatar(profile.avatarUrl);
    setAvatarError(null);
    setNameStatus('idle');
    setNameError(null);
    setProfileSaving(false);
    setEditOpen(true);
  };

  const handleToggleAudio = () => {
    if (isAudioOn) {
      onUpdateSettings({ soundEnabled: false, alertSound: false });
    } else {
      const nextVolume = settings.volume > 0 ? settings.volume : 120;
      onUpdateSettings({
        soundEnabled: true,
        alertSound: true,
        soundStyle: activeSoundStyle,
        volume: nextVolume,
      });
      soundEngine.play('move', {
        enabled: true,
        volume: nextVolume,
        style: activeSoundStyle,
      });
    }
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const processed = await processAvatarFile(file);
      setEditAvatar(processed);
      setAvatarError(null);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : t('profile.avatarError'));
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileSaving) return;

    const nextName = normalizeNickname(editName);
    if (!nextName) {
      setNameError(t('profile.nicknameRequired'));
      return;
    }

    let finalName = nextName;
    const isNameChanged =
      normalizeNicknameLower(nextName) !== normalizeNicknameLower(profile.name) ||
      nextName !== profile.name;

    setProfileSaving(true);
    setNameError(null);
    try {
      if (userUid && isNameChanged) {
        const claim = await claimUniqueNickname(userUid, nextName, profile.name);
        if (!claim.ok) {
          if (claim.code === 'taken') {
            setNameError(t('profile.nicknameTaken'));
            setNameStatus('taken');
          } else if (claim.code === 'invalid') {
            setNameError(t('profile.nicknameRequired'));
          } else {
            setNameError(t('profile.nicknameSaveErr'));
          }
          return;
        }
        finalName = claim.normalizedName;
      }

      await onUpdateProfile({
        name: finalName,
        rankTitle: editRank.trim() || profile.rankTitle,
        preferredGame: editPreferred.trim(),
        birthday: editBirthday || undefined,
        gender: editGender || undefined,
        nationality: editNationality || undefined,
        bio: editBio.trim() || undefined,
        avatarUrl: editAvatar || profile.avatarUrl,
      });
      setEditOpen(false);
    } finally {
      setProfileSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* 1. 棋手檔案資訊 (Player Info & Profile Editing) */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] shrink-0"
            />
            <h2 className="font-headline text-headline-sm text-ink truncate">
              {t('profile.playerInfo')}
            </h2>
          </div>
          <button
            type="button"
            onClick={openEditProfile}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl btn-imperial-gold font-label text-label-md font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              edit
            </span>
            <span>{t('profile.editProfile')}</span>
          </button>
        </div>

        <div className="imperial-card rounded-2xl divide-y divide-line/80 overflow-hidden">
          <div className="px-4 py-3.5 flex items-center gap-3.5">
            <div className="shrink-0 p-[2px] rounded-full bg-gradient-to-br from-[#F3D180] via-[#C18931] to-[#6E4916] shadow-xs">
              <ResilientImage
                src={profile.avatarUrl}
                alt={profile.name}
                className="w-13 h-13 rounded-full object-cover border border-[#FFF4D6]/60"
              />
            </div>
            <div className="flex flex-col gap-0.5 min-w-0 flex-1">
              <span className="font-headline text-headline-sm text-ink truncate">
                {profile.name}
              </span>
              <span className="font-label text-label-md text-primary truncate">
                {getLocalizedProfileHonorTitle(t, profile.rankTitle)}
              </span>
            </div>
          </div>

          {genderLabel && (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="font-body text-body-md text-ink-2 shrink-0">
                {t('auth.gender')}
              </span>
              <span className="font-label text-label-md sm:text-label-lg text-ink text-right">
                {genderLabel}
              </span>
            </div>
          )}

          {profile.birthday && (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="font-body text-body-md text-ink-2 shrink-0">
                {t('auth.birthday')}
              </span>
              <span className="font-label text-label-md sm:text-label-lg text-ink tabular-nums text-right">
                {profile.birthday}
              </span>
            </div>
          )}

          {nationalityLabel && (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="font-body text-body-md text-ink-2 shrink-0">
                {t('auth.nationality')}
              </span>
              <span className="font-label text-label-md sm:text-label-lg text-ink text-right">
                {nationalityLabel}
              </span>
            </div>
          )}

          {profile.bio && (
            <div className="px-4 py-3.5 flex flex-col gap-1">
              <span className="font-body text-body-md text-ink-2">{t('auth.bio')}</span>
              <span className="font-body text-body-md text-ink leading-relaxed">
                {profile.bio}
              </span>
            </div>
          )}

          {profile.preferredGame && (
            <div className="px-4 py-3.5 flex items-center justify-between gap-3">
              <span className="font-body text-body-md text-ink-2 shrink-0">
                {t('profile.preferredGame')}
              </span>
              <span className="font-label text-label-md sm:text-label-lg text-ink text-right">
                {getLocalizedPreferredGame(t, profile.preferredGame)}
              </span>
            </div>
          )}

          <div className="px-4 py-3.5 flex flex-col gap-2.5">
            <span className="font-body text-body-md text-ink-2">
              {t('profile.supportedHalls')}
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {GAME_ORDER.map((g) => (
                <span
                  key={g}
                  className="rounded-lg bg-surface-2/65 border border-line/65 px-1.5 py-1.5 text-center font-label text-[12px] sm:text-label-md text-ink truncate"
                >
                  {t(`games.${g}.shortName`, { defaultValue: GAME_META[g].shortName })}
                </span>
              ))}
            </div>
          </div>

          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <span className="font-body text-body-md text-ink-2 shrink-0">
              {t('profile.registeredDate')}
            </span>
            <span className="font-label text-label-md sm:text-label-lg text-ink tabular-nums text-right">
              {profile.registeredDate}
            </span>
          </div>

          <div className="px-4 py-3.5 flex items-start justify-between gap-3 bg-surface-2/35">
            <div className="flex items-start gap-2.5 min-w-0">
              <span
                className="material-symbols-outlined text-[18px] text-primary mt-0.5 shrink-0"
                aria-hidden="true"
              >
                verified_user
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-label text-label-md text-ink">
                  {t('settings.uniqueNamePolicyTitle')}
                </span>
                <span className="font-body text-body-sm text-ink-2 leading-snug">
                  {t('settings.uniqueNamePolicyDesc')}
                </span>
              </div>
            </div>
            <span className="font-label text-[12px] font-semibold text-emerald-700 shrink-0 pt-0.5">
              {t('settings.uniqueNamePolicyActive')}
            </span>
          </div>
        </div>
      </section>

      {/* 2. 語言設定 (10-language i18n) */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] shrink-0"
          />
          <h2 className="font-headline text-headline-sm text-ink">
            {t('settings.languageSection')}
          </h2>
        </div>
        <div className="imperial-card rounded-2xl overflow-hidden">
          <button
            type="button"
            onClick={() => setPicker('language')}
            className="w-full min-h-[68px] text-left px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-primary-soft/40 transition-colors duration-150 cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#F7E7C6] to-[#E6C992] border border-[#C99C4F]/50 text-[#5C3A12] inline-flex items-center justify-center shrink-0 shadow-xs">
                <span className="material-symbols-outlined text-[22px]">translate</span>
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-title text-title-md text-ink">
                    {t('settings.languageTitle')}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-primary-soft text-primary font-label text-label-sm">
                    {currentLangOption.nativeName}
                  </span>
                </div>
                <span className="font-body text-body-sm text-ink-2">
                  {t('settings.languageDesc')}
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-ink-2 text-[20px] shrink-0">
              chevron_right
            </span>
          </button>
        </div>
      </section>

      {/* 3. 個人偏好設定 (Streamlined Non-Redundant Audio Preferences) */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] shrink-0"
          />
          <h2 className="font-headline text-headline-sm text-ink">
            {t('profile.personalPrefs')}
          </h2>
        </div>
        <div className="imperial-card rounded-2xl divide-y divide-line/80 overflow-hidden">
          {/* Unified Match Audio Toggle + Volume Slider */}
          <div className="px-4 py-3.5 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-primary-soft/80 border border-line text-primary inline-flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">
                    {isAudioOn ? 'volume_up' : 'volume_off'}
                  </span>
                </span>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-title text-title-md text-ink">
                      {t('profile.matchSound')}
                    </span>
                    <span
                      className={`font-label text-label-md ${
                        isAudioOn ? 'text-primary' : 'text-ink-2'
                      }`}
                    >
                      {isAudioOn ? `${settings.volume}%` : t('common.off')}
                    </span>
                  </div>
                  <span className="font-body text-body-sm text-ink-2">
                    {t('profile.matchSoundDesc')}
                  </span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isAudioOn}
                aria-label={t('profile.matchSound')}
                onClick={handleToggleAudio}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors duration-150 ${
                  isAudioOn ? 'justify-end bg-primary' : 'justify-start bg-line'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full shadow-sm ${
                    isAudioOn ? 'bg-on-primary' : 'bg-surface'
                  }`}
                />
              </button>
            </div>

            <div className={`pl-1 transition-opacity ${isAudioOn ? 'opacity-100' : 'opacity-45'}`}>
              <input
                type="range"
                aria-label={t('settings.volume')}
                min="0"
                max="200"
                step="1"
                value={isAudioOn ? Math.min(200, settings.volume) : 0}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdateSettings({
                    volume: val,
                    soundEnabled: val > 0,
                    alertSound: val > 0,
                    soundStyle: activeSoundStyle,
                  });
                }}
                onMouseUp={() => {
                  if (settings.volume > 0) {
                    soundEngine.play('move', {
                      enabled: true,
                      volume: settings.volume,
                      style: activeSoundStyle,
                    });
                  }
                }}
                onTouchEnd={() => {
                  if (settings.volume > 0) {
                    soundEngine.play('move', {
                      enabled: true,
                      volume: settings.volume,
                      style: activeSoundStyle,
                    });
                  }
                }}
                className="w-full accent-primary h-2.5 bg-surface-2 rounded-full cursor-pointer"
              />
              <div className="mt-1 flex items-center justify-between text-[11px] font-label text-ink-2/75 tabular-nums select-none">
                <span>0%</span>
                <span>100%</span>
                <span>200%</span>
              </div>
            </div>
          </div>

          {/* 6-Style Piece Sound Selector */}
          <button
            type="button"
            onClick={() => setPicker('sound')}
            className="w-full min-h-[66px] text-left px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-primary-soft/40 transition-colors duration-150 cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-primary-soft/80 border border-line text-primary inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">music_note</span>
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-title text-title-md text-ink">
                    {t('settings.pieceSound')}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-primary-soft text-primary font-label text-label-sm">
                    {soundLabel}
                  </span>
                </div>
                <span className="font-body text-body-sm text-ink-2">
                  {t('settings.pieceSoundDesc')}
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-ink-2 text-[20px] shrink-0">
              chevron_right
            </span>
          </button>

          {/* Reopen New Player Onboarding Guide */}
          {onOpenOnboardingGuide && (
            <button
              type="button"
              onClick={onOpenOnboardingGuide}
              className="w-full min-h-[66px] text-left px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-primary-soft/40 transition-colors duration-150 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-primary-soft/80 border border-line text-primary inline-flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">menu_book</span>
                </span>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="font-title text-title-md text-ink">
                    {t('onboarding.settingsEntryTitle', { defaultValue: '新手引導' })}
                  </span>
                  <span className="font-body text-body-sm text-ink-2">
                    {t('onboarding.settingsEntryDesc', {
                      defaultValue: '重新瀏覽八大棋種、段位天梯、加減分與潛修閣介紹',
                    })}
                  </span>
                </div>
              </div>
              <span className="material-symbols-outlined text-ink-2 text-[20px] shrink-0">
                chevron_right
              </span>
            </button>
          )}
        </div>
      </section>

      {/* 4. 好友與聊天設定 (Friends & Chat Privacy Settings) */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19] shrink-0"
          />
          <h2 className="font-headline text-headline-sm text-ink">
            {t('settings.socialSection')}
          </h2>
        </div>

        <div className="imperial-card rounded-2xl divide-y divide-line/80 overflow-hidden">
          {/* Allow Friend Requests Switch */}
          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-primary-soft/80 border border-line text-primary inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">person_add</span>
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-title text-title-md text-ink">
                  {t('settings.allowFriendRequests')}
                </span>
                <span className="font-body text-body-sm text-ink-2 leading-snug">
                  {t('settings.allowFriendRequestsDesc')}
                </span>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.allowFriendRequests !== false}
              aria-label={t('settings.allowFriendRequests')}
              onClick={() =>
                onUpdateSettings({
                  allowFriendRequests: settings.allowFriendRequests === false,
                })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors duration-150 ${
                settings.allowFriendRequests !== false
                  ? 'justify-end bg-primary'
                  : 'justify-start bg-line'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full shadow-sm ${
                  settings.allowFriendRequests !== false ? 'bg-on-primary' : 'bg-surface'
                }`}
              />
            </button>
          </div>

          {/* Who Can Message Me Selector */}
          <div className="px-4 py-3.5 flex flex-col gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-primary-soft/80 border border-line text-primary inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">forum</span>
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-title text-title-md text-ink">
                  {t('settings.messagePrivacy')}
                </span>
                <span className="font-body text-body-sm text-ink-2 leading-snug">
                  {t('settings.messagePrivacyDesc')}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'everyone', label: t('settings.msgEveryone') },
                  { id: 'friends', label: t('settings.msgFriendsOnly') },
                  { id: 'none', label: t('settings.msgNone') },
                ] as { id: MessagePrivacy; label: string }[]
              ).map((opt) => {
                const active = (settings.allowMessagesFrom ?? 'friends') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ allowMessagesFrom: opt.id })}
                    className={`min-h-[42px] px-2.5 py-2 rounded-xl font-label text-label-sm sm:text-label-md transition-all cursor-pointer border ${
                      active
                        ? 'btn-imperial-walnut border-transparent'
                        : 'bg-background border-line text-ink hover:bg-surface-2'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chat Sound Notification Toggle */}
          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-primary-soft/80 border border-line text-primary inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">notifications_active</span>
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-title text-title-md text-ink">
                  {t('settings.chatSound')}
                </span>
                <span className="font-body text-body-sm text-ink-2 leading-snug">
                  {t('settings.chatSoundDesc')}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  soundEngine.play('chatMessage', {
                    enabled: true,
                    volume: Math.max(45, settings.volume),
                    style: normalizeSoundStyle(settings.soundStyle),
                  })
                }
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-surface-2/80 border border-line text-primary hover:bg-primary-soft font-label text-[12px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[15px]">volume_up</span>
                <span>{t('settings.previewSound')}</span>
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={settings.chatSoundEnabled !== false}
                aria-label={t('settings.chatSound')}
                onClick={() => {
                  const next = settings.chatSoundEnabled === false;
                  onUpdateSettings({ chatSoundEnabled: next });
                  if (next) {
                    soundEngine.play('chatMessage', {
                      enabled: true,
                      volume: Math.max(45, settings.volume),
                      style: normalizeSoundStyle(settings.soundStyle),
                    });
                  }
                }}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors duration-150 ${
                  settings.chatSoundEnabled !== false
                    ? 'justify-end bg-primary'
                    : 'justify-start bg-line'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full shadow-sm ${
                    settings.chatSoundEnabled !== false ? 'bg-on-primary' : 'bg-surface'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Show Online Status Toggle */}
          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-primary-soft/80 border border-line text-primary inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">visibility</span>
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-title text-title-md text-ink">
                  {t('settings.showOnlineStatus')}
                </span>
                <span className="font-body text-body-sm text-ink-2 leading-snug">
                  {t('settings.showOnlineStatusDesc')}
                </span>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showOnlineStatus !== false}
              aria-label={t('settings.showOnlineStatus')}
              onClick={() =>
                onUpdateSettings({
                  showOnlineStatus: settings.showOnlineStatus === false,
                })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors duration-150 ${
                settings.showOnlineStatus !== false
                  ? 'justify-end bg-primary'
                  : 'justify-start bg-line'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full shadow-sm ${
                  settings.showOnlineStatus !== false ? 'bg-on-primary' : 'bg-surface'
                }`}
              />
            </button>
          </div>

          {/* Show Read Receipts Toggle */}
          <div className="px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-primary-soft/80 border border-line text-primary inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">done_all</span>
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-title text-title-md text-ink">
                  {t('settings.showReadReceipts')}
                </span>
                <span className="font-body text-body-sm text-ink-2 leading-snug">
                  {t('settings.showReadReceiptsDesc')}
                </span>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showReadReceipts !== false}
              aria-label={t('settings.showReadReceipts')}
              onClick={() =>
                onUpdateSettings({
                  showReadReceipts: settings.showReadReceipts === false,
                })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors duration-150 ${
                settings.showReadReceipts !== false
                  ? 'justify-end bg-primary'
                  : 'justify-start bg-line'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full shadow-sm ${
                  settings.showReadReceipts !== false ? 'bg-on-primary' : 'bg-surface'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* 4.5 User Suggestions & Feedback */}
      <section className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="w-1 h-4 rounded-full bg-gradient-to-b from-[#DFB662] to-[#8A5D19]"
            />
            <h2 className="font-headline text-headline-sm text-ink">
              {t('feedback.sectionTitle')}
            </h2>
          </div>
          {myFeedback.length > 0 && (
            <button
              type="button"
              onClick={() => setShowMyFeedback((v) => !v)}
              className="min-h-[34px] px-3 py-1 rounded-lg bg-surface-2/80 border border-line text-primary hover:bg-primary-soft font-label text-[12px] cursor-pointer whitespace-nowrap"
            >
              {showMyFeedback
                ? t('feedback.hideMyHistory')
                : t('feedback.viewMyHistory', { count: myFeedback.length })}
            </button>
          )}
        </div>

        <form
          onSubmit={handleSubmitFeedback}
          className="imperial-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5"
        >
          <p className="font-body text-body-sm text-ink-2 leading-relaxed">
            {t('feedback.sectionDesc')}
          </p>

          {/* Category Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {(
              [
                { id: 'feature' as FeedbackCategory, icon: 'lightbulb' },
                { id: 'bug' as FeedbackCategory, icon: 'bug_report' },
                { id: 'ui' as FeedbackCategory, icon: 'palette' },
                { id: 'other' as FeedbackCategory, icon: 'chat_bubble' },
              ] as const
            ).map((cat) => {
              const active = fbCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFbCategory(cat.id)}
                  className={`min-h-[40px] px-2.5 py-2 rounded-xl font-label text-[12px] inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                    active
                      ? 'btn-imperial-walnut border-transparent shadow-xs'
                      : 'bg-background border-line text-ink-2 hover:text-ink hover:bg-surface-2/70'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px] shrink-0">
                    {cat.icon}
                  </span>
                  <span className="truncate">{t(`feedback.categories.${cat.id}`)}</span>
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={fbTitle}
            maxLength={80}
            onChange={(e) => setFbTitle(e.target.value)}
            placeholder={t('feedback.titlePlaceholder')}
            className="min-h-[44px] w-full rounded-xl border border-line bg-background px-3.5 py-2 text-body-md text-ink placeholder:text-ink-2/70 focus:border-primary focus:outline-none"
          />

          <div className="flex flex-col gap-1">
            <textarea
              rows={3}
              required
              value={fbContent}
              maxLength={1000}
              onChange={(e) => setFbContent(e.target.value)}
              placeholder={t('feedback.contentPlaceholder')}
              className="w-full rounded-xl border border-line bg-background px-3.5 py-2.5 text-body-md text-ink placeholder:text-ink-2/70 focus:border-primary focus:outline-none resize-none"
            />
            <span className="self-end font-label text-[11px] text-ink-2 tabular-nums">
              {fbContent.length} / 1000
            </span>
          </div>

          {fbNotice && (
            <div
              role="status"
              className={`px-3.5 py-2.5 rounded-xl border font-body text-body-sm ${
                fbNotice.tone === 'success'
                  ? 'bg-[#E7F4EC] border-[#6FA783] text-[#1D4E31]'
                  : 'bg-danger/10 border-danger/30 text-danger'
              }`}
            >
              {fbNotice.text}
            </div>
          )}

          <button
            type="submit"
            disabled={fbSubmitting || !fbContent.trim()}
            className="min-h-[46px] px-4 py-2.5 rounded-xl btn-imperial-gold font-label text-label-lg font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55"
          >
            <span className="material-symbols-outlined text-[18px]">send</span>
            <span>{fbSubmitting ? t('feedback.submitting') : t('feedback.submitBtn')}</span>
          </button>

          {/* My Submitted Feedback History & Admin Replies */}
          {showMyFeedback && myFeedback.length > 0 && (
            <div className="pt-3 mt-1 border-t border-line/80 flex flex-col gap-2.5">
              <span className="font-title text-title-md text-ink">
                {t('feedback.myHistoryTitle')}
              </span>
              {myFeedback.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-background/85 border border-line p-3.5 flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-label text-[12px] text-primary">
                      {t(`feedback.categories.${item.category}`)}
                      {item.title ? ` · ${item.title}` : ''}
                    </span>
                    <span
                      className={`font-label text-[11px] font-semibold ${
                        item.status === 'resolved'
                          ? 'text-[#2E7D4F]'
                          : item.status === 'in_progress'
                          ? 'text-[#9C6514]'
                          : 'text-ink-2'
                      }`}
                    >
                      {t(`feedback.statuses.${item.status}`)}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-ink leading-relaxed whitespace-pre-wrap break-words">
                    {item.content}
                  </p>
                  {item.adminReply && (
                    <div className="rounded-lg bg-primary-soft/75 border border-primary/25 px-3 py-2 flex flex-col gap-0.5">
                      <span className="font-label text-[11px] text-primary">
                        {t('feedback.adminReplyLabel')}
                      </span>
                      <p className="font-body text-body-sm text-ink leading-relaxed whitespace-pre-wrap break-words">
                        {item.adminReply}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </form>
      </section>

      {/* Admin Portal Quick Entry (Visible to azi814126@gmail.com) */}
      {isAdmin && onOpenAdmin && (
        <section>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="w-full min-h-[56px] px-4 py-3 rounded-2xl imperial-obsidian text-[#FFF4DC] hover:opacity-95 flex items-center justify-between gap-3 cursor-pointer transition-opacity"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-[#E5BA68]/20 border border-[#E5BA68]/55 text-[#F6CE72] inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">admin_panel_settings</span>
              </span>
              <div className="flex flex-col text-left min-w-0">
                <span className="font-title text-title-md text-[#FFF6DE] truncate">
                  {t('routes.admin')}
                </span>
                <span className="font-body text-[12px] text-[#DFC89E] truncate">
                  {t('admin.quickEntrySub')}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {adminOpenFeedbackCount > 0 && (
                <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-gradient-to-b from-[#C6423C] to-[#942925] text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums">
                  {adminOpenFeedbackCount > 99 ? '99+' : adminOpenFeedbackCount}
                </span>
              )}
              <span className="material-symbols-outlined text-[#F6CE72] text-[20px]">
                chevron_right
              </span>
            </div>
          </button>
        </section>
      )}

      {/* 4.8 Subtle PWA Home Screen Install Entry */}
      <PWAInstallCard />

      {/* 5. Sign Out Action */}
      <section className="pt-1">
        <button
          type="button"
          disabled={authBusy}
          onClick={onSignOut}
          className="w-full min-h-[50px] px-4 py-3 rounded-2xl imperial-card border border-danger/35 text-danger hover:bg-danger/8 active:scale-[0.99] transition-all font-label text-label-lg font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            logout
          </span>
          <span>{t('common.signOut')}</span>
        </button>
      </section>

      {/* 6. Legal Policies & Account Deletion Footer Entries (/privacy, /terms, /delete-account) */}
      <section aria-label={t('settings.legal.sectionTitle')} className="imperial-card rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-line/70 flex items-center justify-between gap-2">
          <h3 className="font-headline text-title-md text-ink">{t('settings.legal.sectionTitle')}</h3>
          <span className="font-label text-label-sm text-ink-2">azi814126@gmail.com</span>
        </div>

        <div className="divide-y divide-line/65">
          <a
            href="/privacy"
            onClick={(e) => {
              if (onOpenLegalPage) {
                e.preventDefault();
                onOpenLegalPage('privacy');
              }
            }}
            className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-primary-soft/45 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-surface-2 border border-line text-primary inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[19px]">shield</span>
              </span>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-md text-ink truncate">
                  {t('settings.legal.privacyTitle')}
                </span>
                <span className="font-body text-[12px] text-ink-2 truncate">
                  {t('settings.legal.privacyDesc')}
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-[20px] text-ink-2 shrink-0">
              chevron_right
            </span>
          </a>

          <a
            href="/terms"
            onClick={(e) => {
              if (onOpenLegalPage) {
                e.preventDefault();
                onOpenLegalPage('terms');
              }
            }}
            className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-primary-soft/45 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-surface-2 border border-line text-primary inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[19px]">gavel</span>
              </span>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-md text-ink truncate">
                  {t('settings.legal.termsTitle')}
                </span>
                <span className="font-body text-[12px] text-ink-2 truncate">
                  {t('settings.legal.termsDesc')}
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-[20px] text-ink-2 shrink-0">
              chevron_right
            </span>
          </a>

          <a
            href="/delete-account"
            onClick={(e) => {
              if (onOpenLegalPage) {
                e.preventDefault();
                onOpenLegalPage('delete-account');
              }
            }}
            className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-danger/6 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-danger/10 border border-danger/30 text-danger inline-flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[19px]">person_remove</span>
              </span>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-md text-danger truncate">
                  {t('settings.legal.deleteAccountTitle')}
                </span>
                <span className="font-body text-[12px] text-ink-2 truncate">
                  {t('settings.legal.deleteAccountDesc')}
                </span>
              </div>
            </div>
            <span className="material-symbols-outlined text-[20px] text-danger/80 shrink-0">
              chevron_right
            </span>
          </a>
        </div>
      </section>

      {/* Edit Profile Bottom-Sheet / Modal */}
      <AnimatePresence>
        {editOpen && (
          <motion.div
            key="edit-profile-backdrop"
            initial={BACKDROP_MOTION.initial}
            animate={BACKDROP_MOTION.animate}
            exit={BACKDROP_MOTION.exit}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#140D07]/60 backdrop-blur-xs p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-profile-title"
            onClick={() => setEditOpen(false)}
          >
            <motion.form
              initial={SHEET_CARD_MOTION.initial}
              animate={SHEET_CARD_MOTION.animate}
              exit={SHEET_CARD_MOTION.exit}
              onSubmit={handleSaveProfile}
              className="w-full max-w-md imperial-card rounded-t-3xl sm:rounded-2xl px-6 pt-6 pb-[max(2.25rem,calc(env(safe-area-inset-bottom)+1.5rem))] shadow-2xl flex flex-col gap-4 max-h-[90dvh] overflow-y-auto overscroll-contain"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="sm:hidden w-10 h-1 rounded-full bg-line mx-auto -mt-2" />
            <div className="flex items-center justify-between">
              <h2 id="edit-profile-title" className="font-headline text-headline-md text-ink">
                {t('profile.editProfile')}
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label={t('common.closeWindow')}
                className="w-10 h-10 rounded-full bg-surface-2 text-ink inline-flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl bg-surface-2/55 border border-line p-3.5">
              <div className="flex items-center gap-3.5">
                <div className="shrink-0 p-[2px] rounded-full bg-gradient-to-br from-[#F3D180] via-[#C18931] to-[#6E4916] shadow-xs">
                  <ResilientImage
                    src={editAvatar}
                    alt={editName || profile.name}
                    className="w-15 h-15 rounded-full object-cover border border-[#FFF4D6]/60"
                  />
                </div>
                <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFile}
                    className="hidden"
                    aria-label={t('profile.changeAvatar')}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-line text-ink font-label text-label-md hover:bg-primary-soft cursor-pointer whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        upload
                      </span>
                      <span>{t('profile.changeAvatar')}</span>
                    </button>
                  </div>
                  <span className="font-body text-[11.5px] text-ink-2">
                    {t('profile.avatarGalleryHint', {
                      defaultValue: '可直接點選下方三國人物預設頭像，或上傳自訂照片',
                    })}
                  </span>
                  {avatarError && (
                    <span className="font-label text-label-sm text-danger">{avatarError}</span>
                  )}
                </div>
              </div>

              {/* Three Kingdoms Preset Avatar Category Tabs */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-line/70">
                <span className="font-label text-caption text-primary">
                  {t('profile.avatarGalleryTitle', { defaultValue: '三國預設頭像' })}
                </span>
                <div className="inline-flex p-0.5 rounded-lg bg-surface border border-line gap-0.5">
                  <button
                    type="button"
                    onClick={() => setAvatarCategory('all')}
                    className={`min-h-[30px] px-2.5 py-1 rounded-md font-label text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                      avatarCategory === 'all'
                        ? 'btn-imperial-walnut shadow-xs'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {t('profile.avatarTabAll', { defaultValue: '全部' })}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvatarCategory('male')}
                    className={`min-h-[30px] px-2.5 py-1 rounded-md font-label text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                      avatarCategory === 'male'
                        ? 'btn-imperial-walnut shadow-xs'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {t('profile.avatarTabMale', { defaultValue: '男將謀士' })}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvatarCategory('female')}
                    className={`min-h-[30px] px-2.5 py-1 rounded-md font-label text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                      avatarCategory === 'female'
                        ? 'btn-imperial-walnut shadow-xs'
                        : 'text-ink-2 hover:text-ink'
                    }`}
                  >
                    {t('profile.avatarTabFemale', { defaultValue: '巾幗紅顏' })}
                  </button>
                </div>
              </div>

              {/* Imperial Navy & Gold Archetype Preview Plaque (updates on hover, focus, or selection) */}
              {(() => {
                const visiblePresets = PRESET_AVATAR_GALLERY.filter(
                  (item) => avatarCategory === 'all' || item.category === avatarCategory
                );
                const previewPreset =
                  (hoveredAvatarId
                    ? PRESET_AVATAR_GALLERY.find((p) => p.id === hoveredAvatarId)
                    : undefined) ??
                  PRESET_AVATAR_GALLERY.find((p) => p.url === editAvatar) ??
                  visiblePresets[0] ??
                  PRESET_AVATAR_GALLERY[0];
                const isChineseLocale = i18n.language.toLowerCase().startsWith('zh');
                const mainTitle = t(previewPreset.labelKey, {
                  defaultValue: previewPreset.defaultLabel,
                });
                const subTitle = t(previewPreset.subtitleKey, {
                  defaultValue: previewPreset.defaultSubtitle,
                });
                const tagline = t(previewPreset.taglineKey, {
                  defaultValue: previewPreset.defaultTagline,
                });
                const isCurrentSelected = editAvatar === previewPreset.url;
                return (
                  <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#0F1B35] via-[#132344] to-[#0A1328] border border-[#D8B467]/60 px-3 py-2.5 flex items-center gap-3 shadow-[inset_0_1px_0_rgba(249,225,163,0.22)]">
                    <div className="p-[1.5px] rounded-full bg-gradient-to-br from-[#F4D58D] via-[#C8963E] to-[#7A541A] shrink-0 shadow-xs">
                      <ResilientImage
                        src={previewPreset.url}
                        alt={mainTitle}
                        className="w-11 h-11 rounded-full object-cover border border-[#0B132B]"
                      />
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-baseline gap-1.5 min-w-0 truncate">
                          <span className="font-headline text-[14px] sm:text-[14.5px] font-bold text-[#FFF5DA] truncate">
                            {mainTitle}
                          </span>
                          {subTitle && (
                            <span className="font-label text-[11.5px] text-[#E9C479] truncate">
                              {isChineseLocale ? `· ${subTitle}` : `(${subTitle})`}
                            </span>
                          )}
                        </div>
                        {isCurrentSelected && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#D8B467]/20 border border-[#E9C479]/45 text-[#FCE2A6] font-label text-[10px] font-semibold shrink-0">
                            <span className="material-symbols-outlined material-symbols-filled text-[12px]">
                              check_circle
                            </span>
                            <span>{t('profile.avatarSelectedBadge', { defaultValue: '已選用' })}</span>
                          </span>
                        )}
                      </div>
                      <p className="font-body text-[12px] text-[#D7E0F2] leading-snug truncate">
                        {tagline}
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Three Kingdoms Preset Avatar Grid */}
              <div
                className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-2.5"
                onMouseLeave={() => setHoveredAvatarId(null)}
              >
                {PRESET_AVATAR_GALLERY.filter(
                  (item) => avatarCategory === 'all' || item.category === avatarCategory
                ).map((preset) => {
                  const selected = editAvatar === preset.url;
                  const label = t(preset.labelKey, { defaultValue: preset.defaultLabel });
                  const subtitle = t(preset.subtitleKey, { defaultValue: preset.defaultSubtitle });
                  const tagline = t(preset.taglineKey, { defaultValue: preset.defaultTagline });
                  const isChineseLocale = i18n.language.toLowerCase().startsWith('zh');
                  const fullTitle = isChineseLocale
                    ? `${label} · ${subtitle} — ${tagline}`
                    : `${label} (${subtitle}) — ${tagline}`;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setEditAvatar(preset.url);
                        setHoveredAvatarId(preset.id);
                        setAvatarError(null);
                      }}
                      onMouseEnter={() => setHoveredAvatarId(preset.id)}
                      onFocus={() => setHoveredAvatarId(preset.id)}
                      onBlur={() => setHoveredAvatarId((prev) => (prev === preset.id ? null : prev))}
                      aria-label={fullTitle}
                      title={fullTitle}
                      className={`group flex flex-col items-center gap-1 p-1.5 sm:p-2 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#0F1B35] border-[#D8B467] ring-2 ring-[#E9C479]/55 shadow-xs'
                          : 'bg-surface/85 border-line/70 hover:border-[#C89B4C] hover:bg-surface'
                      }`}
                    >
                      <div
                        className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden shrink-0 border ${
                          selected ? 'border-[#F3D180]' : 'border-line/80'
                        }`}
                      >
                        <ResilientImage
                          src={preset.url}
                          alt={label}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-150"
                        />
                        {selected && (
                          <span className="absolute inset-0 bg-[#0B132B]/30 flex items-center justify-center">
                            <span className="material-symbols-outlined material-symbols-filled text-[#FCE2A6] text-[18px] drop-shadow">
                              check_circle
                            </span>
                          </span>
                        )}
                      </div>
                      <span
                        className={`font-label text-[10.5px] sm:text-[11px] truncate max-w-full leading-tight ${
                          selected ? 'text-[#FCE2A6] font-semibold' : 'text-ink'
                        }`}
                      >
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-ink-2">{t('profile.nickname')}</span>
              <input
                type="text"
                value={editName}
                maxLength={40}
                onChange={(e) => {
                  setEditName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                className={`min-h-[44px] rounded-xl border bg-background px-3.5 py-2 text-body-md text-ink focus:outline-none ${
                  nameError || nameStatus === 'taken'
                    ? 'border-danger focus:border-danger'
                    : 'border-line focus:border-primary'
                }`}
              />
              {nameError ? (
                <span className="inline-flex items-center gap-1 font-label text-[12px] text-danger">
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    error
                  </span>
                  <span>{nameError}</span>
                </span>
              ) : nameStatus === 'checking' ? (
                <span className="font-label text-[12px] text-ink-2">
                  {t('auth.nameChecking')}
                </span>
              ) : nameStatus === 'available' ? (
                <span className="inline-flex items-center gap-1 font-label text-[12px] text-emerald-700">
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    check_circle
                  </span>
                  <span>{t('auth.nameAvailable')}</span>
                </span>
              ) : nameStatus === 'taken' ? (
                <span className="inline-flex items-center gap-1 font-label text-[12px] text-danger">
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    error
                  </span>
                  <span>{t('profile.nicknameTaken')}</span>
                </span>
              ) : (
                <span className="font-body text-[12px] text-ink-2 leading-snug">
                  {t('profile.nicknameUniqueRule')}
                </span>
              )}
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-ink-2">
                {t('profile.playerTitle')}
              </span>
              <input
                type="text"
                value={editRank}
                onChange={(e) => setEditRank(e.target.value)}
                className="min-h-[44px] rounded-xl border border-line bg-background px-3.5 py-2 text-body-md text-ink focus:border-primary focus:outline-none"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md text-ink-2">
                  {t('profile.preferredGame')}
                </span>
                {editPreferred && (
                  <button
                    type="button"
                    onClick={() => setEditPreferred('')}
                    className="font-label text-[11.5px] text-ink-2 hover:text-primary cursor-pointer transition-colors"
                  >
                    {t('common.clear', { defaultValue: '清除選擇' })}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {GAME_ORDER.map((gameType) => {
                  const meta = GAME_META[gameType];
                  const canonicalName = meta.name;
                  const trimmed = editPreferred.trim();
                  const isSelected =
                    trimmed === canonicalName ||
                    trimmed === meta.shortName ||
                    trimmed === gameType;
                  return (
                    <button
                      key={gameType}
                      type="button"
                      onClick={() =>
                        setEditPreferred(isSelected ? '' : canonicalName)
                      }
                      className={`min-h-[42px] px-2.5 py-2 rounded-xl font-label text-label-sm sm:text-label-md transition-all cursor-pointer border truncate ${
                        isSelected
                          ? 'btn-imperial-walnut border-transparent shadow-xs'
                          : 'bg-background border-line text-ink hover:bg-surface-2 hover:border-[#C89B4C]'
                      }`}
                    >
                      {t(`games.${gameType}.shortName`, { defaultValue: meta.shortName })}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-ink-2">{t('auth.birthday')}</span>
                <input
                  type="date"
                  value={editBirthday}
                  min="1900-01-01"
                  max={todayIso}
                  onChange={(e) => setEditBirthday(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-line bg-background px-3.5 py-2 text-body-md text-ink focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-ink-2">
                  {t('auth.nationality')}
                </span>
                <select
                  value={editNationality}
                  onChange={(e) => setEditNationality(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-line bg-background px-3.5 py-2 text-body-md text-ink focus:border-primary focus:outline-none"
                >
                  <option value="">{t('auth.nationalityPlaceholder')}</option>
                  {NATIONALITY_CODES.map((code) => (
                    <option key={code} value={code}>
                      {t(`nationalities.${code}`)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-ink-2">{t('auth.gender')}</span>
              <div className="grid grid-cols-2 gap-2">
                {GENDER_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setEditGender(opt)}
                    className={`min-h-[42px] px-3 py-2 rounded-xl font-label text-label-md transition-all cursor-pointer border ${
                      editGender === opt
                        ? 'btn-imperial-walnut border-transparent'
                        : 'bg-background border-line text-ink hover:bg-surface-2'
                    }`}
                  >
                    {t(`profile.genders.${opt}`)}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md text-ink-2">{t('auth.bio')}</span>
                <span className="font-label text-[11px] text-ink-2 tabular-nums">
                  {editBio.length} / 140
                </span>
              </div>
              <textarea
                rows={2}
                value={editBio}
                maxLength={140}
                onChange={(e) => setEditBio(e.target.value)}
                placeholder={t('auth.bioPlaceholder')}
                className="rounded-xl border border-line bg-background px-3.5 py-2.5 text-body-md text-ink focus:border-primary focus:outline-none resize-none"
              />
            </label>

            {/* Profile Tags Section -> navigates to dedicated full-page tag picker */}
            {onOpenTagPicker && (
              <div className="flex flex-col gap-2 rounded-2xl bg-surface-2/55 border border-line p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="material-symbols-outlined text-primary text-[17px]" aria-hidden="true">
                      sell
                    </span>
                    <span className="font-label text-label-md text-ink">
                      {t('profile.tagsTitle', { defaultValue: '個人標籤' })}
                    </span>
                    <span className="font-label text-[11px] text-ink-2 tabular-nums">
                      ({sanitizeProfileTags(profile.tags).length} / {MAX_PROFILE_TAGS})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditOpen(false);
                      onOpenTagPicker({
                        name: editName,
                        rankTitle: editRank,
                        preferredGame: editPreferred,
                        birthday: editBirthday,
                        gender: editGender,
                        nationality: editNationality,
                        bio: editBio,
                        avatarUrl: editAvatar,
                      });
                    }}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-surface border border-[#C89B4C] text-primary hover:bg-primary-soft font-label text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      add
                    </span>
                    <span>{t('profile.addTagBtn', { defaultValue: '新增標籤' })}</span>
                  </button>
                </div>

                {sanitizeProfileTags(profile.tags).length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {sanitizeProfileTags(profile.tags).map((tagId) => (
                      <span
                        key={tagId}
                        className="inline-flex items-center px-2.5 py-1 rounded-lg bg-primary-soft border border-[#C89B4C]/55 text-ink font-label text-[12px]"
                      >
                        # {getLocalizedProfileTagLabel(tagId, i18n.language)}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="font-body text-[12px] text-ink-2">
                    {t('profile.tagsEmptyHint', {
                      defaultValue: '點擊「新增標籤」前往標籤庫挑選你的棋風與個人特色',
                    })}
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-2 pb-1">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-md cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={profileSaving || nameStatus === 'taken'}
                className="min-h-[44px] px-4 py-2 rounded-xl btn-imperial-gold font-label text-label-md font-bold cursor-pointer disabled:opacity-60"
              >
                {profileSaving ? t('common.processing') : t('profile.saveChanges')}
              </button>
            </div>
            <div aria-hidden="true" className="h-2 shrink-0" />
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Language & 6-Style Piece Sound Bottom-Sheet Modal */}
      <AnimatePresence>
        {picker && (
          <motion.div
            key="settings-picker-backdrop"
            initial={BACKDROP_MOTION.initial}
            animate={BACKDROP_MOTION.animate}
            exit={BACKDROP_MOTION.exit}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#140D07]/60 backdrop-blur-xs p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setPicker(null)}
          >
            <motion.div
              initial={SHEET_CARD_MOTION.initial}
              animate={SHEET_CARD_MOTION.animate}
              exit={SHEET_CARD_MOTION.exit}
              className="w-full max-w-md imperial-card rounded-t-3xl sm:rounded-2xl px-5 pt-5 sm:px-6 sm:pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4 shadow-2xl flex flex-col gap-4 max-h-[85dvh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="sm:hidden w-10 h-1 rounded-full bg-line mx-auto -mt-1.5" />
            <div className="flex items-center justify-between shrink-0">
              <h2 className="font-headline text-headline-sm text-ink">
                {picker === 'language'
                  ? t('settings.languageModalTitle')
                  : t('settings.pieceSoundModalTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setPicker(null)}
                aria-label={t('common.closeWindow')}
                className="w-10 h-10 rounded-full bg-surface-2 text-ink inline-flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {picker === 'language' ? (
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-6 sm:pb-7">
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const active = settings.language === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        applyAppLanguage(lang.code);
                        onUpdateSettings({ language: lang.code });
                        setPicker(null);
                      }}
                      className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-primary-soft border-primary shadow-xs'
                          : 'bg-background border-line hover:bg-surface-2'
                      }`}
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-md text-ink truncate">
                          {lang.nativeName}
                        </span>
                        <span className="font-label text-label-sm text-ink-2 truncate">
                          {t(`languageNames.${lang.code}`, { defaultValue: lang.englishName })}
                        </span>
                      </div>
                      {active ? (
                        <span className="material-symbols-outlined material-symbols-filled text-primary text-[20px] shrink-0">
                          check_circle
                        </span>
                      ) : (
                        <span className="font-label text-label-sm text-ink-2/70 shrink-0">
                          {lang.shortTag}
                        </span>
                      )}
                    </button>
                  );
                })}
                </div>
              </div>
            ) : (
              <div className="min-h-0 flex-1 flex flex-col gap-2 overflow-y-auto overscroll-contain pr-1 pb-6 sm:pb-7">
                {SOUND_STYLE_META.map(({ id: styleId, icon }) => {
                  const active = activeSoundStyle === styleId;
                  return (
                    <div
                      key={styleId}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 transition-colors ${
                        active
                          ? 'bg-primary-soft border-primary shadow-xs'
                          : 'bg-background border-line hover:bg-surface-2'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const nextVol = settings.volume > 0 ? settings.volume : 120;
                          onUpdateSettings({
                            soundStyle: styleId,
                            soundEnabled: true,
                            alertSound: true,
                            volume: nextVol,
                          });
                          soundEngine.playPreview(styleId, nextVol);
                        }}
                        className="flex-1 min-w-0 text-left flex items-center gap-3 cursor-pointer"
                      >
                        <span
                          className={`w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 border ${
                            active
                              ? 'bg-primary text-on-primary border-primary'
                              : 'bg-surface-2 text-primary border-line'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[20px]">{icon}</span>
                        </span>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-title text-title-md text-ink truncate">
                              {t(`settings.soundStyles.${styleId}.label`)}
                            </span>
                            {active && (
                              <span className="material-symbols-outlined material-symbols-filled text-primary text-[18px] shrink-0">
                                check_circle
                              </span>
                            )}
                          </div>
                          <span className="font-body text-body-sm text-ink-2 line-clamp-2">
                            {t(`settings.soundStyles.${styleId}.desc`)}
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => soundEngine.playPreview(styleId, settings.volume)}
                        aria-label={`${t('settings.previewSound')} ${t(`settings.soundStyles.${styleId}.label`)}`}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-surface border border-line text-ink font-label text-label-sm hover:bg-primary-soft active:scale-95 transition-all inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <span className="material-symbols-outlined text-[16px] text-primary">
                          play_arrow
                        </span>
                        <span>{t('settings.previewSound')}</span>
                      </button>
                    </div>
                  );
                })}
                <div aria-hidden="true" className="h-3 shrink-0" />
              </div>
            )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
