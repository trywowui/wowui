import { useEffect, useRef, useState } from "react"

import { Jelly } from "./jelly"
import { Sparks } from "./sparks"
import { unlockSound, voice } from "./sound"
import { spring, springLoop } from "./spring"
import "./theme.css"

const SOUND = { sound: true, volume: 0.3 }
const TRAVEL = 56

// Preview of the kit: a switch whose knob rides a spring, inside a jelly well that throws sparks
export default function Demo() {
  const well = useRef<HTMLDivElement>(null)
  const knob = useRef<HTMLSpanElement>(null)
  const fx = useRef<{ jelly: Jelly; sparks: Sparks } | null>(null)
  const [on, setOn] = useState(false)
  const [loop] = useState(() => {
    const sp = spring(240, 0.4)
    return {
      sp,
      run: springLoop([sp], {
        paint: () => knob.current?.style.setProperty("translate", `${sp.x.toFixed(2)}px 0`),
      }),
    }
  })

  useEffect(() => {
    const host = well.current
    if (!host) return
    const jelly = new Jelly(host, { scale: 1, radius: 22, border: 2, fill: "#111111", line: "#333333" })
    const fit = () => jelly.resize(host.offsetWidth, host.offsetHeight)
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(host)
    const sparks = new Sparks(host, { scale: 1, color: "#90d2ff", onImpact: (x, y, power) => jelly.tap(x, y, 0.25 * power, 18) })
    fx.current = { jelly, sparks }
    return () => {
      watch.disconnect()
      jelly.destroy()
      sparks.destroy()
      loop.run.stop()
      fx.current = null
    }
  }, [loop])

  const flip = () => {
    const next = !on
    setOn(next)
    loop.sp.to = next ? TRAVEL : 0
    loop.run.go()
    voice.toggle(SOUND, next)
    if (knob.current) fx.current?.sparks.zap(knob.current, next ? 1.2 : 0.7, false)
  }

  return (
    <main className="volt grid min-h-dvh place-items-center bg-(--volt-fill-rest) p-6 font-sans">
      <div ref={well} className="relative p-2">
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="Volt kit demo"
          onPointerDown={() => {
            unlockSound(SOUND)
            voice.down(SOUND)
          }}
          onClick={flip}
          className="relative z-1 block h-16 w-32 cursor-pointer rounded-(--volt-radius) bg-linear-to-b from-(--volt-fill) to-(--volt-fill-rest) outline-none focus-visible:ring-2 focus-visible:ring-(--volt-ink)"
        >
          <span
            ref={knob}
            className="absolute top-2 left-2 size-12 rounded-[10px] bg-linear-to-b from-(--volt-fill) to-(--volt-fill-hover) transition-colors duration-(--volt-fade) data-[on=true]:to-(--volt-accent)"
            data-on={on}
          />
        </button>
      </div>
    </main>
  )
}
