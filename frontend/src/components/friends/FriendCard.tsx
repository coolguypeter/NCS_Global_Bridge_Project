import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  User,
  MessageSquare,
  UserPlus,
  Loader2,
  Check,
  ArrowRight,
  AlertTriangle,
  GraduationCap,
  School,
} from "lucide-react";
import type { UserProfile } from "../../types/user";
import { getFlagImageUrl } from "../../utils/countryFlags";
import { useRequireAuth } from "../../hooks/useRequireAuth";
import { useAuth } from "../../contexts/AuthContext";
import { friendService } from "../../services/friendService";
import { chatService } from "../../services/chatService";
import ReportModal from "../common/ReportModal";

const formatStudentId = (
  studentId: string | null | undefined,
  missingLabel: string,
  formatYear: (year: string) => string,
): string => {
  if (!studentId) return missingLabel;

  const numericId = String(studentId).replace(/[^0-9]/g, "");

  if (numericId.length >= 4) {
    const year = numericId.slice(2, 4);
    return formatYear(year);
  }

  return missingLabel;
};

interface FriendCardProps {
  user: UserProfile;
  status: "idle" | "loading" | "sent" | "received" | "already_friends";
  onAction?: () => void;
  hideSecondaryButton?: boolean;
}

const FriendCard: React.FC<FriendCardProps> = ({
  user: cardUser,
  status,
  onAction,
  hideSecondaryButton = false,
}) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [localLoading, setLocalLoading] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const { withAuth } = useRequireAuth();
  const { user: currentUser } = useAuth();
  const flagUrl = getFlagImageUrl(cardUser.nationality);

  const handleChatStart = withAuth(async () => {
    if (status !== "already_friends") {
      alert(t("friends.card.alerts.onlyFriendsChat"));
      return;
    }

    setLocalLoading(true);
    try {
      if (
        chatService &&
        typeof chatService.getOrCreate1to1Room === "function"
      ) {
        const roomId = await chatService.getOrCreate1to1Room(cardUser.id);
        navigate(`/chat?roomId=${roomId}`);
      }
    } catch (err: any) {
      alert(t("friends.card.alerts.chatOpenFailed"));
    } finally {
      setLocalLoading(false);
    }
  });

  const handleSendRequest = withAuth(async () => {
    if (!currentUser || status !== "idle" || localLoading) return;

    setLocalLoading(true);
    try {
      await friendService.sendFriendRequest(cardUser.id);
      onAction?.();
    } catch (err: any) {
      alert(err.message || t("friends.card.alerts.requestFailed"));
    } finally {
      setLocalLoading(false);
    }
  });

  const getRequestButton = () => {
    if (currentUser?.id === cardUser.id) return null;

    const isLoading = localLoading || status === "loading";

    if (isLoading) {
      return (
        <button
          disabled
          className="flex-grow flex items-center justify-center gap-2 py-3 bg-slate-50 text-slate-400 rounded-xl font-bold text-sm"
        >
          <Loader2 className="w-4 h-4 animate-spin" />
        </button>
      );
    }

    switch (status) {
      case "sent":
        return (
          <button
            disabled
            className="flex-grow flex items-center justify-center gap-2 py-3 bg-slate-50 text-slate-400 rounded-xl font-bold text-sm"
          >
            <Check className="w-4 h-4" /> {t("friends.card.status.requestSent")}
          </button>
        );

      case "received":
        return (
          <button
            disabled
            className="flex-grow flex items-center justify-center gap-2 py-3 bg-blue-50 text-blue-600 rounded-xl font-bold text-sm"
          >
            <ArrowRight className="w-4 h-4" /> {t("friends.card.status.requestReceived")}
          </button>
        );

      case "already_friends":
        return (
          <button
            disabled
            className="flex-grow flex items-center justify-center gap-2 py-3 bg-emerald-50 text-emerald-600 rounded-xl font-bold text-sm"
          >
            {t("friends.card.status.friend")}
          </button>
        );

      default:
        return (
          <button
            onClick={handleSendRequest}
            className="flex-grow flex items-center justify-center gap-2 py-3 bg-blue-50 text-blue-600 rounded-xl font-bold text-sm hover:bg-blue-100 transition-all active:scale-[0.98]"
          >
            <UserPlus className="w-4 h-4" /> {t("friends.card.actions.friendRequest")}
          </button>
        );
    }
  };

  return (
    <>
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-lg transition-all duration-300 group overflow-hidden page-fade-in h-full flex flex-col relative">
        <div className="p-8 flex-1 flex flex-col">
          <div className="flex items-start justify-between mb-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/5 overflow-hidden flex items-center justify-center border-2 border-white shadow-sm shrink-0">
                {cardUser.profile_image_url ? (
                  <img
                    src={cardUser.profile_image_url}
                    alt={cardUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-7 h-7 text-primary/30" />
                )}
              </div>

              <div className="flex flex-col">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-extrabold text-slate-900 text-lg leading-tight">
                    {cardUser.name}
                  </h3>
                  {flagUrl && (
                    <img
                      src={flagUrl}
                      alt=""
                      className="w-4 h-3 object-cover rounded-[1px] shadow-sm"
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-slate-500">
                  <span className="flex items-center gap-1">
                    <School className="w-3 h-3 text-blue-500/70" />
                    {cardUser.department || t("friends.card.fallbackDepartment")}
                  </span>
                  <span className="w-px h-2 bg-slate-200 hidden sm:block"></span>
                  <span className="flex items-center gap-1">
                    <GraduationCap className="w-3 h-3 text-blue-500/70" />
                    {formatStudentId(
                      cardUser.student_id,
                      t("friends.card.studentIdMissing"),
                      (year) => t("friends.card.studentYear", { year }),
                    )}
                  </span>
                </div>
              </div>
            </div>

            {currentUser?.id !== cardUser.id && (
              <button
                onClick={() => setIsReportModalOpen(true)}
                className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all shrink-0"
                title={t("friends.card.reportTitle")}
              >
                <AlertTriangle className="w-4 h-4" />
              </button>
            )}
          </div>

          <p className="text-sm text-slate-600 mb-6 line-clamp-2 leading-relaxed min-h-[2.5rem] font-medium">
            {cardUser.bio}
          </p>

          <div className="flex flex-wrap gap-2 mb-8 flex-1">
            {Array.isArray(cardUser.languages) &&
              cardUser.languages.slice(0, 3).map((lang) => (
                <span
                  key={lang}
                  className="text-[11px] font-bold text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100 shadow-sm"
                >
                  {lang}
                </span>
              ))}
          </div>

          <div className="flex flex-col gap-3 pt-6 border-t border-slate-50 mt-auto">
            <div
              className={`grid ${hideSecondaryButton ? "grid-cols-1" : "grid-cols-2"} gap-3`}
            >
              <button
                onClick={handleChatStart}
                className="flex items-center justify-center gap-2 bg-primary text-white py-3 rounded-xl font-bold text-sm hover:bg-primary-dark active:scale-[0.98] transition-all shadow-md shadow-primary/20"
              >
                <MessageSquare className="w-4 h-4" /> {t("friends.card.actions.chat")}
              </button>
              {!hideSecondaryButton && getRequestButton()}
            </div>
          </div>
        </div>
      </div>

      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        targetName={cardUser.name}
        targetType={t("friends.card.reportTargetType")}
      />
    </>
  );
};

export default FriendCard;
