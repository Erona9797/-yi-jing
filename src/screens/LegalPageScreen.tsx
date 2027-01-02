import { useState } from 'react';
import type { User } from 'firebase/auth';
import { BrandLogo } from '../components/BrandLogo';
import type { DeleteAccountResult } from '../contexts/AuthContext';
import type { SiteConfig } from '../types';

export type LegalPageSlug = 'privacy' | 'terms' | 'delete-account';

export const DEVELOPER_CONTACT_EMAIL = 'azi814126@gmail.com';
const POLICY_EFFECTIVE_DATE = '2026-12-13';

export function resolveLegalSlugFromPath(pathname: string): LegalPageSlug | null {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean === '/privacy') return 'privacy';
  if (clean === '/terms') return 'terms';
  if (clean === '/delete-account') return 'delete-account';
  return null;
}

interface LegalPageScreenProps {
  slug: LegalPageSlug;
  siteConfig: SiteConfig;
  user: User | null;
  authBusy: boolean;
  onNavigateLegal: (next: LegalPageSlug) => void;
  onBackToApp: () => void;
  onDeleteAccount: (passwordForReauth?: string) => Promise<DeleteAccountResult>;
}

export function LegalPageScreen({
  slug,
  siteConfig,
  user,
  authBusy,
  onNavigateLegal,
  onBackToApp,
  onDeleteAccount,
}: LegalPageScreenProps) {
  const siteName = siteConfig.siteName || '弈境';
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [confirmWord, setConfirmWord] = useState('');
  const [reauthPassword, setReauthPassword] = useState('');
  const [showReauthPassword, setShowReauthPassword] = useState(false);
  const [needsPasswordReauth, setNeedsPasswordReauth] = useState(false);
  const [deleteFeedback, setDeleteFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const [deletedDone, setDeletedDone] = useState(false);

  const isPasswordAccount = Boolean(
    user?.providerData.some((p) => p.providerId === 'password')
  );

  const canSubmitDelete =
    Boolean(user) &&
    confirmChecked &&
    confirmWord.trim().toUpperCase() === 'DELETE' &&
    (!needsPasswordReauth || reauthPassword.trim().length > 0) &&
    !authBusy;

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitDelete) return;
    setDeleteFeedback(null);

    const res = await onDeleteAccount(
      needsPasswordReauth ? reauthPassword : undefined
    );
    if (res.ok) {
      setDeletedDone(true);
      setConfirmChecked(false);
      setConfirmWord('');
      setReauthPassword('');
      setNeedsPasswordReauth(false);
      setDeleteFeedback({
        tone: 'success',
        text: '您的《弈境》帳號與雲端戰績存檔已永久刪除完成。',
      });
      return;
    }

    if (res.requiresRecentLogin && isPasswordAccount) {
      setNeedsPasswordReauth(true);
    }
    setDeleteFeedback({
      tone: 'error',
      text: res.error || '刪除帳號時發生錯誤，請稍後再試或寄信聯繫開發者協助處理。',
    });
  };

  const mailtoDeleteSubject = encodeURIComponent(`【${siteName}】申請刪除帳號與個人資料`);
  const mailtoDeleteBody = encodeURIComponent(
    `您好，\n\n我希望永久刪除我在《${siteName}》的帳號與所有相關雲端戰績資料：\n\n• 註冊電子郵件：${user?.email ?? '（請填寫您的註冊信箱）'}\n• 帳號 UID（選填）：${user?.uid ?? '（若不知可留空）'}\n\n我了解帳號刪除後將無法復原，感謝協助。`
  );
  const mailtoDeleteHref = `mailto:${DEVELOPER_CONTACT_EMAIL}?subject=${mailtoDeleteSubject}&body=${mailtoDeleteBody}`;

  const pageMeta: Record<
    LegalPageSlug,
    { title: string; subtitle: string; enTitle: string; icon: string }
  > = {
    privacy: {
      title: '隱私權政策',
      subtitle: '個人資料保護與帳號資料使用說明',
      enTitle: 'Privacy Policy',
      icon: 'shield',
    },
    terms: {
      title: '服務條款',
      subtitle: '使用規範、公平競技原則與智慧財產權聲明',
      enTitle: 'Terms of Service',
      icon: 'gavel',
    },
    'delete-account': {
      title: '刪除帳號與資料',
      subtitle: '永久清除帳號資料、戰績與棋譜紀錄',
      enTitle: 'Account & Data Deletion',
      icon: 'person_remove',
    },
  };

  const activeMeta = pageMeta[slug];

  return (
    <div className="min-h-screen flex flex-col bg-background text-ink">
      {/* Top Static Legal Navigation Header */}
      <header className="sticky top-0 z-30 imperial-topbar backdrop-blur-md px-4 sm:px-6 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBackToApp}
              aria-label={user ? '返回設定' : `返回 ${siteName}`}
              className="inline-flex items-center justify-center w-11 h-11 rounded-full imperial-topbar-btn cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            </button>
            <BrandLogo size="sm" customSrc={siteConfig.logoUrl} />
            <div className="flex flex-col min-w-0">
              <span className="font-serif text-[18px] sm:text-[20px] font-bold tracking-[0.12em] text-[#231507] truncate leading-tight">
                {siteName}
              </span>
              <span className="font-label text-[11px] text-[#855C22] truncate">
                {activeMeta.title} · {activeMeta.enTitle}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-surface border border-[#D4B98C] text-ink font-label text-label-md hover:bg-primary-soft transition-colors cursor-pointer shrink-0"
          >
            {user ? '返回設定' : '前往首頁'}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-20 sm:pt-8 sm:pb-24 flex flex-col gap-5">
        {/* Imperial Obsidian Banner */}
        <section className="relative overflow-hidden rounded-2xl imperial-obsidian px-5 py-6 sm:px-7 sm:py-7 text-[#FAF0DC]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-14 -right-10 w-48 h-48 rounded-full bg-[radial-gradient(circle,rgba(232,195,114,0.2)_0%,transparent_70%)]"
          />
          <div className="relative z-10 flex items-start gap-4">
            <span className="w-12 h-12 rounded-2xl bg-[#E5BA68]/18 border border-[#E5BA68]/55 text-[#F6CE72] inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">{activeMeta.icon}</span>
            </span>
            <div className="flex flex-col gap-1 min-w-0">
              <h1 className="font-serif text-[22px] sm:text-[26px] font-bold tracking-[0.08em] text-[#FFF6DE]">
                {siteName} — {activeMeta.title}
              </h1>
              <p className="font-body text-body-md text-[#DECBA8] leading-relaxed">
                {activeMeta.subtitle}
              </p>
              <p className="font-label text-label-sm text-[#C7B08A] mt-1">
                生效與最後更新日期：{POLICY_EFFECTIVE_DATE} · 開發者聯絡信箱：{DEVELOPER_CONTACT_EMAIL}
              </p>
            </div>
          </div>
        </section>

        {/* ===================== 1. PRIVACY POLICY (/privacy) ===================== */}
        {slug === 'privacy' && (
          <article className="imperial-card rounded-2xl p-5 sm:p-7 flex flex-col gap-6 font-body text-body-md text-ink leading-relaxed">
            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-ink">
                一、總則與開發者資訊
              </h2>
              <p className="text-ink-2">
                歡迎使用《{siteName}》（以下簡稱「本應用」）。本應用高度重視您的個人隱私與資料安全。本隱私權政策說明當您使用本應用進行棋類對弈、學堂練習、棋譜複盤與棋友互動時，我們如何蒐集、使用、保存及保護您的資料，並遵循 Google Play 與 Apple App Store 之隱私規範。
              </p>
            </section>

            <section className="flex flex-col gap-2.5">
              <h2 className="font-headline text-headline-sm text-ink">
                二、我們蒐集的資料與使用目的
              </h2>
              <p className="text-ink-2">
                本應用使用 <strong>Google Firebase（Firebase Authentication 與 Cloud Firestore）</strong> 提供安全的帳號登入驗證與雲端戰績存檔服務，僅蒐集維持核心功能所必需的最少資料：
              </p>
              <ul className="list-disc pl-5 flex flex-col gap-2 text-ink-2">
                <li>
                  <strong className="text-ink">帳號驗證資訊（Firebase Authentication）：</strong>
                  電子郵件地址、登入驗證識別碼（UID）、顯示暱稱與頭像圖片連結，用於識別帳號身分、保護登入安全及跨裝置存取您的帳戶。
                </li>
                <li>
                  <strong className="text-ink">戰績存檔與棋譜資料（Cloud Firestore）：</strong>
                  八大棋種（象棋、暗棋、圍棋、西洋棋、將棋、跳棋、黑白棋、五子棋）之 ELO 積分、段位稱號、勝率統計、歷史棋譜紀錄、學堂完成進度、勳章狀態、公開棋手名片與偏好設定。
                </li>
                <li>
                  <strong className="text-ink">社交互動與用戶反饋（依用戶主動操作）：</strong>
                  您主動建立之好友關係、一對一棋友訊息與透過「設定」頁面送出的問題回報或功能建議。
                </li>
                <li>
                  <strong className="text-ink">裝置本機暫存（Local Storage）：</strong>
                  用於保存介面語系、音效風格設定與近期對戰防重複冷卻名單，僅存放於您的瀏覽器或裝置本機，不會用於跨站追蹤。
                </li>
              </ul>
            </section>

            <section className="flex flex-col gap-2 rounded-xl bg-primary-soft/55 border border-[#D4B98C] p-4">
              <h2 className="font-headline text-title-md text-ink">
                三、嚴格承諾：絕不向第三方出售個人資料
              </h2>
              <p className="text-ink-2">
                本應用<strong>絕不向任何第三方出售、出租、交易或交換您的個人資料</strong>，亦未接入任何第三方廣告追蹤 SDK 或跨應用廣告辨識碼（IDFA / AAID）。您的帳號與對局資料僅透過 Google Firebase 基礎設施進行加密傳輸與雲端儲存，以維持遊戲服務正常運作。
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-ink">
                四、資料安全與保存期間
              </h2>
              <p className="text-ink-2">
                所有與伺服器間之連線皆透過 HTTPS / TLS 加密傳輸，並搭配嚴格的 Firestore 安全存取規則，確保私人戰績與帳號設定僅限本人存取。您的資料將保存至您主動刪除帳號為止。
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-ink">
                五、您的隱私權利與帳號刪除
              </h2>
              <p className="text-ink-2">
                您隨時有權查閱、修改個人檔案資料，或申請永久刪除您的帳號與全部雲端戰績。您可直接於應用內「設定 → 刪除帳號」或前往{' '}
                <a
                  href="/delete-account"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateLegal('delete-account');
                  }}
                  className="text-primary font-semibold underline underline-offset-2"
                >
                  刪除帳號專頁（/delete-account）
                </a>{' '}
                立即執行自助刪除，或來信{' '}
                <a
                  href={`mailto:${DEVELOPER_CONTACT_EMAIL}`}
                  className="text-primary font-semibold underline underline-offset-2"
                >
                  {DEVELOPER_CONTACT_EMAIL}
                </a>{' '}
                由開發者於 7 個工作日內協助清除。
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-ink">
                六、兒童隱私保護
              </h2>
              <p className="text-ink-2">
                本應用無意主動蒐集未滿 13 歲（或您所在司法管轄區法定最低年齡）兒童之個人資料。若家長或監護人發現未成年人在未經同意下建立帳號，請聯繫{' '}
                <a
                  href={`mailto:${DEVELOPER_CONTACT_EMAIL}`}
                  className="text-primary font-semibold underline underline-offset-2"
                >
                  {DEVELOPER_CONTACT_EMAIL}
                </a>
                ，我們將立即刪除該帳號與所有相關紀錄。
              </p>
            </section>

            <section className="pt-4 border-t border-line flex flex-col gap-1.5 text-body-sm text-ink-2">
              <h3 className="font-title text-label-lg text-ink">
                English Summary (For App Store / Google Play Review)
              </h3>
              <p>
                {siteName} uses Google Firebase (Firebase Authentication and Cloud Firestore) strictly for user account authentication, cloud match history storage, Elo rating sync, and user-initiated social features. We do not sell, rent, or share personal data with third parties and do not use third-party advertising trackers. Users can permanently delete their account and cloud data anytime in-app via Settings → Delete Account, online at /delete-account, or by emailing{' '}
                <a
                  href={`mailto:${DEVELOPER_CONTACT_EMAIL}`}
                  className="text-primary font-semibold underline underline-offset-2"
                >
                  {DEVELOPER_CONTACT_EMAIL}
                </a>
                .
              </p>
            </section>
          </article>
        )}

        {/* ===================== 2. TERMS OF SERVICE (/terms) ===================== */}
        {slug === 'terms' && (
          <article className="imperial-card rounded-2xl p-5 sm:p-7 flex flex-col gap-6 font-body text-body-md text-ink leading-relaxed">
            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-ink">
                一、條款同意與服務內容
              </h2>
              <p className="text-ink-2">
                當您註冊、登入或使用《{siteName}》（以下簡稱「本應用」），即表示您已閱讀、理解並同意遵守本服務條款。本應用提供八大經典棋類之線上對弈、實戰切磋、學堂教學、現場觀戰與棋譜複盤等娛樂與學習服務。
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-ink">
                二、帳號註冊與安全義務
              </h2>
              <ul className="list-disc pl-5 flex flex-col gap-1.5 text-ink-2">
                <li>本應用採用 Google Firebase 進行帳號驗證，您可透過 Google 帳號或電子郵件建立個人檔案。</li>
                <li>您有責任妥善保管帳號登入憑證，對該帳號下發生之所有操作負責；若發現異常登入，請立即變更密碼並通知開發者。</li>
                <li>不得冒用他人身分、使用冒犯性暱稱，或建立大量異常帳號干擾排行榜公平性。</li>
              </ul>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-ink">
                三、公平競技與社群行為準則
              </h2>
              <ul className="list-disc pl-5 flex flex-col gap-1.5 text-ink-2">
                <li>請尊重所有棋友與對手，禁止於聊天室、個人簡介或用戶反饋中散佈騷擾、仇恨、色情、詐騙或違法資訊。</li>
                <li>禁止利用系統漏洞、自動化腳本或任何未經授權之外掛工具篡改 ELO 積分與對局結果。</li>
                <li>若經查證有重大違規情事，開發者保留暫停、限制部分功能或終止該帳號之權利。</li>
              </ul>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-ink">
                四、智慧財產權
              </h2>
              <p className="text-ink-2">
                本應用包含之品牌標誌、視覺設計、介面排版、音效與軟體程式碼，均受著作權與相關智慧財產權法律保護。未經開發者事前書面同意，不得進行重製、逆向工程、散布或用於任何商業用途。
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-ink">
                五、服務維護、免責聲明與條款修訂
              </h2>
              <p className="text-ink-2">
                本應用係依「現況」提供，我們將盡力維持連線穩定與雲端存檔安全，但對於因系統例行維護、電信網路中斷或第三方雲端服務不可抗力因素造成之暫時中斷，恕不負損害賠償責任。開發者得因應法規或功能調整修訂本條款，修訂後版本將直接公告於本頁面。
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-ink">
                六、終止使用與帳號刪除
              </h2>
              <p className="text-ink-2">
                您可隨時停止使用本應用，並可透過{' '}
                <a
                  href="/delete-account"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateLegal('delete-account');
                  }}
                  className="text-primary font-semibold underline underline-offset-2"
                >
                  刪除帳號專頁（/delete-account）
                </a>{' '}
                或應用內「設定 → 刪除帳號」永久移除您的帳號與所有雲端戰績。
              </p>
            </section>

            <section className="pt-4 border-t border-line flex flex-col gap-1.5 text-body-sm text-ink-2">
              <h3 className="font-title text-label-lg text-ink">
                English Summary (Terms of Service)
              </h3>
              <p>
                By using {siteName}, you agree to abide by fair-play rules, refrain from abusive conduct or unauthorized automation, and safeguard your Firebase account credentials. All original visuals and code belong to the developer. For questions or support, contact{' '}
                <a
                  href={`mailto:${DEVELOPER_CONTACT_EMAIL}`}
                  className="text-primary font-semibold underline underline-offset-2"
                >
                  {DEVELOPER_CONTACT_EMAIL}
                </a>
                .
              </p>
            </section>
          </article>
        )}

        {/* ===================== 3. DELETE ACCOUNT (/delete-account) ===================== */}
        {slug === 'delete-account' && (
          <div className="flex flex-col gap-5">
            {/* Disclosure of deleted vs retained data (Required by Google Play & App Store) */}
            <section className="imperial-card rounded-2xl p-5 sm:p-7 flex flex-col gap-4 font-body text-body-md text-ink leading-relaxed">
              <h2 className="font-headline text-headline-sm text-ink">
                刪除帳號與資料清除說明
              </h2>
              <p className="text-ink-2">
                《{siteName}》提供完整且透明的帳號刪除機制。一旦執行刪除程序，系統將<strong>永久移除以下所有資料且無法復原</strong>：
              </p>
              <ul className="list-disc pl-5 flex flex-col gap-1.5 text-ink-2">
                <li>
                  <strong className="text-ink">Firebase Authentication 登入帳號與憑證</strong>（電子郵件與 UID 解除綁定）。
                </li>
                <li>
                  <strong className="text-ink">Cloud Firestore 雲端戰績檔案</strong>（八大棋種 ELO 積分、段位、勝率、勳章與學堂進度）。
                </li>
                <li>
                  <strong className="text-ink">全部個人對局棋譜紀錄</strong>（雲端對局紀錄與本機瀏覽器快取）。
                </li>
                <li>
                  <strong className="text-ink">公開棋手名片、排行榜與唯一姓名佔用</strong>（自棋手搜尋與排行榜中徹底移除，並立即釋出原姓名供其他用戶使用）。
                </li>
              </ul>
              <p className="text-body-sm text-ink-2">
                資料留存說明：帳號刪除完成後，本應用不再保留任何可識別您身分的個人資料；若採電子郵件人工申請，我們將於收到確認信後 <strong>7 個工作日內</strong>完成全部清除作業。
              </p>
            </section>

            {/* Method 1: Self-Service Online / In-App Deletion */}
            <section className="imperial-card rounded-2xl p-5 sm:p-7 flex flex-col gap-4 border border-danger/35">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-danger/12 border border-danger/30 text-danger inline-flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">delete_forever</span>
                </span>
                <div>
                  <h2 className="font-headline text-headline-sm text-ink">
                    方式一：立即自助刪除帳號（推薦）
                  </h2>
                  <p className="font-body text-body-sm text-ink-2">
                    直接透過目前登入的 Firebase 帳號即時永久刪除所有雲端資料
                  </p>
                </div>
              </div>

              {deletedDone ? (
                <div
                  role="status"
                  className="rounded-xl bg-[#EAF4EC] border border-[#84B993] px-4 py-3.5 flex flex-col gap-2 text-[#1F5433]"
                >
                  <p className="font-title text-title-md">帳號與資料已永久刪除</p>
                  <p className="font-body text-body-sm">
                    您的《{siteName}》帳號、雲端戰績與公開檔案已全部清除完成。感謝您曾經與我們對弈。
                  </p>
                  <button
                    type="button"
                    onClick={onBackToApp}
                    className="self-start mt-1 min-h-[42px] px-4 py-2 rounded-xl btn-imperial-walnut font-label text-label-md cursor-pointer"
                  >
                    返回首頁
                  </button>
                </div>
              ) : user ? (
                <form onSubmit={handleConfirmDelete} className="flex flex-col gap-4">
                  <div className="rounded-xl bg-surface-2/75 border border-line px-4 py-3 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-ink-2">目前登入帳號</span>
                    <span className="font-title text-title-md text-ink break-all">
                      {user.email || user.displayName || '已登入棋手'}
                    </span>
                    <span className="font-label text-caption text-ink-2 tabular-nums break-all">
                      UID：{user.uid}
                    </span>
                  </div>

                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={confirmChecked}
                      onChange={(e) => setConfirmChecked(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-[#A63631] cursor-pointer shrink-0"
                    />
                    <span className="font-body text-body-sm text-ink leading-snug">
                      我已了解此操作無法復原，刪除後將永久清除我的帳號、八大棋種 ELO 積分、段位勳章與全部棋譜紀錄。
                    </span>
                  </label>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="delete-confirm-word"
                      className="font-label text-label-md text-ink"
                    >
                      請輸入 <span className="font-bold text-danger">DELETE</span> 以確認永久刪除
                    </label>
                    <input
                      id="delete-confirm-word"
                      type="text"
                      value={confirmWord}
                      onChange={(e) => setConfirmWord(e.target.value)}
                      placeholder="輸入 DELETE"
                      autoComplete="off"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-surface border border-line text-ink font-body text-body-md focus:outline-none focus:border-danger"
                    />
                  </div>

                  {needsPasswordReauth && isPasswordAccount && (
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="delete-reauth-password"
                        className="font-label text-label-md text-ink"
                      >
                        安全驗證：請再次輸入您的帳號密碼
                      </label>
                      <div className="relative">
                        <input
                          id="delete-reauth-password"
                          type={showReauthPassword ? 'text' : 'password'}
                          value={reauthPassword}
                          onChange={(e) => setReauthPassword(e.target.value)}
                          placeholder="請輸入登入密碼"
                          autoComplete="current-password"
                          className="w-full min-h-[44px] pl-3.5 pr-11 py-2 rounded-xl bg-surface border border-line text-ink font-body text-body-md focus:outline-none focus:border-danger"
                        />
                        <button
                          type="button"
                          onClick={() => setShowReauthPassword((v) => !v)}
                          aria-label={showReauthPassword ? '隱藏密碼' : '顯示密碼'}
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg inline-flex items-center justify-center text-ink-2 hover:text-ink cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            {showReauthPassword ? 'visibility_off' : 'visibility'}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {deleteFeedback && (
                    <div
                      role="alert"
                      className={`rounded-xl px-4 py-3 text-body-sm border ${
                        deleteFeedback.tone === 'success'
                          ? 'bg-[#EAF4EC] border-[#84B993] text-[#1F5433]'
                          : 'bg-[#FBEAE8] border-[#E0A5A1] text-[#8E2622]'
                      }`}
                    >
                      {deleteFeedback.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!canSubmitDelete}
                    className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#A63631] hover:bg-[#8E2925] text-white font-label text-label-lg font-bold disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px]">delete_forever</span>
                    <span>{authBusy ? '正在永久刪除帳號與資料…' : '永久刪除我的帳號與所有資料'}</span>
                  </button>
                </form>
              ) : (
                <div className="rounded-xl bg-surface-2/70 border border-line p-4 flex flex-col gap-3">
                  <p className="font-body text-body-md text-ink-2">
                    您目前尚未登入。若要立即自助刪除帳號，請先返回《{siteName}》登入原帳號，並前往<strong>「設定 → 刪除帳號」</strong>即可直接完成永久清除。
                  </p>
                  <button
                    type="button"
                    onClick={onBackToApp}
                    className="self-start min-h-[44px] px-4 py-2 rounded-xl btn-imperial-gold font-label text-label-md font-bold cursor-pointer"
                  >
                    前往登入《{siteName}》
                  </button>
                </div>
              )}
            </section>

            {/* Method 2: Email Request Deletion (Works without logging in - Google Play Web Requirement) */}
            <section className="imperial-card rounded-2xl p-5 sm:p-7 flex flex-col gap-3.5">
              <h2 className="font-headline text-headline-sm text-ink">
                方式二：透過電子郵件申請刪除（免登入適用）
              </h2>
              <p className="font-body text-body-md text-ink-2 leading-relaxed">
                若您已解除安裝應用程式或無法登入原帳號，請使用您的原註冊電子郵件寄信至開發者信箱{' '}
                <a
                  href={`mailto:${DEVELOPER_CONTACT_EMAIL}`}
                  className="text-primary font-semibold underline underline-offset-2"
                >
                  {DEVELOPER_CONTACT_EMAIL}
                </a>
                ，信件中註明「申請刪除《{siteName}》帳號」與您的註冊信箱，我們將於 <strong>7 個工作日內</strong>完成身分核對並永久刪除您的 Firebase 帳號與所有雲端戰績。
              </p>
              <a
                href={mailtoDeleteHref}
                className="self-start min-h-[44px] px-4 py-2.5 rounded-xl btn-imperial-walnut font-label text-label-md inline-flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">mail</span>
                <span>寄送帳號刪除申請信至 {DEVELOPER_CONTACT_EMAIL}</span>
              </a>
            </section>
          </div>
        )}

        {/* Developer Contact Footer Card */}
        <footer className="rounded-2xl bg-surface/80 border border-line px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-body-sm text-ink-2">
          <span>
            開發者聯絡信箱（隱私與法務窗口）：
            <a
              href={`mailto:${DEVELOPER_CONTACT_EMAIL}`}
              className="ml-1 text-primary font-semibold underline underline-offset-2"
            >
              {DEVELOPER_CONTACT_EMAIL}
            </a>
          </span>
          <span className="text-label-sm text-ink-2/80">© {new Date().getFullYear()} {siteName}</span>
        </footer>
      </main>
    </div>
  );
}
