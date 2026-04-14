import { memo } from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  color: string;
  trend?: { value: number; positive: boolean };
  onClick?: () => void;
}

export default memo(function StatCard({ title, value, subtitle, icon, color, trend, onClick }: StatCardProps) {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      onClick={onClick}
      className={`group bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300 text-left w-full h-full relative overflow-hidden ${
        onClick ? 'cursor-pointer hover:border-slate-300 active:scale-[0.97]' : ''
      }`}
    >
      {/* Accent gradient bar */}
      <div
        className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl opacity-80 group-hover:opacity-100 transition-opacity"
        style={{ background: `linear-gradient(90deg, ${color}, ${color}88)` }}
      />
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] sm:text-xs text-slate-500 font-semibold uppercase tracking-wider">{title}</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5 sm:mt-2 tracking-tight">{value}</p>
          {subtitle && <p className="text-[11px] sm:text-xs text-slate-400 mt-1 truncate">{subtitle}</p>}
          {trend && (
            <div className="flex items-center gap-1.5 mt-2">
              <span
                className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-md ${
                  trend.positive ? 'text-emerald-700 bg-emerald-50' : 'text-red-700 bg-red-50'
                }`}
              >
                {trend.positive ? '↑' : '↓'} {Math.abs(trend.value)}%
              </span>
              <span className="text-[10px] text-slate-400">vs last month</span>
            </div>
          )}
        </div>
        <div
          className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-110"
          style={{ backgroundColor: `${color}14`, color }}
        >
          {icon}
        </div>
      </div>
    </Wrapper>
  );
});
