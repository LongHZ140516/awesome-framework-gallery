import { memo } from 'react'

// A wireframe plot printed on the same stack of sheets on both sides of the inbox.
const ticks = Array.from({ length: 21 }, (_, i) => i / 20)
function project(x: number, y: number) {
  const height =
    62 * Math.exp(-((x - 0.56) ** 2 * 14 + (y - 0.63) ** 2 * 19)) +
    26 * Math.exp(-((x - 0.26) ** 2 * 24 + (y - 0.23) ** 2 * 24))
  return [Math.round(14 + x * 118 + y * 61), Math.round(62 + x * 42 - y * 34 - height)].join(',')
}
const lines = ticks.map((y) => ticks.map((x) => project(x, y)).join(' '))
const cross = ticks.map((x) => ticks.map((y) => project(x, y)).join(' '))

export default memo(function ResearchPrints() {
  return (
    <span className="research-prints" aria-hidden="true">
      <span className="sketch print-back">
        <svg viewBox="0 0 210 114" fill="none">
          <g stroke="currentColor">
            <path d="M12 10V101H198" />
            <path d="M14 82L40 60L56 65L94 30L150 34L194 19" strokeWidth="2" />
          </g>
          {[
            [21, 74],
            [33, 57],
            [39, 67],
            [49, 46],
            [82, 22],
            [103, 28],
            [115, 42],
            [135, 35],
            [155, 29],
            [178, 25],
            [191, 16],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r={4} fill="currentColor" />
          ))}
        </svg>
      </span>
      <span className="sketch print-mid">
        <svg viewBox="0 0 210 114" fill="none" stroke="currentColor">
          <path d="M18 54H63L90 18H162M63 54L92 90H161M142 18L164 54H198M142 90L164 54" />
          {[18, 54, 90].map((y) => (
            <g key={y}>
              <rect x="147" y={y - 10} width="44" height="20" rx="4" fill="#f1cd94" />
              <circle cx="120" cy={y} r="7" fill="currentColor" />
            </g>
          ))}
        </svg>
      </span>
      <span className="sketch print-front">
        <svg viewBox="0 0 210 114" fill="none">
          <path d="M14 62V7M14 62L75 28L194 70" stroke="#cc9e82" strokeDasharray="3 3" />
          {lines.map((line, i) => (
            <polyline key={i} points={line} stroke="#b64a2b" strokeWidth="1.25" />
          ))}
          {cross.map((line, i) => (
            <polyline key={i} points={line} stroke="#d3734d" strokeWidth=".95" />
          ))}
        </svg>
        <span>
          <i>Fig. 01</i>
          <b />
          <b />
          <b />
          <b />
        </span>
      </span>
    </span>
  )
})
