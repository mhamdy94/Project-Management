import { memo } from 'react';

interface ProgressBarProps {
  value: number;
  max?: number;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export default memo(function ProgressBar({
  value,
  max = 100,
  color = '#3b82f6',
  size = 'md',
  showLabel = true,
}: ProgressBarProps) {
  const percent = Math.min(100, Math.round((value / max) * 100));

  const sizeClasses = {
    sm: 'h-1.5',
    md: 'h-2.5',
    lg: 'h-4',
  };

  return (
    <div className="flex items-center gap-3 w-full">
      <div className={`flex-1 bg-slate-100 rounded-full overflow-hidden ${sizeClasses[size]}`}>
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${percent}%`, backgroundColor: color }}
        />
      </div>
      {showLabel && (
        <span className="text-xs font-medium text-slate-600 min-w-[36px] text-right">
          {percent}%
        </span>
      )}
    </div>
  );
});
