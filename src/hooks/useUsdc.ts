import { erc20Abi, type Address } from 'viem'
import { useReadContracts } from 'wagmi'
import { ARC_CHAIN_ID, USDC_ADDRESS, VAULT_ADDRESS } from '@/lib/piggyVault'

/**
 * Wallet USDC balance and vault allowance, both from the 6-decimal ERC-20 view.
 * The native (18-decimal) view is the same money, so it is never shown separately.
 */
export function useUsdc(account: Address | undefined) {
  const zero = '0x0000000000000000000000000000000000000000'
  const result = useReadContracts({
    contracts: [
      { address: USDC_ADDRESS, abi: erc20Abi, functionName: 'balanceOf', args: [account ?? zero], chainId: ARC_CHAIN_ID },
      { address: USDC_ADDRESS, abi: erc20Abi, functionName: 'allowance', args: [account ?? zero, VAULT_ADDRESS], chainId: ARC_CHAIN_ID },
    ],
    query: { enabled: Boolean(account), refetchInterval: 10_000 },
  })

  const balance = result.data?.[0]?.status === 'success' ? (result.data[0].result) : undefined
  const allowance = result.data?.[1]?.status === 'success' ? (result.data[1].result) : undefined

  return { balance, allowance, isLoading: result.isLoading, refetch: result.refetch }
}
