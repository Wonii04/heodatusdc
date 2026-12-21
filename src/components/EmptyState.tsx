import { Link } from 'react-router-dom'
import { ExternalLink, PiggyBank } from 'lucide-react'

/** First-run guidance for a connected wallet without any piggy. */
export function EmptyState() {
  return (
    <div className="glass-card space-y-4 rounded-3xl p-6 text-center sm:p-8">
      <span className="mx-auto flex size-14 items-center justify-center rounded-2xl" style={{ background: 'rgba(133,177,237,0.22)', color: 'var(--accent-hover)' }}>
        <PiggyBank className="size-7" />
      </span>
      <h2 className="display text-xl font-bold">Bạn chưa có heo đất nào</h2>
      <p className="mx-auto max-w-md text-sm text-pretty" style={{ color: 'var(--muted)' }}>
        Bắt đầu bằng một heo nhỏ để làm quen. Bạn cần một ít USDC thử nghiệm: dùng nút “Get test USDC” trong thanh bên của Arc
        Studio, hoặc faucet của Circle.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link to="/new" className="btn btn-primary px-6">
          Tạo heo đầu tiên
        </Link>
        <a href="https://faucet.circle.com" target="_blank" rel="noopener noreferrer" className="btn btn-ghost px-5">
          Faucet USDC testnet <ExternalLink className="size-3.5" />
        </a>
      </div>
    </div>
  )
}
