import { useMemo, useState } from 'react';
import { BUILDINGS, type UtilityRecord } from '../types/utility';
import { formatBaht, formatNumber } from '../utils/validation';

interface BuildingSharePanelProps {
  records: UtilityRecord[];
  fiscalYear: number;
}

export function BuildingSharePanel({ records, fiscalYear }: BuildingSharePanelProps) {
  const [basis, setBasis] = useState<'cost' | 'units'>('cost');

  const summary = useMemo(() => {
    const totals = BUILDINGS.map((b) => {
      const cost = records.reduce((acc, r) => acc + Number(r[b.costField]), 0);
      const units = records.reduce((acc, r) => acc + Number(r[b.unitsField]), 0);
      return {
        ...b,
        cost,
        units,
        rate: units > 0 ? cost / units : 0,
      };
    });

    const grandCost = totals.reduce((acc, t) => acc + t.cost, 0);
    const grandUnits = totals.reduce((acc, t) => acc + t.units, 0);

    return {
      items: totals.map((t) => ({
        ...t,
        sharePct:
          basis === 'cost'
            ? grandCost > 0
              ? (t.cost / grandCost) * 100
              : 0
            : grandUnits > 0
              ? (t.units / grandUnits) * 100
              : 0,
      })),
      grandCost,
      grandUnits,
    };
  }, [records, basis]);

  // SVG Donut calculation
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            สัดส่วนค่าไฟฟ้าและอัตราเฉลี่ยรายอาคาร (ปี {fiscalYear})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            เปรียบเทียบสัดส่วนรวมทั้งปีงบประมาณและอัตราค่าไฟเฉลี่ยต่อหน่วย
          </p>
        </div>
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200/80 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setBasis('cost')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              basis === 'cost'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ตามค่าใช้จ่าย (฿)
          </button>
          <button
            type="button"
            onClick={() => setBasis('units')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              basis === 'units'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ตามหน่วยไฟ (kWh)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[164px_1fr] gap-6 items-center">
        {/* Donut SVG */}
        <div className="relative w-40 h-40 mx-auto shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 144 144" className="w-full h-full -rotate-90">
            <circle
              cx={72}
              cy={72}
              r={radius}
              fill="none"
              stroke="#F1F5F9"
              strokeWidth={18}
            />
            {(() => {
              let offsetAcc = 0;
              return summary.items.map((item) => {
                const segLen = (item.sharePct / 100) * circumference;
                const currentOffset = offsetAcc;
                offsetAcc += segLen;
                return (
                  <circle
                    key={item.key}
                    cx={72}
                    cy={72}
                    r={radius}
                    fill="none"
                    stroke={item.color}
                    strokeWidth={18}
                    strokeDasharray={`${segLen} ${circumference}`}
                    strokeDashoffset={-currentOffset}
                  />
                );
              });
            })()}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
            <span className="text-[11px] text-slate-500">
              {basis === 'cost' ? 'รวมค่าไฟ' : 'รวมหน่วยไฟ'}
            </span>
            <span className="text-sm font-bold text-slate-900 font-mono-nums">
              {basis === 'cost'
                ? `${(summary.grandCost / 1_000_000).toFixed(2)}M`
                : `${(summary.grandUnits / 1_000).toFixed(1)}k`}
            </span>
            <span className="text-[10px] text-slate-400">
              {basis === 'cost' ? 'บาท' : 'kWh'}
            </span>
          </div>
        </div>

        {/* Ranked Building Rows */}
        <div className="space-y-3.5">
          {summary.items.map((item) => (
            <div key={item.key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-medium text-slate-800 truncate">{item.label}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono-nums">
                  <span className="text-slate-500">
                    เฉลี่ย {item.rate.toFixed(2)} ฿/หน่วย
                  </span>
                  <span className="font-semibold text-slate-900 w-12 text-right">
                    {item.sharePct.toFixed(1)}%
                  </span>
                </div>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(item.sharePct, 100)}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono-nums">
                <span>{formatNumber(item.units, 2)} หน่วย</span>
                <span>{formatBaht(item.cost)} บาท</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
