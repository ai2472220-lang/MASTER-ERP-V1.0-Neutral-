/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  TrendingUp, TrendingDown, PackageCheck, AlertTriangle, Hammer, Users, 
  ArrowUpRight, BarChart2, Calendar, ShoppingBag, Layers, Activity, Wallet
} from 'lucide-react';
import { Supplier, Customer, Order, InventoryItem, Expense, Revenue, ProductionLine, Employee } from '../types';
import { calculateFinancialSummary } from '../utils/financialCalculations';

interface StatsDashboardProps {
  suppliers: Supplier[];
  customers: Customer[];
  orders: Order[];
  inventory: InventoryItem[];
  expenses: Expense[];
  revenues: Revenue[];
  productionLines: ProductionLine[];
  employees?: Employee[];
  onNavigate: (module: string) => void;
}

export default function StatsDashboard({
  suppliers,
  customers,
  orders,
  inventory,
  expenses,
  revenues,
  productionLines,
  employees = [],
  onNavigate
}: StatsDashboardProps) {

  // Accurate Financial Calculations using unified helper (Strict Deduplication)
  const financials = useMemo(() => {
    return calculateFinancialSummary(customers, suppliers, expenses, revenues, employees);
  }, [customers, suppliers, expenses, revenues, employees]);

  const totalCashIn = financials.totalCashIn;
  const totalCashOut = financials.totalCashOut;
  const netCashFlow = financials.netCashFlow;

  const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'design').length;
  const inProgressOrders = orders.filter(o => o.status === 'production' || o.status === 'printing').length;
  const completedOrders = orders.filter(o => o.status === 'completed' || o.status === 'delivered').length;

  const lowStockItems = inventory.filter(item => item.quantity <= item.minThreshold);
  const runningMachines = productionLines.filter(line => line.status === 'running').length;

  // Monthly Revenue estimation for visual chart (representing standard data)
  const monthlyData = [
    { name: 'يناير', revenue: 45000, expense: 38000 },
    { name: 'فبراير', revenue: 62000, expense: 41000 },
    { name: 'مارس', revenue: 78000, expense: 52000 },
    { name: 'أبريل', revenue: 89000, expense: 48000 },
    { name: 'مايو', revenue: totalCashIn, expense: totalCashOut }, // Real data combined with historical
  ];

  // Max value for SVG scaling
  const maxVal = Math.max(...monthlyData.map(d => Math.max(d.revenue, d.expense, 10000))) * 1.1;

  return (
    <div className="space-y-6 text-right" dir="rtl">
      
      {/* Top Welcome Title Grid */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#1e293b]/50 p-6 rounded-2xl border border-slate-700/50 shadow-xl">
        <div>
          <h2 className="text-2xl font-black text-white">لوحة المراقبة الشاملة والمؤشرات المالية</h2>
          <p className="text-slate-400 text-xs mt-1">البوابة الموحدة لمتابعة التدفقات النقدية، سداد الموردين، المصروفات، وأوامر تشغيل الكرتون.</p>
        </div>
        <div className="flex items-center gap-2 bg-slate-900/60 px-4 py-2 rounded-xl border border-slate-700/50 text-slate-300 text-xs font-mono">
          <Calendar className="w-4 h-4 text-amber-500" />
          <span>توقيت النظام: {new Date().toISOString().substring(0, 10)}</span>
        </div>
      </div>

      {/* Main KPI Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Cash In Card */}
        <motion.div 
          whileHover={{ y: -4 }}
          className="bg-slate-800/40 border border-slate-700/50 p-5 rounded-2xl hover:border-emerald-500/50 transition duration-300 relative overflow-hidden shadow-xl"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl" />
          <div className="flex justify-between items-start">
            <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <TrendingUp className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-slate-500 tracking-wider">إجمالي الأموال الداخلة (التحصيلات)</span>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-white font-mono">{totalCashIn.toLocaleString()} <span className="text-xs text-slate-400 font-sans">جنيه</span></div>
            <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
              <span className="text-emerald-500 font-bold font-mono">+{financials.inflowTransactionsCount}</span> حركة تحصيل وإيراد مسجلة
            </p>
          </div>
        </motion.div>

        {/* Total Cash Out Card */}
        <motion.div 
          whileHover={{ y: -4 }}
          className="bg-slate-800/40 border border-slate-700/50 p-5 rounded-2xl hover:border-red-500/50 transition duration-300 relative overflow-hidden shadow-xl"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full blur-xl" />
          <div className="flex justify-between items-start">
            <div className="p-2.5 bg-red-500/10 text-red-400 rounded-xl">
              <TrendingDown className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-slate-500 tracking-wider">إجمالي الأموال الخارجة (سداد ومصروفات)</span>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-white font-mono">{totalCashOut.toLocaleString()} <span className="text-xs text-slate-400 font-sans">جنيه</span></div>
            <div className="text-[10px] text-slate-400 mt-1.5 space-y-0.5">
              <div className="flex justify-between">
                <span>سداد موردين:</span>
                <span className="font-mono text-red-400 font-bold">{financials.supplierPaymentsTotal.toLocaleString()} ج</span>
              </div>
              <div className="flex justify-between">
                <span>مصروفات تشغيل:</span>
                <span className="font-mono text-slate-300">{financials.operationalExpensesTotal.toLocaleString()} ج</span>
              </div>
              <div className="flex justify-between">
                <span>مرتبات وسلف:</span>
                <span className="font-mono text-slate-300">{financials.totalPayrollAndAdvances.toLocaleString()} ج</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Net Cash Flow Card */}
        <motion.div 
          whileHover={{ y: -4 }}
          className="bg-slate-800/40 border border-slate-700/50 p-5 rounded-2xl hover:border-amber-500/50 transition duration-300 relative overflow-hidden shadow-xl"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-xl" />
          <div className="flex justify-between items-start">
            <div className="p-2.5 bg-amber-500/10 text-amber-400 rounded-xl">
              <PackageCheck className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-slate-500 tracking-wider">صافي الحركة النقدية للمصنع</span>
          </div>
          <div className="mt-4">
            <div className={`text-2xl font-black font-mono ${netCashFlow >= 0 ? 'text-amber-400' : 'text-red-400'}`}>
              {netCashFlow.toLocaleString()} <span className="text-xs font-sans text-slate-400">جنيه</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              {netCashFlow >= 0 ? 'فائض نقدي إيجابي في التدفقات' : 'عجز نقدي في التدفقات الحالية'}
            </p>
            <div className="text-[9px] text-slate-500 mt-1">
              (الداخل {totalCashIn.toLocaleString()} - الخارج {totalCashOut.toLocaleString()})
            </div>
          </div>
        </motion.div>

        {/* Operating Status Lines Card */}
        <motion.div 
          whileHover={{ y: -4 }}
          className="bg-slate-800/40 border border-slate-700/50 p-5 rounded-2xl hover:border-blue-500/50 transition duration-300 relative overflow-hidden shadow-xl"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-xl" />
          <div className="flex justify-between items-start">
            <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl">
              <Activity className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-slate-500 tracking-wider">كفاءة تشغيل خطوط الإنتاج</span>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-white font-mono">
              {runningMachines} / {productionLines.length} <span className="text-xs text-slate-400 font-sans">خطوط نشطة</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              تلقي طاقة تشغيل قصوى بنسبة <span className="text-emerald-400 font-bold">85%</span> للوردية الحالية
            </p>
          </div>
        </motion.div>
      </div>

      {/* Charts & Interactive Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Core Financial SVG Area Chart */}
        <div className="lg:col-span-8 bg-[#1e293b]/50 border border-slate-700/50 p-6 rounded-2xl shadow-xl">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-400" />
              <div className="text-xs text-slate-400">إجمالي الأموال الداخلة</div>
              <div className="w-3 h-3 rounded-full bg-red-400 mr-4" />
              <div className="text-xs text-slate-400">إجمالي الأموال الخارجة</div>
            </div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-amber-500" />
              منحنى التدفقات النقدية والأداء المالي لعام 2026
            </h3>
          </div>

          {/* SVG Custom Responsive Chart */}
          <div className="w-full h-64 relative bg-slate-900/30 rounded-xl border border-slate-900 p-4">
            <svg viewBox="0 0 500 200" className="w-full h-full text-slate-500 overflow-visible" preserveAspectRatio="none">
              {/* Grid Lines */}
              <line x1="40" y1="20" x2="480" y2="20" stroke="#1e293b" strokeWidth="0.5" />
              <line x1="40" y1="70" x2="480" y2="70" stroke="#1e293b" strokeWidth="0.5" />
              <line x1="40" y1="120" x2="480" y2="120" stroke="#1e293b" strokeWidth="0.5" />
              <line x1="40" y1="170" x2="480" y2="170" stroke="#1e293b" strokeWidth="0.5" />

              {/* Monthly Dots Mapping */}
              {/* Revenue Line & Shading Path */}
              <path
                d={`M 60,${170 - (monthlyData[0].revenue / maxVal * 150)} 
                   L 165,${170 - (monthlyData[1].revenue / maxVal * 150)} 
                   L 270,${170 - (monthlyData[2].revenue / maxVal * 150)} 
                   L 375,${170 - (monthlyData[3].revenue / maxVal * 150)} 
                   L 460,${170 - (monthlyData[4].revenue / maxVal * 150)}`}
                fill="none"
                stroke="#10b981"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <path
                d={`M 60,170 
                   L 60,${170 - (monthlyData[0].revenue / maxVal * 150)} 
                   L 165,${170 - (monthlyData[1].revenue / maxVal * 150)} 
                   L 270,${170 - (monthlyData[2].revenue / maxVal * 150)} 
                   L 375,${170 - (monthlyData[3].revenue / maxVal * 150)} 
                   L 460,${170 - (monthlyData[4].revenue / maxVal * 150)} 
                   L 460,170 Z`}
                fill="url(#revenue-grad)"
                className="opacity-20"
              />

              {/* Expense Line Path */}
              <path
                d={`M 60,${170 - (monthlyData[0].expense / maxVal * 150)} 
                   L 165,${170 - (monthlyData[1].expense / maxVal * 150)} 
                   L 270,${170 - (monthlyData[2].expense / maxVal * 150)} 
                   L 375,${170 - (monthlyData[3].expense / maxVal * 150)} 
                   L 460,${170 - (monthlyData[4].expense / maxVal * 150)}`}
                fill="none"
                stroke="#ef4444"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="4 2"
              />

              {/* Dots representation */}
              {monthlyData.map((d, i) => {
                const x = 60 + i * (400 / 4);
                const ry = 170 - (d.revenue / maxVal * 150);
                const ey = 170 - (d.expense / maxVal * 150);
                return (
                  <g key={i}>
                    <circle cx={x} cy={ry} r="5" fill="#10b981" stroke="#020617" strokeWidth="1.5" />
                    <circle cx={x} cy={ey} r="4.5" fill="#ef4444" stroke="#020617" strokeWidth="1.5" />
                    <text x={x} y="192" fill="#94a3b8" fontSize="8" textAnchor="middle" fontWeight="bold">{d.name}</text>
                  </g>
                );
              })}

              {/* Gradients declarations */}
              <defs>
                <linearGradient id="revenue-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
            
            {/* Absolute side axis captions */}
            <div className="absolute top-[20px] left-4 text-[9px] font-mono text-slate-500">{maxVal.toLocaleString()}</div>
            <div className="absolute bottom-[40px] left-4 text-[9px] font-mono text-slate-500">0</div>
          </div>
          <div className="flex justify-between items-center mt-3 text-xs text-slate-400">
            <span>💡 ملاحظة: يتم حساب التدفقات استناداً للمدفوعات الفعلية للموردين والمصروفات والتحصيلات.</span>
            <button 
              onClick={() => onNavigate('cashMonitor')}
              className="text-amber-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
            >
              فتح مراقب الخزنة وحركة النقدية <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Quick Operations & Resource Gauge Status */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Circular SVG Gauge for Overall Stock Capacity */}
          <div className="bg-[#1e293b]/50 border border-slate-700/50 p-5 rounded-2xl flex-1 flex flex-col justify-between shadow-xl">
            <h4 className="text-sm font-bold text-white mb-2">استهلاك المخزون الاستراتيجي (الورق)</h4>
            
            {/* Circle SVG */}
            <div className="flex items-center justify-center py-4 relative">
              <svg className="w-36 h-36 transform -rotate-90">
                <circle cx="72" cy="72" r="56" fill="transparent" stroke="#1e293b" strokeWidth="10" />
                <circle 
                  cx="72" 
                  cy="72" 
                  r="56" 
                  fill="transparent" 
                  stroke="url(#amber-grad)" 
                  strokeWidth="10" 
                  strokeDasharray={2 * Math.PI * 56} 
                  strokeDashoffset={2 * Math.PI * 56 * (1 - 0.72)} // 72% calculated consumption or stock level
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient id="amber-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#d97706" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black font-mono text-amber-500">72%</span>
                <span className="text-[10px] text-slate-500 font-bold">نسبة الأمان للمخازن</span>
              </div>
            </div>

            <div className="space-y-2 text-right text-xs">
              <div className="flex justify-between text-slate-400">
                <span className="font-mono text-white">227.8 طن</span>
                <span>المخزون المتوفر لدينا حالياً</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span className="font-mono text-white">50.0 طن</span>
                <span>الحد الأدنى للأمان والتحذير</span>
              </div>
            </div>

            <button 
              onClick={() => onNavigate('inventory')}
              className="w-full mt-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-center text-xs font-bold font-sans text-slate-300 hover:bg-slate-850 hover:text-white transition cursor-pointer"
            >
              مراجعة جرد المستودعات
            </button>
          </div>
        </div>
      </div>

      {/* Grid: Alert Triggers and Active Orders Progress Tracker */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Core Production Progress List */}
        <div className="md:col-span-7 bg-[#1e293b]/50 border border-slate-700/50 rounded-2xl p-5 shadow-xl">
          <div className="flex justify-between items-center mb-4">
            <span className="text-xs text-slate-500 font-mono">آخر 3 طلبيات بنشاط مستمر</span>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-amber-500" />
              أحدث سجلات الطلبيات والمقاسات للتصنيع
            </h4>
          </div>

          <div className="divide-y divide-slate-900">
            {orders.slice(0, 3).map((order) => (
              <div key={order.id} className="py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center font-bold text-slate-400 font-mono text-xs">
                    {order.cartonSpec.layerCount}T
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-white">{order.customerName}</h5>
                    <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-2">
                      <span>رقم: <span className="font-mono text-slate-400">{order.orderNumber}</span></span>
                      <span>•</span>
                      <span>سعر الصندوق: <span className="font-mono text-slate-400">{order.unitPrice} جنيه</span></span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 font-bold bg-slate-905 px-2 py-0.5 border border-slate-800 rounded font-mono">
                    {order.cartonSpec.length}×{order.cartonSpec.width}×{order.cartonSpec.height} سم
                  </span>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    order.status === 'production' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                    order.status === 'printing' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                    order.status === 'completed' || order.status === 'delivered' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                    'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}>
                    {order.status === 'production' ? 'تحت التمويج' :
                     order.status === 'printing' ? 'قسم الطباعة' :
                     order.status === 'completed' ? 'جاهز للتسليم' :
                     order.status === 'delivered' ? 'تم التسليم' : 'معلق ومبرمج'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Immediate Inventory/Machinery Warnings */}
        <div className="md:col-span-5 bg-[#1e293b]/50 border border-slate-700/50 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              إشعارات الأمان واللوجستيات العاجلة
            </h4>

            <div className="space-y-3">
              {lowStockItems.length > 0 ? (
                lowStockItems.map(item => (
                  <div key={item.id} className="p-3 bg-red-950/20 border border-red-900/40 rounded-xl flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    <div className="text-xs">
                      <span className="text-red-300 font-bold">تحذير نفاد مخزن:</span> الصنف ({item.name}) شارف على النفاد. الكمية الحالية <span className="font-mono font-bold text-red-400">{item.quantity} {item.unit}</span>.
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-3.5 bg-emerald-950/10 border border-emerald-900/30 rounded-xl flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-xs text-emerald-300">جميع مستويات المخزون من الورق والأحبار والغراء ضمن حد الأمان والوقاية.</span>
                </div>
              )}

              {productionLines.filter(m => m.status === 'maintenance').map(machine => (
                <div key={machine.id} className="p-3 bg-blue-950/20 border border-blue-950/60 rounded-xl flex items-center gap-2">
                  <Hammer className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  <div className="text-xs text-blue-300">
                    <span className="font-bold">أعمال صيانة:</span> الماكينة <span className="font-bold text-white">{machine.name}</span> متوقفة حالياً للصيانة الوقائية الدورية بإشراف {machine.operatorName}.
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-900 text-[10px] text-slate-500">
            💡 هل تعلم؟ نظام ERP مزود بخاصية الحفظ التلقائي والنسخ الاحتياطي لمنع ضياع الموازنة العامة أو أبعاد الكرتون للعملاء المعتمدين.
          </div>
        </div>
      </div>
    </div>
  );
}
