import { useMemo, useState } from 'react';
import { Download, Pencil, Search, Trash2, Check, X } from 'lucide-react';
import type { UtilityRecord } from '../types/utility';
import { formatBaht, formatNumber } from '../utils/validation';

interface UtilityTableProps {
  records: UtilityRecord[];
  fiscalYear: number;
  onEdit: (record: UtilityRecord) => void;
  onDelete: (recordId: string) => Promise<void>;
  onAddNew: () => void;
}

export function UtilityTable({
  records,
  fiscalYear,
  onEdit,
  onDelete,
  onAddNew,
}: UtilityTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const sortedRecords = useMemo(
    () => [...records].sort((a, b) => a.monthIndex - b.monthIndex),
    [records]
  );

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedRecords;
    return sortedRecords.filter(
      (r) =>
        r.monthLabel.toLowerCase().includes(q) ||
        r.note.toLowerCase().includes(q)
    );
  }, [sortedRecords, searchQuery]);

  const totals = useMemo(() => {
    return filteredRecords.reduce(
      (acc, r) => ({
        mongkutUnits: acc.mongkutUnits + r.mongkutUnits,
        mongkutCost: acc.mongkutCost + r.mongkutCost,
        bldg1Units: acc.bldg1Units + r.bldg1Units,
        bldg1Cost: acc.bldg1Cost + r.bldg1Cost,
        bldg2Units: acc.bldg2Units + r.bldg2Units,
        bldg2Cost: acc.bldg2Cost + r.bldg2Cost,
        renewableUnits: acc.renewableUnits + r.renewableUnits,
        renewableCost: acc.renewableCost + r.renewableCost,
        totalElecUnits: acc.totalElecUnits + r.totalElecUnits,
        totalElecCost: acc.totalElecCost + r.totalElecCost,
        waterUnits: acc.waterUnits + r.waterUnits,
        waterCost: acc.waterCost + r.waterCost,
      }),
      {
        mongkutUnits: 0,
        mongkutCost: 0,
        bldg1Units: 0,
        bldg1Cost: 0,
        bldg2Units: 0,
        bldg2Cost: 0,
        renewableUnits: 0,
        renewableCost: 0,
        totalElecUnits: 0,
        totalElecCost: 0,
        waterUnits: 0,
        waterCost: 0,
      }
    );
  }, [filteredRecords]);

  const peakElecId = useMemo(() => {
    if (sortedRecords.length === 0) return null;
    return sortedRecords.reduce((max, r) => (r.totalElecCost > max.totalElecCost ? r : max)).id;
  }, [sortedRecords]);

  const gridElecUnits = totals.mongkutUnits + totals.bldg1Units + totals.bldg2Units;
  const gridElecCost = totals.mongkutCost + totals.bldg1Cost + totals.bldg2Cost;

  const handleExportCsv = () => {
    const headers = [
      'เดือน',
      'อาคารมงกุฎสมมติวงศ์ (หน่วย)',
      'อาคารมงกุฎสมมติวงศ์ (บาท)',
      'อาคาร 1 (หน่วย)',
      'อาคาร 1 (บาท)',
      'อาคาร 2 (หน่วย)',
      'อาคาร 2 (บาท)',
      'พลังงานทดแทน (หน่วย)',
      'พลังงานทดแทน (บาท)',
      'รวมไฟฟ้า (หน่วย)',
      'รวมไฟฟ้า (บาท)',
      'น้ำประปา (หน่วย)',
      'น้ำประปา (บาท)',
      'หมายเหตุ',
    ];
    const rows = filteredRecords.map((r) => [
      r.monthLabel,
      r.mongkutUnits,
      r.mongkutCost.toFixed(2),
      r.bldg1Units,
      r.bldg1Cost.toFixed(2),
      r.bldg2Units,
      r.bldg2Cost.toFixed(2),
      r.renewableUnits,
      r.renewableCost.toFixed(2),
      r.totalElecUnits,
      r.totalElecCost.toFixed(2),
      r.waterUnits,
      r.waterCost.toFixed(2),
      `"${(r.note || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `faculty-utilities-fy${fiscalYear}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Toolbar */}
      <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            ตารางแสดงการใช้พลังงานไฟฟ้าและการใช้น้ำประปา ประจำปีงบประมาณ {fiscalYear}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            แสดงหน่วยการใช้และจำนวนเงินแยกรายอาคาร พร้อมยอดรวมไฟฟ้าและน้ำประปาประจำเดือน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาเดือนหรือหมายเหตุ..."
              className="pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 w-52"
            />
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredRecords.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>ส่งออก CSV</span>
          </button>
        </div>
      </div>

      {/* Table */}
      {filteredRecords.length === 0 ? (
        <div className="p-12 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700">
            {searchQuery
              ? 'ไม่พบรายการที่ตรงกับคำค้นหา'
              : `ยังไม่มีข้อมูลบันทึกสำหรับปีงบประมาณ ${fiscalYear}`}
          </p>
          <p className="text-xs text-slate-500">
            {searchQuery
              ? 'ลองปรับคำค้นหาหรือล้างช่องค้นหาเพื่อดูรายการทั้งหมด'
              : 'คุณสามารถเพิ่มบันทึกข้อมูลรายเดือนใหม่ได้ทันที'}
          </p>
          {!searchQuery && (
            <button
              type="button"
              onClick={onAddNew}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
            >
              บันทึกข้อมูลเดือนแรก
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/90 text-slate-700 border-b border-slate-200">
                <th
                  rowSpan={2}
                  className="sticky left-0 z-10 bg-slate-100 px-3 py-2.5 text-left font-semibold border-r border-slate-200 min-w-[130px]"
                >
                  เดือน
                </th>
                <th
                  colSpan={2}
                  className="px-2 py-2 text-center font-semibold border-r border-slate-200 text-blue-800"
                >
                  อาคารมงกุฎสมมติวงศ์
                </th>
                <th
                  colSpan={2}
                  className="px-2 py-2 text-center font-semibold border-r border-slate-200 text-teal-800"
                >
                  อาคาร 1
                </th>
                <th
                  colSpan={2}
                  className="px-2 py-2 text-center font-semibold border-r border-slate-200 text-amber-800"
                >
                  อาคาร 2
                </th>
                <th
                  colSpan={2}
                  className="px-2 py-2 text-center font-semibold border-r border-slate-200 text-emerald-800"
                >
                  พลังงานทดแทน
                </th>
                <th
                  colSpan={2}
                  className="px-2 py-2 text-center font-semibold border-r border-slate-200 text-slate-900 bg-slate-200/50"
                >
                  รวมไฟฟ้า
                </th>
                <th
                  colSpan={2}
                  className="px-2 py-2 text-center font-semibold border-r border-slate-200 text-sky-800"
                >
                  การใช้น้ำประปา
                </th>
                <th rowSpan={2} className="px-3 py-2 text-center font-semibold min-w-[84px]">
                  จัดการ
                </th>
              </tr>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 text-[11px]">
                <th className="px-2.5 py-2 text-right font-medium border-r border-slate-200/70 whitespace-nowrap">
                  จำนวนหน่วย
                </th>
                <th className="px-2.5 py-2 text-right font-medium border-r border-slate-200 whitespace-nowrap">
                  จำนวนเงิน
                </th>
                <th className="px-2.5 py-2 text-right font-medium border-r border-slate-200/70 whitespace-nowrap">
                  จำนวนหน่วย
                </th>
                <th className="px-2.5 py-2 text-right font-medium border-r border-slate-200 whitespace-nowrap">
                  จำนวนเงิน
                </th>
                <th className="px-2.5 py-2 text-right font-medium border-r border-slate-200/70 whitespace-nowrap">
                  จำนวนหน่วย
                </th>
                <th className="px-2.5 py-2 text-right font-medium border-r border-slate-200 whitespace-nowrap">
                  จำนวนเงิน
                </th>
                <th className="px-2.5 py-2 text-right font-medium border-r border-slate-200/70 whitespace-nowrap">
                  จำนวนหน่วย
                </th>
                <th className="px-2.5 py-2 text-right font-medium border-r border-slate-200 whitespace-nowrap">
                  จำนวนเงิน
                </th>
                <th className="px-2.5 py-2 text-right font-medium border-r border-slate-200/70 bg-slate-100/70 whitespace-nowrap">
                  จำนวนหน่วย
                </th>
                <th className="px-2.5 py-2 text-right font-medium border-r border-slate-200 bg-slate-100/70 whitespace-nowrap">
                  จำนวนเงิน
                </th>
                <th className="px-2.5 py-2 text-right font-medium border-r border-slate-200/70 whitespace-nowrap">
                  จำนวนหน่วย
                </th>
                <th className="px-2.5 py-2 text-right font-medium border-r border-slate-200 whitespace-nowrap">
                  จำนวนเงิน
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.map((r) => {
                const isPeak = r.id === peakElecId;
                return (
                  <tr
                    key={r.id}
                    className={`hover:bg-slate-50/90 transition-colors ${
                      isPeak ? 'bg-amber-50/35' : 'bg-white'
                    }`}
                  >
                    <td
                      className={`sticky left-0 z-10 px-3 py-2.5 font-medium text-slate-900 border-r border-slate-200 whitespace-nowrap ${
                        isPeak ? 'bg-amber-50/90' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span>{r.monthLabel}</span>
                        {isPeak && (
                          <span className="text-[10px] font-medium text-amber-700">
                            สูงสุด
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono-nums text-slate-700 border-r border-slate-100 whitespace-nowrap">
                      {formatNumber(r.mongkutUnits, r.mongkutUnits % 1 === 0 ? 0 : 2)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono-nums text-slate-900 border-r border-slate-200 whitespace-nowrap">
                      {formatBaht(r.mongkutCost)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono-nums text-slate-700 border-r border-slate-100 whitespace-nowrap">
                      {formatNumber(r.bldg1Units, r.bldg1Units % 1 === 0 ? 0 : 2)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono-nums text-slate-900 border-r border-slate-200 whitespace-nowrap">
                      {formatBaht(r.bldg1Cost)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono-nums text-slate-700 border-r border-slate-100 whitespace-nowrap">
                      {formatNumber(r.bldg2Units, r.bldg2Units % 1 === 0 ? 0 : 2)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono-nums text-slate-900 border-r border-slate-200 whitespace-nowrap">
                      {formatBaht(r.bldg2Cost)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono-nums text-emerald-700 border-r border-slate-100 whitespace-nowrap">
                      {formatNumber(r.renewableUnits, 2)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono-nums text-emerald-800 border-r border-slate-200 whitespace-nowrap">
                      {formatBaht(r.renewableCost)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono-nums font-medium text-slate-800 bg-slate-50/70 border-r border-slate-100 whitespace-nowrap">
                      {formatNumber(r.totalElecUnits, 2)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono-nums font-semibold text-slate-900 bg-slate-50/70 border-r border-slate-200 whitespace-nowrap">
                      {formatBaht(r.totalElecCost)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono-nums text-slate-700 border-r border-slate-100 whitespace-nowrap">
                      {formatNumber(r.waterUnits, r.waterUnits % 1 === 0 ? 0 : 2)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono-nums text-sky-800 border-r border-slate-200 whitespace-nowrap">
                      {formatBaht(r.waterCost)}
                    </td>
                    <td className="px-2.5 py-2 text-center whitespace-nowrap">
                      {confirmDeleteId === r.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(r.id)}
                            disabled={deletingId === r.id}
                            title="ยืนยันการลบ"
                            className="p-1.5 text-white bg-red-600 rounded hover:bg-red-700 transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            title="ยกเลิก"
                            className="p-1.5 text-slate-600 bg-slate-100 rounded hover:bg-slate-200 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(r)}
                            title="แก้ไขข้อมูล"
                            className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(r.id)}
                            title="ลบรายการ"
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 border-t-2 border-slate-300 font-semibold text-slate-900">
                <td className="sticky left-0 z-10 bg-slate-100 px-3 py-3 border-r border-slate-200">
                  รวม
                </td>
                <td className="px-2.5 py-3 text-right font-mono-nums border-r border-slate-200/70 whitespace-nowrap">
                  {formatNumber(totals.mongkutUnits, 0)}
                </td>
                <td className="px-2.5 py-3 text-right font-mono-nums border-r border-slate-200 whitespace-nowrap">
                  {formatBaht(totals.mongkutCost)}
                </td>
                <td className="px-2.5 py-3 text-right font-mono-nums border-r border-slate-200/70 whitespace-nowrap">
                  {formatNumber(totals.bldg1Units, 0)}
                </td>
                <td className="px-2.5 py-3 text-right font-mono-nums border-r border-slate-200 whitespace-nowrap">
                  {formatBaht(totals.bldg1Cost)}
                </td>
                <td className="px-2.5 py-3 text-right font-mono-nums border-r border-slate-200/70 whitespace-nowrap">
                  {formatNumber(totals.bldg2Units, 0)}
                </td>
                <td className="px-2.5 py-3 text-right font-mono-nums border-r border-slate-200 whitespace-nowrap">
                  {formatBaht(totals.bldg2Cost)}
                </td>
                <td className="px-2.5 py-3 text-right font-mono-nums text-emerald-800 border-r border-slate-200/70 whitespace-nowrap">
                  {formatNumber(totals.renewableUnits, 2)}
                </td>
                <td className="px-2.5 py-3 text-right font-mono-nums text-emerald-900 border-r border-slate-200 whitespace-nowrap">
                  {formatBaht(totals.renewableCost)}
                </td>
                <td className="px-2.5 py-3 text-right font-mono-nums bg-slate-200/60 border-r border-slate-200/70 whitespace-nowrap">
                  {formatNumber(totals.totalElecUnits, 2)}
                </td>
                <td className="px-2.5 py-3 text-right font-mono-nums bg-slate-200/60 border-r border-slate-200 whitespace-nowrap">
                  {formatBaht(totals.totalElecCost)}
                </td>
                <td className="px-2.5 py-3 text-right font-mono-nums border-r border-slate-200/70 whitespace-nowrap">
                  {formatNumber(totals.waterUnits, 0)}
                </td>
                <td className="px-2.5 py-3 text-right font-mono-nums text-sky-900 border-r border-slate-200 whitespace-nowrap">
                  {formatBaht(totals.waterCost)}
                </td>
                <td className="px-2.5 py-3 text-center text-slate-500">
                  {filteredRecords.length} เดือน
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* Summary Strip mirroring the PDF bottom summary table */}
      {filteredRecords.length > 0 && (
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 flex-1">
            <div>
              <div className="text-slate-500">หน่วยไฟฟ้าหลัก (3 อาคาร)</div>
              <div className="font-mono-nums font-semibold text-slate-900 mt-0.5">
                {formatNumber(gridElecUnits, 0)} หน่วย
              </div>
            </div>
            <div>
              <div className="text-slate-500">ค่าไฟฟ้าหลัก (3 อาคาร)</div>
              <div className="font-mono-nums font-semibold text-slate-900 mt-0.5">
                {formatBaht(gridElecCost)} บาท
              </div>
            </div>
            <div>
              <div className="text-slate-500">หน่วยน้ำประปารวม</div>
              <div className="font-mono-nums font-semibold text-slate-900 mt-0.5">
                {formatNumber(totals.waterUnits, 0)} หน่วย
              </div>
            </div>
            <div>
              <div className="text-slate-500">ค่าไฟฟ้ารวมพลังงานทดแทน</div>
              <div className="font-mono-nums font-semibold text-blue-800 mt-0.5">
                {formatBaht(totals.totalElecCost)} บาท
              </div>
            </div>
            <div>
              <div className="text-slate-500">ค่าน้ำประปารวมสุทธิ</div>
              <div className="font-mono-nums font-semibold text-sky-800 mt-0.5">
                {formatBaht(totals.waterCost)} บาท
              </div>
            </div>
          </div>
          <div className="text-[11px] text-slate-500 shrink-0">
            อ้างอิงข้อมูลต้นฉบับ: <span className="font-mono-nums">prm.chula.ac.th</span>
          </div>
        </div>
      )}
    </section>
  );
}
