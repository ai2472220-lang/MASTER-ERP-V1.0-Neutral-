/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Factory, Play, Pause, Hammer, ShieldAlert, Edit, Save, 
  Layers, ChevronLeft, CalendarClock, Settings, X, Plus, Trash2
} from 'lucide-react';
import { ProductionLine, Order } from '../types';

interface ProductionModuleProps {
  productionLines: ProductionLine[];
  orders: Order[];
  onSave: (lines: ProductionLine[]) => void;
  userRole: string;
}

export default function ProductionModule({
  productionLines,
  orders,
  onSave,
  userRole
}: ProductionModuleProps) {
  const [isFormEditing, setIsFormEditing] = useState(false);
  const [selectedLine, setSelectedLine] = useState<ProductionLine | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [type, setType] = useState<ProductionLine['type']>('corrugator');
  const [status, setStatus] = useState<ProductionLine['status']>('idle');
  const [capacity, setCapacity] = useState(50000);
  const [operator, setOperator] = useState('');
  const [currentOrderID, setCurrentOrderID] = useState('');

  const openForm = (line?: ProductionLine) => {
    if (line) {
      setSelectedLine(line);
      setName(line.name);
      setType(line.type);
      setStatus(line.status);
      setCapacity(line.capacityPerDay);
      setOperator(line.operatorName);
      setCurrentOrderID(line.currentOrderID || '');
    } else {
      setSelectedLine(null);
      setName('');
      setType('corrugator');
      setStatus('idle');
      setCapacity(40000);
      setOperator('');
      setCurrentOrderID('');
    }
    setIsFormEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return alert('الرجاء إدخال اسم الماكينة لتثبيتها');

    const matchedOrder = orders.find(o => o.id === currentOrderID);

    if (selectedLine) {
      // Edit
      const updated = productionLines.map(line => line.id === selectedLine.id ? {
        ...line,
        name,
        type,
        status,
        capacityPerDay: capacity,
        operatorName: operator,
        currentOrderID: currentOrderID || undefined,
        currentOrderNumber: matchedOrder ? matchedOrder.orderNumber : undefined
      } : line);
      onSave(updated);
    } else {
      // Add
      const newLine: ProductionLine = {
        id: 'line-' + Date.now(),
        name,
        type,
        status,
        capacityPerDay: capacity,
        operatorName: operator,
        currentOrderID: currentOrderID || undefined,
        currentOrderNumber: matchedOrder ? matchedOrder.orderNumber : undefined
      };
      onSave([...productionLines, newLine]);
    }
    setIsFormEditing(false);
  };

  const deleteLine = (id: string) => {
    if (userRole !== 'admin') return alert('عذراً، تصفية الماكينات وحذف خطوط التشغيل صلاحية محصورة بالمدير والمسؤول الفني');
    if (confirm('هل أنت متأكد من قيد مسح هذه الماكينة بالكامل؟ لا يمكن تراجع هذا الإجراء.')) {
      onSave(productionLines.filter(line => line.id !== id));
    }
  };

  const getMachineTypeLabel = (machType: ProductionLine['type']) => {
    switch(machType) {
      case 'corrugator': return 'خط تمويج عريض (Corrugator)';
      case 'printer_slotter': return 'طابعة فليكسو وشق الكرتون (Flexo)';
      case 'folder_gluer': return 'طي وتغرية وتجميع آلي (FOLDER)';
      case 'die_cutter': return 'قص القوالب والكبس الدوار (DIE-CUT)';
      case 'manual': return 'قسم الفرز والتحزيم اليدوي';
    }
  };

  const getMachineStatusLabel = (machStatus: ProductionLine['status']) => {
    switch(machStatus) {
      case 'idle': return { text: 'جاهز ومعطل ترقباً (Idle)', css: 'bg-slate-900 border-slate-800 text-slate-400' };
      case 'running': return { text: 'جاري التشغيل والإنتاج (Running)', css: 'bg-emerald-500/15 border-emerald-500/25 text-emerald-400 animate-pulse' };
      case 'maintenance': return { text: 'تحت الصيانة وإعادة الضبط (Maintenance)', css: 'bg-amber-500/10 border-amber-500/20 text-amber-500' };
      case 'stopped': return { text: 'متوقف لانتهاء الوردية (Stopped)', css: 'bg-red-500/10 border-red-500/20 text-red-400' };
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Factory className="w-5 h-5 text-amber-500" />
            خطوط وسير تشغيل خطوط الإنتاج والمكائن
          </h2>
          <p className="text-xs text-slate-400 font-sans">توزيع المهام والطلبيات الملتصقة بماكينات التمويج، والفرز، ومكبس الداي كت والطي</p>
        </div>

        <button
          onClick={() => openForm()}
          className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/10 transition"
        >
          <Plus className="w-4 h-4 text-slate-950" />
          تعديل/إضافة ماكينة تشغيل
        </button>
      </div>

      {/* Grid listing machines */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {productionLines.map((line) => {
          const statusConfig = getMachineStatusLabel(line.status);
          const activeOrder = orders.find(o => o.id === line.currentOrderID);

          return (
            <div 
              key={line.id}
              className="bg-slate-950 border border-slate-800 rounded-3xl p-6 relative flex flex-col justify-between hover:border-slate-705 transition duration-300"
            >
              <div>
                <div className="flex justify-between items-start gap-3">
                  <span className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border flex items-center gap-1.5 ${statusConfig.css}`}>
                    {statusConfig.text}
                  </span>
                  
                  <div className="text-right">
                    <h3 className="font-extrabold text-white text-sm">{line.name}</h3>
                    <span className="text-[10px] text-slate-500 font-bold block mt-0.5">{getMachineTypeLabel(line.type)}</span>
                  </div>
                </div>

                {/* Machine Stats details block */}
                <div className="grid grid-cols-2 gap-4 bg-slate-900/40 border border-slate-900 rounded-2xl p-4 mt-6 text-xs text-slate-400">
                  <div>
                    <span className="text-slate-500 block mb-0.5 font-bold">المشغل المسؤول:</span>
                    <span className="text-white font-medium">{line.operatorName || 'غير معين'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block mb-0.5 font-bold">الطاقة القصوى اليومية:</span>
                    <span className="text-amber-400 font-mono font-bold">{line.capacityPerDay.toLocaleString()} كرتونة/يوم</span>
                  </div>
                </div>

                {/* Section active order on the machine */}
                <div className="mt-6 border-t border-slate-900/80 pt-4 space-y-3 text-right">
                  <div className="flex justify-between text-xs items-center">
                    <span className="text-[10px] bg-slate-900 p-1 px-2 border border-slate-850 rounded font-mono text-white">TASK ID: {line.currentOrderNumber || 'لا يوجد'}</span>
                    <span className="text-slate-500 font-bold">الطلبية النشطة الجاري سحبها:</span>
                  </div>

                  {activeOrder ? (
                    <div className="p-3 bg-slate-900/30 rounded-xl border border-slate-900 flex justify-between items-center text-xs">
                      <div className="text-left font-mono text-amber-500 font-bold">
                        {activeOrder.quantity.toLocaleString()} قطعة
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-white max-w-[150px] truncate">{activeOrder.customerName}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">مقاس: {activeOrder.cartonSpec.length}x{activeOrder.cartonSpec.width} سم</div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-slate-900/10 rounded-xl border border-dashed border-slate-850 text-center text-[11px] text-slate-600">
                      الماكينة حرة حالياً ولا يجري تمرير أي طلبات إنتاج من خلالها
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 pt-3 border-t border-slate-900 flex justify-end gap-1.5 text-xs font-bold">
                <button
                  onClick={() => openForm(line)}
                  className="p-1 px-3 bg-slate-900 border border-slate-850 hover:border-amber-500/50 hover:text-amber-400 text-slate-400 rounded-lg flex items-center gap-1 transition"
                >
                  <Edit className="w-3.5 h-3.5" /> ضبط تشغيل الخط
                </button>
                <button
                  onClick={() => deleteLine(line.id)}
                  className="p-1 px-3 bg-slate-900 border border-slate-850 hover:border-red-500/50 hover:text-red-400 text-slate-500 rounded-lg flex items-center gap-1 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> مسح
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Form Modal */}
      {isFormEditing && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-lg text-right shadow-2xl"
          >
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-900">
              <button
                onClick={() => setIsFormEditing(false)}
                className="p-1.5 bg-slate-900 border border-slate-850 text-slate-400 hover:text-white rounded-lg transition pointer-events-auto"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-amber-500 animate-spin [animation-duration:15s]" />
                {selectedLine ? 'سند ضبط إعدادات وتشغيل الماكينة' : 'إدخال ماكينة / خط تجميع جديد للمصنع'}
              </h3>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">اسم الماكينة / الخط التعريفي:</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: آلة شق وفصل الكرتون (FLEXO SLOTTER)"
                  className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">تصنيف وهيكل الآلية:</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as ProductionLine['type'])}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  >
                    <option value="corrugator">خط تمويج الكرتون ورول التبخير</option>
                    <option value="printer_slotter">مطبعة وشق وفصل فليكسوغرافية</option>
                    <option value="folder_gluer">آلة تطبيق وتدبيس وغراء مستقلة</option>
                    <option value="die_cutter">كبس دوار وقالب داي كت مجهز</option>
                    <option value="manual">فرز وترتيب وتحزيم يدوي</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">حالة تشغيل الماكينة الفائتة:</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProductionLine['status'])}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  >
                    <option value="idle">حرة ومتاحة للطلبات (Idle)</option>
                    <option value="running">جاري الإنتاج والدوران (Running)</option>
                    <option value="maintenance">متوقفة تزييت وتعديل سخانات وصيانة</option>
                    <option value="stopped">متوقفة لعدم وجود ورديات (Stopped)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">أقصى إنتاج يومي (قطعة):</label>
                  <input
                    type="number"
                    value={capacity}
                    onChange={(e) => setCapacity(parseInt(e.target.value) || 10000)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">اسم الفني المشغل للخط:</label>
                  <input
                    type="text"
                    required
                    value={operator}
                    onChange={(e) => setOperator(e.target.value)}
                    placeholder="فني الماكينة الرئيسي"
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  />
                </div>
              </div>

              {/* Order attachment */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">تحميل الطلبية الجاري مراجعتها حالياً على السير:</label>
                <select
                  value={currentOrderID}
                  onChange={(e) => setCurrentOrderID(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-bold"
                >
                  <option value="">-- حرة دون طلب فني --</option>
                  {orders.filter(o => o.status !== 'completed' && o.status !== 'delivered').map(order => (
                    <option key={order.id} value={order.id}>
                      {order.orderNumber} - {order.customerName} ({order.quantity.toLocaleString()} قطعة)
                    </option>
                  ))}
                </select>
              </div>

              {/* Form submit footer */}
              <div className="flex justify-start gap-2 pt-4 border-t border-slate-900">
                <button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-5 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/10 transition pointer-events-auto"
                >
                  <Save className="w-4 h-4" />
                  حفظ وضبط إعدادات الآلات
                </button>
                <button
                  type="button"
                  onClick={() => setIsFormEditing(false)}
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
