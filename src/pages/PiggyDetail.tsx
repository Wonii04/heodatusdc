import { useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useAccount } from 'wagmi'
import { ArrowLeft, ExternalLink, PiggyBank, Sparkles, Users } from 'lucide-react'
import { buildAddressExplorerUrl } from '@/onchain-facts'
import { ARC_CHAIN_ID, KIND, KIND_LABEL, LOCK_LABEL, STATUS, VAULT_ADDRESS, coolingLabel } from '@/lib/piggyVault'
import { fmtUsdc, progressPercent, shortAddress } from '@/lib/format'
import { PHASE_LABEL, piggyPhase } from '@/lib/status'
import { usePiggy } from '@/hooks/usePiggy'
import { useChainNow } from '@/hooks/useChainNow'
import { Pill, Spinner } from '@/components/ui'
import { ProgressBar } from '@/components/ProgressBar'
import { LockConditions } from '@/components/LockConditions'
import { ShareBox } from '@/components/ShareBox'
import { ContributeBox } from '@/components/ContributeBox'
import { OwnerActions } from '@/components/OwnerActions'
import { EmergencyPanel } from '@/components/EmergencyPanel'
import { ContributorList } from '@/components/ContributorList'
import { HistoryList } from '@/components/HistoryList'

export default function PiggyDetail() {
  const { id: idParam } = useParams()
  const [search] = useSearchParams()
  const { address } = useAccount()
  const now = useChainNow()

  const id = useMemo(() => (idParam && /^\d{1,18}$/.test(idParam) ? BigInt(idParam) : undefined), [idParam])
  const { piggy, unlocked, contributors, notFound, isLoading, isError } = usePiggy(id)

  if (id === undefined || notFound) {
    return (
      <Shell>
        <Message title="Không tìm thấy heo đất này" body="Kiểm tra lại đường dẫn hoặc mã heo. Mã là một con số, ví dụ 1." />
      </Shell>
    )
  }

  if (!piggy) {
    return (
      <Shell>
        {isError ? (
          <Message title="Không đọc được dữ liệu" body="Mạng Arc Testnet có thể đang chậm. Hãy thử tải lại trang sau ít phút." />
        ) : (
          <p className="flex items-center justify-center gap-2 py-20 text-sm" style={{ color: 'var(--muted)' }} role="status">
            <Spinner /> {isLoading ? 'Đang đọc heo đất từ blockchain…' : 'Đang tải…'}
          </p>
        )}
      </Shell>
    )
  }

  const phase = piggyPhase(piggy, unlocked)
  const closed = piggy.status === STATUS.Closed
  const hasTarget = piggy.target > 0n
  const percent = progressPercent(piggy.saved, piggy.target)
  const isOwner = address?.toLowerCase() === piggy.owner.toLowerCase()
  const isNew = search.get('new') === '1' && piggy.saved === 0n && !closed
  const social = piggy.kind === KIND.Social
  const Icon = social ? Users : PiggyBank

  return (
    <Shell>
      {isNew && (
        <div className="glass-card mb-4 flex items-start gap-3 rounded-2xl p-4" role="status">
          <Sparkles className="mt-0.5 size-5 shrink-0" style={{ color: 'var(--accent-hover)' }} aria-hidden />
          <p className="text-sm text-pretty">
            Heo đã được tạo. Bước tiếp theo: nạp USDC lần đầu
            {social ? ' và gửi link bên dưới cho bạn bè.' : '.'}
          </p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="glass-card space-y-5 rounded-3xl p-5 sm:p-6 lg:col-span-3" aria-label="Thông tin heo đất">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl" style={{ background: 'rgba(133,177,237,0.22)', color: 'var(--accent-hover)' }}>
                <Icon className="size-6" />
              </span>
              <div className="min-w-0">
                <h1 className="display break-words text-2xl font-bold text-balance">{piggy.name}</h1>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>
                  {KIND_LABEL[piggy.kind]} · {LOCK_LABEL[piggy.lockMode]} · Mã #{id.toString()}
                </p>
              </div>
            </div>
            <Pill tone={phase === 'unlocked' ? 'success' : phase === 'closed' ? 'neutral' : 'warn'}>{PHASE_LABEL[phase]}</Pill>
          </div>

          <div>
            <p className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
              {closed ? 'Tổng đã đóng góp' : 'Số dư hiện tại'}
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="display text-5xl font-bold tabular-nums">{fmtUsdc(closed ? piggy.totalRaised : piggy.saved)}</span>
              <span className="text-lg" style={{ color: 'var(--subtle)' }}>
                USDC
              </span>
            </div>
            {hasTarget && !closed && (
              <div className="mt-3 space-y-1.5">
                <ProgressBar percent={percent} done={percent >= 100} label={`Đã đạt ${Math.floor(percent)}% mục tiêu`} />
                <p className="flex justify-between text-xs tabular-nums" style={{ color: 'var(--muted)' }}>
                  <span>{percent.toFixed(percent >= 100 ? 0 : 1)}%</span>
                  <span>Mục tiêu {fmtUsdc(piggy.target)} USDC</span>
                </p>
              </div>
            )}
            {closed && (
              <p className="mt-2 text-sm text-pretty" style={{ color: 'var(--muted)' }}>
                Heo đã đóng. Số tiền đã được chuyển về ví chủ heo hoặc heo được đóng khi còn trống.
              </p>
            )}
          </div>

          <div className="glass-inner space-y-3 rounded-2xl p-4">
            <p className="text-xs font-semibold uppercase" style={{ color: 'var(--muted)', letterSpacing: '0.08em' }}>
              Điều kiện mở khóa
            </p>
            <LockConditions piggy={piggy} now={now} />
          </div>

          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <Fact label="Chủ heo">
              <a
                href={buildAddressExplorerUrl(ARC_CHAIN_ID, piggy.owner)}
                target="_blank"
                rel="noopener noreferrer"
                className="mono inline-flex items-center gap-1 text-xs hover:underline"
              >
                {shortAddress(piggy.owner)} <ExternalLink className="size-3" />
              </a>
              {isOwner && <Pill tone="success">Bạn</Pill>}
            </Fact>
            <Fact label="Nhận tiền">{piggy.autoRelease ? 'Tự động khi đủ điều kiện' : 'Thủ công'}</Fact>
            <Fact label="Hạ nhiệt khi rút khẩn cấp">{coolingLabel(piggy.coolingPeriod)}</Fact>
            <Fact label="Hợp đồng">
              <a
                href={buildAddressExplorerUrl(ARC_CHAIN_ID, VAULT_ADDRESS)}
                target="_blank"
                rel="noopener noreferrer"
                className="mono inline-flex items-center gap-1 text-xs hover:underline"
              >
                {shortAddress(VAULT_ADDRESS)} <ExternalLink className="size-3" />
              </a>
            </Fact>
          </dl>

          {piggy.emergencyRequestedAt > 0n && !closed && (
            <p className="rounded-2xl p-3.5 text-sm font-semibold text-pretty" style={{ background: 'rgba(138,90,0,0.09)', color: 'var(--warn)' }}>
              Chủ heo đã yêu cầu rút khẩn cấp. Heo vẫn khóa trong thời gian hạ nhiệt và tạm không nhận thêm tiền.
            </p>
          )}

          {!closed && <ShareBox id={id} name={piggy.name} />}
        </section>

        <div className="space-y-4 lg:col-span-2 lg:row-span-3">
          <ContributeBox id={id} piggy={piggy} />
          <OwnerActions id={id} piggy={piggy} unlocked={unlocked} />
          <EmergencyPanel id={id} piggy={piggy} unlocked={unlocked} now={now} />
        </div>

        <div className="lg:col-span-3">
          <ContributorList contributors={contributors} owner={piggy.owner} totalRaised={piggy.totalRaised} />
        </div>
        <div className="lg:col-span-3">
          <HistoryList id={id} createdBlock={piggy.createdBlock} />
        </div>
      </div>
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6">
      <Link to="/" className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold" style={{ color: 'var(--muted)' }}>
        <ArrowLeft className="size-4" /> Trang chủ
      </Link>
      {children}
    </div>
  )
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <div className="glass-card mx-auto max-w-md rounded-3xl p-8 text-center">
      <h1 className="display text-xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-pretty" style={{ color: 'var(--muted)' }}>
        {body}
      </p>
    </div>
  )
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs" style={{ color: 'var(--muted)' }}>
        {label}
      </dt>
      <dd className="mt-0.5 flex flex-wrap items-center gap-2 font-semibold">{children}</dd>
    </div>
  )
}
