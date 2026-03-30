import React, { useState } from 'react';
import { AlertTriangle, X, CheckCircle } from 'lucide-react';
import Button from './Button';
import { Select, Textarea } from './FormElements';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetName: string;
  targetType: '사용자' | '모임';
}

const ReportModal: React.FC<ReportModalProps> = ({ isOpen, onClose, targetName, targetType }) => {
  const [step, setStep] = useState<'form' | 'success'>('form');
  
  if (!isOpen) return null;

  const reasons = [
    { value: 'abuse', label: '욕설 / 비방' },
    { value: 'offensive', label: '불쾌한 언행' },
    { value: 'spam', label: '스팸 / 광고' },
    { value: 'inappropriate', label: '부적절한 접근' },
    { value: 'etc', label: '기타' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep('success');
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose}></div>
      
      <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden">
        {step === 'form' ? (
          <form onSubmit={handleSubmit}>
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-600 font-bold">
                <AlertTriangle className="w-5 h-5" />
                {targetType} 신고하기
              </div>
              <button onClick={onClose} className="p-2 hover:bg-slate-50 rounded-xl text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-8 space-y-6">
              <div className="bg-red-50 p-4 rounded-2xl border border-red-100">
                <p className="text-xs text-red-800 font-medium mb-1">신고 대상</p>
                <p className="text-sm font-bold text-red-900">{targetName}</p>
              </div>
              
              <Select label="신고 사유" options={reasons} required />
              <Textarea label="상세 설명" placeholder="신고 사유에 대한 상세 내용을 적어주세요." required />
              
              <p className="text-[11px] text-gray-400 leading-relaxed">
                * 허위 신고일 경우 서비스 이용이 제한될 수 있습니다. <br />
                * 운영팀에서 검토 후 영업일 기준 1-3일 내에 조치됩니다.
              </p>
            </div>
            
            <div className="p-6 bg-slate-50 flex gap-3">
              <Button variant="outline" fullWidth onClick={onClose} type="button">취소</Button>
              <Button variant="danger" fullWidth type="submit">신고 제출</Button>
            </div>
          </form>
        ) : (
          <div className="p-12 text-center">
            <div className="w-20 h-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">신고가 접수되었습니다</h3>
            <p className="text-sm text-gray-500 mb-8 leading-relaxed">
              안전한 커뮤니티를 위한 소중한 제보 감사합니다. <br />
              운영팀에서 신속하게 검토하겠습니다.
            </p>
            <Button variant="primary" fullWidth onClick={onClose}>확인</Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportModal;
