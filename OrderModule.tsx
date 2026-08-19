/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ShoppingBag, Search, Plus, Edit, Trash2, Printer, Activity, Eye,
  X, Check, Save, Calculator, HelpCircle, ArrowLeft, Info, FileText
} from 'lucide-react';
import { Order, Customer, CartonSpec, PrintingSpec } from '../types';
import { companyProfile } from '../config/companyProfile';

interface OrderModuleProps {
  orders: Order[];
  customers: Customer[];
  onSave: (orders: Order[]) => void;
  userRole: string;
}

export default function OrderModule({ orders, customers, onSave, userRole }: OrderModuleProps) {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<Order | null>(null);

  // Active inputs / states for technical carton computations
  const [customerId, setCustomerId] = useState('');
  const [quantity, setQuantity] = useState<number>(5000);
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [transportCost, setTransportCost] = useState<number>(500);
  const [unitPrice, setUnitPrice] = useState<number>(1.50);
  const [clicheCost, setClicheCost] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<Order['status']>('pending');

  // Carton specs inputs
  const [boxLength, setBoxLength] = useState<number>(30); // cm
  const [boxWidth, setBoxWidth] = useState<number>(20);   // cm
  const [boxHeight, setBoxHeight] = useState<number>(25);  // cm
  const [boxType, setBoxType] = useState<CartonSpec['boxType']>('slotted');
  const [layerCount, setLayerCount] = useState<3 | 5 | 7 | 1>(3);
  const [paperGSM, setPaperGSM] = useState<number>(150);
  const [fluteType, setFluteType] = useState<CartonSpec['fluteType']>('B');
  const [surfaceColor, setSurfaceColor] = useState<CartonSpec['surfaceColor']>('brown');

  // Printing specs inputs
  const [hasPrinting, setHasPrinting] = useState<boolean>(true);
  const [colorCount, setColorCount] = useState<number>(1);
  const [colorNames, setColorNames] = useState<string>('أسود كربوني');
  const [hasCliche, setHasCliche] = useState<boolean>(true);
  const [clicheOwner, setClicheOwner] = useState<PrintingSpec['clicheOwner']>('customer');
  const [printingDetails, setPrintingDetails] = useState<string>('');

  // Auto calculated values
  const [calcSheetArea, setCalcSheetArea] = useState<number>(0); // m2
  const [calcBoxWeight, setCalcBoxWeight] = useState<number>(0); // kg
  const [calcTotalPaperTons, setCalcTotalPaperTons] = useState<number>(0);
  const [calcTotalGlueKg, setCalcTotalGlueKg] = useState<number>(0);
  const [calcTotalInkKg, setCalcTotalInkKg] = useState<number>(0);
  const [suggestedCost, setSuggestedCost] = useState<number>(0);
  const [suggestedPrice, setSuggestedPrice] = useState<number>(0);

  // Trigger recalculations when dimensions update
  useEffect(() => {
    // 1. Calculate standard corrugated box sheet layout size in cm:
    // Sheet Length = (Length + Width) * 2 + 5 (glue joint flap)
    // Sheet Width = Width + Height + 3 (trimming margin)
    let sheetLenCm = (boxLength + boxWidth) * 2 + 5;
    let sheetWidCm = boxWidth + boxHeight + 3;

    if (boxType === 'telescopic') {
      // Top and base separate
      sheetLenCm = (boxLength + boxHeight * 2) + 2;
      sheetWidCm = (boxWidth + boxHeight * 2) + 2;
    } else if (boxType === 'die_cut') {
      sheetLenCm = boxLength * 2 + boxHeight * 2 + 4;
      sheetWidCm = boxWidth * 2 + boxHeight * 2 + 4;
    }

    const areaM2 = (sheetLenCm / 100) * (sheetWidCm / 100);
    setCalcSheetArea(parseFloat(areaM2.toFixed(3)));

    // 2. Single box weight in kg = Area in m2 * GSM (gr/m2) * Layers / 1000 * Undulation (ripple corrugated factor for flutes: e.g. 1.25 for 3 layers, 1.45 for 5 layers)
    const undulationMultiplier = layerCount === 1 ? 1.0 : layerCount === 3 ? 1.24 : layerCount === 5 ? 1.42 : 1.60;
    const gsmFactor = paperGSM / 1000;
    const singleWeightKg = areaM2 * gsmFactor * layerCount * undulationMultiplier * 1.05; // 5% trim wastage
    setCalcBoxWeight(parseFloat(singleWeightKg.toFixed(3)));

    // 3. Materials Estimator for whole batch
    const totalPaperTons = (singleWeightKg * quantity) / 1000;
    setCalcTotalPaperTons(parseFloat(totalPaperTons.toFixed(3)));

    // Glue starch estimation (approx 4.5 grams per m2 of glued flute interface)
    const glueKg = areaM2 * (layerCount - 1) * 0.0045 * quantity;
    setCalcTotalGlueKg(parseFloat(glueKg.toFixed(1)));

    // Ink estimation if printing is active (approx 1.8 grams per printed area per color)
    const inkKg = hasPrinting ? (areaM2 * 0.15) * 0.002 * colorCount * quantity : 0; // assumes 15% printing coverage
    setCalcTotalInkKg(parseFloat(inkKg.toFixed(1)));

    // 4. Factory direct cost simulator:
    // Kraft Paper cost avg: 4.5 EGP / Kg
    // Glue cost avg: 5.5 EGP / Kg
    // Ink cost avg: 22 EGP / Kg
    // Operator/Machinery overhead per box: 0.12 EGP for 3 layers, 0.22 EGP for 5 layers
    const paperCostItem = singleWeightKg * 4.50;
    const glueCostItem = (glueKg / quantity) * 5.50;
    const inkCostItem = hasPrinting ? (inkKg / quantity) * 22.00 : 0;
    const processingOverhead = layerCount === 3 ? 0.12 : layerCount === 5 ? 0.22 : 0.35;
    const unitDirectCost = paperCostItem + glueCostItem + inkCostItem + processingOverhead;
    
    setSuggestedCost(parseFloat(unitDirectCost.toFixed(2)));

    // Recommend selling price offering a standard 30% margin
    const recommendedPrice = unitDirectCost * 1.30;
    setSuggestedPrice(parseFloat(recommendedPrice.toFixed(2)));

  }, [boxLength, boxWidth, boxHeight, boxType, layerCount, paperGSM, fluteType, hasPrinting, colorCount, quantity]);

  const openForm = (order?: Order) => {
    if (order) {
      setSelectedOrder(order);
      setCustomerId(order.customerId);
      setQuantity(order.quantity);
      setDepositAmount(order.depositAmount);
      setTransportCost(order.transportCost);
      setUnitPrice(order.unitPrice);
      setClicheCost(order.clicheCost);
      setNotes(order.additionalNotes || '');
      setStatus(order.status);

      // Specs
      setBoxLength(order.cartonSpec.length);
      setBoxWidth(order.cartonSpec.width);
      setBoxHeight(order.cartonSpec.height);
      setBoxType(order.cartonSpec.boxType);
      setLayerCount(order.cartonSpec.layerCount);
      setPaperGSM(order.cartonSpec.paperGSM);
      setFluteType(order.cartonSpec.fluteType);
      setSurfaceColor(order.cartonSpec.surfaceColor);

      // Printing
      setHasPrinting(order.printingSpec.hasPrinting);
      setColorCount(order.printingSpec.colorCount);
      setColorNames(order.printingSpec.colorNames.join('، '));
      setHasCliche(order.printingSpec.hasCliche);
      setClicheOwner(order.printingSpec.clicheOwner);
      setPrintingDetails(order.printingSpec.printingDetails || '');
    } else {
      setSelectedOrder(null);
      setCustomerId(customers[0]?.id || '');
      setQuantity(5000);
      setDepositAmount(0);
      setTransportCost(600);
      setUnitPrice(unitPrice || 1.80);
      setClicheCost(0);
      setNotes('');
      setStatus('pending');

      setBoxLength(40);
      setBoxWidth(30);
      setBoxHeight(25);
      setBoxType('slotted');
      setLayerCount(3);
      setPaperGSM(160);
      setFluteType('B');
      setSurfaceColor('brown');

      setHasPrinting(true);
      setColorCount(1);
      setColorNames('أسود كحلي');
      setHasCliche(true);
      setClicheOwner('customer');
      setPrintingDetails('');
    }
    setIsEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) return alert('الرجاء تعيين اسم العميل لإيداع الطلبية باسمه');

    const customer = customers.find(c => c.id === customerId);
    if (!customer) return alert('خطأ في استيراد بيانات العميل');

    // Totals calculations
    const totalPrice = (quantity * unitPrice) + clicheCost + transportCost;
    const remainingAmount = totalPrice - depositAmount;

    const cartonSpec: CartonSpec = {
      length: boxLength,
      width: boxWidth,
      height: boxHeight,
      boxType,
      layerCount,
      paperGSM,
      fluteType,
      surfaceColor
    };

    const printingSpec: PrintingSpec = {
      hasPrinting,
      colorCount,
      colorNames: colorNames.split(/[،,]\s*/),
      hasCliche,
      clicheOwner,
      clicheCost,
      printingDetails
    };

    if (selectedOrder) {
      // Edit mode
      const updated = orders.map(o => o.id === selectedOrder.id ? {
        ...o,
        customerId,
        customerName: customer.name,
        quantity,
        unitPrice,
        clicheCost,
        transportCost,
        totalPrice,
        depositAmount,
        remainingAmount,
        status,
        additionalNotes: notes,
        cartonSpec,
        printingSpec
      } : o);
      onSave(updated);
    } else {
      // Add mode
      const newOrder: Order = {
        id: 'order-' + Date.now(),
        orderNumber: 'ORD-2026-' + (1000 + orders.length + 1),
        customerId,
        customerName: customer.name,
        orderDate: new Date().toISOString().substring(0, 10),
        deliveryDate: new Date(Date.now() + 7 * 86400000).toISOString().substring(0, 10), // default 7 days delivery 
        cartonSpec,
        printingSpec,
        quantity,
        unitPrice,
        clicheCost,
        transportCost,
        totalPrice,
        depositAmount,
        remainingAmount,
        status: 'pending',
        additionalNotes: notes
      };
      onSave([newOrder, ...orders]);
    }
    setIsEditing(false);
  };

  const handleDelete = (id: string) => {
    if (userRole !== 'admin' && userRole !== 'sales') return alert('عذراً، حذف مسودة الطلبات محصورة في صلاحيات المدير والمسؤول العام أو مدير المبيعات');
    if (confirm('هل أنت متأكد من رغبتك بالمسح الكامل للطلبية؟ يترتب عليه إلغاء تتبع التصنيع.')) {
      onSave(orders.filter(o => o.id !== id));
    }
  };

  const applySuggestedPrice = () => {
    setUnitPrice(suggestedPrice);
  };

  const filteredOrders = orders.filter(o => {
    const matchesSearch = o.customerName.toLowerCase().includes(search.toLowerCase()) || 
                          o.orderNumber.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filterStatus === 'all' || o.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (orderStatus: Order['status']) => {
    switch(orderStatus) {
      case 'pending': return 'bg-slate-900 text-slate-400 border border-slate-800';
      case 'design': return 'bg-pink-500/10 text-pink-400 border border-pink-500/20';
      case 'production': return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
      case 'printing': return 'bg-blue-500/10 text-blue-400 border border-blue-500/30';
      case 'completed': return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'delivered': return 'bg-purple-500/10 text-purple-400 border border-purple-500/20';
      case 'cancelled': return 'bg-red-500/10 text-red-400 border border-red-550/20';
    }
  };

  const boxTypeNames: Record<CartonSpec['boxType'], string> = {
    slotted: 'صندوق كرتون عادي (RSC)',
    telescopic: 'كرتون تلسكوبي (غطاء وقاعدة)',
    folder: 'صندوق مطوي ومجمع',
    die_cut: 'علبة داي كت (قالب فني مخصص)',
    duplex: 'علبة دوبلكس فاخرة'
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      
      {/* View Module Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-500" />
            إدارة الطلبيات والمقاسات التفصيلية
          </h2>
          <p className="text-xs text-slate-400">سجل الطلبات، والتقدير الرقمي لكمية بكر الورق والنشا المقدر للإنتاج مع طباعة الفواتير الفورية</p>
        </div>
        
        <button
          onClick={() => openForm()}
          className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/10 transition"
        >
          <Plus className="w-4 h-4 text-slate-950" />
          توليد طلب كرتون جديد
        </button>
      </div>

      {/* Grid Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-8 relative">
          <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="البحث باسم العميل أو رقم الطلبية المعتمد..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 pr-10 pl-4 py-2 text-xs rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-transparent transition"
          />
        </div>

        <div className="md:col-span-4">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-xl text-slate-300 focus:outline-none focus:ring-1 focus:ring-amber-500 transition"
          >
            <option value="all">الكل (جميع مراحل التتبع)</option>
            <option value="pending">مسودة معلقة</option>
            <option value="design">مرحلة التصميم والقالب</option>
            <option value="production">جاري التموّيج بالمصنع</option>
            <option value="printing">جاري مطابقة الألوان والطباعة</option>
            <option value="completed">جاهز ومفروم بالتعبئة</option>
            <option value="delivered">تم استلامه للعميل ونقله</option>
            <option value="cancelled">ملغي بأمر إداري</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-lg border-opacity-65">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-900 text-slate-400 border-b border-slate-850">
                <th className="px-4 py-3 font-semibold">رقم / تاريخ الطلب</th>
                <th className="px-4 py-3 font-semibold">اسم العميل والمنشأة</th>
                <th className="px-4 py-3 font-semibold">المواصفات الفنية للغلاف</th>
                <th className="px-4 py-3 font-semibold">الأحجام والكمية</th>
                <th className="px-4 py-3 font-semibold">القيمة الإجمالية</th>
                <th className="px-4 py-3 font-semibold">مرحلة التتبع الحالية</th>
                <th className="px-4 py-3 font-semibold text-left">التحكم والفواتير</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {filteredOrders.length > 0 ? (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-900/40 transition">
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="font-bold text-white font-mono text-[11px]">{order.orderNumber}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{order.orderDate}</div>
                    </td>
                    <td className="px-4 py-4 font-bold text-white">
                      {order.customerName}
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-slate-300 font-bold text-[11px] truncate max-w-[200px]">
                        {boxTypeNames[order.cartonSpec.boxType]} - {order.cartonSpec.layerCount} طبقات
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        فلوت: <span className="text-slate-400 font-mono font-bold mr-1">{order.cartonSpec.fluteType}</span>  
                        • سطح: <span className="text-slate-400 font-bold mr-1">{order.cartonSpec.surfaceColor === 'brown' ? 'بني خام' : 'أبيض مغسول'}</span>
                        • {order.printingSpec.hasPrinting ? 'مطبوع فليكسو' : 'سادة دون طباعة'}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-slate-300 font-mono font-bold">{order.quantity.toLocaleString()} قطعة</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 bg-slate-900 px-1.5 py-0.5 border border-slate-800 rounded font-mono w-fit">
                        {order.cartonSpec.length}×{order.cartonSpec.width}×{order.cartonSpec.height} سم
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-bold text-amber-500 font-mono">{order.totalPrice.toLocaleString()} جنيه</div>
                      <div className="text-[9px] text-slate-500 mt-0.5">
                        متبقي: <span className="font-mono text-red-400">{order.remainingAmount.toLocaleString()} جنيه</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold block w-fit ${getStatusBadge(order.status)}`}>
                        {order.status === 'pending' ? 'مسودة معلقة' :
                         order.status === 'design' ? 'خطوط التصميم' :
                         order.status === 'production' ? 'تمويج المصنع' :
                         order.status === 'printing' ? 'مطبعة فليكسو' :
                         order.status === 'completed' ? 'جاهز للتسليم' :
                         order.status === 'delivered' ? 'مستلم ومفرغ' : 'ملغي'}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-left whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setViewingInvoice(order)}
                          className="p-1.5 bg-slate-900 border border-slate-850 hover:border-blue-500/50 hover:text-blue-400 rounded-lg text-slate-450 transition cursor-pointer"
                          title="عرض فاتورة تسليم العميل"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openForm(order)}
                          className="p-1.5 bg-slate-900 border border-slate-850 hover:border-amber-500/50 hover:text-amber-400 rounded-lg text-slate-450 transition cursor-pointer"
                          title="تعديل المواصفات وحساب الأبعاد"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(order.id)}
                          className="p-1.5 bg-slate-900 border border-slate-850 hover:border-red-500/50 hover:text-red-400 rounded-lg text-slate-450 transition cursor-pointer"
                          title="حذف الطلبية"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    لا توجد طلبيات متوافقة مع تصفية البحث الحالي. قم بتسجيل طلب كرتون جديد وسيتولى الكمبيوتر الحساب التلقائي.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Main Complex Technical Calculations Modal */}
      {isEditing && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-4xl text-right shadow-2xl overflow-y-auto max-h-[95vh]"
          >
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-905">
              <button
                onClick={() => setIsEditing(false)}
                className="p-1.5 bg-slate-900 border border-slate-850 text-slate-400 hover:text-white rounded-lg transition overflow-hidden cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Calculator className="w-5 h-5 text-amber-500 animate-bounce" />
                {selectedOrder ? 'تعديل وحوكمة طلب الكرتون' : 'إنشاء طلب كرتون جديد وحساب المكونات والمواد'}
              </h3>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              
              {/* Technical Block 1: Customer & Logistics info */}
              <div className="p-4 bg-slate-900/40 rounded-xl border border-slate-800 space-y-4">
                <h4 className="text-xs font-bold text-amber-400">١. البيانات العامة والعميل المودع</h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">العميل الشريك:</label>
                    <select
                      value={customerId}
                      onChange={(e) => setCustomerId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-medium"
                    >
                      <option value="">-- يرجى اختيار جهة العميل --</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">الكمية المطلوبة قطع (Qty):</label>
                    <input
                      type="number"
                      required
                      value={quantity}
                      onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">حالة خط السير والتعيين الحالية:</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as Order['status'])}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                    >
                      <option value="pending">مسودة - معلق للحيازة</option>
                      <option value="design">قسم التصميم والقالب الأولي</option>
                      <option value="production">قسم التمويج وتجهيز الألواح</option>
                      <option value="printing">قسم الماكينة والألوان</option>
                      <option value="completed">مفروم وتام وجاهز للشحن</option>
                      <option value="delivered">مستلم بالكامل من مستودع العميل</option>
                      <option value="cancelled">ملغي وغير معتمد ميكانيكياً</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Technical Block 2: Cardboard dimensions and layers specs */}
              <div className="p-4 bg-slate-900/40 rounded-xl border border-slate-800 space-y-4">
                <h4 className="text-xs font-bold text-amber-400">٢. المواصفات الهندسية للعلب والكرتونة</h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">طول الكرتونة بالكامل (سم):</label>
                    <input
                      type="number"
                      value={boxLength}
                      onChange={(e) => setBoxLength(parseInt(e.target.value) || 0)}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">عرض الكرتونة بالكامل (سم):</label>
                    <input
                      type="number"
                      value={boxWidth}
                      onChange={(e) => setBoxWidth(parseInt(e.target.value) || 0)}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">ارتفاع الكرتونة بالكامل (سم):</label>
                    <input
                      type="number"
                      value={boxHeight}
                      onChange={(e) => setBoxHeight(parseInt(e.target.value) || 0)}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">نوع وهيكل علبة الكرتون:</label>
                    <select
                      value={boxType}
                      onChange={(e) => setBoxType(e.target.value as CartonSpec['boxType'])}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                    >
                      <option value="slotted">كرتون منزلق عادي (RSC)</option>
                      <option value="telescopic">كرتون تلسكوبي (غطاء وقاعدة مستقلة)</option>
                      <option value="folder">صندوق مطوي ومكبوس</option>
                      <option value="die_cut">علب داي كت بقوالب تفريغ مخصصة</option>
                      <option value="duplex">دوبلكس غير مضلع فاخر</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">عدد طبقات الكرتون المضلع:</label>
                    <select
                      value={layerCount}
                      onChange={(e) => setLayerCount(parseInt(e.target.value) as 1|3|5|7)}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                    >
                      <option value="1">1 طبقة (دوبلكس / سادة)</option>
                      <option value="3">3 طبقات (مفروم عادي للأوزان الخفيفة)</option>
                      <option value="5">5 طبقات (سمك عالي للحماية القصوى للألبان)</option>
                      <option value="7">7 طبقات (كرتون عالي المتانة شحن بري)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">وزن المتر المربع للورقة (GSM):</label>
                    <input
                      type="number"
                      value={paperGSM}
                      onChange={(e) => setPaperGSM(parseInt(e.target.value) || 120)}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">نوع المضلع أو الفلوت (Flute):</label>
                    <select
                      value={fluteType}
                      onChange={(e) => setFluteType(e.target.value as CartonSpec['fluteType'])}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                    >
                      <option value="A">Class A (فلوت عريض 4.8 مم)</option>
                      <option value="B">Class B (فلوت متوسط 3.2 مم)</option>
                      <option value="C">Class C (فلوت خشن 4.0 مم)</option>
                      <option value="E">Class E (ميكرو رقيق جداً 1.6 مم)</option>
                      <option value="BC">Class BC (مدمج سميك 3+5 طبقات)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">لون السطح والورقة الخارجي:</label>
                    <select
                      value={surfaceColor}
                      onChange={(e) => setSurfaceColor(e.target.value as CartonSpec['surfaceColor'])}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                    >
                      <option value="brown">بني طبيعي كرافت (Kraft Brown)</option>
                      <option value="white">أبيض نقي مغسول (Bleached White)</option>
                      <option value="kraft">ورق معاد تدويره (Recycled Testliner)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Block 3: Printing specification */}
              <div className="p-4 bg-slate-900/40 rounded-xl border border-slate-800 space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-slate-500">ماتش شعار وعلامة تجارية فليكسوغرافية</span>
                  <h4 className="text-xs font-bold text-amber-400">٣. متطلبات طباعة العلب فليكسو (Flexo)</h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 block pb-1">هل تحتاج طباعة؟</label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setHasPrinting(true)}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg border text-center ${hasPrinting ? 'bg-blue-500/20 text-blue-400 border-blue-500' : 'bg-slate-950 text-slate-500 border-slate-800'}`}
                      >
                        نعم مطبوعة
                      </button>
                      <button
                        type="button"
                        onClick={() => { setHasPrinting(false); setColorCount(0); }}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg border text-center ${!hasPrinting ? 'bg-slate-800 text-white border-slate-700' : 'bg-slate-950 text-slate-500 border-slate-800'}`}
                      >
                        بدون طباعة
                      </button>
                    </div>
                  </div>

                  {hasPrinting && (
                    <>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400">عدد الألوان (أقصى 4 ألوان):</label>
                        <input
                          type="number"
                          min={1}
                          max={4}
                          value={colorCount}
                          onChange={(e) => setColorCount(parseInt(e.target.value) || 1)}
                          className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400">أسماء ألوان الطباعة المطلوبة:</label>
                        <input
                          type="text"
                          value={colorNames}
                          onChange={(e) => setColorNames(e.target.value)}
                          placeholder="مثال: أحمر قاني، أسود المراعي"
                          className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400">أكليشيه الطباعة المعتمد:</label>
                        <select
                          value={clicheOwner}
                          onChange={(e) => setClicheOwner(e.target.value as PrintingSpec['clicheOwner'])}
                          className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
                        >
                          <option value="customer">العميل يملك الأكليشيه مسبقاً</option>
                          <option value="factory">تصنيع أكليشيه جديد بمستودعنا</option>
                        </select>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* LIVE CARTON CALCULATOR & MATHEMATICAL FLOW (Preserving excel logic!) */}
              <div className="p-5 bg-gradient-to-tr from-slate-950 to-slate-900 rounded-xl border border-amber-500/20 space-y-4">
                <div className="flex justify-between items-center text-right border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-1">
                    <span className="p-1.5 bg-amber-500/20 text-amber-400 rounded-lg text-xs font-serif font-bold font-mono">CAD SIM v1.0</span>
                  </div>
                  <h4 className="text-xs font-black text-amber-400 flex items-center gap-1.5 justify-end">
                    <Calculator className="w-4 h-4 text-amber-500" />
                    التقرير التقديري الهندسي للمواد وتكلفة الإنتاج (المحاكاة الهندسية)
                  </h4>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
                  
                  {/* Sheet Area */}
                  <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl">
                    <div className="text-[10px] text-slate-500 font-bold mb-1">مساحة اللوح الإجمالية</div>
                    <div className="text-base font-black text-white font-mono">{calcSheetArea} <span className="text-[10px] font-sans text-slate-500">م٢</span></div>
                    <div className="text-[9px] text-slate-400/60 mt-0.5">تقريبي مع حواف القص</div>
                  </div>

                  {/* Single Weight */}
                  <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl">
                    <div className="text-[10px] text-slate-500 font-bold mb-1">وزن الصندوق الواحد</div>
                    <div className="text-base font-black text-amber-400 font-mono">{calcBoxWeight} <span className="text-[10px] font-sans text-slate-550">كجم</span></div>
                    <div className="text-[9px] text-slate-400/60 mt-0.5">يشمَل طبقات التموج</div>
                  </div>

                  {/* Total Paper Tons */}
                  <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl">
                    <div className="text-[10px] text-slate-500 font-bold mb-1">حمولة بكر الورق الخام</div>
                    <div className="text-base font-black text-white font-mono">{calcTotalPaperTons} <span className="text-[10px] font-sans text-slate-500">طن</span></div>
                    <div className="text-[9px] text-emerald-400 font-bold mt-0.5">سحب من المستودع أ</div>
                  </div>

                  {/* Glue */}
                  <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl">
                    <div className="text-[10px] text-slate-500 font-bold mb-1">غراء صمغ النشا المطلُوب</div>
                    <div className="text-base font-black text-white font-mono">{calcTotalGlueKg} <span className="text-[10px] font-sans text-slate-500">كجم</span></div>
                    <div className="text-[9px] text-slate-400/60 mt-0.5">للخط الساخن للمسطحات</div>
                  </div>

                  {/* Inks */}
                  <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl">
                    <div className="text-[10px] text-slate-500 font-bold mb-1">الأحبار المائية الكلية</div>
                    <div className="text-base font-black text-white font-mono">{calcTotalInkKg} <span className="text-[10px] font-sans text-slate-500">كجم</span></div>
                    <div className="text-[9px] text-slate-400/60 mt-0.5">تقييم عالي الجهد</div>
                  </div>
                </div>

                {/* Sub-costs block */}
                <div className="p-3.5 bg-slate-900/20 border border-slate-800 rounded-xl flex flex-col sm:flex-row justify-between items-center gap-3 text-right">
                  <div className="text-xs text-slate-400 space-y-1">
                    <div>التكلفة المباشرة المقدرة للعلبة الواحدة: <span className="font-mono text-white font-bold">{suggestedCost} جنيه</span></div>
                    <div>السعر الموصى به للبيع بـ (هامش ربح ٣٠٪): <span className="font-mono text-emerald-400 font-bold">{suggestedPrice} جنيه</span></div>
                  </div>
                  <button
                    type="button"
                    onClick={applySuggestedPrice}
                    className="p-1 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg transition"
                  >
                    اعتماد السعر التقديري للمصنع
                  </button>
                </div>
              </div>

              {/* Block 4: Selling price and money layout */}
              <div className="p-4 bg-slate-900/40 rounded-xl border border-slate-800 space-y-4">
                <h4 className="text-xs font-bold text-amber-400">٤. التسعير وعقد الاتفاق المالي</h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">سعر القطعة المعتمد البيع (جنيه):</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={unitPrice}
                      onChange={(e) => setUnitPrice(parseFloat(e.target.value) || 0)}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">رسوم الأكليشيه لمرة واحدة (إن وُجد):</label>
                    <input
                      type="number"
                      value={clicheCost}
                      onChange={(e) => setClicheCost(parseInt(e.target.value) || 0)}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">تكلفة الخدمات والشحن البري:</label>
                    <input
                      type="number"
                      value={transportCost}
                      onChange={(e) => setTransportCost(parseInt(e.target.value) || 0)}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400">العربون المقدم المقتطع:</label>
                    <input
                      type="number"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(parseFloat(e.target.value) || 0)}
                      className="w-full bg-slate-950 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono text-left"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-900 text-xs font-bold text-white flex justify-between items-center bg-slate-950 px-4 py-3 rounded-lg">
                  <div>المبلغ المتبقي المستحق للتحصيل اللاحق: <span className="font-mono text-red-400 text-sm">{((quantity * unitPrice) + clicheCost + transportCost - depositAmount).toLocaleString()} جنيه</span></div>
                  <div>المجموع الكلي لشحنة الكرتون: <span className="font-mono text-amber-400 text-base">{((quantity * unitPrice) + clicheCost + transportCost).toLocaleString()} جنيه</span></div>
                </div>
              </div>

              {/* Remarks */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400">شروط شحن أو تفاصيل تركيب الأكليشيه الإضافية:</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="ملاحظات تشغيل الخط، تفريغ الأحبار، والتحزيم والتغليف بملابس حماية..."
                  rows={2.5}
                  className="w-full bg-slate-900 border border-slate-800 px-3 py-2 text-xs rounded-lg text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              {/* Save footer */}
              <div className="flex justify-start gap-2 pt-4 border-t border-slate-900">
                <button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 px-5 py-2.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/10 transition pointer-events-auto"
                >
                  <Save className="w-4 h-4" />
                  حفظ العقد والطلبية
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="bg-slate-900 border border-slate-850 hover:bg-slate-850 text-slate-300 px-4 py-2.5 rounded-xl text-xs transition cursor-pointer"
                >
                  تراجع وإلغاء
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Invoice Viewer / Print Dialog Modal (Pure CSS friendly browser print) */}
      {viewingInvoice && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white text-slate-900 p-8 rounded-2xl w-full max-w-3xl text-right shadow-2xl relative max-h-[90vh] overflow-y-auto"
            id="print-invoice-area"
          >
            {/* Absolute close button */}
            <button
              onClick={() => setViewingInvoice(null)}
              className="absolute top-4 left-4 p-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 rounded-lg transition print:hidden"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Print trigger button */}
            <button
              onClick={() => window.print()}
              className="absolute top-4 left-16 p-1.5 px-3 bg-amber-500 hover:bg-amber-400 font-bold text-slate-950 rounded-lg text-xs flex items-center gap-1 transition print:hidden cursor-pointer"
            >
              <Printer className="w-4 h-4" /> طباعة مادية للفاتورة
            </button>

            {/* Brand Logo & Header */}
            <div className="flex justify-between items-start border-b-2 border-slate-800 pb-5 mb-6">
              <div className="text-left font-mono text-[10px] text-slate-500">
                <div>INVOICE DATE: {viewingInvoice.orderDate}</div>
                <div>DELIVERY DUE: {viewingInvoice.deliveryDate}</div>
                <div className="font-bold text-slate-800">NO: {viewingInvoice.orderNumber}</div>
              </div>
              
              <div className="text-right">
                <h2 className="text-lg font-black text-slate-900">مصنع الكرتون المضلع والعلب الفاخرة</h2>
                <p className="text-xs text-slate-500 font-bold">قسم المبيعات وسندات فواتير التوريد</p>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">تصميم وإشراف م. عبدالله الحبال</p>
              </div>
            </div>

            {/* Bill Info */}
            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl mb-6 text-xs text-slate-700">
              <div className="text-left">
                <div className="font-bold text-slate-500">شروط التوريد والنقل:</div>
                <div className="text-slate-800 mt-1">توصيل على خط شركة النقل المباشر للمصنع</div>
                <div className="font-bold mt-2 text-slate-500">تفاصيل الشحن:</div>
                <div className="text-slate-800 mt-0.5">شال وتحميل وقوفاً {viewingInvoice.transportCost} جنيه</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-slate-500">مفوتر إلى العميل:</div>
                <div className="font-black text-slate-950 text-sm mt-1">{viewingInvoice.customerName}</div>
                <div className="text-slate-600 mt-1">المنطقة الصناعية، القاهرة، جمهورية مصر العربية</div>
              </div>
            </div>

            {/* Itemized Specification Table */}
            <table className="w-full text-right text-xs mb-6">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-350">
                  <th className="px-3 py-2">وصف صنف الكرتون والمواصفات للإنتاج</th>
                  <th className="px-3 py-2 text-center">أبعاد الكرتونة</th>
                  <th className="px-3 py-2 text-center">الكمية المطلوبة</th>
                  <th className="px-3 py-2 text-center">سعر الوحدة</th>
                  <th className="px-3 py-2 text-left">المجموع المباشر</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-3 py-3">
                    <div className="font-bold text-slate-900">{boxTypeNames[viewingInvoice.cartonSpec.boxType]}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      مضلع {viewingInvoice.cartonSpec.layerCount} طبقات • فلوت {viewingInvoice.cartonSpec.fluteType} • ورق {viewingInvoice.cartonSpec.paperGSM} GSM 
                      - {viewingInvoice.printingSpec.hasPrinting ? 'مطبوع فليكسوغراف' : 'سادة بني'}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-center font-mono">
                    {viewingInvoice.cartonSpec.length}x{viewingInvoice.cartonSpec.width}x{viewingInvoice.cartonSpec.height} سم
                  </td>
                  <td className="px-3 py-3 text-center font-mono">
                    {viewingInvoice.quantity.toLocaleString()} قطع
                  </td>
                  <td className="px-3 py-3 text-center font-mono">
                    {viewingInvoice.unitPrice} جنيه
                  </td>
                  <td className="px-3 py-3 text-left font-mono font-bold">
                    {(viewingInvoice.quantity * viewingInvoice.unitPrice).toLocaleString()} جنيه
                  </td>
                </tr>
                {viewingInvoice.clicheCost > 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-2 text-right text-slate-600 font-bold">تصنيع كليشيهات مطاطية جديدة للمصنع</td>
                    <td className="px-3 py-2 text-left font-mono">{viewingInvoice.clicheCost.toLocaleString()} جنيه</td>
                  </tr>
                )}
                {viewingInvoice.transportCost > 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-2 text-right text-slate-600 font-bold font-sans">تكاليف التعبئة والشغل والسيارات واللوجستيات</td>
                    <td className="px-3 py-2 text-left font-mono">{viewingInvoice.transportCost.toLocaleString()} جنيه</td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Summaries invoice sheet */}
            <div className="border-t border-slate-300 pt-4 flex flex-col items-end gap-2 text-xs">
              <div className="flex justify-between w-64 text-slate-600">
                <span>المبلغ الكلي الفرعي:</span>
                <span className="font-mono">{viewingInvoice.totalPrice.toLocaleString()} جنيه</span>
              </div>
              <div className="flex justify-between w-64 text-slate-650">
                <span>المدفوع تحت التوثيق (عربون):</span>
                <span className="font-mono text-emerald-600">-{viewingInvoice.depositAmount.toLocaleString()} جنيه</span>
              </div>
              <div className="flex justify-between w-64 font-black text-slate-900 border-t border-slate-200 pt-2 text-sm">
                <span>المبلغ الإجمالي المطلق المتبقي:</span>
                <span className="font-mono text-amber-600">{viewingInvoice.remainingAmount.toLocaleString()} جنيه</span>
              </div>
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-2 gap-12 mt-12 text-xs text-center border-t border-slate-100 pt-6">
              <div>
                <div className="text-slate-400 font-bold">بصمة العميل المستلم للكرتون</div>
                <div className="h-12" />
                <div className="text-slate-800 font-semibold border-t border-slate-200 pt-2 inline-block w-36">التوقيع / الختم الرسمي</div>
              </div>
              <div>
                <div className="text-slate-400 font-bold">المهندس المسؤول عن المبيعات والمالية</div>
                <div className="h-12" />
                <div className="text-slate-800 font-semibold border-t border-slate-200 pt-2 inline-block w-40">{companyProfile.signature}</div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
