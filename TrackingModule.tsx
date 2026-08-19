/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Activity, Search, PlusCircle, CheckCircle2, AlertOctagon, HelpCircle,
  Clock, Check, Eye, Trash2, Save, X, RotateCcw, BadgeAlert
} from 'lucide-react';
import { ManufacturingProgress, Order } from '../types';

interface TrackingModuleProps {
  progressList: ManufacturingProgress[];
  orders: Order[];
  onSave: (progress: ManufacturingProgress[]) => void;
  userRole: string;
}

export default function TrackingModule({
  progressList,
  orders,
  onSave,
  userRole
}: TrackingModuleProps) {
  const [search, setSearch] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Form states
  const [orderId, setOrderId] = useState('');
  const [stage, setStage] = useState<ManufacturingProgress['stage']>('corrugation');
  const [completedQty, setCompletedQty] = useState<number>(1000);
  const [wasteQty, setWasteQty] = useState<number>(20);
  const [operatorName, setOperatorName] = useState('');
  const [status, setStatus] = useState<ManufacturingProgress['status']>('ongoing');
  const [notes, setNotes] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId) return alert('الرجاء اختيار الطلبية المراد تتبعها');
    if (!operatorName.trim()) return alert('الرجاء إدخال اسم المشغل المسؤول عن الوردية');

    const matchedOrder = orders.find(o => o.id === orderId);
    if (!matchedOrder) return alert('خطأ في تحميل بيانات الطلبية');

    const newProg: ManufacturingProgress = {
      id: 'prog-' + Date.now(),
      orderId,
      orderNumber: matchedOrder.orderNumber,
      customerName: matchedOrder.customerName,
      timestamp: new Date().toISOString(),
      stage,
      completedQty,
      wasteQty,
      operatorName,
      status,
      notes
    };

    onSave([newProg, ...progressList]);
    setIsFormOpen(false);
    resetForm();
  };

  const deleteProgress = (id: string) => {
    if (userRole !== 'admin') return alert('عذراً، تقع صلاحية حذف سجلات التشغيل الدورية تحت حساب المشرفين المعتمدين والمصادقة الإدارية.');
    if (confirm('هل أنت متأكد من حذف هذا السجل الفني لمراحل الإنتاج؟')) {
      onSave(progressList.filter(p => p.id !== id));
    }
  };

  const resetForm = () => {
    setOrderId(orders[0]?.id || '');
    setStage('corrugation');
    setCompletedQty(2000);
    setWasteQty(50);
    setOperatorName('');
    setStatus('ongoing');
    setNotes('');
  };

  const getStageLabel = (stg: ManufacturingProgress['stage']) => {
    switch (stg) {
      case 'raw_materials_cutting': return 'فرز وقص رولات الكرتون الأساسية';
      case 'corrugation': return 'خط التبخير وتشكيل التمويج (Corrugator)';
      case 'printing': return 'ماكينة الطباعة فليكسو وتركيب الأكليشيه';
      case 'slotting_folders': return 'شق وفصل ثنايا الألواح ومقابض العلب';
      case 'gluing_stitching': return 'ماكينة الغراء الذكية والتدبيس النهائي';
      case 'quality_check': return 'فحص الجودة المعيارية، الصلابة والروائح';
      case 'ready_for_shipping': return 'التحميل على المنصات وشاحنات النقل';
    }
  };

  const filteredProgress = progressList.filter(p => 
    p.customerName.toLowerCase().includes(search.toLowerCase()) || 
    p.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
    p.operatorName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 text-right" dir="rtl">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-amber-500 animate-pulse" />
            تتبع تشغيل المصنع ومراحل الإنتاج الجارية
          </h2>
          <p className="text-xs text-slate-400 font-sans font-medium">مراقبة جودة الوردية الحالية، نسب الهدر والمعيب لكل فني، والمراحل الفلكسوغرافية التي تعبرها العلب</p>
        </div>

        <button
          onClick={() => { resetForm(); setIsFormOpen(true); }}
          className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/10 transition"
        >
          <PlusCircle className="w-4 h-4 text-slate-950" />
          تسجيل نقطة فحص / تتبع إنتاج
        </button>
      </div>

      {/* Control Tools */}
      <div className="relative">
        <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 pointer-events-none">
          <Search className="w-4 h-4" />
        </span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث برقم الطلبية، اسم العميل، أو فني الوردية المسؤول..."
          className="w-full bg-slate-950 border border-slate-800 pr-10 pl-4 py-2.5 text-xs rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
        />
      </div>

      {/* Graphical logs list of updates */}
      <div className="space-y-4">
        {filteredProgress.length > 0 ? (
          filteredProgress.map((prog) => {
            const matchedOrder = orders.find(o => o.orderNumber === prog.orderNumber);
            const totalToBuild = matchedOrder ? matchedOrder.quantity : 10000;
            const efficiencyMultiplier = prog.completedQty > 0 ? Math.round((prog.completedQty / (prog.completedQty + prog.wasteQty)) * 100) : 100;

            return (
              <div 
                key={prog.id}
                className="bg-slate-950 border border-slate-800 rounded-2xl p-5 hover:border-slate-705 transition"
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                  
                  {/* Metric: Order info & Customer */}
                  <div className="md:col-span-3">
                    <span className="text-[10px] text-slate-500 font-bold block mb-1">العميل وصاحب الطلبية:</span>
                    <h4 className="font-extrabold text-white text-xs leading-none">{prog.customerName}</h4>
                    <span className="text-[10px] text-slate-400 font-mono mt-1 flex items-center gap-1">
                      طلب رقم: <span className="font-bold text-amber-500">{prog.orderNumber}</span>
                    </span>
                  </div>

                  {/* Stage flow */}
                  <div className="md:col-span-3">
                    <span className="text-[10px] text-slate-500 font-bold block mb-1">مرحلة التشغيل الحالية:</span>
                    <div className="font-bold text-xs text-white flex items-center gap-1.5 justify-end">
                      <div className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
                      {getStageLabel(prog.stage)}
                    </div>
                    <span className="text-[10px] text-slate-500 block font-sans mt-0.5">مشرف الوردية: {prog.operatorName}</span>
                  </div>

                  {/* Stats quantity indicators & efficiency */}
                  <div className="md:col-span-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-[10px] text-slate-500 block mb-0.5">الكمية المنجزة:</span>
                        <span className="font-mono text-xs font-bold text-white">{prog.completedQty.toLocaleString()} / {totalToBuild.toLocaleString()} قطعة</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block mb-0.5">صرف السكراب / الهدر:</span>
                        <span className={`font-mono text-xs font-bold ${prog.wasteQty > 60 ? 'text-red-400' : 'text-slate-400'}`}>
                          {prog.wasteQty.toLocaleString()} قطَع معيبة
                        </span>
                      </div>
                    </div>

                    {/* Progress visual bar */}
                    <div className="mt-2 space-y-1">
                      <div className="flex justify-between text-[9px]">
                        <span className="text-emerald-400 font-bold">كفاءة تشغيل الفني: {efficiencyMultiplier}%</span>
                        <span className="text-slate-550">توقيت الفحص: {prog.timestamp.replace('T', ' ').substring(11, 16)}</span>
                      </div>
                      <div className="w-full bg-slate-900 h-1 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${prog.wasteQty > 100 ? 'bg-red-500' : 'bg-blue-400'}`} 
                          style={{ width: `${Math.min((prog.completedQty / totalToBuild) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Operational Controls delete */}
                  <div className="md:col-span-2 text-left flex justify-end gap-2 items-center">
                    <span className={`p-1 px-2.5 rounded text-[9px] font-bold ${
                      prog.status === 'done' ? 'bg-emerald-500/10 text-emerald-400' :
                      prog.status === 'ongoing' ? 'bg-blue-500/10 text-blue-400' :
                      'bg-slate-800 text-slate-400'
                    }`}>
                      {prog.status === 'done' ? 'مكتملة تماماً' :
                       prog.status === 'ongoing' ? 'جاري التشغيل' : 'متوقف مؤقتاً'}
                    </span>
                    
                    {userRole === 'admin' && (
                      <button
                        onClick={() => deleteProgress(prog.id)}
                        className="p-1 px-2 bg-slate-900 border border-slate-850 hover:border-red-550/40 hover:text-red-400 rounded-lg text-slate-500 transition cursor-pointer"
                        title="حذف كشف الفحص"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {prog.notes && (
                  <div className="mt-3 p-2.5 bg-slate-900/60 rounded-xl border border-slate-900 text-[10px] text-slate-400 text-right">
                    💡 <span className="font-bold text-slate-300">ملاحظة فنية:</span> {prog.notes}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 text-slate-500 text-xs bg-slate-950 border border-slate-800 rounded-xl">
            لا تتوفر سجلات تتبع ومراقبة حالياً. سجل كشفا وسيكتب في خط تشغيل النظام.
          </div>
        )}
      </div>

      {/* Entry tracking stage modal */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-lg text-right shadow-2xl"
          >
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-900">
              <button
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 bg-slate-900 border border-slate-850 text-slate-400 hover:text-white rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-500" />
                تسجيل مرحلة ونقطة فحص بمصنع الكرتون
              </h3>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">ربط وتحديد طلب الكرتون المودع:</label>
                <select
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                >
                  <option value="">-- يرجى اختيار جهة الطلبية لتوطين الفحص --</option>
                  {orders.filter(o => o.status !== 'completed' && o.status !== 'delivered').map(o => (
                    <option key={o.id} value={o.id}>
                      {o.orderNumber} - {o.customerName} ({o.quantity.toLocaleString()} قطع)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">مرحلة الفحص والتشغيل الحالية:</label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value as ManufacturingProgress['stage'])}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  >
                    <option value="raw_materials_cutting">قص رولات الكرتون والألواح</option>
                    <option value="corrugation">خط تمويج وتبخير الكرتون (Corrugator)</option>
                    <option value="printing">مطبعة وتغرية فليكسوغرافية</option>
                    <option value="slotting_folders">شق الكرتون وعمل المقابض</option>
                    <option value="gluing_stitching">غراء النشا والتدبيس النهائي</option>
                    <option value="quality_check">فحص الجودة والمعامل الارتدادي</option>
                    <option value="ready_for_shipping">جاهز تام على طليات التحميل للشحن</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">الحالة أو فاعلية الوردية:</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ManufacturingProgress['status'])}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  >
                    <option value="ongoing">جاري الدوران والإنتاج (Ongoing)</option>
                    <option value="done">مكتملة تماماً وتحويل للمرحلة التالية</option>
                    <option value="paused">متوقفة مؤقتاً لتصليح القالب أو راحة</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">الكمية التي أنجزت تماماً:</label>
                  <input
                    type="number"
                    required
                    value={completedQty}
                    onChange={(e) => setCompletedQty(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">عدد القطع التالفة بالفرز (الهدر):</label>
                  <input
                    type="number"
                    required
                    value={wasteQty}
                    onChange={(e) => setWasteQty(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">اسم الفني المشغل المسؤول عن خط السير:</label>
                <input
                  type="text"
                  required
                  value={operatorName}
                  onChange={(e) => setOperatorName(e.target.value)}
                  placeholder="المشغل أو فني الجودة المعتمد"
                  className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">ملاحظات تشغيل مجهرية بالصالة:</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="اكتب أي ملاحظة مثل رطوبة زائدة، الغراء بطيء الجفاف، تغيير كليشيهات العميل لوجود خدش..."
                  rows={2.5}
                  className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                />
              </div>

              {/* Form submit footer */}
              <div className="flex justify-start gap-2 pt-4 border-t border-slate-900">
                <button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-5 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/10 transition pointer-events-auto"
                >
                  <Save className="w-4 h-4" />
                  حفظ نقطة التتبع الفني
                </button>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="bg-slate-900 border border-slate-850 hover:bg-slate-850 text-slate-300 px-4 py-2.5 rounded-xl text-xs transition cursor-pointer"
                >
                  إلغاء الأمر
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
