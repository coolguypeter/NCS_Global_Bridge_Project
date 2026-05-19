import React from 'react';
import { Filter, Calendar, Languages, Target } from 'lucide-react';
import type { MeetupFilters } from '../../types/meetup';
import { useTranslation } from 'react-i18next';

interface MeetupFilterBarProps {
  filters: MeetupFilters;
  onChange: (filters: MeetupFilters) => void;
}

const purposeOptions: { value: MeetupFilters['purpose']; labelKey: string }[] = [
  { value: '전체', labelKey: 'meetups.filter.allPurpose' },
  { value: '밥약', labelKey: 'meetups.filter.purposes.meal' },
  { value: '카페', labelKey: 'meetups.filter.purposes.cafe' },
  { value: '회화 연습', labelKey: 'meetups.filter.purposes.conversation' },
  { value: '산책', labelKey: 'meetups.filter.purposes.walk' },
  { value: '문화 교류', labelKey: 'meetups.filter.purposes.culture' },
  { value: '스터디', labelKey: 'meetups.filter.purposes.study' },
];

const quickTags: { labelKey: string; value: MeetupFilters['purpose'] }[] = [
  { labelKey: 'meetups.filter.purposes.meal', value: '밥약' },
  { labelKey: 'meetups.filter.purposes.conversation', value: '회화 연습' },
  { labelKey: 'meetups.filter.purposes.cafe', value: '카페' },
];

const MeetupFilterBar: React.FC<MeetupFilterBarProps> = ({ filters, onChange }) => {
  const { t } = useTranslation();
  const hasActiveFilters = filters.purpose !== '전체' || filters.language.trim() !== '' || filters.date !== '';

  const updateFilter = <K extends keyof MeetupFilters>(key: K, value: MeetupFilters[K]) => {
    onChange({ ...filters, [key]: value });
  };

  const resetFilters = () => {
    onChange({ purpose: '전체', language: '', date: '' });
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 mb-8">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-2.5 text-slate-400 font-bold text-xs uppercase tracking-widest">
          <Filter className="w-4 h-4" />
          {t('meetups.filter.label')}
        </div>

        <label className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 text-blue-600 rounded-2xl font-bold text-xs hover:bg-blue-100 transition-colors">
          <Target className="w-4 h-4" />
          <select
            aria-label={t('meetups.filter.purpose')}
            value={filters.purpose}
            onChange={(event) => updateFilter('purpose', event.target.value as MeetupFilters['purpose'])}
            className="bg-transparent outline-none cursor-pointer font-bold"
          >
            {purposeOptions.map((purpose) => (
              <option key={purpose.value} value={purpose.value}>
                {t(purpose.labelKey)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 text-slate-600 rounded-2xl font-bold text-xs hover:bg-slate-100 transition-colors">
          <Languages className="w-4 h-4 text-blue-400" />
          <input
            aria-label={t('meetups.filter.language')}
            value={filters.language}
            onChange={(event) => updateFilter('language', event.target.value)}
            placeholder={t('meetups.filter.language')}
            className="w-24 bg-transparent outline-none placeholder:text-slate-500"
          />
        </label>

        <label className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 text-slate-600 rounded-2xl font-bold text-xs hover:bg-slate-100 transition-colors">
          <Calendar className="w-4 h-4 text-blue-400" />
          <input
            aria-label={t('meetups.filter.date')}
            type="date"
            value={filters.date}
            onChange={(event) => updateFilter('date', event.target.value)}
            className="bg-transparent outline-none text-xs font-bold"
          />
        </label>

        <div className="h-6 w-px bg-slate-100 mx-1 hidden sm:block"></div>

        <div className="flex items-center gap-2">
           <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mr-1">{t('meetups.filter.popular')}:</span>
           {quickTags.map((tag) => (
             <button
              key={tag.value}
              type="button"
              onClick={() => updateFilter('purpose', tag.value)}
              className="text-xs text-slate-500 hover:text-blue-600 transition-colors font-medium"
             >
               #{t(tag.labelKey)}
             </button>
           ))}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto px-4 py-2.5 bg-slate-900 text-white rounded-2xl font-bold text-xs hover:bg-slate-700 transition-colors"
          >
            {t('meetups.filter.reset')}
          </button>
        )}
      </div>
    </div>
  );
};

export default MeetupFilterBar;
