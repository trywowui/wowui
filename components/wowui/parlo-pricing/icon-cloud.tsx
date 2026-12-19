import { useId, type CSSProperties, type ReactNode } from "react"

import { cx } from "./cx"

type Art = (filter: string, id: (name: string) => string) => ReactNode

interface CloudIcon {
  /** Box in px, relative to the 420 x 479 stage */
  box: [left: number, top: number, width: number, height: number]
  /** Box on phones (under 810 px) when it differs */
  phone?: [left: number, top: number]
  rotate?: number
  z?: number
  /** Entrance delay in seconds; omit to only follow the cloud's own pop */
  delay?: number
  /** Rises this many px while it pops */
  rise?: number
  art: Art
}

const ink = "#121521"

const linear = (id: string, stops: string[], vertical = true) => (
  <linearGradient
    id={id}
    x1="0"
    y1="0"
    x2={vertical ? "0" : "1"}
    y2={vertical ? "1" : "0"}
  >
    {stops.map((color, i) => (
      <stop key={color + i} offset={i / (stops.length - 1)} stopColor={color} />
    ))}
  </linearGradient>
)

const icons: CloudIcon[] = [
  {
    box: [255, 329, 206, 248],
    phone: [265, 309],
    rotate: -15,
    z: 0,
    delay: 0.5,
    art: (f) => (
      <g filter={f} fill="none" strokeWidth="28">
        {["#7b61ff", "#ff5fa2", "#ff9f2e", "#19c7b5"].map((color, i) => (
          <circle
            key={color}
            cx="103"
            cy="124"
            r="52"
            stroke={color}
            pathLength="100"
            strokeDasharray="20 80"
            strokeDashoffset={-10 - i * 20}
          />
        ))}
      </g>
    ),
  },
  {
    box: [40, -107, 162, 159],
    z: 1,
    delay: 0.5,
    art: (f) => (
      <g filter={f} fill="none" stroke={ink} strokeWidth="10">
        <rect
          x="34"
          y="44"
          width="58"
          height="58"
          rx="18"
          transform="rotate(45 63 73)"
        />
        <rect
          x="70"
          y="56"
          width="58"
          height="58"
          rx="18"
          transform="rotate(45 99 85)"
        />
      </g>
    ),
  },
  {
    box: [140, 348, 194, 194],
    phone: [170, 374],
    rotate: 8,
    art: (f, id) => (
      <>
        <defs>{linear(id("bolt"), ["#ff8a45", "#ff5a2c"])}</defs>
        <path
          filter={f}
          d="M116 30 40 108h48l-12 56 80-78h-50Z"
          fill={`url(#${id("bolt")})`}
          stroke="#ff6a36"
          strokeWidth="10"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  {
    box: [-112, -79, 198, 198],
    z: 1,
    delay: 0.3,
    art: (f) => (
      <g filter={f} fill="#f43f75">
        <path
          fillRule="evenodd"
          d="M35 99a64 64 0 1 0 128 0 64 64 0 1 0-128 0Zm18 0a46 46 0 1 0 92 0 46 46 0 1 0-92 0Z"
        />
        <circle cx="78" cy="99" r="9" />
        <circle cx="99" cy="99" r="9" />
        <circle cx="120" cy="99" r="9" />
      </g>
    ),
  },
  {
    box: [293, -93, 266, 266],
    rotate: 19,
    z: 1,
    delay: 0.5,
    art: (f) => (
      <g
        filter={f}
        fill="none"
        stroke="#ff9c2a"
        strokeWidth="24"
        strokeLinecap="round"
      >
        <circle cx="112" cy="156" r="40" />
        <path d="m142 126 42-42" />
        <circle cx="194" cy="74" r="12" fill="#ff9c2a" />
      </g>
    ),
  },
  {
    box: [367, 72, 204, 204],
    rotate: 14,
    z: 1,
    delay: 0.4,
    art: (f) => (
      <g filter={f}>
        <rect x="36" y="52" width="132" height="100" rx="12" fill="#fbfaf7" />
        <path d="M36 74v66a12 12 0 0 0 12 12h20V96Z" fill="#19c7b5" />
        <path d="M168 74v66a12 12 0 0 1-12 12h-20V96Z" fill="#ff9f2e" />
        <path
          d="m46 66 56 44 56-44"
          fill="none"
          stroke="#7b61ff"
          strokeWidth="18"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    ),
  },
  {
    box: [230, -112, 175, 174],
    rotate: -30,
    z: 1,
    delay: 0.4,
    art: (f) => (
      <g filter={f}>
        <path
          d="M66 64V50a22 22 0 0 1 44 0v14"
          fill="none"
          stroke="#5fae33"
          strokeWidth="9"
        />
        <path
          d="M40 62h96l8 88H32Z"
          fill="#86d04f"
          stroke="#86d04f"
          strokeWidth="8"
          strokeLinejoin="round"
        />
        <path
          d="M88 130c-18-11-26-21-26-31a12 12 0 0 1 26-5 12 12 0 0 1 26 5c0 10-8 20-26 31Z"
          fill="#fff"
        />
      </g>
    ),
  },
  {
    box: [-157, 171, 208, 209],
    rotate: -9,
    z: 1,
    delay: 0.3,
    art: (f) => (
      <g filter={f}>
        <rect x="44" y="44" width="54" height="54" rx="17" fill="#38bdf8" />
        <rect x="110" y="44" width="54" height="54" rx="17" fill="#ff5fa2" />
        <rect x="44" y="110" width="54" height="54" rx="17" fill="#ffc23d" />
        <rect x="110" y="110" width="54" height="54" rx="17" fill="#34d399" />
      </g>
    ),
  },
  {
    box: [-93, 231, 188, 220],
    phone: [-73, 247],
    rotate: -40,
    z: 1,
    delay: 0.4,
    art: (f, id) => (
      <>
        <defs>
          {linear(id("guide"), ["#ffc6a8", "#ff3d5a"])}
          {linear(id("guide-back"), ["#ffd9c4", "#ff6f7f"])}
        </defs>
        <g filter={f}>
          <rect
            x="30"
            y="34"
            width="100"
            height="160"
            rx="3"
            fill={`url(#${id("guide-back")})`}
            transform="rotate(-6 80 114)"
          />
          <rect
            x="56"
            y="44"
            width="103"
            height="160"
            rx="3"
            fill={`url(#${id("guide")})`}
          />
        </g>
        <text
          x="70"
          y="78"
          fill="#fff"
          fontSize="17"
          fontWeight="600"
          letterSpacing="-0.3"
        >
          <tspan x="70">Field</tspan>
          <tspan x="70" dy="19">
            Guide
          </tspan>
        </text>
        <text x="70" y="118" fill="#ff3d5a" fontSize="10" fontWeight="600">
          v2.1
        </text>
      </>
    ),
  },
  {
    box: [367, 198, 188, 188],
    rotate: -15,
    z: 1,
    delay: 0.5,
    art: (f) => (
      <g filter={f}>
        <rect
          x="34"
          y="34"
          width="120"
          height="120"
          rx="14"
          fill="#f8f7f4"
          stroke={ink}
          strokeWidth="9"
        />
        <path
          d="M70 62h30a22 22 0 0 1 0 44H86v26H70Zm16 14v16h13a8 8 0 0 0 0-16Z"
          fill={ink}
        />
      </g>
    ),
  },
  {
    box: [2, 339, 210, 210],
    phone: [-8, 355],
    rotate: -16,
    z: 2,
    delay: 0.4,
    art: (f) => (
      <text
        filter={f}
        x="105"
        y="152"
        textAnchor="middle"
        fontSize="124"
        fontWeight="800"
        letterSpacing="-4"
        fill={ink}
      >
        AI
      </text>
    ),
  },
  {
    box: [337, 114, 212, 212],
    rotate: 9,
    z: 2,
    delay: 0.4,
    art: (f, id) => (
      <>
        <defs>{linear(id("layers"), ["#d9f99d", "#6ee7b7", "#67e8f9"])}</defs>
        <g filter={f} fill={`url(#${id("layers")})`} stroke="none">
          <path d="M98.6 108.3a16 16 0 0 1 14.8 0l70.5 38.4c7 3.8 7 13.8 0 17.6l-70.5 38.4a16 16 0 0 1-14.8 0L28.1 164.3c-7-3.8-7-13.8 0-17.6Z" />
          <path d="M98.6 66.3a16 16 0 0 1 14.8 0l70.5 38.4c7 3.8 7 13.8 0 17.6l-70.5 38.4a16 16 0 0 1-14.8 0L28.1 122.3c-7-3.8-7-13.8 0-17.6Z" />
        </g>
      </>
    ),
  },
  {
    box: [-115, 130, 161, 161],
    rotate: -11,
    z: 4,
    delay: 0.3,
    rise: 50,
    art: (f, id) => (
      <>
        <defs>{linear(id("folder"), ["#9dd8ff", "#5bb8ff"])}</defs>
        <path
          filter={f}
          fill={`url(#${id("folder")})`}
          d="M30 40h36c10 0 9 12 19 12h46a8 8 0 0 1 8 8v66a8 8 0 0 1-8 8H30a8 8 0 0 1-8-8V48a8 8 0 0 1 8-8Z"
        />
      </>
    ),
  },
  {
    box: [-114, 37, 160, 160],
    z: 3,
    delay: 0.5,
    art: (f, id) => (
      <>
        <defs>{linear(id("play"), ["#6aa8ff", "#e879f9"])}</defs>
        <circle
          filter={f}
          cx="80"
          cy="80"
          r="62"
          fill={`url(#${id("play")})`}
        />
        <path
          filter={f}
          d="M68 56 106 80 68 104Z"
          fill="#fff"
          stroke="#fff"
          strokeWidth="10"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  {
    box: [137, -83, 172, 132],
    z: 3,
    delay: 0.5,
    art: (f, id) => (
      <>
        <defs>{linear(id("cloud"), ["#5cc8ff", "#1d9bf0"])}</defs>
        <g filter={f} fill={`url(#${id("cloud")})`}>
          <circle cx="58" cy="74" r="30" />
          <circle cx="90" cy="54" r="36" />
          <circle cx="124" cy="72" r="30" />
          <rect x="36" y="70" width="110" height="38" rx="19" />
        </g>
      </>
    ),
  },
  {
    box: [353, 309, 188, 188],
    rotate: -7,
    delay: 0.3,
    rise: 50,
    art: (f) => (
      <g filter={f}>
        <path
          d="M42 140c0-46 104-30 98-76-4-28-42-28-44 0"
          fill="none"
          stroke="#ff5fa2"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <rect x="31" y="136" width="22" height="30" rx="7" fill="#ff5fa2" />
      </g>
    ),
  },
  {
    box: [-132, 305, 186, 186],
    rotate: 7,
    delay: 0.3,
    rise: 50,
    art: (f) => (
      <g filter={f} fill="#6d4aff">
        {Array.from({ length: 8 }, (_, i) => (
          <circle
            key={i}
            cx={93 + 57.5 * Math.cos((i * Math.PI) / 4)}
            cy={93 + 57.5 * Math.sin((i * Math.PI) / 4)}
            r="12.5"
          />
        ))}
      </g>
    ),
  },
  {
    box: [-8, -109, 173, 174],
    z: 3,
    delay: 0.3,
    rise: 50,
    art: (f) => (
      <path
        filter={f}
        fill="#34c77b"
        d="M44 30c6-3 13-1 17 5l15 25c4 6 2 13-3 17l-10 8c8 17 21 30 38 38l8-10c4-5 11-7 17-3l25 15c6 4 8 11 5 17l-6 11c-5 9-15 14-25 12-50-9-89-48-98-98-2-10 3-20 12-25Z"
      />
    ),
  },
  {
    box: [-98, 340, 182, 182],
    phone: [92, 370],
    rotate: -12,
    z: 2,
    delay: 0.3,
    rise: 50,
    art: (f) => (
      <path
        filter={f}
        fill="#ffc233"
        stroke="#ffc233"
        strokeWidth="6"
        strokeLinejoin="round"
        d="M91 24c5 46 20 62 66 67-46 5-61 20-66 66-5-46-20-61-66-66 46-5 61-21 66-67Z"
      />
    ),
  },
]

// Sits behind the card, centred on the 420 px stage; pops in (keyframes in parlo-pricing.css)
const CLOUD = cx(
  "pointer-events-none absolute top-0 left-[calc(50%-210px)] z-1 h-[479px] w-[420px]",
  "parlo-pricing-cloud"
)

// Placed by the custom properties set per icon; phones use --pl and --pt when an icon moves
const ICON = cx(
  "absolute top-(--t) left-(--l) transform-[translateY(0)_rotate(var(--r))_scale(1)] overflow-visible",
  "[@media(max-width:809.98px)]:top-[var(--pt,var(--t))] [@media(max-width:809.98px)]:left-[var(--pl,var(--l))]",
  // entrance: icons with data-pop spring in after the cloud
  "parlo-pricing-icon"
)

/** The ring of 3D app icons around the plan card. Decorative. */
export function IconCloud() {
  const uid = useId().replace(/:/g, "")
  const filter = `pp-puff-${uid}`
  const id = (name: string) => `pp-${name}-${uid}`

  return (
    <div className={CLOUD} aria-hidden="true">
      <svg className="absolute" width="0" height="0">
        <filter
          id={filter}
          x="-35%"
          y="-35%"
          width="170%"
          height="185%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur in="SourceAlpha" stdDeviation="8.9" />
          <feOffset dy="10.6" result="drop" />
          <feFlood floodColor="#2b2014" floodOpacity="0.15" />
          <feComposite in2="drop" operator="in" result="shadow" />
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.8" result="edge" />
          <feOffset in="edge" dx="-3.5" dy="-3.5" />
          <feComposite
            in2="SourceAlpha"
            operator="arithmetic"
            k2="-1"
            k3="1"
            result="rim"
          />
          <feFlood floodColor="#2b0a1a" floodOpacity="0.25" />
          <feComposite in2="rim" operator="in" result="shade" />
          <feOffset in="edge" dx="3.5" dy="3.5" />
          <feComposite
            in2="SourceAlpha"
            operator="arithmetic"
            k2="-1"
            k3="1"
            result="lip"
          />
          <feFlood floodColor="#fff" floodOpacity="0.4" />
          <feComposite in2="lip" operator="in" result="light" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="shade" />
            <feMergeNode in="light" />
          </feMerge>
        </filter>
      </svg>
      {icons.map(
        (
          {
            box: [left, top, width, height],
            phone,
            rotate = 0,
            z,
            delay,
            rise,
            art,
          },
          i
        ) => (
          <svg
            key={i}
            className={ICON}
            data-pop={delay === undefined ? undefined : ""}
            viewBox={`0 0 ${String(width)} ${String(height)}`}
            style={
              {
                "--l": `${String(left)}px`,
                "--t": `${String(top)}px`,
                "--pl": phone ? `${String(phone[0])}px` : undefined,
                "--pt": phone ? `${String(phone[1])}px` : undefined,
                "--r": `${String(rotate)}deg`,
                "--d": delay === undefined ? undefined : `${String(delay)}s`,
                "--y0": rise ? `${String(rise)}px` : undefined,
                width,
                height,
                zIndex: z,
              } as CSSProperties
            }
          >
            {art(`url(#${filter})`, id)}
          </svg>
        )
      )}
    </div>
  )
}
