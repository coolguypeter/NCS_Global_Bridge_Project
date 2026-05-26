import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Clock, MapPin, Users, Globe, Zap, Loader2, MessageSquare, User, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Meetup } from '../../types/meetup';
import { meetupService } from '../../services/meetupService';
import { normalizeTranslationLanguage, translateTexts } from '../../services/translationService';
import { useAuth } from '../../contexts/AuthContext';
import ReportModal from '../common/ReportModal';

interface MeetupCardProps {
  meetup: Meetup;
  onUpdate?: () => void;
}

const MeetupCard: React.FC<MeetupCardProps> = ({ meetup, onUpdate }) => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [translatedMeetupText, setTranslatedMeetupText] = useState({
    title: meetup.title,
    description: meetup.description,
  });
  
  const meetingDate = new Date(meetup.meeting_at);
  const currentUserId = user?.id ?? null;
  const currentLanguage = normalizeTranslationLanguage(i18n.resolvedLanguage || i18n.language);
  const isExpired = meetingDate < new Date();
  const participantCount = meetup.participants?.length || 0;
  const isFull = participantCount >= meetup.max_members;

  useEffect(() => {
    let isActive = true;
    const originalText = {
      title: meetup.title,
      description: meetup.description,
    };

    setTranslatedMeetupText(originalText);

    if (currentLanguage === 'ko') {
      return;
    }

    translateTexts([originalText.title, originalText.description], currentLanguage).then(
      ([title, description]) => {
        if (!isActive) return;

        setTranslatedMeetupText({
          title: title || originalText.title,
          description: description || originalText.description,
        });
      },
    );

    return () => {
      isActive = false;
    };
  }, [meetup.title, meetup.description, currentLanguage]);

  const isJoined = meetup.participants?.some(p => p.user_id === currentUserId);
  const isHost = meetup.host_id === currentUserId;

  const handleAction = async () => {
    if (!currentUserId) {
      alert(t('meetups.card.alerts.loginRequired'));
      return;
    }
    
    setLoading(true);
    try {
      if (isJoined) {
        if (isExpired) throw new Error(t('meetups.card.alerts.alreadyStarted'));
        if (isHost) throw new Error(t('meetups.card.alerts.hostCannotCancel'));
        await meetupService.leaveMeetup(meetup.id);
      } else {
        if (isExpired) throw new Error(t('meetups.card.alerts.ended'));
        if (isFull) throw new Error(t('meetups.card.alerts.full'));
        await meetupService.joinMeetup(meetup.id);
      }
      onUpdate?.();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEnterChat = () => {
    if (meetup.chat_room_id) {
      navigate(`/chat?roomId=${meetup.chat_room_id}`);
    } else {
      alert(t('meetups.card.alerts.noChatRoom'));
    }
  };

  const getStatus = () => {
    if (isExpired) return { label: t('meetups.card.status.ended'), color: 'bg-slate-100 text-slate-500' };
    if (isFull) return { label: t('meetups.card.status.full'), color: 'bg-red-50 text-red-600' };
    return { label: t('meetups.card.status.recruiting'), color: 'bg-emerald-50 text-emerald-600' };
  };

  const status = getStatus();

  return (
    <div className="group bg-white rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl hover:shadow-blue-900/5 transition-all duration-500 overflow-hidden flex flex-col h-full border-b-4 border-b-transparent hover:border-b-blue-500">
      <div className="p-6 sm:p-8 flex-1">
        <div className="flex items-center justify-between mb-6">
          <span className={`px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${status.color}`}>
            {status.label}
          </span>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-yellow-50 text-yellow-700 rounded-xl">
              <Zap className="w-3.5 h-3.5 fill-yellow-500" />
              <span className="text-xs font-bold">{meetup.purpose}</span>
            </div>
            {currentUserId !== meetup.host_id && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setIsReportModalOpen(true);
                }}
                className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                title={t('meetups.card.reportTitle')}
              >
                <AlertTriangle className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <h3 className="text-xl font-bold text-slate-900 mb-4 group-hover:text-blue-600 transition-colors line-clamp-2 min-h-[3.5rem]">
          {translatedMeetupText.title}
        </h3>

        <div className="space-y-3 mb-8 text-slate-500">
          <div className="flex items-center gap-3">
            <Calendar className="w-4.5 h-4.5 text-blue-500" />
            <span className="text-sm font-medium">{meetingDate.toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-3">
            <Clock className="w-4.5 h-4.5 text-blue-500" />
            <span className="text-sm font-medium">{meetingDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          <div className="flex items-center gap-3">
            <MapPin className="w-4.5 h-4.5 text-blue-500" />
            <span className="text-sm font-medium line-clamp-1">{meetup.location}</span>
          </div>
          <div className="flex items-center gap-3">
            <Globe className="w-4.5 h-4.5 text-blue-500" />
            <span className="text-sm font-medium">{meetup.language}</span>
          </div>
        </div>

        {/* Host Info: 실명제 적용 */}
        <div className="flex items-center justify-between pt-6 border-t border-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-100 border-2 border-white shadow-sm overflow-hidden flex items-center justify-center">
              {meetup.host?.profile_image_url ? (
                <img src={meetup.host.profile_image_url} alt={meetup.host.nickname} className="w-full h-full object-cover" />
              ) : (
                <User className="w-5 h-5 text-slate-300" />
              )}
            </div>
            <div className="flex flex-col">
              <p className="text-sm font-bold text-slate-700">
                {meetup.host?.nickname || t('meetups.card.fallbackHost')}
              </p>
              {meetup.host?.department && (
                <p className="text-[10px] text-slate-400 font-bold tracking-tight uppercase">
                  {meetup.host?.department}
                </p>
              )}
            </div>
          </div>
          <div className="bg-slate-50 px-4 py-2 rounded-2xl flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-400" />
            <span className="text-sm font-bold text-slate-700">
              <span className="text-blue-600">{participantCount}</span>
              <span className="text-slate-300 mx-1">/</span>
              <span>{meetup.max_members}</span>
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col w-full">
        {isJoined && !isExpired && (
          <button 
            onClick={handleEnterChat}
            className={`w-full py-4 text-white text-sm font-extrabold transition-all flex items-center justify-center gap-2 border-b 
              ${meetup.chat_room_id ? 'bg-emerald-500 hover:bg-emerald-600 border-emerald-600/10' : 'bg-slate-400 hover:bg-slate-500 border-slate-500/10'}`}
          >
            <MessageSquare className="w-4 h-4" />
            {meetup.chat_room_id ? t('meetups.card.chat.enter') : t('meetups.card.chat.unsupported')}
          </button>
        )}
        <button 
          onClick={handleAction}
          disabled={loading || (isExpired && !isJoined) || (isFull && !isJoined)}
          className={`w-full py-5 text-sm font-extrabold transition-all flex items-center justify-center gap-2
            ${isJoined 
              ? 'bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-600' 
              : 'bg-blue-600 text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400'
            }`}
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {isJoined
            ? (isExpired ? t('meetups.card.actions.completed') : t('meetups.card.actions.cancel'))
            : (isExpired
              ? t('meetups.card.actions.ended')
              : (isFull ? t('meetups.card.actions.full') : t('meetups.card.actions.join')))}
        </button>
      </div>

      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        targetName={translatedMeetupText.title}
        targetType={t('meetups.card.reportTargetType')}
      />
    </div>
  );
};

export default MeetupCard;
