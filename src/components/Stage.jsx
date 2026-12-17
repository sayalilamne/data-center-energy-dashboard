import { useEffect, useRef } from 'react'

const MS = 800
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const glides = () => innerWidth > 760 && matchMedia('(pointer: fine)').matches && !still()

// Holds the fixed inputs bar and full-screen scenes. Scrolling past the end of one scene
// glides the next one up over it while the first fades. Tall scenes scroll normally until their end.
export default function Stage({ bar, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const lab = ref.current, root = document.documentElement
    const inputs = lab.querySelector('.inputs'), scenes = [...lab.querySelectorAll('.scene')]
    let last = scrollY, raf = 0, moving = false, cooling = false, dragging = false, wheelAt = 0, wheelBy = 0, coolEnd = 0, timer = 0

    const top = () => 68 + (innerWidth > 760 ? inputs.offsetHeight : 0)
    const bounds = () => {
      const t = top()
      return scenes.map((s) => {
        const r = s.getBoundingClientRect(), start = r.top + scrollY - t
        return [start, Math.max(start, r.bottom + scrollY - innerHeight)]
      })
    }
    const paint = () => {
      const b = bounds(), y = scrollY, quiet = still()
      scenes.forEach((s, i) => {
        const el = s.firstElementChild, next = b[i + 1]
        const p = next && !quiet ? Math.max(0, Math.min(1, (y - b[i][1]) / (next[0] - b[i][1]))) : 0
        el.style.opacity = p ? Math.max(0, 1 - p * 1.5) : ''
        el.style.transform = p ? `translateY(${p * (next[0] - b[i][1]) * 0.45}px) scale(${1 - p * 0.04})` : ''
      })
      lab.classList.toggle('over-dark', scenes.at(-1).getBoundingClientRect().top < top() + 26)
    }
    const free = () => { cooling = false; clearTimeout(timer); root.style.overflowY = '' }
    const cool = () => { if (performance.now() - wheelAt > 110 || performance.now() > coolEnd) free(); else timer = setTimeout(cool, 40) }
    const go = (to) => {
      cancelAnimationFrame(raf); clearTimeout(timer)
      const from = scrollY, t0 = performance.now()
      moving = true
      root.style.overflowY = 'hidden' // the glide owns the scroll until it lands
      const tick = (now) => {
        const t = Math.max(0, Math.min(1, (now - t0) / MS))
        scrollTo({ top: from + (to - from) * (1 - (1 - t) ** 4), behavior: 'instant' })
        if (t < 1) { raf = requestAnimationFrame(tick); return }
        moving = false; last = scrollY
        cooling = true; coolEnd = now + 900; cool() // wait out leftover trackpad momentum
      }
      raf = requestAnimationFrame(tick)
    }
    const jump = (i) => {
      const to = i === 0 ? 0 : bounds()[i][0]
      glides() ? go(to) : scrollTo({ top: to, behavior: still() ? 'instant' : 'smooth' })
    }

    const onScroll = () => {
      paint()
      const y = scrollY, was = last, d = y - last
      last = y
      if (moving || cooling || dragging || !d || !glides()) return
      const b = bounds()
      // between two scenes, or flung right past the gap in one go
      const flung = performance.now() - wheelAt < 250
      const i = b.findIndex(([, end], k) => {
        if (!b[k + 1]) return false
        const a = end + 10, z = b[k + 1][0] - 10
        return (y > a && y < z) || (flung && ((was <= a && y >= z) || (was >= z && y <= a)))
      })
      if (i >= 0) go(d > 0 ? b[i + 1][0] : b[i][1])
    }
    const onWheel = (e) => {
      const by = Math.abs(e.deltaY)
      if (cooling && by > wheelBy * 1.5 + 4) free() // a fresh push, not momentum
      wheelAt = performance.now(); wheelBy = by; dragging = false
    }
    const onDown = (e) => { dragging = e.clientX >= root.clientWidth }
    const onMove = (e) => { if (!e.buttons) dragging = false }
    const onJump = (e) => jump(e.detail)

    const ro = new ResizeObserver(() => { lab.style.setProperty('--bar', top() + 'px'); paint() })
    ro.observe(inputs); ro.observe(lab)
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('wheel', onWheel, { passive: true })
    addEventListener('mousedown', onDown); addEventListener('mousemove', onMove); addEventListener('stage', onJump)
    return () => {
      cancelAnimationFrame(raf); free(); ro.disconnect()
      removeEventListener('scroll', onScroll); removeEventListener('wheel', onWheel)
      removeEventListener('mousedown', onDown); removeEventListener('mousemove', onMove); removeEventListener('stage', onJump)
    }
  }, [])

  return <div className="lab" ref={ref}>{bar}{children}</div>
}

export const toScene = (i) => dispatchEvent(new CustomEvent('stage', { detail: i }))

export function Scene({ title, next, dark, children }) {
  return (
    <section className={'scene' + (dark ? ' dark' : '')}>
      <div className={dark ? 'wide' : 'wrap'}>
        <h2>{title}</h2>
        {children}
      </div>
      {next && <button className="next" onClick={() => toScene(next[0])} aria-label={'Go to ' + next[1]}><svg width="22" height="12" viewBox="0 0 22 12"><path d="M2 2l9 8 9-8" /></svg></button>}
    </section>
  )
}
