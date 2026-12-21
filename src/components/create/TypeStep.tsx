import { PiggyBank, Users } from 'lucide-react'
import { KIND } from '@/lib/piggyVault'
import { OptionCard } from './OptionCard'
import type { CreateForm } from './form'

interface Props {
  form: CreateForm
  onChange: (patch: Partial<CreateForm>) => void
}

export function TypeStep({ form, onChange }: Props) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="display text-xl font-bold">Bạn muốn tạo loại heo nào?</h2>
        <p className="mt-1 text-sm text-pretty" style={{ color: 'var(--muted)' }}>
          Chọn một loại. Loại heo không thể đổi sau khi tạo.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Loại heo đất">
        <OptionCard
          name="kind"
          selected={form.kind === KIND.Personal}
          onSelect={() => onChange({ kind: KIND.Personal })}
          icon={<PiggyBank className="size-5" />}
          title="Heo cá nhân"
          description="Chỉ bạn nạp tiền. Dành cho mục tiêu riêng như mua điện thoại, laptop hay quỹ tương lai."
        />
        <OptionCard
          name="kind"
          selected={form.kind === KIND.Social}
          onSelect={() => onChange({ kind: KIND.Social })}
          icon={<Users className="size-5" />}
          title="Heo cộng đồng"
          description="Bạn bè, người yêu hoặc gia đình cùng góp qua một link. Chỉ bạn, người tạo heo, được rút."
        />
      </div>

      <div>
        <label htmlFor="piggy-name" className="mb-1.5 block text-sm font-semibold">
          Tên heo đất
        </label>
        <input
          id="piggy-name"
          value={form.name}
          maxLength={48}
          onChange={(event) => onChange({ name: event.target.value })}
          placeholder={form.kind === KIND.Social ? 'Chuyến đi Đà Lạt cùng hội bạn' : 'Mua laptop mới'}
          className="w-full rounded-2xl bg-white/80 px-4 py-3.5 text-base outline-none"
          style={{ border: '1px solid var(--border)' }}
          autoComplete="off"
        />
        <p className="mt-1 text-right text-xs tabular-nums" style={{ color: 'var(--subtle)' }}>
          {new TextEncoder().encode(form.name.trim()).length}/48
        </p>
      </div>
    </div>
  )
}
