import { useState } from "react";
import { CalendarDays } from "lucide-react";
import ScheduleChatbot from "./ScheduleChatbot";

export default function ScheduleChatbotButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-[120] sm:bottom-6 sm:right-6">
      {isOpen && <ScheduleChatbot onClose={() => setIsOpen(false)} />}

      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-white text-blue-600 shadow-xl shadow-blue-200/40 transition hover:-translate-y-0.5 hover:shadow-2xl active:scale-95"
        title="일정 확인"
        aria-label="일정 확인"
      >
        <CalendarDays className="h-7 w-7" />
      </button>
    </div>
  );
}
