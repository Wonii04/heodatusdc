import { useAccount } from 'wagmi'
import { Pill, SectionTitle } from './ui'
import { buildAddressExplorerUrl } from '@/onchain-facts'
import { ARC_CHAIN_ID, type Contributor } from '@/lib/piggyVault'
import { fmtUsdc, shortAddress } from '@/lib/format'

interface Props {
  contributors: Contributor[]
  owner: string
  totalRaised: bigint
}

export function ContributorList({ contributors, owner, totalRaised }: Props) {
  const { address } = useAccount()
  const sorted = [...contributors].sort((a, b) => (a.amount === b.amount ? 0 : a.amount < b.amount ? 1 : -1))

  return (
    <section className="glass-card rounded-3xl p-5" aria-label="Người đóng góp">
      <SectionTitle aside={<span className="text-xs" style={{ color: 'var(--muted)' }}>{contributors.length} người</span>}>
        Người đóng góp
      </SectionTitle>
      {sorted.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Chưa có ai đóng góp. Chia sẻ link để bắt đầu.
        </p>
      ) : (
        <ul className="divide-y" style={{ borderColor: 'var(--border)' }}>
          {sorted.map((item) => {
            const share = totalRaised > 0n ? Number((item.amount * 1000n) / totalRaised) / 10 : 0
            const mine = address?.toLowerCase() === item.address.toLowerCase()
            return (
              <li key={item.address} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <a
                    href={buildAddressExplorerUrl(ARC_CHAIN_ID, item.address)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mono text-xs hover:underline"
                  >
                    {shortAddress(item.address)}
                  </a>
                  {item.address.toLowerCase() === owner.toLowerCase() && <Pill>Chủ heo</Pill>}
                  {mine && <Pill tone="success">Bạn</Pill>}
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">{fmtUsdc(item.amount)} USDC</p>
                  <p className="text-xs tabular-nums" style={{ color: 'var(--subtle)' }}>
                    {share.toFixed(1)}%
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
