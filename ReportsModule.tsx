/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  FileSpreadsheet, Search, PlusCircle, Calendar, Users, 
  Trash2, Save, X, Activity, HelpCircle
} from 'lucide-react';
import { OperationalLog } from '../types';

interface ReportsModuleProps {
  logs: OperationalLog[];
  onSave: (logs: OperationalLog[]) => void;
  userRole: string;
}

export default function ReportsModule({ logs, onSave, userRole }: ReportsModuleProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Form states
  const [shift, setShift] = useState<OperationalLog['shift']>('first');
  const [rollsWeight, setRollsWeight] = useState<number>(10.5);
  const [finishedBoxes, setFinishedBoxes] = useState<number>(20000);
  const [wasteWeight, setWasteWeight] = useState<number>(150);
  const [activeMachines, setActiveMachines] = useState<number>(3);
  const [issues, setIssues] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    const newLog: OperationalLog = {
      id: 'log-' + Date.now(),
      date: new Date().toISOString().substring(0, 10),
      shift,
      totalRollsUsedWeight: rollsWeight,
      totalFinishedBoxes: finishedBoxes,
      totalWasteWeightKg: wasteWeight,
      activeMachinesCount: activeMachines,
      reportedIssues: issues || undefined
    };

    onSave([newLog, ...logs]);
    setIsFormOpen(false);
    resetForm();
  };

  const deleteLog = (id: string) => {
    if (userRole !== 'admin') return alert('عذراً، تقع صلاحية حذف التقارير التشغيلية المعتمدة تحت حساب المسؤول العام لإدارة الجلسة.');
    if (confirm('هل ترغب بتأكيد حذف هذا التقرير اليومي للوردية؟')) {
      onSave(logs.filter(l => l.id !== id));
    }
  };

  const resetForm = () => {
    setShift('first');
    setRollsWeight(12);
    setFinishedBoxes(25000);
    setWasteWeight(180);
    setActiveMachines(3);
    setIssues('');
  };

  const getShiftLabel = (sft: OperationalLog['shift']) => {
    switch (sft) {
      case 'first': return 'الوردية الأولى (صباحي - ٦ ص لغاية ٢ م)';
      case 'second': return 'الوردية الثانية (مسائي - ٢ م لغاية ١٠ م)';
      case 'night': return 'الوردية الثالثة (ليلي - ١٠ م لغاية ٦ ص)';
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-amber-500" />
            التقارير التشغيلية واليومية للمصنع
          </h2>
          <p className="text-xs text-slate-400 font-sans">تدوين كفاءة استهلاك بكر الورق بالمستودع، وحجم المعيب، وساعات التعطيل لكل وردية فنية للتصحيح</p>
        </div>

        <button
          onClick={() => { resetForm(); setIsFormOpen(true); }}
          className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/10 transition"
        >
          <PlusCircle className="w-4 h-4 text-slate-950" />
          كتابة تقرير وردية يومي
        </button>
      </div>

      {/* Grid summarizing overall OEE for factory operations */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl text-center">
          <div className="text-[10px] text-slate-500 font-bold mb-1">إجمالي الكرتون المنتج لآخر ورديتين</div>
          <div className="text-xl font-black text-white font-mono">
            {logs.reduce((sum, l) => sum + l.totalFinishedBoxes, 0).toLocaleString()} <span className="text-xs text-slate-400 font-sans">قطعة</span>
          </div>
        </div>

        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl text-center">
          <div className="text-[10px] text-slate-500 font-bold mb-1">حمولة الورق المستنفذة بالتمويج</div>
          <div className="text-xl font-black text-amber-500 font-mono">
            {logs.reduce((sum, l) => sum + l.totalRollsUsedWeight, 0).toFixed(1)} <span className="text-xs text-slate-405 font-sans">طن</span>
          </div>
        </div>

        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl text-center">
          <div className="text-[10px] text-slate-500 font-bold mb-1">وزن قصاصات وهوامش الورق التالف</div>
          <div className="text-xl font-black text-red-400 font-mono">
            {logs.reduce((sum, l) => sum + l.totalWasteWeightKg, 0).toLocaleString()} <span className="text-xs text-slate-400 font-sans font-mono">كجم</span>
          </div>
        </div>

        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl text-center">
          <div className="text-[10px] text-slate-500 font-bold mb-1">تقدير كفاءة تحويل الورق</div>
          <div className="text-xl font-black text-emerald-400 font-mono">
            {logs.length > 0 ? (100 - (logs.reduce((sum, l) => sum + l.totalWasteWeightKg, 0) / (logs.reduce((sum, l) => sum + l.totalRollsUsedWeight , 0) * 1000) * 100)).toFixed(2) + '%' : '100%'}
          </div>
        </div>
      </div>

      {/* Shift logs list */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6">
        <div className="space-y-4">
          {logs.map((log) => (
            <div 
              key={log.id} 
              className="bg-slate-900/60 border border-slate-900 rounded-2xl p-5 flex flex-col justify-between hover:border-slate-800 transition gap-4"
            >
              <div className="flex justify-between items-start gap-3">
                <span className="p-1 px-3 bg-slate-950 border border-slate-850 rounded-lg text-slate-450 font-mono text-xs flex items-center gap-1.5 leading-none">
                  <Calendar className="w-4 h-4 text-slate-500" />
                  {log.date}
                </span>

                <div className="text-right">
                  <h4 className="font-extrabold text-white text-xs leading-none">{getShiftLabel(log.shift)}</h4>
                  <span className="text-[10px] text-slate-505 block mt-1">الماكينات في الخدمة: {log.activeMachinesCount} ماكينات آكتيف</span>
                </div>
              </div>

              {/* Data metrics detail */}
              <div className="grid grid-cols-3 gap-3 text-center text-xs bg-slate-950 border border-slate-900 p-3 rounded-xl text-slate-450 font-mono">
                <div>
                  <span className="text-[9px] text-slate-500 block mb-1">كرتون تام تاموج</span>
                  <span className="text-white font-bold">{log.totalFinishedBoxes.toLocaleString()} قطعة</span>
                </div>
                <div>
                  <span className="text-[9px] text-slate-500 block mb-1">استهلاك رولات كرافت</span>
                  <span className="text-amber-500 font-bold">{log.totalRollsUsedWeight} طن</span>
                </div>
                <div>
                  <span className="text-[9px] text-slate-500 block mb-1">قصاصات تالفة بالكجم</span>
                  <span className="text-red-400 font-bold">{log.totalWasteWeightKg} كجم</span>
                </div>
              </div>

              {log.reportedIssues && (
                <div className="p-2.5 bg-red-950/10 rounded-xl border border-red-900/10 text-[10px] text-red-300 text-right leading-relaxed font-sans">
                  ⚠️ <span className="font-bold">مذكرة حوادث/تعطيل:</span> {log.reportedIssues}
                </div>
              )}

              {userRole === 'admin' && (
                <div className="flex justify-end border-t border-slate-900 pt-2.5">
                  <button
                    onClick={() => deleteLog(log.id)}
                    className="p-1 px-3 bg-slate-950 border border-slate-850 hover:border-red-500/40 hover:text-red-400 text-slate-500 text-[10px] font-bold rounded-lg flex items-center gap-1 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> حذف السجل اليومي للشفقة
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Log creation modal */}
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
                <FileSpreadsheet className="w-4 h-4 text-amber-500" />
                سند تدوين تقرير الإنتاج اليومي
              </h3>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                
                {/* Shift Selection */}
                <div className="space-y-1 col-span-2">
                  <label className="text-xs font-bold text-slate-400">توقيت دورة الوردية (الوردية):</label>
                  <select
                    value={shift}
                    onChange={(e) => setShift(e.target.value as OperationalLog['shift'])}
                    className="w-full bg-slate-900 border border-slate-805 px-3 py-2 text-xs rounded-lg text-white"
                  >
                    <option value="first">الوردية الأولى الصباحية (٦ ص لغاية ٢ م)</option>
                    <option value="second">الوردية الثانية المسائية (٢ م لغاية ١٠ م)</option>
                    <option value="night">الوردية الثالثة الليلية (١٠ م لغاية ٦ ص)</option>
                  </select>
                </div>

                {/* Rolls Weight */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">حمولة الورق المستهلكة (بالطن):</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={rollsWeight}
                    onChange={(e) => setRollsWeight(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                  />
                </div>

                {/* Finished Boxes */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">العلب الصالحة المنتجة (بالقطع):</label>
                  <input
                    type="number"
                    required
                    value={finishedBoxes}
                    onChange={(e) => setFinishedBoxes(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                  />
                </div>

                {/* Waste Weight */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">وزن الورق التالف المعيب (كجم):</label>
                  <input
                    type="number"
                    required
                    value={wasteWeight}
                    onChange={(e) => setWasteWeight(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                  />
                </div>

                {/* Active Machines */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">عدد الماكينات النشطة بالفحص:</label>
                  <input
                    type="number"
                    required
                    value={activeMachines}
                    onChange={(e) => setActiveMachines(parseInt(e.target.value) || 1)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                  />
                </div>
              </div>

              {/* Issues textarea */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400">بلاغات الأعطال في الكهرباء والماكينات وانقطاع خط التموّيج:</label>
                <textarea
                  value={issues}
                  onChange={(e) => setIssues(e.target.value)}
                  placeholder="مثال: تسريب غراء خفيف في الصمام الرئيسي لماكينة المكبس وتم استدعاء فني الصيانة الأستاذ جلال فاستبدل المكابس وعادت الكفاءة ١٠٠%"
                  rows={3}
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
                  حفظ التقرير اليومي وتأكيده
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
