import React, { useState } from 'react';
import { ShieldAlert, User, ShieldCheck } from 'lucide-react';
import Button from '../components/common/Button';
import SectionHeader from '../components/common/SectionHeader';
import type { UserProfile } from '../types/user';

const MOCK_BLOCKED: UserProfile[] = [
  {
    id: 'bad-1',
    email: 'bad@example.com',
    name: '부적절한사용자',
    student_id: '00000000',
    nationality: '알 수 없음',
    department: '기타',
    role: 'international',
    languages: [],
    interests: [],
    bio: '차단된 사용자입니다.',
    profile_image_url: null,
  }
];

const BlockListPage: React.FC = () => {
  const [blockedUsers, setBlockedUsers] = useState<UserProfile[]>(MOCK_BLOCKED);

  const unblock = (id: string) => {
    setBlockedUsers(blockedUsers.filter(u => u.id !== id));
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <SectionHeader 
        title="차단 관리" 
        description="불쾌한 언행이나 부적절한 행동으로 차단한 사용자 목록입니다. 차단된 사용자는 더 이상 회원님의 프로필을 볼 수 없으며 대화를 시작할 수 없습니다."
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
                차단 해제
              </Button>
            </div>
          ))
        ) : (
          <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-20 text-center">
            <div className="w-20 h-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <ShieldCheck className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">차단한 사용자가 없습니다</h3>
            <p className="text-sm text-gray-500">현재 클린한 커뮤니티 활동을 이어가고 계시네요!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default BlockListPage;
