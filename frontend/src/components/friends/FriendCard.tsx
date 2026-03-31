import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, MessageSquare, ChevronRight, Languages, UserPlus, Loader2, Check, ArrowRight } from 'lucide-react';
import type { UserProfile } from '../../types/user';
import { getFlagImageUrl } from '../../utils/countryFlags';
import { useRequireAuth } from '../../hooks/useRequireAuth';
import { useAuth } from '../../contexts/AuthContext';
import { friendService } from '../../services/friendService';
import { chatService } from '../../services/chatService';

interface FriendCardProps {
  user: UserProfile;
  status: 'idle' | 'loading' | 'sent' | 'received' | 'already_friends';
  onAction?: () => void;
  hideSecondaryButton?: boolean;
}

const FriendCard: React.FC<FriendCardProps> = ({ 
  user: cardUser, 
  status, 
  onAction,
  hideSecondaryButton = false 
}) => {
  const navigate = useNavigate();
  const [localLoading, setLocalLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const { withAuth } = useRequireAuth();
  const { user: currentUser } = useAuth();
  const flagUrl = getFlagImageUrl(cardUser.nationality);

  const handleChatStart = withAuth(async () => {
    if (status !== 'already_friends') {
      alert('친구인 사용자하고만 채팅을 시작할 수 있습니다.');
      return;
    }
    setLocalLoading(true);
    try {
      if (chatService && typeof chatService.getOrCreate1to1Room === 'function') {
        const roomId = await chatService.getOrCreate1to1Room(cardUser.id);
        navigate(`/chat?roomId=${roomId}`);
      }
    } catch (err: any) {
      console.error('Error starting chat:', err.message);
      alert('채팅방을 열 수 없습니다.');
    } finally {
      setLocalLoading(false);
    }
  });

  const handleSendRequest = withAuth(async () => {
    if (!currentUser || status !== 'idle' || localLoading) return;
    setLocalLoading(true);
    setError(null);
    try {
      await friendService.sendFriendRequest(cardUser.id);
      if (onAction) onAction();
    } catch (err: any) {
      console.error('Error sending friend request:', err.message);
      setError(err.message || '요청을 보내지 못했습니다.');
    } finally {
      setLocalLoading(false);
    }
  });

  const handleUnfriend = withAuth(async () => {
    if (!currentUser || !window.confirm('정말 친구를 끊으시겠습니까?')) return;
    setLocalLoading(true);
    try {
      const res = await friendService.removeFriend(cardUser.id);
      if (res.success) {
        if (onAction) onAction();
      } else {
        alert(res.message);
      }
    } catch (err: any) {
      console.error('Error unfriending:', err.message);
      alert('오류가 발생했습니다.');
    } finally {
      setLocalLoading(false);
    }
  });

  const getRequestButton = () => {
    if (currentUser?.id === cardUser.id) return null;
    const isLoading = localLoading || status === 'loading';
    if (isLoading) {
      return (
        <button disabled className="flex-grow flex items-center justify-center gap-2 py-3 bg-slate-50 text-slate-400 rounded-xl font-bold text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
        </button>
      );
    }
    switch (status) {
      case 'sent':
        return (
          <button disabled className="flex-grow flex items-center justify-center gap-2 py-3 bg-slate-50 text-slate-400 rounded-xl font-bold text-sm">
            <Check className="w-4 h-4" /> 요청됨
          </button>
        );
      case 'received':
        return (
          <button disabled className="flex-grow flex items-center justify-center gap-2 py-3 bg-blue-50 text-blue-600 rounded-xl font-bold text-sm">
            <ArrowRight className="w-4 h-4" /> 요청 받음
          </button>
        );
      case 'already_friends':
        return (
          <button onClick={handleUnfriend} className="flex-grow flex items-center justify-center gap-2 py-3 bg-red-50 text-red-600 rounded-xl font-bold text-sm hover:bg-red-100 transition-all active:scale-[0.98]">
            <User className="w-4 h-4" /> 친구 끊기
          </button>
        );
      default:
        return (
          <button onClick={handleSendRequest} className="flex-grow flex items-center justify-center gap-2 py-3 bg-blue-50 text-blue-600 rounded-xl font-bold text-sm hover:bg-blue-100 transition-all active:scale-[0.98]">
            <UserPlus className="w-4 h-4" /> 친구 요청
          </button>
        );
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-lg transition-all duration-300 group overflow-hidden page-fade-in h-full flex flex-col">
      <div className="p-8 flex-1 flex flex-col">
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-primary/5 overflow-hidden flex items-center justify-center border-2 border-white shadow-sm group-hover:scale-105 transition-transform">
                {cardUser.profile_image_url ? (
                  <img src={cardUser.profile_image_url} alt={cardUser.name} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-8 h-8 text-primary/30" />
                )}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-slate-900 text-lg leading-tight">{cardUser.name}</h3>
                <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md font-bold uppercase truncate max-w-[80px]">
                  {cardUser.department}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-500 mt-1 font-medium">
                {flagUrl ? (
                  <img 
                    src={flagUrl} 
                    alt={cardUser.nationality} 
                    className="w-5 h-3.5 object-cover rounded-[2px] shadow-sm border border-slate-100" 
                  />
                ) : (
                  <span className="text-xs">🌍</span>
                )}
                <span>{cardUser.nationality}</span>
              </div>
            </div>
          </div>
        </div>
        <p className="text-sm text-slate-600 mb-6 line-clamp-2 leading-relaxed min-h-[2.5rem] font-medium">{cardUser.bio}</p>
        <div className="space-y-4 mb-8 flex-1">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-primary bg-primary/5 px-2 py-1 rounded-lg uppercase tracking-wider border border-primary/10 w-fit">
            <Languages className="w-3 h-3" /> Fluent
          </div>
          <div className="flex flex-wrap gap-2">
            {Array.isArray(cardUser.languages) && cardUser.languages.slice(0, 3).map((lang) => (
              <span key={lang} className="text-[11px] font-bold text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100 shadow-sm">{lang}</span>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Array.isArray(cardUser.interests) && cardUser.interests.slice(0, 4).map((interest) => (
              <span key={interest} className="text-[11px] font-bold text-slate-400 bg-white border border-slate-200 px-2 py-0.5 rounded-md hover:border-primary/20 hover:text-primary-light transition-colors">#{interest}</span>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3 pt-6 border-t border-slate-50 mt-auto">
          <div className={`grid ${hideSecondaryButton ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
            <button onClick={handleChatStart} className="flex items-center justify-center gap-2 bg-primary text-white py-3 rounded-xl font-bold text-sm hover:bg-primary-dark active:scale-[0.98] transition-all shadow-md shadow-primary/20">
              <MessageSquare className="w-4 h-4" /> 채팅
            </button>
            {!hideSecondaryButton && getRequestButton()}
          </div>
        </div>
        {error && <p className="mt-2 text-[10px] text-red-500 text-center font-medium">{error}</p>}
      </div>
    </div>
  );
};

export default FriendCard;
