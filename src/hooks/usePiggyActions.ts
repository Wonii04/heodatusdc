import { useCallback } from 'react'
import { erc20Abi, parseEventLogs } from 'viem'
import { USDC_ADDRESS, VAULT_ADDRESS, piggyVaultAbi } from '@/lib/piggyVault'
import { useTx, type TxStep } from './useTx'

export interface CreateArgs {
  name: string
  kind: number
  lockMode: number
  target: bigint
  unlockAt: bigint
  coolingPeriod: bigint
  autoRelease: boolean
}

const vault = (label: string, functionName: string, args: readonly unknown[]): TxStep => ({
  label,
  address: VAULT_ADDRESS,
  abi: piggyVaultAbi,
  functionName,
  args,
})

/** Every write the app can make. Each call resolves after the receipt, or with undefined on failure. */
export function usePiggyActions() {
  const { state, send, reset } = useTx()

  const create = useCallback(
    async (args: CreateArgs): Promise<bigint | undefined> => {
      const receipt = await send([vault('Tạo heo đất', 'createPiggy', [args])])
      if (!receipt) return undefined
      const [created] = parseEventLogs({ abi: piggyVaultAbi, logs: receipt.logs, eventName: 'PiggyCreated' })
      return created?.args.id
    },
    [send],
  )

  /** Approves exactly the amount when the allowance is short, then deposits. */
  const deposit = useCallback(
    async (id: bigint, amount: bigint, allowance: bigint): Promise<boolean> => {
      const steps: TxStep[] = []
      if (allowance < amount) {
        steps.push({
          label: 'Cấp quyền cho heo đất dùng USDC',
          address: USDC_ADDRESS,
          abi: erc20Abi,
          functionName: 'approve',
          args: [VAULT_ADDRESS, amount],
        })
      }
      steps.push(vault('Nạp USDC vào heo', 'deposit', [id, amount]))
      return Boolean(await send(steps))
    },
    [send],
  )

  const withdraw = useCallback(async (id: bigint) => Boolean(await send([vault('Rút tiền', 'withdraw', [id])])), [send])
  const closeEmpty = useCallback(
    async (id: bigint) => Boolean(await send([vault('Đóng heo trống', 'closeEmpty', [id])])),
    [send],
  )
  const requestEmergency = useCallback(
    async (id: bigint) => Boolean(await send([vault('Yêu cầu rút khẩn cấp', 'requestEmergencyWithdraw', [id])])),
    [send],
  )
  const cancelEmergency = useCallback(
    async (id: bigint) => Boolean(await send([vault('Hủy yêu cầu khẩn cấp', 'cancelEmergencyWithdraw', [id])])),
    [send],
  )
  const confirmEmergency = useCallback(
    async (id: bigint) => Boolean(await send([vault('Xác nhận rút khẩn cấp', 'confirmEmergencyWithdraw', [id])])),
    [send],
  )

  return { state, reset, create, deposit, withdraw, closeEmpty, requestEmergency, cancelEmergency, confirmEmergency }
}
