export function RearFender() {
  return (
    <g>
      {/* Both fender edges share the rear wheel's axle, leaving a close, even tire gap. */}
      <path d="M41 150a68 68 0 0 1 118 0q6-2 9-8l8-16q2-5-4-5l-9 2q-5 1-7 6l-6 27a58 58 0 0 0-100 0Z" fill="url(#cruiser-fender)" stroke="#473e32" strokeWidth="2" />
      <path d="M45 150a64 64 0 0 1 110 0q5-2 7-7l6-14" stroke="#fff0d3" strokeWidth="1.5" opacity="0.9" />
      <path d="M48 153a60 60 0 0 1 104 0" stroke="#b39670" strokeWidth="1.1" opacity="0.8" />
      <path d="m52 151 11 3-7 12-13-3Z" fill="url(#cruiser-metal)" stroke="#1b2426" strokeWidth="1.2" />
      <path d="M56 150h12v6H56Z" fill="#b76d50" stroke="#41372f" strokeWidth="1" />
      <circle cx="73" cy="151" r="3" fill="#d19a59" stroke="#574a38" />
    </g>
  );
}

export function Saddle() {
  return (
    <g>
      {/* Low, cushioned saddle: rounded top, tapered front and quiet double-stitched edge. */}
      <path d="M112 112c6-10 18-15 31-15 9 0 16 4 23 8 11 3 24 0 34-2 7-1 12 2 13 7l-5 7c-14 3-25 3-38 2-21-1-39 5-51 2-7-1-10-4-7-9Z" fill="url(#cruiser-leather)" stroke="#3b2b25" strokeWidth="2" />
      <path d="M118 109c9-7 17-9 25-8 9 1 14 4 21 7 13 4 29-2 41-2" stroke="#d59a73" strokeWidth="1.1" />
      <path d="M120 116c17 2 31-2 47-1 17 1 29 0 42-3" stroke="#e1b092" strokeWidth="0.8" strokeDasharray="1.6 2.5" opacity="0.8" />
      <path d="m124 105 4 8m10-11 4 10m13-11 4 10m14-9 3 8m13-7 3 6" stroke="#784b3a" strokeWidth="0.8" opacity="0.75" />
    </g>
  );
}

export function Tank() {
  return (
    <g>
      {/* Long, calm tank shoulder tapers into the steering head instead of stopping short. */}
      <path d="M190 99c8-15 24-25 42-31 19-6 38-4 49 5 6 5 8 11 5 19-3 9-12 18-23 23-18 5-43 2-59-3-9-3-16-7-14-13Z" fill="url(#cruiser-tank)" stroke="#564632" strokeWidth="2.1" />
      <path d="M197 94c10-11 25-19 40-22 15-3 29-1 36 5" stroke="#fff4df" strokeWidth="1.5" opacity="0.88" />
      <path d="M199 98c12-10 26-16 41-19 11-2 21-1 29 1" stroke="#fff9ed" strokeWidth="3" opacity="0.21" />
      <path d="M196 107c17 6 40 8 59 4 9-3 16-8 21-14" stroke="#a2845c" strokeWidth="1.1" />
      <path d="M199 108c18 5 39 6 56 3" stroke="#8e6848" strokeWidth="1.1" />
      {/* Satin chrome filler cap, set into the crown. */}
      <ellipse cx="237" cy="71" rx="6.5" ry="2.5" fill="url(#cruiser-chrome)" stroke="#554c3d" strokeWidth="0.8" transform="rotate(-10 237 71)" />
      <path d="M234 70q3-2 6-1" stroke="#fff5dc" strokeWidth="0.8" />
      {/* Small restrained maker badge keeps the broad tank from feeling blank. */}
      <path d="m257 91 4-2 4 2v4l-4 3-4-3Z" fill="#805b3c" stroke="#e7cfaa" strokeWidth="0.8" />
      <path d="m259 92 2-1 2 1v2l-2 2-2-2Z" fill="none" stroke="#f1dfc1" strokeWidth="0.65" />
    </g>
  );
}

export function FrontFender() {
  return (
    <g>
      {/* The front mudguard follows the front tire on the same concentric arc. */}
      <path d="M276 153a64 64 0 0 1 110 0l-8 5a55 55 0 0 0-94 0Z" fill="url(#cruiser-fender)" stroke="#473e32" strokeWidth="2" />
      <path d="M280 153a60 60 0 0 1 102 0" stroke="#fff0d3" strokeWidth="1.4" />
      <path d="M284 156a53 53 0 0 1 94 0" stroke="#b39670" strokeWidth="1" opacity="0.8" />
    </g>
  );
}
