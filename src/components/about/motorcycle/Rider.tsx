export default function Rider() {
  const jacketBody = 'M187 41c-9 4-13 14-16 28l-7 26c10 8 25 11 40 7l8-29 4-17c-1-8-5-13-12-15l-8-3Z';
  const nearSleeve = 'M208 49c6-3 12 0 17 7l13 17c2 3 4 3 7 2l13-4 38-14 5 8-39 18-20 5c-6 2-10-1-14-5l-23-25c-3-4-2-7 3-9Z';
  const trousers = 'M177 94c-11 3-15 13-4 19 14 6 36 7 63 11l11 3c5 8 9 25 14 41l15-2-9-47c-1-6-6-11-15-13l-50-10Z';
  return (
    <g>
        {/* Relaxed cruiser posture, with forward controls and an exposed engine. */}
        <path
          d="M204 48c7-4 12 1 17 9l10 13 20-15 6 7-24 20c-5 4-10 1-13-3l-21-23Z"
          fill="url(#cruiser-jacket)"
          stroke="#354732"
          strokeWidth="1.8"
        />
        <path d="M208 54c5-1 9 6 12 11l10 12 19-15" stroke="#b2bd9a" strokeWidth="1" />
        <path d="m249 56 7-5 6 2 2 6-8 4Z" fill="url(#cruiser-rider-leather)" stroke="#303d2e" strokeWidth="1.3" />
        {/* Diagonal denim weave, a pocket and knee folds follow the bent leg. */}
        <path d={trousers} fill="url(#cruiser-denim)" stroke="#2e4249" strokeWidth="2" />
        <path d={trousers} fill="url(#cruiser-denim-weave)" stroke="none" opacity="0.55" />
        <path d="M173 108c19 8 47 8 71 15l5 7 10 33-8-37-17-8-55-13Z" fill="#203b47" fillOpacity="0.32" stroke="none" />
        <path d="M179 102c18 6 47 7 65 15 7 3 10 10 12 18l10 27" stroke="#9daea6" strokeWidth="1.1" />
        <path
          d="M180 105c15 5 40 7 59 13m18 20 8 26"
          stroke="#b5bba2"
          strokeWidth="0.6"
          strokeDasharray="1.5 2"
          opacity="0.6"
        />
        <path d="m186 99-1 8 10 4 8-4m-27-2 7 2m10 5 9-1" stroke="#314d57" strokeWidth="1.2" />
        <path d="m248 120 10 5-4 5m-5-1 8 4m1 13 6 3m-4 4 6 3" stroke="#2a4551" strokeWidth="1.3" />
        <path d="m250 122 5 3m-2 7 5 3m-2 14 6 3" stroke="#829c9d" strokeWidth="0.8" />
        <path d="m260 160 12-3 2 9-12 3Z" fill="#4d6771" stroke="#2b4650" strokeWidth="1.1" />
        <path d="m262 162 10-3" stroke="#b0b7a2" strokeWidth="0.7" strokeDasharray="1.4 1.8" />
        {/* Leather boot: ankle crease, laces, toe cap and a separate rubber sole. */}
        <path
          d="M263 167c4 0 8-1 13-3l9 10 10 3c6 2 7 7 1 9h-28l-8-5Z"
          fill="url(#cruiser-rider-leather)"
          stroke="#303d31"
          strokeWidth="1.8"
        />
        <path d="m262 179 7 4h27l2 3h-30l-8-4Z" fill="#252d28" stroke="#25342d" strokeWidth="0.8" />
        <path d="M281 176c4-1 8 0 10 3m-26-10 4 4-2 5m1-1 8 2" stroke="#b49a76" strokeWidth="0.9" />
        <path d="m272 169 6 2m-5 1 7 2m-6 1 7 2m-11 5 24 1" stroke="#c0ae87" strokeWidth="0.8" />
        {/* Waxed canvas uses soft volume, reinforced panels and quiet stitched seams. */}
        <path d={jacketBody} fill="url(#cruiser-jacket)" stroke="#344832" strokeWidth="1.8" />
        <path d={jacketBody} fill="url(#cruiser-canvas-weave)" stroke="none" opacity="0.55" />
        <path d="M184 47c-6 9-10 24-13 39l-3 8 10 5 5-23 12-30Z" fill="#314d34" fillOpacity="0.2" stroke="none" />
        <path d="M188 46c-5 5-7 14-10 22l-5 21m0 3c8 4 16 6 25 6" stroke="#b8c19b" strokeWidth="1" />
        <path d="M190 48c-3 10-5 17-7 24m-7 17 11 4m-11-8 7 1m14 3-6 5" stroke="#425b3e" strokeWidth="1.2" />
        <path d="m179 59 11 4-5 16-11-4Z" fill="#738460" stroke="#526a47" strokeWidth="0.9" />
        <path d="m179 62 9 3-2 4-9-3m-1 8 7 2" stroke="#b0ba91" strokeWidth="0.7" />
        <circle cx="183" cy="66" r="0.9" fill="#c5c6a3" stroke="none" />
        <path d="m205 50-7 22-4 24" stroke="#314a36" strokeWidth="2.5" />
        <path d="m205 50-7 22-4 24" stroke="#b6b99a" strokeWidth="0.75" strokeDasharray="1 1.4" />
        <path d="m198 72 2 1-1 4-2-1Z" fill="#d1ccaa" stroke="#53664a" strokeWidth="0.5" />
        <path d="M167 94c10 6 22 8 35 6" stroke="#40583c" strokeWidth="3" />
        <path d="M169 95c10 5 20 6 30 5" stroke="#b0ba92" strokeWidth="0.7" strokeDasharray="1.5 2" />
        <path d={nearSleeve} fill="url(#cruiser-sleeve)" stroke="#344832" strokeWidth="1.8" />
        <path d={nearSleeve} fill="url(#cruiser-canvas-weave)" stroke="none" opacity="0.55" />
        <path d="M209 51c5-1 9 3 13 8l13 17c3 4 6 5 11 3l47-17" stroke="#c2c9a4" strokeWidth="1.1" />
        <path d="M218 66c5 5 10 13 15 17 4 3 7 3 12 1l46-18" stroke="#354e36" strokeWidth="2" opacity="0.6" />
        <path d="M209 51c5 1 9 6 11 11l-7 4-9-10" stroke="#637c53" strokeWidth="1" />
        <path d="m212 53 5 7m5 6 5-1m-1 5 4-2m5 9 4 5m1-8 4 6m11-10 3 6m-1-7 4 5" stroke="#526c47" strokeWidth="1" />
        <path d="m224 67 3 2m12 5 3 3m14-5 2 2" stroke="#b7c29a" strokeWidth="0.7" />
        <path d="m289 59 5-2 5 10-5 2Z" fill="#526b47" stroke="#354e36" strokeWidth="1" />
        <path d="m291 60 4 7" stroke="#bcc5a0" strokeWidth="0.7" strokeDasharray="1.2 1.5" />
        {/* A shaped glove wraps the grip, with knuckle pads and finger seams. */}
        <path
          d="M296 58c2-2 5-4 8-3l7 3c3 1 4 4 3 6l-6 5-9-3Z"
          fill="url(#cruiser-rider-leather)"
          stroke="#34432f"
          strokeWidth="1.3"
        />
        <path d="m300 58 7 2 2 3-4 2-6-2Z" fill="#8c795d" stroke="#62553f" strokeWidth="0.6" />
        <path d="m304 59 5 2m-6 1 5 2m-7 1 4 2" stroke="#c2ae87" strokeWidth="0.7" />
        <path d="m298 60 2 5" stroke="#382f25" strokeWidth="0.9" />
        {/* Collar, neck and chin strap sit under the helmet rim. */}
        <path d="m198 43 3-13 17 2-7 16" fill="url(#cruiser-skin)" stroke="#685d44" strokeWidth="1.2" />
        <path d="m201 34 12 8-4 4-10-7Z" fill="#806a4d" fillOpacity="0.45" stroke="none" />
        <path d="m194 41 6-4 10 9 4-1 1 7-10-3-9-5Z" fill="#3d573c" stroke="#344a32" strokeWidth="1" />
        <path d="m197 40 9 6 6 1" stroke="#a0af86" strokeWidth="0.8" />
        {/* A slightly smaller helmet brings the rider back in proportion with the wheels. */}
        <g transform="translate(21 1.8) scale(0.9)">
        <path
          d="M188 17c-1-15 9-25 23-25 15-1 26 10 26 23l-2 9c-3 7-8 12-16 14l-18-3c-8-3-12-9-13-18Z"
          fill="url(#cruiser-helmet)"
          stroke="#5f6b52"
          strokeWidth="1.8"
        />
        <path d="M192 18c-1-12 7-21 19-22" stroke="#fff5d9" strokeWidth="2.3" />
        <path d="M196 3c6-7 17-9 25-4" stroke="#fff8e3" strokeWidth="0.8" opacity="0.8" />
        <path d="M193 24c3 6 8 9 14 10l12 2" stroke="#929879" strokeWidth="2" />
        <path
          d="M215 7c8 0 15 2 21 5l-2 12c-5 3-11 4-18 2l-6-7 2-8Z"
          fill="#263e3d"
          stroke="#475d50"
          strokeWidth="1.5"
        />
        <path
          d="M216 9c7 0 13 2 18 4l-2 10c-4 2-9 2-15 1l-5-6 2-6Z"
          fill="url(#cruiser-visor)"
          stroke="#89a094"
          strokeWidth="0.6"
        />
        <path d="M216 11c6 0 11 2 16 4m-17-1 10 3" stroke="#d3dfce" strokeWidth="1" opacity="0.7" />
        <path d="m229 15-4 8m5-7-2 6" stroke="#a6c5b9" strokeWidth="1.8" opacity="0.2" />
        <path
          d="M216 27c7 2 13 1 18-3l-3 7-12 7-12-4Z"
          fill="url(#cruiser-helmet)"
          stroke="#65735a"
          strokeWidth="1.1"
        />
        <path d="m220 30 8-1m-8 3 6-1" stroke="#64755e" strokeWidth="1.1" />
        <path d="M200 33c5 2 10 2 15 3l5 1 9-5" stroke="#374c41" strokeWidth="1.7" />
        <circle cx="211" cy="20" r="3.3" fill="#9daa8c" stroke="#65775e" strokeWidth="1.1" />
        <circle cx="211" cy="20" r="1.4" fill="url(#cruiser-chrome)" stroke="#5d715b" strokeWidth="0.6" />
        <path d="m196 23 3 2m-2-6 3 1" stroke="#9b9f7e" strokeWidth="0.8" />
        <path d="m203 35 5 8 7 1 5-6" stroke="#374b3b" strokeWidth="1.8" />
        <path d="m209 41 5 1-1 3-4-1Z" fill="url(#cruiser-chrome)" stroke="#4e604b" strokeWidth="0.6" />
        </g>
    </g>
  );
}
