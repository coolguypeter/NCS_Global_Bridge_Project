import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Search, Zap } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";

const clamp = (value: number, min: number, max: number) => {
  return Math.min(Math.max(value, min), max);
};

const getSlideStyle = (progress: number, index: number, total: number) => {
  const center = total === 1 ? 0 : index / (total - 1);
  const segment = total === 1 ? 1 : 1 / (total - 1);
  const offset = clamp((progress - center) / segment, -1, 1);
  const distance = Math.abs(offset);
  const translateX = -offset * 105;
  const scale = 1 - distance * 0.12;
  const opacity = clamp(1 - distance * 1.4, 0, 1);

  return {
    opacity,
    pointerEvents: distance < 0.45 ? "auto" : "none",
    transform: `translate3d(${translateX}vw, 0, 0) scale(${scale})`,
  } as const;
};

const AmbientMotion: React.FC<{ progress: number }> = ({ progress }) => {
  const { t } = useTranslation();
  const lineOffset = progress * 140;
  const chipOffset = progress * 70;
  const floatingChips = [
    {
      key: "korean",
      className: "left-[5%] top-[17%] md:block",
      speed: 1,
    },
    {
      key: "english",
      className: "right-[22%] top-[16%] lg:block",
      speed: -0.5,
    },
    {
      key: "vietnamese",
      className: "left-[24%] top-[28%] lg:block",
      speed: 0.55,
    },
    {
      key: "uzbek",
      className: "right-[29%] top-[26%] lg:block",
      speed: -0.45,
    },
    {
      key: "cafeMeetup",
      className: "right-[7%] top-[35%] md:block",
      speed: -1,
    },
    {
      key: "studyCircle",
      className: "bottom-[14%] left-[16%] lg:block",
      speed: 0.5,
    },
    {
      key: "conversationPractice",
      className: "left-[9%] top-[62%] lg:block",
      speed: 0.75,
    },
    {
      key: "lunchMate",
      className: "right-[14%] bottom-[22%] lg:block",
      speed: -0.65,
    },
    {
      key: "time1730",
      className: "right-[31%] top-[58%] xl:block",
      speed: -0.35,
    },
  ];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        className="absolute left-[-12%] top-[18%] h-px w-[124%] bg-white/10"
        style={{ transform: `translateX(${-lineOffset}px) rotate(-8deg)` }}
      />
      <div
        className="absolute left-[-10%] top-[56%] h-px w-[120%] bg-white/10"
        style={{ transform: `translateX(${lineOffset * 0.6}px) rotate(7deg)` }}
      />
      <div
        className="absolute left-[18%] top-0 h-full w-px bg-white/5"
        style={{ transform: `translateX(${lineOffset * 0.18}px)` }}
      />
      <div
        className="absolute right-[16%] top-0 h-full w-px bg-white/5"
        style={{ transform: `translateX(${-lineOffset * 0.16}px)` }}
      />
      {floatingChips.map((chip, index) => (
        <div
          key={chip.key}
          className={`absolute hidden rounded-full border border-white/10 bg-white/[0.12] px-4 py-2 text-[11px] font-semibold text-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-sm ${chip.className}`}
          style={{
            transform: `translate3d(${chipOffset * chip.speed}px, ${
              Math.sin(progress * Math.PI * 2 + index) * 5
            }px, 0)`,
          }}
        >
          {t(`home.featureDecor.chips.${chip.key}`)}
        </div>
      ))}
    </div>
  );
};

const FriendDiscoveryAtmosphere: React.FC = () => {
  const { t } = useTranslation();
  const matchChips = [
    {
      key: "korean",
      className: "left-[2%] top-[18%]",
    },
    {
      key: "english",
      className: "right-[8%] top-[13%]",
    },
    {
      key: "vietnamese",
      className: "left-[24%] top-[7%]",
    },
    {
      key: "uzbek",
      className: "right-[29%] bottom-[4%]",
    },
    {
      key: "conversationPractice",
      className: "left-[17%] top-[43%]",
    },
    {
      key: "cafe",
      className: "right-[18%] top-[48%]",
    },
    {
      key: "music",
      className: "left-[8%] bottom-[11%]",
    },
    {
      key: "soccer",
      className: "right-[5%] bottom-[14%]",
    },
    {
      key: "cultureExchange",
      className: "left-[40%] bottom-[5%]",
    },
  ];

  return (
    <div className="relative mx-auto mt-12 h-[260px] w-full max-w-[760px] sm:mt-14 sm:h-[300px]">
      <div className="absolute left-[8%] top-[35%] h-px w-[84%] rotate-[-7deg] bg-white/10" />
      <div className="absolute left-[13%] top-[67%] h-px w-[72%] rotate-[8deg] bg-white/10" />
      <div className="absolute left-1/2 top-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
      <div className="absolute left-1/2 top-1/2 h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.06]" />
      <div className="absolute left-1/2 top-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border border-white/10 bg-white/[0.09] px-5 py-3 text-[12px] font-semibold text-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-md">
        <Search className="h-4 w-4 text-[#2997ff]" />
        {t("home.featureDecor.connectionHub")}
      </div>
      {matchChips.map((chip) => (
        <div
          key={chip.key}
          className={`absolute rounded-full border border-white/10 bg-white/[0.12] px-4 py-2 text-[11px] font-semibold text-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-sm ${chip.className}`}
        >
          {t(`home.featureDecor.chips.${chip.key}`)}
        </div>
      ))}
    </div>
  );
};

type EasyMeetupLabels = {
  meetupCafe: string;
  recruitingFour: string;
  koreanEnglish: string;
};

const EasyMeetupVisual: React.FC<{
  label: string;
  labelMap: EasyMeetupLabels;
  targetPath: string;
}> = ({ label, labelMap, targetPath }) => {
  return (
    <div className="mx-auto mt-16 w-full max-w-[600px]">
      <div className="group relative flex h-[220px] items-center justify-center sm:h-[260px]">
        <div className="absolute left-8 top-7 hidden rounded-[14px] border border-white/10 bg-white/10 px-4 py-3 text-left text-white/80 backdrop-blur-md sm:block">
          <p className="text-[11px] font-semibold text-white">17:30</p>
          <p className="mt-1 text-[10px]">{labelMap.meetupCafe}</p>
        </div>
        <div className="absolute bottom-7 right-8 hidden rounded-[14px] border border-white/10 bg-white/10 px-4 py-3 text-left text-white/80 backdrop-blur-md sm:block">
          <p className="text-[11px] font-semibold text-white">
            {labelMap.recruitingFour}
          </p>
          <p className="mt-1 text-[10px]">{labelMap.koreanEnglish}</p>
        </div>
        <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 opacity-60 transition-transform duration-700 group-hover:scale-125" />
        <div className="absolute left-1/2 top-1/2 h-36 w-36 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10 opacity-40 transition-transform duration-700 group-hover:scale-110" />
        <Zap
          className="relative h-16 w-16 animate-pulse text-white/75"
          strokeWidth={1.8}
        />
      </div>

      <Link
        to={targetPath}
        aria-label={label}
        className="mt-2 inline-flex min-h-9 items-center justify-center rounded-full bg-[#0066cc] px-5 py-2 text-[12px] text-white transition-opacity hover:opacity-90 active:scale-95"
      >
        {label}
      </Link>
    </div>
  );
};

const LastingConnectionVisual: React.FC<{
  label: string;
  languageLab: string;
  studyCircle: string;
  targetPath: string;
}> = ({ label, languageLab, studyCircle, targetPath }) => {
  return (
    <div className="mt-10">
      <div className="mx-auto mb-8 hidden max-w-[420px] grid-cols-3 items-center gap-3 text-[11px] text-white/70 sm:grid">
        <span className="rounded-full border border-white/10 bg-white/10 px-3 py-2">
          {languageLab}
        </span>
        <span className="h-px bg-white/10" />
        <span className="rounded-full border border-white/10 bg-white/10 px-3 py-2">
          {studyCircle}
        </span>
      </div>
      <Link
        to={targetPath}
        className="inline-flex min-h-9 items-center justify-center rounded-full bg-[#0066cc] px-5 py-2 text-[12px] text-white transition-opacity hover:opacity-90 active:scale-95"
      >
        {label}
      </Link>
    </div>
  );
};

const FeatureCards: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frameId: number | null = null;

    const updateProgress = () => {
      const section = sectionRef.current;
      if (!section) return;

      const rect = section.getBoundingClientRect();
      const scrollableDistance = section.offsetHeight - window.innerHeight;
      const nextProgress =
        scrollableDistance <= 0 ? 0 : clamp(-rect.top / scrollableDistance, 0, 1);

      setProgress(nextProgress);
      frameId = null;
    };

    const requestUpdate = () => {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(updateProgress);
    };

    requestUpdate();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);

    return () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }

      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
    };
  }, []);

  const clubCtaLabel = t("home.featureCtas.clubs", {
    defaultValue: "소모임 둘러보기",
  });
  const meetupCtaLabel = t("home.featureCtas.meetupsDirect", {
    defaultValue: t("home.hero.ctaMeetups"),
  });
  const featureDecor = {
    meetupCafe: t("home.featureDecor.meetupCafe"),
    recruitingFour: t("home.featureDecor.recruitingFour"),
    koreanEnglish: t("home.featureDecor.koreanEnglish"),
    languageLab: t("home.featureDecor.chips.languageLab"),
    studyCircle: t("home.featureDecor.chips.studyCircle"),
  };
  const meetupTargetPath = user ? "/meetups" : "/login";
  const clubTargetPath = user ? "/clubs" : "/login";

  const slides = [
    {
      title: t("home.features.friendMatch.title"),
      description: t("home.features.friendMatch.description"),
      content: <FriendDiscoveryAtmosphere />,
    },
    {
      title: t("home.features.easyMeetup.title"),
      description: t("home.features.easyMeetup.description"),
      content: (
        <EasyMeetupVisual
          label={meetupCtaLabel}
          labelMap={featureDecor}
          targetPath={meetupTargetPath}
        />
      ),
    },
    {
      title: t("home.features.lastingConnection.title"),
      description: t("home.features.lastingConnection.description"),
      content: (
        <LastingConnectionVisual
          label={clubCtaLabel}
          languageLab={featureDecor.languageLab}
          studyCircle={featureDecor.studyCircle}
          targetPath={clubTargetPath}
        />
      ),
    },
  ];

  return (
    <section
      ref={sectionRef}
      className="relative h-[390vh] bg-[#111113]"
      data-home-dark-surface
    >
      <div className="sticky top-0 h-screen overflow-hidden bg-[#111113]">
        <AmbientMotion progress={progress} />
        {slides.map((slide, index) => {
          const slideStyle = getSlideStyle(progress, index, slides.length);
          const isActive = slideStyle.pointerEvents === "auto";

          return (
            <section
              key={slide.title}
              aria-hidden={!isActive}
              className="absolute inset-0 flex items-center justify-center px-4 py-20 text-center will-change-transform sm:px-6"
              style={slideStyle}
            >
              <div className="mx-auto w-full max-w-[860px]">
                <h2 className="text-[24px] font-semibold leading-[1.1] text-white md:text-[26px]">
                  {slide.title}
                </h2>
                <p className="mx-auto mt-2 max-w-[420px] text-[15px] leading-[1.35] text-white/70">
                  {slide.description}
                </p>
                {slide.content}
              </div>
            </section>
          );
        })}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[34vh] bg-gradient-to-b from-transparent via-white/45 to-white"
          style={{ opacity: clamp((progress - 0.82) / 0.18, 0, 1) }}
        />
      </div>
    </section>
  );
};

export default FeatureCards;
