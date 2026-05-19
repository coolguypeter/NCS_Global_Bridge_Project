import React from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Zap, MessageSquare, Compass, Shield } from 'lucide-react';

const FEATURES = [
  {
    titleKey: 'home.features.friendMatch.title',
    descriptionKey: 'home.features.friendMatch.description',
    icon: Users,
    color: 'bg-blue-50 text-blue-600',
  },
  {
    titleKey: 'home.features.easyMeetup.title',
    descriptionKey: 'home.features.easyMeetup.description',
    icon: Zap,
    color: 'bg-yellow-50 text-yellow-600',
  },
  {
    titleKey: 'home.features.lastingConnection.title',
    descriptionKey: 'home.features.lastingConnection.description',
    icon: Compass,
    color: 'bg-emerald-50 text-emerald-600',
  },
  {
    titleKey: 'home.features.realtimeChat.title',
    descriptionKey: 'home.features.realtimeChat.description',
    icon: MessageSquare,
    color: 'bg-purple-50 text-purple-600',
  },
  {
    titleKey: 'home.features.safeCommunity.title',
    descriptionKey: 'home.features.safeCommunity.description',
    icon: Shield,
    color: 'bg-slate-50 text-slate-600',
  },
];

const FeatureCards: React.FC = () => {
  const { t } = useTranslation();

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
            <h3 className="text-xl font-bold text-slate-900 mb-3">{t(feature.titleKey)}</h3>
            <p className="text-slate-500 leading-relaxed font-medium">
              {t(feature.descriptionKey)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default FeatureCards;
