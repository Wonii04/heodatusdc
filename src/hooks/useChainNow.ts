import { useEffect, useState } from 'react'
import { useBlock } from 'wagmi'
import { ARC_CHAIN_ID } from '@/lib/piggyVault'

/**
 * Current time in unix seconds, anchored to the chain's own clock.
 * Contract time checks use block.timestamp, so countdowns follow the latest block
 * plus the time elapsed since it was fetched, instead of trusting the device clock.
 */
export function useChainNow(): number {
  const { data: block, dataUpdatedAt } = useBlock({ chainId: ARC_CHAIN_ID, query: { refetchInterval: 15_000 } })
  const [tick, setTick] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setTick(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (!block) return Math.floor(tick / 1000)
  return Number(block.timestamp) + Math.max(0, Math.floor((tick - dataUpdatedAt) / 1000))
}
