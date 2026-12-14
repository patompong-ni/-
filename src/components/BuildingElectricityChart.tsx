import { useMemo, useState } from 'react';
import { BUILDINGS, getShortMonthLabel, type BuildingKey, type UtilityRecord } from '../types/utility';
import { formatBaht, formatNumber } from '../utils/validation';

interface BuildingElectricityChartProps {
  records: UtilityRecord[];
  fiscalYear: number;
}

type MetricType = 'cost' | 'units';
type ChartMode = 'grouped' | 'stacked' | 'line';

export function BuildingElectricityChart({ records, fiscalYear }: BuildingElectricityChartProps) {
  const [metric, setMetric] = useState<MetricType>('cost');
  const [chartMode, setChartMode] = useState<ChartMode>('grouped');
  const [activeBuildings, setActiveBuildings] = useState<Record<BuildingKey, boolean>>({
    mongkut: true,
    bldg1: true,
    bldg2: true,
    renewable: true,
  });
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const sortedRecords = useMemo(
    () => [...records].sort((a, b) => a.monthIndex - b.monthIndex),
    [records]
  );

  const visibleBuildings = useMemo(
    () => BUILDINGS.filter((b) => activeBuildings[b.key]),
    [activeBuildings]
  );

  const toggleBuilding = (key: BuildingKey) => {
    setActiveBuildings((prev) => {
      const enabledCount = Object.values(prev).filter(Boolean).length;
      if (prev[key] && enabledCount <= 1) return prev; // keep at least 1 active
      return { ...prev, [key]: !prev[key] };
    });
  };

  const getVal = (rec: UtilityRecord, key: BuildingKey): number => {
    const b = BUILDINGS.find((item) => item.key === key);
    if (!b) return 0;
    return metric === 'cost' ? Number(rec[b.costField]) : Number(rec[b.unitsField]);
  };

  // Chart dimensions
  const width = 920;
  const height = 360;
  const padLeft = 72;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxY = useMemo(() => {
    if (sortedRecords.length === 0) return 100;
    let maxVal = 0;
    for (const r of sortedRecords) {
      if (chartMode === 'stacked') {
        const sum = visibleBuildings.reduce((acc, b) => acc + getVal(r, b.key), 0);
        if (sum > maxVal) maxVal = sum;
      } else {
        for (const b of visibleBuildings) {
          const v = getVal(r, b.key);
          if (v > maxVal) maxVal = v;
        }
      }
    }
    if (maxVal <= 0) return 100;
    const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
    const step = magnitude / 2;
    return Math.ceil((maxVal * 1.08) / step) * step;
  }, [sortedRecords, visibleBuildings, chartMode, metric]);

  const yTicks = useMemo(() => {
    const ticks: number[] = [];
    for (let i = 0; i <= 4; i++) {
      ticks.push((maxY / 4) * i);
    }
    return ticks;
  }, [maxY]);

  const formatAxisTick = (val: number) => {
    if (val === 0) return '0';
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `${Math.round(val / 1_000)}k`;
    return String(Math.round(val));
  };

  const hoveredRecord = hoveredIdx !== null ? sortedRecords[hoveredIdx] : null;

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            กราฟเปรียบเทียบการใช้ไฟฟ้าแต่ละอาคาร (ปีงบประมาณ {fiscalYear})
          </h2>
          <p className="text-sm text-slate-500">
            เปรียบเทียบรายเดือนระหว่างอาคารมงกุฎสมมติวงศ์ อาคาร 1 อาคาร 2 และพลังงานทดแทน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Metric Segmented Control */}
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200/80">
            <button
              type="button"
              onClick={() => setMetric('cost')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                metric === 'cost'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              จำนวนเงิน (บาท)
            </button>
            <button
              type="button"
              onClick={() => setMetric('units')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                metric === 'units'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              จำนวนหน่วย (kWh)
            </button>
          </div>

          {/* Mode Segmented Control */}
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200/80">
            <button
              type="button"
              onClick={() => setChartMode('grouped')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                chartMode === 'grouped'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              แท่งเปรียบเทียบ
            </button>
            <button
              type="button"
              onClick={() => setChartMode('stacked')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                chartMode === 'stacked'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              แท่งสะสมรวม
            </button>
            <button
              type="button"
              onClick={() => setChartMode('line')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                chartMode === 'line'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              เส้นแนวโน้ม
            </button>
          </div>
        </div>
      </div>

      {/* Building Filter Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          {BUILDINGS.map((b) => {
            const active = activeBuildings[b.key];
            return (
              <button
                key={b.key}
                type="button"
                onClick={() => toggleBuilding(b.key)}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                    : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-600'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: active ? b.color : '#CBD5E1' }}
                />
                <span>{b.label}</span>
              </button>
            );
          })}
        </div>
        <span className="text-xs text-slate-500">คลิกชื่ออาคารเพื่อเปิดหรือปิดการแสดงผลในกราฟ</span>
      </div>

      {/* Chart Area */}
      {sortedRecords.length === 0 ? (
        <div className="h-72 flex items-center justify-center bg-slate-50 border border-dashed border-slate-200 rounded-lg text-sm text-slate-500">
          ยังไม่มีข้อมูลสำหรับปีงบประมาณ {fiscalYear}
        </div>
      ) : (
        <div className="relative">
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full min-w-[680px] h-auto select-none"
              role="img"
              aria-label={`กราฟเปรียบเทียบค่าไฟฟ้าแต่ละอาคาร ปีงบประมาณ ${fiscalYear}`}
            >
              {/* Horizontal Gridlines & Y Ticks */}
              {yTicks.map((tick, idx) => {
                const y = padTop + plotH - (tick / maxY) * plotH;
                return (
                  <g key={idx}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke={idx === 0 ? '#CBD5E1' : '#E2E8F0'}
                      strokeDasharray={idx === 0 ? undefined : '4 4'}
                      strokeWidth={1}
                    />
                    <text
                      x={padLeft - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-500 text-[11px] font-mono-nums"
                    >
                      {formatAxisTick(tick)}
                    </text>
                  </g>
                );
              })}

              {/* Y-axis unit label */}
              <text
                x={padLeft}
                y={14}
                textAnchor="start"
                className="fill-slate-400 text-[11px]"
              >
                {metric === 'cost' ? 'หน่วย: บาท' : 'หน่วย: kWh'}
              </text>

              {/* Month Columns */}
              {sortedRecords.map((rec, mIdx) => {
                const slotW = plotW / sortedRecords.length;
                const slotX = padLeft + mIdx * slotW;
                const isHovered = hoveredIdx === mIdx;
                const anyHovered = hoveredIdx !== null;

                return (
                  <g
                    key={rec.id}
                    onMouseEnter={() => setHoveredIdx(mIdx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    {/* Hover Highlight Band */}
                    <rect
                      x={slotX + 2}
                      y={padTop}
                      width={Math.max(slotW - 4, 1)}
                      height={plotH}
                      rx={4}
                      fill={isHovered ? '#F1F5F9' : 'transparent'}
                    />

                    {/* Grouped Bars */}
                    {chartMode === 'grouped' &&
                      visibleBuildings.map((b, bIdx) => {
                        const groupPad = Math.min(slotW * 0.16, 12);
                        const usableW = Math.max(slotW - groupPad * 2, 12);
                        const gap = 3;
                        const barW = Math.max(
                          (usableW - gap * (visibleBuildings.length - 1)) /
                            visibleBuildings.length,
                          4
                        );
                        const val = getVal(rec, b.key);
                        const barH = Math.max((val / maxY) * plotH, val > 0 ? 2 : 0);
                        const bx = slotX + groupPad + bIdx * (barW + gap);
                        const by = padTop + plotH - barH;

                        return (
                          <rect
                            key={b.key}
                            x={bx}
                            y={by}
                            width={barW}
                            height={barH}
                            rx={2}
                            fill={b.color}
                            opacity={anyHovered && !isHovered ? 0.45 : 0.95}
                            className="transition-opacity duration-150"
                          />
                        );
                      })}

                    {/* Stacked Bars */}
                    {chartMode === 'stacked' &&
                      (() => {
                        const barW = Math.min(slotW * 0.54, 40);
                        const bx = slotX + (slotW - barW) / 2;
                        let cumulative = 0;

                        return visibleBuildings.map((b) => {
                          const val = getVal(rec, b.key);
                          const segH = (val / maxY) * plotH;
                          cumulative += segH;
                          const by = padTop + plotH - cumulative;

                          return (
                            <rect
                              key={b.key}
                              x={bx}
                              y={by}
                              width={barW}
                              height={Math.max(segH, 0)}
                              fill={b.color}
                              opacity={anyHovered && !isHovered ? 0.45 : 0.95}
                              className="transition-opacity duration-150"
                            />
                          );
                        });
                      })()}

                    {/* X-axis label */}
                    <text
                      x={slotX + slotW / 2}
                      y={height - 14}
                      textAnchor="middle"
                      className={`text-[11px] ${
                        isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                      }`}
                    >
                      {getShortMonthLabel(rec.monthIndex)}
                    </text>
                  </g>
                );
              })}

              {/* Multi-Line Mode */}
              {chartMode === 'line' &&
                visibleBuildings.map((b) => {
                  const slotW = plotW / sortedRecords.length;
                  const points = sortedRecords.map((rec, mIdx) => {
                    const x = padLeft + mIdx * slotW + slotW / 2;
                    const val = getVal(rec, b.key);
                    const y = padTop + plotH - (val / maxY) * plotH;
                    return { x, y, val, rec };
                  });
                  const pathD = points
                    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
                    .join(' ');

                  return (
                    <g key={b.key} className="pointer-events-none">
                      <path
                        d={pathD}
                        fill="none"
                        stroke={b.color}
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {points.map((pt, i) => {
                        const isHovered = hoveredIdx === i;
                        return (
                          <circle
                            key={pt.rec.id}
                            cx={pt.x}
                            cy={pt.y}
                            r={isHovered ? 5 : 3.5}
                            fill="#FFFFFF"
                            stroke={b.color}
                            strokeWidth={isHovered ? 3 : 2}
                          />
                        );
                      })}
                    </g>
                  );
                })}
            </svg>
          </div>

          {/* Interactive Month Inspection Strip (below chart, zero overlap) */}
          <div className="mt-4 bg-slate-50 border border-slate-200/80 rounded-lg px-4 py-3">
            {hoveredRecord ? (
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-slate-900">
                    {hoveredRecord.monthLabel}
                  </span>
                  <span className="text-xs text-slate-500">
                    รวมทั้งหมด{' '}
                    <span className="font-mono-nums font-semibold text-slate-800">
                      {metric === 'cost'
                        ? `${formatBaht(hoveredRecord.totalElecCost)} บาท`
                        : `${formatNumber(hoveredRecord.totalElecUnits, 2)} หน่วย`}
                    </span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
                  {visibleBuildings.map((b) => {
                    const val = getVal(hoveredRecord, b.key);
                    const total =
                      metric === 'cost'
                        ? hoveredRecord.totalElecCost
                        : hoveredRecord.totalElecUnits;
                    const pct = total > 0 ? (val / total) * 100 : 0;
                    return (
                      <div key={b.key} className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-xs shrink-0"
                          style={{ backgroundColor: b.color }}
                        />
                        <span className="text-slate-600">{b.shortLabel}:</span>
                        <span className="font-mono-nums font-semibold text-slate-900">
                          {metric === 'cost'
                            ? `${formatBaht(val)} ฿`
                            : `${formatNumber(val, 2)} หน่วย`}
                        </span>
                        <span className="font-mono-nums text-slate-400">
                          ({pct.toFixed(1)}%)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>เลื่อนเมาส์เหนือแท่งกราฟหรือจุดข้อมูลแต่ละเดือนเพื่อดูรายละเอียดเปรียบเทียบรายอาคาร</span>
                <span className="font-mono-nums">
                  ข้อมูลทั้งหมด {sortedRecords.length} เดือน
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
