import React, { useState, useEffect, useRef } from 'react';
import { Camera, Save, User, Languages, Sparkles, Loader2, AlertCircle, School, Check, Trash2, X, AlertTriangle } from 'lucide-react';
import { Input, Select, Textarea } from '../components/common/FormElements';
import Button from '../components/common/Button';
import { useAuth } from '../contexts/AuthContext';
import { profileService } from '../services/profileService';
import { getFlagImageUrl } from '../utils/countryFlags';
import type { UserProfile } from '../types/user';

const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // 회원 탈퇴 관련 상태
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // 입력 UX 개선을 위한 로컬 문자열 상태
  const [languagesString, setLanguagesString] = useState('');
  const [interestsString, setInterestsString] = useState('');

  const [formData, setFormData] = useState<Partial<UserProfile>>({
    name: '',
    student_id: '',
    department: '',
    nationality: 'KR',
    role: 'international',
    languages: [],
    interests: [],
    bio: '',
    profile_image_url: null,
  });

  const nationalityOptions = [
    { value: 'KR', label: '🇰🇷 대한민국 (South Korea)' },
    { value: 'CN', label: '🇨🇳 중국 (China)' },
    { value: 'VN', label: '🇻🇳 베트남 (Vietnam)' },
    { value: 'JP', label: '🇯🇵 일본 (Japan)' },
    { value: 'US', label: '🇺🇸 미국 (USA)' },
    { value: 'GB', label: '🇬🇧 영국 (UK)' },
    { value: 'FR', label: '🇫🇷 프랑스 (France)' },
    { value: 'DE', label: '🇩🇪 독일 (Germany)' },
    { value: 'CA', label: '🇨🇦 캐나다 (Canada)' },
    { value: 'AU', label: '🇦🇺 호주 (Australia)' },
    { value: 'TH', label: '🇹🇭 태국 (Thailand)' },
    { value: 'PH', label: '🇵🇭 필리핀 (Philippines)' },
    { value: 'ID', label: '🇮🇩 인도네시아 (Indonesia)' },
    { value: 'MY', label: '🇲🇾 말레이시아 (Malaysia)' },
    { value: 'RU', label: '🇷🇺 러시아 (Russia)' },
    { value: 'MN', label: '🇲🇳 몽골 (Mongolia)' },
    { value: 'UZ', label: '🇺🇿 우즈베키스탄 (Uzbekistan)' },
    { value: 'ETC', label: '🌐 기타 (Other)' },
  ];

  const roleOptions = [
    { value: 'korean', label: '한국인 학생' },
    { value: 'international', label: '외국인 유학생' },
  ];

  const fetchProfile = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const profile = await profileService.getProfile(user.id);
      if (profile) {
        setFormData(profile);
        setLanguagesString(profile.languages?.join(', ') || '');
        setInterestsString(profile.interests?.join(', ') || '');
      }
    } catch (err: any) {
      console.error('Error fetching profile:', err.message);
      if (err.status === 401 || err.message?.includes('Permission denied')) {
        window.location.replace('/login');
        return;
      }
      setError('프로필 정보를 불러오는 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user?.id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    // 저장 직전에 문자열을 배열로 파싱
    const parsedLanguages = languagesString
      .split(',')
      .map(s => s.trim())
      .filter(s => s !== '');
    
    const parsedInterests = interestsString
      .split(',')
      .map(s => s.trim())
      .filter(s => s !== '');

    const finalData = {
      ...formData,
      languages: parsedLanguages,
      interests: parsedInterests
    };

    try {
      // RPC를 통해 업데이트 수행
      await profileService.updateProfile(user.id, finalData);
      
      setFormData(finalData);
      setSuccessMsg('프로필이 성공적으로 저장되었습니다!');
      setIsEditing(false);
      
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      console.error('Error saving profile:', err.message);
      setError('프로필 저장 권한이 없거나 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleImageClick = () => {
    if (isEditing && !uploading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setUploading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const imageUrl = await profileService.uploadProfileImage(file, user.id);
      setFormData(prev => ({ ...prev, profile_image_url: imageUrl }));
      setSuccessMsg('프로필 이미지가 변경되었습니다.');
    } catch (err: any) {
      console.error('Error uploading image:', err.message);
      setError('이미지 업로드 중 오류가 발생했습니다.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
        <p className="text-slate-500 font-medium">프로필 정보를 불러오고 있습니다...</p>
      </div>
    );
  }

  const flagUrl = getFlagImageUrl(formData.nationality || '');

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12 page-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 mb-10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
            {isEditing ? '내 프로필 수정하기' : '내 프로필'}
          </h1>
          <p className="text-slate-500 mt-2 font-medium">상세한 프로필은 더 잘 맞는 친구를 찾는 데 도움이 됩니다.</p>
        </div>
        <div className="flex w-full sm:w-auto gap-3">
          {isEditing ? (
            <>
              <button 
                onClick={() => setIsEditing(false)}
                disabled={saving || uploading}
                className="flex-grow sm:flex-grow-0 px-6 py-3.5 rounded-2xl font-bold transition-all bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 active:scale-95 disabled:opacity-50"
              >
                취소
              </button>
              <button 
                onClick={handleSave}
                disabled={saving || uploading}
                className="flex-grow sm:flex-grow-0 flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl font-bold transition-all shadow-lg active:scale-95 bg-blue-600 text-white hover:bg-blue-700 shadow-blue-100 disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                저장하기
              </button>
            </>
          ) : (
            <button 
              onClick={() => setIsEditing(true)}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl font-bold transition-all bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm active:scale-95"
            >
              수정하기
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-8 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm font-medium">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {successMsg && (
        <div className="mb-8 p-4 bg-green-50 border border-green-100 rounded-2xl flex items-center gap-3 text-green-600 text-sm font-medium">
          <div className="w-5 h-5 bg-green-600 rounded-full flex items-center justify-center text-white">
            <Check className="w-3 h-3" />
          </div>
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 sm:gap-10">
        <div className="lg:col-span-1 space-y-8">
          <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col items-center">
            <div 
              className={`relative group mb-6 ${isEditing && !uploading ? 'cursor-pointer' : ''}`}
              onClick={handleImageClick}
            >
              <div className="w-40 h-40 rounded-full bg-slate-50 border-4 border-white shadow-xl overflow-hidden flex items-center justify-center transition-transform duration-500 group-hover:scale-105">
                {uploading ? (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
                    <span className="text-[10px] font-bold text-blue-500">업로드 중...</span>
                  </div>
                ) : formData.profile_image_url ? (
                  <img src={formData.profile_image_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-20 h-20 text-slate-200" />
                )}
              </div>
              {isEditing && !uploading && (
                <div className="absolute bottom-2 right-2 bg-blue-600 p-3 rounded-full text-white shadow-xl border-4 border-white group-hover:scale-110 transition-transform">
                  <Camera className="w-5 h-5" />
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept="image/png, image/jpeg, image/jpg, image/webp" 
              />
            </div>
            <div className="text-center">
              <p className="text-lg font-black text-slate-900 leading-tight mb-1">{formData.name}</p>
              <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
                {flagUrl ? (
                  <img src={flagUrl} alt="" className="w-4 h-3 object-cover rounded-sm border border-slate-100" />
                ) : (
                  <span>🌍</span>
                )}
                <span>{formData.nationality}</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-6">
             <div className="flex items-center gap-2 text-blue-600 font-extrabold mb-2 uppercase tracking-wide text-sm">
               <User className="w-5 h-5" />
               기본 정보
             </div>
             <Input 
                label="이름" 
                name="name"
                value={formData.name || ''} 
                onChange={handleInputChange}
                disabled={!isEditing}
                placeholder="실명 또는 닉네임을 입력하세요" 
             />
             <Input 
                label="학번" 
                name="student_id"
                value={formData.student_id || ''} 
                onChange={handleInputChange}
                disabled={!isEditing}
                placeholder="예: 20241234" 
             />
             <Select 
                label="구분" 
                name="role"
                value={formData.role || 'international'} 
                options={roleOptions}
                onChange={handleInputChange}
                disabled={!isEditing}
             />
             <Select 
                label="국적" 
                name="nationality"
                value={formData.nationality || 'KR'} 
                options={nationalityOptions} 
                onChange={handleInputChange}
                disabled={!isEditing}
             />
             <Input 
                label="학과" 
                name="department"
                value={formData.department || ''} 
                onChange={handleInputChange}
                disabled={!isEditing}
                placeholder="예: IT콘텐츠학과" 
             />
          </div>
        </div>

        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 text-blue-600 font-extrabold mb-8 uppercase tracking-wide text-sm">
              <Languages className="w-5 h-5" />
              언어 및 학업
            </div>
            <div className="space-y-6">
              <Input 
                label="사용 가능한 언어 (쉼표로 구분)"
                placeholder="예: 한국어, 영어, 일본어" 
                value={languagesString}
                onChange={(e) => setLanguagesString(e.target.value)}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 text-blue-600 font-extrabold mb-8 uppercase tracking-wide text-sm">
              <Sparkles className="w-5 h-5" />
              관심사 및 자기소개
            </div>
            <div className="space-y-6 sm:space-y-8">
              <Input 
                label="관심사 / 취미 (쉼표로 구분)"
                placeholder="예: 사진 찍기, 요리, 게임, 전시회 관람" 
                value={interestsString}
                onChange={(e) => setInterestsString(e.target.value)}
                disabled={!isEditing}
              />
              <Textarea 
                label="자기소개"
                name="bio"
                placeholder="친구들에게 자신을 자유롭게 소개해 주세요!" 
                value={formData.bio || ''}
                onChange={handleInputChange}
                disabled={!isEditing}
              />
            </div>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 text-blue-600 font-extrabold mb-8 uppercase tracking-wide text-sm">
              <School className="w-5 h-5" />
              학교 생활
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p className="text-sm text-slate-600 leading-relaxed font-medium">
                등록된 학과는 <strong>{formData.department || '미등록'}</strong>이며, 
                현재 <strong>{formData.role === 'korean' ? '한국인 학생' : '외국인 유학생'}</strong>으로 설정되어 있습니다.
                정보가 정확하지 않다면 수정 버튼을 눌러 변경해 주세요.
              </p>
            </div>
          </div>

          {/* 회원 탈퇴 섹션 */}
          <div className="bg-white p-6 sm:p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 text-red-600 font-extrabold mb-6 uppercase tracking-wide text-sm">
              <Trash2 className="w-5 h-5" />
              계정 관리
            </div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 bg-red-50/50 rounded-2xl border border-red-100">
              <div>
                <p className="text-sm font-bold text-slate-900 mb-1">회원 탈퇴</p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  계정을 삭제하면 모든 활동 정보와 친구 목록이 삭제되며, <br className="hidden sm:block" />
                  복구가 불가능합니다.
                </p>
              </div>
              <button 
                onClick={() => setIsDeleteModalOpen(true)}
                className="px-5 py-2.5 bg-white border border-red-200 text-red-600 rounded-xl text-xs font-bold hover:bg-red-50 transition-colors shadow-sm active:scale-95"
              >
                계정 삭제하기
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 회원 탈퇴 확인 모달 */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => !isDeleting && setIsDeleteModalOpen(false)}></div>
          
          <div className="relative bg-white w-full max-w-md rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-600 font-bold">
                <AlertTriangle className="w-5 h-5" />
                정말로 탈퇴하시겠습니까?
              </div>
              <button 
                onClick={() => setIsDeleteModalOpen(false)} 
                disabled={isDeleting}
                className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-8 space-y-6">
              <div className="space-y-3">
                <p className="text-sm text-slate-600 leading-relaxed font-medium">
                  회원 탈퇴 시 서비스 이용 기록 및 모든 데이터가 <br />
                  <strong>영구적으로 삭제</strong>되며 다시 복구할 수 없습니다.
                </p>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs text-slate-500">
                  <p className="font-bold text-slate-700 mb-1">삭제되는 정보:</p>
                  <ul className="list-disc list-inside space-y-0.5 ml-1">
                    <li>프로필 및 개인정보</li>
                    <li>친구 목록 및 차단 목록</li>
                    <li>채팅 내역 및 커뮤니티 활동</li>
                  </ul>
                </div>
              </div>
              
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-700 ml-1">
                  확인을 위해 아래 입력창에 <span className="text-red-600 font-black">"탈퇴"</span>를 입력해 주세요.
                </p>
                <input 
                  type="text" 
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="탈퇴"
                  className="w-full px-4 py-3.5 bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-red-50 focus:border-red-500 outline-none transition-all font-bold text-center"
                  disabled={isDeleting}
                />
              </div>
            </div>
            
            <div className="p-6 bg-slate-50 flex gap-3">
              <Button 
                variant="outline" 
                fullWidth 
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={isDeleting}
              >
                취소
              </Button>
              <Button 
                variant="danger" 
                fullWidth 
                disabled={deleteConfirmText !== '탈퇴' || isDeleting}
                isLoading={isDeleting}
                onClick={async () => {
                  try {
                    setIsDeleting(true);
                    await profileService.deleteAccount();
                    window.location.replace('/login');
                  } catch (err: any) {
                    console.error('Account deletion error:', err.message);
                    alert('회원 탈퇴 처리 중 오류가 발생했습니다.');
                    setIsDeleting(false);
                  }
                }}
              >
                탈퇴하기
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
