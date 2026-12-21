import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { LOCK_MODE } from '@/lib/piggyVault'
import { usePiggyActions } from '@/hooks/usePiggyActions'
import { TypeStep } from '@/components/create/TypeStep'
import { LockStep } from '@/components/create/LockStep'
import { SafetyStep } from '@/components/create/SafetyStep'
import { ReviewStep } from '@/components/create/ReviewStep'
import {
  INITIAL_FORM,
  needsTime,
  parseTarget,
  stepOneError,
  stepTwoError,
  unlockSeconds,
  type CreateForm,
} from '@/components/create/form'

const STEP_LABELS = ['Loại heo', 'Điều kiện khóa', 'Bảo vệ', 'Xác nhận']

export default function CreatePiggy() {
  const navigate = useNavigate()
  const actions = usePiggyActions()
  const [form, setForm] = useState<CreateForm>(INITIAL_FORM)
  const [step, setStep] = useState(0)
  const [acknowledged, setAcknowledged] = useState(false)

  const patch = (next: Partial<CreateForm>) => setForm((current) => ({ ...current, ...next }))
  const error = step === 0 ? stepOneError(form) : step === 1 ? stepTwoError(form) : undefined
  const busy = actions.state.phase === 'wallet' || actions.state.phase === 'confirming'

  const create = async () => {
    const target = parseTarget(form.target) ?? 0n
    const unlock = needsTime(form) ? unlockSeconds(form) : 0
    if (needsTime(form) && unlock === undefined) return
    const id = await actions.create({
      name: form.name.trim(),
      kind: form.kind,
      lockMode: form.lockMode,
      target,
      unlockAt: BigInt(form.lockMode === LOCK_MODE.Goal ? 0 : (unlock ?? 0)),
      coolingPeriod: BigInt(form.cooling),
      autoRelease: form.autoRelease,
    })
    if (id !== undefined) void navigate(`/p/${id}?new=1`)
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16 pt-6 sm:px-6">
      <Link to="/" className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold" style={{ color: 'var(--muted)' }}>
        <ArrowLeft className="size-4" /> Trang chủ
      </Link>

      <ol className="mb-6 grid grid-cols-4 gap-2" aria-label="Các bước tạo heo">
        {STEP_LABELS.map((label, index) => (
          <li key={label} aria-current={index === step ? 'step' : undefined}>
            <div
              className="h-1 rounded-full"
              style={{ background: index <= step ? 'var(--spectral)' : 'rgba(18,45,69,0.1)' }}
            />
            <p className="mt-1.5 text-[11px] font-semibold sm:text-xs" style={{ color: index === step ? 'var(--ink)' : 'var(--subtle)' }}>
              {index + 1}. {label}
            </p>
          </li>
        ))}
      </ol>

      <div className="glass-card rounded-3xl p-5 sm:p-7">
        {step === 0 && <TypeStep form={form} onChange={patch} />}
        {step === 1 && <LockStep form={form} onChange={patch} />}
        {step === 2 && <SafetyStep form={form} onChange={patch} />}
        {step === 3 && (
          <ReviewStep
            form={form}
            acknowledged={acknowledged}
            onAcknowledge={setAcknowledged}
            onCreate={() => void create()}
            state={actions.state}
          />
        )}

        {error && step < 2 && (
          <p className="mt-4 text-sm" style={{ color: 'var(--danger)' }} role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <button type="button" className="btn btn-ghost" disabled={step === 0 || busy} onClick={() => setStep((s) => s - 1)}>
            <ArrowLeft className="size-4" /> Quay lại
          </button>
          {step < 3 && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={Boolean(error)}
              onClick={() => setStep((s) => s + 1)}
            >
              Tiếp tục <ArrowRight className="size-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
