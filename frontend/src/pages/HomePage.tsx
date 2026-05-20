import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUp } from "lucide-react";
import HeroSection from "../components/home/HeroSection";
import FeatureCards from "../components/home/FeatureCards";
import ProcessSection from "../components/home/ProcessSection";

const BackToTopButton: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const updateVisibility = () => {
      setIsVisible(window.scrollY > window.innerHeight * 1.6);
    };

    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    window.addEventListener("resize", updateVisibility);

    return () => {
      window.removeEventListener("scroll", updateVisibility);
      window.removeEventListener("resize", updateVisibility);
    };
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`fixed bottom-5 left-1/2 z-[110] inline-flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/20 bg-[#1d1d1f]/90 px-4 py-2 text-[12px] font-semibold text-white shadow-[0_12px_32px_rgba(0,0,0,0.22)] backdrop-blur-md transition-all duration-300 active:scale-95 ${
        isVisible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-4 opacity-0"
      }`}
      aria-label="맨 위로 이동"
    >
      <ArrowUp className="h-4 w-4" />
      맨 위로
    </button>
  );
};

const HomePage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col bg-white text-[#1d1d1f]">
      <HeroSection />
      <FeatureCards />
      <ProcessSection />

      <section className="bg-[#f5f5f7] px-4 py-24 text-center sm:px-6 md:py-40">
        <div className="mx-auto max-w-[820px]">
          <p className="mb-5 text-[14px] font-semibold uppercase text-[#7a7a7a]">
            {t("home.community.title")}
          </p>
          <blockquote className="text-[28px] font-semibold leading-[1.18] text-[#1d1d1f] md:text-[40px] md:leading-[1.1]">
            {t("home.community.testimonial")}
          </blockquote>
        </div>
      </section>

      <BackToTopButton />
    </div>
  );
};

export default HomePage;
