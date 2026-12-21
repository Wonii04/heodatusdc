import { Route, Routes } from 'react-router-dom'
import { TopBar } from '@/components/TopBar'
import { TestnetNotice } from '@/components/TestnetNotice'
import Home from '@/pages/Home'
import CreatePiggy from '@/pages/CreatePiggy'
import PiggyDetail from '@/pages/PiggyDetail'

export default function App() {
  return (
    <div className="relative min-h-dvh overflow-hidden" style={{ background: 'var(--bg-gradient)' }}>
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
        <div
          style={{
            position: 'absolute',
            top: '6%',
            left: '4%',
            width: 300,
            height: 300,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(133,177,237,0.22) 0%, transparent 70%)',
            filter: 'blur(60px)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '8%',
            right: '6%',
            width: 280,
            height: 280,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,205,131,0.2) 0%, transparent 70%)',
            filter: 'blur(58px)',
          }}
        />
      </div>

      <div className="relative z-10">
        <TopBar />
        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/new" element={<CreatePiggy />} />
            <Route path="/p/:id" element={<PiggyDetail />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </main>
        <footer className="mx-auto w-full max-w-5xl px-4 pb-24 sm:px-6">
          <TestnetNotice />
        </footer>
      </div>
    </div>
  )
}
