import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAccount } from 'wagmi'
import { Plus, Search } from 'lucide-react'
import { STATUS } from '@/lib/piggyVault'
import { fmtUsdc } from '@/lib/format'
import { usePiggyList } from '@/hooks/usePiggyList'
import { useUsdc } from '@/hooks/useUsdc'
import { Landing } from '@/components/Landing'
import { EmptyState } from '@/components/EmptyState'
import { PiggyCard } from '@/components/PiggyCard'
import { SectionTitle, Spinner } from '@/components/ui'

export default function Home() {
  const { address, isConnected } = useAccount()

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-8 sm:px-6">
      {isConnected && address ? <Dashboard address={address} /> : <Landing />}
      <div className="mt-12">
        <Lookup />
      </div>
    </div>
  )
}

function Dashboard({ address }: { address: `0x${string}` }) {
  const { owned, contributed, isLoading } = usePiggyList(address)
  const { balance } = useUsdc(address)

  const lockedTotal = owned.filter((e) => e.piggy.status === STATUS.Active).reduce((sum, e) => sum + e.piggy.saved, 0n)
  const empty = !isLoading && owned.length === 0 && contributed.length === 0

  return (
    <div className="space-y-8">
      <section className="glass-card overflow-hidden rounded-3xl" aria-label="Tổng quan">
        <div className="h-1" style={{ background: 'var(--spectral)' }} />
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
          <div>
            <p className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
              Đang được bảo vệ trong heo của bạn
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="display text-5xl font-bold tabular-nums">{isLoading ? '…' : fmtUsdc(lockedTotal)}</span>
              <span className="text-lg" style={{ color: 'var(--subtle)' }}>
                USDC
              </span>
            </div>
            <p className="mt-2 text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
              Số dư ví: {balance !== undefined ? `${fmtUsdc(balance)} USDC` : 'đang đọc…'}
            </p>
          </div>
          <Link to="/new" className="btn btn-primary px-6">
            <Plus className="size-4" /> Heo mới
          </Link>
        </div>
      </section>

      {isLoading && (
        <p className="flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }} role="status">
          <Spinner /> Đang đọc heo đất của bạn…
        </p>
      )}

      {empty && <EmptyState />}

      {owned.length > 0 && (
        <section aria-label="Heo của tôi">
          <SectionTitle>Heo của tôi</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            {owned.map(({ id, piggy }) => (
              <PiggyCard key={id.toString()} id={id} piggy={piggy} />
            ))}
          </div>
        </section>
      )}

      {contributed.length > 0 && (
        <section aria-label="Heo tôi đã đóng góp">
          <SectionTitle>Heo tôi đã đóng góp</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            {contributed.map(({ id, piggy }) => (
              <PiggyCard key={id.toString()} id={id} piggy={piggy} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function Lookup() {
  const navigate = useNavigate()
  const [value, setValue] = useState('')
  const valid = /^\d{1,18}$/.test(value.trim())

  return (
    <form
      className="glass-card flex flex-col gap-3 rounded-3xl p-5 sm:flex-row sm:items-center"
      onSubmit={(event) => {
        event.preventDefault()
        if (valid) void navigate(`/p/${value.trim()}`)
      }}
    >
      <div className="flex-1">
        <label htmlFor="lookup" className="text-sm font-semibold">
          Xem một heo đất bằng mã
        </label>
        <p className="text-xs" style={{ color: 'var(--muted)' }}>
          Không cần kết nối ví. Mã là con số ở cuối link heo, ví dụ /p/1.
        </p>
      </div>
      <div className="flex gap-2">
        <input
          id="lookup"
          inputMode="numeric"
          value={value}
          onChange={(event) => setValue(event.target.value.replace(/\D/g, ''))}
          placeholder="Mã heo"
          className="w-32 rounded-2xl bg-white/80 px-4 py-3 text-base tabular-nums outline-none"
          style={{ border: '1px solid var(--border)' }}
        />
        <button type="submit" className="btn btn-ghost" disabled={!valid}>
          <Search className="size-4" /> Xem
        </button>
      </div>
    </form>
  )
}
