import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatedModal } from '../components/AnimatedOverlay';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../contexts/AuthContext';
import { GAME_ORDER } from '../data/initialData';
import { GENDER_OPTIONS, NATIONALITY_CODES } from '../data/profileOptions';
import { resolveDefaultLanguageByNationality, SUPPORTED_LANGUAGES } from '../i18n';
import { getLocalizedSiteBrand } from '../i18n/gameTerms';
import {
  checkNicknameAvailability,
  normalizeNickname,
  type NicknameAvailability,
} from '../services/usernameService';
import type { AppLanguage, GenderOption, SiteConfig } from '../types';

interface WelcomeScreenProps {
  siteConfig: SiteConfig;
  currentLanguage: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
}

export function AuthLoadingSplash({
  customLogoUrl,
  siteName,
}: {
  customLogoUrl?: string;
  siteName: string;
}) {
  return (
    <div className="min-h-[100dvh] w-full bg-gradient-to-b from-[#23170E] via-[#171009] to-[#0E0905] text-[#FAF0DD] flex flex-col items-center justify-center p-6">
      <div className="flex flex-col items-center gap-4">
        <BrandLogo size="xl" customSrc={customLogoUrl} />
        <span className="font-serif text-[26px] font-bold tracking-[0.22em] text-[#F9EBD0]">
          {siteName}
        </span>
      </div>
    </div>
  );
}

export function WelcomeScreen({
  siteConfig,
  currentLanguage,
  onChangeLanguage,
}: WelcomeScreenProps) {
  const { t } = useTranslation();
  const {
    authBusy,
    authError,
    signInWithGoogle,
    signUpWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    clearAuthError,
  } = useAuth();

  const [view, setView] = useState<'landing' | 'login' | 'signup'>('landing');
  const [langPickerOpen, setLangPickerOpen] = useState(false);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Registration fields (nickname, birthday, gender, nationality, bio + account credentials)
  const [nickname, setNickname] = useState('');
  const [birthday, setBirthday] = useState('');
  const [gender, setGender] = useState<GenderOption | ''>('');
  const [nationality, setNationality] = useState('');
  const [bio, setBio] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [localError, setLocalError] = useState<string | null>(null);
  const [nameStatus, setNameStatus] = useState<'idle' | 'checking' | NicknameAvailability>('idle');

  const brand = getLocalizedSiteBrand(t, siteConfig);
  const displayError = localError || authError;
  const todayIso = new Date().toISOString().slice(0, 10);
  const currentLangObj =
    SUPPORTED_LANGUAGES.find((item) => item.code === currentLanguage) ?? SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    if (view !== 'signup') {
      setNameStatus('idle');
      return;
    }
    const cleaned = normalizeNickname(nickname);
    if (!cleaned) {
      setNameStatus('idle');
      return;
    }
    let cancelled = false;
    setNameStatus('checking');
    const timer = window.setTimeout(() => {
      void checkNicknameAvailability(cleaned).then((status) => {
        if (!cancelled) {
          setNameStatus(status);
        }
      });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [view, nickname]);

  const switchView = (next: 'landing' | 'login' | 'signup') => {
    setLocalError(null);
    clearAuthError();
    setView(next);
  };

  const handleGoogleLogin = async () => {
    setLocalError(null);
    clearAuthError();
    await signInWithGoogle();
  };

  const handleGoogleSignup = async () => {
    setLocalError(null);
    clearAuthError();
    await signUpWithGoogle();
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    if (!loginEmail.trim()) {
      setLocalError(t('auth.errEmailRequired'));
      return;
    }
    if (loginPassword.length < 6) {
      setLocalError(t('auth.errPasswordLength'));
      return;
    }
    await signInWithEmail(loginEmail, loginPassword);
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    const normalizedName = normalizeNickname(nickname);
    if (!normalizedName) {
      setLocalError(t('auth.errNameRequired'));
      return;
    }
    if (nameStatus === 'taken') {
      setLocalError(t('auth.errNameTaken'));
      return;
    }
    if (!birthday) {
      setLocalError(t('auth.errBirthdayRequired'));
      return;
    }
    if (!gender) {
      setLocalError(t('auth.errGenderRequired'));
      return;
    }
    if (!nationality) {
      setLocalError(t('auth.errNationalityRequired'));
      return;
    }
    if (!bio.trim()) {
      setLocalError(t('auth.errBioRequired'));
      return;
    }
    if (!signupEmail.trim()) {
      setLocalError(t('auth.errEmailRequired'));
      return;
    }
    if (signupPassword.length < 6) {
      setLocalError(t('auth.errPasswordLength'));
      return;
    }
    if (signupPassword !== confirmPassword) {
      setLocalError(t('auth.errPasswordMismatch'));
      return;
    }

    const ok = await signUpWithEmail(
      {
        name: normalizedName,
        birthday,
        gender,
        nationality,
        bio: bio.trim(),
      },
      signupEmail,
      signupPassword
    );
    if (ok) {
      onChangeLanguage(resolveDefaultLanguageByNationality(nationality));
    }
  };

  const realmsLine = GAME_ORDER.map((g) => t(`games.${g}.shortName`)).join(' · ');

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-clip bg-gradient-to-b from-[#24170E] via-[#160F09] to-[#0D0804] text-[#FAF0DD] flex flex-col">
      {/* Atmospheric Radial Gold Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_18%,rgba(232,190,104,0.22)_0%,rgba(168,116,38,0.06)_42%,transparent_72%)]"
      />

      {/* Decorative Corner Filigree Frame */}
      <span
        aria-hidden="true"
        className="pointer-events-none fixed top-3 left-3 sm:top-5 sm:left-5 w-6 h-6 border-t border-l border-[#E6C072]/45 rounded-tl-sm"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none fixed top-3 right-3 sm:top-5 sm:right-5 w-6 h-6 border-t border-r border-[#E6C072]/45 rounded-tr-sm"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none fixed bottom-3 left-3 sm:bottom-5 sm:left-5 w-6 h-6 border-b border-l border-[#E6C072]/45 rounded-bl-sm"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none fixed bottom-3 right-3 sm:bottom-5 sm:right-5 w-6 h-6 border-b border-r border-[#E6C072]/45 rounded-br-sm"
      />

      {/* Top Bar: Back button (in auth forms) + Language Switcher */}
      <header className="relative z-20 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-4 pb-2 flex items-center justify-between gap-3">
        {view !== 'landing' ? (
          <button
            type="button"
            onClick={() => switchView('landing')}
            aria-label={t('common.back')}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-full bg-white/8 border border-[#E6C072]/35 text-[#F6E8CD] font-label text-label-md hover:bg-white/14 active:scale-95 transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px]">arrow_back</span>
            <span>{t('common.back')}</span>
          </button>
        ) : (
          <div />
        )}

        <button
          type="button"
          onClick={() => setLangPickerOpen(true)}
          aria-label={t('settings.languageTitle')}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-full bg-white/8 border border-[#E6C072]/35 text-[#F6E8CD] font-label text-label-md hover:bg-white/14 active:scale-95 transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px] text-[#EAC26E]">translate</span>
          <span>{currentLangObj.nativeName}</span>
        </button>
      </header>

      {/* Main Content */}
      {view === 'landing' && (
        <main className="relative z-10 flex-1 w-full max-w-lg mx-auto px-5 sm:px-8 pt-6 pb-[max(3rem,calc(env(safe-area-inset-bottom)+2rem))] flex flex-col justify-between gap-8">
          {/* Center Focal Brand Crest */}
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-5 py-6">
            <BrandLogo size="xl" customSrc={siteConfig.logoUrl} />

            <div className="flex flex-col items-center gap-2.5 max-w-md">
              <h1 className="font-serif text-[38px] sm:text-[46px] font-bold tracking-[0.22em] text-[#FFF4DC] leading-tight pl-[0.22em]">
                {brand.siteName}
              </h1>
              <div className="w-20 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#E5BA63] to-transparent" />
              <p className="font-body text-[15px] sm:text-[16px] text-[#DEC9A6] leading-relaxed text-balance pt-0.5">
                {brand.siteSubtitle}
              </p>
            </div>

            {/* Classical 8-Realm Typographic Strip */}
            <div className="mt-2 pt-4 border-t border-[#E6C072]/20 w-full max-w-sm flex flex-col items-center gap-1.5">
              <span className="font-label text-[11px] tracking-[0.14em] text-[#E6BF6E]">
                {t('welcome.realmsCaption')}
              </span>
              <p className="font-body text-[13px] text-[#CBB592] leading-relaxed">{realmsLine}</p>
            </div>
          </div>

          {/* Bottom Dual Action Buttons: Login & Register */}
          <div className="w-full flex flex-col gap-3">
            {displayError && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-xl bg-danger/15 border border-danger/45 text-[#FFD8D3] font-body text-body-sm text-center"
              >
                {displayError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => switchView('login')}
                className="min-h-[54px] px-4 py-3 rounded-2xl btn-imperial-gold font-label text-[15px] sm:text-[16px] font-bold tracking-wide inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">login</span>
                <span>{t('welcome.loginBtn')}</span>
              </button>

              <button
                type="button"
                onClick={() => switchView('signup')}
                className="min-h-[54px] px-4 py-3 rounded-2xl bg-white/9 border border-[#E6C072]/60 text-[#FCE8BE] hover:bg-white/15 font-label text-[15px] sm:text-[16px] font-bold tracking-wide inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer shadow-[0_8px_22px_rgba(0,0,0,0.28)]"
              >
                <span className="material-symbols-outlined text-[20px]">person_add</span>
                <span>{t('welcome.registerBtn')}</span>
              </button>
            </div>

            <p className="text-center font-label text-[12px] text-[#A89274]">
              {t('welcome.accountRequiredNote')}
            </p>
          </div>
        </main>
      )}

      {/* Login View */}
      {view === 'login' && (
        <main className="relative z-10 flex-1 w-full max-w-md mx-auto px-4 sm:px-6 pt-3 pb-[max(3.5rem,calc(env(safe-area-inset-bottom)+2rem))] flex flex-col justify-center">
          <div className="imperial-card rounded-3xl p-5 sm:p-6 text-ink shadow-2xl flex flex-col gap-5">
            <div className="flex items-center gap-3.5">
              <BrandLogo size="sm" customSrc={siteConfig.logoUrl} />
              <div className="flex flex-col min-w-0">
                <h1 className="font-headline text-headline-md text-ink truncate">
                  {t('auth.loginTitle')}
                </h1>
                <span className="font-body text-body-sm text-ink-2 truncate">
                  {t('welcome.loginSubtitle')}
                </span>
              </div>
            </div>

            {/* Google Sign-In */}
            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleLogin}
              className="w-full min-h-[48px] py-2.5 px-4 rounded-xl bg-background border border-line hover:bg-surface-2 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 font-label text-label-lg text-ink cursor-pointer disabled:opacity-60 shadow-xs"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.29a12 12 0 0 0 0 10.8l4-3.1z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l4 3.1c.94-2.84 3.59-4.95 6.71-4.95z"
                />
              </svg>
              <span>{t('auth.continueGoogle')}</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-line" />
              <span className="font-label text-label-sm text-ink-2">{t('auth.orEmail')}</span>
              <div className="h-px flex-1 bg-line" />
            </div>

            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-3.5">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-ink-2">{t('auth.email')}</span>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="name@example.com"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-background border border-line text-ink font-body text-body-md focus:outline-none focus:border-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-ink-2">{t('auth.password')}</span>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    autoComplete="current-password"
                    placeholder={t('auth.passwordPlaceholder')}
                    className="w-full min-h-[46px] pl-3.5 pr-11 py-2.5 rounded-xl bg-background border border-line text-ink font-body text-body-md focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? t('welcome.hidePassword') : t('welcome.showPassword')}
                    aria-pressed={showLoginPassword}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg inline-flex items-center justify-center text-ink-2 hover:text-ink hover:bg-surface-2/80 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showLoginPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </label>

              {displayError && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-xl bg-danger/10 border border-danger/30 text-danger font-body text-body-sm"
                >
                  {displayError}
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="mt-1 w-full min-h-[48px] py-3 px-4 rounded-xl btn-imperial-gold font-label text-label-lg font-bold cursor-pointer disabled:opacity-60"
              >
                {authBusy ? t('common.processing') : t('welcome.loginBtn')}
              </button>
            </form>

            <div className="pt-2 border-t border-line/80 text-center">
              <button
                type="button"
                onClick={() => switchView('signup')}
                className="font-label text-label-md text-gold-deep hover:underline cursor-pointer"
              >
                {t('welcome.switchToRegister')}
              </button>
            </div>
          </div>
        </main>
      )}

      {/* Registration View (Nickname, Birthday, Gender, Nationality, Bio + Email & Password) */}
      {view === 'signup' && (
        <main className="relative z-10 flex-1 w-full max-w-lg mx-auto px-4 sm:px-6 pt-2 pb-[max(3.5rem,calc(env(safe-area-inset-bottom)+2rem))] flex flex-col justify-center">
          <div className="imperial-card rounded-3xl p-5 sm:p-6 text-ink shadow-2xl flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <BrandLogo size="sm" customSrc={siteConfig.logoUrl} />
              <div className="flex flex-col min-w-0">
                <h1 className="font-headline text-headline-md text-ink truncate">
                  {t('auth.signupTitle')}
                </h1>
                <span className="font-body text-body-sm text-ink-2 truncate">
                  {t('welcome.registerSubtitle')}
                </span>
              </div>
            </div>

            {/* Google Quick Sign-Up */}
            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleSignup}
              className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-background border border-line hover:bg-surface-2 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 font-label text-label-lg text-ink cursor-pointer disabled:opacity-60 shadow-xs"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.29a12 12 0 0 0 0 10.8l4-3.1z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l4 3.1c.94-2.84 3.59-4.95 6.71-4.95z"
                />
              </svg>
              <span>{t('auth.signupGoogle')}</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-line" />
              <span className="font-label text-label-sm text-ink-2">{t('auth.orEmail')}</span>
              <div className="h-px flex-1 bg-line" />
            </div>

            <form onSubmit={handleSignupSubmit} className="flex flex-col gap-3.5">
              {/* 1. Nickname */}
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-ink-2">
                  {t('auth.nickname')} <span className="text-danger">*</span>
                </span>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  maxLength={24}
                  placeholder={t('auth.nicknamePlaceholder')}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-background border text-ink font-body text-body-md focus:outline-none ${
                    nameStatus === 'taken'
                      ? 'border-danger focus:border-danger'
                      : 'border-line focus:border-primary'
                  }`}
                />
                {nameStatus === 'idle' && (
                  <span className="font-body text-[12px] text-ink-2 leading-snug">
                    {t('auth.nameUniqueRule')}
                  </span>
                )}
                {nameStatus === 'checking' && (
                  <span className="font-label text-[12px] text-ink-2">
                    {t('auth.nameChecking')}
                  </span>
                )}
                {nameStatus === 'available' && (
                  <span className="inline-flex items-center gap-1 font-label text-[12px] text-emerald-700">
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      check_circle
                    </span>
                    <span>{t('auth.nameAvailable')}</span>
                  </span>
                )}
                {nameStatus === 'taken' && (
                  <span className="inline-flex items-center gap-1 font-label text-[12px] text-danger">
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      error
                    </span>
                    <span>{t('auth.nameTakenHint')}</span>
                  </span>
                )}
              </label>

              {/* 2. Gender */}
              <div className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-ink-2">
                  {t('auth.gender')} <span className="text-danger">*</span>
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {GENDER_OPTIONS.map((opt) => {
                    const selected = gender === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setGender(opt)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl font-label text-label-md transition-all cursor-pointer border ${
                          selected
                            ? 'btn-imperial-walnut border-transparent shadow-xs'
                            : 'bg-background border-line text-ink hover:bg-surface-2'
                        }`}
                      >
                        {t(`profile.genders.${opt}`)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Birthday & 4. Nationality */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-ink-2">
                    {t('auth.birthday')} <span className="text-danger">*</span>
                  </span>
                  <input
                    type="date"
                    value={birthday}
                    min="1900-01-01"
                    max={todayIso}
                    onChange={(e) => setBirthday(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-background border border-line text-ink font-body text-body-md focus:outline-none focus:border-primary"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-ink-2">
                    {t('auth.nationality')} <span className="text-danger">*</span>
                  </span>
                  <select
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-background border border-line text-ink font-body text-body-md focus:outline-none focus:border-primary"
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

              {/* 5. Self-Introduction Bio */}
              <label className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-md text-ink-2">
                    {t('auth.bio')} <span className="text-danger">*</span>
                  </span>
                  <span className="font-label text-[11px] text-ink-2 tabular-nums">
                    {bio.length} / 140
                  </span>
                </div>
                <textarea
                  rows={2}
                  value={bio}
                  maxLength={140}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={t('auth.bioPlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-line text-ink font-body text-body-md focus:outline-none focus:border-primary resize-none"
                />
              </label>

              {/* Account Credentials */}
              <div className="pt-2 border-t border-line/80 flex flex-col gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-ink-2">
                    {t('auth.email')} <span className="text-danger">*</span>
                  </span>
                  <input
                    type="email"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    autoComplete="email"
                    placeholder="name@example.com"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-background border border-line text-ink font-body text-body-md focus:outline-none focus:border-primary"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-ink-2">
                      {t('auth.password')} <span className="text-danger">*</span>
                    </span>
                    <div className="relative">
                      <input
                        type={showSignupPassword ? 'text' : 'password'}
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder={t('auth.passwordPlaceholder')}
                        className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 rounded-xl bg-background border border-line text-ink font-body text-body-md focus:outline-none focus:border-primary"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword((prev) => !prev)}
                        aria-label={showSignupPassword ? t('welcome.hidePassword') : t('welcome.showPassword')}
                        aria-pressed={showSignupPassword}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg inline-flex items-center justify-center text-ink-2 hover:text-ink hover:bg-surface-2/80 transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          {showSignupPassword ? 'visibility_off' : 'visibility'}
                        </span>
                      </button>
                    </div>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-ink-2">
                      {t('auth.confirmPassword')} <span className="text-danger">*</span>
                    </span>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder={t('auth.confirmPasswordPlaceholder')}
                        className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 rounded-xl bg-background border border-line text-ink font-body text-body-md focus:outline-none focus:border-primary"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={showConfirmPassword ? t('welcome.hidePassword') : t('welcome.showPassword')}
                        aria-pressed={showConfirmPassword}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg inline-flex items-center justify-center text-ink-2 hover:text-ink hover:bg-surface-2/80 transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          {showConfirmPassword ? 'visibility_off' : 'visibility'}
                        </span>
                      </button>
                    </div>
                  </label>
                </div>
              </div>

              {displayError && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-xl bg-danger/10 border border-danger/30 text-danger font-body text-body-sm"
                >
                  {displayError}
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy || nameStatus === 'taken'}
                className="mt-1 w-full min-h-[48px] py-3 px-4 rounded-xl btn-imperial-gold font-label text-label-lg font-bold cursor-pointer disabled:opacity-60"
              >
                {authBusy ? t('common.processing') : t('welcome.completeRegister')}
              </button>
            </form>

            <div className="pt-2 border-t border-line/80 text-center">
              <button
                type="button"
                onClick={() => switchView('login')}
                className="font-label text-label-md text-gold-deep hover:underline cursor-pointer"
              >
                {t('welcome.switchToLogin')}
              </button>
            </div>
          </div>
        </main>
      )}

      {/* Language Picker Bottom-Sheet */}
      <AnimatedModal
        open={langPickerOpen}
        variant="sheet"
        backdropClassName="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#120A04]/70 backdrop-blur-xs p-0 sm:p-4"
        cardClassName="w-full max-w-md imperial-card rounded-t-3xl sm:rounded-2xl px-5 pt-5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4 text-ink shadow-2xl flex flex-col gap-3 max-h-[82dvh] overflow-hidden"
        role="dialog"
        ariaLabel={t('settings.languageModalTitle')}
        onBackdropClick={() => setLangPickerOpen(false)}
      >
            <div className="sm:hidden w-10 h-1 rounded-full bg-line mx-auto -mt-1.5 shrink-0" />
            <div className="flex items-center justify-between gap-2 shrink-0">
              <h2 className="font-headline text-headline-sm text-ink">
                {t('settings.languageModalTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setLangPickerOpen(false)}
                aria-label={t('common.closeWindow')}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-2 text-ink cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-6 sm:pb-7">
              {SUPPORTED_LANGUAGES.map((opt) => {
                const active = opt.code === currentLanguage;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      onChangeLanguage(opt.code);
                      setLangPickerOpen(false);
                    }}
                    className={`min-h-[52px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      active
                        ? 'bg-primary-soft/80 border-primary text-ink font-semibold'
                        : 'bg-background/80 border-line text-ink hover:bg-surface-2'
                    }`}
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md truncate">{opt.nativeName}</span>
                      <span className="font-label text-label-sm text-ink-2 truncate">
                        {t(`languageNames.${opt.code}`, { defaultValue: opt.englishName })}
                      </span>
                    </div>
                    {active && (
                      <span className="material-symbols-outlined text-[20px] text-gold-deep shrink-0">
                        check_circle
                      </span>
                    )}
                  </button>
                );
              })}
              </div>
            </div>
      </AnimatedModal>
    </div>
  );
}
