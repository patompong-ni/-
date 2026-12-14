import { useMemo } from 'react';
import { BUILDINGS, type UtilityRecord } from '../types/utility';
import { formatBaht, formatNumber } from '../utils/validation';
import { SafeImage } from './SafeImage';

interface BuildingShowcaseGridProps {
  records: UtilityRecord[];
  fiscalYear: number;
  onInspectBuilding?: () => void;
}

export function BuildingShowcaseGrid({
  records,
  fiscalYear,
  onInspectBuilding,
}: BuildingShowcaseGridProps) {
  const buildingStats = useMemo(() => {
    const grandTotalCost = records.reduce((sum, r) => sum + r.totalElecCost, 0);

    return BUILDINGS.map((b) => {
      const totalCost = records.reduce((sum, r) => sum + Number(r[b.costField]), 0);
      const totalUnits = records.reduce((sum, r) => sum + Number(r[b.unitsField]), 0);
      const sharePct = grandTotalCost > 0 ? (totalCost / grandTotalCost) * 100 : 0;
      const avgRate = totalUnits > 0 ? totalCost / totalUnits : 0;
      const peakMonth =
        records.length > 0
          ? records.reduce((max, r) =>
              Number(r[b.costField]) > Number(max[b.costField]) ? r : max
            )
          : null;

      return {
        ...b,
        totalCost,
        totalUnits,
        sharePct,
        avgRate,
        peakMonth,
      };
    });
  }, [records]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            ข้อมูลการใช้ไฟฟ้าแยกตามอาคาร (ปีงบประมาณ {fiscalYear})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            ภาพรวมอาคารและแหล่งพลังงานทดแทนทั้ง 4 จุด พร้อมยอดค่าใช้จ่ายสะสมและเดือนที่ใช้งานสูงสุด
          </p>
        </div>
        {onInspectBuilding && (
          <button
            type="button"
            onClick={onInspectBuilding}
            className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            ดูวิเคราะห์เปรียบเทียบเชิงลึก
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {buildingStats.map((item) => (
          <article
            key={item.key}
            className={`bg-gradient-to-b ${item.tintClass} border rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5`}
          >
            <div>
              {/* 4:3 Building Photograph with subtle bottom contrast gradient */}
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-200">
                <SafeImage
                  src={item.imagePath}
                  alt={item.label}
                  fallbackGradient={item.fallbackGradient}
                  fallbackLabel={item.label}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0 ring-1 ring-white/50"
                      style={{ backgroundColor: item.color }}
                    />
                    <h3 className="text-sm font-semibold truncate">{item.label}</h3>
                  </div>
                  <p className="text-[11px] text-slate-200 mt-0.5 truncate">{item.roleLabel}</p>
                </div>
              </div>

              {/* Metrics Body */}
              <div className="p-4 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-slate-500">ค่าไฟฟ้ารวมทั้งปี</div>
                    <div className={`text-lg font-bold font-mono-nums ${item.textClass}`}>
                      {formatBaht(item.totalCost)} <span className="text-xs font-normal text-slate-500">฿</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-slate-500">สัดส่วน</div>
                    <div className="text-sm font-semibold font-mono-nums text-slate-900">
                      {item.sharePct.toFixed(1)}%
                    </div>
                  </div>
                </div>

                <div className="h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(item.sharePct, 100)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/70 text-xs">
                  <div>
                    <div className="text-[11px] text-slate-500">จำนวนหน่วยรวม</div>
                    <div className="font-mono-nums font-semibold text-slate-800">
                      {formatNumber(item.totalUnits, 0)} kWh
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-slate-500">เฉลี่ยต่อหน่วย</div>
                    <div className="font-mono-nums font-semibold text-slate-800">
                      {item.avgRate.toFixed(2)} ฿
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {item.peakMonth && (
              <div className="px-4 py-2.5 bg-white/75 border-t border-slate-200/70 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-500 truncate">สูงสุด: {item.peakMonth.monthLabel}</span>
                <span className="font-mono-nums font-medium text-slate-800 shrink-0">
                  {formatBaht(Number(item.peakMonth[item.costField]))} ฿
                </span>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
