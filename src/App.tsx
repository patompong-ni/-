import { useMemo, useState } from 'react';
import { Building2, CloudUpload, Droplets, LogIn, LogOut, Plus, Sun, Zap } from 'lucide-react';
import { BuildingElectricityChart } from './components/BuildingElectricityChart';
import { BuildingSharePanel } from './components/BuildingSharePanel';
import { BuildingShowcaseGrid } from './components/BuildingShowcaseGrid';
import { WaterUsageChart } from './components/WaterUsageChart';
import { UtilityTable } from './components/UtilityTable';
import { RecordFormModal } from './components/RecordFormModal';
import { BudgetPanel } from './components/BudgetPanel';
import { SafeImage } from './components/SafeImage';
import { useFirebase } from './context/FirebaseContext';
import { BUILDINGS, type UtilityRecord } from './types/utility';
import { formatBaht, formatNumber } from './utils/validation';

type TabKey = 'overview' | 'buildings' | 'ledger' | 'budget';

const HERO_IMAGE_PATH = '/assets/aistudio/____________________12f51aa9.jpg';

export default function App() {
  const {
    user,
    authReady,
    loadingData,
    syncing,
    authError,
    records,
    isShowingPreview,
    settings,
    signInWithGoogle,
    logout,
    saveRecord,
    removeRecord,
    importBaseline2569,
    updateFacultySettings,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [selectedYear, setSelectedYear] = useState<number>(2569);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<UtilityRecord | null>(null);

  const availableYears = useMemo(() => {
    const set = new Set<number>([2569]);
    for (const r of records) {
      set.add(r.fiscalYear);
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [records]);

  const yearRecords = useMemo(
    () =>
      records
        .filter((r) => r.fiscalYear === selectedYear)
        .sort((a, b) => a.monthIndex - b.monthIndex),
    [records, selectedYear]
  );

  const kpis = useMemo(() => {
    const totalElecCost = yearRecords.reduce((s, r) => s + r.totalElecCost, 0);
    const totalElecUnits = yearRecords.reduce((s, r) => s + r.totalElecUnits, 0);
    const totalWaterCost = yearRecords.reduce((s, r) => s + r.waterCost, 0);
    const totalWaterUnits = yearRecords.reduce((s, r) => s + r.waterUnits, 0);
    const renewableUnits = yearRecords.reduce((s, r) => s + r.renewableUnits, 0);
    const renewableCost = yearRecords.reduce((s, r) => s + r.renewableCost, 0);

    const buildingTotals = BUILDINGS.filter((b) => b.key !== 'renewable').map((b) => ({
      ...b,
      cost: yearRecords.reduce((s, r) => s + Number(r[b.costField]), 0),
      units: yearRecords.reduce((s, r) => s + Number(r[b.unitsField]), 0),
    }));
    const topBuilding = buildingTotals.sort((a, b) => b.cost - a.cost)[0];
    const topBuildingShare =
      totalElecCost > 0 && topBuilding ? (topBuilding.cost / totalElecCost) * 100 : 0;
    const renewableUnitShare =
      totalElecUnits > 0 ? (renewableUnits / totalElecUnits) * 100 : 0;

    return {
      totalElecCost,
      totalElecUnits,
      totalWaterCost,
      totalWaterUnits,
      renewableUnits,
      renewableCost,
      renewableUnitShare,
      topBuilding,
      topBuildingShare,
    };
  }, [yearRecords]);

  const openNewModal = () => {
    setEditingRecord(null);
    setModalOpen(true);
  };

  const openEditModal = (rec: UtilityRecord) => {
    setEditingRecord(rec);
    setModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar */}
      <header className="bg-white/95 backdrop-blur-xs border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand title */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('overview');
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            ระบบสาธารณูปโภคคณะ
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {(
              [
                { key: 'overview', label: 'ภาพรวม' },
                { key: 'buildings', label: 'เปรียบเทียบอาคาร' },
                { key: 'ledger', label: 'ตารางบันทึก' },
                { key: 'budget', label: 'งบประมาณ' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-blue-700 text-blue-800 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={openNewModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>บันทึกข้อมูลเดือนใหม่</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Tabs */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {(
          [
            { key: 'overview', label: 'ภาพรวม' },
            { key: 'buildings', label: 'เปรียบเทียบอาคาร' },
            { key: 'ledger', label: 'ตารางบันทึก' },
            { key: 'budget', label: 'งบประมาณ' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              activeTab === tab.key
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Campus Architectural Hero Banner with Measured Scrim */}
        <section className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[210px] flex items-end">
          <SafeImage
            src={HERO_IMAGE_PATH}
            alt="ทัศนียภาพอาคารคณะและระบบพลังงานสะอาด"
            fallbackGradient="from-blue-900 via-slate-900 to-teal-900"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-900/80 to-slate-900/50" />

          <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 text-white">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs text-sky-200/90">
                <span className="truncate max-w-md">{settings.facultyName}</span>
                <span aria-hidden="true">·</span>
                <span>ปีงบประมาณ {selectedYear}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {user
                    ? isShowingPreview
                      ? 'ข้อมูลอ้างอิง (ยังไม่ได้บันทึกเข้าบัญชี)'
                      : 'ซิงก์ข้อมูลคลาวด์แล้ว'
                    : 'โหมดดูข้อมูลอ้างอิงจากเอกสารแนบ'}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
                รายงานการใช้พลังงานไฟฟ้าและน้ำประปา
              </h1>
              <p className="text-sm text-slate-200 leading-relaxed">
                ติดตามค่าใช้จ่ายและปริมาณการใช้ไฟฟ้าแยกตามอาคาร พลังงานแสงอาทิตย์ทดแทน และน้ำประปาตลอดปีงบประมาณ
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {/* Fiscal Year Filter */}
              <div className="flex items-center gap-2 bg-slate-950/60 backdrop-blur-xs border border-white/20 rounded-lg px-3 py-1.5">
                <label htmlFor="fy-select" className="text-xs font-medium text-slate-200 whitespace-nowrap">
                  ปีงบประมาณ
                </label>
                <select
                  id="fy-select"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="bg-transparent text-xs font-semibold font-mono-nums text-white focus:outline-none cursor-pointer"
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr} className="text-slate-900 bg-white">
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              {/* Auth & Baseline Sync Actions */}
              {authReady && !user && (
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-white rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5 text-blue-700" />
                  <span>เข้าสู่ระบบด้วย Google เพื่อจัดเก็บถาวร</span>
                </button>
              )}

              {authReady && user && (
                <div className="flex flex-wrap items-center gap-2.5">
                  {isShowingPreview && (
                    <button
                      type="button"
                      onClick={importBaseline2569}
                      disabled={syncing}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                    >
                      <CloudUpload className="w-3.5 h-3.5" />
                      <span>{syncing ? 'กำลังนำเข้า...' : 'นำเข้าข้อมูลปี 2569 ลงฐานข้อมูล'}</span>
                    </button>
                  )}
                  <span className="text-xs text-slate-200 font-mono-nums truncate max-w-[200px]">
                    {user.email}
                  </span>
                  <button
                    type="button"
                    onClick={logout}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-white/15 border border-white/25 rounded-lg hover:bg-white/25 transition-colors whitespace-nowrap shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>ออกจากระบบ</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {authError && (
          <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-xs text-red-700">
            ไม่สามารถเข้าสู่ระบบได้: {authError}
          </div>
        )}

        {/* Loading Skeleton */}
        {loadingData ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-28 bg-white border border-slate-200 rounded-xl p-5" />
              ))}
            </div>
            <div className="h-96 bg-white border border-slate-200 rounded-xl" />
          </div>
        ) : (
          <>
            {/* Color-Tinted KPI Summary Row */}
            {(activeTab === 'overview' || activeTab === 'buildings') && (
              <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-white to-blue-50/70 border border-blue-200/80 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-600">
                      ค่าไฟฟ้าทั้งหมด ({yearRecords.length} เดือน)
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                      <Zap className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-slate-900 font-mono-nums">
                    {formatBaht(kpis.totalElecCost)}{' '}
                    <span className="text-xs font-normal text-slate-500">บาท</span>
                  </div>
                  <div className="text-xs text-blue-800/80 font-mono-nums">
                    {formatNumber(kpis.totalElecUnits, 2)} หน่วย (kWh)
                  </div>
                </div>

                <div className="bg-gradient-to-br from-white to-teal-50/70 border border-teal-200/80 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-600">
                      อาคารที่ใช้ไฟฟ้าสูงสุด
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-lg font-bold text-teal-900 truncate">
                    {kpis.topBuilding ? kpis.topBuilding.label : '-'}
                  </div>
                  <div className="text-xs text-teal-800/80 font-mono-nums">
                    {kpis.topBuilding
                      ? `${formatBaht(kpis.topBuilding.cost)} บาท (${kpis.topBuildingShare.toFixed(1)}%)`
                      : 'ไม่มีข้อมูล'}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-white to-emerald-50/70 border border-emerald-200/80 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-600">
                      พลังงานทดแทน
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Sun className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-emerald-800 font-mono-nums">
                    {formatNumber(kpis.renewableUnits, 2)}{' '}
                    <span className="text-xs font-normal text-slate-500">หน่วย</span>
                  </div>
                  <div className="text-xs text-emerald-800/80 font-mono-nums">
                    {formatBaht(kpis.renewableCost)} บาท ({kpis.renewableUnitShare.toFixed(1)}% ของหน่วยรวม)
                  </div>
                </div>

                <div className="bg-gradient-to-br from-white to-sky-50/70 border border-sky-200/80 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-600">
                      ค่าน้ำประปารวม
                    </span>
                    <span className="w-8 h-8 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                      <Droplets className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-sky-900 font-mono-nums">
                    {formatBaht(kpis.totalWaterCost)}{' '}
                    <span className="text-xs font-normal text-slate-500">บาท</span>
                  </div>
                  <div className="text-xs text-sky-800/80 font-mono-nums">
                    {formatNumber(kpis.totalWaterUnits, 0)} หน่วย (ลบ.ม.)
                  </div>
                </div>
              </section>
            )}

            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <BuildingShowcaseGrid
                  records={yearRecords}
                  fiscalYear={selectedYear}
                  onInspectBuilding={() => setActiveTab('buildings')}
                />
                <BuildingElectricityChart records={yearRecords} fiscalYear={selectedYear} />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                  <BuildingSharePanel records={yearRecords} fiscalYear={selectedYear} />
                  <WaterUsageChart records={yearRecords} fiscalYear={selectedYear} />
                </div>
                <UtilityTable
                  records={yearRecords}
                  fiscalYear={selectedYear}
                  onEdit={openEditModal}
                  onDelete={removeRecord}
                  onAddNew={openNewModal}
                />
              </div>
            )}

            {/* Buildings Comparison Tab */}
            {activeTab === 'buildings' && (
              <div className="space-y-6">
                <BuildingShowcaseGrid records={yearRecords} fiscalYear={selectedYear} />
                <BuildingElectricityChart records={yearRecords} fiscalYear={selectedYear} />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                  <BuildingSharePanel records={yearRecords} fiscalYear={selectedYear} />
                  <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        สถิติสูงสุด-ต่ำสุดรายอาคาร (ปีงบประมาณ {selectedYear})
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        เปรียบเทียบเดือนที่ใช้พลังงานไฟฟ้าสูงสุดและต่ำสุดของแต่ละอาคาร
                      </p>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {BUILDINGS.map((b) => {
                        if (yearRecords.length === 0) return null;
                        const maxRec = yearRecords.reduce((max, r) =>
                          Number(r[b.costField]) > Number(max[b.costField]) ? r : max
                        );
                        const minRec = yearRecords.reduce((min, r) =>
                          Number(r[b.costField]) < Number(min[b.costField]) ? r : min
                        );
                        const avgCost =
                          yearRecords.reduce((s, r) => s + Number(r[b.costField]), 0) /
                          yearRecords.length;
                        return (
                          <div key={b.key} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                                  style={{ backgroundColor: b.color }}
                                />
                                <span className="text-sm font-semibold text-slate-900">
                                  {b.label}
                                </span>
                              </div>
                              <span className="text-xs font-mono-nums text-slate-500">
                                เฉลี่ย {formatBaht(avgCost)} ฿/เดือน
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-3 text-xs">
                              <div className="bg-slate-50 rounded-lg px-3 py-2">
                                <div className="text-slate-500">สูงสุด: {maxRec.monthLabel}</div>
                                <div className="font-mono-nums font-semibold text-slate-900 mt-0.5">
                                  {formatBaht(Number(maxRec[b.costField]))} ฿ ({formatNumber(Number(maxRec[b.unitsField]), 0)} หน่วย)
                                </div>
                              </div>
                              <div className="bg-slate-50 rounded-lg px-3 py-2">
                                <div className="text-slate-500">ต่ำสุด: {minRec.monthLabel}</div>
                                <div className="font-mono-nums font-semibold text-slate-900 mt-0.5">
                                  {formatBaht(Number(minRec[b.costField]))} ฿ ({formatNumber(Number(minRec[b.unitsField]), 0)} หน่วย)
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </div>
              </div>
            )}

            {/* Ledger Table Tab */}
            {activeTab === 'ledger' && (
              <UtilityTable
                records={yearRecords}
                fiscalYear={selectedYear}
                onEdit={openEditModal}
                onDelete={removeRecord}
                onAddNew={openNewModal}
              />
            )}

            {/* Budget Tab */}
            {activeTab === 'budget' && (
              <BudgetPanel
                records={yearRecords}
                fiscalYear={selectedYear}
                settings={settings}
                onSaveSettings={updateFacultySettings}
              />
            )}
          </>
        )}
      </main>

      {/* Clean Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
          <span>ระบบบันทึกและวิเคราะห์การใช้พลังงานไฟฟ้า-น้ำประปา คณะ</span>
          <span>
            ข้อมูลตั้งต้นอ้างอิงจาก{' '}
            <a
              href="http://www.prm.chula.ac.th"
              target="_blank"
              rel="noreferrer"
              className="text-blue-700 hover:underline font-mono-nums"
            >
              http://www.prm.chula.ac.th
            </a>
          </span>
        </div>
      </footer>

      <RecordFormModal
        open={modalOpen}
        editingRecord={editingRecord}
        defaultFiscalYear={selectedYear}
        onClose={() => setModalOpen(false)}
        onSave={saveRecord}
      />
    </div>
  );
}
