import styles from '../CruiserMotorcycle.module.css';

const chrome = 'url(#cruiser-chrome)';

export default function Wheel({ x, radius }: { x: number; radius: number }) {
  const hub = 20;
  const rim = radius - 18;
  return (
    <g transform={`translate(${x} 185)`}>
      {/* A modest sidewall offset gives the tire body without flattening its profile. */}
      <ellipse cx="4" rx={radius} ry={radius} fill="url(#cruiser-rubber)" stroke="#151a1c" strokeWidth="2" />
      {/* Broad, dark sidewalls give the wheels the planted weight of a road cruiser. */}
      <circle r={radius - 4} stroke="#515654" strokeWidth="1.5" />
      <circle r={radius - 8} stroke="#1a2021" strokeWidth="1.2" />
      <circle r={radius - 12} stroke="#555a55" strokeWidth="0.8" opacity="0.75" />
      {Array.from({ length: 14 }, (_, i) => (
        <path
          key={`tread-${i}`}
          transform={`rotate(${i * (360 / 14) - 88})`}
          d={`M${radius - 11} -1l3-1 3 1`}
          stroke="#111719"
          strokeWidth="1.1"
          opacity="0.55"
        />
      ))}
      <circle r={rim} fill="#181d20" stroke="#b5b5a9" strokeWidth="2.4" />
      <circle r={rim - 3} stroke="#666c68" strokeWidth="1" />
      {/* Drilled rotor stays still while the cast wheel spokes turn. */}
      <circle r={radius - 23} stroke="#bdbdaf" strokeWidth="2" />
      <circle r={radius - 27} stroke="#737b76" strokeWidth="1" />
      {Array.from({ length: 12 }, (_, i) => {
        const angle = (i * Math.PI) / 6;
        const drill = radius - 25;
        return <circle key={`drill-${i}`} cx={drill * Math.cos(angle)} cy={drill * Math.sin(angle)} r="1.25" fill="#d4d2c3" stroke="none" />;
      })}
      <g className={styles.cruiserSpokes}>
        {Array.from({ length: 8 }, (_, i) => (
          <g key={`spoke-${i}`} transform={`rotate(${i * 45})`}>
            <path d={`M-2 -${hub}l-1 -${rim - hub - 3} 3-2 3 2-1 ${rim - hub - 3}Z`} fill="#353b3b" stroke="#151b1e" strokeWidth="1" />
            <path d={`M-0.5 -${hub - 2}l-1 -${rim - hub - 2}`} stroke="#92958a" strokeWidth="0.85" opacity="0.68" />
          </g>
        ))}
      </g>
      <circle r={hub + 4} fill="#232a2b" stroke={chrome} strokeWidth="3" />
      <circle r={hub - 2} fill="url(#cruiser-metal)" stroke="#626b66" strokeWidth="2" />
      <circle r="7" fill={chrome} stroke="#343d3c" strokeWidth="1" />
      <path d={`M-${radius - 5} -8a${radius - 4} ${radius - 4} 0 0 1 10 -${radius - 7}`} stroke="#686d68" strokeWidth="1.4" />
    </g>
  );
}
