import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from 'viem'

const REVERT_MESSAGES: Record<string, string> = {
  InvalidNameLength: 'Tên heo phải từ 1 đến 48 ký tự.',
  InvalidCoolingPeriod: 'Thời gian hạ nhiệt không hợp lệ.',
  TargetRequired: 'Chế độ khóa này cần một số tiền mục tiêu lớn hơn 0.',
  UnlockTimeMustBeFuture: 'Ngày mở khóa phải nằm trong tương lai.',
  PiggyNotFound: 'Không tìm thấy heo đất này.',
  PiggyNotActive: 'Heo đất này đã đóng.',
  OnlyPiggyOwner: 'Chỉ chủ heo mới thực hiện được thao tác này.',
  DepositBelowMinimum: 'Số tiền nạp thấp hơn mức tối thiểu (0.01 USDC).',
  EmergencyPending: 'Heo đang có yêu cầu rút khẩn cấp nên tạm không nhận thêm tiền.',
  NoEmergencyRequest: 'Chưa có yêu cầu rút khẩn cấp.',
  EmptyPiggy: 'Heo đang trống.',
  PiggyNotEmpty: 'Heo còn tiền, không thể đóng như heo trống.',
  PiggyLocked: 'Heo vẫn đang khóa.',
  PiggyUnlockedUseWithdraw: 'Heo đã mở khóa. Hãy dùng nút Rút thông thường.',
  CoolingPeriodNotElapsed: 'Chưa hết thời gian hạ nhiệt.',
  PiggyAmountOverflow: 'Số tiền vượt quá giới hạn của heo.',
}

/** Turns a wallet or contract error into one short Vietnamese sentence. */
export function friendlyError(error: unknown): string {
  if (error instanceof BaseError) {
    if (error.walk((e) => e instanceof UserRejectedRequestError)) {
      return 'Bạn đã từ chối giao dịch trong ví.'
    }
    const reverted = error.walk((e) => e instanceof ContractFunctionRevertedError)
    if (reverted instanceof ContractFunctionRevertedError) {
      const name = reverted.data?.errorName
      if (name && REVERT_MESSAGES[name]) return REVERT_MESSAGES[name]
      if (name) return `Giao dịch bị từ chối bởi hợp đồng (${name}).`
    }
    if (/insufficient funds|exceeds balance/i.test(error.message)) {
      return 'Số dư USDC không đủ (kể cả phí gas, cũng bằng USDC).'
    }
    return error.shortMessage || 'Giao dịch thất bại.'
  }
  if (error instanceof Error) return error.message
  return 'Đã xảy ra lỗi không xác định.'
}
