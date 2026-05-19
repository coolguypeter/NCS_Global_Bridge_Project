import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldAlert, User, ShieldCheck } from 'lucide-react';
import Button from '../components/common/Button';
import SectionHeader from '../components/common/SectionHeader';
import type { UserProfile } from '../types/user';

const createMockBlockedUsers = (t: (key: string) => string): UserProfile[] => [
  {
    id: 'bad-1',
    email: 'bad@example.com',
    name: t('blockList.mock.name'),
    student_id: '00000000',
    nationality: t('blockList.mock.nationality'),
    department: t('blockList.mock.department'),
    role: 'international',
    languages: [],
    interests: [],
    bio: t('blockList.mock.bio'),
    profile_image_url: null,
  }
];

const BlockListPage: React.FC = () => {
  const { t } = useTranslation();
  const [blockedUsers, setBlockedUsers] = useState<UserProfile[]>(() => createMockBlockedUsers(t));

  const unblock = (id: string) => {
    setBlockedUsers(blockedUsers.filter(u => u.id !== id));
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <SectionHeader 
        title={t('blockList.title')}
        description={t('blockList.description')}
        icon={ShieldAlert}
        iconVariant="slate"
      />

      <div className="space-y-4">
        {blockedUsers.length > 0 ? (
          blockedUsers.map((user) => (
            <div key={user.id} className="bg-white rounded-3xl border border-slate-100 p-6 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-100 text-slate-300">
                  <User className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">{user.name}</h3>
                  <p className="text-xs text-gray-400">{user.nationality}</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => unblock(user.id)}>
                {t('blockList.unblock')}
              </Button>
            </div>
          ))
        ) : (
          <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-20 text-center">
            <div className="w-20 h-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <ShieldCheck className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">{t('blockList.emptyTitle')}</h3>
            <p className="text-sm text-gray-500">{t('blockList.emptyDescription')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default BlockListPage;
