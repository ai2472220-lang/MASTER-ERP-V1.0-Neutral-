/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Palette, Search, Plus, Edit, Trash2, MapPin, 
  Layers, X, Save, Info, Award, Calendar, ChevronLeft,
  Settings, Layers3, Flame, ShieldAlert, BadgeInfo
} from 'lucide-react';
import { ClichePlate, Customer, InventoryItem, ZincPlate, PrintingPress } from '../types';

interface PrintingModuleProps {
  cliches: ClichePlate[];
  zincPlates: ZincPlate[];
  printingPresses: PrintingPress[];
  customers: Customer[];
  inventory: InventoryItem[];
  onSaveCliches: (cliches: ClichePlate[]) => void;
  onSaveZincPlates: (zincs: ZincPlate[]) => void;
  onSavePrintingPresses: (presses: PrintingPress[]) => void;
  userRole: string;
}

export default function PrintingModule({ 
  cliches, 
  zincPlates,
  printingPresses,
  customers, 
  inventory,
  onSaveCliches,
  onSaveZincPlates,
  onSavePrintingPresses,
  userRole 
}: PrintingModuleProps) {
  // Navigation between Cliches, Zinc Plates, and Presses
  const [activeTab, setActiveTab] = useState<'cliches' | 'zincs' | 'presses'>('cliches');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Unified visual delete states to prevent sandboxed window.confirm failures
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleteTargetType, setDeleteTargetType] = useState<'cliche' | 'zinc' | 'press' | null>(null);

  // Modal Control States
  const [isClicheModalOpen, setIsClicheModalOpen] = useState(false);
  const [isZincModalOpen, setIsZincModalOpen] = useState(false);
  const [isPressModalOpen, setIsPressModalOpen] = useState(false);

  // Selected Entities for editing
  const [selectedCliche, setSelectedCliche] = useState<ClichePlate | null>(null);
  const [selectedZinc, setSelectedZinc] = useState<ZincPlate | null>(null);
  const [selectedPress, setSelectedPress] = useState<PrintingPress | null>(null);

  // --- Cliche Form Fields ---
  const [clicheCode, setClicheCode] = useState('');
  const [clicheCustId, setClicheCustId] = useState('');
  const [clicheDims, setClicheDims] = useState('50 × 40 سم');
  const [clicheColors, setClicheColors] = useState('');
  const [clicheCabinet, setClicheCabinet] = useState('');
  const [clicheStatus, setClicheStatus] = useState<ClichePlate['status']>('active');

  // --- Zinc Form Fields ---
  const [zincCode, setZincCode] = useState('');
  const [zincCustId, setZincCustId] = useState('');
  const [zincDims, setZincDims] = useState('74 × 60 سم');
  const [zincColors, setZincColors] = useState('');
  const [zincCabinet, setZincCabinet] = useState('');
  const [zincStatus, setZincStatus] = useState<ZincPlate['status']>('active');

  // --- Printing Press Form Fields ---
  const [pressName, setPressName] = useState('');
  const [pressType, setPressType] = useState<PrintingPress['type']>('flexo');
  const [pressStatus, setPressStatus] = useState<PrintingPress['status']>('idle');
  const [pressMaxColors, setPressMaxColors] = useState<number>(4);
  const [pressOperator, setPressOperator] = useState('');
  const [pressPlateType, setPressPlateType] = useState<PrintingPress['plateType']>('cliche');
  const [pressNotes, setPressNotes] = useState('');

  // Extract water-based inks from inventory
  const inkItems = inventory.filter(item => item.category === 'ink');

  // ==========================================
  // CLICHE CONTROLLERS
  // ==========================================
  const openClicheForm = (cliche?: ClichePlate) => {
    if (cliche) {
      setSelectedCliche(cliche);
      setClicheCode(cliche.code);
      setClicheCustId(cliche.customerId);
      setClicheDims(cliche.dimensions);
      setClicheColors(cliche.colorNames.join('، '));
      setClicheCabinet(cliche.cabinetLocation);
      setClicheStatus(cliche.status);
    } else {
      setSelectedCliche(null);
      setClicheCode('CL-' + Math.random().toString(36).substring(2, 7).toUpperCase());
      setClicheCustId(customers[0]?.id || '');
      setClicheDims('50 × 40 سم');
      setClicheColors('أزرق، أسود');
      setClicheCabinet('الرف الأول - خزانة أ');
      setClicheStatus('active');
    }
    setIsClicheModalOpen(true);
  };

  const handleSaveCliche = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clicheCode.trim()) return alert('الرجاء كتابة كود الأكليشيه');
    if (!clicheCustId) return alert('الرجاء تعيين المالك للأكليشيه');

    const customer = customers.find(c => c.id === clicheCustId);
    if (!customer) return alert('خطأ في تحميل العميل');

    const colorArray = clicheColors.split(/[،,]\s*/).filter(Boolean);

    if (selectedCliche) {
      const updated = cliches.map(c => c.id === selectedCliche.id ? {
        ...c, 
        code: clicheCode, 
        customerId: clicheCustId, 
        customerName: customer.name,
        dimensions: clicheDims,
        colorNames: colorArray,
        cabinetLocation: clicheCabinet,
        status: clicheStatus
      } : c);
      onSaveCliches(updated);
    } else {
      const newCliche: ClichePlate = {
        id: 'cliche-' + Date.now(),
        code: clicheCode,
        customerId: clicheCustId,
        customerName: customer.name,
        dimensions: clicheDims,
        colorNames: colorArray,
        cabinetLocation: clicheCabinet,
        status: clicheStatus,
        createdAt: new Date().toISOString().substring(0, 10)
      };
      onSaveCliches([...cliches, newCliche]);
    }
    setIsClicheModalOpen(false);
  };

  const handleDeleteCliche = (id: string) => {
    if (userRole !== 'admin') return alert('العملية محصورة في فئة المسؤولين الإداريين فقط');
    setDeleteTargetId(id);
    setDeleteTargetType('cliche');
  };

  // ==========================================
  // ZINC PLATÈS CONTROLLERS
  // ==========================================
  const openZincForm = (zinc?: ZincPlate) => {
    if (zinc) {
      setSelectedZinc(zinc);
      setZincCode(zinc.code);
      setZincCustId(zinc.customerId);
      setZincDims(zinc.dimensions);
      setZincColors(zinc.colorNames.join('، '));
      setZincCabinet(zinc.cabinetLocation);
      setZincStatus(zinc.status);
    } else {
      setSelectedZinc(null);
      setZincCode('ZN-' + Math.random().toString(36).substring(2, 7).toUpperCase());
      setZincCustId(customers[0]?.id || '');
      setZincDims('74 × 60 سم');
      setZincColors('ذهبي، بني كاكاو');
      setZincCabinet('الرف الممتاز - قسم الزانكات ج');
      setZincStatus('active');
    }
    setIsZincModalOpen(true);
  };

  const handleSaveZinc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!zincCode.trim()) return alert('الرجاء كتابة كود الزانكة');
    if (!zincCustId) return alert('الرجاء اختيار العميل المالك للزانكة الأوفست');

    const customer = customers.find(c => c.id === zincCustId);
    if (!customer) return alert('خطأ في استرجاع بيانات العميل');

    const colorArray = zincColors.split(/[،,]\s*/).filter(Boolean);

    if (selectedZinc) {
      const updated = zincPlates.map(z => z.id === selectedZinc.id ? {
        ...z,
        code: zincCode,
        customerId: zincCustId,
        customerName: customer.name,
        dimensions: zincDims,
        colorNames: colorArray,
        cabinetLocation: zincCabinet,
        status: zincStatus
      } : z);
      onSaveZincPlates(updated);
    } else {
      const newZinc: ZincPlate = {
        id: 'zinc-' + Date.now(),
        code: zincCode,
        customerId: zincCustId,
        customerName: customer.name,
        dimensions: zincDims,
        colorNames: colorArray,
        cabinetLocation: zincCabinet,
        status: zincStatus,
        createdAt: new Date().toISOString().substring(0, 10)
      };
      onSaveZincPlates([...zincPlates, newZinc]);
    }
    setIsZincModalOpen(false);
  };

  const handleDeleteZinc = (id: string) => {
    if (userRole !== 'admin') return alert('العملية محصورة في فئة المسؤولين الإداريين فقط');
    setDeleteTargetId(id);
    setDeleteTargetType('zinc');
  };

  // ==========================================
  // PRINTING PRESS CONTROLLERS
  // ==========================================
  const openPressForm = (press?: PrintingPress) => {
    if (press) {
      setSelectedPress(press);
      setPressName(press.name);
      setPressType(press.type);
      setPressStatus(press.status);
      setPressMaxColors(press.maxColors);
      setPressOperator(press.operatorName);
      setPressPlateType(press.plateType);
      setPressNotes(press.notes || '');
    } else {
      setSelectedPress(null);
      setPressName('');
      setPressType('offset');
      setPressStatus('idle');
      setPressMaxColors(4);
      setPressOperator('');
      setPressPlateType('zinc');
      setPressNotes('');
    }
    setIsPressModalOpen(true);
  };

  const handleSavePress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pressName.trim()) return alert('الرجاء إدخال اسم أو كود لآلة الطباعة المعتمدة');
    if (!pressOperator.trim()) return alert('الرجاء تعيين الفني / المشغل للماكينة');

    if (selectedPress) {
      const updated = printingPresses.map(p => p.id === selectedPress.id ? {
        ...p,
        name: pressName,
        type: pressType,
        status: pressStatus,
        maxColors: pressMaxColors,
        operatorName: pressOperator,
        plateType: pressPlateType,
        notes: pressNotes
      } : p);
      onSavePrintingPresses(updated);
    } else {
      const newPress: PrintingPress = {
        id: 'press-' + Date.now(),
        name: pressName,
        type: pressType,
        status: pressStatus,
        maxColors: pressMaxColors,
        operatorName: pressOperator,
        plateType: pressPlateType,
        notes: pressNotes
      };
      onSavePrintingPresses([...printingPresses, newPress]);
    }
    setIsPressModalOpen(false);
  };

  const handleDeletePress = (id: string) => {
    if (userRole !== 'admin') return alert('عذراً، مسح معدات خطوط التشغيل وصلاحيات الحذف متاحة لمدير النظام فقط');
    setDeleteTargetId(id);
    setDeleteTargetType('press');
  };

  // ==========================================
  // FILTERS APPLICATION
  // ==========================================
  const filteredCliches = cliches.filter(c => {
    const matchesSearch = c.code.toLowerCase().includes(search.toLowerCase()) || 
                          c.customerName.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = statusFilter === 'all' || c.status === statusFilter;
    return matchesSearch && matchesFilter;
  });

  const filteredZincs = zincPlates.filter(z => {
    const matchesSearch = z.code.toLowerCase().includes(search.toLowerCase()) || 
                          z.customerName.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = statusFilter === 'all' || z.status === statusFilter;
    return matchesSearch && matchesFilter;
  });

  const filteredPresses = printingPresses.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || 
                          p.operatorName.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = statusFilter === 'all' || p.status === statusFilter;
    return matchesSearch && matchesFilter;
  });


  return (
    <div className="space-y-6 text-right" dir="rtl">
      
      {/* Title block with persistent designer attributes */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-5">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Palette className="w-5 h-5 text-amber-500" />
            منظومة الطباعة الفنية ومخزن الزانكات والأكليشيهات
          </h2>
          <p className="text-xs text-slate-400">إدارة زانكات الأوفست الفاخرة، أكليشيهات الفليكسو المطاط، وتحكم دوري كامل في ماكينات ومطابع المصنع</p>
        </div>

        {/* Dynamic creation button relative to active type */}
        {activeTab === 'cliches' && (
          <button
            onClick={() => openClicheForm()}
            className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/10 transition"
          >
            <Plus className="w-4 h-4 text-slate-950" />
            تسجيل أكليشيه فليكسو جديد
          </button>
        )}
        {activeTab === 'zincs' && (
          <button
            onClick={() => openZincForm()}
            className="bg-indigo-600 hover:bg-indigo-505 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-500/10 transition"
          >
            <Plus className="w-4 h-4" />
            إضافة زانكة أوفست جديدة
          </button>
        )}
        {activeTab === 'presses' && (
          <button
            onClick={() => openPressForm()}
            className="bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg transition"
          >
            <Plus className="w-4 h-4" />
            سجل آلة طباعة جديدة
          </button>
        )}
      </div>

      {/* Enterprise Tabs selector */}
      <div className="flex border-b border-slate-900 gap-1 bg-slate-950/40 p-1 rounded-xl">
        <button
          onClick={() => { setActiveTab('cliches'); setSearch(''); setStatusFilter('all'); }}
          className={`flex-1 py-3 text-xs font-black rounded-lg transition text-center ${
            activeTab === 'cliches' 
              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30' 
              : 'text-slate-400 hover:text-white hover:bg-slate-900/40'
          }`}
        >
          🗂️ أكليشيهات فليكسو المضلع ({cliches.length})
        </button>
        <button
          onClick={() => { setActiveTab('zincs'); setSearch(''); setStatusFilter('all'); }}
          className={`flex-1 py-3 text-xs font-black rounded-lg transition text-center ${
            activeTab === 'zincs' 
              ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/30' 
              : 'text-slate-400 hover:text-white hover:bg-slate-900/40'
          }`}
        >
          🛡️ زانكات أوفست الكرتون ({zincPlates.length})
        </button>
        <button
          onClick={() => { setActiveTab('presses'); setSearch(''); setStatusFilter('all'); }}
          className={`flex-1 py-3 text-xs font-black rounded-lg transition text-center ${
            activeTab === 'presses' 
              ? 'bg-[#0284c7]/10 text-sky-400 border border-[#0284c7]/30' 
              : 'text-slate-400 hover:text-white hover:bg-slate-900/40'
          }`}
        >
          ⚙️ فهرس المطابع وآلات الطباعة ({printingPresses.length})
        </button>
      </div>

      {/* Central control section: Ink levels & filtered view */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* INK CONTROLS MODULE (Always visible to keep eyes on inventory level) */}
        <div className="lg:col-span-4 bg-slate-950 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5 mb-3">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 flex-shrink-0"></span>
              <h3 className="text-xs font-bold text-slate-300">مراقبة أحبار الفليكسو والأوفست</h3>
            </div>
            
            <div className="space-y-3">
              {inkItems.length > 0 ? (
                inkItems.map((item) => {
                  const isUnderSafety = item.quantity <= item.minThreshold;
                  return (
                    <div key={item.id} className="p-3 bg-slate-900/40 border border-slate-900 rounded-xl space-y-1.5">
                      <div className="flex justify-between text-[11px] items-center">
                        <span className="font-mono text-white font-bold">{item.quantity} كجم</span>
                        <span className="font-bold text-slate-300">{item.name}</span>
                      </div>
                      
                      {/* Bar indicator */}
                      <div className="w-full bg-slate-950 h-1 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${isUnderSafety ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'}`} 
                          style={{ width: `${Math.min((item.quantity / 1000) * 100, 100)}%` }}
                        />
                      </div>
                      {isUnderSafety && (
                        <p className="text-[9px] text-red-400 font-bold block">🚨 مخزون حرج! يرجى التواصل مع مورد الأحبار</p>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-4 text-slate-600 text-[10px]">
                  لا توجد براميل أحبار مسجلة بالمخزن حالياً
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 p-3 bg-amber-500/5 rounded-xl border border-amber-500/10 text-[10px] text-amber-400 flex gap-2 items-start font-sans leading-relaxed">
            <Info className="w-4 h-4 text-amber-500 flex-shrink-0" />
            <span>تنظيم وقائي: يجب استخراج تقارير الهوالك للزنكات بانتظام وفحص تآكل الماكث بعد كل ٢٥ ألف سحبة كرتون لضمان حدة النص.</span>
          </div>
        </div>

        {/* RESULTS FEED MODULE */}
        <div className="lg:col-span-8 bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-4">
          
          {/* Internal Filters bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-center">
            
            <div className="relative flex-1 w-full">
              <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 pointer-events-none">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  activeTab === 'cliches' ? 'ابحث بكود الأكليشيه، أو العميل المالك...' :
                  activeTab === 'zincs' ? 'ابحث بكود الزانكة، أو العميل المالك الأوفست...' :
                  'ابحث باسم المطبعة الماكينة، أو فني التشغيل المسؤول...'
                }
                className="w-full bg-slate-900 border border-slate-800 pr-10 pl-4 py-2.5 text-xs rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-900 border border-slate-800 px-3 py-2.5 text-xs rounded-xl text-slate-300 w-full sm:w-44 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="all">كل الحالات النشطة</option>
              {activeTab === 'presses' ? (
                <>
                  <option value="running">تعمل بانتظام 🟢</option>
                  <option value="idle">شاغرة ومستعدة 🟡</option>
                  <option value="maintenance">تحت الصيانة الفنية 🛠️</option>
                  <option value="stopped">متوقفة 🔴</option>
                </>
              ) : (
                <>
                  <option value="active">جاهز للإنتاج ✅</option>
                  <option value="archived">أرشيف قديم 🗄️</option>
                  {activeTab === 'cliches' ? (
                    <option value="need_maintenance">يتطلب تنظيف 🛠️</option>
                  ) : (
                    <option value="need_remake">يتطلب إعادة صب/تجهيز ⚠️</option>
                  )}
                </>
              )}
            </select>
          </div>

          {/* ==========================================
              TAB 1 RENDER: FLEXO CLICHES
             ========================================== */}
          {activeTab === 'cliches' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCliches.length > 0 ? (
                filteredCliches.map((cliche) => (
                  <div 
                    key={cliche.id} 
                    className="bg-slate-900/40 border border-slate-900 hover:border-slate-800 p-4 rounded-xl flex flex-col justify-between transition gap-3"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <span className="px-2 py-0.5 bg-slate-950 text-[10px] font-mono font-bold border border-slate-850 rounded text-amber-400">
                        {cliche.code}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        cliche.status === 'active' ? 'bg-emerald-500/10 text-emerald-400' :
                        cliche.status === 'need_maintenance' ? 'bg-amber-500/10 text-amber-400 animate-pulse' :
                        'bg-slate-800 text-slate-400'
                      }`}>
                        {cliche.status === 'active' ? 'جاهز للعمل' :
                         cliche.status === 'need_maintenance' ? 'يحتاج تنظيف وغسيل' : 'مؤرشف وسكراب'}
                      </span>
                    </div>

                    <div className="text-right">
                      <h4 className="text-xs font-bold text-white mb-1 leading-relaxed">{cliche.customerName}</h4>
                      <div className="text-[10px] text-slate-500">المقاس المعياري: <span className="font-mono text-slate-300 font-bold">{cliche.dimensions}</span></div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {cliche.colorNames.map((color, idx) => (
                        <span key={idx} className="p-1 px-1.5 bg-slate-950 text-slate-400 rounded text-[9px] border border-slate-850">
                          🎨 {color}
                        </span>
                      ))}
                    </div>

                    <div className="p-2 bg-slate-950 border border-slate-900 rounded-lg text-xs flex justify-between items-center">
                      <span className="font-mono text-amber-400 font-bold">{cliche.cabinetLocation}</span>
                      <span className="text-[10px] text-slate-500">موقع الخزانة:</span>
                    </div>

                    <div className="flex justify-end gap-1.5 border-t border-slate-900/60 pt-2 text-[10px] font-bold">
                      <button
                        onClick={() => openClicheForm(cliche)}
                        className="text-slate-400 hover:text-white bg-slate-950 hover:border-slate-800 p-1 px-2 rounded-md border border-slate-900 transition flex items-center gap-0.5 cursor-pointer"
                      >
                        <Edit className="w-3 h-3" /> تعديل
                      </button>
                      <button
                        onClick={() => handleDeleteCliche(cliche.id)}
                        className="text-slate-500 hover:text-red-400 bg-slate-950 hover:border-red-900 p-1 px-2 rounded-md border border-slate-900 transition flex items-center gap-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> مسح
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-1 md:col-span-2 text-center py-12 text-slate-600 text-xs">
                  لا توجد أكليشيهات فليكسو مطابقة لفلتر البحث حالياً.
                </div>
              )}
            </div>
          )}

          {/* ==========================================
              TAB 2 RENDER: OFFSET ZINC PLATES
             ========================================== */}
          {activeTab === 'zincs' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredZincs.length > 0 ? (
                filteredZincs.map((zinc) => (
                  <div 
                    key={zinc.id} 
                    className="bg-[#1e1b4b]/10 border border-slate-900 hover:border-indigo-950/70 p-4 rounded-xl flex flex-col justify-between transition gap-3"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <span className="px-2 py-0.5 bg-slate-950 text-[10px] font-mono font-bold border border-slate-850 rounded text-indigo-400">
                        {zinc.code}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        zinc.status === 'active' ? 'bg-indigo-505/10 text-indigo-400' :
                        zinc.status === 'need_remake' ? 'bg-red-500/10 text-red-400 animate-pulse' :
                        'bg-slate-800 text-slate-400'
                      }`}>
                        {zinc.status === 'active' ? 'صالح ومتحضر أوفست' :
                         zinc.status === 'need_remake' ? 'يتطلب إعادة حفر/تشغيل' : 'مؤرشف وسكراب'}
                      </span>
                    </div>

                    <div className="text-right">
                      <h4 className="text-xs font-bold text-white mb-1 leading-relaxed">{zinc.customerName}</h4>
                      <div className="text-[10px] text-slate-500 font-sans">أبعاد وحجم الزانكة: <span className="font-mono text-slate-300 font-bold">{zinc.dimensions}</span></div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {zinc.colorNames.map((color, idx) => (
                        <span key={idx} className="p-1 px-1.5 bg-slate-950 text-slate-400 rounded text-[9px] border border-slate-850">
                          🛡️ {color}
                        </span>
                      ))}
                    </div>

                    <div className="p-2 bg-slate-950 border border-slate-900 rounded-lg text-xs flex justify-between items-center">
                      <span className="font-mono text-indigo-400 font-bold">{zinc.cabinetLocation}</span>
                      <span className="text-[10px] text-slate-500">منسق رف الزانكات:</span>
                    </div>

                    <div className="flex justify-end gap-1.5 border-t border-slate-900/60 pt-2 text-[10px] font-bold">
                      <button
                        onClick={() => openZincForm(zinc)}
                        className="text-slate-400 hover:text-white bg-slate-950 hover:border-slate-800 p-1 px-2 rounded-md border border-slate-900 transition flex items-center gap-0.5 cursor-pointer"
                      >
                        <Edit className="w-3 h-3" /> تعديل
                      </button>
                      <button
                        onClick={() => handleDeleteZinc(zinc.id)}
                        className="text-slate-500 hover:text-red-400 bg-slate-950 hover:border-red-900 p-1 px-2 rounded-md border border-slate-900 transition flex items-center gap-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> حجب
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-1 md:col-span-2 text-center py-12 text-slate-600 text-xs font-sans">
                  لا توجد زانكات أوفست مسجلة مطابقة للبحث حالياً.
                </div>
              )}
            </div>
          )}

          {/* ==========================================
              TAB 3 RENDER: PRINTING PRESSES
             ========================================== */}
          {activeTab === 'presses' && (
            <div className="space-y-3">
              {filteredPresses.length > 0 ? (
                filteredPresses.map((press) => (
                  <div 
                    key={press.id}
                    className="p-4 bg-slate-900/30 border border-slate-900 hover:border-slate-850 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition"
                  >
                    <div className="space-y-1.5 text-right flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${
                          press.status === 'running' ? 'bg-emerald-500 animate-pulse' :
                          press.status === 'idle' ? 'bg-amber-400' :
                          press.status === 'maintenance' ? 'bg-indigo-400' : 'bg-red-500'
                        }`}></span>
                        <h4 className="text-sm font-bold text-white font-sans">{press.name}</h4>
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-slate-400 max-w-lg">
                        <div>التصنيف والآلية: <span className="text-amber-400 font-bold">{
                          press.type === 'offset' ? 'أوفست (Offset)' :
                          press.type === 'flexo' ? 'فليكسو (Flexo)' :
                          press.type === 'digital' ? 'رقمي (Digital)' : 'خارجي معاقد'
                        }</span></div>
                        
                        <div>أقصى عدد الألوان: <span className="font-mono text-white font-bold">{press.maxColors} ألوان</span></div>
                        
                        <div>المشرف والمسؤول: <span className="text-slate-300 font-bold">{press.operatorName}</span></div>
                        
                        <div>نوعية الألواح: <span className="text-slate-300 font-mono italic">{
                          press.plateType === 'cliche' ? 'أكليشيه فقط' :
                          press.plateType === 'zinc' ? 'زانكات فقط' : 'أكليشيه وزانكات'
                        }</span></div>
                      </div>

                      {press.notes && (
                        <p className="text-[10px] text-slate-500 mt-1 font-sans font-bold leading-relaxed">{press.notes}</p>
                      )}
                    </div>

                    <div className="flex sm:flex-col gap-1.5 justify-end w-full sm:w-auto text-[10px] font-bold border-t sm:border-t-0 border-slate-900 pt-2 sm:pt-0">
                      <button
                        onClick={() => openPressForm(press)}
                        className="flex-1 sm:flex-initial text-slate-400 hover:text-white bg-slate-950 hover:border-slate-850 p-1.5 px-3 rounded-xl border border-slate-900 transition flex items-center gap-1 justify-center cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" /> تعديل
                      </button>
                      
                      <button
                        onClick={() => handleDeletePress(press.id)}
                        className="flex-1 sm:flex-initial text-slate-500 hover:text-red-400 bg-slate-950 hover:border-red-900 p-1.5 px-3 rounded-xl border border-slate-900 transition flex items-center gap-1 justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> مسح
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-slate-600 text-xs">
                  لا توجد مطابع معتمدة مطابقة لبحث الماكينات حالياً.
                </div>
              )}
            </div>
          )}

        </div>

      </div>

      {/* ==========================================
          MODAL 1: EDIT/ADD FLEXO CLICHE
         ========================================== */}
      {isClicheModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-lg text-right shadow-2xl space-y-4"
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-900">
              <button
                onClick={() => setIsClicheModalOpen(false)}
                className="p-1.5 bg-slate-905 border border-slate-850 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Palette className="w-4 h-4 text-amber-500" />
                {selectedCliche ? 'تعديل بيانات كليشيه الفليكسو' : 'تسجيل أكليشيه مطاط جديد للعميل'}
              </h3>
            </div>

            <form onSubmit={handleSaveCliche} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">ترميز كود الأكليشيه المميز:</label>
                  <input
                    type="text"
                    required
                    value={clicheCode}
                    onChange={(e) => setClicheCode(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">العميل الشريك (المالك):</label>
                  <select
                    value={clicheCustId}
                    onChange={(e) => setClicheCustId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  >
                    <option value="">-- اختر صاحب الأكليشيه --</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">أبعاد وحجم الأكليشيه (سم):</label>
                  <input
                    type="text"
                    value={clicheDims}
                    onChange={(e) => setClicheDims(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">موقع خزانة التخزين والرف السريع:</label>
                  <input
                    type="text"
                    required
                    value={clicheCabinet}
                    onChange={(e) => setClicheCabinet(e.target.value)}
                    placeholder="مثال: الرف 2 - الخزانة الكبرى"
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">ألوان الأكليشيه (مجزئة بفواصل):</label>
                <input
                  type="text"
                  required
                  value={clicheColors}
                  onChange={(e) => setClicheColors(e.target.value)}
                  placeholder="مثال: أحمر، أزرق غامق"
                  className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">الحالة الفنية للأكليشيه المطاطي:</label>
                <select
                  value={clicheStatus}
                  onChange={(e) => setClicheStatus(e.target.value as ClichePlate['status'])}
                  className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                >
                  <option value="active">جاهز وبحالة تامة للطباعة (فليكسو)</option>
                  <option value="need_maintenance">يتطلب صيانة فنية وتنظيف</option>
                  <option value="archived">مؤرشف بسبب تعديل المقاسات</option>
                </select>
              </div>

              <div className="flex justify-start gap-2 pt-3 border-t border-slate-900">
                <button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-5 py-2.5 rounded-xl text-xs flex items-center gap-1 cursor-pointer transition"
                >
                  <Save className="w-4 h-4" /> حفظ الأكليشيه
                </button>
                <button
                  type="button"
                  onClick={() => setIsClicheModalOpen(false)}
                  className="bg-slate-90 border border-slate-800 hover:bg-slate-800 text-slate-300 px-4 py-2.5 rounded-xl text-xs"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}


      {/* ==========================================
          MODAL 2: EDIT/ADD OFFSET ZINC PLATE
         ========================================== */}
      {isZincModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-lg text-right shadow-2xl space-y-4"
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-900">
              <button
                onClick={() => setIsZincModalOpen(false)}
                className="p-1.5 bg-slate-905 border border-slate-850 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                {selectedZinc ? 'تعديل مواصفات زانكة الأوفست' : 'تسجيل قالب زانكة أوفست للمطبعة'}
              </h3>
            </div>

            <form onSubmit={handleSaveZinc} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">ترميز كود الزانكة الخاص:</label>
                  <input
                    type="text"
                    required
                    value={zincCode}
                    onChange={(e) => setZincCode(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">العميل الشريك (المالك):</label>
                  <select
                    value={zincCustId}
                    onChange={(e) => setZincCustId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  >
                    <option value="">-- اختر صاحب القالب --</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">حجم وأبعاد الزانكة سم:</label>
                  <input
                    type="text"
                    value={zincDims}
                    onChange={(e) => setZincDims(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">موقع دُرج حفظ زانكات الأوفست:</label>
                  <input
                    type="text"
                    required
                    value={zincCabinet}
                    onChange={(e) => setZincCabinet(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">ألوان الطباعة على الزنكة (مجزأة بفواصل):</label>
                <input
                  type="text"
                  required
                  value={zincColors}
                  onChange={(e) => setZincColors(e.target.value)}
                  placeholder="مثال: ذهبي فاخر، كحلي، بني كاكاو"
                  className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">الحالة الفنية لمجلس الزانكة:</label>
                <select
                  value={zincStatus}
                  onChange={(e) => setZincStatus(e.target.value as ZincPlate['status'])}
                  className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                >
                  <option value="active">جاهز وبحالة ممتازة للطباعة (أوفست)</option>
                  <option value="need_remake">يتطلب إعادة سحب وتجهيز (لوجود خدوش)</option>
                  <option value="archived">مؤرشف وقديم للألياف</option>
                </select>
              </div>

              <div className="flex justify-start gap-2 pt-3 border-t border-slate-900">
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-505 text-white font-bold px-5 py-2.5 rounded-xl text-xs flex items-center gap-1 cursor-pointer transition"
                >
                  <Save className="w-4 h-4" /> حفظ قالب الزانكة
                </button>
                <button
                  type="button"
                  onClick={() => setIsZincModalOpen(false)}
                  className="bg-slate-90 border border-slate-800 hover:bg-slate-800 text-slate-300 px-4 py-2.5 rounded-xl text-xs"
                >
                  إلغاء النافذة
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}


      {/* ==========================================
          MODAL 3: EDIT/ADD PRINTING PRESS
         ========================================== */}
      {isPressModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-lg text-right shadow-2xl space-y-4"
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-900">
              <button
                onClick={() => setIsPressModalOpen(false)}
                className="p-1.5 bg-slate-905 border border-slate-850 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-sky-400" />
                {selectedPress ? 'تعديل سجل آلة الطباعة العمومية' : 'إضافة مطبعة أو ماكينة إنتاج جديدة'}
              </h3>
            </div>

            <form onSubmit={handleSavePress} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Press Name */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">اسم آلة الطباعة والموديل:</label>
                  <input
                    type="text"
                    required
                    value={pressName}
                    onChange={(e) => setPressName(e.target.value)}
                    placeholder="مثال: Heidelberg Speedmaster"
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  />
                </div>

                {/* Operator */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">الفني / المشغل للوردية والماكينة:</label>
                  <input
                    type="text"
                    required
                    value={pressOperator}
                    onChange={(e) => setPressOperator(e.target.value)}
                    placeholder="مثال: المعلم محمود أو سليم"
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  />
                </div>

                {/* Printing Type */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">آلية وتقنية الطباعة المطبقة:</label>
                  <select
                    value={pressType}
                    onChange={(e) => setPressType(e.target.value as PrintingPress['type'])}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  >
                    <option value="flexo">طباعة فليكسو كرتون مضلع (Flexo)</option>
                    <option value="offset">طباعة أوفست ملس مغلقة (Offset)</option>
                    <option value="digital">طباعة رقمية مباشرة (Digital)</option>
                    <option value="external">مطبعة خارجية متعاقد معها</option>
                  </select>
                </div>

                {/* Status */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">الحالة الفنية الجارية للوردية:</label>
                  <select
                    value={pressStatus}
                    onChange={(e) => setPressStatus(e.target.value as PrintingPress['status'])}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  >
                    <option value="idle">🟡 شاغرة وجاهزة (Idle)</option>
                    <option value="running">🟢 تعمل ومثقلة بإنتاج جارٍ (Running)</option>
                    <option value="maintenance">🔵 تحت الصيانة والتزييت الوقائي (Maintenance)</option>
                    <option value="stopped">🔴 متوقفة ومعطلة مؤقتاً (Stopped)</option>
                  </select>
                </div>

                {/* Max colors */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">أقصى عدد الألوان المتاحة (وحدات اللون):</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={pressMaxColors}
                    onChange={(e) => setPressMaxColors(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono"
                  />
                </div>

                {/* Plate Type fit */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">الألواح الفنية المتوافقة للتثبيت:</label>
                  <select
                    value={pressPlateType}
                    onChange={(e) => setPressPlateType(e.target.value as PrintingPress['plateType'])}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  >
                    <option value="cliche">كليشيهات الفليكسو المطاط (Cliche)</option>
                    <option value="zinc">صفائح الزانكات الملساء للأوفست (Zinc)</option>
                    <option value="both">كلاهما (متعددة الرؤوس)</option>
                  </select>
                </div>

              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">أي ملحوظات فنية إضافية على الاستهلاك أو القالب:</label>
                <textarea
                  value={pressNotes}
                  onChange={(e) => setPressNotes(e.target.value)}
                  placeholder="سرعة الماكينة بالدقيقة، التنبيهات الميكانيكية الجانبية..."
                  className="w-full h-16 bg-slate-900 border border-slate-800 p-2 text-xs rounded-lg text-white focus:outline-none focus:ring-1"
                />
              </div>

              <div className="flex justify-start gap-2 pt-3 border-t border-slate-900">
                <button
                  type="submit"
                  className="bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold px-5 py-2.5 rounded-xl text-xs flex items-center gap-1 cursor-pointer transition"
                >
                  <Save className="w-4 h-4" /> حفظ المطباعة
                </button>
                <button
                  type="button"
                  onClick={() => setIsPressModalOpen(false)}
                  className="bg-slate-90 border border-slate-800 hover:bg-slate-800 text-slate-300 px-4 py-2.5 rounded-xl text-xs"
                >
                  إلغاء لغلق النافذة
                </button>
              </div>

            </form>
          </motion.div>
        </div>
      )}

      {/* Visual Safe Delete Confirmation Modal */}
      {deleteTargetId && deleteTargetType && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[110] p-4 font-sans" dir="rtl">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-sm text-right shadow-2xl space-y-4"
          >
            <h3 className="text-sm font-black text-white flex items-center gap-2">⚠️ تأكيد عملية الحذف الفني</h3>
            <p className="text-xs text-slate-350 leading-relaxed">
              {deleteTargetType === 'cliche' ? 'هل أنت متأكد من مسح الأكليشيه بالكامل؟ لا يمكن التراجع لاحقاً.' :
               deleteTargetType === 'zinc' ? 'هل أنت متأكد من حذف الزانكة الفنية للأوفست بالكامل؟ لا يمكن تراجع هذا الإجراء.' :
               'هل أنت متأكد من حجب وحذف سجل آلة الطباعة من الفولدر تماماً؟'}
            </p>
            <div className="flex justify-start gap-2 pt-2">
              <button
                onClick={() => {
                  if (deleteTargetType === 'cliche') {
                    onSaveCliches(cliches.filter(c => c.id !== deleteTargetId));
                  } else if (deleteTargetType === 'zinc') {
                    onSaveZincPlates(zincPlates.filter(z => z.id !== deleteTargetId));
                  } else if (deleteTargetType === 'press') {
                    onSavePrintingPresses(printingPresses.filter(p => p.id !== deleteTargetId));
                  }
                  setDeleteTargetId(null);
                  setDeleteTargetType(null);
                }}
                className="bg-red-500 hover:bg-red-400 font-bold text-white px-4 py-2 rounded-xl text-xs cursor-pointer transition"
              >
                نعم، تأكيد الحذف النهائى
              </button>
              <button
                onClick={() => {
                  setDeleteTargetId(null);
                  setDeleteTargetType(null);
                }}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl text-xs cursor-pointer transition"
              >
                تراجع وإلغاء
              </button>
            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}
