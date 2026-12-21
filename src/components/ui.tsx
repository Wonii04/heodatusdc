import type { ReactNode } from 'react'
import { ConnectKitButton } from 'connectkit'
import { useAccount, useSwitchChain } from 'wagmi'
import { AlertCircle, CheckCircle2, ExternalLink, Loader2, Wallet } from 'lucide-react'
import { buildTxExplorerUrl } from '@/onchain-facts'
import { ARC_CHAIN_ID } from '@/lib/piggyVault'
import type { TxState } from '@/hooks/useTx'

export function Spinner({ className = 'size-4' }: { className?: string }) {
  return <Loader2 className={`${className} animate-spin`} aria-hidden />
}

/** Shows a wallet connect or network switch button until the wallet can sign on Arc Testnet. */
export function ActionGate({ children }: { children: ReactNode }) {
  const { isConnected, chainId } = useAccount()
  const { switchChain, isPending } = useSwitchChain()

  if (!isConnected) {
    return (
      <ConnectKitButton.Custom>
        {({ show }) => (
          <button type="button" className="btn btn-primary w-full" onClick={show}>
            <Wallet className="size-4" /> Kết nối ví để tiếp tục
          </button>
        )}
      </ConnectKitButton.Custom>
    )
  }

  if (chainId !== ARC_CHAIN_ID) {
    return (
      <button
        type="button"
        className="btn btn-primary w-full"
        disabled={isPending}
        onClick={() => switchChain({ chainId: ARC_CHAIN_ID })}
      >
        {isPending ? <Spinner /> : null} Chuyển sang Arc Testnet
      </button>
    )
  }

  return <>{children}</>
}

/** Real transaction state: wallet prompt, confirming, confirmed (with explorer link) or error. */
export function TxStatus({ state }: { state: TxState }) {
  if (state.phase === 'idle') return null

  if (state.phase === 'wallet') {
    return (
      <p className="flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }} role="status">
        <Spinner /> Xác nhận “{state.step}” trong ví của bạn…
      </p>
    )
  }

  if (state.phase === 'confirming') {
    return (
      <p className="flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }} role="status">
        <Spinner /> Đang chờ xác nhận trên chuỗi: {state.step}
        {state.hash ? <TxLink hash={state.hash} label="Xem" /> : null}
      </p>
    )
  }

  if (state.phase === 'success') {
    return (
      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold" style={{ color: 'var(--success)' }} role="status">
        <CheckCircle2 className="size-4" /> Đã xác nhận
        {state.hash ? <TxLink hash={state.hash} label="Xem giao dịch" /> : null}
      </p>
    )
  }

  return (
    <p className="flex items-start gap-2 text-sm" style={{ color: 'var(--danger)' }} role="alert">
      <AlertCircle className="mt-0.5 size-4 shrink-0" /> {state.error}
    </p>
  )
}

export function TxLink({ hash, label }: { hash: string; label: string }) {
  return (
    <a
      href={buildTxExplorerUrl(ARC_CHAIN_ID, hash)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-xs font-semibold underline-offset-2 hover:underline"
      style={{ color: 'var(--accent-hover)' }}
    >
      {label} <ExternalLink className="size-3" />
    </a>
  )
}

export function Pill({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'success' | 'warn' | 'danger' }) {
  const tones = {
    neutral: { background: 'rgba(18,45,69,0.07)', color: 'var(--ink-2)' },
    success: { background: 'rgba(26,128,71,0.12)', color: 'var(--success)' },
    warn: { background: 'rgba(138,90,0,0.12)', color: 'var(--warn)' },
    danger: { background: 'rgba(186,43,76,0.1)', color: 'var(--danger)' },
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold" style={tones[tone]}>
      {children}
    </span>
  )
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="display text-base font-semibold" style={{ color: 'var(--ink)' }}>
        {children}
      </h2>
      {aside}
    </div>
  )
}
