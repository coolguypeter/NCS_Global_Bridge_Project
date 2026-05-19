import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarCheck2, History, Loader2, MessageSquare, Plus, Zap } from 'lucide-react';
import MeetupFilterBar from '../components/meetups/MeetupFilterBar';
import MeetupCard from '../components/meetups/MeetupCard';
import MeetupCreateModal from '../components/meetups/MeetupCreateModal';
import type { Meetup, MeetupFilters } from '../types/meetup';
import { useRequireAuth } from '../hooks/useRequireAuth';
import { meetupService } from '../services/meetupService';
import { useTranslation } from 'react-i18next';

const COMPLETED_STATUSES = new Set(['completed', 'complete', 'ended', 'closed', 'cancelled', 'canceled', 'done', 'expired']);
type MeetupTab = 'ongoing' | 'completed';

const getDateTime = (dateString: string, fallback: number) => {
  const time = new Date(dateString).getTime();
  return Number.isNaN(time) ? fallback : time;
};

const getLocalDateValue = (dateString: string) => {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const isCompletedMeetup = (meetup: Meetup, now: number) => {
  const normalizedStatus = meetup.status?.toLowerCase();
  if (normalizedStatus && COMPLETED_STATUSES.has(normalizedStatus)) return true;

  return getDateTime(meetup.meeting_at, Number.MAX_SAFE_INTEGER) < now;
};

const sortOngoingMeetups = (a: Meetup, b: Meetup) => {
  const meetingDiff = getDateTime(a.meeting_at, Number.MAX_SAFE_INTEGER) - getDateTime(b.meeting_at, Number.MAX_SAFE_INTEGER);
  if (meetingDiff !== 0) return meetingDiff;

  return getDateTime(b.created_at, 0) - getDateTime(a.created_at, 0);
};

const sortCompletedMeetups = (a: Meetup, b: Meetup) => {
  const meetingDiff = getDateTime(b.meeting_at, 0) - getDateTime(a.meeting_at, 0);
  if (meetingDiff !== 0) return meetingDiff;

  return getDateTime(b.created_at, 0) - getDateTime(a.created_at, 0);
};

interface MeetupSectionProps {
  title: string;
  sortLabel: string;
  count: number;
  tone: 'ongoing' | 'completed';
  countSuffix: string;
  children: React.ReactNode;
}

const MeetupSection: React.FC<MeetupSectionProps> = ({ title, sortLabel, count, tone, countSuffix, children }) => {
  const Icon = tone === 'ongoing' ? CalendarCheck2 : History;
  const toneClasses = tone === 'ongoing'
    ? 'bg-blue-50 text-blue-600 border-blue-100'
    : 'bg-slate-100 text-slate-500 border-slate-200';

  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl border text-xs font-bold mb-3 ${toneClasses}`}>
            <Icon className="w-4 h-4" />
            {sortLabel}
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">{title}</h2>
          <p className="text-sm text-slate-500 font-medium mt-1">
            {count}{countSuffix}
          </p>
        </div>
      </div>
      {children}
    </section>
  );
};

const EmptySection: React.FC<{ message: string }> = ({ message }) => (
  <div className="rounded-3xl border border-dashed border-slate-200 bg-white/70 px-6 py-10 text-center">
    <p className="text-sm font-bold text-slate-400">{message}</p>
  </div>
);

const MeetupsPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<MeetupTab>('ongoing');
  const [meetups, setMeetups] = useState<Meetup[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MeetupFilters>({ purpose: '전체', language: '', date: '' });
  const { withAuth } = useRequireAuth();
  const { t } = useTranslation();

  const fetchMeetups = useCallback(async () => {
    setLoading(true);
    try {
      const data = await meetupService.getMeetups({
        purpose: filters.purpose,
        language: filters.language,
      });
      setMeetups(data);
    } catch (err) {
      console.error('Failed to fetch meetups:', err);
    } finally {
      setLoading(false);
    }
  }, [filters.language, filters.purpose]);

  useEffect(() => {
    fetchMeetups();
  }, [fetchMeetups]);

  const handleCreateMeetup = withAuth(() => {
    setIsModalOpen(true);
  });

  const dateFilteredMeetups = useMemo(() => {
    if (!filters.date) return meetups;
    return meetups.filter((meetup) => getLocalDateValue(meetup.meeting_at) === filters.date);
  }, [filters.date, meetups]);

  const { ongoingMeetups, completedMeetups } = useMemo(() => {
    const now = Date.now();
    const ongoing: Meetup[] = [];
    const completed: Meetup[] = [];

    dateFilteredMeetups.forEach((meetup) => {
      if (isCompletedMeetup(meetup, now)) {
        completed.push(meetup);
      } else {
        ongoing.push(meetup);
      }
    });

    return {
      ongoingMeetups: ongoing.sort(sortOngoingMeetups),
      completedMeetups: completed.sort(sortCompletedMeetups),
    };
  }, [dateFilteredMeetups]);

  const hasMeetups = ongoingMeetups.length > 0 || completedMeetups.length > 0;
  const hasActiveFilters = filters.purpose !== '전체' || filters.language.trim() !== '' || filters.date !== '';
  const activeMeetups = activeTab === 'ongoing' ? ongoingMeetups : completedMeetups;
  const activeSectionTone = activeTab === 'ongoing' ? 'ongoing' : 'completed';
  const activeSectionTitle = activeTab === 'ongoing' ? t('meetups.tabs.ongoingTitle') : t('meetups.tabs.completedTitle');
  const activeSortLabel = activeTab === 'ongoing' ? t('meetups.tabs.soonestFirst') : t('meetups.tabs.recentlyEndedFirst');
  const activeEmptyMessage = activeTab === 'ongoing' ? t('meetups.tabs.emptyOngoing') : t('meetups.tabs.emptyCompleted');

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12 page-fade-in">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
        <div className="text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-yellow-50 text-yellow-600 text-[10px] font-bold uppercase tracking-widest mb-4 shadow-sm border border-yellow-100/50">
             <Zap className="w-3.5 h-3.5" />
             {t('meetups.page.badge')}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-4 tracking-tight">{t('meetups.page.title')}</h1>
          <p className="text-slate-500 max-w-2xl leading-relaxed font-medium">
            {t('meetups.page.subtitle')}
          </p>
        </div>
        <button 
          onClick={handleCreateMeetup}
          className="bg-blue-600 text-white px-10 py-4 rounded-2xl font-bold shadow-xl shadow-blue-100 hover:bg-blue-700 hover:-translate-y-1 transition-all flex items-center justify-center gap-3 active:scale-95 group"
        >
          <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
          {t('meetups.page.createButton')}
        </button>
      </div>

      {/* Filter Bar */}
      <MeetupFilterBar filters={filters} onChange={setFilters} />

      {/* Meetup Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
          <p className="text-slate-500 font-medium">{t('common.loading')}</p>
        </div>
      ) : hasMeetups ? (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200">
            {([
              { key: 'ongoing' as const, label: t('meetups.tabs.ongoing'), count: ongoingMeetups.length, icon: CalendarCheck2 },
              { key: 'completed' as const, label: t('meetups.tabs.completed'), count: completedMeetups.length, icon: History },
            ]).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;

              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`-mb-px flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-colors ${
                    isActive
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${
                    isActive ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {tab.count}{t('meetups.tabs.countSuffix')}
                  </span>
                </button>
              );
            })}
          </div>

          <MeetupSection
            title={activeSectionTitle}
            sortLabel={activeSortLabel}
            count={activeMeetups.length}
            countSuffix={t('meetups.tabs.countSuffix')}
            tone={activeSectionTone}
          >
            {activeMeetups.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {activeMeetups.map((meetup) => (
                  <MeetupCard key={meetup.id} meetup={meetup} onUpdate={fetchMeetups} />
                ))}
              </div>
            ) : (
              <EmptySection message={activeEmptyMessage} />
            )}
          </MeetupSection>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-20 text-center">
          <div className="w-20 h-20 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-6">
            <MessageSquare className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">
            {hasActiveFilters ? t('meetups.page.emptyFilteredTitle') : t('meetups.page.emptyTitle')}
          </h3>
          <p className="text-gray-500 mb-8">
            {hasActiveFilters ? t('meetups.page.emptyFilteredDescription') : t('meetups.page.emptyDescription')}
          </p>
          <button 
            onClick={handleCreateMeetup}
            className="btn-primary"
          >
            {t('meetups.page.emptyCreateButton')}
          </button>
        </div>
      )}

      {/* Create Modal */}
      <MeetupCreateModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={fetchMeetups}
      />

      {/* Pagination / Load More */}
      {!loading && hasMeetups && (
        <div className="mt-16 flex justify-center">
          <button 
            onClick={fetchMeetups}
            className="px-10 py-4 bg-white border border-slate-200 text-slate-600 rounded-2xl font-bold text-sm hover:bg-slate-50 transition-colors"
          >
            {t('meetups.page.refreshButton')}
          </button>
        </div>
      )}
    </div>
  );
};

export default MeetupsPage;
