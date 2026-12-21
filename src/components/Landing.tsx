import { Link } from 'react-router-dom'
import { ArrowRight, Hourglass, Layers, ShieldCheck, Sprout, Target, Users } from 'lucide-react'

const VALUES = [
  {
    icon: ShieldCheck,
    title: 'Protect',
    body: 'Bảo vệ thu nhập trước những quyết định nhất thời. Tiền nằm trong hợp đồng, không thể tùy ý rút trước cam kết.',
  },
  {
    icon: Sprout,
    title: 'Save',
    body: 'Xây kỷ luật tiết kiệm cho từng mục tiêu: điện thoại, laptop, chuyến đi hay quỹ tương lai.',
  },
  {
    icon: Users,
    title: 'Together',
    body: 'Cùng bạn bè, người yêu và gia đình góp vào một heo chung. Ai cũng theo dõi được tiến độ và lịch sử.',
  },
]

const STEPS = [
  'Tạo heo: chọn cá nhân hoặc cộng đồng, đặt điều kiện khóa.',
  'Nạp USDC. Với heo cộng đồng, gửi link cho bạn bè cùng góp.',
  'Theo dõi số dư, tiến độ và người đóng góp trên trang của heo.',
  'Khi mở khóa, nhận tiền về ví. Cần gấp thì rút khẩn cấp sau thời gian hạ nhiệt.',
]

export function Landing() {
  return (
    <div className="space-y-14">
      <section className="grid items-center gap-8 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <p className="glass-pill inline-flex rounded-full px-3 py-1.5 text-xs font-semibold" style={{ color: 'var(--ink-2)' }}>
            Arc Testnet · USDC thử nghiệm · không sinh lãi
          </p>
          <h1 className="display text-balance text-4xl font-bold leading-[1.05] sm:text-6xl">
            Protect what you earn.
            <br />
            <span style={{ color: 'var(--accent-hover)' }}>Build what you dream.</span>
          </h1>
          <p className="max-w-xl text-base text-pretty sm:text-lg" style={{ color: 'var(--ink-2)' }}>
            Heo Đất USDC giúp bạn khóa tiền theo mục tiêu hoặc theo ngày, tiết kiệm một mình hoặc cùng bạn bè. Bảo vệ những gì bạn
            kiếm được, tích lũy cho những điều bạn mơ ước.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/new" className="btn btn-primary px-6">
              Tạo heo đất <ArrowRight className="size-4" />
            </Link>
            <a href="#how" className="btn btn-ghost px-6">
              Cách hoạt động
            </a>
          </div>
        </div>

        <div className="glass-card overflow-hidden rounded-3xl lg:col-span-2">
          <div className="h-1" style={{ background: 'var(--spectral)' }} />
          <div className="space-y-4 p-5">
            <p className="display text-base font-semibold">Ba cách khóa</p>
            <Lock icon={Target} title="Goal Lock" body="Mở khi đạt đủ số tiền mục tiêu." />
            <Lock icon={Hourglass} title="Time Lock" body="Mở khi đến ngày bạn chọn." />
            <Lock icon={Layers} title="Dual Lock" body="Mở khi đạt mục tiêu và đến ngày." />
            <p className="text-xs text-pretty" style={{ color: 'var(--muted)' }}>
              Điều kiện được ghi vào hợp đồng thông minh và không thể đổi sau khi tạo.
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3" aria-label="Giá trị cốt lõi">
        {VALUES.map(({ icon: Icon, title, body }) => (
          <article key={title} className="glass-card rounded-3xl p-5">
            <span className="mb-3 flex size-10 items-center justify-center rounded-xl" style={{ background: 'rgba(133,177,237,0.22)', color: 'var(--accent-hover)' }}>
              <Icon className="size-5" />
            </span>
            <h2 className="display text-lg font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-pretty" style={{ color: 'var(--muted)' }}>
              {body}
            </p>
          </article>
        ))}
      </section>

      <section id="how" className="glass-card rounded-3xl p-6 sm:p-8" aria-label="Cách hoạt động">
        <h2 className="display text-2xl font-bold">Cách hoạt động</h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-2">
          {STEPS.map((step, index) => (
            <li key={step} className="flex items-start gap-3">
              <span className="display flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white" style={{ background: 'var(--accent)' }}>
                {index + 1}
              </span>
              <p className="pt-1 text-sm text-pretty">{step}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

function Lock({ icon: Icon, title, body }: { icon: typeof Target; title: string; body: string }) {
  return (
    <div className="glass-inner flex items-center gap-3 rounded-2xl p-3.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl" style={{ background: 'var(--accent)', color: '#fff' }}>
        <Icon className="size-4" />
      </span>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs" style={{ color: 'var(--muted)' }}>
          {body}
        </p>
      </div>
    </div>
  )
}
