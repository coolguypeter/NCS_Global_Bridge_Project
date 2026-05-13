import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Plus, Compass, Loader2 } from 'lucide-react';
import { Input, Select, Textarea } from '../common/FormElements';
import { clubService } from '../../services/clubService';
import type { ClubCategory } from '../../types/club';

interface ClubCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const ClubCreateModal: React.FC<ClubCreateModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '언어교환' as ClubCategory,
    language: '',
    max_members: 10
  });

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await clubService.createClub(formData);
      onSuccess();
      onClose();
      setFormData({
        name: '',
        description: '',
        category: '언어교환',
        language: '',
        max_members: 10
      });
    } catch (err: any) {
      alert(err.message || t('clubs.modal.error'));
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { value: '언어교환', label: t('clubs.modal.categories.languageExchange') },
    { value: '운동', label: t('clubs.modal.categories.exercise') },
    { value: '스터디', label: t('clubs.modal.categories.study') },
    { value: '맛집탐방', label: t('clubs.modal.categories.foodTour') },
    { value: '게임', label: t('clubs.modal.categories.game') },
    { value: '문화교류', label: t('clubs.modal.categories.cultureExchange') },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose}></div>
      <form onSubmit={handleSubmit} className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 p-2 rounded-xl"><Compass className="w-5 h-5 text-blue-600" /></div>
            <h2 className="text-xl font-bold text-gray-900">{t('clubs.modal.title')}</h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 hover:bg-slate-50 rounded-xl text-slate-400"><X className="w-6 h-6" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          <Input label={t('clubs.modal.fields.name')} required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder={t('clubs.modal.placeholders.name')} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Select label={t('clubs.modal.fields.category')} options={categories} value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value as ClubCategory})} />
            <Input label={t('clubs.modal.fields.language')} required value={formData.language} onChange={(e) => setFormData({...formData, language: e.target.value})} placeholder={t('clubs.modal.placeholders.language')} />
            <Input label={t('clubs.modal.fields.maxMembers')} type="number" min="2" required value={formData.max_members} onChange={(e) => setFormData({...formData, max_members: parseInt(e.target.value)})} />
          </div>
          <Textarea label={t('clubs.modal.fields.description')} required value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} placeholder={t('clubs.modal.placeholders.description')} />
        </div>
        <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-200">{t('clubs.modal.cancel')}</button>
          <button type="submit" disabled={loading} className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold shadow-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2">
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />} {t('clubs.modal.submit')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ClubCreateModal;
