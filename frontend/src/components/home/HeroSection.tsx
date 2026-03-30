import React from "react";
import { Link } from "react-router-dom";
import { Users, Zap, ArrowRight } from "lucide-react";

const HeroSection: React.FC = () => {
  return (
    <section className="relative overflow-hidden bg-white pt-16 pb-24 md:pt-24 md:pb-32">
      {/* Background Decorative Elements */}
      <div className="absolute top-0 right-0 -translate-y-1/4 translate-x-1/4 transform opacity-10">
        <div className="h-[600px] w-[600px] rounded-full bg-blue-600 blur-3xl"></div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-sm font-semibold mb-6 animate-fade-in">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600"></span>
            </span>
            한신대학교 공식 학생 교류 플랫폼
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-gray-900 mb-6 leading-tight">
            한신대 안에서, 언어와 문화를 <br className="hidden md:block" />
            함께 나눌 <span className="text-blue-600">새로운 연결</span>
          </h1>

          <p className="max-w-2xl mx-auto text-lg md:text-xl text-gray-600 mb-10 leading-relaxed">
            내국인 학생과 외국인 유학생이 공통 관심사와 활동을 바탕으로{" "}
            <br className="hidden sm:block" />
            자연스럽게 친구가 되고 교류할 수 있는 우리만의 공간입니다.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/friends"
              className="w-full sm:w-auto btn-primary py-4 px-8 text-lg flex items-center justify-center gap-2 group"
            >
              <Users className="w-5 h-5" />
              친구 찾기 시작하기
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              to="/meetups"
              className="w-full sm:w-auto border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 px-8 py-4 rounded-lg font-medium text-lg transition-colors flex items-center justify-center gap-2"
            >
              <Zap className="w-5 h-5 text-yellow-500" />
              번개 모임 보기
            </Link>
          </div>

          <div className="mt-12 flex items-center justify-center gap-8 text-sm text-gray-400">
            <div className="flex flex-col items-center">
              <span className="text-gray-900 font-bold text-lg">500+</span>
              <span>누적 교류 학생</span>
            </div>
            <div className="h-8 w-px bg-gray-200"></div>
            <div className="flex flex-col items-center">
              <span className="text-gray-900 font-bold text-lg">20+</span>
              <span>참여 국가</span>
            </div>
            <div className="h-8 w-px bg-gray-200"></div>
            <div className="flex flex-col items-center">
              <span className="text-gray-900 font-bold text-lg">100+</span>
              <span>번개 모임</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
