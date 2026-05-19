import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Send, User, MessageSquare, Loader2, Zap, Compass, AlertTriangle } from 'lucide-react';
import type { ChatRoomDisplay, ChatMessage } from '../../types/chat';
import { chatService } from '../../services/chatService';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import ReportModal from '../common/ReportModal';

interface ChatWindowProps {
  room?: ChatRoomDisplay;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ room }) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [messages, setMessages] = useState<(ChatMessage & { sender?: any })[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    if (!room) return;

    const fetchMessages = async () => {
      setLoading(true);
      try {
        const data = await chatService.getMessages(room.id);
        
        // Fetch sender profiles for group chat (meetup or club)
        const isGroup = room.type === 'meetup' || room.type === 'club';
        if (isGroup) {
          const senderIds = Array.from(new Set(data.map(m => m.sender_id)));
          const { data: profiles } = await supabase
            .from('public_profiles')
            .select('id, nickname, department, profile_image_url')
            .in('id', senderIds);
            
          const mappedProfiles = profiles?.map(p => ({
            ...p,
            name: p.nickname
          })) || [];
            
          const messagesWithSender = data.map(m => ({
            ...m,
            sender: mappedProfiles.find(p => p.id === m.sender_id)
          }));
          setMessages(messagesWithSender);
        } else {
          setMessages(data);
        }
        
        await chatService.markAsRead(room.id);
      } catch (err) {
        console.error('Error fetching messages:', err);
      } finally {
        setLoading(false);
        setTimeout(() => scrollToBottom('auto'), 100);
      }
    };

    fetchMessages();

    // Subscribe to new messages
    const subscription = chatService.subscribeToMessages(room.id, async (payload) => {
      const msg = payload.new as ChatMessage;
      
      if (messages.some(m => m.id === msg.id)) return;

      let msgWithSender = { ...msg } as any;
      const isGroup = room.type === 'meetup' || room.type === 'club';
      if (isGroup) {
        const { data: profile } = await supabase
          .from('public_profiles')
          .select('id, nickname, department, profile_image_url')
          .eq('id', msg.sender_id)
          .single();
        msgWithSender.sender = profile ? { ...profile, name: profile.nickname } : null;
      }

      setMessages((prev) => {
        if (prev.some(m => m.id === msg.id)) return prev;
        if (msg.sender_id !== user?.id) {
          chatService.markAsRead(room.id);
        }
        return [...prev, msgWithSender];
      });
      
      setTimeout(() => scrollToBottom(), 100);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [room, user?.id]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!room || !newMessage.trim() || sending) return;

    const content = newMessage.trim();
    setNewMessage('');

    const tempId = Date.now().toString();
    const optimisticMsg: any = {
      id: tempId,
      room_id: room.id,
      sender_id: user?.id || '',
      content: content,
      created_at: new Date().toISOString()
    };

    setMessages(prev => [...prev, optimisticMsg]);
    setTimeout(() => scrollToBottom(), 50);
    setSending(true);

    try {
      const realMsg = await chatService.sendMessage(room.id, content);
      setMessages(prev => prev.map(m => m.id === tempId ? realMsg : m));
    } catch (err) {
      console.error('Error sending message:', err);
      alert(t('chat.window.sendFailed'));
      setMessages(prev => prev.filter(m => m.id !== tempId));
    } finally {
      setSending(false);
    }
  };

  if (!room) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
        <div className="w-20 h-20 bg-blue-50 rounded-[2.5rem] flex items-center justify-center mb-6 shadow-sm border border-blue-100/50">
          <MessageSquare className="w-10 h-10 text-blue-600" />
        </div>
        <h3 className="text-xl font-extrabold text-gray-900 mb-2">{t('chat.window.emptyTitle')}</h3>
        <p className="text-slate-500 max-w-xs font-medium">{t('chat.window.emptyLine1')} <br/>{t('chat.window.emptyLine2')}</p>
      </div>
    );
  }

  const isGroup = room.type === 'meetup' || room.type === 'club';

  return (
    <div className="flex-1 flex flex-col h-full bg-white relative">
      {/* Header */}
      <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/90 backdrop-blur-md z-10 shadow-sm shadow-slate-200/5">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl ${
            room.type === 'meetup' ? 'bg-yellow-50 border-yellow-100' : 
            room.type === 'club' ? 'bg-blue-50 border-blue-100' : 
            'bg-slate-100 border-slate-200'
          } flex items-center justify-center border overflow-hidden`}>
             {room.type === 'meetup' ? (
                <Zap className="w-5 h-5 text-yellow-600 fill-yellow-500" />
             ) : room.type === 'club' ? (
                <Compass className="w-5 h-5 text-blue-600" />
             ) : room.otherParticipant?.profile_image_url ? (
                <img src={room.otherParticipant.profile_image_url} alt={room.otherParticipant.name} className="w-full h-full object-cover" />
             ) : (
                <User className="w-5 h-5 text-slate-300" />
             )}
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-sm">
              {isGroup ? room.title : room.otherParticipant?.name}
            </h3>
            <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
              room.type === 'meetup' ? 'text-yellow-600' : 
              room.type === 'club' ? 'text-blue-600' : 
              'text-blue-500'
            }`}>
              {room.type === 'meetup' ? t('chat.window.roomTypes.meetup') :
               room.type === 'club' ? t('chat.window.roomTypes.club') :
               room.otherParticipant?.department}
            </span>
          </div>
        </div>

        {room && (
          <button 
            onClick={() => setIsReportModalOpen(true)}
            className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
            title={t('chat.window.reportTitle')}
          >
            <AlertTriangle className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-slate-50/30">
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender_id === user?.id;
            const showSender = isGroup && !isMe;
            
            return (
              <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-in slide-in-from-bottom-2 duration-300`}>
                {showSender && (
                  <span className="text-[10px] font-extrabold text-slate-400 mb-1 ml-1">
                    {msg.sender?.name || t('chat.window.anonymous')}
                  </span>
                )}
                <div className={`flex ${isMe ? 'justify-end' : 'justify-start'} w-full`}>
                  {!isMe && (
                    <div className="w-8 h-8 rounded-lg bg-slate-200 flex-shrink-0 mr-3 overflow-hidden border border-white shadow-sm">
                      {msg.sender?.profile_image_url ? (
                        <img src={msg.sender.profile_image_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-4 h-4 text-slate-400 m-auto mt-2 ml-2" />
                      )}
                    </div>
                  )}
                  <div className={`max-w-[75%] sm:max-w-[60%]`}>
                    <div className={`p-3.5 rounded-2xl text-sm font-medium shadow-sm ${
                      isMe 
                        ? 'bg-blue-600 text-white rounded-tr-none' 
                        : 'bg-white text-slate-700 border border-slate-100 rounded-tl-none'
                    }`}>
                      {msg.content}
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1.5 block font-bold px-1 uppercase tracking-tighter">
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-slate-100 bg-white">
        <form onSubmit={handleSendMessage} className="relative">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={t('chat.window.messagePlaceholder')}
            disabled={sending}
            className="w-full pl-4 pr-14 py-3.5 bg-slate-50 border-transparent rounded-2xl text-sm focus:bg-white focus:ring-4 focus:ring-blue-50 focus:border-blue-200 outline-none transition-all placeholder:text-slate-400 font-medium"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2">
            <button
              type="submit"
              disabled={!newMessage.trim() || sending}
              title={t('chat.window.sendButton')}
              className={`p-2.5 rounded-xl transition-all active:scale-95 ${
                newMessage.trim() 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' 
                  : 'bg-slate-200 text-white cursor-not-allowed'
              }`}
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        </form>
      </div>

      <ReportModal 
        isOpen={isReportModalOpen} 
        onClose={() => setIsReportModalOpen(false)} 
        targetName={isGroup ? (room.title || '') : (room.otherParticipant?.name || '')} 
        targetType={isGroup ? t('chat.window.reportTargetTypes.meetup') : t('chat.window.reportTargetTypes.user')}
      />
    </div>
  );
};

export default ChatWindow;
