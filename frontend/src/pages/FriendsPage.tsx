import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Check, X, Loader2, AlertCircle, Users, UserPlus, Send, MessageSquare } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { friendService } from '../services/friendService';
import type { UserProfile } from '../types/user';
import type { FriendRequest } from '../types/friend';
import FriendCard from '../components/friends/FriendCard';

type TabType = 'friends' | 'received' | 'sent';

const FriendsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabType>('friends');
  const [friends, setFriends] = useState<UserProfile[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchFriendsData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [friendsList, received, sent] = await Promise.all([
        friendService.getFriends(),
        friendService.getReceivedRequests(),
        friendService.getSentRequests()
      ]);
      setFriends(friendsList);
      setReceivedRequests(received);
      setSentRequests(sent);
    } catch (err: any) {
      console.error('[FriendsPage] fetch error:', err.message);
      setError('데이터를 불러오는 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchFriendsData();
  }, [fetchFriendsData]);

  const handleAcceptRequest = async (requestId: string) => {
    if (processingId) return;
    setProcessingId(requestId);
    try {
      const res = await friendService.acceptRequest(requestId);
      if (res.success) {
        fetchFriendsData();
      } else {
        alert(res.message);
      }
    } catch (err: any) {
      alert('오류가 발생했습니다: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    if (processingId) return;
    if (!window.confirm('요청을 거절하시겠습니까?')) return;
    setProcessingId(requestId);
    try {
      await friendService.updateRequestStatus(requestId, 'rejected');
      fetchFriendsData();
    } catch (err: any) {
      alert('처리에 실패했습니다.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    if (processingId) return;
    if (!window.confirm('보낸 요청을 취소하시겠습니까?')) return;
    setProcessingId(requestId);
    try {
      await friendService.updateRequestStatus(requestId, 'cancelled');
      fetchFriendsData();
    } catch (err: any) {
      alert('취소에 실패했습니다.');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
        <p className="text-slate-500 font-medium">친구 정보를 불러오는 중입니다...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12 page-fade-in">
      {/* Header */}
      <div className="mb-10">
        <h1 className="text-3xl font-extrabold text-slate-900 mb-2">친구 관리</h1>
        <p className="text-slate-500 font-medium">친구 목록을 확인하고 요청을 관리하세요.</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 mb-8 overflow-x-auto">
        <button
          onClick={() => setActiveTab('friends')}
          className={`px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-all ${
            activeTab === 'friends' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          내 친구 ({friends.length})
        </button>
        <button
          onClick={() => setActiveTab('received')}
          className={`px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'received' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          받은 요청
          {receivedRequests.length > 0 && (
            <span className="bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded-full">{receivedRequests.length}</span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('sent')}
          className={`px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-all ${
            activeTab === 'sent' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          보낸 요청 ({sentRequests.length})
        </button>
      </div>

      {error && (
        <div className="mb-8 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm font-medium">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Content */}
      <div className="min-h-[40vh]">
        {activeTab === 'friends' && (
          friends.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {friends.map(friend => (
                <FriendCard 
                  key={friend.id} 
                  user={friend} 
                  status="already_friends" 
                  onAction={fetchFriendsData} 
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm">
              <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Users className="w-10 h-10 text-slate-200" />
              </div>
              <p className="text-slate-500 font-bold text-lg">아직 등록된 친구가 없습니다.</p>
              <button onClick={() => window.location.href='/friends'} className="mt-4 text-blue-600 font-bold hover:underline">
                새로운 친구 찾으러 가기
              </button>
            </div>
          )
        )}

        {activeTab === 'received' && (
          receivedRequests.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {receivedRequests.map(req => (
                <div key={req.id} className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm shadow-blue-50/50 flex flex-col gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 overflow-hidden flex items-center justify-center border border-slate-200">
                      {req.sender?.profile_image_url ? (
                        <img src={req.sender.profile_image_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-7 h-7 text-slate-300" />
                      )}
                    </div>
                    <div>
                      <p className="font-extrabold text-slate-900 text-base">{req.sender?.name}</p>
                      <p className="text-xs text-slate-500 font-medium">{req.sender?.department}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={() => handleAcceptRequest(req.id)}
                      disabled={!!processingId}
                      className="flex-1 flex items-center justify-center gap-2 py-3 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-all active:scale-[0.98] shadow-md shadow-blue-100"
                    >
                      {processingId === req.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                      수락
                    </button>
                    <button
                      onClick={() => handleRejectRequest(req.id)}
                      disabled={!!processingId}
                      className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-50 text-slate-500 rounded-xl font-bold text-sm hover:bg-slate-100 transition-all active:scale-[0.98]"
                    >
                      거절
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm">
              <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                <UserPlus className="w-10 h-10 text-slate-200" />
              </div>
              <p className="text-slate-500 font-bold text-lg">받은 친구 요청이 없습니다.</p>
            </div>
          )
        )}

        {activeTab === 'sent' && (
          sentRequests.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sentRequests.map(req => (
                <div key={req.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 overflow-hidden flex items-center justify-center border border-slate-200">
                      {req.receiver?.profile_image_url ? (
                        <img src={req.receiver.profile_image_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-7 h-7 text-slate-300" />
                      )}
                    </div>
                    <div>
                      <p className="font-extrabold text-slate-900 text-base">{req.receiver?.name}</p>
                      <p className="text-xs text-slate-500 font-medium">{req.receiver?.department}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 mt-2">
                    <span className="text-xs font-bold text-slate-400 px-3 py-1.5 bg-slate-50 rounded-lg">대기 중...</span>
                    <button
                      onClick={() => handleCancelRequest(req.id)}
                      disabled={!!processingId}
                      className="px-6 py-2.5 bg-white border border-slate-200 text-slate-500 rounded-xl font-bold text-sm hover:bg-slate-50 transition-all active:scale-[0.98]"
                    >
                      요청 취소
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm">
              <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Send className="w-10 h-10 text-slate-200" />
              </div>
              <p className="text-slate-500 font-bold text-lg">보낸 친구 요청이 없습니다.</p>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default FriendsPage;
