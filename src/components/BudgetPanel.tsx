import React, { useEffect, useState } from 'react';
import { BUILDINGS, type FacultySettings, type UtilityRecord } from '../types/utility';
import { formatBaht, formatNumber } from '../utils/validation';

interface BudgetPanelProps {
  records: UtilityRecord[];
  fiscalYear: number;
  settings: FacultySettings;
  onSaveSettings: (next: {
    facultyName: string;
    annualElecBudget: number;
    annualWaterBudget: number;
  }) => Promise<void>;
}

export function BudgetPanel({
  records,
  fiscalYear,
  settings,
  onSaveSettings,
}: BudgetPanelProps) {
  const [facultyName, setFacultyName] = useState(settings.facultyName);
  const [elecBudget, setElecBudget] = useState(String(settings.annualElecBudget));
  const [waterBudget, setWaterBudget] = useState(String(settings.annualWaterBudget));
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setFacultyName(settings.facultyName);
    setElecBudget(String(settings.annualElecBudget));
    setWaterBudget(String(settings.annualWaterBudget));
  }, [settings]);

  const totalElecCost = records.reduce((s, r) => s + r.totalElecCost, 0);
  const totalWaterCost = records.reduce((s, r) => s + r.waterCost, 0);
  const totalElecUnits = records.reduce((s, r) => s + r.totalElecUnits, 0);
  const totalWaterUnits = records.reduce((s, r) => s + r.waterUnits, 0);

  const elecBudgetNum = Math.max(Number(elecBudget) || 0, 0);
  const waterBudgetNum = Math.max(Number(waterBudget) || 0, 0);

  const elecPct = elecBudgetNum > 0 ? (totalElecCost / elecBudgetNum) * 100 : 0;
  const waterPct = waterBudgetNum > 0 ? (totalWaterCost / waterBudgetNum) * 100 : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSaveSettings({
        facultyName,
        annualElecBudget: elecBudgetNum,
        annualWaterBudget: waterBudgetNum,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Budget Utilization */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            การติดตามงบประมาณสาธารณูปโภค (ปีงบประมาณ {fiscalYear})
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            เปรียบเทียบรายจ่ายจริงสะสมเทียบกับกรอบงบประมาณประจำปี และวิเคราะห์ต้นทุนต่อหน่วย
          </p>
        </div>

        <div className="space-y-5">
          {/* Electricity Budget Bar */}
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-lg space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">งบประมาณค่าไฟฟ้า</span>
              <span
                className={`text-xs font-semibold font-mono-nums ${
                  elecPct > 100
                    ? 'text-red-700'
                    : elecPct > 85
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                }`}
              >
                ใช้ไป {elecPct.toFixed(1)}% ({elecPct > 100 ? 'เกินงบประมาณ' : 'อยู่ในกรอบงบ'})
              </span>
            </div>
            <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  elecPct > 100 ? 'bg-red-600' : elecPct > 85 ? 'bg-amber-500' : 'bg-blue-700'
                }`}
                style={{ width: `${Math.min(elecPct, 100)}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-nums text-slate-600">
              <span>จ่ายจริง: {formatBaht(totalElecCost)} บาท</span>
              <span>งบตั้งไว้: {formatBaht(elecBudgetNum)} บาท</span>
            </div>
          </div>

          {/* Water Budget Bar */}
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-lg space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">งบประมาณค่าน้ำประปา</span>
              <span
                className={`text-xs font-semibold font-mono-nums ${
                  waterPct > 100
                    ? 'text-red-700'
                    : waterPct > 85
                      ? 'text-amber-700'
                      : 'text-sky-700'
                }`}
              >
                ใช้ไป {waterPct.toFixed(1)}% ({waterPct > 100 ? 'เกินงบประมาณ' : 'อยู่ในกรอบงบ'})
              </span>
            </div>
            <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  waterPct > 100 ? 'bg-red-600' : waterPct > 85 ? 'bg-amber-500' : 'bg-sky-600'
                }`}
                style={{ width: `${Math.min(waterPct, 100)}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-nums text-slate-600">
              <span>จ่ายจริง: {formatBaht(totalWaterCost)} บาท</span>
              <span>งบตั้งไว้: {formatBaht(waterBudgetNum)} บาท</span>
            </div>
          </div>
        </div>

        {/* Unit Efficiency Table */}
        <div className="pt-2 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">อัตราค่าใช้จ่ายเฉลี่ยต่อหน่วยรายอาคาร</h3>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <th className="px-3.5 py-2.5 text-left font-semibold">แหล่งพลังงาน / อาคาร</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">หน่วยรวม</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">ค่าใช้จ่ายรวม (บาท)</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">เฉลี่ย (บาท/หน่วย)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {BUILDINGS.map((b) => {
                  const units = records.reduce((s, r) => s + Number(r[b.unitsField]), 0);
                  const cost = records.reduce((s, r) => s + Number(r[b.costField]), 0);
                  const rate = units > 0 ? cost / units : 0;
                  return (
                    <tr key={b.key} className="bg-white">
                      <td className="px-3.5 py-2.5 font-medium text-slate-900">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: b.color }}
                          />
                          <span>{b.label}</span>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono-nums text-slate-700">
                        {formatNumber(units, 2)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono-nums text-slate-900">
                        {formatBaht(cost)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono-nums font-semibold text-slate-900">
                        {rate.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-slate-50 font-semibold text-slate-900 border-t border-slate-200">
                  <td className="px-3.5 py-2.5">รวมพลังงานไฟฟ้าทั้งหมด</td>
                  <td className="px-3.5 py-2.5 text-right font-mono-nums">
                    {formatNumber(totalElecUnits, 2)}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono-nums">
                    {formatBaht(totalElecCost)}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono-nums">
                    {totalElecUnits > 0 ? (totalElecCost / totalElecUnits).toFixed(2) : '0.00'}
                  </td>
                </tr>
                <tr className="bg-white font-medium text-sky-900 border-t border-slate-200">
                  <td className="px-3.5 py-2.5">การใช้น้ำประปารวม</td>
                  <td className="px-3.5 py-2.5 text-right font-mono-nums">
                    {formatNumber(totalWaterUnits, 0)} ลบ.ม.
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono-nums">
                    {formatBaht(totalWaterCost)}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono-nums">
                    {totalWaterUnits > 0 ? (totalWaterCost / totalWaterUnits).toFixed(2) : '0.00'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Settings Form */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">ตั้งค่าหน่วยงานและกรอบงบประมาณ</h2>
          <p className="text-xs text-slate-500 mt-1">
            กำหนดชื่อหน่วยงานและเป้าหมายงบประมาณค่าไฟฟ้า-ค่าน้ำประปาประจำปี
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              ชื่อคณะ / หน่วยงาน
            </label>
            <input
              type="text"
              maxLength={120}
              required
              value={facultyName}
              onChange={(e) => setFacultyName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              งบประมาณค่าไฟฟ้าประจำปี (บาท)
            </label>
            <input
              type="number"
              min={0}
              step="1000"
              value={elecBudget}
              onChange={(e) => setElecBudget(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              งบประมาณค่าน้ำประปาประจำปี (บาท)
            </label>
            <input
              type="number"
              min={0}
              step="1000"
              value={waterBudget}
              onChange={(e) => setWaterBudget(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            <span className="text-xs text-emerald-700 font-medium">
              {savedNotice ? 'บันทึกการตั้งค่าเรียบร้อยแล้ว' : ''}
            </span>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
