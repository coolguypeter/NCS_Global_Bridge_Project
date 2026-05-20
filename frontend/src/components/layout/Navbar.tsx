import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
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
  Zap,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { languageStorageKey, supportedLanguages, type SupportedLanguage } from "../../i18n";
import NotificationBell from "./NotificationBell";
import { chatService } from "../../services/chatService";

const languageOptions: Array<{
  code: SupportedLanguage;
  flagSrc: string;
  label: string;
}> = [
  {
    code: "ko",
    flagSrc: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/1f1f0-1f1f7.svg",
    label: "한국어",
  },
  {
    code: "en",
    flagSrc: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/1f1fa-1f1f8.svg",
    label: "English",
  },
  {
    code: "vi",
    flagSrc: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/1f1fb-1f1f3.svg",
    label: "Tiếng Việt",
  },
  {
    code: "uz",
    flagSrc: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/1f1fa-1f1ff.svg",
    label: "Oʻzbekcha",
  },
];

const LanguageFlag: React.FC<{
  src: string;
}> = ({ src }) => (
  <img
    src={src}
    alt=""
    aria-hidden="true"
    className="h-4 w-4 shrink-0"
    loading="lazy"
  />
);

const normalizeLanguage = (language: string | undefined): SupportedLanguage => {
  if (supportedLanguages.includes(language as SupportedLanguage)) {
    return language as SupportedLanguage;
  }

  return "ko";
};

const Navbar: React.FC = () => {
  const { user, signOut } = useAuth();
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLanguageMenuOpen, setIsLanguageMenuOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [isHomeDarkNav, setIsHomeDarkNav] = useState(false);

  useEffect(() => {
    let frameId: number | null = null;

    const scheduleNavState = (value: boolean) => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }

      frameId = window.requestAnimationFrame(() => {
        setIsHomeDarkNav(value);
        frameId = null;
      });
    };

    if (location.pathname !== "/") {
      scheduleNavState(false);
      return () => {
        if (frameId !== null) {
          window.cancelAnimationFrame(frameId);
        }
      };
    }

    const updateNavSurface = () => {
      const navProbeY = 80;
      const lightSurfaces = Array.from(
        document.querySelectorAll<HTMLElement>("[data-home-light-surface]")
      );
      const darkSurfaces = Array.from(
        document.querySelectorAll<HTMLElement>("[data-home-dark-surface]")
      );

      const isOnLightSurface = lightSurfaces.some((surface) => {
        const rect = surface.getBoundingClientRect();
        return rect.top <= navProbeY && rect.bottom > 0;
      });

      if (isOnLightSurface) {
        scheduleNavState(false);
        return;
      }

      const isOnDarkSurface = darkSurfaces.some((surface) => {
        const rect = surface.getBoundingClientRect();
        return rect.top <= navProbeY && rect.bottom >= navProbeY;
      });

      scheduleNavState(isOnDarkSurface);
    };

    updateNavSurface();
    window.addEventListener("scroll", updateNavSurface, { passive: true });
    window.addEventListener("resize", updateNavSurface);

    return () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }

      window.removeEventListener("scroll", updateNavSurface);
      window.removeEventListener("resize", updateNavSurface);
    };
  }, [location.pathname]);

  // 채팅 안 읽은 개수 업데이트
  useEffect(() => {
    if (!user) {
      const timeoutId = window.setTimeout(() => {
        setUnreadChatCount(0);
      }, 0);

      return () => window.clearTimeout(timeoutId);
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
    { label: t("navbar.home"), path: "/", icon: Home },
    { label: t("navbar.findFriends"), path: "/friends", icon: Users, protected: true },
    { label: t("navbar.myFriends"), path: "/my-friends", icon: UserIcon, protected: true },
    { label: t("navbar.meetups"), path: "/meetups", icon: Zap },
    { label: t("navbar.clubs"), path: "/clubs", icon: Compass },
    {
      label: t("navbar.chat"),
      path: "/chat",
      icon: MessageSquare,
      protected: true,
      badge: unreadChatCount > 0 ? unreadChatCount : undefined,
    },
  ];

  const filteredItems = navItems.filter((item) => !item.protected || user);
  const currentLanguage = normalizeLanguage(i18n.resolvedLanguage || i18n.language);
  const currentLanguageOption =
    languageOptions.find((option) => option.code === currentLanguage) ??
    languageOptions[0];

  const isActive = (path: string) => {
    if (path === "/" && location.pathname !== "/") return false;
    return location.pathname.startsWith(path);
  };

  const handleLanguageChange = (code: SupportedLanguage) => {
    try {
      window.localStorage.setItem(languageStorageKey, code);
    } catch {
      // Keep language switching usable even if storage is unavailable.
    }

    void i18n.changeLanguage(code);
    setIsLanguageMenuOpen(false);
  };

  return (
    <nav
      className={`sticky top-0 z-[100] border-b transition-colors duration-300 ${
        isHomeDarkNav
          ? "border-transparent bg-transparent"
          : "border-slate-100 bg-white/80 backdrop-blur-lg"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-16 sm:h-20">
          {/* Logo - Hanshin Global Bridge 한 줄 배치 */}
          <Link to="/" className="flex items-center gap-3 group notranslate" translate="no">
            <div className="w-10 h-10 sm:w-11 sm:h-11 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200 transition-all duration-300 group-hover:scale-105 group-hover:rotate-3">
              <Globe2 className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
            </div>
            <div className="flex items-baseline gap-1">
              <span
                className={`text-xl sm:text-2xl font-black tracking-tighter leading-tight ${
                  isHomeDarkNav ? "text-white" : "text-slate-900"
                }`}
              >
                Hanshin<span className="text-blue-600">Global</span>
              </span>
              <span
                className={`text-sm sm:text-base font-bold tracking-tight ${
                  isHomeDarkNav ? "text-white/55" : "text-slate-400"
                }`}
              >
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
                    ? isHomeDarkNav
                      ? "bg-white/10 text-white"
                      : "bg-blue-50 text-blue-600"
                    : isHomeDarkNav
                      ? "text-white/65 hover:bg-white/10 hover:text-white"
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                <item.icon
                  className={`w-4 h-4 ${
                    isActive(item.path)
                      ? isHomeDarkNav
                        ? "text-white"
                        : "text-blue-600"
                      : isHomeDarkNav
                        ? "text-white/45"
                        : "text-slate-400"
                  }`}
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
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsLanguageMenuOpen((isOpen) => !isOpen)}
                className={`flex h-10 items-center gap-1.5 rounded-xl border px-2 text-xs font-bold transition-all sm:px-3 ${
                  isHomeDarkNav
                    ? "border-white/10 bg-white/10 text-white/75 shadow-none hover:border-white/20 hover:text-white"
                    : "border-slate-100 bg-white text-slate-600 shadow-sm hover:border-blue-100 hover:text-blue-600"
                }`}
                aria-haspopup="menu"
                aria-expanded={isLanguageMenuOpen}
              >
                <LanguageFlag src={currentLanguageOption.flagSrc} />
                <span className="max-w-[72px] truncate sm:max-w-none">
                  {currentLanguageOption.label}
                </span>
              </button>
              {isLanguageMenuOpen && (
                <div className="absolute right-0 z-[120] mt-2 w-44 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 shadow-xl shadow-slate-200/70">
                  {languageOptions.map((option) => {
                    const isSelected = option.code === currentLanguage;

                    return (
                      <button
                        key={option.code}
                        type="button"
                        onClick={() => handleLanguageChange(option.code)}
                        className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-bold transition-all ${
                          isSelected
                            ? "bg-blue-50 text-blue-600"
                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                        role="menuitemradio"
                        aria-checked={isSelected}
                      >
                        <LanguageFlag src={option.flagSrc} />
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            {user ? (
              <>
                <NotificationBell />
                <Link
                  to="/profile"
                  className={`flex items-center gap-2 p-1.5 sm:pl-1.5 sm:pr-4 rounded-full transition-all border ${
                    isActive("/profile")
                      ? isHomeDarkNav
                        ? "border-white/15 bg-white/10 text-white"
                        : "bg-blue-50 border-blue-100 text-blue-600"
                      : isHomeDarkNav
                        ? "border-white/10 text-white/75 hover:bg-white/10"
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
                    {user.user_metadata?.name || t("navbar.profile")}
                  </span>
                </Link>
                <button
                  onClick={handleSignOut}
                  className={`p-2 sm:p-2.5 rounded-xl transition-all ${
                    isHomeDarkNav
                      ? "text-white/50 hover:bg-white/10 hover:text-white"
                      : "text-slate-400 hover:text-red-500 hover:bg-red-50"
                  }`}
                  title={t("navbar.logout")}
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className={`px-4 sm:px-5 py-2 sm:py-2.5 text-sm font-bold transition-colors ${
                    isHomeDarkNav
                      ? "text-white/70 hover:text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t("navbar.login")}
                </Link>
                <Link
                  to="/signup"
                  className={`px-4 sm:px-6 py-2 sm:py-2.5 text-white text-sm font-bold rounded-xl transition-all ${
                    isHomeDarkNav
                      ? "bg-white/10 shadow-none hover:bg-white/15"
                      : "bg-blue-600 shadow-lg shadow-blue-100 hover:bg-blue-700 hover:-translate-y-0.5"
                  }`}
                >
                  {t("navbar.signup")}
                </Link>
              </div>
            )}

            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className={`lg:hidden p-2 rounded-xl transition-all ${
                isHomeDarkNav
                  ? "text-white/70 hover:bg-white/10"
                  : "text-slate-500 hover:bg-slate-50"
              }`}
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
