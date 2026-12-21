import { useEffect, useState } from 'react'
import { Check, Copy, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { buildShareLink } from '@/lib/share'

/** Shareable link for a piggy. Rebuilt from the id on every mount, never stored. */
export function ShareBox({ id, name }: { id: bigint; name: string }) {
  const [link, setLink] = useState<string>()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let live = true
    void buildShareLink(`/p/${id}`).then((url) => {
      if (live) setLink(url)
    })
    return () => {
      live = false
    }
  }, [id])

  const copy = async () => {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      toast.success('Đã sao chép link')
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error('Không sao chép được. Hãy chọn và sao chép link thủ công.')
    }
  }

  const share = async () => {
    if (!link) return
    try {
      await navigator.share({ title: `Heo đất: ${name}`, text: `Cùng góp USDC vào heo đất “${name}”`, url: link })
    } catch {
      await copy()
    }
  }

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  return (
    <div className="glass-inner rounded-2xl p-3.5">
      <p className="mb-2 text-xs font-semibold" style={{ color: 'var(--muted)' }}>
        Link chia sẻ (ai cũng xem được, không cần ví)
      </p>
      <div className="flex items-center gap-2">
        <input
          readOnly
          value={link ?? 'Đang tạo link…'}
          onFocus={(event) => event.currentTarget.select()}
          aria-label="Link chia sẻ heo đất"
          className="mono min-w-0 flex-1 rounded-xl bg-white/70 px-3 py-2.5 text-xs outline-none"
          style={{ border: '1px solid var(--border)' }}
        />
        <button type="button" className="btn btn-ghost px-3" disabled={!link} onClick={() => void copy()} aria-label="Sao chép link">
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        </button>
        {canShare && (
          <button type="button" className="btn btn-ghost px-3" disabled={!link} onClick={() => void share()} aria-label="Chia sẻ">
            <Share2 className="size-4" />
          </button>
        )}
      </div>
    </div>
  )
}
