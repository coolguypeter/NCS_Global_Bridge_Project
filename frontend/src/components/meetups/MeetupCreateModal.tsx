import React, { useState } from 'react';
import { X, Plus, Zap, Loader2 } from 'lucide-react';
import { Input, Select, Textarea } from '../common/FormElements';
import { meetupService } from '../../services/meetupService';
import type { MeetupPurpose } from '../../types/meetup';

interface MeetupCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const MeetupCreateModal: React.FC<MeetupCreateModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    purpose: '밥약' as MeetupPurpose,
    language: '',
    date: '',
    time: '',
    location: '',
    max_members: 2,
    description: ''
  });

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // 날짜와 시간을 합쳐서 ISO String으로 변환
      const meeting_at = new Date(`${formData.date}T${formData.time}:00`).toISOString();
      
      await meetupService.createMeetup({
        title: formData.title,
        purpose: formData.purpose,
        language: formData.language,
        meeting_at,
        location: formData.location,
        max_members: formData.max_members,
        description: formData.description
      });
      
      onSuccess();
      onClose();
      // 폼 초기화
      setFormData({
        title: '',
        purpose: '밥약',
        language: '',
        date: '',
        time: '',
        location: '',
        max_members: 2,
        description: ''
      });
    } catch (err: any) {
      alert(err.message || '모임 생성 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const purposeOptions = [
    { value: '밥약', label: '밥약' },
    { value: '카페', label: '카페' },
    { value: '회화 연습', label: '회화 연습' },
    { value: '산책', label: '산책' },
    { value: '문화 교류', label: '문화 교류' },
    { value: '스터디', label: '스터디' },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      ></div>

      {/* Modal Content */}
      <form onSubmit={handleSubmit} className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl shadow-slate-900/20 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="bg-yellow-100 p-2 rounded-xl">
               <Zap className="w-5 h-5 text-yellow-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">새로운 번개 모임 만들기</h2>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <Input 
                label="모임 제목" 
                placeholder="예: 같이 학생회관에서 점심 먹어요!" 
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </div>
            <Select 
              label="모임 목적" 
              options={purposeOptions} 
              value={formData.purpose}
              onChange={(e) => setFormData({ ...formData, purpose: e.target.value as MeetupPurpose })}
            />
            <Input 
              label="사용 언어" 
              placeholder="예: 한국어, 영어" 
              required
              value={formData.language}
              onChange={(e) => setFormData({ ...formData, language: e.target.value })}
            />
            <Input 
              label="날짜" 
              type="date" 
              required
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            />
            <Input 
              label="시간" 
              type="time" 
              required
              value={formData.time}
              onChange={(e) => setFormData({ ...formData, time: e.target.value })}
            />
            <Input 
              label="장소" 
              placeholder="예: 학생회관 앞, 필그림" 
              required
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            />
            <Input 
              label="최대 인원" 
              type="number" 
              min="2" 
              placeholder="최소 2명" 
              required
              value={formData.max_members}
              onChange={(e) => setFormData({ ...formData, max_members: parseInt(e.target.value) })}
            />
          </div>

          <Textarea 
            label="모임 소개" 
            placeholder="어떤 모임인지 친구들에게 설명해 주세요!" 
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
          <button 
            type="button"
            onClick={onClose}
            className="px-6 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition-all"
          >
            취소
          </button>
          <button 
            type="submit"
            disabled={loading}
            className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
            모임 생성하기
          </button>
        </div>
      </form>
    </div>
  );
};

export default MeetupCreateModal;
