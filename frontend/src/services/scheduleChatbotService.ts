import { supabase } from "../lib/supabase";
import { getCurrentSessionUser } from "./authSession";

export type ScheduleChatbotRole = "user" | "assistant";

export type ScheduleChatbotMessage = {
  id: string;
  role: ScheduleChatbotRole;
  content: string;
};

type ScheduleChatbotResponse = {
  answer?: string;
  error?: string;
};

async function getFunctionErrorMessage(error: unknown) {
  const response = (error as { context?: Response })?.context;

  if (response && typeof response.clone === "function") {
    try {
      const body = await response.clone().json();
      if (typeof body?.error === "string" && body.error.trim()) {
        return body.error;
      }
    } catch {
      try {
        const text = await response.clone().text();
        if (text.trim()) return text;
      } catch {
        // Fall through to the generic Error message below.
      }
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return "챗봇 답변을 받지 못했습니다.";
}

export async function askScheduleChatbot(
  question: string,
  history: ScheduleChatbotMessage[] = [],
) {
  const user = await getCurrentSessionUser();

  if (!user) {
    throw new Error("로그인 후 챗봇을 사용할 수 있습니다.");
  }

  const compactHistory = history
    .filter((item) => item.content.trim())
    .slice(-4)
    .map((item) => ({
      role: item.role,
      content: item.content,
    }));

  const { data, error } = await supabase.functions.invoke<ScheduleChatbotResponse>(
    "chatbot",
    {
      body: {
        question,
        history: compactHistory,
      },
      timeout: 35_000,
    },
  );

  if (error) {
    throw new Error(await getFunctionErrorMessage(error));
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  if (!data?.answer) {
    throw new Error("챗봇 답변을 받지 못했습니다.");
  }

  return data.answer;
}
