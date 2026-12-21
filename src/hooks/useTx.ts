import { useCallback, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { usePublicClient, useWriteContract } from 'wagmi'
import type { Abi, Address, Hex, TransactionReceipt } from 'viem'
import { ARC_CHAIN_ID } from '@/lib/piggyVault'
import { friendlyError } from '@/lib/errors'

export type TxPhase = 'idle' | 'wallet' | 'confirming' | 'success' | 'error'

export interface TxState {
  phase: TxPhase
  /** Human label of the step that is running, e.g. "Cấp quyền USDC". */
  step?: string
  hash?: Hex
  error?: string
}

export interface TxStep {
  label: string
  address: Address
  abi: Abi
  functionName: string
  args?: readonly unknown[]
}

/**
 * Runs one or more contract writes in order. State reflects the real wallet prompt and the real
 * receipt only: nothing here is timed or simulated.
 */
export function useTx() {
  const { writeContractAsync } = useWriteContract()
  const client = usePublicClient({ chainId: ARC_CHAIN_ID })
  const queryClient = useQueryClient()
  const [state, setState] = useState<TxState>({ phase: 'idle' })

  const reset = useCallback(() => setState({ phase: 'idle' }), [])

  const send = useCallback(
    async (steps: TxStep[]): Promise<TransactionReceipt | undefined> => {
      if (!client) return undefined
      let receipt: TransactionReceipt | undefined
      try {
        for (const step of steps) {
          setState({ phase: 'wallet', step: step.label })
          const hash = await writeContractAsync({
            address: step.address,
            abi: step.abi,
            functionName: step.functionName,
            args: step.args,
            chainId: ARC_CHAIN_ID,
          })
          setState({ phase: 'confirming', step: step.label, hash })
          receipt = await client.waitForTransactionReceipt({ hash })
          if (receipt.status === 'reverted') throw new Error('Giao dịch bị hoàn tác trên chuỗi.')
        }
        setState({ phase: 'success', hash: receipt?.transactionHash })
        await queryClient.invalidateQueries()
        return receipt
      } catch (error) {
        setState({ phase: 'error', error: friendlyError(error) })
        return undefined
      }
    },
    [client, queryClient, writeContractAsync],
  )

  return { state, send, reset }
}
