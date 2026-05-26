const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type ChatbotRequest = {
  question?: string;
  history?: ChatHistoryItem[];
};

type ChatHistoryItem = {
  role: "user" | "assistant";
  content: string;
};

type ChatRoom = {
  id: string;
  type?: string | null;
  title?: string | null;
};

type ChatParticipant = {
  room_id: string;
  user_id: string;
};

type ChatMessage = {
  room_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

type MeetupRow = {
  chat_room_id: string;
  host_id?: string | null;
  title?: string | null;
  purpose?: string | null;
  language?: string | null;
  meeting_at?: string | null;
  location?: string | null;
  description?: string | null;
};

type ClubRow = {
  chat_room_id: string;
  owner_id?: string | null;
  name?: string | null;
  description?: string | null;
  category?: string | null;
  language?: string | null;
  status?: string | null;
};

type PublicProfile = {
  id: string;
  name?: string | null;
  nickname?: string | null;
};

type RoomMessagesResult = {
  roomId: string;
  messages: ChatMessage[];
  failed: boolean;
};

type GeminiContent = {
  role: "user" | "model";
  parts: { text: string }[];
};

type GeminiGenerateResult = {
  text: string;
  finishReason?: string;
};

const NO_SCHEDULE_MESSAGE = "등록된 일정이 없습니다.";
const NO_SEARCH_RESULT_MESSAGE = "검색한 일정과 일치하는 결과가 없습니다.";
const PARTIAL_LOAD_MESSAGE = "일부 일정을 불러오지 못했습니다.";
const SCHEDULE_ONLY_MESSAGE = "일정 관련 질문만 답변할 수 있습니다.";
const FALLBACK_ANSWER_PREFIX =
  "AI 답변 생성이 지연되어 조회된 일정 후보를 먼저 보여드립니다.";
const GEMINI_TIMEOUT_MS = 12_000;
const GEMINI_PROMPT_CHAR_LIMIT = 16_000;
const GEMINI_MAX_OUTPUT_TOKENS = 1536;
const MAX_TARGET_ROOMS = 16;
const MESSAGE_LIMIT_FOR_SMALL_ROOM_SET = 220;
const MESSAGE_LIMIT_FOR_MEDIUM_ROOM_SET = 140;
const MESSAGE_LIMIT_FOR_LARGE_ROOM_SET = 80;
const SEOUL_TIME_ZONE = "Asia/Seoul";

const SCHEDULE_SYSTEM_PROMPT = `
너는 Hanshin Global Bridge의 "채팅방 일정 확인 챗봇"이다.
반드시 제공된 Supabase 데이터 안에서만 답변한다.
답변은 한국어로 한다.
공식 일정 하나만 출력하지 말고, 프롬프트에 제공되는 "일정 후보 목록"의 공식 일정 후보와 채팅 일정 후보를 모두 검토한다.
사용자가 전체 일정을 물으면 조건에 맞는 후보를 가능한 한 빠짐없이 출력한다.

[지원 기능]
1. 전체 일정 출력
- 사용자가 "전체 일정", "모든 일정", "일정 알려줘"처럼 물으면 제공된 모든 번개모임/소모임 채팅방에서 일정 후보를 찾아 출력한다.

2. 특정 요일별 출력
- 사용자가 "금일", "오늘", "월요일", "이번 주 토요일", "내일"처럼 날짜나 요일을 지정하면 해당 조건과 관련된 일정만 출력한다.
- 기준 날짜는 사용자 프롬프트에 제공되는 "기준 날짜"를 사용한다.
- "금일"은 반드시 "오늘"과 같은 뜻으로 해석한다.

3. 특정 채팅방 출력
- 사용자가 모임명/채팅방명을 언급하면 해당 채팅방의 일정만 출력한다.
- 채팅방 이름, 번개모임 제목, 소모임 이름, 채팅 내용의 맥락을 함께 보고 판단한다.

[일정 판단 규칙]
- 날짜, 요일, 상대 날짜, 시간, 장소, 모임 행동이 포함된 메시지를 일정 후보로 본다.
- 공식 번개모임 일정이 있으면 우선 참고하되, 채팅에서 취소/연기된 맥락이 있으면 그 맥락을 반영한다.
- 현재 사용자가 직접 제안하거나 만든 일정 후보는 반드시 출력한다.
- "못 가", "안 가", "불참", "참석 안", "안 돼", "취소", "미루자", "다시 잡자", "없던 걸로" 같은 거절/취소 표현은 일정 확정 근거로 쓰지 않는다.
- "못 가는 사람 있어?", "가능한 사람?"처럼 출석 여부를 묻는 질문은 개인의 거절 의사로 보지 않는다.
- 현재 사용자의 메시지는 "(나)"로 표시된다.
- 주최자는 공식 번개모임이면 host_id 사용자, 공식 소모임이면 owner_id 사용자, 채팅에서 나온 일정이면 일정을 제안한 메시지 작성자로 표시한다.
- 상태는 반드시 "승인", "거절", "대기" 중 하나로 표시한다.
- 현재 사용자가 만든 공식 일정이거나 현재 사용자가 직접 제안한 채팅 일정이면 상태를 "승인"으로 표시한다.
- 현재 사용자가 긍정 답변을 했으면 상태를 "승인"으로 표시한다.
- 현재 사용자가 거절/불참/불가능 답변을 했으면 상태를 "거절"로 표시한다.
- 현재 사용자의 관련 답변이 없으면 상태를 "대기"로 표시한다.
- 제공된 데이터에 없는 날짜, 시간, 장소, 참여자, 결정을 만들지 않는다.

[출력 규칙]
- 일정 하나는 반드시 아래 3줄 형식으로 출력한다.
- 일정 사이에는 빈 줄 하나를 둔다.
- 각 항목은 너무 길게 풀어 쓰지 말고 핵심만 간결하게 출력한다.
- 출력이 길어져도 마지막 일정까지 문장이 끊기지 않게 끝까지 완성한다.
- 출력 형식:
  일정: 요일과 시간이 포함된 일정, 장소: 장소 또는 미정
  채팅방: 채팅방 이름, 주최자: 주최자 이름
  상태: 승인|거절|대기
- 전체 일정이 없으면 정확히 "${NO_SCHEDULE_MESSAGE}"라고 답한다.
- 특정 요일/특정 채팅방 검색 결과가 없으면 정확히 "${NO_SEARCH_RESULT_MESSAGE}"라고 답한다.
- 일정과 무관한 질문이면 정확히 "${SCHEDULE_ONLY_MESSAGE}"라고 답한다.
`;

const genericRoomSearchTerms = new Set([
  "전체",
  "모든",
  "일정",
  "알려줘",
  "알려",
  "보여줘",
  "보여",
  "출력",
  "확인",
  "정리",
  "요일",
  "채팅방",
  "채팅",
  "모임",
  "소모임",
  "번개",
  "번개모임",
  "오늘",
  "금일",
  "내일",
  "모레",
  "이번",
  "다음",
  "이번주",
  "다음주",
  "주말",
  "월요일",
  "화요일",
  "수요일",
  "목요일",
  "금요일",
  "토요일",
  "일요일",
  "월",
  "화",
  "수",
  "목",
  "금",
  "토",
  "일",
]);

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function sanitizeForPrompt(value: string) {
  const withoutControlChars = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ");

  return Array.from(withoutControlChars)
    .filter((char) => {
      const code = char.charCodeAt(0);
      return !(char.length === 1 && code >= 0xd800 && code <= 0xdfff);
    })
    .join("");
}

async function supabaseGet<T>(
  path: string,
  params: Record<string, string>,
  authHeader: string,
) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const restKey = supabaseServiceRoleKey || supabaseAnonKey;

  if (!supabaseUrl || !restKey) {
    throw new Error("Supabase function environment is not configured");
  }

  const url = new URL(`${supabaseUrl}/rest/v1/${path}`);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));

  const response = await fetch(url, {
    headers: {
      apikey: restKey,
      Authorization: supabaseServiceRoleKey ? `Bearer ${supabaseServiceRoleKey}` : authHeader,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return (await response.json()) as T;
}

async function safeSupabaseGet<T>(
  path: string,
  params: Record<string, string>,
  authHeader: string,
  fallback: T,
) {
  try {
    return { data: await supabaseGet<T>(path, params, authHeader), failed: false };
  } catch (error) {
    console.error(`Failed to load ${path}`, error);
    return { data: fallback, failed: true };
  }
}

async function generateGeminiContent(
  apiKey: string,
  model: string,
  systemPrompt: string,
  contents: GeminiContent[],
): Promise<GeminiGenerateResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
  const safeContents = contents.map((content) => ({
    ...content,
    parts: content.parts.map((part) => ({ text: sanitizeForPrompt(part.text) })),
  }));

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: sanitizeForPrompt(systemPrompt) }],
        },
        contents: safeContents,
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS,
        },
      }),
    },
  ).finally(() => clearTimeout(timeoutId));

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data?.error?.message
        ? `Gemini API request failed (${response.status}): ${data.error.message}`
        : `Gemini API request failed (${response.status})`,
    );
  }

  const candidate = data?.candidates?.[0];
  const text =
    candidate?.content?.parts
      ?.map((part: { text?: string }) => part.text || "")
      .join("")
      .trim() || "";

  return {
    text,
    finishReason: candidate?.finishReason,
  };
}

function looksIncompleteScheduleAnswer(answer: string) {
  const trimmed = answer.trim();
  if (!trimmed) return false;
  if (
    trimmed === NO_SCHEDULE_MESSAGE ||
    trimmed === NO_SEARCH_RESULT_MESSAGE ||
    trimmed === SCHEDULE_ONLY_MESSAGE
  ) {
    return false;
  }

  const lastLine = trimmed.split("\n").filter(Boolean).at(-1)?.trim() || "";

  return (
    /(?:\/|:|,|및|장소:|채팅방:|주최자:|상태:)$/.test(lastLine) ||
    /\[[^\]]*$/.test(lastLine) ||
    /\([^)]*$/.test(lastLine)
  );
}

function mergeGeminiContinuation(currentAnswer: string, continuation: string) {
  const base = currentAnswer.trimEnd();
  const next = continuation.trim();
  if (!next) return base;

  const maxOverlapLength = Math.min(base.length, next.length, 1000);
  for (let length = maxOverlapLength; length > 0; length -= 1) {
    if (base.endsWith(next.slice(0, length))) {
      return `${base}${next.slice(length)}`.trim();
    }
  }

  if (/[/(:,]$/.test(base) || !next.startsWith("[")) {
    return `${base} ${next}`.trim();
  }

  return `${base}\n${next}`.trim();
}

function isEmptyAnswer(answer: string) {
  return (
    answer === NO_SCHEDULE_MESSAGE ||
    answer === NO_SEARCH_RESULT_MESSAGE ||
    answer === SCHEDULE_ONLY_MESSAGE
  );
}

function answerPayload(cleanAnswer: string, isPartial: boolean, extra: Record<string, unknown> = {}) {
  const answer =
    isPartial && cleanAnswer !== SCHEDULE_ONLY_MESSAGE
      ? `${PARTIAL_LOAD_MESSAGE}\n${cleanAnswer}`
      : cleanAnswer;

  return {
    answer,
    isEmpty: isEmptyAnswer(cleanAnswer),
    isPartial,
    ...extra,
  };
}

function truncateText(value: string, maxLength = 120) {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;

  return `${normalized.slice(0, maxLength - 1)}…`;
}

async function askGemini(
  apiKey: string,
  model: string,
  systemPrompt: string,
  prompt: string,
) {
  const promptText = sanitizeForPrompt(prompt).slice(0, GEMINI_PROMPT_CHAR_LIMIT);
  let result = await generateGeminiContent(apiKey, model, systemPrompt, [
    {
      role: "user",
      parts: [{ text: promptText }],
    },
  ]);
  let answer = result.text;

  for (
    let attempt = 0;
    attempt < 2 && answer && (result.finishReason === "MAX_TOKENS" || looksIncompleteScheduleAnswer(answer));
    attempt += 1
  ) {
    result = await generateGeminiContent(apiKey, model, systemPrompt, [
      {
        role: "user",
        parts: [{ text: promptText }],
      },
      {
        role: "model",
        parts: [{ text: answer }],
      },
      {
        role: "user",
        parts: [
          {
            text:
              "이전 답변이 중간에 끊겼습니다. 앞에서 이미 쓴 문장은 반복하지 말고 마지막 미완성 줄부터 자연스럽게 이어서 남은 일정까지 완성하세요. 마지막 문장은 반드시 완성된 형태로 끝내세요.",
          },
        ],
      },
    ]);
    answer = mergeGeminiContinuation(answer, result.text);
  }

  return answer.trim();
}

function getUserIdFromAuthHeader(authHeader: string) {
  try {
    const token = authHeader.replace(/^Bearer\s+/i, "");
    const payload = token.split(".")[1];
    if (!payload) return "";

    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const parsed = JSON.parse(atob(padded));
    return typeof parsed?.sub === "string" ? parsed.sub : "";
  } catch {
    return "";
  }
}

function toInList(values: string[]) {
  return `in.(${values.join(",")})`;
}

function normalizeText(value: string) {
  return value.toLowerCase().replace(/\s+/g, "");
}

function isScheduleQuestion(question: string) {
  const normalized = normalizeText(question);

  return /(일정|약속|모임|번개|소모임|채팅방|채팅|시간|날짜|언제|어디|장소|오늘|금일|내일|모레|이번주|다음주|주말|월요일|화요일|수요일|목요일|금요일|토요일|일요일|월욜|화욜|수욜|목욜|금욜|토욜|일욜|확정|미응답|거절|참석|참여|불참|만나|회의|연습|축구|농구|공부|밥|카페)/.test(
    normalized,
  );
}

function formatHistory(history: ChatHistoryItem[] = []) {
  return history
    .filter((item) => item.content?.trim())
    .slice(-4)
    .map((item) => `${item.role === "assistant" ? "챗봇" : "사용자"}: ${item.content}`)
    .join("\n");
}

function formatKoreanDateTime(value?: string | null) {
  if (!value) return "미정";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: SEOUL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function formatToday() {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: SEOUL_TIME_ZONE,
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(new Date());
}

function formatNow(value = new Date()) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: SEOUL_TIME_ZONE,
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(value);
}

function isPastDateTime(value?: string | null, referenceNow = new Date()) {
  if (!value) return false;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;

  return date.getTime() < referenceNow.getTime();
}

function shouldIncludePastSchedules(question: string) {
  const normalized = normalizeText(question);
  return /(지난|이전|과거|예전|완료|종료|지나간).*(일정|약속|모임)|((일정|약속|모임).*(지난|이전|과거|예전|완료|종료|지나간))/.test(
    normalized,
  );
}

function getSeoulDateParts(value: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: SEOUL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(value);
  const getPart = (type: string) => parts.find((part) => part.type === type)?.value || "";

  return {
    key: `${getPart("year")}-${getPart("month")}-${getPart("day")}`,
    weekday: getPart("weekday"),
  };
}

function addDays(value: Date, days: number) {
  return new Date(value.getTime() + days * 24 * 60 * 60 * 1000);
}

function createQuestionDateFilter(question: string, referenceNow: Date) {
  const normalized = normalizeText(question);
  const weekdayTerms: Array<{ regex: RegExp; weekdays: string[] }> = [
    { regex: /(월요일|월욜)/, weekdays: ["Mon"] },
    { regex: /(화요일|화욜)/, weekdays: ["Tue"] },
    { regex: /(수요일|수욜)/, weekdays: ["Wed"] },
    { regex: /(목요일|목욜)/, weekdays: ["Thu"] },
    { regex: /(금요일|금욜)/, weekdays: ["Fri"] },
    { regex: /(토요일|토욜)/, weekdays: ["Sat"] },
    { regex: /(일요일|일욜)/, weekdays: ["Sun"] },
    { regex: /주말/, weekdays: ["Sat", "Sun"] },
  ];

  const targetKeys: string[] = [];
  if (/(오늘|금일)/.test(normalized)) {
    targetKeys.push(getSeoulDateParts(referenceNow).key);
  }
  if (/내일/.test(normalized)) {
    targetKeys.push(getSeoulDateParts(addDays(referenceNow, 1)).key);
  }
  if (/모레/.test(normalized)) {
    targetKeys.push(getSeoulDateParts(addDays(referenceNow, 2)).key);
  }

  const targetWeekdays = weekdayTerms
    .filter((term) => term.regex.test(normalized))
    .flatMap((term) => term.weekdays);

  const hasDateFilter = targetKeys.length > 0 || targetWeekdays.length > 0;

  return {
    hasDateFilter,
    matches(value?: string | null) {
      if (!hasDateFilter) return true;
      if (!value) return false;

      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return false;

      const parts = getSeoulDateParts(date);
      return targetKeys.includes(parts.key) || targetWeekdays.includes(parts.weekday);
    },
    matchesMessage(message: ChatMessage) {
      if (!hasDateFilter) return true;
      const content = normalizeText(message.content);
      if (/(오늘|금일)/.test(normalized) && /(오늘|금일)/.test(content)) return true;
      if (/내일/.test(normalized) && /내일/.test(content)) return true;
      if (/모레/.test(normalized) && /모레/.test(content)) return true;
      if (targetWeekdays.some((weekday) => getSeoulDateParts(new Date(message.created_at)).weekday === weekday)) {
        return true;
      }

      return false;
    },
  };
}

function getRoomTitle(room: ChatRoom, meetups: MeetupRow[], clubs: ClubRow[]) {
  const meetup = meetups.find((item) => item.chat_room_id === room.id);
  const club = clubs.find((item) => item.chat_room_id === room.id);

  return meetup?.title || club?.name || room.title || "이름 없는 모임";
}

function createProfileNameMap(profiles: PublicProfile[]) {
  return new Map(
    profiles.map((profile) => [profile.id, profile.name || profile.nickname || "사용자"]),
  );
}

function getProfileName(profileMap: Map<string, string>, userId?: string | null) {
  if (!userId) return "미정";
  return profileMap.get(userId) || "사용자";
}

function getRoomOrganizerName(
  room: ChatRoom,
  meetups: MeetupRow[],
  clubs: ClubRow[],
  profileMap: Map<string, string>,
) {
  const meetup = meetups.find((item) => item.chat_room_id === room.id);
  const club = clubs.find((item) => item.chat_room_id === room.id);

  return getProfileName(profileMap, meetup?.host_id || club?.owner_id);
}

function groupParticipantsByRoom(participants: ChatParticipant[], profiles: PublicProfile[]) {
  const profileMap = createProfileNameMap(profiles);
  const grouped = new Map<string, string[]>();

  participants.forEach((participant) => {
    const names = grouped.get(participant.room_id) || [];
    names.push(profileMap.get(participant.user_id) || "사용자");
    grouped.set(participant.room_id, names);
  });

  return grouped;
}

function hasScheduleSignal(content: string) {
  return /(오늘|금일|내일|모레|이번\s*주|다음\s*주|주말|월요일|화요일|수요일|목요일|금요일|토요일|일요일|월욜|화욜|수욜|목욜|금욜|토욜|일욜|\d{1,2}\s*월|\d{1,2}\s*일|\d{1,2}\s*시|오전|오후|저녁|아침|점심|장소|에서|만나|회의|모임|연습|약속|출발|밥|카페|먹자|보자|잡자|갈래|어때|가시죠|가자|하자|보기로|할까요|합시다)/.test(
    content,
  );
}

function hasResponseSignal(content: string) {
  const normalized = normalizeText(content);
  return /(갈게|가겠습니다|참석|참여|가능|좋아|오케이|오케|ok|okay|ㅇㅋ|네|넵|응|확인|ㄱㄱ|콜|못가|못갈|안가|안갈|불참|참석안|참여안|안돼|안되|어려워|힘들어|취소|미루자|없던걸로)/i.test(
    normalized,
  );
}

function getRelevantMessages(messages: ChatMessage[]) {
  const sortedMessages = [...messages].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const recentMessages = sortedMessages.slice(-40);
  const scheduleMessages = sortedMessages.filter(
    (message) => hasScheduleSignal(message.content) || hasResponseSignal(message.content),
  );
  const uniqueMessages = new Map<string, ChatMessage>();

  [...scheduleMessages, ...recentMessages].forEach((message) => {
    uniqueMessages.set(`${message.created_at}-${message.sender_id}-${message.content}`, message);
  });

  return Array.from(uniqueMessages.values())
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .slice(-120);
}

function createRoomSearchTokens(question: string) {
  return question
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2)
    .filter((token) => !genericRoomSearchTerms.has(token));
}

function filterRoomsForQuestion(
  rooms: ChatRoom[],
  question: string,
  meetups: MeetupRow[],
  clubs: ClubRow[],
) {
  const tokens = createRoomSearchTokens(question);
  if (tokens.length === 0) return rooms;

  const matchedRooms = rooms.filter((room) => {
    const titleText = normalizeText(
      [
        getRoomTitle(room, meetups, clubs),
        meetups.find((item) => item.chat_room_id === room.id)?.purpose,
        clubs.find((item) => item.chat_room_id === room.id)?.category,
      ]
        .filter(Boolean)
        .join(" "),
    );

    return tokens.some((token) => titleText.includes(normalizeText(token)));
  });

  return matchedRooms.length > 0 ? matchedRooms : rooms;
}

async function loadMessagesByRoom(authHeader: string, rooms: ChatRoom[]) {
  const messageLimit =
    rooms.length > 10
      ? MESSAGE_LIMIT_FOR_LARGE_ROOM_SET
      : rooms.length > 5
        ? MESSAGE_LIMIT_FOR_MEDIUM_ROOM_SET
        : MESSAGE_LIMIT_FOR_SMALL_ROOM_SET;

  const results = await Promise.all(
    rooms.map(async (room): Promise<RoomMessagesResult> => {
      const result = await safeSupabaseGet<ChatMessage[]>(
        "messages",
        {
          room_id: `eq.${room.id}`,
          select: "room_id,content,created_at,sender_id",
          order: "created_at.desc",
          limit: String(messageLimit),
        },
        authHeader,
        [],
      );

      return {
        roomId: room.id,
        messages: result.data,
        failed: result.failed,
      };
    }),
  );

  const messagesByRoom = new Map<string, ChatMessage[]>();
  results.forEach((result) => {
    messagesByRoom.set(result.roomId, result.messages);
  });

  return {
    messagesByRoom,
    allMessages: results.flatMap((result) => result.messages),
    failed: results.some((result) => result.failed),
  };
}

function formatScheduleCandidateSummary(params: {
  rooms: ChatRoom[];
  meetups: MeetupRow[];
  clubs: ClubRow[];
  messagesByRoom: Map<string, ChatMessage[]>;
  profiles: PublicProfile[];
  currentUserId: string;
  includePastSchedules: boolean;
  referenceNow: Date;
}) {
  const profileMap = createProfileNameMap(params.profiles);
  const lines: string[] = [];

  params.rooms.forEach((room) => {
    const roomTitle = getRoomTitle(room, params.meetups, params.clubs);
    const meetup = params.meetups.find((item) => item.chat_room_id === room.id);
    const messages = params.messagesByRoom.get(room.id) || [];
    const roomOrganizer = getRoomOrganizerName(room, params.meetups, params.clubs, profileMap);

    const shouldShowOfficialSchedule =
      meetup &&
      (params.includePastSchedules || !isPastDateTime(meetup.meeting_at, params.referenceNow));

    if (shouldShowOfficialSchedule && (meetup.meeting_at || meetup.location)) {
      const statusHint = meetup.host_id && meetup.host_id === params.currentUserId ? "승인" : "대기";
      lines.push(
        `[${roomTitle}] 공식 일정 후보: ${formatKoreanDateTime(meetup.meeting_at)} / 장소: ${
          meetup.location || "미정"
        } / 주최자: ${roomOrganizer} / 상태 힌트: ${statusHint} / 설명: ${
          meetup.description || ""
        }`,
      );
    }

    getRelevantMessages(messages)
      .filter((message) => hasScheduleSignal(message.content) || hasResponseSignal(message.content))
      .forEach((message) => {
        const sender = getProfileName(profileMap, message.sender_id);
        const meLabel = message.sender_id === params.currentUserId ? " (나)" : "";
        const isScheduleCandidate = hasScheduleSignal(message.content);
        const isMyScheduleProposal = isScheduleCandidate && message.sender_id === params.currentUserId;
        const label = isScheduleCandidate
          ? isMyScheduleProposal
            ? "내가 제안한 일정 후보"
            : "채팅 일정 후보"
          : "상태 판단 참고 메시지";
        const statusHint = isMyScheduleProposal ? "승인" : isScheduleCandidate ? "대기" : "상태 판단 참고";
        lines.push(
          `[${roomTitle}] ${label}: [${formatKoreanDateTime(
            message.created_at,
          )}] 주최자: ${sender}${meLabel} / 상태 힌트: ${statusHint} / 내용: ${message.content}`,
        );
      });
  });

  return lines.length > 0
    ? lines.slice(-160).join("\n")
    : "일정 후보로 볼 만한 공식 일정 또는 채팅 메시지 없음";
}

function buildDeterministicScheduleAnswer(params: {
  question: string;
  rooms: ChatRoom[];
  meetups: MeetupRow[];
  clubs: ClubRow[];
  messagesByRoom: Map<string, ChatMessage[]>;
  profiles: PublicProfile[];
  currentUserId: string;
  includePastSchedules: boolean;
  referenceNow: Date;
}) {
  const profileMap = new Map(
    params.profiles.map((profile) => [profile.id, profile.nickname || "사용자"]),
  );
  const dateFilter = createQuestionDateFilter(params.question, params.referenceNow);
  const lines: string[] = [];

  params.rooms.forEach((room) => {
    const roomTitle = getRoomTitle(room, params.meetups, params.clubs);
    const meetup = params.meetups.find((item) => item.chat_room_id === room.id);
    const shouldShowOfficialSchedule =
      meetup &&
      dateFilter.matches(meetup.meeting_at) &&
      (params.includePastSchedules || !isPastDateTime(meetup.meeting_at, params.referenceNow));

    if (shouldShowOfficialSchedule && (meetup.meeting_at || meetup.location || meetup.description)) {
      const description = meetup.description ? ` / 설명: ${truncateText(meetup.description, 80)}` : "";
      lines.push(
        `[${roomTitle}] ${formatKoreanDateTime(meetup.meeting_at)} / 장소: ${
          meetup.location || "미정"
        } / 근거: 공식 번개모임 일정${description}`,
      );
    }

    getRelevantMessages(params.messagesByRoom.get(room.id) || [])
      .filter((message) => hasScheduleSignal(message.content) || hasResponseSignal(message.content))
      .filter((message) => dateFilter.matchesMessage(message))
      .forEach((message) => {
        const sender = profileMap.get(message.sender_id) || "사용자";
        const meLabel = message.sender_id === params.currentUserId ? " (나)" : "";
        lines.push(
          `[${roomTitle}] 채팅 후보 ${formatKoreanDateTime(message.created_at)} / 근거: ${sender}${meLabel}: ${truncateText(
            message.content,
          )}`,
        );
      });
  });

  const uniqueLines = Array.from(new Set(lines)).slice(-40);
  if (uniqueLines.length === 0) {
    return dateFilter.hasDateFilter ? NO_SEARCH_RESULT_MESSAGE : NO_SCHEDULE_MESSAGE;
  }

  return `${FALLBACK_ANSWER_PREFIX}\n${uniqueLines.join("\n")}`;
}

function formatRoomContext(params: {
  room: ChatRoom;
  meetups: MeetupRow[];
  clubs: ClubRow[];
  messages: ChatMessage[];
  profiles: PublicProfile[];
  participantNames: string[];
  currentUserId: string;
  includePastSchedules: boolean;
  referenceNow: Date;
}) {
  const { room, meetups, clubs, messages, profiles, participantNames, currentUserId } = params;
  const roomTitle = getRoomTitle(room, meetups, clubs);
  const meetup = meetups.find((item) => item.chat_room_id === room.id);
  const club = clubs.find((item) => item.chat_room_id === room.id);
  const profileMap = createProfileNameMap(profiles);
  const roomOrganizer = getRoomOrganizerName(room, meetups, clubs, profileMap);
  const shouldShowOfficialSchedule =
    meetup &&
    (params.includePastSchedules || !isPastDateTime(meetup.meeting_at, params.referenceNow));

  const metadata = meetup
    ? [
        "종류: 번개모임",
        `모임명: ${roomTitle}`,
        `주최자: ${roomOrganizer}`,
        `현재 사용자 생성 여부: ${meetup.host_id === currentUserId ? "예" : "아니오"}`,
        `공식 일정: ${
          shouldShowOfficialSchedule
            ? formatKoreanDateTime(meetup.meeting_at)
            : "지난 일정이라 기본 조회 제외"
        }`,
        `공식 장소: ${shouldShowOfficialSchedule ? meetup.location || "미정" : "지난 일정이라 기본 조회 제외"}`,
        `목적: ${meetup.purpose || "미정"}`,
        `언어: ${meetup.language || "미정"}`,
        `설명: ${meetup.description || ""}`,
      ].join("\n")
    : [
        "종류: 소모임",
        `모임명: ${roomTitle}`,
        `주최자: ${roomOrganizer}`,
        `현재 사용자 생성 여부: ${club?.owner_id === currentUserId ? "예" : "아니오"}`,
        `분류: ${club?.category || "미정"}`,
        `언어: ${club?.language || "미정"}`,
        `상태: ${club?.status || "미정"}`,
        `설명: ${club?.description || ""}`,
      ].join("\n");

  const relevantMessages = getRelevantMessages(messages);
  const chatText =
    relevantMessages
      .map((message) => {
        const sender = getProfileName(profileMap, message.sender_id);
        const meLabel = message.sender_id === currentUserId ? " (나)" : "";
        const markers: string[] = [];
        if (hasScheduleSignal(message.content)) {
          markers.push(message.sender_id === currentUserId ? "내가 제안한 일정 후보" : "일정 후보");
        }
        if (hasResponseSignal(message.content)) {
          markers.push("상태 판단 참고");
        }
        const markerText = markers.length > 0 ? ` [${markers.join(", ")}]` : "";
        return `[${formatKoreanDateTime(
          message.created_at,
        )}] ${sender}${meLabel}${markerText}: ${message.content}`;
      })
      .join("\n") || "일정 판단에 참고할 최근 채팅 메시지 없음";

  return `
채팅방 ID: ${room.id}
${metadata}
참여자: ${participantNames.join(", ") || "확인 불가"}
일정 관련 메시지와 최근 대화:
${chatText}
`;
}

function buildGeminiPrompt(params: {
  question: string;
  history?: ChatHistoryItem[];
  rooms: ChatRoom[];
  meetups: MeetupRow[];
  clubs: ClubRow[];
  messagesByRoom: Map<string, ChatMessage[]>;
  profiles: PublicProfile[];
  participantNamesByRoom: Map<string, string[]>;
  currentUserId: string;
  isPartial: boolean;
  includePastSchedules: boolean;
  referenceNow: Date;
}) {
  const scheduleCandidateSummary = formatScheduleCandidateSummary({
    rooms: params.rooms,
    meetups: params.meetups,
    clubs: params.clubs,
    messagesByRoom: params.messagesByRoom,
    profiles: params.profiles,
    currentUserId: params.currentUserId,
    includePastSchedules: params.includePastSchedules,
    referenceNow: params.referenceNow,
  });
  const roomContexts = params.rooms
    .map((room) =>
      formatRoomContext({
        room,
        meetups: params.meetups,
        clubs: params.clubs,
        messages: params.messagesByRoom.get(room.id) || [],
        profiles: params.profiles,
        participantNames: params.participantNamesByRoom.get(room.id) || [],
        currentUserId: params.currentUserId,
        includePastSchedules: params.includePastSchedules,
        referenceNow: params.referenceNow,
      }),
    )
    .join("\n---\n");

  return `
기준 날짜: ${formatToday()}
기준 현재 시각: ${formatNow(params.referenceNow)}
지난 일정 포함 여부: ${params.includePastSchedules ? "포함" : "미포함"}

사용자 질문:
${params.question}

질문 해석 보조:
- "금일"은 "오늘"과 동일하다.
- 지난 일정 포함 여부가 "미포함"이면 기준 현재 시각보다 이전인 일정은 출력하지 않는다.
- 지난 일정 포함 여부가 "포함"이면 기준 현재 시각보다 이전인 일정도 함께 출력한다.
- "내가 제안한 일정 후보"는 현재 사용자가 만든 일정이므로 출력 대상이며 상태는 "승인"이다.
- "상태 판단 참고 메시지"는 일정 자체가 아니라 승인/거절/대기 상태 판단 근거로만 사용한다.
- 출력 상태 표기는 반드시 승인, 거절, 대기 중 하나만 사용한다.

현재 사용자:
${params.currentUserId || "확인 불가"}이며, 채팅 메시지에서는 "(나)"로 표시된다.

이전 챗봇 대화:
${formatHistory(params.history) || "없음"}

데이터 조회 상태:
${params.isPartial ? PARTIAL_LOAD_MESSAGE : "정상"}

분석 대상 채팅방 수: ${params.rooms.length}

일정 후보 목록:
${scheduleCandidateSummary}

채팅방 데이터:
${roomContexts}

위 데이터만 근거로 답변해라.
`;
}

async function getJoinedRooms(authHeader: string, currentUserId: string) {
  if (currentUserId) {
    const participationsResult = await safeSupabaseGet<ChatParticipant[]>(
      "chat_participants",
      {
        user_id: `eq.${currentUserId}`,
        select: "room_id,user_id",
      },
      authHeader,
      [],
    );

    const roomIds = Array.from(new Set(participationsResult.data.map((item) => item.room_id)));
    if (roomIds.length > 0) {
      const roomsResult = await safeSupabaseGet<ChatRoom[]>(
        "chat_rooms",
        {
          id: toInList(roomIds),
          select: "id,type,title",
          order: "updated_at.desc",
        },
        authHeader,
        [],
      );

      return {
        rooms: roomsResult.data,
        isPartial: participationsResult.failed || roomsResult.failed,
      };
    }
  }

  return { rooms: [] as ChatRoom[], isPartial: false };
}

function getGroupRooms(rooms: ChatRoom[], meetups: MeetupRow[], clubs: ClubRow[]) {
  const meetupRoomIds = new Set(meetups.map((item) => item.chat_room_id));
  const clubRoomIds = new Set(clubs.map((item) => item.chat_room_id));

  return rooms.filter(
    (room) =>
      room.type === "meetup" ||
      room.type === "club" ||
      meetupRoomIds.has(room.id) ||
      clubRoomIds.has(room.id),
  );
}

function limitTargetRooms(rooms: ChatRoom[], question: string) {
  const normalized = normalizeText(question);
  const asksForAll = /(전체|모든|다|전부)/.test(normalized);

  if (asksForAll || rooms.length <= MAX_TARGET_ROOMS) {
    return { rooms, isLimited: false };
  }

  return {
    rooms: rooms.slice(0, MAX_TARGET_ROOMS),
    isLimited: true,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const authHeader = req.headers.get("Authorization");
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  const model = Deno.env.get("GEMINI_MODEL") || "gemini-2.5-flash";

  if (!authHeader) {
    return jsonResponse({ error: "로그인이 필요합니다." }, 401);
  }

  try {
    const body = (await req.json()) as ChatbotRequest;
    const question = body.question?.trim();

    if (!question) {
      return jsonResponse({ error: "질문을 입력해 주세요." }, 400);
    }

    if (!isScheduleQuestion(question)) {
      return jsonResponse({ answer: SCHEDULE_ONLY_MESSAGE, isEmpty: true });
    }

    const currentUserId = getUserIdFromAuthHeader(authHeader);
    if (!currentUserId) {
      return jsonResponse({ error: "로그인이 필요합니다." }, 401);
    }

    const { rooms, isPartial: roomsPartial } = await getJoinedRooms(authHeader, currentUserId);

    if (rooms.length === 0) {
      return jsonResponse({ answer: NO_SCHEDULE_MESSAGE, isEmpty: true });
    }

    const roomIds = rooms.map((room) => room.id);
    const [meetupsResult, clubsResult, participantsResult] = await Promise.all([
      safeSupabaseGet<MeetupRow[]>(
        "meetups",
        {
          chat_room_id: toInList(roomIds),
          select: "chat_room_id,host_id,title,purpose,language,meeting_at,location,description",
        },
        authHeader,
        [],
      ),
      safeSupabaseGet<ClubRow[]>(
        "clubs",
        {
          chat_room_id: toInList(roomIds),
          select: "chat_room_id,owner_id,name,description,category,language,status",
        },
        authHeader,
        [],
      ),
      safeSupabaseGet<ChatParticipant[]>(
        "chat_participants",
        {
          room_id: toInList(roomIds),
          select: "room_id,user_id",
        },
        authHeader,
        [],
      ),
    ]);

    const meetups = meetupsResult.data;
    const clubs = clubsResult.data;
    const groupRooms = getGroupRooms(rooms, meetups, clubs);

    if (groupRooms.length === 0) {
      return jsonResponse({ answer: NO_SCHEDULE_MESSAGE, isEmpty: true });
    }

    const matchedRooms = filterRoomsForQuestion(groupRooms, question, meetups, clubs);
    const limitedTargetRooms = limitTargetRooms(matchedRooms, question);
    const targetRooms = limitedTargetRooms.rooms;
    const messagesResult = await loadMessagesByRoom(authHeader, targetRooms);
    const allMessages = messagesResult.allMessages;
    const participants = participantsResult.data;
    const isPartial =
      roomsPartial ||
      meetupsResult.failed ||
      clubsResult.failed ||
      participantsResult.failed ||
      messagesResult.failed ||
      limitedTargetRooms.isLimited;

    const profileIds = Array.from(
      new Set([
        ...allMessages.map((message) => message.sender_id),
        ...participants.map((participant) => participant.user_id),
        ...meetups.map((meetup) => meetup.host_id).filter((id): id is string => Boolean(id)),
        ...clubs.map((club) => club.owner_id).filter((id): id is string => Boolean(id)),
      ]),
    ).slice(0, 160);
    const profilesResult =
      profileIds.length > 0
        ? await safeSupabaseGet<PublicProfile[]>(
            "public_profiles",
            {
              id: toInList(profileIds),
              select: "id,name",
            },
            authHeader,
            [],
          )
        : { data: [] as PublicProfile[], failed: false };
    const profiles = profilesResult.data;
    const finalIsPartial = isPartial || profilesResult.failed;

    const referenceNow = new Date();
    const includePastSchedules = shouldIncludePastSchedules(question);
    const fallbackAnswer = buildDeterministicScheduleAnswer({
      question,
      rooms: targetRooms,
      meetups,
      clubs,
      messagesByRoom: messagesResult.messagesByRoom,
      profiles,
      currentUserId,
      includePastSchedules,
      referenceNow,
    });

    if (!apiKey) {
      console.error("GEMINI_API_KEY is not configured. Returning deterministic schedule fallback.");
      return jsonResponse(answerPayload(fallbackAnswer, finalIsPartial, { isFallback: true }));
    }

    const prompt = buildGeminiPrompt({
      question,
      history: body.history,
      rooms: targetRooms,
      meetups,
      clubs,
      messagesByRoom: messagesResult.messagesByRoom,
      profiles,
      participantNamesByRoom: groupParticipantsByRoom(participants, profiles),
      currentUserId,
      isPartial: finalIsPartial,
      includePastSchedules,
      referenceNow,
    });

    try {
      const geminiAnswer = await askGemini(apiKey, model, SCHEDULE_SYSTEM_PROMPT, prompt);
      return jsonResponse(answerPayload(geminiAnswer || NO_SCHEDULE_MESSAGE, finalIsPartial));
    } catch (geminiError) {
      console.error("Gemini schedule chatbot failed. Returning deterministic fallback.", geminiError);
      return jsonResponse(answerPayload(fallbackAnswer, finalIsPartial, { isFallback: true }));
    }
  } catch (error) {
    console.error(error);
    return jsonResponse({ error: "일정을 불러오지 못했습니다.\n다시 한번 시도해주세요." }, 500);
  }
});
