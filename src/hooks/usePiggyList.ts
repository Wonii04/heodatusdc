import { useMemo } from 'react'
import { useReadContracts } from 'wagmi'
import type { Address } from 'viem'
import { ARC_CHAIN_ID, VAULT_ADDRESS, piggyVaultAbi, type Piggy } from '@/lib/piggyVault'

const base = { address: VAULT_ADDRESS, abi: piggyVaultAbi, chainId: ARC_CHAIN_ID } as const

export interface PiggyEntry {
  id: bigint
  piggy: Piggy
}

/** Piggies the account created, and piggies it contributed to (excluding its own). */
export function usePiggyList(account: Address | undefined) {
  const enabled = Boolean(account)
  const ids = useReadContracts({
    contracts: [
      { ...base, functionName: 'piggyIdsOf', args: [account ?? '0x0000000000000000000000000000000000000000', 0n, 100n] },
      { ...base, functionName: 'contributedIdsOf', args: [account ?? '0x0000000000000000000000000000000000000000', 0n, 100n] },
    ],
    query: { enabled, refetchInterval: 15_000 },
  })

  const { ownedIds, contributedOnlyIds } = useMemo(() => {
    const owned = ids.data?.[0]?.status === 'success' ? [...(ids.data[0].result)] : []
    const contributed = ids.data?.[1]?.status === 'success' ? [...(ids.data[1].result)] : []
    const ownedSet = new Set(owned.map((n) => n.toString()))
    return {
      ownedIds: owned.reverse(),
      contributedOnlyIds: contributed.filter((n) => !ownedSet.has(n.toString())).reverse(),
    }
  }, [ids.data])

  const allIds = useMemo(() => [...ownedIds, ...contributedOnlyIds], [ownedIds, contributedOnlyIds])

  const details = useReadContracts({
    contracts: allIds.map((id) => ({ ...base, functionName: 'getPiggy' as const, args: [id] as const })),
    query: { enabled: allIds.length > 0, refetchInterval: 15_000 },
  })

  return useMemo(() => {
    const byId = new Map<string, Piggy>()
    details.data?.forEach((res, i) => {
      if (res.status === 'success') byId.set(allIds[i].toString(), res.result)
    })
    const toEntries = (list: bigint[]): PiggyEntry[] =>
      list.flatMap((id) => {
        const piggy = byId.get(id.toString())
        return piggy ? [{ id, piggy }] : []
      })
    return {
      owned: toEntries(ownedIds),
      contributed: toEntries(contributedOnlyIds),
      isLoading: enabled && (ids.isLoading || (allIds.length > 0 && details.isLoading)),
    }
  }, [details.data, details.isLoading, ids.isLoading, allIds, ownedIds, contributedOnlyIds, enabled])
}
