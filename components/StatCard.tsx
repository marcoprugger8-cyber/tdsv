import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
}

export const StatCard: React.FC<StatCardProps> = ({ title, value, icon }) => {
  return (
    <div className="relative bg-slate-900/70 backdrop-blur-xl rounded-xl border border-slate-700/80 shadow-lg p-5 flex items-center space-x-4 transition-all duration-300 hover:border-primary-500/50 hover:-translate-y-1 group overflow-hidden">
       <div className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-primary-500/20 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
      <div className="relative flex-shrink-0 h-14 w-14 flex items-center justify-center rounded-lg bg-slate-800/80 border border-slate-700 group-hover:bg-primary-500/10 group-hover:border-primary-500/50 transition-colors duration-300">
        {icon}
        <div className="absolute inset-0 rounded-lg bg-primary-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 filter blur-md"></div>
      </div>
      <div>
        <dt className="text-sm font-medium text-slate-400 truncate">{title}</dt>
        <dd className="mt-1 text-3xl font-bold tracking-tight text-white">{value}</dd>
      </div>
    </div>
  );
};