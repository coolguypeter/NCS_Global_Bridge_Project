import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays } from "lucide-react";

const ScheduleChatbot = lazy(() => import("./ScheduleChatbot"));

export default function ScheduleChatbotButton() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-[120] sm:bottom-6 sm:right-6">
      {isOpen && (
        <Suspense
          fallback={
            <div className="mb-3 h-[360px] w-[calc(100vw-32px)] max-w-[460px] rounded-lg border border-slate-200 bg-white shadow-2xl" />
          }
        >
          <ScheduleChatbot onClose={() => setIsOpen(false)} />
        </Suspense>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-white text-blue-600 shadow-xl shadow-blue-200/40 transition hover:-translate-y-0.5 hover:shadow-2xl active:scale-95"
        title={t("chat.scheduleBot.open")}
        aria-label={t("chat.scheduleBot.open")}
      >
        <CalendarDays className="h-7 w-7" />
      </button>
    </div>
  );
}
