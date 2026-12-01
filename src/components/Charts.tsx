import React, { useMemo, useState } from 'react';

export const F1_CHART_PALETTE = [
  '#E10600', // F1 Racing Red
  '#38BDF8', // Telemetry Sky Blue
  '#F59E0B', // Sector Amber
  '#10B981', // Track Emerald
  '#A78BFA', // Soft Violet
  '#F472B6', // Coral Rose
  '#94A3B8', // Slate Silver
  '#FB923C', // Warm Orange
];

interface ChartShellProps {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}

export const ChartShell: React.FC<ChartShellProps> = ({ title, subtitle, rightSlot, children }) => {
  return (
    <div className="bg-[#14161B] border border-white/[0.08] rounded-xl p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-white tracking-tight truncate">{title}</h3>
          {subtitle && <p className="text-xs text-[#94A3B8] mt-0.5">{subtitle}</p>}
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
      {children}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Vertical / Horizontal Bar Chart                                            */
/* -------------------------------------------------------------------------- */

export interface BarChartDatum {
  label: string;
  value: number;
  secondaryValue?: string;
  color?: string;
}

interface BarChartProps {
  title: string;
  subtitle?: string;
  data: BarChartDatum[];
  xAxisLabel: string;
  yAxisLabel: string;
  horizontal?: boolean;
  valueSuffix?: string;
  height?: number;
}

export const BarChart: React.FC<BarChartProps> = ({
  title,
  subtitle,
  data,
  xAxisLabel,
  yAxisLabel,
  horizontal = false,
  valueSuffix = '',
  height = 280,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <ChartShell title={title} subtitle={subtitle}>
        <div className="h-[220px] flex items-center justify-center text-sm text-[#64748B]">
          No records match the current filter selection.
        </div>
      </ChartShell>
    );
  }

  const maxVal = Math.max(...data.map((d) => d.value), 1);

  if (horizontal) {
    const svgW = 620;
    const padL = 148;
    const padR = 46;
    const padT = 16;
    const padB = 42;
    const rowH = Math.max(26, Math.min(36, Math.floor((height - padT - padB) / data.length)));
    const svgH = Math.max(height, data.length * rowH + padT + padB);
    const plotW = svgW - padL - padR;

    return (
      <ChartShell title={title} subtitle={subtitle}>
        <div className="relative w-full overflow-x-auto">
          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto min-w-[440px]" role="img" aria-label={title}>
            {/* Gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const x = padL + t * plotW;
              const tickVal = Math.round(t * maxVal * 10) / 10;
              return (
                <g key={t}>
                  <line x1={x} y1={padT} x2={x} y2={svgH - padB} stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" />
                  <text x={x} y={svgH - padB + 16} textAnchor="middle" fill="#94A3B8" fontSize="11" className="font-mono tabular-nums">
                    {tickVal}
                  </text>
                </g>
              );
            })}

            {data.map((d, idx) => {
              const y = padT + idx * rowH + 4;
              const barH = rowH - 10;
              const barW = Math.max(2, (d.value / maxVal) * plotW);
              const fill = d.color ?? (idx === 0 ? '#E10600' : '#E10600CC');
              const isHover = hoveredIdx === idx;
              const shortLabel = d.label.length > 20 ? `${d.label.slice(0, 19)}…` : d.label;

              return (
                <g
                  key={d.label}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <text
                    x={padL - 10}
                    y={y + barH / 2 + 4}
                    textAnchor="end"
                    fill={isHover ? '#FFFFFF' : '#CBD5E1'}
                    fontSize="11.5"
                    fontWeight={isHover ? '600' : '400'}
                  >
                    {shortLabel}
                  </text>
                  <rect
                    x={padL}
                    y={y}
                    width={barW}
                    height={barH}
                    rx={3}
                    fill={fill}
                    opacity={hoveredIdx === null || isHover ? 1 : 0.45}
                  />
                  <text
                    x={padL + barW + 8}
                    y={y + barH / 2 + 4}
                    fill="#F8FAFC"
                    fontSize="11"
                    className="font-mono tabular-nums"
                  >
                    {d.value}
                    {valueSuffix}
                  </text>
                </g>
              );
            })}

            {/* Axis Labels */}
            <text x={padL + plotW / 2} y={svgH - 6} textAnchor="middle" fill="#94A3B8" fontSize="11" fontWeight="500">
              {xAxisLabel}
            </text>
            <text
              x={14}
              y={padT + (svgH - padT - padB) / 2}
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="11"
              fontWeight="500"
              transform={`rotate(-90, 14, ${padT + (svgH - padT - padB) / 2})`}
            >
              {yAxisLabel}
            </text>
          </svg>
        </div>
      </ChartShell>
    );
  }

  // Vertical Bar Chart
  const svgW = 640;
  const svgH = height;
  const padL = 56;
  const padR = 20;
  const padT = 22;
  const padB = 64;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const step = plotW / data.length;
  const barW = Math.min(44, Math.max(14, step * 0.62));

  return (
    <ChartShell title={title} subtitle={subtitle}>
      <div className="relative w-full overflow-x-auto">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto min-w-[440px]" role="img" aria-label={title}>
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padT + plotH - t * plotH;
            const val = Math.round(t * maxVal * 10) / 10;
            return (
              <g key={t}>
                <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" />
                <text x={padL - 8} y={y + 4} textAnchor="end" fill="#94A3B8" fontSize="11" className="font-mono tabular-nums">
                  {val}
                </text>
              </g>
            );
          })}

          {data.map((d, idx) => {
            const x = padL + idx * step + (step - barW) / 2;
            const barH = Math.max(2, (d.value / maxVal) * plotH);
            const y = padT + plotH - barH;
            const fill = d.color ?? (idx === 0 ? '#E10600' : '#E10600BF');
            const isHover = hoveredIdx === idx;
            const shortLabel = d.label.length > 13 ? `${d.label.slice(0, 12)}…` : d.label;

            return (
              <g
                key={d.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={3}
                  fill={fill}
                  opacity={hoveredIdx === null || isHover ? 1 : 0.45}
                />
                <text
                  x={x + barW / 2}
                  y={y - 6}
                  textAnchor="middle"
                  fill={isHover ? '#FFFFFF' : '#CBD5E1'}
                  fontSize="11"
                  className="font-mono tabular-nums"
                >
                  {d.value}
                  {valueSuffix}
                </text>
                <text
                  x={x + barW / 2}
                  y={padT + plotH + 16}
                  textAnchor="middle"
                  fill={isHover ? '#FFFFFF' : '#94A3B8'}
                  fontSize="10.5"
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}

          <text x={padL + plotW / 2} y={svgH - 8} textAnchor="middle" fill="#94A3B8" fontSize="11" fontWeight="500">
            {xAxisLabel}
          </text>
          <text
            x={16}
            y={padT + plotH / 2}
            textAnchor="middle"
            fill="#94A3B8"
            fontSize="11"
            fontWeight="500"
            transform={`rotate(-90, 16, ${padT + plotH / 2})`}
          >
            {yAxisLabel}
          </text>
        </svg>
      </div>
    </ChartShell>
  );
};

/* -------------------------------------------------------------------------- */
/* Multi-Series Line Chart                                                    */
/* -------------------------------------------------------------------------- */

export interface LineSeries {
  name: string;
  values: number[];
  color?: string;
}

interface LineChartProps {
  title: string;
  subtitle?: string;
  labels: string[];
  series: LineSeries[];
  xAxisLabel: string;
  yAxisLabel: string;
  height?: number;
}

export const LineChart: React.FC<LineChartProps> = ({
  title,
  subtitle,
  labels,
  series,
  xAxisLabel,
  yAxisLabel,
  height = 290,
}) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const allValues = series.flatMap((s) => s.values);
  if (labels.length === 0 || series.length === 0 || allValues.length === 0) {
    return (
      <ChartShell title={title} subtitle={subtitle}>
        <div className="h-[220px] flex items-center justify-center text-sm text-[#64748B]">
          No trend data available for this selection.
        </div>
      </ChartShell>
    );
  }

  const maxVal = Math.max(...allValues, 1);
  const svgW = 680;
  const svgH = height;
  const padL = 56;
  const padR = 24;
  const padT = 20;
  const padB = 48;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const getX = (i: number) =>
    labels.length === 1 ? padL + plotW / 2 : padL + (i / (labels.length - 1)) * plotW;
  const getY = (val: number) => padT + plotH - (val / maxVal) * plotH;

  return (
    <ChartShell
      title={title}
      subtitle={subtitle}
      rightSlot={
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          {series.map((s, idx) => (
            <div key={s.name} className="flex items-center gap-1.5 text-[#CBD5E1]">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: s.color ?? F1_CHART_PALETTE[idx % F1_CHART_PALETTE.length] }}
              />
              <span className="truncate max-w-[140px]">{s.name}</span>
            </div>
          ))}
        </div>
      }
    >
      <div className="relative w-full overflow-x-auto">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto min-w-[460px]" role="img" aria-label={title}>
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padT + plotH - t * plotH;
            const val = Math.round(t * maxVal);
            return (
              <g key={t}>
                <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" />
                <text x={padL - 8} y={y + 4} textAnchor="end" fill="#94A3B8" fontSize="11" className="font-mono tabular-nums">
                  {val}
                </text>
              </g>
            );
          })}

          {activeIdx !== null && (
            <line
              x1={getX(activeIdx)}
              y1={padT}
              x2={getX(activeIdx)}
              y2={padT + plotH}
              stroke="rgba(255,255,255,0.2)"
              strokeWidth={1}
            />
          )}

          {series.map((s, sIdx) => {
            const color = s.color ?? F1_CHART_PALETTE[sIdx % F1_CHART_PALETTE.length];
            const pointsStr = s.values.map((v, i) => `${getX(i)},${getY(v)}`).join(' ');
            return (
              <g key={s.name}>
                {labels.length > 1 && (
                  <polyline fill="none" stroke={color} strokeWidth={2.25} strokeLinejoin="round" points={pointsStr} />
                )}
                {s.values.map((v, i) => (
                  <circle
                    key={`${s.name}-${i}`}
                    cx={getX(i)}
                    cy={getY(v)}
                    r={activeIdx === i ? 5 : 3.5}
                    fill={color}
                    stroke="#14161B"
                    strokeWidth={1.5}
                  />
                ))}
              </g>
            );
          })}

          {/* X-axis tick labels + hover zones */}
          {labels.map((lbl, i) => {
            const x = getX(i);
            const showLabel = labels.length <= 12 || i % Math.ceil(labels.length / 10) === 0 || i === labels.length - 1;
            const zoneW = labels.length === 1 ? plotW : plotW / labels.length;
            return (
              <g key={`${lbl}-${i}`}>
                {showLabel && (
                  <text x={x} y={padT + plotH + 18} textAnchor="middle" fill="#94A3B8" fontSize="11" className="font-mono tabular-nums">
                    {lbl}
                  </text>
                )}
                <rect
                  x={x - zoneW / 2}
                  y={padT}
                  width={zoneW}
                  height={plotH}
                  fill="transparent"
                  onMouseEnter={() => setActiveIdx(i)}
                  onMouseLeave={() => setActiveIdx(null)}
                  className="cursor-crosshair"
                />
              </g>
            );
          })}

          <text x={padL + plotW / 2} y={svgH - 6} textAnchor="middle" fill="#94A3B8" fontSize="11" fontWeight="500">
            {xAxisLabel}
          </text>
          <text
            x={16}
            y={padT + plotH / 2}
            textAnchor="middle"
            fill="#94A3B8"
            fontSize="11"
            fontWeight="500"
            transform={`rotate(-90, 16, ${padT + plotH / 2})`}
          >
            {yAxisLabel}
          </text>
        </svg>

        {activeIdx !== null && (
          <div className="mt-2 px-3 py-2 bg-[#0B0C0E] border border-white/[0.1] rounded-lg flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
            <span className="font-mono font-semibold text-white">{labels[activeIdx]}</span>
            {series.map((s, sIdx) => (
              <span key={s.name} className="flex items-center gap-1.5 text-[#CBD5E1] font-mono tabular-nums">
                <span
                  className="w-2 h-2 rounded-sm"
                  style={{ backgroundColor: s.color ?? F1_CHART_PALETTE[sIdx % F1_CHART_PALETTE.length] }}
                />
                <span>{s.name}:</span>
                <strong className="text-white">{s.values[activeIdx] ?? 0}</strong>
              </span>
            ))}
          </div>
        )}
      </div>
    </ChartShell>
  );
};

/* -------------------------------------------------------------------------- */
/* Pie / Donut Chart                                                          */
/* -------------------------------------------------------------------------- */

interface PieSlice {
  label: string;
  value: number;
}

interface PieChartProps {
  title: string;
  subtitle?: string;
  data: PieSlice[];
  unitLabel?: string;
}

export const PieChart: React.FC<PieChartProps> = ({ title, subtitle, data, unitLabel = '' }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const groupedData = useMemo(() => {
    const clean = data.filter((d) => d.value > 0);
    if (clean.length <= 7) return clean;
    const top = clean.slice(0, 6);
    const otherVal = clean.slice(6).reduce((acc, d) => acc + d.value, 0);
    return [...top, { label: 'Other', value: Math.round(otherVal * 10) / 10 }];
  }, [data]);

  const total = groupedData.reduce((acc, d) => acc + d.value, 0);

  if (total <= 0) {
    return (
      <ChartShell title={title} subtitle={subtitle}>
        <div className="h-[220px] flex items-center justify-center text-sm text-[#64748B]">
          No distribution data available.
        </div>
      </ChartShell>
    );
  }

  const size = 210;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 88;
  const innerR = 46;

  let currentAngle = -Math.PI / 2;
  const slices = groupedData.map((d, idx) => {
    const angle = (d.value / total) * Math.PI * 2;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    currentAngle = endAngle;

    const largeArc = angle > Math.PI ? 1 : 0;
    const x1 = cx + outerR * Math.cos(startAngle);
    const y1 = cy + outerR * Math.sin(startAngle);
    const x2 = cx + outerR * Math.cos(endAngle);
    const y2 = cy + outerR * Math.sin(endAngle);
    const x3 = cx + innerR * Math.cos(endAngle);
    const y3 = cy + innerR * Math.sin(endAngle);
    const x4 = cx + innerR * Math.cos(startAngle);
    const y4 = cy + innerR * Math.sin(startAngle);

    // Handle 100% single slice cleanly
    const path =
      groupedData.length === 1
        ? `M ${cx} ${cy - outerR} A ${outerR} ${outerR} 0 1 1 ${cx - 0.01} ${cy - outerR} Z`
        : `M ${x1} ${y1} A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 ${largeArc} 0 ${x4} ${y4} Z`;

    return {
      ...d,
      pct: ((d.value / total) * 100).toFixed(1),
      color: F1_CHART_PALETTE[idx % F1_CHART_PALETTE.length],
      path,
    };
  });

  const activeSlice = hoveredIdx !== null ? slices[hoveredIdx] : null;

  return (
    <ChartShell title={title} subtitle={subtitle}>
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative shrink-0">
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={title}>
            {slices.map((s, idx) => (
              <path
                key={s.label}
                d={s.path}
                fill={s.color}
                stroke="#14161B"
                strokeWidth={2}
                opacity={hoveredIdx === null || hoveredIdx === idx ? 1 : 0.45}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer transition-opacity duration-150"
              />
            ))}
            <text x={cx} y={cy - 4} textAnchor="middle" fill="#F8FAFC" fontSize="15" fontWeight="600" className="font-mono tabular-nums">
              {activeSlice ? `${activeSlice.pct}%` : `${Math.round(total * 10) / 10}`}
            </text>
            <text x={cx} y={cy + 13} textAnchor="middle" fill="#94A3B8" fontSize="10.5">
              {activeSlice ? activeSlice.label.slice(0, 12) : unitLabel || 'Total'}
            </text>
          </svg>
        </div>

        <div className="w-full flex flex-col gap-2">
          {slices.map((s, idx) => (
            <div
              key={s.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded-md transition-colors cursor-pointer ${
                hoveredIdx === idx ? 'bg-white/[0.06]' : ''
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: s.color }} />
                <span className="text-[#E2E8F0] truncate">{s.label}</span>
              </div>
              <div className="flex items-center gap-2 font-mono tabular-nums shrink-0 ml-3">
                <span className="text-white font-medium">{s.value}</span>
                <span className="text-[#94A3B8]">({s.pct}%)</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ChartShell>
  );
};

/* -------------------------------------------------------------------------- */
/* Histogram Chart                                                            */
/* -------------------------------------------------------------------------- */

interface HistogramChartProps {
  title: string;
  subtitle?: string;
  values: number[];
  bins: { label: string; min: number; max: number }[];
  xAxisLabel: string;
  yAxisLabel: string;
}

export const HistogramChart: React.FC<HistogramChartProps> = ({
  title,
  subtitle,
  values,
  bins,
  xAxisLabel,
  yAxisLabel,
}) => {
  const counts = bins.map((b) => ({
    label: b.label,
    value: values.filter((v) => v >= b.min && v <= b.max).length,
    color: '#E10600',
  }));

  return (
    <BarChart
      title={title}
      subtitle={subtitle}
      data={counts}
      xAxisLabel={xAxisLabel}
      yAxisLabel={yAxisLabel}
      height={275}
    />
  );
};
