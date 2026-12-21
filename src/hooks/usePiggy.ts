import { useMemo } from 'react'
import { useReadContracts } from 'wagmi'
import {
  ARC_CHAIN_ID,
  VAULT_ADDRESS,
  piggyVaultAbi,
  type Contributor,
} from '@/lib/piggyVault'

const base = { address: VAULT_ADDRESS, abi: piggyVaultAbi, chainId: ARC_CHAIN_ID } as const

/** Reads one piggy, its unlock state and contributors. Works without a connected wallet. */
export function usePiggy(id: bigint | undefined) {
  const enabled = id !== undefined
  const result = useReadContracts({
    contracts: [
      { ...base, functionName: 'getPiggy', args: [id ?? 0n] },
      { ...base, functionName: 'isUnlocked', args: [id ?? 0n] },
      { ...base, functionName: 'getContributors', args: [id ?? 0n, 0n, 100n] },
    ],
    query: { enabled, refetchInterval: 10_000 },
  })

  const { data } = result

  return useMemo(() => {
    const piggyRes = data?.[0]
    const piggy = piggyRes?.status === 'success' ? (piggyRes.result) : undefined
    const unlockedRes = data?.[1]
    const unlocked = unlockedRes?.status === 'success' ? Boolean(unlockedRes.result) : false
    const contribRes = data?.[2]
    let contributors: Contributor[] = []
    if (contribRes?.status === 'success') {
      const [addrs, amounts] = contribRes.result as unknown as [readonly `0x${string}`[], readonly bigint[]]
      contributors = addrs.map((address, i) => ({ address, amount: amounts[i] }))
    }
    return {
      piggy,
      unlocked,
      contributors,
      notFound: Boolean(data) && piggyRes?.status === 'failure',
      isLoading: enabled && result.isLoading,
      isError: result.isError,
      refetch: result.refetch,
    }
  }, [data, enabled, result.isLoading, result.isError, result.refetch])
}
