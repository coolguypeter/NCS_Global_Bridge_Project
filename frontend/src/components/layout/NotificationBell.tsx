import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, Check, X, Users, Zap, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { notificationService } from '../../services/notificationService';
import { clubService } from '../../services/clubService';
import type { AppNotification } from '../../types/notification';

const NotificationBell: React.FC = () => {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const data = await notificationService.getNotifications();
      setNotifications(data);
    } catch (err) {
      console.debug('Failed to fetch notifications:', err);
    }
  };

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }

    fetchNotifications();

    const sub = notificationService.subscribe(user.id, () => {
      fetchNotifications();
    });

    return () => {
      sub.unsubscribe();
    };
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAction = async (e: React.MouseEvent, notif: AppNotification, action: 'approve' | 'reject') => {
    e.stopPropagation();
    if (!notif.related_request_id) return;

    setActionLoading(notif.id);
    try {
      if (action === 'approve') {
        await clubService.approveJoinRequest(notif.related_request_id);
        alert(t('notifications.alerts.approved'));
      } else {
        await clubService.rejectJoinRequest(notif.related_request_id);
        alert(t('notifications.alerts.rejected'));
      }
      
      // 알림 읽음 처리 및 목록 갱신
      await notificationService.markAsRead(notif.id);
      await fetchNotifications();
    } catch (err: any) {
      alert(err.message || t('notifications.alerts.actionError'));
    } finally {
      setActionLoading(null);
    }
  };

  const handleNotifClick = async (notif: AppNotification) => {
    if (!notif.is_read) {
      await notificationService.markAsRead(notif.id);
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
    }

    if (notif.related_club_id) {
      navigate(`/clubs/${notif.related_club_id}`);
    }
    
    setIsOpen(false);
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const getNotificationTitle = (notif: AppNotification) => {
    const key = `notifications.types.${notif.type}.title`;
    const translated = t(key);
    return translated === key ? notif.title : translated;
  };

  const getNotificationContent = (notif: AppNotification) => {
    const key = `notifications.types.${notif.type}.content`;
    const translated = t(key);
    return translated === key ? notif.content : translated;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`p-2.5 rounded-xl transition-all relative ${
          isOpen ? 'bg-blue-50 text-blue-600' : 'text-slate-400 hover:bg-slate-50'
        }`}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-black text-white ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white rounded-[2rem] shadow-2xl border border-slate-100 overflow-hidden z-[110] animate-in fade-in zoom-in duration-200 origin-top-right">
          <div className="p-6 border-b border-slate-50 flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900">{t('notifications.title')}</h3>
            {unreadCount > 0 && (
              <span className="text-[10px] font-black bg-blue-50 text-blue-600 px-2 py-1 rounded-lg uppercase tracking-wider">
                {t('notifications.newCount', { count: unreadCount })}
              </span>
            )}
          </div>

          <div className="max-h-[450px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-12 px-6 text-center">
                <Bell className="w-8 h-8 text-slate-200 mx-auto mb-4" />
                <p className="text-slate-500 font-bold">{t('notifications.empty')}</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-50">
                {notifications.map((n) => {
                  const isJoinRequest = n.type === 'club_join_request';
                  const isPendingRequest = isJoinRequest && !n.is_read;

                  return (
                    <div
                      key={n.id}
                      onClick={() => !isPendingRequest && handleNotifClick(n)}
                      className={`p-5 hover:bg-slate-50 transition-colors flex flex-col gap-3 ${
                        !n.is_read ? 'bg-blue-50/20' : ''
                      } ${!isPendingRequest ? 'cursor-pointer' : ''}`}
                    >
                      <div className="flex gap-4">
                        <div className={`flex-shrink-0 w-10 h-10 rounded-2xl flex items-center justify-center border shadow-sm ${
                          n.type === 'club_join_request' ? 'bg-blue-50 border-blue-100' :
                          n.type === 'club_join_approved' ? 'bg-emerald-50 border-emerald-100' :
                          n.type === 'club_join_rejected' ? 'bg-red-50 border-red-100' :
                          'bg-slate-50 border-slate-100'
                        }`}>
                          {n.type === 'club_join_request' ? <Users className="w-4 h-4 text-blue-600" /> :
                           n.type === 'club_join_approved' ? <Check className="w-4 h-4 text-emerald-600" /> :
                           n.type === 'club_join_rejected' ? <X className="w-4 h-4 text-red-600" /> :
                           <Zap className="w-4 h-4 text-slate-400" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-black text-slate-900 mb-0.5">{getNotificationTitle(n)}</p>
                          <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2 font-medium">{getNotificationContent(n)}</p>
                          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-tighter mt-1 block">
                            {new Date(n.created_at).toLocaleDateString(i18n.language)}
                          </span>
                        </div>
                      </div>

                      {isPendingRequest && (
                        <div className="flex gap-2 ml-14">
                          <button
                            onClick={(e) => handleAction(e, n, 'approve')}
                            disabled={!!actionLoading}
                            className="flex-1 py-2 bg-blue-600 text-white rounded-xl text-[10px] font-black flex items-center justify-center gap-1.5 hover:bg-blue-700 transition-all shadow-md shadow-blue-100 disabled:opacity-50"
                          >
                            {actionLoading === n.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                            {t('notifications.actions.approve')}
                          </button>
                          <button
                            onClick={(e) => handleAction(e, n, 'reject')}
                            disabled={!!actionLoading}
                            className="flex-1 py-2 bg-white border border-slate-200 text-slate-500 rounded-xl text-[10px] font-black flex items-center justify-center gap-1.5 hover:bg-slate-50 transition-all disabled:opacity-50"
                          >
                            <X className="w-3 h-3" />
                            {t('notifications.actions.reject')}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
