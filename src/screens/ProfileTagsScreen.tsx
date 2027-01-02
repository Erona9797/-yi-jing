import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getLocalizedProfileTagLabel,
  getLocalizedTagCategoryLabel,
  MAX_PROFILE_TAGS,
  PROFILE_TAG_CATEGORIES,
  PROFILE_TAGS,
  type ProfileTagCategoryId,
} from '../data/profileTags';

interface ProfileTagsHeaderProps {
  selectedCount: number;
  saving?: boolean;
  onBack: () => void;
  onSave: () => void;
}

export function ProfileTagsHeader({
  selectedCount,
  saving = false,
  onBack,
  onSave,
}: ProfileTagsHeaderProps) {
  const { t } = useTranslation();
  return (
    <header className="sticky top-0 z-30 imperial-topbar backdrop-blur-md px-page-margin sm:px-5 md:px-6 py-2.5 flex items-center justify-between gap-3">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-4 h-[1px] bg-gradient-to-r from-transparent via-[#D7A74E]/80 to-transparent"
      />
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label={t('common.back')}
          className="inline-flex items-center justify-center w-10 h-10 rounded-full imperial-topbar-btn cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </button>
        <div className="flex flex-col min-w-0">
          <h1 className="font-serif text-[19px] sm:text-[21px] font-bold tracking-[0.08em] text-[#231507] leading-tight truncate">
            {t('profileTags.pageTitle', { defaultValue: '選擇個人標籤' })}
          </h1>
          <span className="font-label text-[11.5px] text-ink-2 tabular-nums">
            {t('profileTags.selectedCount', {
              count: selectedCount,
              max: MAX_PROFILE_TAGS,
              defaultValue: `已選 ${selectedCount} / ${MAX_PROFILE_TAGS} 個標籤`,
            })}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onSave}
        disabled={saving}
        className="min-h-[40px] px-4 py-1.5 rounded-xl btn-imperial-gold font-label text-label-md font-bold cursor-pointer disabled:opacity-60 shrink-0 whitespace-nowrap"
      >
        {saving
          ? t('common.processing')
          : t('profileTags.saveButton', { defaultValue: '完成儲存' })}
      </button>
    </header>
  );
}

interface ProfileTagsScreenProps {
  selectedTags: string[];
  onChangeTags: (nextTags: string[]) => void;
  onSave: () => void;
  onBack: () => void;
  saving?: boolean;
}

export function ProfileTagsScreen({
  selectedTags,
  onChangeTags,
  onSave,
  onBack,
  saving = false,
}: ProfileTagsScreenProps) {
  const { t, i18n } = useTranslation();
  const [activeCategory, setActiveCategory] = useState<'all' | ProfileTagCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [limitToast, setLimitToast] = useState(false);

  const selectedSet = useMemo(() => new Set(selectedTags), [selectedTags]);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTags = useMemo(() => {
    return PROFILE_TAGS.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (!normalizedQuery) return true;
      return (
        item.label.toLowerCase().includes(normalizedQuery) ||
        item.labelEn.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [activeCategory, normalizedQuery]);

  const groupedByCategory = useMemo(() => {
    if (activeCategory !== 'all') {
      const cat = PROFILE_TAG_CATEGORIES.find((c) => c.id === activeCategory);
      return cat ? [{ category: cat, items: filteredTags }] : [];
    }
    return PROFILE_TAG_CATEGORIES.map((cat) => ({
      category: cat,
      items: filteredTags.filter((item) => item.category === cat.id),
    })).filter((g) => g.items.length > 0);
  }, [activeCategory, filteredTags]);

  const toggleTag = (tagId: string) => {
    if (selectedSet.has(tagId)) {
      setLimitToast(false);
      onChangeTags(selectedTags.filter((id) => id !== tagId));
      return;
    }
    if (selectedTags.length >= MAX_PROFILE_TAGS) {
      setLimitToast(true);
      return;
    }
    setLimitToast(false);
    onChangeTags([...selectedTags, tagId]);
  };

  const clearAll = () => {
    setLimitToast(false);
    onChangeTags([]);
  };

  return (
    <div className="flex flex-col gap-5 pb-6">
      {/* Selected Tags Preview Card */}
      <section className="imperial-obsidian rounded-2xl p-4 sm:p-5 text-[#FFF6DE] flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="material-symbols-outlined text-[#E9C479] text-[19px]" aria-hidden="true">
              sell
            </span>
            <h2 className="font-headline text-title-md text-[#FFF9E8] truncate">
              {t('profileTags.myTagsTitle', { defaultValue: '目前展示的個人標籤' })}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-label text-[12px] text-[#E8C97E] tabular-nums">
              {selectedTags.length} / {MAX_PROFILE_TAGS}
            </span>
            {selectedTags.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-[#E9C479]/25 font-label text-[11.5px] text-[#EED5A4] cursor-pointer transition-colors"
              >
                {t('profileTags.clearAll', { defaultValue: '全部清除' })}
              </button>
            )}
          </div>
        </div>

        {selectedTags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {selectedTags.map((tagId) => (
              <button
                key={tagId}
                type="button"
                onClick={() => toggleTag(tagId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#D7A74E]/28 to-[#B7812D]/20 border border-[#E9C479]/55 text-[#FFF5DA] font-label text-[12.5px] hover:bg-[#D7A74E]/35 transition-colors cursor-pointer"
              >
                <span># {getLocalizedProfileTagLabel(tagId, i18n.language)}</span>
                <span className="material-symbols-outlined text-[15px] text-[#F3D180]">close</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="font-body text-[13px] text-[#CDB792]">
            {t('profileTags.emptySelectedHint', {
              defaultValue: '點選下方任意標籤，讓其他棋友一眼認識你的棋風與個性（最多可選 6 個）',
            })}
          </p>
        )}

        {limitToast && (
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-300/35 text-[#FCE2A6] font-label text-[12px]">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              info
            </span>
            <span>
              {t('profileTags.maxReachedHint', {
                max: MAX_PROFILE_TAGS,
                defaultValue: `最多可選擇 ${MAX_PROFILE_TAGS} 個標籤，請先移除一個再加入新標籤`,
              })}
            </span>
          </div>
        )}
      </section>

      {/* Search + Category Filter */}
      <section className="flex flex-col gap-3">
        <div className="relative">
          <span
            className="material-symbols-outlined text-ink-2 text-[20px] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('profileTags.searchPlaceholder', {
              defaultValue: '搜尋標籤（如：快攻、夜貓、三國、品茗、圍棋…）',
            })}
            className="w-full min-h-[46px] pl-11 pr-10 py-2.5 rounded-xl imperial-card text-body-md text-ink placeholder:text-ink-2/70 focus:border-primary focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t('common.close')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-surface-2 inline-flex items-center justify-center text-ink-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl font-label text-label-md transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
              activeCategory === 'all'
                ? 'btn-imperial-walnut border-transparent shadow-xs'
                : 'imperial-card text-ink-2 hover:text-ink'
            }`}
          >
            {t('profileTags.categoryAll', { defaultValue: '全部標籤' })} ({PROFILE_TAGS.length})
          </button>
          {PROFILE_TAG_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            const catCount = PROFILE_TAGS.filter((item) => item.category === cat.id).length;
            const chosenInCat = selectedTags.filter((id) =>
              PROFILE_TAGS.some((item) => item.id === id && item.category === cat.id)
            ).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl font-label text-label-md transition-all cursor-pointer whitespace-nowrap shrink-0 border inline-flex items-center gap-1.5 ${
                  active
                    ? 'btn-imperial-walnut border-transparent shadow-xs'
                    : 'imperial-card text-ink-2 hover:text-ink'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {cat.icon}
                </span>
                <span>{getLocalizedTagCategoryLabel(cat, i18n.language)}</span>
                <span className="text-[11px] opacity-75 tabular-nums">
                  {chosenInCat > 0 ? `${chosenInCat}/${catCount}` : catCount}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Categorized Tag Grid */}
      {groupedByCategory.length === 0 ? (
        <div className="imperial-card rounded-2xl p-8 text-center flex flex-col items-center gap-2">
          <span className="material-symbols-outlined text-ink-2 text-[32px]" aria-hidden="true">
            search_off
          </span>
          <p className="font-body text-body-md text-ink-2">
            {t('profileTags.noMatches', { defaultValue: '找不到符合條件的標籤，試試其他關鍵字吧' })}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {groupedByCategory.map(({ category, items }) => (
            <section key={category.id} className="imperial-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-primary-soft text-primary inline-flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {category.icon}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-headline text-title-md text-ink leading-tight truncate">
                      {getLocalizedTagCategoryLabel(category, i18n.language)}
                    </h3>
                    {i18n.language.startsWith('zh') && (
                      <p className="font-body text-[12px] text-ink-2 truncate">
                        {category.description}
                      </p>
                    )}
                  </div>
                </div>
                <span className="font-label text-[11.5px] text-ink-2 tabular-nums shrink-0">
                  {items.length}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {items.map((tag) => {
                  const isSelected = selectedSet.has(tag.id);
                  const isDisabled = !isSelected && selectedTags.length >= MAX_PROFILE_TAGS;
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`min-h-[42px] px-3 py-2 rounded-xl border text-left font-label text-[13px] transition-all flex items-center justify-between gap-1.5 cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#2D1F11] to-[#1D130A] border-[#D7A74E] text-[#FCE4A6] shadow-xs'
                          : isDisabled
                          ? 'bg-surface-2/40 border-line/60 text-ink-2/60 hover:border-line'
                          : 'bg-background border-line text-ink hover:border-[#B98635] hover:bg-primary-soft/45'
                      }`}
                    >
                      <span className="truncate">
                        {getLocalizedProfileTagLabel(tag.id, i18n.language)}
                      </span>
                      {isSelected ? (
                        <span className="material-symbols-outlined material-symbols-filled text-[16px] text-[#E9C479] shrink-0">
                          check_circle
                        </span>
                      ) : (
                        <span className="material-symbols-outlined text-[15px] text-ink-2/50 shrink-0">
                          add
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[46px] px-4 py-2.5 rounded-xl bg-surface-2 border border-line text-ink font-label text-label-md font-semibold cursor-pointer"
        >
          {t('common.back')}
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="min-h-[46px] px-4 py-2.5 rounded-xl btn-imperial-gold font-label text-label-md font-bold cursor-pointer disabled:opacity-60"
        >
          {saving
            ? t('common.processing')
            : t('profileTags.saveButton', { defaultValue: '完成儲存' })}
        </button>
      </div>
    </div>
  );
}
