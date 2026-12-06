// A decorative network following Morocco's Atlantic coast and inland cities.
const outline = [
  [343, 38],
  [365, 58],
  [400, 65],
  [439, 55],
  [456, 77],
  [451, 117],
  [473, 145],
  [458, 181],
  [421, 209],
  [395, 243],
  [357, 267],
  [330, 305],
  [295, 314],
  [274, 354],
  [246, 382],
  [232, 424],
  [184, 424],
  [184, 469],
  [101, 469],
  [118, 429],
  [143, 390],
  [166, 356],
  [190, 321],
  [218, 291],
  [237, 259],
  [250, 225],
  [252, 196],
  [270, 163],
  [295, 140],
  [316, 111],
  [324, 79],
]

const cities = [
  [343, 62],
  [329, 113],
  [303, 159],
  [281, 191],
  [357, 157],
  [391, 151],
  [435, 126],
  [306, 243],
  [258, 291],
  [338, 274],
  [225, 337],
  [189, 388],
  [150, 432],
]

const connections = [
  [0, 1],
  [0, 4],
  [1, 2],
  [1, 4],
  [2, 3],
  [2, 4],
  [3, 7],
  [3, 8],
  [4, 5],
  [4, 7],
  [5, 6],
  [5, 7],
  [5, 9],
  [7, 8],
  [7, 9],
  [8, 9],
  [8, 10],
  [9, 10],
  [10, 11],
  [11, 12],
]

export default function MoroccoNetwork() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 580 510"
      className="pointer-events-none absolute inset-0 -z-10 m-auto h-full max-h-[610px] w-full max-w-[700px] rotate-[13deg] scale-110 text-[#173fdb] opacity-[0.38]"
      fill="none"
    >
      <polygon
        points={outline.map((point) => point.join(",")).join(" ")}
        stroke="currentColor"
        strokeWidth="1"
        strokeLinejoin="round"
        strokeDasharray="2 7"
      />
      {connections.map(([from, to], index) => (
        <line
          key={`${from}-${to}`}
          x1={cities[from][0]}
          y1={cities[from][1]}
          x2={cities[to][0]}
          y2={cities[to][1]}
          stroke={index % 2 === 0 ? "#ff5d39" : "currentColor"}
          strokeWidth="0.8"
        />
      ))}
      {outline.map(([cx, cy], index) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r="2"
          fill={index % 2 === 0 ? "#ff5d39" : "currentColor"}
        />
      ))}
      {cities.map(([cx, cy], index) => (
        <g
          key={`${cx}-${cy}`}
          className={index % 2 === 1 ? "text-[#ff5d39]" : undefined}
        >
          <circle
            cx={cx}
            cy={cy}
            r="9"
            stroke="currentColor"
            strokeWidth="0.8"
          />
          <circle cx={cx} cy={cy} r="3.5" fill="currentColor" />
        </g>
      ))}
    </svg>
  )
}
