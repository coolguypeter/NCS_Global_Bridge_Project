import React from 'react';
import { useTranslation } from 'react-i18next';
import { Search, RotateCcw, X } from 'lucide-react';

interface FilterBarProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedNationality: string;
  setSelectedNationality: (nationality: string) => void;
  selectedDepartment: string;
  setSelectedDepartment: (department: string) => void;
  selectedStudentId: string;
  setSelectedStudentId: (studentId: string) => void;
  nationalities: { value: string; label: string }[];
  departments: { value: string; label: string }[];
  studentIds: string[];
  onReset: () => void;
}

const FilterBar: React.FC<FilterBarProps> = ({
  searchQuery,
  setSearchQuery,
  selectedNationality,
  setSelectedNationality,
  selectedDepartment,
  setSelectedDepartment,
  selectedStudentId,
  setSelectedStudentId,
  nationalities,
  departments,
  studentIds,
  onReset,
}) => {
  const { t } = useTranslation();

  return (
    <div className="bg-white rounded-[1.5rem] sm:rounded-[2.5rem] border border-slate-100 shadow-sm p-2 sm:p-3 mb-8">
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2 sm:gap-3">
        {/* Search Input - Optimized Width */}
        <div className="relative group lg:w-[35%] xl:w-[40%] min-w-[200px]">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("friends.filter.searchPlaceholder")}
            className="block w-full pl-11 pr-10 py-3 bg-slate-50 border-transparent rounded-2xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-200 outline-none transition-all font-medium placeholder:text-slate-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filters Grid - Compact on Desktop */}
        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 flex-grow lg:flex-grow-0">
          <select
            value={selectedNationality}
            onChange={(e) => setSelectedNationality(e.target.value)}
            className={`flex-1 lg:flex-none px-4 py-3 ${selectedNationality ? 'bg-blue-50 text-blue-600 ring-2 ring-blue-100' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'} rounded-2xl font-bold text-xs cursor-pointer transition-all outline-none border-none appearance-none min-w-[100px] lg:min-w-[110px] shadow-sm`}
          >
            <option value="">{t("friends.filter.allNationalities")}</option>
            {nationalities.map((nat) => (
              <option key={nat.value} value={nat.value}>{nat.label}</option>
            ))}
          </select>

          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className={`flex-1 lg:flex-none px-4 py-3 ${selectedDepartment ? 'bg-blue-50 text-blue-600 ring-2 ring-blue-100' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'} rounded-2xl font-bold text-xs cursor-pointer transition-all outline-none border-none appearance-none min-w-[130px] lg:min-w-[150px] shadow-sm overflow-y-auto`}
          >
            <option value="">{t("friends.filter.allDepartments")}</option>
            {departments.map((dept) => (
              <option key={dept.value} value={dept.value}>{dept.label}</option>
            ))}
          </select>

          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className={`flex-1 lg:flex-none px-4 py-3 ${selectedStudentId ? 'bg-blue-50 text-blue-600 ring-2 ring-blue-100' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'} rounded-2xl font-bold text-xs cursor-pointer transition-all outline-none border-none appearance-none min-w-[90px] lg:min-w-[100px] shadow-sm`}
          >
            <option value="">{t("friends.filter.allStudentIds")}</option>
            {studentIds.map((sid) => (
              <option key={sid} value={sid}>{t("friends.card.studentYear", { year: sid.slice(0, 2) })}</option>
            ))}
          </select>

          <button 
            onClick={onReset}
            className="flex items-center justify-center p-3 bg-slate-900 text-white rounded-2xl hover:bg-slate-800 transition-colors shadow-lg shadow-slate-200 active:scale-95 ml-auto lg:ml-0"
            title={t("friends.filter.resetTitle")}
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default FilterBar;
