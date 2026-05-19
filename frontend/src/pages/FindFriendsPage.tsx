import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { User, Check, X, Loader2, AlertCircle } from "lucide-react";
import FilterBar from "../components/friends/FilterBar";
import FriendCard from "../components/friends/FriendCard";
import type { UserProfile } from "../types/user";
import type { FriendRequest } from "../types/friend";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import { friendService } from "../services/friendService";
import { DEPARTMENT_OPTIONS } from "../data/departments";
import { NATIONALITIES } from "../data/nationalities";
import { getCountryCode } from "../utils/countryFlags";

const getStudentYear = (studentId?: string | null): string | null => {
  if (!studentId) return null;

  const numericId = String(studentId).replace(/[^0-9]/g, "");

  if (numericId.length >= 4) {
    return numericId.slice(2, 4);
  }

  return null;
};

const FindFriendsPage: React.FC = () => {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<any[]>([]);
  const [friendships, setFriendships] = useState<any[]>([]);

  const [loadingUsers, setLoadingUsers] = useState(true);
  const [, setLoadingRequests] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNationality, setSelectedNationality] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");

  const fetchData = useCallback(async () => {
    setLoadingUsers(true);
    setLoadingRequests(true);
    setError(null);

    try {
      const [profilesRes, receivedRes, sentRes, friendsRes] = await Promise.all(
        [
          supabase
            .from("public_profiles")
            .select("*")
            .order("name", { ascending: true }),
          user ? friendService.getReceivedRequests() : Promise.resolve([]),
          user ? friendService.getSentRequests() : Promise.resolve([]),
          user ? friendService.getFriendships() : Promise.resolve([]),
        ],
      );

      if (profilesRes.error) throw profilesRes.error;

      const filteredProfiles = user
        ? (profilesRes.data || []).filter((p) => p.id !== user.id)
        : profilesRes.data || [];

      const mappedUsers: UserProfile[] = filteredProfiles.map((profile) => {
        // 국적 정보 정규화 (DB의 "대한민국" 등을 "KR"로 변환)
        const dbNationality = profile.nationality || "KR";
        const normalizedNationality = getCountryCode(dbNationality).toUpperCase() || dbNationality;

        return {
          id: profile.id,
          email: profile.email || "",
          name: profile.name || profile.nickname || t("friends.find.unknownUser"),
          student_id: profile.student_id || "",
          department: profile.department || t("friends.card.fallbackDepartment"),
          nationality: normalizedNationality,
          role: profile.role || "international",
          languages: profile.languages || profile.languages_spoken || [],
          interests: profile.interests || profile.favorite_activities || [],
          bio: profile.bio || t("friends.find.defaultBio"),
          profile_image_url: profile.profile_image_url,
        };
      });

      setUsers(mappedUsers);
      setReceivedRequests(receivedRes);
      setSentRequests(sentRes);
      setFriendships(friendsRes);
    } catch (err: any) {
      console.error("[FindFriends] fetchData error:", err.message);
      setError(t("friends.find.loadError"));
    } finally {
      setLoadingUsers(false);
      setLoadingRequests(false);
    }
  }, [user, t]);

  useEffect(() => {
    if (!authLoading) {
      fetchData();
    }
  }, [fetchData, authLoading]);

  // 국적 목록 (nationalities.ts에서 가져온 공통 데이터)
  const nationalitiesList = useMemo(
    () =>
      NATIONALITIES.map((nationality) => ({
        value: nationality.value,
        label: t(nationality.labelKey),
      })),
    [t],
  );

  const departments = useMemo(
    () =>
      DEPARTMENT_OPTIONS.map((department) => ({
        value: department.value,
        label: t(department.labelKey),
      })),
    [t],
  );

  // 학번 드롭다운은 항상 18학번 ~ 26학번 고정
  const studentIds = useMemo(
    () => Array.from({ length: 9 }, (_, i) => String(18 + i)),
    [],
  );

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch = u.name
        .toLowerCase()
        .includes(searchQuery.toLowerCase().trim());

      const matchesNationality =
        !selectedNationality || u.nationality === selectedNationality;

      const matchesDepartment =
        !selectedDepartment || u.department === selectedDepartment;

      const matchesStudentId =
        !selectedStudentId ||
        getStudentYear(u.student_id) === selectedStudentId.slice(0, 2);

      return (
        matchesSearch &&
        matchesNationality &&
        matchesDepartment &&
        matchesStudentId
      );
    });
  }, [
    users,
    searchQuery,
    selectedNationality,
    selectedDepartment,
    selectedStudentId,
  ]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedNationality("");
    setSelectedDepartment("");
    setSelectedStudentId("");
  };

  const getRelationshipStatus = (targetUserId: string) => {
    if (!user) return "idle";

    const isFriend = friendships.some(
      (f) =>
        (f.user_a_id === user.id && f.user_b_id === targetUserId) ||
        (f.user_a_id === targetUserId && f.user_b_id === user.id),
    );
    if (isFriend) return "already_friends";

    const sentReq = sentRequests.find((r) => r.receiver_id === targetUserId);
    if (sentReq) return "sent";

    const receivedReq = receivedRequests.find(
      (r) => r.sender_id === targetUserId,
    );
    if (receivedReq) return "received";

    return "idle";
  };

  const handleAcceptRequest = async (requestId: string) => {
    if (processingId) return;
    setProcessingId(requestId);

    try {
      const res = await friendService.acceptRequest(requestId);
      if (res.success) {
        alert(t("friends.find.alerts.accepted"));
        fetchData();
      } else {
        alert(res.message);
      }
    } catch (err: any) {
      alert(t("friends.find.alerts.genericError", { message: err.message }));
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    if (processingId) return;
    if (!window.confirm(t("friends.find.confirms.reject"))) return;

    setProcessingId(requestId);
    try {
      await friendService.updateRequestStatus(requestId, "rejected");
      setReceivedRequests((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err: any) {
      alert(t("friends.find.alerts.processFailed"));
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    if (processingId) return;
    if (!window.confirm(t("friends.find.confirms.cancelSent"))) return;

    setProcessingId(requestId);
    try {
      await friendService.updateRequestStatus(requestId, "cancelled");
      setSentRequests((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err: any) {
      alert(t("friends.find.alerts.cancelFailed"));
    } finally {
      setProcessingId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12 page-fade-in">
      <div className="mb-10 text-center lg:text-left">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-4 tracking-tight">
          {t("friends.find.title")}
        </h1>
        <p className="text-slate-500 max-w-2xl leading-relaxed font-medium">
          {t("friends.find.subtitleLine1")}{" "}
          <br className="hidden sm:block" />
          {t("friends.find.subtitleLine2")}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
        {receivedRequests.length > 0 && (
          <div className="bg-blue-50/50 rounded-3xl p-6 border border-blue-100 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              {t("friends.find.receivedRequests")}{" "}
              <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full">
                {receivedRequests.length}
              </span>
            </h2>
            <div className="space-y-3">
              {receivedRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white p-3 rounded-2xl border border-blue-100 shadow-sm flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200">
                      {req.sender?.profile_image_url ? (
                        <img
                          src={req.sender.profile_image_url}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-5 h-5 text-slate-300" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 text-xs">
                        {req.sender?.name || t("friends.find.unknownUser")}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {req.sender?.department || t("friends.find.fallbackSchool")}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAcceptRequest(req.id)}
                      disabled={!!processingId}
                      className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all disabled:opacity-50"
                    >
                      {processingId === req.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      onClick={() => handleRejectRequest(req.id)}
                      disabled={!!processingId}
                      className="p-2 bg-slate-50 text-slate-400 rounded-lg hover:bg-slate-100 transition-all"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {sentRequests.length > 0 && (
          <div className="bg-slate-50/50 rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              {t("friends.find.sentRequests")}{" "}
              <span className="bg-slate-400 text-white text-xs px-2 py-0.5 rounded-full">
                {sentRequests.length}
              </span>
            </h2>
            <div className="space-y-3">
              {sentRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white p-3 rounded-2xl border border-blue-100 shadow-sm flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200">
                      {req.receiver?.profile_image_url ? (
                        <img
                          src={req.receiver.profile_image_url}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-5 h-5 text-slate-300" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 text-xs">
                        {req.receiver?.name || t("friends.find.unknownUser")}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {req.receiver?.department || t("friends.find.fallbackSchool")}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleCancelRequest(req.id)}
                    disabled={!!processingId}
                    className="px-3 py-1.5 bg-slate-100 text-slate-500 rounded-lg hover:bg-slate-200 transition-all text-xs font-bold"
                  >
                    {t("friends.find.cancel")}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-8 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm">
          <AlertCircle className="w-5 h-5" />
          <p>{error}</p>
        </div>
      )}

      <FilterBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedNationality={selectedNationality}
        setSelectedNationality={setSelectedNationality}
        selectedDepartment={selectedDepartment}
        setSelectedDepartment={setSelectedDepartment}
        selectedStudentId={selectedStudentId}
        setSelectedStudentId={setSelectedStudentId}
        nationalities={nationalitiesList}
        departments={departments}
        studentIds={studentIds}
        onReset={handleResetFilters}
      />

      {loadingUsers ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
          <p className="text-slate-500 font-medium">
            {t("friends.find.loadingUsers")}
          </p>
        </div>
      ) : filteredUsers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filteredUsers.map((u) => (
            <FriendCard
              key={u.id}
              user={u}
              status={getRelationshipStatus(u.id)}
              onAction={fetchData}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-24 bg-white rounded-[3rem] border border-slate-100 shadow-sm">
          <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
            <User className="w-10 h-10 text-slate-200" />
          </div>
          <p className="text-slate-500 font-bold text-lg">
            {t("friends.find.noResults")}
          </p>
          {(searchQuery ||
            selectedNationality ||
            selectedDepartment ||
            selectedStudentId) && (
            <button
              onClick={handleResetFilters}
              className="mt-4 text-blue-600 font-bold hover:underline"
            >
              {t("friends.find.resetFilters")}
            </button>
          )}
        </div>
      )}

      <div className="mt-16 flex justify-center">
        <button
          onClick={fetchData}
          className="px-10 py-4 bg-white border border-slate-200 text-slate-600 rounded-2xl font-bold text-sm hover:bg-slate-50 shadow-sm transition-all active:scale-95"
        >
          {t("friends.find.refresh")}
        </button>
      </div>
    </div>
  );
};

export default FindFriendsPage;
