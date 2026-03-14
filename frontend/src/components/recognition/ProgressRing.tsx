"use client";

interface ProgressRingProps {
  progress: number; // 0–1
  size?: number;
  strokeWidth?: number;
  sign: string | null;
}

/**
 * SVG circle that fills clockwise during hold-to-confirm.
 * Shows the sign being held in the centre.
 */
export function ProgressRing({
  progress,
  size = 80,
  strokeWidth = 4,
  sign,
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);

  if (!sign || progress <= 0) return null;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            className="stroke-border"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            className={`transition-all duration-100 ${
              progress >= 1 ? "stroke-success" : "stroke-text-primary"
            }`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-lg font-semibold text-text-primary">
          {sign}
        </span>
      </div>
    </div>
  );
}
