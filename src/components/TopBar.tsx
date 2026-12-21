import { Link } from 'react-router-dom'
import { ConnectKitButton } from 'connectkit'
import { PiggyBank } from 'lucide-react'
import { Pill } from './ui'

export function TopBar() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 pt-5 sm:px-6">
      <Link to="/" className="flex items-center gap-2.5" aria-label="Heo Đất USDC, về trang chủ">
        <span className="flex size-10 items-center justify-center rounded-2xl" style={{ background: 'var(--accent)', color: '#fff' }}>
          <PiggyBank className="size-5" />
        </span>
        <span className="display text-lg font-bold" style={{ color: 'var(--ink)' }}>
          Heo Đất <span style={{ color: 'var(--accent-hover)' }}>USDC</span>
        </span>
      </Link>
      <div className="flex items-center gap-2">
        <span className="hidden sm:inline-flex">
          <Pill tone="warn">Arc Testnet</Pill>
        </span>
        <ConnectKitButton.Custom>
          {({ isConnected, show, truncatedAddress }) => (
            <button type="button" onClick={show} className="btn btn-ghost min-h-11 px-4 text-sm">
              {isConnected ? <span className="mono text-xs">{truncatedAddress}</span> : 'Kết nối ví'}
            </button>
          )}
        </ConnectKitButton.Custom>
      </div>
    </header>
  )
}
