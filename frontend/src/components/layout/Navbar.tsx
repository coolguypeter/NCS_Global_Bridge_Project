import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  Users,
  MessageSquare,
  Globe2,
  User as UserIcon,
  LogOut,
  Menu,
  X,
  Compass,
  MapPin,
  Zap,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import NotificationBell from "./NotificationBell";
import { chatService } from "../../services/chatService";

const Navbar: React.FC = () => {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  // 채팅 안 읽은 개수 업데이트
  useEffect(() => {
    if (!user) {
      setUnreadChatCount(0);
      return;
    }

    let isMounted = true;

    const fetchCount = async () => {
      try {
        if (chatService && typeof chatService.getUnreadCount === "function") {
          const count = await chatService.getUnreadCount(user.id);
          if (isMounted) setUnreadChatCount(count);
        }
      } catch (err) {
        console.debug("Chat count fetch failed:", err);
      }
    };

    fetchCount();

    let subscription: { unsubscribe: () => void } | null = null;
    if (
      chatService &&
      typeof chatService.subscribeToAllMessages === "function"
    ) {
      subscription = chatService.subscribeToAllMessages(user.id, () => {
        fetchCount();
      });
    }

    const interval = setInterval(fetchCount, 60000);

    return () => {
      isMounted = false;
      if (subscription) subscription.unsubscribe();
      clearInterval(interval);
    };
  }, [user]);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const navItems = [
    { label: "홈", path: "/", icon: Home },
    { label: "친구 찾기", path: "/friends", icon: Users, protected: true },
    { label: "내 친구", path: "/my-friends", icon: UserIcon, protected: true },
    { label: "번개 모임", path: "/meetups", icon: Zap },
    { label: "소모임", path: "/clubs", icon: Compass },
    {
      label: "채팅",
      path: "/chat",
      icon: MessageSquare,
      protected: true,
      badge: unreadChatCount > 0 ? unreadChatCount : undefined,
    },
  ];

  const filteredItems = navItems.filter((item) => !item.protected || user);

  const isActive = (path: string) => {
    if (path === "/" && location.pathname !== "/") return false;
    return location.pathname.startsWith(path);
  };

  return (
    <nav className="sticky top-0 z-[100] bg-white/80 backdrop-blur-lg border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-16 sm:h-20">
          {/* Logo - Hanshin Global Bridge 한 줄 배치 */}
          <Link to="/" className="flex items-center gap-3 group notranslate" translate="no">
            <div className="w-10 h-10 sm:w-11 sm:h-11 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200 transition-all duration-300 group-hover:scale-105 group-hover:rotate-3">
              <Globe2 className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-xl sm:text-2xl font-black text-slate-900 tracking-tighter leading-tight">
                Hanshin<span className="text-blue-600">Global</span>
              </span>
              <span className="text-sm sm:text-base font-bold text-slate-400 tracking-tight">
                Bridge
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1 xl:gap-2">
            {filteredItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`px-3 xl:px-4 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 relative ${
                  isActive(item.path)
                    ? "bg-blue-50 text-blue-600"
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                <item.icon
                  className={`w-4 h-4 ${isActive(item.path) ? "text-blue-600" : "text-slate-400"}`}
                />
                {item.label}
                {item.badge !== undefined && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-extrabold text-white ring-2 ring-white">
                    {item.badge}
                  </span>
                )}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {user ? (
              <>
                <NotificationBell />
                <Link
                  to="/profile"
                  className={`flex items-center gap-2 p-1.5 sm:pl-1.5 sm:pr-4 rounded-full transition-all border ${
                    isActive("/profile")
                      ? "bg-blue-50 border-blue-100 text-blue-600"
                      : "border-slate-100 hover:bg-slate-50 text-slate-600"
                  }`}
                >
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-100 border border-white shadow-sm overflow-hidden flex items-center justify-center">
                    {user.user_metadata?.profile_image_url ? (
                      <img
                        src={user.user_metadata.profile_image_url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UserIcon className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                  <span className="hidden sm:inline text-xs font-bold truncate max-w-[80px]">
                    {user.user_metadata?.name || "내 프로필"}
                  </span>
                </Link>
                <button
                  onClick={handleSignOut}
                  className="p-2 sm:p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                  title="로그아웃"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 sm:px-5 py-2 sm:py-2.5 text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors"
                >
                  로그인
                </Link>
                <Link
                  to="/signup"
                  className="px-4 sm:px-6 py-2 sm:py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-100 hover:bg-blue-700 hover:-translate-y-0.5 transition-all"
                >
                  가입하기
                </Link>
              </div>
            )}

            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="lg:hidden p-2 text-slate-500 hover:bg-slate-50 rounded-xl transition-all"
            >
              {isMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {isMenuOpen && (
        <div className="lg:hidden bg-white border-t border-slate-100 px-4 py-6 space-y-2 animate-in slide-in-from-top duration-300">
          {filteredItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setIsMenuOpen(false)}
              className={`flex items-center gap-4 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all relative ${
                isActive(item.path)
                  ? "bg-blue-50 text-blue-600"
                  : "text-slate-500 hover:bg-slate-50"
              }`}
            >
              <item.icon
                className={`w-5 h-5 ${isActive(item.path) ? "text-blue-600" : "text-slate-400"}`}
              />
              {item.label}
              {item.badge !== undefined && (
                <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-extrabold text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
