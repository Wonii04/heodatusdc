import { useQuery } from '@tanstack/react-query'
import { usePublicClient } from 'wagmi'
import type { Address, Hex } from 'viem'
import { ARC_CHAIN_ID, VAULT_ADDRESS, piggyVaultAbi } from '@/lib/piggyVault'

export type HistoryKind =
  | 'created'
  | 'deposit'
  | 'withdraw'
  | 'emergency-requested'
  | 'emergency-cancelled'
  | 'emergency-confirmed'
  | 'closed'

export interface HistoryItem {
  key: string
  kind: HistoryKind
  actor?: Address
  amount?: bigint
  txHash: Hex
  blockNumber: bigint
  timestamp?: bigint
}

const EVENT_KIND: Record<string, HistoryKind> = {
  PiggyCreated: 'created',
  Deposited: 'deposit',
  Withdrawn: 'withdraw',
  EmergencyRequested: 'emergency-requested',
  EmergencyCancelled: 'emergency-cancelled',
  EmergencyConfirmed: 'emergency-confirmed',
  PiggyClosed: 'closed',
}

const CHUNK = 9_000n
const MAX_PARALLEL = 4

/**
 * Reads this vault's events from the piggy's creation block up to the chain head, in bounded
 * block ranges, then keeps only the ones for this piggy. Never scans from block 0.
 */
export function usePiggyHistory(id: bigint | undefined, createdBlock: bigint | undefined) {
  const client = usePublicClient({ chainId: ARC_CHAIN_ID })

  return useQuery({
    queryKey: ['piggy-history', id?.toString(), createdBlock?.toString()],
    enabled: Boolean(client) && id !== undefined && createdBlock !== undefined,
    refetchInterval: 20_000,
    queryFn: async (): Promise<HistoryItem[]> => {
      if (!client || id === undefined || createdBlock === undefined) return []
      const head = await client.getBlockNumber()

      const ranges: Array<[bigint, bigint]> = []
      for (let from = createdBlock; from <= head; from += CHUNK) {
        const to = from + CHUNK - 1n > head ? head : from + CHUNK - 1n
        ranges.push([from, to])
      }

      const items: HistoryItem[] = []
      for (let i = 0; i < ranges.length; i += MAX_PARALLEL) {
        const batch = ranges.slice(i, i + MAX_PARALLEL)
        const results = await Promise.all(
          batch.map(([fromBlock, toBlock]) =>
            client.getContractEvents({ address: VAULT_ADDRESS, abi: piggyVaultAbi, fromBlock, toBlock }),
          ),
        )
        for (const logs of results) {
          for (const log of logs) {
            const args = log.args as Record<string, unknown>
            if (args.id !== id) continue
            const kind = EVENT_KIND[log.eventName]
            if (!kind || log.transactionHash === null || log.blockNumber === null) continue
            const actor = (args.contributor ?? args.owner) as Address | undefined
            items.push({
              key: `${log.transactionHash}-${log.logIndex}`,
              kind,
              actor,
              amount: typeof args.amount === 'bigint' ? args.amount : undefined,
              txHash: log.transactionHash,
              blockNumber: log.blockNumber,
            })
          }
        }
      }

      items.sort((a, b) => (a.blockNumber === b.blockNumber ? 0 : a.blockNumber < b.blockNumber ? 1 : -1))

      const recent = items.slice(0, 40)
      const blockNumbers = [...new Set(recent.map((item) => item.blockNumber))]
      const blocks = await Promise.all(
        blockNumbers.map((blockNumber) => client.getBlock({ blockNumber }).catch(() => undefined)),
      )
      const stamps = new Map<string, bigint>()
      blocks.forEach((block, idx) => {
        if (block) stamps.set(blockNumbers[idx].toString(), block.timestamp)
      })
      return items.map((item) => ({ ...item, timestamp: stamps.get(item.blockNumber.toString()) }))
    },
  })
}
