import type { ReactNode } from 'react'

interface Props {
  selected: boolean
  onSelect: () => void
  icon: ReactNode
  title: string
  description: string
  name: string
}

/** A large radio-style card. Uses a real radio input so keyboard and screen readers work. */
export function OptionCard({ selected, onSelect, icon, title, description, name }: Props) {
  return (
    <label
      className="glass-card relative flex cursor-pointer items-start gap-3 rounded-2xl p-4 transition-shadow has-[:focus-visible]:outline has-[:focus-visible]:outline-2"
      style={{
        borderColor: selected ? 'var(--accent)' : undefined,
        boxShadow: selected ? '0 0 0 2px var(--accent)' : undefined,
        outlineColor: 'var(--focus)',
      }}
    >
      <input type="radio" name={name} checked={selected} onChange={onSelect} className="sr-only" />
      <span
        className="flex size-10 shrink-0 items-center justify-center rounded-xl"
        style={{ background: selected ? 'var(--accent)' : 'rgba(133,177,237,0.22)', color: selected ? '#fff' : 'var(--accent-hover)' }}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="display block text-sm font-semibold">{title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-pretty" style={{ color: 'var(--muted)' }}>
          {description}
        </span>
      </span>
    </label>
  )
}
