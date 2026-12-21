import { Info, ShieldAlert } from 'lucide-react'

/** Short honest notice shown on every page footer. */
export function TestnetNotice() {
  return (
    <div className="glass-inner flex items-start gap-3 rounded-2xl p-4 text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p className="text-pretty">
        Chạy trên Arc Testnet với USDC thử nghiệm. Không dùng tiền thật, không sinh lãi và không đầu tư tài sản của bạn.
        Mọi heo và giao dịch đều công khai trên blockchain. Các heo dùng chung một kho USDC, nên nếu đơn vị phát hành USDC
        phong tỏa kho này thì việc rút tiền sẽ bị ảnh hưởng.
      </p>
    </div>
  )
}

/** Shown to anyone about to contribute to a community piggy. */
export function SocialRiskNotice() {
  return (
    <div
      className="flex items-start gap-3 rounded-2xl p-3.5 text-xs leading-relaxed"
      style={{ background: 'rgba(138,90,0,0.09)', color: 'var(--warn)' }}
    >
      <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p className="text-pretty">
        Tiền bạn đóng góp thuộc quyền của người tạo heo. Bạn không tự rút lại được, kể cả khi người tạo rút khẩn cấp. Chỉ
        đóng góp cho người bạn tin tưởng.
      </p>
    </div>
  )
}
