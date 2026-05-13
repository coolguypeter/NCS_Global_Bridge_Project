import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useNavigate } from 'react-router-dom';
import { Users, Globe, MessageSquare, ChevronLeft, User, Loader2, Compass, ShieldAlert, Check, X, Clock } from 'lucide-react';
import { clubService } from '../services/clubService';
import type { Club } from '../types/club';
import { useAuth } from '../contexts/AuthContext';

const ClubDetailPage: React.FC = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [club, setClub] = useState<Club | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (id) fetchClub();
  }, [id, user?.id]);

  const fetchClub = async () => {
    try {
      const data = await clubService.getClubById(id!);
      setClub(data);
    } catch (err) {
      console.error(err);
      navigate('/clubs');
    } finally {
      setLoading(false);
    }
  };

  const isMember = club?.members?.some(m => m.user_id === user?.id);
  const isOwner = club?.owner_id === user?.id;
  const isPending = club?.my_request_status === 'pending';

  const handleJoinRequest = async () => {
    if (!user) return alert(t('clubDetail.alerts.loginRequired'));
    setActionLoading(true);
    try {
      if (isMember) {
        if (isOwner) return;
        if (window.confirm(t('clubDetail.confirms.leave'))) await clubService.leaveClub(club!.id);
      } else if (isPending) {
        if (window.confirm(t('clubDetail.confirms.cancelRequest'))) {
          await clubService.cancelJoinRequest(club!.id);
        }
      } else {
        await clubService.requestJoinClub(club!.id);
        alert(t('clubDetail.alerts.requestSent'));
      }
      fetchClub();
    } catch (err: any) { alert(err.message); }
    finally { setActionLoading(false); }
  };

  const handleApprove = async (requestId: string, name: string) => {
    if (!window.confirm(t('clubDetail.confirms.approve', { name }))) return;
    setActionLoading(true);
    try {
      await clubService.approveJoinRequest(requestId);
      fetchClub();
    } catch (err: any) { alert(err.message); }
    finally { setActionLoading(false); }
  };

  const handleReject = async (requestId: string, name: string) => {
    if (!window.confirm(t('clubDetail.confirms.reject', { name }))) return;
    setActionLoading(true);
    try {
      await clubService.rejectJoinRequest(requestId);
      fetchClub();
    } catch (err: any) { alert(err.message); }
    finally { setActionLoading(false); }
  };

  const handleKickMember = async (targetUserId: string, targetName: string) => {
    if (!window.confirm(t('clubDetail.confirms.kick', { name: targetName }))) return;
    setActionLoading(true);
    try {
      await clubService.kickMember(club!.id, targetUserId);
      fetchClub();
    } catch (err: any) { alert(err.message); }
    finally { setActionLoading(false); }
  };

  if (loading) return <div className="flex justify-center py-40"><Loader2 className="w-12 h-12 animate-spin text-blue-600" /></div>;
  if (!club) return null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 page-fade-in space-y-10">
      <button onClick={() => navigate('/clubs')} className="flex items-center gap-2 text-slate-500 font-bold hover:text-blue-600 transition-colors">
        <ChevronLeft className="w-5 h-5" /> {t('clubDetail.backToList')}
      </button>
      
      <div className="bg-white rounded-[3rem] shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden mb-10">
        <div className="p-8 sm:p-12">
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <span className="px-4 py-1.5 rounded-full bg-blue-50 text-blue-600 text-xs font-bold uppercase tracking-wider">{club.category}</span>
            <span className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${club.status === 'recruiting' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>{club.status === 'recruiting' ? t('clubDetail.status.recruiting') : t('clubDetail.status.active')}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 mb-6">{club.name}</h1>
          <p className="text-lg text-slate-600 leading-relaxed mb-10 whitespace-pre-wrap">{club.description}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-12">
            <div className="flex items-center gap-4 p-6 bg-slate-50 rounded-3xl border border-slate-100"><Globe className="w-8 h-8 text-blue-500" /><div><p className="text-[10px] text-slate-400 font-bold uppercase">{t('clubDetail.language')}</p><p className="font-bold text-slate-700">{club.language}</p></div></div>
            <div className="flex items-center gap-4 p-6 bg-slate-50 rounded-3xl border border-slate-100"><Users className="w-8 h-8 text-blue-500" /><div><p className="text-[10px] text-slate-400 font-bold uppercase">{t('clubDetail.currentMembers')}</p><p className="font-bold text-slate-700">{t('clubDetail.memberCount', { count: club.members?.length ?? 0, max: club.max_members })}</p></div></div>
          </div>
          <div className="border-t border-slate-50 pt-10"><h3 className="font-bold text-slate-900 mb-6 flex items-center gap-2"><User className="w-4 h-4 text-blue-600" /> {t('clubDetail.ownerInfo')}</h3><div className="flex items-center gap-4"><div className="w-16 h-16 rounded-2xl bg-slate-100 border-2 border-white shadow-sm overflow-hidden flex items-center justify-center">{club.owner?.profile_image_url ? <img src={club.owner.profile_image_url} alt="" className="w-full h-full object-cover" /> : <User className="w-8 h-8 text-slate-300" />}</div><div><p className="text-xl font-bold text-slate-900">{club.owner?.name}</p><p className="text-sm text-slate-500 font-medium">{club.owner?.student_id} | {club.owner?.department}</p></div></div></div>
        </div>
        <div className="p-8 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row gap-4">
          <button 
            onClick={handleJoinRequest} 
            disabled={actionLoading} 
            className={`flex-1 py-5 rounded-2xl font-black text-lg transition-all flex items-center justify-center gap-3 
              ${isMember ? 'bg-white border-2 border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600' : 
                isPending ? 'bg-yellow-50 text-yellow-600 border-2 border-yellow-100' : 
                'bg-blue-600 text-white shadow-lg hover:bg-blue-700'}`}
          >
            {actionLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : 
             isMember ? (isOwner ? t('clubDetail.actions.owner') : t('clubDetail.actions.leave')) :
             isPending ? <><Clock className="w-6 h-6" /> {t('clubDetail.actions.pending')}</> :
             <><Compass className="w-6 h-6" /> {t('clubDetail.actions.request')}</>}
          </button>
          {isMember && (
            <button onClick={() => navigate(`/chat?roomId=${club.chat_room_id}`)} className="flex-1 py-5 bg-emerald-500 text-white rounded-2xl font-black text-lg shadow-lg hover:bg-emerald-600 transition-all flex items-center justify-center gap-3">
              <MessageSquare className="w-6 h-6" /> {t('clubDetail.actions.enterChat')}
            </button>
          )}
        </div>
      </div>

      {/* 가입 신청 현황 (방장 전용) */}
      {isOwner && club.join_requests && club.join_requests.length > 0 && (
        <div className="bg-white rounded-[2.5rem] border-2 border-blue-100 p-8 sm:p-12 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900 mb-8 flex items-center gap-3"><Clock className="w-6 h-6 text-blue-600" /> {t('clubDetail.joinRequests')}</h2>
          <div className="space-y-4">
            {club.join_requests.map((req) => (
              <div key={req.id} className="flex items-center justify-between p-6 bg-blue-50/30 rounded-3xl border border-blue-50 transition-all hover:bg-white hover:shadow-md">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-white border border-slate-100 overflow-hidden flex items-center justify-center shadow-sm">{req.profile?.profile_image_url ? <img src={req.profile.profile_image_url} alt="" className="w-full h-full object-cover" /> : <User className="w-6 h-6 text-slate-300" />}</div>
                  <div><p className="font-bold text-slate-900">{req.profile?.name}</p><p className="text-xs text-slate-400 font-medium">{req.profile?.student_id} | {req.profile?.department}</p></div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleApprove(req.id, req.profile?.name || '')} disabled={actionLoading} className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-md shadow-blue-100"><Check className="w-5 h-5" /></button>
                  <button onClick={() => handleReject(req.id, req.profile?.name || '')} disabled={actionLoading} className="p-3 bg-white text-red-500 border border-red-100 rounded-xl hover:bg-red-50 transition-all"><X className="w-5 h-5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 멤버 목록 섹션 */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 p-8 sm:p-12 shadow-sm">
        <div className="flex items-center justify-between mb-8"><h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3"><Users className="w-6 h-6 text-blue-600" /> {t('clubDetail.membersTitle')}</h2><span className="bg-slate-100 text-slate-500 px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest">{t('clubDetail.membersBadge', { count: club.members?.length ?? 0 })}</span></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {club.members?.map((member) => (
            <div key={member.user_id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100/50 hover:bg-white hover:shadow-md transition-all group">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-white border border-slate-100 overflow-hidden flex items-center justify-center shadow-sm">{member.profile?.profile_image_url ? <img src={member.profile.profile_image_url} alt="" className="w-full h-full object-cover" /> : <User className="w-6 h-6 text-slate-300" />}</div>
                <div><p className="font-bold text-slate-900 flex items-center gap-2">{member.profile?.name} {member.role === 'owner' && <span className="text-[10px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded-md font-extrabold uppercase">{t('clubDetail.ownerBadge')}</span>}</p><p className="text-xs text-slate-400 font-medium">{member.profile?.student_id} | {member.profile?.department}</p></div>
              </div>
              {isOwner && member.user_id !== user?.id && (<button onClick={() => handleKickMember(member.user_id, member.profile?.name || t('clubDetail.anonymous'))} disabled={actionLoading} className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100 active:scale-90" title={t('clubDetail.kickTitle')}><ShieldAlert className="w-5 h-5" /></button>)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ClubDetailPage;
