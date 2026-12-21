import { Hourglass, Layers, Target } from 'lucide-react'
import { LOCK_MODE } from '@/lib/piggyVault'
import { toLocalInput } from '@/lib/format'
import { OptionCard } from './OptionCard'
import { needsGoal, needsTime, type CreateForm } from './form'

interface Props {
  form: CreateForm
  onChange: (patch: Partial<CreateForm>) => void
}

const DAY_MS = 86_400_000
const PRESETS = [
  { label: '10 phút (thử nghiệm)', ms: 10 * 60_000 },
  { label: '1 tuần', ms: 7 * DAY_MS },
  { label: '1 tháng', ms: 30 * DAY_MS },
  { label: '3 tháng', ms: 90 * DAY_MS },
]

export function LockStep({ form, onChange }: Props) {
  const goal = needsGoal(form)
  const time = needsTime(form)

  return (
    <div className="space-y-5">
      <div>
        <h2 className="display text-xl font-bold">Khóa heo bằng điều kiện nào?</h2>
        <p className="mt-1 text-sm text-pretty" style={{ color: 'var(--muted)' }}>
          Điều kiện khóa được ghi vào hợp đồng và không thể thay đổi sau khi tạo.
        </p>
      </div>

      <div className="grid gap-3" role="radiogroup" aria-label="Chế độ khóa">
        <OptionCard
          name="lock"
          selected={form.lockMode === LOCK_MODE.Goal}
          onSelect={() => onChange({ lockMode: LOCK_MODE.Goal })}
          icon={<Target className="size-5" />}
          title="Goal Lock: khóa theo mục tiêu"
          description="Mở khi số tiền trong heo đạt mục tiêu bạn đặt."
        />
        <OptionCard
          name="lock"
          selected={form.lockMode === LOCK_MODE.Time}
          onSelect={() => onChange({ lockMode: LOCK_MODE.Time })}
          icon={<Hourglass className="size-5" />}
          title="Time Lock: khóa theo ngày"
          description="Mở khi đến ngày đã chọn, dù trong heo có bao nhiêu tiền."
        />
        <OptionCard
          name="lock"
          selected={form.lockMode === LOCK_MODE.Dual}
          onSelect={() => onChange({ lockMode: LOCK_MODE.Dual })}
          icon={<Layers className="size-5" />}
          title="Dual Lock: khóa kép"
          description="Chỉ mở khi vừa đạt mục tiêu, vừa đến ngày mở khóa."
        />
      </div>

      {(goal || time) && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="piggy-target" className="mb-1.5 block text-sm font-semibold">
              {goal ? 'Mục tiêu (USDC)' : 'Mục tiêu (USDC, không bắt buộc)'}
            </label>
            <div className="flex items-baseline gap-2 rounded-2xl bg-white/80 px-4 py-3" style={{ border: '1px solid var(--border)' }}>
              <input
                id="piggy-target"
                inputMode="decimal"
                value={form.target}
                onChange={(event) => {
                  const value = event.target.value.replace(',', '.')
                  if (value === '' || /^\d*\.?\d{0,6}$/.test(value)) onChange({ target: value })
                }}
                placeholder="1000"
                className="display w-full bg-transparent text-2xl font-bold tabular-nums outline-none placeholder:text-slate-300"
              />
              <span className="text-sm" style={{ color: 'var(--subtle)' }}>
                USDC
              </span>
            </div>
          </div>

          {time && (
            <div>
              <label htmlFor="piggy-unlock" className="mb-1.5 block text-sm font-semibold">
                Ngày giờ mở khóa
              </label>
              <input
                id="piggy-unlock"
                type="datetime-local"
                value={form.unlockAt}
                onChange={(event) => onChange({ unlockAt: event.target.value })}
                className="w-full rounded-2xl bg-white/80 px-4 py-3.5 text-base outline-none"
                style={{ border: '1px solid var(--border)' }}
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className="glass-pill rounded-full px-3 py-1.5 text-xs font-semibold"
                    onClick={() => onChange({ unlockAt: toLocalInput(Date.now() + preset.ms) })}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
