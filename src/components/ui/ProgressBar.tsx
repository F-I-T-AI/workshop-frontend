interface ProgressBarProps {
  value: number;
  max?: number;
  className?: string;
  size?: 'sm' | 'md';
}

export default function ProgressBar({ value, max = 100, className = '', size = 'sm' }: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const heights = { sm: 'h-1.5', md: 'h-2.5' };

  return (
    <div className={`w-full bg-surface-100 rounded-full overflow-hidden ${heights[size]} ${className}`}>
      <div
        className={`h-full rounded-full bg-primary-500 transition-all duration-500 ease-out ${pct < 100 ? 'animate-pulse' : ''}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
