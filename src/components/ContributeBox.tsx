import { useMemo, useState } from 'react'
import { useAccount } from 'wagmi'
import { ExternalLink } from 'lucide-react'
import { KIND, MIN_DEPOSIT_RAW, STATUS, type Piggy } from '@/lib/piggyVault'
import { fmtUsdc } from '@/lib/format'
import { parseUsdc } from '@/onchain-money'
import { usePiggyActions } from '@/hooks/usePiggyActions'
import { useUsdc } from '@/hooks/useUsdc'
import { ActionGate, Spinner, TxStatus } from './ui'
import { SocialRiskNotice } from './TestnetNotice'

interface Props {
  id: bigint
  piggy: Piggy
}

const QUICK = ['5', '10', '50']

export function ContributeBox({ id, piggy }: Props) {
  const { address } = useAccount()
  const { balance, allowance } = useUsdc(address)
  const actions = usePiggyActions()
  const [amount, setAmount] = useState('')

  const isOwner = address?.toLowerCase() === piggy.owner.toLowerCase()
  const social = piggy.kind === KIND.Social

  const parsed = useMemo(() => {
    if (!amount) return undefined
    try {
      return parseUsdc(amount)
    } catch {
      return undefined
    }
  }, [amount])

  if (piggy.status === STATUS.Closed) return null

  if (!social && address && !isOwner) {
    return (
      <Note>Đây là heo cá nhân nên chỉ chủ heo mới nạp tiền được. Bạn vẫn xem được toàn bộ thông tin.</Note>
    )
  }
  if (piggy.emergencyRequestedAt > 0n) {
    return <Note>Chủ heo đang yêu cầu rút khẩn cấp nên heo tạm thời không nhận thêm tiền.</Note>
  }

  const busy = actions.state.phase === 'wallet' || actions.state.phase === 'confirming'
  const tooLow = parsed !== undefined && parsed < MIN_DEPOSIT_RAW
  const tooHigh = parsed !== undefined && balance !== undefined && parsed > balance
  const invalid = amount !== '' && parsed === undefined
  const canSubmit = parsed !== undefined && !tooLow && !tooHigh && !busy && balance !== undefined

  const submit = async () => {
    if (!parsed) return
    const ok = await actions.deposit(id, parsed, allowance ?? 0n)
    if (ok) setAmount('')
  }

  return (
    <section className="glass-card overflow-hidden rounded-3xl" aria-label="Đóng góp USDC">
      <div className="h-1" style={{ background: 'var(--spectral)' }} />
      <div className="space-y-4 p-5">
        <h2 className="display text-base font-semibold">{social && !isOwner ? 'Đóng góp USDC' : 'Nạp USDC vào heo'}</h2>

        <div className="glass-inner rounded-2xl p-4">
          <input
            inputMode="decimal"
            value={amount}
            onChange={(event) => {
              const value = event.target.value.replace(',', '.')
              if (value === '' || /^\d*\.?\d{0,6}$/.test(value)) setAmount(value)
            }}
            placeholder="0.00"
            aria-label="Số USDC muốn nạp"
            className="display w-full bg-transparent text-4xl font-bold tabular-nums outline-none placeholder:text-slate-300"
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-xs" style={{ color: 'var(--subtle)' }}>
              USDC
            </span>
            <button
              type="button"
              disabled={balance === undefined}
              onClick={() => balance !== undefined && setAmount(maxValue(balance))}
              className="text-xs font-semibold disabled:opacity-40"
              style={{ color: 'var(--accent-hover)' }}
            >
              {balance !== undefined ? `Số dư ${fmtUsdc(balance)} · Tối đa` : 'Kết nối ví để xem số dư'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK.map((value) => (
            <button key={value} type="button" className="glass-pill rounded-full px-3.5 py-2 text-xs font-semibold" onClick={() => setAmount(value)}>
              {value} USDC
            </button>
          ))}
        </div>

        {invalid && <p className="text-xs" style={{ color: 'var(--danger)' }}>Số tiền không hợp lệ (tối đa 6 chữ số thập phân).</p>}
        {tooLow && <p className="text-xs" style={{ color: 'var(--danger)' }}>Mức nạp tối thiểu là {fmtUsdc(MIN_DEPOSIT_RAW)} USDC.</p>}
        {tooHigh && (
          <p className="text-xs" style={{ color: 'var(--danger)' }}>
            Số dư không đủ. Phí gas cũng tính bằng USDC.{' '}
            <a href="https://faucet.circle.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold underline">
              Lấy USDC testnet <ExternalLink className="size-3" />
            </a>
          </p>
        )}

        {social && !isOwner && <SocialRiskNotice />}

        <ActionGate>
          <button type="button" className="btn btn-primary w-full" disabled={!canSubmit} onClick={() => void submit()}>
            {busy ? <Spinner /> : null}
            {busy ? 'Đang xử lý…' : parsed !== undefined && allowance !== undefined && allowance < parsed ? 'Cấp quyền và nạp' : 'Nạp USDC'}
          </button>
        </ActionGate>

        {allowance !== undefined && parsed !== undefined && allowance < parsed && (
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Gồm 2 bước: cấp quyền đúng số tiền này, rồi nạp. Bạn sẽ xác nhận 2 lần trong ví.
          </p>
        )}
        <TxStatus state={actions.state} />
      </div>
    </section>
  )
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="glass-inner rounded-2xl p-4 text-sm text-pretty" style={{ color: 'var(--muted)' }}>
      {children}
    </div>
  )
}

/** Max button value: the full balance as a plain decimal string. */
function maxValue(raw: bigint): string {
  return fmtUsdc(raw, 0).replace(/,/g, '')
}
