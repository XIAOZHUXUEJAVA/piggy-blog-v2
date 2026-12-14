export function Engine() { return (<>
        {/* The V-twin sits directly below the tank, ahead of the seat. */}
        <path
          d="m206 153 16-6 29 4 13 33-16 16h-33l-17-18Z"
          fill="url(#cruiser-engine)"
          stroke="#18272b"
          strokeWidth="2"
        />
        <path d="m222 169-25-43 20-11 25 42m-1 8 17-47 23 9-21 47" fill="#2b363a" stroke="#17272b" strokeWidth="2" />
        <path
          d="m194 125 24-13 6 10-25 13Zm62-10 28 11-4 11-28-12Z"
          fill="url(#cruiser-chrome)"
          stroke="#657471"
          strokeWidth="1.5"
        />
        <path
          d="m201 136 24-12m-21 17 24-12m-21 17 24-12m-21 17 24-12m-21 17 24-12m-21 17 24-12m18-16 27 10m-29-4 27 10m-29-4 27 10m-29-4 27 10m-29-4 27 10m-29-4 27 10"
          stroke="#8c9c98"
          strokeWidth="2"
        />
        <path d="m208 129 21 35m39-33-15 35" stroke="#c1c9bd" strokeWidth="2.2" />
        <path d="m205 116-3-6m66 9 3-7" stroke="#ccd0bf" strokeWidth="3" />
        <path d="m203 110-5-3m73 5 7-5" stroke="#313d3d" strokeWidth="2" />
        <circle cx="240" cy="137" r="14" fill="#252f33" stroke="#66746f" strokeWidth="2" />
        <circle cx="240" cy="137" r="8" fill="#a8b3a6" stroke="#d9ded0" strokeWidth="1.5" />
        <circle cx="240" cy="137" r="4" fill="#3c4c4b" />
        <ellipse cx="231" cy="179" rx="23" ry="20" fill="url(#cruiser-engine)" stroke="#18292d" strokeWidth="2.5" />
        <circle cx="231" cy="179" r="15" fill="url(#cruiser-chrome)" stroke="#7d8e86" strokeWidth="1.5" />
        <circle cx="231" cy="179" r="9" fill="#586c69" stroke="#d5dbcd" />
        <path d="m228 179 6-1" stroke="#e6e8db" strokeWidth="2" />
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <circle
            key={angle}
            cx={231 + 19 * Math.cos((angle * Math.PI) / 180)}
            cy={179 + 16 * Math.sin((angle * Math.PI) / 180)}
            r="1.5"
            fill="#a2afa2"
            stroke="none"
          />
        ))}
        <path d="m193 175-16 3-9 13 17 8 27-4" fill="#455552" stroke="#213336" strokeWidth="2" />
        <path d="m179 184 19 4" stroke="#8b9c8e" strokeWidth="1.5" />

</>); }
export function Exhaust() { return (<>
        {/* Both headers leave a cylinder port, sweep around the crankcase and enter a silencer. */}
        <path
          d="M219 141c2 10 20 14 28 27 10 17 5 33-18 33h-44M275 141c14 17 23 41 10 59-10 14-29 20-55 20h-48"
          stroke="#18262b"
          strokeWidth="10"
        />
        <path
          d="M219 141c2 10 20 14 28 27 10 17 5 33-18 33h-44M275 141c14 17 23 41 10 59-10 14-29 20-55 20h-48"
          stroke="url(#cruiser-chrome)"
          strokeWidth="6.5"
        />
        <path d="M220 143c4 9 21 14 27 27m29-26c9 14 17 32 11 46" stroke="#d0c4a0" strokeWidth="2" />
        <path
          d="M248 181c1 10-6 17-19 17h-33m87 3c-12 12-31 16-53 16h-36"
          stroke="#d6ddcc"
          strokeWidth="1.1"
          opacity="0.7"
        />
        {/* Flanges, a shared frame hanger and two straps make the exhaust attachment visible. */}
        <path d="m214 142 8-4m49 5 8-5" stroke="#253739" strokeWidth="4" />
        <circle cx="215" cy="139" r="1.5" fill="#c7d0bf" stroke="none" />
        <circle cx="278" cy="139" r="1.5" fill="#c7d0bf" stroke="none" />
        <path d="m161 175-9 10-3 13 3 20" stroke="#1f2e31" strokeWidth="6" />
        <path d="m161 176-7 10-3 11 3 21" stroke="#8f9e91" strokeWidth="2.5" />
        <circle cx="161" cy="176" r="3.5" fill="url(#cruiser-chrome)" stroke="#344841" strokeWidth="1.2" />
        <circle cx="161" cy="176" r="1.1" fill="#273a37" stroke="none" />
        <path
          d="m183 197 8 1v7l-8-1Zm-3 19 9 1v7l-9-1Z"
          fill="url(#cruiser-chrome)"
          stroke="#53665e"
          strokeWidth="1.2"
        />
        {/* Two deep, brushed-metal silencers sit low and stretch across the rear wheel. */}
        <path d="M57 184l111 9q10 1 10 9v4q0 6-10 5L56 202q-11-1-11-9v-1q0-8 12-8Z" fill="url(#cruiser-pipe)" stroke="#1c2b2e" strokeWidth="2.4" />
        <path d="M58 205l110 9q10 1 10 9v3q0 6-10 5L57 223q-11-1-11-9v-1q0-8 12-8Z" fill="url(#cruiser-pipe)" stroke="#1c2b2e" strokeWidth="2.4" />
        <path d="m63 188 101 8m-101 13 100 8" stroke="#d8d7c8" strokeWidth="1.3" opacity="0.85" />
        <path d="m61 199 102 7m-101 13 101 7" stroke="#46534d" strokeWidth="1.1" />
        <path d="m148 194-1 10m4 10-1 10" stroke="#a9b4a5" strokeWidth="3.5" />
        <path d="m150 195-1 8m4 11-1 8" stroke="#3f544b" strokeWidth="1" />
        <ellipse
          cx="101"
          cy="195"
          rx="4"
          ry="7"
          fill="url(#cruiser-chrome)"
          stroke="#53665e"
          strokeWidth="1.2"
          transform="rotate(8 101 195)"
        />
        <ellipse
          cx="101"
          cy="195"
          rx="2"
          ry="4.5"
          fill="#172629"
          stroke="#64776a"
          strokeWidth="0.8"
          transform="rotate(8 101 195)"
        />
        <ellipse
          cx="101"
          cy="215"
          rx="4"
          ry="7"
          fill="url(#cruiser-chrome)"
          stroke="#53665e"
          strokeWidth="1.2"
          transform="rotate(8 101 215)"
        />
        <ellipse
          cx="101"
          cy="215"
          rx="2"
          ry="4.5"
          fill="#172629"
          stroke="#64776a"
          strokeWidth="0.8"
          transform="rotate(8 101 215)"
        />
        {/* Forward control and footboard overlap the front header. */}
        <path d="m260 194 15-2 7 5-21 3Z" fill="#535e58" stroke="#223531" strokeWidth="1.5" />
        <path d="m262 196 14-1" stroke="#acb8a5" />

</>); }
