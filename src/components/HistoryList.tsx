import { usePiggyHistory, type HistoryItem } from '@/hooks/usePiggyHistory'
import { fmtUsdc, formatDateTime, shortAddress } from '@/lib/format'
import { SectionTitle, Spinner, TxLink } from './ui'

function describe(item: HistoryItem): string {
  const amount = item.amount !== undefined ? `${fmtUsdc(item.amount)} USDC` : ''
  switch (item.kind) {
    case 'created':
      return 'Heo đất được tạo'
    case 'deposit':
      return `${item.actor ? shortAddress(item.actor) : 'Ai đó'} nạp ${amount}`
    case 'withdraw':
      return `Chủ heo nhận ${amount}`
    case 'emergency-requested':
      return 'Chủ heo yêu cầu rút khẩn cấp'
    case 'emergency-cancelled':
      return 'Yêu cầu rút khẩn cấp đã được hủy'
    case 'emergency-confirmed':
      return `Rút khẩn cấp ${amount}`
    case 'closed':
      return 'Heo trống đã được đóng'
  }
}

export function HistoryList({ id, createdBlock }: { id: bigint; createdBlock: bigint }) {
  const { data, isLoading, isError } = usePiggyHistory(id, createdBlock)

  return (
    <section className="glass-card rounded-3xl p-5" aria-label="Lịch sử giao dịch">
      <SectionTitle>Lịch sử giao dịch</SectionTitle>
      {isLoading && (
        <p className="flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }}>
          <Spinner /> Đang đọc lịch sử từ blockchain…
        </p>
      )}
      {isError && (
        <p className="text-sm" style={{ color: 'var(--danger)' }}>
          Không đọc được lịch sử lúc này. Số dư và trạng thái phía trên vẫn chính xác.
        </p>
      )}
      {data && data.length === 0 && (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Chưa có giao dịch nào.
        </p>
      )}
      {data && data.length > 0 && (
        <ul className="divide-y" style={{ borderColor: 'var(--border)' }}>
          {data.map((item) => (
            <li key={item.key} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-pretty">{describe(item)}</p>
                <p className="text-xs tabular-nums" style={{ color: 'var(--subtle)' }}>
                  {item.timestamp !== undefined ? formatDateTime(item.timestamp) : `Khối ${item.blockNumber.toString()}`}
                </p>
              </div>
              <TxLink hash={item.txHash} label="Xem" />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
