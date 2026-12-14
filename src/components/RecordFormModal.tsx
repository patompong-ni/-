import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  buildMonthLabel,
  FISCAL_MONTHS,
  type UtilityRecord,
  type UtilityRecordInput,
} from '../types/utility';
import { BLUEPRINT_LIMITS, formatBaht, formatNumber } from '../utils/validation';

interface RecordFormModalProps {
  open: boolean;
  editingRecord: UtilityRecord | null;
  defaultFiscalYear: number;
  onClose: () => void;
  onSave: (input: UtilityRecordInput, existingId?: string) => Promise<void>;
}

function toNum(val: string): number {
  const parsed = parseFloat(val);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function RecordFormModal({
  open,
  editingRecord,
  defaultFiscalYear,
  onClose,
  onSave,
}: RecordFormModalProps) {
  const [fiscalYear, setFiscalYear] = useState(defaultFiscalYear);
  const [monthIndex, setMonthIndex] = useState(1);
  const [monthLabel, setMonthLabel] = useState('');
  const [mongkutUnits, setMongkutUnits] = useState('');
  const [mongkutCost, setMongkutCost] = useState('');
  const [bldg1Units, setBldg1Units] = useState('');
  const [bldg1Cost, setBldg1Cost] = useState('');
  const [bldg2Units, setBldg2Units] = useState('');
  const [bldg2Cost, setBldg2Cost] = useState('');
  const [renewableUnits, setRenewableUnits] = useState('');
  const [renewableCost, setRenewableCost] = useState('');
  const [waterUnits, setWaterUnits] = useState('');
  const [waterCost, setWaterCost] = useState('');
  const [note, setNote] = useState('');
  const [sourceRef, setSourceRef] = useState('http://www.prm.chula.ac.th');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    if (editingRecord) {
      setFiscalYear(editingRecord.fiscalYear);
      setMonthIndex(editingRecord.monthIndex);
      setMonthLabel(editingRecord.monthLabel);
      setMongkutUnits(String(editingRecord.mongkutUnits));
      setMongkutCost(String(editingRecord.mongkutCost));
      setBldg1Units(String(editingRecord.bldg1Units));
      setBldg1Cost(String(editingRecord.bldg1Cost));
      setBldg2Units(String(editingRecord.bldg2Units));
      setBldg2Cost(String(editingRecord.bldg2Cost));
      setRenewableUnits(String(editingRecord.renewableUnits));
      setRenewableCost(String(editingRecord.renewableCost));
      setWaterUnits(String(editingRecord.waterUnits));
      setWaterCost(String(editingRecord.waterCost));
      setNote(editingRecord.note || '');
      setSourceRef(editingRecord.sourceRef || 'http://www.prm.chula.ac.th');
    } else {
      setFiscalYear(defaultFiscalYear);
      setMonthIndex(1);
      setMonthLabel(buildMonthLabel(defaultFiscalYear, 1));
      setMongkutUnits('0');
      setMongkutCost('0');
      setBldg1Units('0');
      setBldg1Cost('0');
      setBldg2Units('0');
      setBldg2Cost('0');
      setRenewableUnits('0');
      setRenewableCost('0');
      setWaterUnits('0');
      setWaterCost('0');
      setNote('');
      setSourceRef('บันทึกโดยเจ้าหน้าที่คณะ');
    }
  }, [open, editingRecord, defaultFiscalYear]);

  if (!open) return null;

  const autoTotalElecUnits =
    toNum(mongkutUnits) + toNum(bldg1Units) + toNum(bldg2Units) + toNum(renewableUnits);
  const autoTotalElecCost =
    toNum(mongkutCost) + toNum(bldg1Cost) + toNum(bldg2Cost) + toNum(renewableCost);

  const handleMonthOrYearChange = (nextYear: number, nextMonth: number) => {
    setFiscalYear(nextYear);
    setMonthIndex(nextMonth);
    setMonthLabel(buildMonthLabel(nextYear, nextMonth));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (monthLabel.trim().length < BLUEPRINT_LIMITS.MONTH_LABEL_MIN) {
      setErrorMsg('กรุณาระบุชื่อเดือนให้ถูกต้อง (อย่างน้อย 3 ตัวอักษร)');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          fiscalYear,
          monthIndex,
          monthLabel: monthLabel.trim(),
          mongkutUnits: toNum(mongkutUnits),
          mongkutCost: toNum(mongkutCost),
          bldg1Units: toNum(bldg1Units),
          bldg1Cost: toNum(bldg1Cost),
          bldg2Units: toNum(bldg2Units),
          bldg2Cost: toNum(bldg2Cost),
          renewableUnits: toNum(renewableUnits),
          renewableCost: toNum(renewableCost),
          totalElecUnits: autoTotalElecUnits,
          totalElecCost: autoTotalElecCost,
          waterUnits: toNum(waterUnits),
          waterCost: toNum(waterCost),
          note,
          sourceRef,
        },
        editingRecord?.id
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl shadow-xl overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 id="record-modal-title" className="text-base font-semibold text-slate-900">
              {editingRecord ? `แก้ไขข้อมูล ${editingRecord.monthLabel}` : 'บันทึกค่าไฟฟ้าและค่าน้ำประปารายเดือน'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              กรอกจำนวนหน่วยและจำนวนเงินของแต่ละอาคาร ระบบจะคำนวณยอดรวมไฟฟ้าให้อัตโนมัติ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Period Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                ปีงบประมาณ (พ.ศ.)
              </label>
              <input
                type="number"
                min={2500}
                max={2650}
                value={fiscalYear}
                onChange={(e) => handleMonthOrYearChange(Number(e.target.value) || defaultFiscalYear, monthIndex)}
                className="w-full px-3 py-2 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                เดือนตามปีงบประมาณ
              </label>
              <select
                value={monthIndex}
                onChange={(e) => handleMonthOrYearChange(fiscalYear, Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {FISCAL_MONTHS.map((m) => (
                  <option key={m.index} value={m.index}>
                    {m.name} {fiscalYear + m.yearOffset}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                ป้ายชื่อเดือนที่แสดง
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.MONTH_LABEL_MAX}
                value={monthLabel}
                onChange={(e) => setMonthLabel(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          {/* Electricity by Building */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-sm font-semibold text-slate-900">การใช้พลังงานไฟฟ้าแยกตามอาคาร</h3>
              <div className="text-xs font-mono-nums text-slate-600">
                รวมสุทธิ: <strong className="text-slate-900">{formatNumber(autoTotalElecUnits, 2)}</strong> หน่วย ·{' '}
                <strong className="text-blue-700">{formatBaht(autoTotalElecCost)}</strong> บาท
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Mongkut */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                <div className="text-xs font-semibold text-blue-800">อาคารมงกุฎสมมติวงศ์</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">จำนวนหน่วย (kWh)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={mongkutUnits}
                      onChange={(e) => setMongkutUnits(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-sm font-mono-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">จำนวนเงิน (บาท)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={mongkutCost}
                      onChange={(e) => setMongkutCost(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-sm font-mono-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>

              {/* Building 1 */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                <div className="text-xs font-semibold text-teal-800">อาคาร 1</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">จำนวนหน่วย (kWh)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={bldg1Units}
                      onChange={(e) => setBldg1Units(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-sm font-mono-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">จำนวนเงิน (บาท)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={bldg1Cost}
                      onChange={(e) => setBldg1Cost(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-sm font-mono-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>

              {/* Building 2 */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                <div className="text-xs font-semibold text-amber-800">อาคาร 2</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">จำนวนหน่วย (kWh)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={bldg2Units}
                      onChange={(e) => setBldg2Units(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-sm font-mono-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">จำนวนเงิน (บาท)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={bldg2Cost}
                      onChange={(e) => setBldg2Cost(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-sm font-mono-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>

              {/* Renewable */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                <div className="text-xs font-semibold text-emerald-800">พลังงานทดแทน</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">จำนวนหน่วย (kWh)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={renewableUnits}
                      onChange={(e) => setRenewableUnits(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-sm font-mono-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">จำนวนเงิน (บาท)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={renewableCost}
                      onChange={(e) => setRenewableCost(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-sm font-mono-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Water Section */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-2">
              การใช้น้ำประปา
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  จำนวนหน่วยน้ำประปา (ลบ.ม.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={waterUnits}
                  onChange={(e) => setWaterUnits(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ค่าน้ำประปา (บาท)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={waterCost}
                  onChange={(e) => setWaterCost(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Metadata Note & Source */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                หมายเหตุ (ไม่เกิน {BLUEPRINT_LIMITS.NOTE_MAX} ตัวอักษร)
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.NOTE_MAX}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="เช่น ปิดปรับปรุงอาคาร 2 ช่วงปลายเดือน"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                แหล่งอ้างอิงข้อมูล
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.SOURCE_REF_MAX}
                value={sourceRef}
                onChange={(e) => setSourceRef(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors"
            >
              {submitting ? 'กำลังบันทึก...' : editingRecord ? 'บันทึกการแก้ไข' : 'บันทึกข้อมูล'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
