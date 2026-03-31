import React, { useState, useEffect, useCallback } from 'react';
import { Loader2, AlertCircle, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { friendService } from '../services/friendService';
import type { UserProfile } from '../types/user';
import FriendCard from '../components/friends/FriendCard';

const FriendsPage: React.FC = () => {
  const { user } = useAuth();
  const [friends, setFriends] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFriendsData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const friendsList = await friendService.getFriends();
      setFriends(friendsList);
    } catch (err: any) {
      console.error('[FriendsPage] fetch error:', err.message);
      setError('친구 목록을 불러오는 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchFriendsData();
  }, [fetchFriendsData]);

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
        <h1 className="text-3xl font-extrabold text-slate-900 mb-2">내 친구 목록</h1>
        <p className="text-slate-500 font-medium">함께 소통하고 있는 친구들입니다.</p>
      </div>

      {error && (
        <div className="mb-8 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm font-medium">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Content */}
      <div className="min-h-[40vh]">
        {friends.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {friends.map(friend => (
              <FriendCard 
                key={friend.id} 
                user={friend} 
                status="already_friends" 
                onAction={fetchFriendsData} 
                hideSecondaryButton={true}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm">
            <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Users className="w-10 h-10 text-slate-200" />
            </div>
            <p className="text-slate-500 font-bold text-lg">아직 친구가 없습니다.</p>
            <button 
              onClick={() => window.location.href='/friends'} 
              className="mt-4 text-blue-600 font-bold hover:underline"
            >
              새로운 친구 찾으러 가기
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FriendsPage;
