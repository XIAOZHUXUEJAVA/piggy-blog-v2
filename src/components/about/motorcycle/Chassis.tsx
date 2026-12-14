export function Chassis() {
  return (
    <g>
      {/* A readable dark double-cradle frame connects the steering head, engine and swingarm. */}
      <path d="m100 184 63-35 31-37 29-3 57-17m-115 23 3 47 32 31 63 8 29-51 15-57" stroke="#11181b" strokeWidth="9" />
      <path d="m104 184 59-31 29-37 30-3 53-17m-109 26 4 39 31 29 60 6 27-48 14-54" stroke="#69716d" strokeWidth="1.6" />
      <path d="m190 111 3 41 25 29m67-71-29 61-33 13" stroke="#242b2e" strokeWidth="5" />
      <path d="m196 114 4 35 19 23m61-58-27 49" stroke="#8c9184" strokeWidth="1" />
      {/* Rear swingarm, damper body and compact visible coil spring. */}
      <path d="m101 183 65-5 28 14-91-1" fill="url(#cruiser-metal)" stroke="#12191c" strokeWidth="2" />
      <path d="m112 186 60-4 10 5-63 1" stroke="#7f867e" strokeWidth="1.2" />
      <path d="m154 123-27 52" stroke="#141b1e" strokeWidth="10" />
      <path d="m153 126-24 45" stroke="#92968a" strokeWidth="3.2" />
      <path d="m148 130 7 3-10 4 7 3-10 4 7 3-10 4 7 3-10 4 7 3-9 4 6 3" stroke="#8b9285" strokeWidth="1.4" />
      <circle cx="158" cy="119" r="3.5" fill="url(#cruiser-chrome)" />
      <circle cx="128" cy="173" r="3.5" fill="url(#cruiser-chrome)" />
      {/* Compact side cover closes the rear frame bay. */}
      <path d="M161 122h31l14 16-16 26-26-3-11-23Z" fill="url(#cruiser-metal)" stroke="#192226" strokeWidth="2" />
      <path d="m166 126 23 1 8 9m-33 17 22 5 9-13" stroke="#747c73" strokeWidth="1.2" />
      <circle cx="172" cy="134" r="1.7" fill="#cfbf99" />
      {/* Head tube and gusset flow into the tank nose rather than ending in a loose block. */}
      <path d="M273 79c7 1 13 3 20 8l-7 26-18-8Z" fill="url(#cruiser-metal)" stroke="#171e21" strokeWidth="2" />
      <path d="M278 84c5 1 9 3 12 6m-14 7 9 4" stroke="#8f9287" strokeWidth="1.2" />

      {/* Lower cradle is a chassis tube, layered behind the engine and exhaust. */}
      <path d="M192 201c22 11 61 12 82-1l18-48" stroke="#1d2c30" strokeWidth="7" />
      <path d="m198 202 36 8 32-8" stroke="#59685f" strokeWidth="1.4" />
    </g>
  );
}

