import { KIND, LOCK_MODE } from '@/lib/piggyVault'
import { parseUsdc } from '@/onchain-money'

export interface CreateForm {
  kind: number
  name: string
  lockMode: number
  /** USDC as typed by the user, e.g. "100". */
  target: string
  /** Value of a datetime-local input (device timezone). */
  unlockAt: string
  /** Cooling-off period in seconds. */
  cooling: number
  autoRelease: boolean
}

export const INITIAL_FORM: CreateForm = {
  kind: KIND.Personal,
  name: '',
  lockMode: LOCK_MODE.Goal,
  target: '',
  unlockAt: '',
  cooling: 3 * 86_400,
  autoRelease: false,
}

/** Smallest lead time for an unlock date, so the transaction can confirm before it passes. */
export const MIN_LEAD_SECONDS = 120

export const needsGoal = (form: CreateForm) => form.lockMode !== LOCK_MODE.Time
export const needsTime = (form: CreateForm) => form.lockMode !== LOCK_MODE.Goal

export function nameBytes(name: string): number {
  return new TextEncoder().encode(name.trim()).length
}

export function parseTarget(value: string): bigint | undefined {
  if (!value.trim()) return undefined
  try {
    return parseUsdc(value)
  } catch {
    return undefined
  }
}

export function unlockSeconds(form: CreateForm): number | undefined {
  if (!form.unlockAt) return undefined
  const ms = new Date(form.unlockAt).getTime()
  return Number.isNaN(ms) ? undefined : Math.floor(ms / 1000)
}

export function stepOneError(form: CreateForm): string | undefined {
  const bytes = nameBytes(form.name)
  if (bytes === 0) return 'Hãy đặt tên cho heo đất.'
  if (bytes > 48) return 'Tên quá dài (tối đa 48 ký tự).'
  return undefined
}

export function stepTwoError(form: CreateForm): string | undefined {
  const target = parseTarget(form.target)
  if (needsGoal(form) && (target === undefined || target <= 0n)) return 'Hãy nhập số USDC mục tiêu lớn hơn 0.'
  if (!needsGoal(form) && form.target.trim() && target === undefined) return 'Số USDC mục tiêu không hợp lệ.'
  if (needsTime(form)) {
    const at = unlockSeconds(form)
    if (at === undefined) return 'Hãy chọn ngày giờ mở khóa.'
    if (at < Math.floor(Date.now() / 1000) + MIN_LEAD_SECONDS) return 'Ngày mở khóa phải sau ít nhất 2 phút kể từ bây giờ.'
  }
  return undefined
}
