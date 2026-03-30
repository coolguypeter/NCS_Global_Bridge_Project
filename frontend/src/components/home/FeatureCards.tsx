import React from 'react';
import { Users, Zap, MessageSquare, Compass, Shield } from 'lucide-react';

const FEATURES = [
  {
    title: '공통점 기반 친구 찾기',
    description: '언어, 국적, 취미, 목적을 기반으로 나와 잘 맞는 친구를 찾아보세요.',
    icon: Users,
    color: 'bg-blue-50 text-blue-600',
  },
  {
    title: '부담 없는 첫 만남',
    description: '밥약, 카페, 회화 연습 같은 가벼운 번개 모임으로 자연스럽게 교류를 시작할 수 있습니다.',
    icon: Zap,
    color: 'bg-yellow-50 text-yellow-600',
  },
  {
    title: '지속적인 관계 형성',
    description: '소모임 기능을 통해 일회성 만남이 아닌 꾸준한 연결로 이어집니다.',
    icon: Compass,
    color: 'bg-emerald-50 text-emerald-600',
  },
  {
    title: '실시간 채팅',
    description: '관심 있는 친구에게 먼저 말을 걸고 단체 채팅을 통해 모임을 조율하세요.',
    icon: MessageSquare,
    color: 'bg-purple-50 text-purple-600',
  },
  {
    title: '안전한 커뮤니티',
    description: '학교 인증 기반의 신뢰할 수 있는 사용자들과 안심하고 교류하세요.',
    icon: Shield,
    color: 'bg-slate-50 text-slate-600',
  },
];

const FeatureCards: React.FC = () => {
  return (
    <section className="py-20 sm:py-32">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 px-4 max-w-7xl mx-auto">
        {FEATURES.map((feature, index) => (
          <div 
            key={index}
            className="group p-8 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:shadow-blue-900/5 hover:-translate-y-1 transition-all duration-500"
          >
            <div className={`w-14 h-14 ${feature.color} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500`}>
              <feature.icon className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
            <p className="text-slate-500 leading-relaxed font-medium">
              {feature.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default FeatureCards;
