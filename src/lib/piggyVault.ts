import type { Address } from 'viem'
import { arcTestnet } from 'viem/chains'
import { getUsdc } from '@/onchain-facts'

export { piggyVaultAbi } from './piggyVaultAbi'

/** Chain the vault is deployed on. */
export const ARC_CHAIN_ID = arcTestnet.id

/** Vault address comes from `.env` (public value), never a literal in code. */
export const VAULT_ADDRESS = import.meta.env.VITE_PIGGY_VAULT_ADDRESS as Address

const usdcFact = getUsdc(ARC_CHAIN_ID)
if (!usdcFact) throw new Error('USDC is not registered for Arc Testnet')
export const USDC_ADDRESS: Address = usdcFact.address as Address

/** Minimum deposit the vault was deployed with (0.01 USDC, 6 decimals). */
export const MIN_DEPOSIT_RAW = 10_000n

export const KIND = { Personal: 0, Social: 1 } as const
export const LOCK_MODE = { Goal: 0, Time: 1, Dual: 2 } as const
export const STATUS = { Active: 0, Closed: 1 } as const

export const KIND_LABEL: Record<number, string> = {
  0: 'Heo cá nhân',
  1: 'Heo cộng đồng',
}

export const LOCK_LABEL: Record<number, string> = {
  0: 'Khóa theo mục tiêu',
  1: 'Khóa theo thời gian',
  2: 'Khóa kép',
}

export const LOCK_SHORT: Record<number, string> = {
  0: 'Goal Lock',
  1: 'Time Lock',
  2: 'Dual Lock',
}

const DAY = 86_400

export const COOLING_OPTIONS = [
  { seconds: DAY, label: '24 giờ', hint: 'Nhanh nhất, ít thời gian suy nghĩ' },
  { seconds: 3 * DAY, label: '72 giờ', hint: 'Cân bằng cho đa số mục tiêu' },
  { seconds: 7 * DAY, label: '7 ngày', hint: 'Đủ lâu để bình tĩnh lại' },
  { seconds: 30 * DAY, label: '30 ngày', hint: 'Nghiêm khắc nhất' },
] as const

export interface Piggy {
  owner: Address
  kind: number
  lockMode: number
  status: number
  autoRelease: boolean
  unlockAt: bigint
  coolingPeriod: bigint
  createdAt: bigint
  createdBlock: bigint
  emergencyRequestedAt: bigint
  target: bigint
  saved: bigint
  totalRaised: bigint
  name: string
}

export interface Contributor {
  address: Address
  amount: bigint
}

export function coolingLabel(seconds: bigint): string {
  const found = COOLING_OPTIONS.find((o) => BigInt(o.seconds) === seconds)
  return found ? found.label : `${Number(seconds) / 3600} giờ`
}
