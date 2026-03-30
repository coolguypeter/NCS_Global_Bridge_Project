import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'blue' | 'slate' | 'green' | 'red' | 'yellow' | 'pink' | 'purple';
  type?: 'pill' | 'tag' | 'dot';
  className?: string;
}

const Badge: React.FC<BadgeProps> = ({ 
  children, 
  variant = 'slate', 
  type = 'pill', 
  className = '' 
}) => {
  const variants = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    slate: 'bg-slate-50 text-slate-500 border-slate-100',
    green: 'bg-green-50 text-green-600 border-green-100',
    red: 'bg-red-50 text-red-600 border-red-100',
    yellow: 'bg-yellow-50 text-yellow-700 border-yellow-100',
    pink: 'bg-pink-50 text-pink-600 border-pink-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100',
  };

  const types = {
    pill: 'px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border shadow-sm',
    tag: 'px-2.5 py-1 rounded-lg text-xs font-semibold border shadow-sm',
    dot: 'flex items-center gap-2 text-xs font-bold',
  };

  if (type === 'dot') {
    const dotColors = {
      blue: 'bg-blue-500',
      slate: 'bg-slate-400',
      green: 'bg-green-500',
      red: 'bg-red-500',
      yellow: 'bg-yellow-500',
      pink: 'bg-pink-500',
      purple: 'bg-purple-500',
    };
    return (
      <span className={`${types.dot} ${variants[variant].split(' ')[1]} ${className}`}>
        <span className={`w-2 h-2 rounded-full ${dotColors[variant]}`}></span>
        {children}
      </span>
    );
  }

  return (
    <span className={`${types[type]} ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};

export default Badge;
