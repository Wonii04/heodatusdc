import { STATUS, type Piggy } from './piggyVault'

export type PiggyPhase = 'closed' | 'unlocked' | 'locked'

export function piggyPhase(piggy: Piggy, unlocked: boolean): PiggyPhase {
  if (piggy.status === STATUS.Closed) return 'closed'
  return unlocked ? 'unlocked' : 'locked'
}

export const PHASE_LABEL: Record<PiggyPhase, string> = {
  closed: 'Đã đóng',
  unlocked: 'Đã mở khóa',
  locked: 'Đang khóa',
}
