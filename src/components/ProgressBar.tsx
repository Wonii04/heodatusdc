interface Props {
  percent: number
  /** Accessible description, e.g. "Đã đạt 40% mục tiêu". */
  label: string
  done?: boolean
}

export function ProgressBar({ percent, label, done }: Props) {
  const width = Math.max(0, Math.min(100, percent))
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(width)}
      aria-label={label}
      className="h-2.5 w-full overflow-hidden rounded-full"
      style={{ background: 'rgba(18,45,69,0.08)' }}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{
          width: `${width}%`,
          background: done ? 'var(--success)' : 'linear-gradient(90deg, #85b1ed, #1061a6)',
        }}
      />
    </div>
  )
}
