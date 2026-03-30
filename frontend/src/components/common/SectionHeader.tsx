import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface SectionHeaderProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  iconVariant?: 'blue' | 'yellow' | 'pink' | 'green' | 'slate';
  align?: 'left' | 'center';
  children?: React.ReactNode;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  description,
  icon: Icon,
  iconVariant = 'blue',
  align = 'left',
  children,
}) => {
  const iconVariants = {
    blue: 'bg-primary/10 text-primary',
    yellow: 'bg-yellow-50 text-yellow-600',
    pink: 'bg-pink-50 text-pink-500',
    green: 'bg-green-50 text-green-600',
    slate: 'bg-slate-100 text-slate-600',
  };

  const alignStyles = align === 'center' ? 'items-center text-center' : 'items-start text-left';

  return (
    <div className={`flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 page-fade-in ${alignStyles}`}>
      <div className={`flex flex-col ${alignStyles}`}>
        <div className="flex items-center gap-3 mb-4">
          {Icon && (
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center shadow-sm ${iconVariants[iconVariant]}`}>
              <Icon className="w-5 h-5" />
            </div>
          )}
          <div className="h-6 w-1 bg-primary rounded-full"></div>
          <span className="text-sm font-bold text-primary tracking-widest uppercase">Hanshin Global</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-black text-slate-900 mb-4 tracking-tight">
          {title}
        </h1>
        {description && (
          <p className="text-slate-500 max-w-2xl text-base md:text-lg leading-relaxed font-medium">
            {description}
          </p>
        )}
      </div>
      {children && <div className="flex-shrink-0 mb-2">{children}</div>}
    </div>
  );
};

export default SectionHeader;
