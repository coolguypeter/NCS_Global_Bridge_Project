import React from 'react';
import { Filter, Calendar, Languages, Target } from 'lucide-react';

const MeetupFilterBar: React.FC = () => {
  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 mb-8">
      <div className="flex flex-wrap items-center gap-3">
        {/* Purpose Filter */}
        <div className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 text-blue-600 rounded-2xl font-bold text-xs cursor-pointer hover:bg-blue-100 transition-colors">
          <Target className="w-4 h-4" />
          모든 목적
        </div>

        {/* Language Filter */}
        <div className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 text-slate-600 rounded-2xl font-bold text-xs cursor-pointer hover:bg-slate-100 transition-colors">
          <Languages className="w-4 h-4 text-blue-400" />
          사용 언어
        </div>

        {/* Date Filter */}
        <div className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 text-slate-600 rounded-2xl font-bold text-xs cursor-pointer hover:bg-slate-100 transition-colors">
          <Calendar className="w-4 h-4 text-blue-400" />
          날짜 선택
        </div>

        <div className="h-6 w-px bg-slate-100 mx-1 hidden sm:block"></div>

        {/* Quick Tags */}
        <div className="flex items-center gap-2">
           <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mr-1">Popular:</span>
           {['#밥약', '#회화연습', '#카페'].map(tag => (
             <button key={tag} className="text-xs text-slate-500 hover:text-blue-600 transition-colors font-medium">
               {tag}
             </button>
           ))}
        </div>
      </div>
    </div>
  );
};

export default MeetupFilterBar;
