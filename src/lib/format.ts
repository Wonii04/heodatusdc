import { USDC_DECIMALS } from '@/onchain-facts'
import { Amount } from '@/onchain-money'

/** Shows a USDC amount (6-decimal ERC-20 view) with grouping and at least 2 decimals. */
export function fmtUsdc(raw: bigint, minFraction = 2): string {
  const text = Amount.fromRaw(raw, USDC_DECIMALS).toString()
  const [whole, fraction = ''] = text.split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const padded = fraction.padEnd(minFraction, '0')
  return padded ? `${grouped}.${padded}` : grouped
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDateTime(seconds: bigint | number): string {
  return dateFormatter.format(new Date(Number(seconds) * 1000))
}

/** "2 ngày 3 giờ", "12 phút 5 giây". Input in whole seconds. */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const d = Math.floor(s / 86_400)
  const h = Math.floor((s % 86_400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (d > 0) return `${d} ngày ${h} giờ`
  if (h > 0) return `${h} giờ ${m} phút`
  if (m > 0) return `${m} phút ${sec} giây`
  return `${sec} giây`
}

/** Progress 0..100 for saved against target, without floating point on raw amounts. */
export function progressPercent(saved: bigint, target: bigint): number {
  if (target <= 0n) return 0
  if (saved >= target) return 100
  return Number((saved * 10_000n) / target) / 100
}

/** Value for an `<input type="datetime-local">` from a unix timestamp in ms. */
export function toLocalInput(ms: number): string {
  const d = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
