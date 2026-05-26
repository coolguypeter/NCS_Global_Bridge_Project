import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Zap, MessageSquare, Loader2 } from 'lucide-react';
import MeetupFilterBar from '../components/meetups/MeetupFilterBar';
import MeetupCard from '../components/meetups/MeetupCard';
import MeetupCreateModal from '../components/meetups/MeetupCreateModal';
import type { Meetup, MeetupStatusTab } from '../types/meetup';
import { useRequireAuth } from '../hooks/useRequireAuth';
import { meetupService } from '../services/meetupService';

const MeetupsPage: React.FC = () => {
  const { t } = useTranslation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [meetups, setMeetups] = useState<Meetup[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState<MeetupStatusTab>('ongoing');
  // 필터 상태 (추후 MeetupFilterBar와 연동)
  const [filters] = useState({ purpose: '전체', language: '' });
  const { withAuth } = useRequireAuth();

  const fetchMeetups = async () => {
    setLoading(true);
    try {
      const data = await meetupService.getMeetups(filters);
      setMeetups(data);
    } catch (err) {
      console.error('Failed to fetch meetups:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeetups();
  }, [filters.purpose, filters.language]);

  const handleCreateMeetup = withAuth(() => {
    setIsModalOpen(true);
  });

  const visibleMeetups = useMemo(() => {
    const now = new Date().getTime();

    return meetups
      .filter((meetup) => {
        const meetingTime = new Date(meetup.meeting_at).getTime();
        const isCompleted = meetingTime < now;

        return activeStatus === 'completed' ? isCompleted : !isCompleted;
      })
      .sort((a, b) => {
        const timeA = new Date(a.meeting_at).getTime();
        const timeB = new Date(b.meeting_at).getTime();

        return activeStatus === 'completed' ? timeB - timeA : timeA - timeB;
      });
  }, [activeStatus, meetups]);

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
            {t('meetups.page.subtitleLine1')} <br className="hidden sm:block" />
            {t('meetups.page.subtitleLine2')}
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
      <MeetupFilterBar activeStatus={activeStatus} onStatusChange={setActiveStatus} />

      {/* Meetup Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
          <p className="text-slate-500 font-medium">{t('meetups.page.loading')}</p>
        </div>
      ) : visibleMeetups.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {visibleMeetups.map((meetup) => (
            <MeetupCard key={meetup.id} meetup={meetup} onUpdate={fetchMeetups} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-20 text-center">
          <div className="w-20 h-20 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-6">
            <MessageSquare className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">{t('meetups.page.emptyTitle')}</h3>
          <p className="text-gray-500 mb-8">{t('meetups.page.emptyDescription')}</p>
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
      {!loading && meetups.length > 0 && (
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
