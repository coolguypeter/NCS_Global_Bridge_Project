import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Bot, CalendarDays, Loader2, Send, X } from "lucide-react";
import {
  askScheduleChatbot,
  type ScheduleChatbotMessage,
} from "../../services/scheduleChatbotService";

const suggestionKeys = ["all", "past", "today", "soccer"] as const;

function createMessageId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

type ScheduleChatbotProps = {
  onClose: () => void;
};

export default function ScheduleChatbot({ onClose }: ScheduleChatbotProps) {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<ScheduleChatbotMessage[]>(() => [
    {
      id: "starter",
      role: "assistant",
      content: t("chat.scheduleBot.starter"),
    },
  ]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const suggestions = suggestionKeys.map((key) => t(`chat.scheduleBot.suggestions.${key}`));

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const sendQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || isSending) return;

    const history = messages;
    const userMessage: ScheduleChatbotMessage = {
      id: createMessageId(),
      role: "user",
      content: question,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsSending(true);

    try {
      const answer = await askScheduleChatbot(question, history);
      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId(),
          role: "assistant",
          content: answer,
        },
      ]);
    } catch (error) {
      console.error("Failed to ask schedule chatbot:", error);
      const errorMessage =
        error instanceof Error && error.message.trim()
          ? error.message
          : t("chat.scheduleBot.error");
      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId(),
          role: "assistant",
          content: errorMessage,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendQuestion(input);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendQuestion(input);
    }
  };

  return (
    <section className="mb-3 flex h-[min(660px,calc(100dvh-120px))] w-[calc(100vw-32px)] max-w-[460px] flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl shadow-slate-300/40">
      <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-extrabold text-slate-900">
              {t("chat.scheduleBot.title")}
            </h2>
            <p className="truncate text-xs font-semibold text-slate-400">
              {t("chat.scheduleBot.subtitle")}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
          title={t("chat.scheduleBot.close")}
          aria-label={t("chat.scheduleBot.close")}
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 px-4 py-4">
        {messages.map((message) => {
          const isUser = message.role === "user";
          return (
            <div
              key={message.id}
              className={`flex gap-2 ${isUser ? "justify-end" : "justify-start"}`}
            >
              {!isUser && (
                <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-blue-600">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[92%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-sm font-medium leading-6 [overflow-wrap:anywhere] ${
                  isUser
                    ? "bg-blue-600 text-white"
                    : "border border-slate-100 bg-white text-slate-700"
                }`}
              >
                {message.content}
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t("chat.scheduleBot.loading")}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t border-slate-100 bg-white p-3">
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => void sendQuestion(suggestion)}
              disabled={isSending}
              className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {suggestion}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder={t("chat.scheduleBot.placeholder")}
            className="max-h-28 min-h-11 flex-1 resize-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-50"
            disabled={isSending}
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-lg shadow-blue-100 transition hover:bg-blue-700 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:shadow-none"
            aria-label={t("chat.scheduleBot.send")}
            title={t("chat.scheduleBot.send")}
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </form>
      </div>
    </section>
  );
}
