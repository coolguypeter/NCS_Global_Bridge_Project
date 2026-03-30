import React from 'react';
import HeroSection from '../components/home/HeroSection';
import FeatureCards from '../components/home/FeatureCards';
import ProcessSection from '../components/home/ProcessSection';

const HomePage: React.FC = () => {
  return (
    <div className="flex flex-col">
      {/* 1. Hero Section: 서비스의 핵심 메시지와 CTA */}
      <HeroSection />

      {/* 2. Feature Cards: 주요 기능 소개 */}
      <FeatureCards />

      {/* 3. Process Section: 이용 흐름과 최종 가입 유도 */}
      <ProcessSection />

      {/* 4. Optional: Quick Stats / Testimonials (Can be added later) */}
      <section className="bg-slate-50 py-12 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-sm text-gray-500 font-medium uppercase tracking-widest mb-2">우리 커뮤니티에 참여하세요</p>
          <p className="text-gray-600 italic">
            "다른 나라 친구들과 한국어로 수다 떠는 재미를 알게 되었어요!" - 한신대 3학년 박OO 학생
          </p>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
