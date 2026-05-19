import React from 'react';
import { useTranslation } from 'react-i18next';
import { User, Zap, Compass } from 'lucide-react';
import type { ChatRoomDisplay } from '../../types/chat';

interface ChatRoomListProps {
  rooms: ChatRoomDisplay[];
  selectedRoomId?: string;
  onSelectRoom: (roomId: string) => void;
}

const ChatRoomList: React.FC<ChatRoomListProps> = ({ rooms, selectedRoomId, onSelectRoom }) => {
  const { t } = useTranslation();

  const formatTime = (timeStr?: string) => {
    if (!timeStr) return '';
    const date = new Date(timeStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getRoomStyles = (type: string) => {
    switch (type) {
      case 'meetup':
        return {
          bg: 'bg-yellow-50 border-yellow-100',
          icon: <Zap className="w-5 h-5 text-yellow-600 fill-yellow-500" />,
          badge: 'bg-yellow-50 text-yellow-600 border-yellow-100/50',
          label: t('chat.roomList.badges.meetup')
        };
      case 'club':
        return {
          bg: 'bg-blue-50 border-blue-100',
          icon: <Compass className="w-5 h-5 text-blue-600" />,
          badge: 'bg-blue-50 text-blue-600 border-blue-100/50',
          label: t('chat.roomList.badges.club')
        };
      default:
        return {
          bg: 'bg-slate-100 border-slate-200',
          badge: '',
          label: ''
        };
    }
  };

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="p-6 border-b border-slate-50">
        <h2 className="text-xl font-extrabold text-gray-900">{t('chat.roomList.title')}</h2>
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {rooms.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
              <User className="w-8 h-8 text-slate-200" />
            </div>
            <p className="text-slate-500 font-bold">{t('chat.roomList.emptyTitle')}</p>
            <p className="text-xs text-slate-400 mt-1">{t('chat.roomList.emptyDescription')}</p>
          </div>
        ) : (
          rooms.map((room) => {
            const styles = getRoomStyles(room.type);
            const isGroup = room.type === 'meetup' || room.type === 'club';

            return (
              <button
                key={room.id}
                onClick={() => onSelectRoom(room.id)}
                className={`w-full p-4 flex items-center gap-4 transition-all border-b border-slate-50/50 hover:bg-slate-50/80 ${
                  selectedRoomId === room.id ? 'bg-blue-50/50 border-l-4 border-l-blue-600' : ''
                }`}
              >
                <div className="relative flex-shrink-0">
                  <div className={`w-12 h-12 rounded-2xl ${styles.bg} overflow-hidden flex items-center justify-center border`}>
                    {isGroup ? (
                      <div className="p-2">
                        {styles.icon}
                      </div>
                    ) : room.otherParticipant?.profile_image_url ? (
                      <img src={room.otherParticipant.profile_image_url} alt={room.otherParticipant.name} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-6 h-6 text-slate-300" />
                    )}
                  </div>
                </div>
                <div className="flex-1 text-left overflow-hidden">
                  <div className="flex justify-between items-center mb-1">
                    <div className="flex items-center gap-1.5 overflow-hidden">
                      <span className="font-bold text-gray-900 text-sm truncate">
                        {isGroup ? room.title : room.otherParticipant?.name}
                      </span>
                      {isGroup && (
                        <span className={`flex-shrink-0 px-1.5 py-0.5 rounded-md text-[8px] font-extrabold uppercase border ${styles.badge}`}>
                          {styles.label}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-gray-400 font-medium flex-shrink-0 ml-2">{formatTime(room.lastMessageTime)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className="text-xs text-slate-500 truncate max-w-[140px] font-medium">
                      {room.lastMessage || t('chat.roomList.noMessages')}
                    </p>
                    {room.unreadCount > 0 && (
                      <span className="bg-blue-600 text-white text-[10px] font-extrabold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1 text-center">
                        {room.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ChatRoomList;
