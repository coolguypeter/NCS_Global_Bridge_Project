import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Users, Globe, ChevronRight, User, Loader2, Compass, Clock, AlertTriangle } from 'lucide-react';
import type { Club } from '../../types/club';
import { clubService } from '../../services/clubService';
import { supabase } from '../../lib/supabase';
import { normalizeTranslationLanguage, translateTexts } from '../../services/translationService';
import ReportModal from '../common/ReportModal';

interface ClubCardProps {
  club: Club;
  onUpdate?: () => void;
}

const ClubCard: React.FC<ClubCardProps> = ({ club, onUpdate }) => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [translatedClubText, setTranslatedClubText] = useState({
    name: club.name,
    description: club.description,
  });
  const translationRequestId = useRef(0);
  const currentLanguage = normalizeTranslationLanguage(i18n.resolvedLanguage || i18n.language);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setCurrentUserId(data.user?.id || null));
  }, []);

  useEffect(() => {
    const requestId = ++translationRequestId.current;
    const requestedLanguage = currentLanguage;
    const originalText = {
      name: club.name,
      description: club.description,
    };

    setTranslatedClubText(originalText);

    if (requestedLanguage === 'ko') {
      return;
    }

    translateTexts([originalText.name, originalText.description], requestedLanguage).then(
      ([name, description]) => {
        const activeLanguage = normalizeTranslationLanguage(i18n.resolvedLanguage || i18n.language);

        if (translationRequestId.current !== requestId || activeLanguage !== requestedLanguage) {
          return;
        }

        setTranslatedClubText({
          name: name || originalText.name,
          description: description || originalText.description,
        });
      },
    );
  }, [club.id, club.name, club.description, currentLanguage, i18n]);

  const isMember = club.members?.some(m => m.user_id === currentUserId);
  const isOwner = club.owner_id === currentUserId;
  const isPending = club.my_request_status === 'pending';
  const memberCount = club.members?.length || 0;
  const isFull = memberCount >= club.max_members;

  const handleAction = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentUserId) return alert(t('clubs.card.alerts.loginRequired'));
    setLoading(true);
    try {
      if (isMember) {
        if (isOwner) navigate(`/clubs/${club.id}`);
        else if (window.confirm(t('clubs.card.alerts.leaveConfirm'))) await clubService.leaveClub(club.id);
      } else if (isPending) {
        if (window.confirm(t('clubs.card.alerts.cancelRequestConfirm'))) await clubService.cancelJoinRequest(club.id);
      } else {
        if (isFull) throw new Error(t('clubs.card.alerts.full'));
        await clubService.requestJoinClub(club.id);
        alert(t('clubs.card.alerts.requestSent'));
      }
      onUpdate?.();
    } catch (err: any) { alert(err.message); }
    finally { setLoading(false); }
  };

  const status = club.status === 'recruiting' ? { label: t('clubs.card.status.recruiting'), color: 'bg-emerald-50 text-emerald-600' } :
                 club.status === 'active' ? { label: t('clubs.card.status.active'), color: 'bg-blue-50 text-blue-600' } :
                 { label: t('clubs.card.status.closed'), color: 'bg-slate-100 text-slate-500' };

  return (
    <>
      <div onClick={() => navigate(`/clubs/${club.id}`)} className="group bg-white rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-500 overflow-hidden flex flex-col h-full cursor-pointer hover:-translate-y-1 relative">
        <div className="p-8 flex-1">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <span className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${status.color}`}>{status.label}</span>
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-xl">
                <Compass className="w-3.5 h-3.5" /><span className="text-xs font-bold">{club.category}</span>
              </div>
            </div>

            {/* 신고 아이콘 (카드 우측 상단) */}
            {currentUserId !== club.owner_id && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setIsReportModalOpen(true);
                }}
                className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                title={t('clubs.card.reportTitle')}
              >
                <AlertTriangle className="w-4 h-4" />
              </button>
            )}
          </div>

          <h3 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-blue-600 transition-colors line-clamp-1">{translatedClubText.name}</h3>
          <p className="text-sm text-slate-500 line-clamp-2 mb-6 min-h-[2.5rem]">{translatedClubText.description}</p>
          
          <div className="flex flex-wrap gap-4 mb-8">
            <div className="flex items-center gap-2 text-slate-500"><Globe className="w-4 h-4 text-blue-500" /><span className="text-xs font-medium">{club.language}</span></div>
            <div className="flex items-center gap-2 text-slate-500"><Users className="w-4 h-4 text-blue-500" /><span className="text-xs font-bold text-slate-700">{memberCount} / {club.max_members}</span></div>
          </div>

          <div className="flex items-center justify-between pt-6 border-t border-slate-50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 border-2 border-white shadow-sm overflow-hidden flex items-center justify-center">
                {club.owner?.profile_image_url ? <img src={club.owner.profile_image_url} alt="" className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-slate-300" />}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-700">{club.owner?.name || t('clubs.card.fallbackOwner')}</p>
                <p className="text-[10px] text-slate-400 font-medium">{club.owner?.department}</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-300 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
        <button onClick={handleAction} disabled={loading || (!isMember && !isPending && isFull)} className={`w-full py-5 text-sm font-extrabold transition-all flex items-center justify-center gap-2
            ${isMember ? 'bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-600' : isPending ? 'bg-yellow-50 text-yellow-600' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : isMember ? (isOwner ? t('clubs.card.actions.owner') : t('clubs.card.actions.leave')) : isPending ? <><Clock className="w-4 h-4" /> {t('clubs.card.actions.pending')}</> : t('clubs.card.actions.request')}
        </button>
      </div>

      {/* 중앙 팝업 신고 모달 */}
      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        targetName={translatedClubText.name}
        targetType={t('clubs.card.reportTargetType')}
      />
    </>
  );
};

export default ClubCard;
