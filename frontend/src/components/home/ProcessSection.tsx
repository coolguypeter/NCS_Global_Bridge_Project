import React from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

const steps = [
  {
    labelKey: "home.process.steps.signup",
    description: "학교 이메일로 간단하게 가입하세요.",
  },
  {
    labelKey: "home.process.steps.profile",
    description: "관심사와 언어를 등록하세요.",
  },
  {
    labelKey: "home.process.steps.findFriends",
    description: "나와 맞는 친구를 찾아보세요.",
  },
  {
    labelKey: "home.process.steps.chat",
    description: "관심 있는 친구에게 말을 걸어보세요.",
  },
  {
    labelKey: "home.process.steps.meetup",
    description: "오프라인에서 자연스럽게 만납니다.",
  },
  {
    labelKey: "home.process.steps.exchange",
    description: "글로벌 네트워크를 만들어가요.",
  },
];

const ProcessSection: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <section
      className="-mt-px bg-white px-4 pb-24 pt-16 text-center sm:px-6 md:pb-32 md:pt-20"
      data-home-light-surface
    >
      <div className="mx-auto max-w-[860px]">
        <h2 className="text-[24px] font-semibold leading-[1.1] text-[#1d1d1f] md:text-[26px]">
          {t("home.process.title")}
        </h2>

        <div className="mt-16 grid gap-y-14 sm:grid-cols-3 sm:gap-x-12">
          {steps.map((step, index) => {
            const showConnector = index % 3 !== 2;

            return (
              <div key={step.labelKey} className="relative text-center">
                {showConnector && (
                  <span className="absolute left-[calc(50%+28px)] top-4 hidden h-px w-[calc(100%-56px)] bg-black/5 sm:block" />
                )}
                <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f7fb] text-[11px] font-semibold text-[#0066cc]">
                  {index + 1}
                </div>
                <h3 className="mt-5 text-[13px] font-semibold leading-tight text-[#1d1d1f]">
                  {t(step.labelKey)}
                </h3>
                <p className="mx-auto mt-2 max-w-[150px] text-[10px] leading-[1.5] text-[#7a7a7a]">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-20 border-t border-black/5 pt-12">
          <h3 className="text-[22px] font-semibold leading-tight text-[#1d1d1f]">
            {t("home.process.ctaTitle")}
          </h3>
          <p className="mt-3 text-[13px] leading-[1.45] text-[#7a7a7a]">
            {t("home.process.ctaDescription")}
          </p>
          <button
            type="button"
            onClick={() => navigate("/profile")}
            className="mt-6 min-h-9 rounded-full bg-[#0066cc] px-5 py-2 text-[12px] text-white transition-opacity hover:opacity-90 active:scale-95"
          >
            {t("home.process.ctaButton")}
          </button>
        </div>
      </div>
    </section>
  );
};

export default ProcessSection;
