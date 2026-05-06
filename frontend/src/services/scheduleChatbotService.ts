import { supabase } from "../lib/supabase";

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

export async function askScheduleChatbot(
  question: string,
  history: ScheduleChatbotMessage[] = [],
) {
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
    },
  );

  if (error) {
    throw new Error(error.message);
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  if (!data?.answer) {
    throw new Error("챗봇 답변을 받지 못했습니다.");
  }

  return data.answer;
}
