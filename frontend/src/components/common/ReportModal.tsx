import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, X } from 'lucide-react';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetName: string;
  targetType: string;
}

const ReportModal: React.FC<ReportModalProps> = ({ isOpen, onClose, targetName, targetType }) => {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert(t('report.alerts.submitted'));
    handleClose();
  };

  const handleClose = () => {
    setReason('');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Dimmed Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
        onClick={handleClose}
      />
      
      {/* Modal Content */}
      <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <form onSubmit={handleSubmit}>
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2 text-red-600 font-bold text-lg">
              <AlertTriangle className="w-5 h-5" />
              {t('report.title', { targetType })}
            </div>
            <button 
              type="button"
              onClick={handleClose} 
              className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="p-6 space-y-5">
            <div className="bg-red-50/50 p-4 rounded-2xl border border-red-100">
              <p className="text-[11px] text-red-500 font-semibold uppercase mb-1">{t('report.target')}</p>
              <p className="text-base font-bold text-slate-800">{targetName}</p>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 ml-1">{t('report.reason')}</label>
              <select 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-red-500 transition-all appearance-none cursor-pointer"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              >
                <option value="">{t('report.reasons.placeholder')}</option>
                <option value="abuse">{t('report.reasons.abuse')}</option>
                <option value="spam">{t('report.reasons.spam')}</option>
                <option value="privacy">{t('report.reasons.privacy')}</option>
                <option value="etc">{t('report.reasons.etc')}</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 ml-1">{t('report.description')}</label>
              <textarea 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm min-h-[120px] focus:outline-none focus:border-red-500 transition-all resize-none"
                placeholder={t('report.descriptionPlaceholder')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>
          </div>
          
          <div className="p-6 pt-2 flex gap-3">
            <button 
              type="button"
              onClick={handleClose}
              className="flex-1 px-6 py-3.5 rounded-2xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50 transition-colors"
            >
              {t('report.cancel')}
            </button>
            <button 
              type="submit"
              className="flex-1 px-6 py-3.5 rounded-2xl bg-red-600 text-white font-semibold text-sm hover:bg-red-700 shadow-lg shadow-red-200 transition-all"
            >
              {t('report.submit')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportModal;
