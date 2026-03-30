import React, { useState, useEffect } from 'react';
import { Plus, Compass, Loader2 } from 'lucide-react';
import ClubCard from '../components/clubs/ClubCard';
import ClubCreateModal from '../components/clubs/ClubCreateModal';
import { clubService } from '../services/clubService';
import type { Club } from '../types/club';
import { useRequireAuth } from '../hooks/useRequireAuth';

const ClubsPage: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ category: '전체', status: 'recruiting', language: '' });
  const { withAuth } = useRequireAuth();

  const fetchClubs = async () => {
    setLoading(true);
    try {
      const data = await clubService.getClubs(filters);
      setClubs(data);
    } catch (err) {
      console.error('Failed to fetch clubs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClubs();
  }, [filters.category, filters.status]);

  const handleCreateClub = withAuth(() => {
    setIsModalOpen(true);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12 page-fade-in">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
        <div className="text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-blue-50 text-blue-600 text-[10px] font-bold uppercase tracking-widest mb-4 border border-blue-100/50">
             <Compass className="w-3.5 h-3.5" />
             Discovery
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-4 tracking-tight">소모임</h1>
          <p className="text-slate-500 max-w-2xl leading-relaxed font-medium">
            관심사가 같은 친구들과 함께 꾸준히 활동하며 깊은 관계를 쌓아보세요.
          </p>
        </div>
        <button 
          onClick={handleCreateClub}
          className="bg-blue-600 text-white px-10 py-4 rounded-2xl font-bold shadow-xl shadow-blue-100 hover:bg-blue-700 hover:-translate-y-1 transition-all flex items-center justify-center gap-3 active:scale-95 group"
        >
          <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
          소모임 만들기
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="mb-12 flex flex-wrap gap-4 items-center">
        {['전체', '언어교환', '운동', '스터디', '맛집탐방', '게임', '문화교류'].map(cat => (
          <button 
            key={cat}
            onClick={() => setFilters({...filters, category: cat})}
            className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
              filters.category === cat 
                ? 'bg-blue-600 text-white shadow-lg' 
                : 'bg-white text-slate-500 border border-slate-100 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Club Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
          <p className="text-slate-500 font-medium">불러오는 중...</p>
        </div>
      ) : clubs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {clubs.map((club) => (
            <ClubCard key={club.id} club={club} onUpdate={fetchClubs} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-20 text-center">
          <div className="w-20 h-20 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-6">
            <Compass className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">아직 등록된 소모임이 없습니다.</h3>
          <p className="text-gray-500 mb-8">관심사가 같은 친구들과 함께 꾸준히 활동하며 깊은 관계를 쌓아보세요.</p>
          <button onClick={handleCreateClub} className="btn-primary">소모임 만들기</button>
        </div>
      )}

      {/* Create Modal */}
      <ClubCreateModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={fetchClubs}
      />
    </div>
  );
};

export default ClubsPage;
