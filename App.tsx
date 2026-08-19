/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import SplashView from './components/SplashView';
import FirstRunSetup from './components/FirstRunSetup';
import { companyProfile, getCompanyProfile } from './config/companyProfile';
import StatsDashboard from './components/StatsDashboard';
import SupplierModule from './components/SupplierModule';
import CustomerModule from './components/CustomerModule';
import OrderModule from './components/OrderModule';
import PrintingModule from './components/PrintingModule';
import ProductionModule from './components/ProductionModule';
import FinancialModule from './components/FinancialModule';
import InventoryModule from './components/InventoryModule';
import TrackingModule from './components/TrackingModule';
import ReportsModule from './components/ReportsModule';
import BackupSystem from './components/BackupSystem';
import WorkersModule from './components/WorkersModule';
import SecurityModule from './components/SecurityModule';
import PricingModule from './components/PricingModule';
import SystemSettingsModule from './components/SystemSettingsModule';
import LeadsModule from './components/LeadsModule';
import SmartEntryModule from './components/SmartEntryModule';
import CashMonitorModule from './components/CashMonitorModule';

import { 
  Supplier, Customer, Order, ClichePlate, ProductionLine, 
  Expense, Revenue, InventoryItem, ManufacturingProgress, 
  OperationalLog, ERPBackup, User,
  Employee, ZincPlate, PrintingPress, Lead
} from './types';

import { 
  Briefcase, Activity, Factory, Palette, Landmark, Package, 
  FileSpreadsheet, Database, Compass, Users, CheckCircle2, RotateCcw, HelpCircle, HardDrive,
  Lock, Calculator, Settings, Sparkles, Target, Scale
} from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeModule, setActiveModule] = useState<string>('dashboard');

  // Load cached data from localstorage synchronously to avoid blank space and load instantly
  const getCachedValue = (key: string, fallback: any) => {
    try {
      const raw = localStorage.getItem('erp_database_state_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed[key] !== undefined) {
          return parsed[key];
        }
      }
    } catch (e) {
      console.error('Error fetching cache for:', key, e);
    }
    return fallback;
  };

  // Master ERP state
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => getCachedValue('suppliers', []));
  const [customers, setCustomers] = useState<Customer[]>(() => getCachedValue('customers', []));
  const [orders, setOrders] = useState<Order[]>(() => getCachedValue('orders', []));
  const [clichePlates, setClichePlates] = useState<ClichePlate[]>(() => getCachedValue('clichePlates', []));
  const [productionLines, setProductionLines] = useState<ProductionLine[]>(() => getCachedValue('productionLines', []));
  const [expenses, setExpenses] = useState<Expense[]>(() => getCachedValue('expenses', []));
  const [revenues, setRevenues] = useState<Revenue[]>(() => getCachedValue('revenues', []));
  const [inventory, setInventory] = useState<InventoryItem[]>(() => getCachedValue('inventory', []));
  const [progressTracker, setProgressTracker] = useState<ManufacturingProgress[]>(() => getCachedValue('progressTracker', []));
  const [logsList, setLogsList] = useState<OperationalLog[]>(() => getCachedValue('logsList', []));
  const [backupsList, setBackupsList] = useState<ERPBackup[]>(() => getCachedValue('backupsList', []));

  // Enterprise Extensions states
  const [employees, setEmployees] = useState<Employee[]>(() => getCachedValue('employees', []));
  const [zincPlates, setZincPlates] = useState<ZincPlate[]>(() => getCachedValue('zincPlates', []));
  const [printingPresses, setPrintingPresses] = useState<PrintingPress[]>(() => getCachedValue('printingPresses', []));
  const [expenseCategories, setExpenseCategories] = useState<string[]>(() => getCachedValue('expenseCategories', []));
  const [usersList, setUsersList] = useState<User[]>(() => getCachedValue('users', []));
  const [settings, setSettings] = useState<any>(() => getCachedValue('settings', null));
  const [leads, setLeads] = useState<Lead[]>(() => getCachedValue('leads', []));

  // Sync state loaded indicator
  const [isDataLoaded, setIsDataLoaded] = useState(() => {
    try {
      return !!localStorage.getItem('erp_database_state_v1');
    } catch {
      return false;
    }
  });

  const [isDataRefreshing, setIsDataRefreshing] = useState(false);

  // Fetch all database records from Express API
  const fetchAllData = async () => {
    try {
      const r = await fetch('/api/erp/database');
      const data = await r.json();
      
      // Update local storage so we preserve it
      localStorage.setItem('erp_database_state_v1', JSON.stringify(data));

      setSuppliers(data.suppliers || []);
      setCustomers(data.customers || []);
      setOrders(data.orders || []);
      setClichePlates(data.clichePlates || []);
      setProductionLines(data.productionLines || []);
      setExpenses(data.expenses || []);
      setRevenues(data.revenues || []);
      setInventory(data.inventory || []);
      setProgressTracker(data.progressTracker || []);
      setLogsList(data.logsList || []);
      setBackupsList(data.backupsList || []);

      // Load enterprise states
      setEmployees(data.employees || []);
      setZincPlates(data.zincPlates || []);
      setPrintingPresses(data.printingPresses || []);
      setExpenseCategories(data.expenseCategories || []);
      setUsersList(data.users || []);
      setSettings(data.settings || null);
      setLeads(data.leads || []);

      setIsDataLoaded(true);
    } catch (err) {
      console.error('Error fetching ERP DB state:', err);
    }
  };

  useEffect(() => {
    const syncLocalToDatabase = async () => {
      try {
        const raw = localStorage.getItem('erp_database_state_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          // Post the complete cached data back to the server with a restore flag.
          // This restores the server's filesystem if the server restarted,
          // but avoids overwriting if the server has newer data.
          const response = await fetch('/api/erp/database', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...parsed,
              isStartupRestore: true
            })
          });
          if (response.ok) {
            const resData = await response.json();
            if (resData.dbValue) {
              localStorage.setItem('erp_database_state_v1', JSON.stringify(resData.dbValue));
            }
          }
        }
      } catch (err) {
        console.error('Failed to sync local data back to newly spun container', err);
      }
      
      // Fetch latest updates if any
      await fetchAllData();
    };

    syncLocalToDatabase();
  }, []);

  const triggerManualRefresh = async () => {
    setIsDataRefreshing(true);
    await fetchAllData();
    setIsDataRefreshing(false);
  };

  // Post update utility
  const saveStateToDatabase = async (updatedFields: Record<string, any>) => {
    try {
      // 1. Get finalized lists as bases
      let baseCustomers = [...(updatedFields.customers !== undefined ? updatedFields.customers : customers)];
      let baseSuppliers = [...(updatedFields.suppliers !== undefined ? updatedFields.suppliers : suppliers)];
      let baseRevenues = [...(updatedFields.revenues !== undefined ? updatedFields.revenues : revenues)];
      let baseExpenses = [...(updatedFields.expenses !== undefined ? updatedFields.expenses : expenses)];

      // A. Bidirectional sync: if revenues updated (e.g., deleted), sync to customers
      if (updatedFields.revenues !== undefined) {
        const remainingPayIds = new Set(updatedFields.revenues.map((r: any) => r.id));
        baseCustomers = baseCustomers.map((cust) => {
          if (cust.paymentsList) {
            const originalLength = cust.paymentsList.length;
            const filtered = cust.paymentsList.filter((pay) => !pay.id.startsWith('pay-') || remainingPayIds.has(pay.id));
            if (filtered.length !== originalLength) {
              const totalPaid = filtered.reduce((sum, p) => sum + p.amount, 0);
              const totalRequired = cust.totalRequired !== undefined ? cust.totalRequired : cust.balance + cust.paymentsList.reduce((sum, p) => sum + p.amount, 0);
              return {
                ...cust,
                paymentsList: filtered,
                balance: totalRequired - totalPaid
              };
            }
          }
          return cust;
        });
      }

      // B. Bidirectional sync: if expenses updated (e.g., deleted), sync to suppliers
      if (updatedFields.expenses !== undefined) {
        const remainingPayIds = new Set(updatedFields.expenses.map((e: any) => e.id));
        baseSuppliers = baseSuppliers.map((sup) => {
          if (sup.paymentsList) {
            const originalLength = sup.paymentsList.length;
            const filtered = sup.paymentsList.filter((pay) => !pay.id.startsWith('pay-') || remainingPayIds.has(pay.id));
            if (filtered.length !== originalLength) {
              const totalPaid = filtered.reduce((sum, p) => sum + p.amount, 0);
              const totalRequired = sup.totalRequired !== undefined ? sup.totalRequired : sup.balance + sup.paymentsList.reduce((sum, p) => sum + p.amount, 0);
              return {
                ...sup,
                paymentsList: filtered,
                balance: totalRequired - totalPaid
              };
            }
          }
          return sup;
        });
      }

      // C. Forward sync: Get all customer payments as revenues
      const customerRevs: Revenue[] = [];
      baseCustomers.forEach((cust) => {
        if (cust.paymentsList) {
          cust.paymentsList.forEach((pay) => {
            customerRevs.push({
              id: pay.id,
              date: pay.date,
              customerId: cust.id,
              customerName: cust.name,
              amount: pay.amount,
              paymentMethod: pay.paymentMethod,
              notes: pay.notes || `دفعة مسددة من العميل (${cust.name})`
            });
          });
        }
      });

      // D. Forward sync: Get all supplier payments as expenses
      const supplierExps: Expense[] = [];
      baseSuppliers.forEach((sup) => {
        if (sup.paymentsList) {
          sup.paymentsList.forEach((pay) => {
            supplierExps.push({
              id: pay.id,
              date: pay.date,
              category: 'raw_materials',
              amount: pay.amount,
              paidTo: sup.name,
              notes: pay.notes || `دفعة مسددة للمورد (${sup.name})`,
              paymentMethod: pay.paymentMethod
            });
          });
        }
      });

      const syncedRevenues = [...baseRevenues.filter((r) => !r.id.startsWith('pay-')), ...customerRevs];
      const syncedExpenses = [...baseExpenses.filter((e) => !e.id.startsWith('pay-')), ...supplierExps];

      // Update local state hooks immediately
      setCustomers(baseCustomers);
      setSuppliers(baseSuppliers);
      setRevenues(syncedRevenues);
      setExpenses(syncedExpenses);
      
      if (updatedFields.orders !== undefined) setOrders(updatedFields.orders);
      if (updatedFields.clichePlates !== undefined) setClichePlates(updatedFields.clichePlates);
      if (updatedFields.productionLines !== undefined) setProductionLines(updatedFields.productionLines);
      if (updatedFields.inventory !== undefined) setInventory(updatedFields.inventory);
      if (updatedFields.progressTracker !== undefined) setProgressTracker(updatedFields.progressTracker);
      if (updatedFields.logsList !== undefined) setLogsList(updatedFields.logsList);
      if (updatedFields.backupsList !== undefined) setBackupsList(updatedFields.backupsList);
      if (updatedFields.employees !== undefined) setEmployees(updatedFields.employees);
      if (updatedFields.zincPlates !== undefined) setZincPlates(updatedFields.zincPlates);
      if (updatedFields.printingPresses !== undefined) setPrintingPresses(updatedFields.printingPresses);
      if (updatedFields.expenseCategories !== undefined) setExpenseCategories(updatedFields.expenseCategories);
      if (updatedFields.users !== undefined) setUsersList(updatedFields.users);
      if (updatedFields.settings !== undefined) setSettings(updatedFields.settings);
      if (updatedFields.leads !== undefined) setLeads(updatedFields.leads);
   
      // Consolidate complete parameters snapshot
      const fullSnapshot = {
        suppliers: baseSuppliers,
        customers: baseCustomers,
        orders: updatedFields.orders !== undefined ? updatedFields.orders : orders,
        clichePlates: updatedFields.clichePlates !== undefined ? updatedFields.clichePlates : clichePlates,
        productionLines: updatedFields.productionLines !== undefined ? updatedFields.productionLines : productionLines,
        expenses: syncedExpenses,
        revenues: syncedRevenues,
        inventory: updatedFields.inventory !== undefined ? updatedFields.inventory : inventory,
        progressTracker: updatedFields.progressTracker !== undefined ? updatedFields.progressTracker : progressTracker,
        logsList: updatedFields.logsList !== undefined ? updatedFields.logsList : logsList,
        backupsList: updatedFields.backupsList !== undefined ? updatedFields.backupsList : backupsList,
        employees: updatedFields.employees !== undefined ? updatedFields.employees : employees,
        zincPlates: updatedFields.zincPlates !== undefined ? updatedFields.zincPlates : zincPlates,
        printingPresses: updatedFields.printingPresses !== undefined ? updatedFields.printingPresses : printingPresses,
        expenseCategories: updatedFields.expenseCategories !== undefined ? updatedFields.expenseCategories : expenseCategories,
        users: updatedFields.users !== undefined ? updatedFields.users : usersList,
        settings: updatedFields.settings !== undefined ? updatedFields.settings : settings,
        leads: updatedFields.leads !== undefined ? updatedFields.leads : leads
      };

      // Instantly cache in localStorage so that we survive any browser closing or crash
      localStorage.setItem('erp_database_state_v1', JSON.stringify(fullSnapshot));

      const response = await fetch('/api/erp/database', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fullSnapshot)
      });
      if (response.ok) {
        // Refresh local memory states
        fetchAllData();
      }
    } catch(err) {
      console.error('Failed saving data states:', err);
    }
  };

  // Create back snapshot
  const triggerManualBackup = async () => {
    try {
      const r = await fetch('/api/erp/backup', { method: 'POST' });
      if (r.ok) fetchAllData();
    } catch(err) {
      console.error(err);
    }
  };

  // Restore snapshot
  const triggerRestorePoints = async (id: string) => {
    try {
      const r = await fetch(`/api/erp/restore/${id}`, { method: 'POST' });
      if (r.ok) fetchAllData();
    } catch(err) {
      console.error(err);
    }
  };

  // Reset entire ERP state to clean operational slate
  const triggerResetEntirely = async (password: string) => {
    try {
      const r = await fetch('/api/erp/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password,
          username: user?.username || 'admin'
        })
      });
      const result = await r.json();
      if (r.ok && result.status === 'success') {
        try {
          localStorage.removeItem('erp_treasury_opening_balance');
        } catch (e) {
          console.error(e);
        }
        await fetchAllData();
        return { success: true, message: result.message || 'تم مسح البيانات التشغيلية وبدء النظام بسجلات نظيفة بنجاح.' };
      } else {
        return { success: false, message: result.error || 'فشلت عملية مسح البيانات التشغيلية.' };
      }
    } catch (err: any) {
      console.error('Error during operational reset:', err);
      return { success: false, message: err.message || 'تعذر الاتصال بالسيرفر لإتمام العملية.' };
    }
  };

  // Import JSON spreadsheet
  const triggerImportData = async (importObj: any) => {
    try {
      const r = await fetch('/api/erp/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(importObj)
      });
      if (r.ok) fetchAllData();
    } catch(err) {
      console.error(err);
    }
  };

  const getExportDataObj = () => {
    return {
      suppliers,
      customers,
      orders,
      clichePlates,
      productionLines,
      expenses,
      revenues,
      inventory,
      progressTracker,
      logsList,
      employees,
      zincPlates,
      printingPresses,
      expenseCategories
    };
  };

  const currentProfile = getCompanyProfile(settings);

  // If first-run initialization is needed for a new factory tenant
  if (isDataLoaded && settings && settings.isInitialized === false) {
    return (
      <FirstRunSetup 
        onComplete={(newDb) => {
          localStorage.setItem('erp_database_state_v1', JSON.stringify(newDb));
          setSuppliers(newDb.suppliers || []);
          setCustomers(newDb.customers || []);
          setOrders(newDb.orders || []);
          setClichePlates(newDb.clichePlates || []);
          setProductionLines(newDb.productionLines || []);
          setExpenses(newDb.expenses || []);
          setRevenues(newDb.revenues || []);
          setInventory(newDb.inventory || []);
          setProgressTracker(newDb.progressTracker || []);
          setLogsList(newDb.logsList || []);
          setBackupsList(newDb.backupsList || []);
          setEmployees(newDb.employees || []);
          setZincPlates(newDb.zincPlates || []);
          setPrintingPresses(newDb.printingPresses || []);
          setExpenseCategories(newDb.expenseCategories || []);
          setUsersList(newDb.users || []);
          setSettings(newDb.settings || null);
          setLeads(newDb.leads || []);
        }} 
      />
    );
  }

  // If user hasn't authenticated yet, show splash login screen
  if (!user) {
    return (
      <SplashView 
        onLogin={(loggedUser) => setUser(loggedUser)} 
        users={usersList}
        profile={currentProfile}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 flex flex-col md:flex-row font-sans" dir="rtl">
      
      {/* Sidebar navigation */}
      <aside className="w-full md:w-72 bg-[#1e293b] border-l border-slate-700/50 flex flex-col justify-between p-6 shrink-0 z-10">
        
        <div>
          {/* Logo brand */}
          <div className="flex items-center gap-3 mb-8 text-right">
            {currentProfile.logo ? (
              <img 
                src={currentProfile.logo} 
                alt={currentProfile.name}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-2xl object-cover border border-amber-500/30 shadow-lg shadow-amber-500/20"
              />
            ) : (
              <div className="bg-amber-500 text-slate-950 p-2.5 rounded-2xl flex items-center justify-center font-extrabold shadow-lg shadow-amber-500/20">
                <Factory className="w-6 h-6" />
              </div>
            )}
            <div>
              <h1 className="text-sm font-black text-white leading-none tracking-wide">{currentProfile.name}</h1>
              <span className="text-[10px] text-amber-500 font-bold block mt-1 tracking-widest font-mono">ERP SYSTEM • ENTERPRISE</span>
            </div>
          </div>

          {/* Supervisor Identity card */}
          <div className="bg-slate-900/40 border border-slate-700/30 p-3.5 rounded-xl text-right space-y-2 mb-6">
            <div className="space-y-1">
              <div className="text-sm font-bold text-white">{user.name}</div>
              <div className="text-[10px] text-amber-400 font-medium">{user.role === 'admin' ? '⚜️ مدير النظام وصاحب الصلاحيات المطلقة' : '⚙️ مشرف الجودة والإنتاج والمطبعة'}</div>
            </div>

            {/* Sync & Refresh Trigger Button */}
            <button
              onClick={triggerManualRefresh}
              disabled={isDataRefreshing}
              className="w-full mt-2 py-1.5 px-3 bg-amber-500/10 hover:bg-amber-500/20 active:bg-amber-500/30 disabled:opacity-50 text-[10px] font-bold text-amber-500 hover:text-white rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-[#f59e0b2a]"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isDataRefreshing ? 'animate-spin' : ''}`} />
              <span>{isDataRefreshing ? 'جاري تحديث البيانات...' : 'تحديث يدوي ومزامنة الخادم'}</span>
            </button>
          </div>

          {/* Sidebar Menu options */}
          <nav className="space-y-1.5 text-right">
            
            {/* 1. Dashboard link */}
            <button
              onClick={() => setActiveModule('dashboard')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'dashboard' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Compass className={`w-4 h-4 shrink-0 ${activeModule === 'dashboard' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>لوحة القيادة والمؤشرات العامة</span>
            </button>

            {/* 2. Smart Entry module link */}
            <button
              onClick={() => setActiveModule('smartEntry')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'smartEntry' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-amber-400/90 hover:text-amber-300 hover:bg-amber-500/10'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0 text-amber-400 animate-pulse" />
              <span>الإدخال الذكي</span>
            </button>

            {/* 3. Carton Pricing System */}
            <button
              onClick={() => setActiveModule('pricing')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'pricing' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Calculator className={`w-4 h-4 shrink-0 ${activeModule === 'pricing' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>نظام تسعير الكرتون والمقايسات</span>
            </button>

            {/* 4. Customers link */}
            <button
              onClick={() => setActiveModule('customers')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'customers' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Users className={`w-4 h-4 shrink-0 ${activeModule === 'customers' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>العملاء</span>
            </button>

            {/* 5. Suppliers */}
            <button
              onClick={() => setActiveModule('suppliers')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'suppliers' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Briefcase className={`w-4 h-4 shrink-0 ${activeModule === 'suppliers' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>الموردين وبكر الورق المشترى</span>
            </button>

            {/* 6. Workers ledger */}
            <button
              onClick={() => setActiveModule('workers')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'workers' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Users className={`w-4 h-4 shrink-0 ${activeModule === 'workers' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>جدول المرتبات وعمال خطوط الإنتاج</span>
            </button>

            {/* 7. General Expenses */}
            <button
              onClick={() => setActiveModule('financial')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'financial' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Landmark className={`w-4 h-4 shrink-0 ${activeModule === 'financial' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>المصروفات</span>
            </button>

            {/* 7.1 Cash Monitor */}
            <button
              onClick={() => setActiveModule('cashMonitor')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'cashMonitor' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Scale className={`w-4 h-4 shrink-0 ${activeModule === 'cashMonitor' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>مراقب الخزنة</span>
            </button>

            {/* Subtle Group Divider */}
            <div className="pt-2 my-2 border-t border-slate-700/40"></div>

            {/* 8. Orders and calculator */}
            <button
              onClick={() => setActiveModule('orders')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'orders' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <FileSpreadsheet className={`w-4 h-4 shrink-0 ${activeModule === 'orders' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>المبيعات ومولد طلبيات الكرتون</span>
            </button>

            {/* 9. CRM Leads link */}
            <button
              onClick={() => setActiveModule('leads')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'leads' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Target className={`w-4 h-4 shrink-0 ${activeModule === 'leads' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>إدارة العملاء المحتملين (CRM Leads)</span>
            </button>

            {/* 10. Printing cliché plates */}
            <button
              onClick={() => setActiveModule('printing')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'printing' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Palette className={`w-4 h-4 shrink-0 ${activeModule === 'printing' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>الأكليشيهات وأحبار الفليكسو</span>
            </button>

            {/* 11. Production lines */}
            <button
              onClick={() => setActiveModule('production')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'production' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Factory className={`w-4 h-4 shrink-0 ${activeModule === 'production' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>خطوط التجميع والماكينات</span>
            </button>

            {/* 12. Tracking floors */}
            <button
              onClick={() => setActiveModule('tracking')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'tracking' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Activity className={`w-4 h-4 shrink-0 ${activeModule === 'tracking' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>متابعة حالة مراحل التصنيع جودة</span>
            </button>

            {/* 13. Stock and chemical items */}
            <button
              onClick={() => setActiveModule('inventory')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'inventory' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Package className={`w-4 h-4 shrink-0 ${activeModule === 'inventory' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>المستودعات وحجم رصيد المخزن</span>
            </button>

            {/* Subtle Group Divider */}
            <div className="pt-2 my-2 border-t border-slate-700/40"></div>

            {/* 14. Daily logs logs */}
            <button
              onClick={() => setActiveModule('reports')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'reports' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <FileSpreadsheet className={`w-4 h-4 shrink-0 ${activeModule === 'reports' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>تقارير كفاءة الوردية والإنتاج اليومي</span>
            </button>

            {/* 15. Backups systems */}
            <button
              onClick={() => setActiveModule('backups')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'backups' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Database className={`w-4 h-4 shrink-0 ${activeModule === 'backups' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>النسخ والنسخ الاحتياطي للأرشيف</span>
            </button>

            {/* 16. System Settings */}
            <button
              onClick={() => setActiveModule('settings')}
              className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                activeModule === 'settings' ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm' : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Settings className={`w-4 h-4 shrink-0 ${activeModule === 'settings' ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>إعدادات المصنع والسياسات</span>
            </button>

            {/* 17. Users and Security settings */}
            {user.role === 'admin' && (
              <button
                onClick={() => setActiveModule('security')}
                className={`w-full py-2.5 px-3.5 rounded-xl text-[13px] font-bold transition-all flex items-center gap-3 justify-start cursor-pointer border-r-4 ${
                  activeModule === 'security'
                    ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-extrabold shadow-sm'
                    : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Lock className={`w-4 h-4 shrink-0 ${activeModule === 'security' ? 'text-amber-400' : 'text-amber-500'}`} />
                <span className="text-amber-400">إشراف الحسابات وكلمات المرور</span>
              </button>
            )}

          </nav>
        </div>

        {/* Brand credit displaying signature "تصميم مهندس عبدالله الحبال" */}
        <div className="pt-4 border-t border-slate-700/50">
          <div className="text-[11px] font-bold text-amber-500 border-r-2 border-amber-500 pr-2">
            تم التصميم بواسطة م. عبدالله الحبال
          </div>
        </div>

      </aside>

      {/* Main viewport block */}
      <main className="flex-1 bg-[#0f172a] p-6 md:p-10 overflow-y-auto space-y-8">
        
        {/* Dynamic renders active tab module */}
        <div>
          {activeModule === 'dashboard' && (
            <StatsDashboard 
              suppliers={suppliers}
              customers={customers}
              employees={employees}
              orders={orders}
              inventory={inventory}
              expenses={expenses}
              revenues={revenues}
              productionLines={productionLines}
              onNavigate={(mod) => setActiveModule(mod)}
            />
          )}

          {activeModule === 'suppliers' && (
            <SupplierModule 
              suppliers={suppliers} 
              onSave={(newSuppliers) => saveStateToDatabase({ suppliers: newSuppliers })}
              userRole={user.role}
            />
          )}

          {activeModule === 'customers' && (
            <CustomerModule 
              customers={customers}
              onSave={(newCustomers) => saveStateToDatabase({ customers: newCustomers })}
              userRole={user.role}
            />
          )}

          {activeModule === 'orders' && (
            <OrderModule 
              orders={orders}
              customers={customers}
              onSave={(newOrders) => saveStateToDatabase({ orders: newOrders })}
              userRole={user.role}
            />
          )}

          {activeModule === 'pricing' && (
            <PricingModule 
              userRole={user.role}
              settings={settings}
            />
          )}

          {activeModule === 'printing' && (
            <PrintingModule 
              cliches={clichePlates}
              zincPlates={zincPlates}
              printingPresses={printingPresses}
              customers={customers}
              inventory={inventory}
              onSaveCliches={(newCliches) => saveStateToDatabase({ clichePlates: newCliches })}
              onSaveZincPlates={(newZincs) => saveStateToDatabase({ zincPlates: newZincs })}
              onSavePrintingPresses={(newPresses) => saveStateToDatabase({ printingPresses: newPresses })}
              userRole={user.role}
            />
          )}

          {activeModule === 'production' && (
            <ProductionModule 
              productionLines={productionLines}
              orders={orders}
              onSave={(newLines) => saveStateToDatabase({ productionLines: newLines })}
              userRole={user.role}
            />
          )}

          {activeModule === 'financial' && (
            <FinancialModule 
              expenses={expenses}
              revenues={revenues}
              customers={customers}
              expenseCategories={expenseCategories}
              onSaveExpenses={(newExpenses) => saveStateToDatabase({ expenses: newExpenses })}
              onSaveRevenues={(newRevs) => saveStateToDatabase({ revenues: newRevs })}
              onSaveExpenseCategories={(newCats) => saveStateToDatabase({ expenseCategories: newCats })}
              userRole={user.role}
            />
          )}

          {activeModule === 'cashMonitor' && (
            <CashMonitorModule 
              customers={customers}
              suppliers={suppliers}
              employees={employees}
              expenses={expenses}
              revenues={revenues}
              userRole={user.role}
              onNavigate={(mod) => setActiveModule(mod)}
            />
          )}

          {activeModule === 'workers' && (
            <WorkersModule 
              employees={employees}
              expenses={expenses}
              onSaveEmployees={(newEmployees) => saveStateToDatabase({ employees: newEmployees })}
              onSaveExpenses={(newExpenses) => saveStateToDatabase({ expenses: newExpenses })}
              onSaveEmployeesAndExpenses={(newEmployees, newExpenses) => saveStateToDatabase({ employees: newEmployees, expenses: newExpenses })}
              userRole={user.role}
            />
          )}

          {activeModule === 'inventory' && (
            <InventoryModule 
              inventory={inventory}
              suppliers={suppliers}
              onSave={(newInv) => saveStateToDatabase({ inventory: newInv })}
              userRole={user.role}
            />
          )}

          {activeModule === 'tracking' && (
            <TrackingModule 
              progressList={progressTracker}
              orders={orders}
              onSave={(newProgress) => saveStateToDatabase({ progressTracker: newProgress })}
              userRole={user.role}
            />
          )}

          {activeModule === 'reports' && (
            <ReportsModule 
              logs={logsList}
              onSave={(newLogs) => saveStateToDatabase({ logsList: newLogs })}
              userRole={user.role}
            />
          )}

          {activeModule === 'backups' && (
            <BackupSystem 
              backups={backupsList}
              onTriggerBackup={triggerManualBackup}
              onTriggerRestore={triggerRestorePoints}
              onTriggerReset={triggerResetEntirely}
              onImportData={triggerImportData}
              exportData={getExportDataObj}
              userRole={user.role}
            />
          )}

          {activeModule === 'settings' && (
            <SystemSettingsModule 
              userRole={user.role}
              settings={settings}
              onSave={(updatedSettings) => saveStateToDatabase({ settings: updatedSettings })}
            />
          )}

          {activeModule === 'leads' && (
            <LeadsModule 
              leads={leads}
              customers={customers}
              onSaveLeads={(newLeads) => saveStateToDatabase({ leads: newLeads })}
              onSaveCustomers={(newCustomers) => saveStateToDatabase({ customers: newCustomers })}
              userRole={user.role}
              onNavigate={(mod) => setActiveModule(mod)}
            />
          )}

          {activeModule === 'smartEntry' && (
            <SmartEntryModule 
              customers={customers}
              suppliers={suppliers}
              employees={employees}
              expenses={expenses}
              expenseCategories={expenseCategories}
              onSaveCustomers={(newCustomers) => saveStateToDatabase({ customers: newCustomers })}
              onSaveSuppliers={(newSuppliers) => saveStateToDatabase({ suppliers: newSuppliers })}
              onSaveEmployees={(newEmployees) => saveStateToDatabase({ employees: newEmployees })}
              onSaveExpenses={(newExpenses) => saveStateToDatabase({ expenses: newExpenses })}
              userRole={user.role}
            />
          )}

          {activeModule === 'security' && user.role === 'admin' && (
            <SecurityModule 
              users={usersList}
              onSaveUsers={(updatedUsers) => saveStateToDatabase({ users: updatedUsers })}
              currentUser={user}
            />
          )}
        </div>

      </main>
    </div>
  );
}
