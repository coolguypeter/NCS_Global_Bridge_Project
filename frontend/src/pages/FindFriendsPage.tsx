import React, { useEffect, useState, useCallback, useMemo } from "react";
import { User, Check, X, Loader2, AlertCircle } from "lucide-react";
import FilterBar from "../components/friends/FilterBar";
import FriendCard from "../components/friends/FriendCard";
import type { UserProfile } from "../types/user";
import type { FriendRequest } from "../types/friend";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import { friendService } from "../services/friendService";
import { DEPARTMENTS } from "../data/departments";
import { NATIONALITIES } from "../data/nationalities";
import { getCountryCode } from "../utils/countryFlags";

const formatStudentId = (studentId?: string | null): string => {
  if (!studentId) return "학번 미입력";

  const numericId = String(studentId).replace(/[^0-9]/g, "");

  if (numericId.length >= 4) {
    const year = numericId.slice(2, 4);
    return `${year}학번`;
  }

  return "학번 미입력";
};

const FindFriendsPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<any[]>([]);
  const [friendships, setFriendships] = useState<any[]>([]);

  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingRequests, setLoadingRequests] = useState(true);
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
          name: profile.name || profile.nickname || "Unknown",
          student_id: profile.student_id || "",
          department: profile.department || "학과 미지정",
          nationality: normalizedNationality,
          role: profile.role || "international",
          languages: profile.languages || profile.languages_spoken || [],
          interests: profile.interests || profile.favorite_activities || [],
          bio: profile.bio || "안녕하세요! 만나서 반가워요.",
          profile_image_url: profile.profile_image_url,
        };
      });

      setUsers(mappedUsers);
      setReceivedRequests(receivedRes);
      setSentRequests(sentRes);
      setFriendships(friendsRes);
    } catch (err: any) {
      console.error("[FindFriends] fetchData error:", err.message);
      setError("데이터를 불러오는 중 오류가 발생했습니다.");
    } finally {
      setLoadingUsers(false);
      setLoadingRequests(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      fetchData();
    }
  }, [fetchData, authLoading]);

  // 국적 목록 (nationalities.ts에서 가져온 공통 데이터)
  const nationalitiesList: { value: string; label: string }[] = NATIONALITIES;

  const departments = DEPARTMENTS;

  // 학번 드롭다운은 항상 18학번 ~ 26학번 고정
  const studentIds = useMemo(
    () => Array.from({ length: 9 }, (_, i) => `${18 + i}학번`),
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
        formatStudentId(u.student_id) === selectedStudentId;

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
        alert("친구 요청을 수락했습니다!");
        fetchData();
      } else {
        alert(res.message);
      }
    } catch (err: any) {
      alert("오류가 발생했습니다: " + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    if (processingId) return;
    if (!window.confirm("요청을 거절하시겠습니까?")) return;

    setProcessingId(requestId);
    try {
      await friendService.updateRequestStatus(requestId, "rejected");
      setReceivedRequests((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err: any) {
      alert("처리에 실패했습니다.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    if (processingId) return;
    if (!window.confirm("보낸 요청을 취소하시겠습니까?")) return;

    setProcessingId(requestId);
    try {
      await friendService.updateRequestStatus(requestId, "cancelled");
      setSentRequests((prev) => prev.filter((r) => r.id !== requestId));
    } catch (err: any) {
      alert("취소에 실패했습니다.");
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
          새로운 친구 찾기
        </h1>
        <p className="text-slate-500 max-w-2xl leading-relaxed font-medium">
          학교 안에서 나와 공통점이 있는 친구를 찾아보세요.{" "}
          <br className="hidden sm:block" />
          학과나 학번이 비슷한 친구에게 먼저 다가가보세요!
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
        {receivedRequests.length > 0 && (
          <div className="bg-blue-50/50 rounded-3xl p-6 border border-blue-100 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              받은 친구 요청{" "}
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
                        {req.sender?.name || "알 수 없는 사용자"}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {req.sender?.department || "Hanshin Univ."}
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
              보낸 친구 요청{" "}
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
                        {req.receiver?.name || "알 수 없는 사용자"}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {req.receiver?.department || "Hanshin Univ."}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleCancelRequest(req.id)}
                    disabled={!!processingId}
                    className="px-3 py-1.5 bg-slate-100 text-slate-500 rounded-lg hover:bg-slate-200 transition-all text-xs font-bold"
                  >
                    취소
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
            사용자 목록을 불러오는 중...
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
            검색 결과와 일치하는 사용자가 없습니다.
          </p>
          {(searchQuery ||
            selectedNationality ||
            selectedDepartment ||
            selectedStudentId) && (
            <button
              onClick={handleResetFilters}
              className="mt-4 text-blue-600 font-bold hover:underline"
            >
              필터 초기화하기
            </button>
          )}
        </div>
      )}

      <div className="mt-16 flex justify-center">
        <button
          onClick={fetchData}
          className="px-10 py-4 bg-white border border-slate-200 text-slate-600 rounded-2xl font-bold text-sm hover:bg-slate-50 shadow-sm transition-all active:scale-95"
        >
          목록 새로고침
        </button>
      </div>
    </div>
  );
};

export default FindFriendsPage;
