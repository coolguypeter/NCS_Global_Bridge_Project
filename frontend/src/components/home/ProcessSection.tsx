import React from "react";
import { useTranslation } from "react-i18next";
import {
  UserPlus,
  UserCircle,
  Search,
  MessageSquare,
  Zap,
  Smile,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const steps = [
  { icon: UserPlus, labelKey: "home.process.steps.signup" },
  { icon: UserCircle, labelKey: "home.process.steps.profile" },
  { icon: Search, labelKey: "home.process.steps.findFriends" },
  { icon: MessageSquare, labelKey: "home.process.steps.chat" },
  { icon: Zap, labelKey: "home.process.steps.meetup" },
  { icon: Smile, labelKey: "home.process.steps.exchange" },
];

const ProcessSection: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <section className="py-24 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            {t("home.process.title")}
          </h2>
          <p className="text-gray-600">
            {t("home.process.description")}
          </p>
        </div>

        <div className="relative">
          {/* Connector Line (Desktop) */}
          <div className="hidden lg:block absolute top-1/2 left-0 w-full h-0.5 bg-blue-100 -translate-y-1/2"></div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8">
            {steps.map((step, index) => (
              <div
                key={index}
                className="relative flex flex-col items-center group"
              >
                <div className="w-16 h-16 rounded-full bg-white border-4 border-blue-50 flex items-center justify-center text-blue-600 mb-4 shadow-sm relative z-10 group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all duration-300">
                  <step.icon className="w-7 h-7" />
                </div>
                <div className="absolute -top-2 -right-2 bg-blue-100 text-blue-600 w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center border-2 border-white z-20">
                  {index + 1}
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {t(step.labelKey)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-20 bg-blue-600 rounded-3xl p-8 md:p-12 text-center text-white relative overflow-hidden">
          <div className="relative z-10">
            <h3 className="text-2xl md:text-3xl font-bold mb-4">
              {t("home.process.ctaTitle")}
            </h3>
            <p className="mb-8 opacity-90">
              {t("home.process.ctaDescription")}
            </p>
            <button
              onClick={() => navigate("/profile")}
              className="bg-white text-blue-600 hover:bg-gray-50 px-10 py-4 rounded-xl font-bold text-lg transition-colors shadow-lg shadow-blue-900/20"
            >
              {t("home.process.ctaButton")}
            </button>
          </div>
          {/* Decorative Pattern */}
          <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
            <div className="absolute top-0 left-0 w-32 h-32 bg-white rounded-full -translate-x-1/2 -translate-y-1/2"></div>
            <div className="absolute bottom-0 right-0 w-64 h-64 bg-white rounded-full translate-x-1/3 translate-y-1/3"></div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProcessSection;
