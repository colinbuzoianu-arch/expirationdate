// valid ÷ total in the middle, and the split drawn around it as three arcs
// in the traffic-light order — green, amber, red. Proportional to the counts,
// so the ring and the three counters below it can never disagree.
//
// This is one of the few places the bright status colours are correct: they
// are strokes on the dark band, not text on paper.

export function ComplianceRing({
  valid,
  soon,
  overdue,
  percent,
  label,
  ariaLabel,
  size = 128,
}: {
  valid: number;
  soon: number;
  overdue: number;
  percent: number;
  label: string;
  ariaLabel: string;
  size?: number;
}) {
  const total = valid + soon + overdue;
  const stroke = Math.round(size * 0.086);
  const radius = size / 2 - stroke;
  const circumference = 2 * Math.PI * radius;
  const centre = size / 2;

  const segments: { value: number; colour: string }[] = [
    { value: valid, colour: "var(--signal-bright)" },
    { value: soon, colour: "var(--soon)" },
    { value: overdue, colour: "var(--overdue)" },
  ];

  let offset = 0;

  return (
    <div className="band-ring">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={ariaLabel}>
        <circle
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          stroke="var(--line-ink)"
          strokeWidth={stroke}
        />
        <g transform={`rotate(-90 ${centre} ${centre})`}>
          {total > 0 &&
            segments.map(({ value, colour }, i) => {
              if (value === 0) return null;
              const length = (value / total) * circumference;
              const start = offset;
              offset += length;
              return (
                <circle
                  key={i}
                  cx={centre}
                  cy={centre}
                  r={radius}
                  fill="none"
                  stroke={colour}
                  strokeWidth={stroke}
                  strokeLinecap="butt"
                  strokeDasharray={`${length} ${circumference - length}`}
                  strokeDashoffset={-start}
                />
              );
            })}
        </g>
      </svg>
      <span className="val" aria-hidden="true">
        <b>{percent}%</b>
        <small>{label}</small>
      </span>
    </div>
  );
}
