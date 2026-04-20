import React, { useState, useEffect } from 'react';
import { Calendar, Clock, MapPin, Users, Globe, Zap, Loader2, MessageSquare, User, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Meetup } from '../../types/meetup';
import { meetupService } from '../../services/meetupService';
import { supabase } from '../../lib/supabase';
import ReportModal from '../common/ReportModal';

interface MeetupCardProps {
  meetup: Meetup;
  onUpdate?: () => void;
}

const MeetupCard: React.FC<MeetupCardProps> = ({ meetup, onUpdate }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  
  const meetingDate = new Date(meetup.meeting_at);
  const isExpired = meetingDate < new Date();
  const participantCount = meetup.participants?.length || 0;
  const isFull = participantCount >= meetup.max_members;

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id || null);
    });
  }, []);

  const isJoined = meetup.participants?.some(p => p.user_id === currentUserId);
  const isHost = meetup.host_id === currentUserId;

  const handleAction = async () => {
    if (!currentUserId) {
      alert('로그인이 필요합니다.');
      return;
    }
    
    setLoading(true);
    try {
      if (isJoined) {
        if (isExpired) throw new Error('이미 시작된 모임은 취소할 수 없습니다.');
        if (isHost) throw new Error('호스트는 참여를 취소할 수 없습니다.');
        await meetupService.leaveMeetup(meetup.id);
      } else {
        if (isExpired) throw new Error('종료된 모임입니다.');
        if (isFull) throw new Error('정원이 찼습니다.');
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
      alert('이 모임은 채팅방 기능 도입 전에 생성되어 채팅방이 존재하지 않습니다.\n새로운 모임부터 채팅방이 자동으로 생성됩니다.');
    }
  };

  const getStatus = () => {
    if (isExpired) return { label: '종료', color: 'bg-slate-100 text-slate-500' };
    if (isFull) return { label: '모집완료', color: 'bg-red-50 text-red-600' };
    return { label: '모집중', color: 'bg-emerald-50 text-emerald-600' };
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
                title="신고하기"
              >
                <AlertTriangle className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <h3 className="text-xl font-bold text-slate-900 mb-4 group-hover:text-blue-600 transition-colors line-clamp-2 min-h-[3.5rem]">
          {meetup.title}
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
                {meetup.host?.nickname || '익명 사용자'}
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
            {meetup.chat_room_id ? '채팅방 입장하기' : '채팅 미지원 모임'}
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
          {isJoined ? (isExpired ? '참여 완료' : '참여 취소하기') : (isExpired ? '종료된 모임' : (isFull ? '모집 완료' : '참여 신청하기'))}
        </button>
      </div>

      <ReportModal 
        isOpen={isReportModalOpen} 
        onClose={() => setIsReportModalOpen(false)} 
        targetName={meetup.title} 
        targetType="모임"
      />
    </div>
  );
};

export default MeetupCard;
