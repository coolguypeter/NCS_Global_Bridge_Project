import React from 'react';
import { Search, Filter, SlidersHorizontal } from 'lucide-react';

const FilterBar: React.FC = () => {
  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 mb-8">
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Search Input */}
        <div className="flex-grow relative group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            placeholder="닉네임, 관심사, 언어 등으로 검색해보세요..."
            className="block w-full pl-11 pr-4 py-3 bg-slate-50 border-transparent rounded-2xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-200 outline-none transition-all"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 px-4 py-3 bg-blue-50 text-blue-600 rounded-2xl font-bold text-xs cursor-pointer hover:bg-blue-100 transition-colors">
            <Filter className="w-4 h-4" />
            국적
          </div>
          <div className="flex items-center gap-2 px-4 py-3 bg-slate-50 text-slate-600 rounded-2xl font-bold text-xs cursor-pointer hover:bg-slate-100 transition-colors">
            사용 언어
          </div>
          <div className="flex items-center gap-2 px-4 py-3 bg-slate-50 text-slate-600 rounded-2xl font-bold text-xs cursor-pointer hover:bg-slate-100 transition-colors">
            관심사
          </div>
          <div className="flex items-center gap-2 px-4 py-3 bg-slate-50 text-slate-600 rounded-2xl font-bold text-xs cursor-pointer hover:bg-slate-100 transition-colors">
            활동 목적
          </div>
          <div className="h-8 w-px bg-slate-100 mx-1 hidden lg:block"></div>
          <button className="flex items-center justify-center p-3 bg-slate-900 text-white rounded-2xl hover:bg-slate-800 transition-colors">
            <SlidersHorizontal className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default FilterBar;
