import { useMemo, useState } from 'react';
import { getShortMonthLabel, type UtilityRecord } from '../types/utility';
import { formatBaht, formatNumber } from '../utils/validation';

interface WaterUsageChartProps {
  records: UtilityRecord[];
  fiscalYear: number;
}

export function WaterUsageChart({ records, fiscalYear }: WaterUsageChartProps) {
  const [metric, setMetric] = useState<'cost' | 'units'>('cost');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const sortedRecords = useMemo(
    () => [...records].sort((a, b) => a.monthIndex - b.monthIndex),
    [records]
  );

  const width = 560;
  const height = 270;
  const padLeft = 58;
  const padRight = 18;
  const padTop = 22;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const { maxVal, avgVal, peakRec } = useMemo(() => {
    if (sortedRecords.length === 0) {
      return { maxVal: 100, avgVal: 0, peakRec: null as UtilityRecord | null };
    }
    let maxV = 0;
    let sumV = 0;
    let peak: UtilityRecord | null = null;
    for (const r of sortedRecords) {
      const v = metric === 'cost' ? r.waterCost : r.waterUnits;
      sumV += v;
      if (v > maxV) {
        maxV = v;
        peak = r;
      }
    }
    const step = metric === 'cost' ? 2000 : 100;
    const roundedMax = Math.max(Math.ceil((maxV * 1.12) / step) * step, step);
    return {
      maxVal: roundedMax,
      avgVal: sumV / sortedRecords.length,
      peakRec: peak,
    };
  }, [sortedRecords, metric]);

  const yTicks = [0, maxVal * 0.25, maxVal * 0.5, maxVal * 0.75, maxVal];
  const avgY = padTop + plotH - (avgVal / maxVal) * plotH;
  const hoveredRecord = hoveredIdx !== null ? sortedRecords[hoveredIdx] : null;

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            แนวโน้มการใช้น้ำประปารายเดือน (ปี {fiscalYear})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            เส้นประแสดงค่าเฉลี่ยรายเดือน ({metric === 'cost' ? `${formatBaht(avgVal)} บาท` : `${formatNumber(avgVal, 1)} ลบ.ม.`})
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200/80 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMetric('cost')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              metric === 'cost'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ค่าน้ำ (บาท)
          </button>
          <button
            type="button"
            onClick={() => setMetric('units')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              metric === 'units'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ปริมาณ (หน่วย)
          </button>
        </div>
      </div>

      {sortedRecords.length === 0 ? (
        <div className="h-56 flex items-center justify-center bg-slate-50 border border-dashed border-slate-200 rounded-lg text-sm text-slate-500">
          ยังไม่มีข้อมูลค่าน้ำประปา
        </div>
      ) : (
        <>
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full min-w-[420px] h-auto select-none"
              role="img"
              aria-label={`กราฟการใช้น้ำประปารายเดือน ปีงบประมาณ ${fiscalYear}`}
            >
              {yTicks.map((tick, idx) => {
                const y = padTop + plotH - (tick / maxVal) * plotH;
                return (
                  <g key={idx}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke={idx === 0 ? '#CBD5E1' : '#E2E8F0'}
                      strokeDasharray={idx === 0 ? undefined : '3 3'}
                      strokeWidth={1}
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-500 text-[10px] font-mono-nums"
                    >
                      {tick >= 1000 ? `${(tick / 1000).toFixed(1)}k` : Math.round(tick)}
                    </text>
                  </g>
                );
              })}

              {/* Average dashed line */}
              {avgVal > 0 && (
                <line
                  x1={padLeft}
                  y1={avgY}
                  x2={width - padRight}
                  y2={avgY}
                  stroke="#0284C7"
                  strokeDasharray="5 4"
                  strokeWidth={1.5}
                  opacity={0.65}
                />
              )}

              {sortedRecords.map((rec, idx) => {
                const slotW = plotW / sortedRecords.length;
                const barW = Math.min(slotW * 0.56, 26);
                const bx = padLeft + idx * slotW + (slotW - barW) / 2;
                const val = metric === 'cost' ? rec.waterCost : rec.waterUnits;
                const barH = Math.max((val / maxVal) * plotH, val > 0 ? 2 : 0);
                const by = padTop + plotH - barH;
                const isPeak = peakRec?.id === rec.id;
                const isHovered = hoveredIdx === idx;

                return (
                  <g
                    key={rec.id}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={padLeft + idx * slotW + 2}
                      y={padTop}
                      width={Math.max(slotW - 4, 1)}
                      height={plotH}
                      fill="transparent"
                    />
                    <rect
                      x={bx}
                      y={by}
                      width={barW}
                      height={barH}
                      rx={3}
                      fill={isPeak ? '#0369A1' : '#0EA5E9'}
                      opacity={hoveredIdx !== null && !isHovered ? 0.45 : 0.92}
                      className="transition-opacity duration-150"
                    />
                    <text
                      x={padLeft + idx * slotW + slotW / 2}
                      y={height - 14}
                      textAnchor="middle"
                      className={`text-[10px] ${
                        isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                      }`}
                    >
                      {getShortMonthLabel(rec.monthIndex)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            {hoveredRecord ? (
              <>
                <span className="font-semibold text-slate-900">{hoveredRecord.monthLabel}</span>
                <div className="flex items-center gap-4 font-mono-nums">
                  <span className="text-slate-600">
                    ปริมาณ: <strong className="text-slate-900">{formatNumber(hoveredRecord.waterUnits, 0)}</strong> หน่วย
                  </span>
                  <span className="text-slate-600">
                    ค่าน้ำ: <strong className="text-sky-700">{formatBaht(hoveredRecord.waterCost)}</strong> บาท
                  </span>
                </div>
              </>
            ) : peakRec ? (
              <>
                <span className="text-slate-500">เดือนที่ใช้น้ำสูงสุด: <strong className="text-slate-800">{peakRec.monthLabel}</strong></span>
                <span className="font-mono-nums text-slate-700">
                  {formatNumber(peakRec.waterUnits, 0)} หน่วย · {formatBaht(peakRec.waterCost)} บาท
                </span>
              </>
            ) : null}
          </div>
        </>
      )}
    </section>
  );
}
