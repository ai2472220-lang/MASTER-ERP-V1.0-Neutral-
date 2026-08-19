/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Package, Search, PlusCircle, AlertTriangle, RefreshCw, BarChart2,
  Calendar, Layers, MapPin, Grid, HelpCircle, Save, X, Plus
} from 'lucide-react';
import { InventoryItem, Supplier } from '../types';

interface InventoryModuleProps {
  inventory: InventoryItem[];
  suppliers: Supplier[];
  onSave: (inventory: InventoryItem[]) => void;
  userRole: string;
}

export default function InventoryModule({
  inventory,
  suppliers,
  onSave,
  userRole
}: InventoryModuleProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);

  // Form states
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryItem['category']>('raw_paper_roll');
  const [quantity, setQuantity] = useState<number>(100);
  const [unit, setUnit] = useState('طن');
  const [minThreshold, setMinThreshold] = useState<number>(30);
  const [supplierId, setSupplierId] = useState('');
  const [location, setLocation] = useState('مخزن الورق الرئيسي أ');
  const [unitCost, setUnitCost] = useState<number>(1650);

  const openForm = (item?: InventoryItem) => {
    if (item) {
      setSelectedItem(item);
      setCode(item.code);
      setName(item.name);
      setCategory(item.category);
      setQuantity(item.quantity);
      setUnit(item.unit);
      setMinThreshold(item.minThreshold);
      setSupplierId(item.supplierId || '');
      setLocation(item.location);
      setUnitCost(item.unitCost);
    } else {
      setSelectedItem(null);
      setCode('INV-' + Math.floor(Math.random() * 90000 + 10000));
      setName('');
      setCategory('raw_paper_roll');
      setQuantity(50);
      setUnit('طن');
      setMinThreshold(15);
      setSupplierId(suppliers[0]?.id || '');
      setLocation('مخزن المواد الرئيسي أ');
      setUnitCost(1500);
    }
    setIsFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return alert('الرجاء إدخال اسم الصنف في الدوائر المخزنية');

    const supplier = suppliers.find(s => s.id === supplierId);

    if (selectedItem) {
      // Edit
      const updated = inventory.map(item => item.id === selectedItem.id ? {
        ...item,
        code,
        name,
        category,
        quantity,
        unit,
        minThreshold,
        supplierId: supplierId || undefined,
        supplierName: supplier ? supplier.name : undefined,
        location,
        unitCost,
        lastRestockDate: new Date().toISOString().substring(0, 10)
      } : item);
      onSave(updated);
    } else {
      // Add
      const newItem: InventoryItem = {
        id: 'inv-' + Date.now(),
        code,
        name,
        category,
        quantity,
        unit,
        minThreshold,
        supplierId: supplierId || undefined,
        supplierName: supplier ? supplier.name : undefined,
        location,
        unitCost,
        lastRestockDate: new Date().toISOString().substring(0, 10)
      };
      onSave([...inventory, newItem]);
    }
    setIsFormOpen(false);
  };

  const deleteInventoryItem = (id: string) => {
    if (userRole !== 'admin') return alert('التحكم في فهارس المواد الأساسية وحذفها للمصنع صلاحية إشرافية عليا');
    if (confirm('هل ترغب بتأكيد حذف هذا الصنف المخزني نهائياً من المصنع؟')) {
      onSave(inventory.filter(item => item.id !== id));
    }
  };

  const getCategoryLabel = (cat: InventoryItem['category']) => {
    switch(cat) {
      case 'raw_paper_roll': return 'بكر ورق كرافت / رول خام';
      case 'glue': return 'مواد لاصقة غراء ونشا الذرة';
      case 'ink': return 'أحبار مائية للطباعة فليكسو';
      case 'cliche_raw': return 'ربر خام للأكليشيهات';
      case 'packaging_tape': return 'أشرطة شد وتحزيم الكرتون';
      case 'finished_box': return 'كرتون تام الصنع وجاهز للتوريد';
    }
  };

  const filteredInventory = inventory.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase()) || 
                          item.code.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 text-right" dir="rtl">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Package className="w-5 h-5 text-amber-500" />
            جرد ومراقبة المخازن والمستودعات
          </h2>
          <p className="text-xs text-slate-400 font-sans">تحديث وجرد كميات ورق رول كرافت وتستلاينر، وخزانات صمغ النشا، والحاويات الكيماوية للألوان</p>
        </div>

        <button
          onClick={() => openForm()}
          className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/10 transition"
        >
          <Plus className="w-4 h-4 text-slate-950" />
          تسجيل صنف/شحنة توريد جديدة
        </button>
      </div>

      {/* Control Tools */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-8 relative">
          <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث برمز الصنف باركود، أو الوصف التجاري للورق ومواد التوريد..."
            className="w-full bg-slate-950 border border-slate-800 pr-10 pl-4 py-2.5 text-xs rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>

        <div className="md:col-span-4">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 px-3 py-2.5 text-xs rounded-xl text-slate-300 focus:outline-none focus:ring-1 focus:ring-amber-500"
          >
            <option value="all">كل تصنيفات المستودعات في المصنع</option>
            <option value="raw_paper_roll">بكر ورق خام ورولات التموّيج</option>
            <option value="glue">صمغ النشا والمواد المذيبة اللاصقة</option>
            <option value="ink">الأحبار المائية فليكسو الملونة</option>
            <option value="cliche_raw">مواد وخامات صب كليشيهات</option>
            <option value="packaging_tape">أشرطة تجميع كرتون وتحزيم</option>
            <option value="finished_box">كرتون تام الصنع في انتظار الشاحنات</option>
          </select>
        </div>
      </div>

      {/* Grid listing index of inventory with safety threshold warnings inside bento cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredInventory.length > 0 ? (
          filteredInventory.map((item) => {
            const isCritical = item.quantity <= item.minThreshold;

            return (
              <div 
                key={item.id}
                className={`bg-slate-950 border rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 ${
                  isCritical ? 'border-red-900/50 bg-red-950/5' : 'border-slate-800 hover:border-slate-705'
                }`}
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <span className="p-1 px-2.5 bg-slate-900 border border-slate-850 text-[10px] font-mono font-bold text-slate-400 rounded-lg">
                      {item.code}
                    </span>
                    {isCritical && (
                      <span className="px-2 py-0.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded text-[9px] font-bold flex items-center gap-1 animate-pulse">
                        <AlertTriangle className="w-3.5 h-3.5" /> رصيد حرج!
                      </span>
                    )}
                  </div>

                  <h3 className="font-extrabold text-white text-xs mt-3 leading-relaxed">{item.name}</h3>
                  <span className="text-[10px] text-slate-500 block font-bold font-sans mt-1">تداول بـ: {getCategoryLabel(item.category)}</span>

                  <div className="grid grid-cols-2 gap-3 mt-4 text-[11px] bg-slate-900/40 border border-slate-900/60 p-3 rounded-xl text-slate-450">
                    <div>
                      <span className="text-slate-500 block mb-0.5">الرصيد الفعلي الحالي:</span>
                      <span className="text-white font-mono font-bold text-sm block mt-1">{item.quantity} {item.unit}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block mb-0.5 font-sans">موقع التخزين:</span>
                      <span className="text-slate-300 font-medium whitespace-nowrap overflow-hidden text-ellipsis block text-[10px] mt-1.5" title={item.location}>{item.location}</span>
                    </div>
                  </div>

                  {/* Safety threshold visual bar */}
                  <div className="mt-4 space-y-1 text-xs">
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>حد الأمان: <span className="font-mono text-slate-400">{item.minThreshold} {item.unit}</span></span>
                      <span>سجل آخر توريد: <span className="font-mono text-slate-400">{item.lastRestockDate}</span></span>
                    </div>
                    <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${isCritical ? 'bg-red-500' : 'bg-amber-500'}`} 
                        style={{ width: `${Math.min((item.quantity / (item.minThreshold * 2.5)) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Operations footer */}
                <div className="mt-5 pt-3 border-t border-slate-900/80 flex justify-end gap-1.5 text-[10px] font-bold">
                  <button
                    onClick={() => openForm(item)}
                    className="p-1 px-3 bg-slate-900 border border-slate-850 hover:border-amber-500/50 hover:text-amber-400 text-slate-400 rounded-lg flex items-center gap-1 transition cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> شحن وتحديث الرصيد
                  </button>
                  <button
                    onClick={() => deleteInventoryItem(item.id)}
                    className="p-1 px-3 bg-slate-900 border border-slate-850 hover:border-red-500/50 hover:text-red-400 text-slate-500 rounded-lg flex items-center gap-1 transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> مسح الصنف
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-1 md:col-span-2 lg:col-span-3 text-center py-12 text-slate-500 text-xs">
            لا توجد مواد أو رولات مطابقة للتصفية المعطاة.
          </div>
        )}
      </div>

      {/* Item creation / Restock quantity Modal */}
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
              <h3 className="text-base font-bold text-white flex items-center gap-2 font-sans">
                <Package className="w-4 h-4 text-amber-500" />
                {selectedItem ? 'أمر تحديث رصيد وجرد للمخزن' : 'تسجيل وتوطيد صنف مادي جديد بالمستودع'}
              </h3>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Code */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">كود / باركود الصنف:</label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="مثال: PAP-KRAFT-180"
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                {/* Name */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">اسم ومواصفات الصنف:</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: رول ورق كرافت خام وزن 180غ"
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                {/* Category */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">التصنيف المستودعي:</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as InventoryItem['category'])}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                  >
                    <option value="raw_paper_roll">بكر ورق خام رولات تموج</option>
                    <option value="glue">صمغ نشا وغراء الربط الكيميائي</option>
                    <option value="ink">الأحبار المائية فليكسو</option>
                    <option value="cliche_raw">مواد تصنيع الأكليشيهات الخام</option>
                    <option value="packaging_tape">أشرطة تجميع كرتون وتحزيم الشد</option>
                    <option value="finished_box">منتج تام كرتون في صالة المخرجة</option>
                  </select>
                </div>

                {/* Supplier link */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">المورد الشريك الأخير للشحنة:</label>
                  <select
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-semibold"
                  >
                    <option value="">-- كشف بدون مورد --</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                {/* Quantity */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">الكمية الفعلية المتوفرة:</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                  />
                </div>

                {/* Unit */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">الوحدة القياسية:</label>
                  <input
                    type="text"
                    required
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="طن، كيلوجرام، لتر، قطعة"
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white text-center font-bold"
                  />
                </div>

                {/* Minimum safety threshold */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">حد الأمان والإنذار بالنفاد:</label>
                  <input
                    type="number"
                    required
                    value={minThreshold}
                    onChange={(e) => setMinThreshold(parseInt(e.target.value) || 10)}
                    className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                  />
                </div>

                {/* Storage location */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400">إحداثيات وموقع الجرد والرف:</label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="مثال: صالة المخزن الخلفي - زاوية ج"
                    className="w-full bg-slate-900 border border-slate-805 px-3 py-2 text-xs rounded-lg text-white"
                  />
                </div>
              </div>

              {/* Form submit footer */}
              <div className="flex justify-start gap-2 pt-4 border-t border-slate-900">
                <button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-5 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/10 transition pointer-events-auto"
                >
                  <Save className="w-4 h-4" />
                  حفظ الصنف وتوجيه الإحصاء
                </button>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="bg-slate-900 border border-slate-850 hover:bg-slate-850 text-slate-300 px-4 py-2.5 rounded-xl text-xs transition cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
