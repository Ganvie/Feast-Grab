import { foodURL } from "../engine/FoodSprites";
import type { FoodStyle } from "../data/foods";
export function Mascot({ foodStyle }: { foodStyle: FoodStyle }) {
  return (
    <svg viewBox="0 0 360 265" role="img" aria-label="包子大厨和一笼点心">
      <defs>
        <linearGradient id="bun" x2="0" y2="1">
          <stop stopColor="#fffef4" />
          <stop offset=".72" stopColor="#fff1c7" />
          <stop offset="1" stopColor="#ffb25f" />
        </linearGradient>
        <linearGradient id="basket">
          <stop stopColor="#d96a23" />
          <stop offset=".25" stopColor="#ffb438" />
          <stop offset=".65" stopColor="#ffcd59" />
          <stop offset="1" stopColor="#df6c16" />
        </linearGradient>
      </defs>
      <ellipse
        cx="180"
        cy="241"
        rx="145"
        ry="15"
        fill="#b6581b"
        opacity=".21"
      />
      <g fill="var(--spark, #ffb019)" stroke="#fffcef" strokeWidth="3">
        {[
          [38, 87],
          [304, 47],
          [324, 133],
          [65, 22],
          [44, 214],
          [289, 221],
        ].map(([x, y]) => (
          <path
            key={x}
            transform={"translate(" + x + " " + y + ")"}
            d="M0 -16 Q2 -3 12 0 Q2 2 0 16 Q-2 2 -12 0 Q-2 -3 0 -16Z"
          />
        ))}
      </g>
      <g fill="none" stroke="#fffdf0" strokeWidth="8" strokeLinecap="round">
        <path d="M79 118C103 89 54 90 76 59M273 104C296 83 252 85 268 55" />
      </g>
      <g stroke="#67291b" strokeWidth="5" strokeLinejoin="round">
        <path d="M49 163V211C52 259 308 259 311 211V163Z" fill="url(#basket)" />
        <path
          d="M50 186C77 230 283 230 310 186M51 203C78 246 282 246 309 203"
          strokeWidth="3"
          fill="none"
          stroke="#b8541d"
        />
        <ellipse cx="180" cy="162" rx="132" ry="41" fill="#ffe288" />
        <ellipse cx="180" cy="162" rx="124" ry="33" fill="#ad4a1f" />
        <g transform="rotate(-6 180 103)">
          <path
            d="M102 111C96 53 153 49 174 34Q194 29 209 56C248 61 274 101 256 139C232 184 101 183 102 111Z"
            fill="url(#bun)"
          />
          <path
            d="M125 78Q146 69 153 65M164 76Q166 65 177 62M202 64L217 75"
            fill="none"
            stroke="#e2a162"
            strokeLinecap="round"
          />
          <g transform="rotate(14 173 55)">
            <path
              d="M140 55V38C111 35 127 2 152 14C162 -3 190 1 196 12C225 1 235 37 209 40V57Z"
              fill="#fffef7"
            />
            <path d="M143 46H205" stroke="#ffc69b" />
          </g>
          <g fill="#462118" stroke="none">
            <ellipse cx="145" cy="106" rx="7.5" ry="11" />
            <ellipse cx="212" cy="106" rx="7.5" ry="11" />
            <circle cx="143" cy="102" fill="white" r="3" />
            <circle cx="210" cy="102" fill="white" r="3" />
            <ellipse fill="#ff967a" cx="128" cy="121" rx="11" ry="7" />
            <ellipse fill="#ff967a" cx="231" cy="121" rx="11" ry="7" />
          </g>
          <path
            d="M164 116Q179 121 194 116C194 146 165 146 164 116Z"
            fill="#f25a52"
            strokeWidth="4"
          />
        </g>
        <g fill="url(#bun)">
          <ellipse cx="105" cy="140" rx="20" ry="17" />
          <ellipse cx="254" cy="132" rx="20" ry="17" />
        </g>
      </g>
      {[
        [3, 14, 110, 83, -25],
        [4, 67, 130, 75, 17],
        [1, 105, 135, 79, -15],
        [2, 163, 128, 83, 6],
        [17, 208, 119, 88, 14],
        [16, 259, 108, 80, 23],
      ].map(([i, x, y, n, a]) => (
        <image
          key={i}
          href={foodURL(i, foodStyle)}
          x={x}
          y={y}
          width={n}
          height={n}
          transform={
            "rotate(" + a + " " + (x + n / 2) + " " + (y + n / 2) + ")"
          }
        />
      ))}
      <rect
        x="137"
        y="203"
        width="86"
        height="33"
        rx="10"
        fill="var(--plaque, #da3b21)"
        stroke="var(--plaque-edge, #762619)"
        strokeWidth="3"
      />
      <text
        x="180"
        y="226"
        textAnchor="middle"
        fill="var(--plaque-ink, #ffe5a1)"
        fontSize="18"
        fontWeight="900"
        letterSpacing="3"
      >
        好 味
      </text>
    </svg>
  );
}
