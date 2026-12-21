import { Hand, Zap } from 'lucide-react'
import { COOLING_OPTIONS } from '@/lib/piggyVault'
import { OptionCard } from './OptionCard'
import type { CreateForm } from './form'

interface Props {
  form: CreateForm
  onChange: (patch: Partial<CreateForm>) => void
}

export function SafetyStep({ form, onChange }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="display text-xl font-bold">Thời gian hạ nhiệt khi cần rút khẩn cấp</h2>
        <p className="mt-1 text-sm text-pretty" style={{ color: 'var(--muted)' }}>
          Nếu thật sự cần tiền trước hạn, bạn phải chờ hết khoảng này mới rút được. Chọn càng dài, bạn càng được bảo vệ khỏi quyết
          định bốc đồng.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="radiogroup" aria-label="Thời gian hạ nhiệt">
        {COOLING_OPTIONS.map((option) => {
          const selected = form.cooling === option.seconds
          return (
            <label
              key={option.seconds}
              className="glass-card cursor-pointer rounded-2xl p-4 text-center has-[:focus-visible]:outline has-[:focus-visible]:outline-2"
              style={{
                boxShadow: selected ? '0 0 0 2px var(--accent)' : undefined,
                outlineColor: 'var(--focus)',
              }}
            >
              <input
                type="radio"
                name="cooling"
                className="sr-only"
                checked={selected}
                onChange={() => onChange({ cooling: option.seconds })}
              />
              <span className="display block text-lg font-bold">{option.label}</span>
              <span className="mt-1 block text-xs text-pretty" style={{ color: 'var(--muted)' }}>
                {option.hint}
              </span>
            </label>
          )
        })}
      </div>

      <div>
        <h3 className="display mb-2 text-base font-semibold">Khi mở khóa, bạn nhận tiền thế nào?</h3>
        <div className="grid gap-3" role="radiogroup" aria-label="Cách nhận tiền">
          <OptionCard
            name="release"
            selected={!form.autoRelease}
            onSelect={() => onChange({ autoRelease: false })}
            icon={<Hand className="size-5" />}
            title="Thủ công"
            description="Bạn tự bấm Rút khi heo đã mở khóa."
          />
          <OptionCard
            name="release"
            selected={form.autoRelease}
            onSelect={() => onChange({ autoRelease: true })}
            icon={<Zap className="size-5" />}
            title="Tự động"
            description="Tiền chuyển về ví bạn ngay khi đủ điều kiện. Với khóa theo mục tiêu, việc này xảy ra ngay trong lần nạp làm đủ tiền. Với khóa theo ngày, cần một giao dịch kích hoạt sau giờ mở khóa (ai cũng bấm được, tiền luôn về ví bạn)."
          />
        </div>
      </div>
    </div>
  )
}
