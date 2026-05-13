import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import ChatRoomList from '../components/chat/ChatRoomList';
import ChatWindow from '../components/chat/ChatWindow';
import { chatService } from '../services/chatService';
import type { ChatRoomDisplay } from '../types/chat';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const ChatPage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [rooms, setRooms] = useState<ChatRoomDisplay[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string | undefined>(
    searchParams.get('roomId') || undefined
  );
  const [loading, setLoading] = useState(true);

  // URL 파라미터 변경 감지
  useEffect(() => {
    const urlRoomId = searchParams.get('roomId');
    if (urlRoomId && urlRoomId !== selectedRoomId) {
      setSelectedRoomId(urlRoomId);
    }
  }, [searchParams, selectedRoomId]);

  const fetchRooms = useCallback(async (showLoading = true) => {
    if (!user) return;
    try {
      if (showLoading) setLoading(true);
      const data = await chatService.getMyChatRooms();
      
      const urlRoomId = searchParams.get('roomId');
      let finalRooms = [...data];

      // URL에 roomId가 있는데 목록에 없는 경우 단건 조회 시도
      if (urlRoomId && !data.some(r => r.id === urlRoomId)) {
        const singleRoom = await chatService.getChatRoom(urlRoomId);
        if (singleRoom) {
          finalRooms = [singleRoom, ...finalRooms];
        }
      }

      setRooms(finalRooms);
      
      if (urlRoomId) {
        setSelectedRoomId(urlRoomId);
      } else if (finalRooms.length > 0 && !selectedRoomId) {
        setSelectedRoomId(finalRooms[0].id);
      }
    } catch (err) {
      console.error('[ChatPage] Error fetching chat rooms:', err);
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [user, searchParams, selectedRoomId]);

  useEffect(() => {
    fetchRooms(true);
  }, [user]); // user가 바뀔 때만 초기 로딩

  // 전역 메시지 구독 (알림 및 목록 갱신용)
  useEffect(() => {
    if (!user) return;

    const subscription = chatService.subscribeToAllMessages(user.id, (_payload) => {
      // 목록만 새로고침 (로딩 스피너 없이)
      fetchRooms(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [user, fetchRooms]);

  const handleSelectRoom = (roomId: string) => {
    setSelectedRoomId(roomId);
    setSearchParams({ roomId });
    // 선택 즉시 읽음 처리 (DB 업데이트 트리거용)
    chatService.markAsRead(roomId).then(() => {
      // 개수 업데이트를 위해 목록 새로고침
      fetchRooms(false);
    });
  };

  const selectedRoom = rooms.find(r => r.id === selectedRoomId);

  if (loading && rooms.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
        <p className="text-slate-500 font-medium">{t('chat.page.loadingRooms')}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 h-[calc(100dvh-64px)] sm:h-[calc(100vh-100px)] py-4 sm:py-6 page-fade-in">
      <div className="flex h-full bg-white rounded-2xl sm:rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
        <div className="w-full sm:w-80 lg:w-96 flex-shrink-0 border-r border-slate-50">
          <ChatRoomList 
            rooms={rooms} 
            selectedRoomId={selectedRoomId}
            onSelectRoom={handleSelectRoom}
          />
        </div>
        <div className="hidden sm:flex flex-1 bg-slate-50/30">
          <ChatWindow room={selectedRoom} />
        </div>
      </div>
      {!selectedRoomId && (
        <div className="sm:hidden mt-4 text-center text-xs text-gray-400">
          {t('chat.page.selectRoomMobile')}
        </div>
      )}
    </div>
  );
};

export default ChatPage;
