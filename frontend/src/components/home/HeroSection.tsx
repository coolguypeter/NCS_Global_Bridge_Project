import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

const HeroSection: React.FC = () => {
  const { user } = useAuth();

  return (
    <section className="overflow-hidden bg-white text-center">
      <div className="mx-auto flex min-h-[calc(100vh-80px)] max-w-[760px] flex-col items-center justify-center px-4 pb-16 pt-16 sm:px-6 md:pt-20">
        <h1 className="mx-auto max-w-[720px] text-[36px] font-semibold leading-[1.02] tracking-[0] text-[#1d1d1f] sm:text-[48px] md:text-[64px]">
          HANSHIN GLOBAL BRIDGE
        </h1>

        <p className="mx-auto mt-5 max-w-[620px] text-[15px] leading-[1.45] text-[#1d1d1f] sm:text-[17px]">
          자연스럽게 친구가 되고 교류할 수 있는 우리만의 공간입니다.
        </p>

        {!user && (
          <Link
            to="/signup"
            className="mt-7 inline-flex min-h-10 items-center justify-center rounded-full bg-[#0066cc] px-6 py-2.5 text-[14px] font-normal text-white transition-opacity hover:opacity-90 active:scale-95"
          >
            시작하기
          </Link>
        )}
      </div>

      <div className="relative h-[70vh] bg-[#111113]" data-home-dark-surface>
        <div className="absolute inset-x-0 top-0 h-[44vh] bg-gradient-to-b from-white via-white/80 via-35% to-[#111113]" />
        <div
          aria-hidden="true"
          className="absolute bottom-[30%] left-[-10%] h-px w-[120%] rotate-[-7deg] bg-white/10"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-[10%] right-[-12%] h-px w-[90%] rotate-[-8deg] bg-white/10"
        />
        <div
          aria-hidden="true"
          className="absolute left-[18%] top-24 h-[calc(100%-6rem)] w-px bg-white/5"
        />
        <div
          aria-hidden="true"
          className="absolute right-[16%] top-24 h-[calc(100%-6rem)] w-px bg-white/5"
        />
      </div>
    </section>
  );
};

export default HeroSection;
