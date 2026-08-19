/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Package, UserCheck, Eye, EyeOff, Lock, Hammer, Factory } from 'lucide-react';
import { User, UserRole } from '../types';
import { companyProfile } from '../config/companyProfile';

interface SplashViewProps {
  onLogin: (user: User) => void;
  users: User[];
  profile?: any;
}

export default function SplashView({ onLogin, users = [], profile }: SplashViewProps) {
  const activeProfile = profile || companyProfile;
  const [selectedRole, setSelectedRole] = useState<UserRole>('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isAssembling, setIsAssembling] = useState(false);
  const [loginError, setLoginError] = useState('');

  const rolesConfig = [
    { id: 'admin', label: 'المدير العام (مسؤول النظام)', desc: 'قوة وصول كاملة لجميع الحسابات والعمليات', icon: Shield },
    { id: 'sales', label: 'مدير المبيعات والطلبيات', desc: 'إدارة العملاء والطلبات والتسعير وحسابات القبض', icon: Package },
    { id: 'production', label: 'مهندس قسم الإنتاج والتشغيل', desc: 'متابعة خطوط التمويج والمطابع وسجلات تشغيل اليوم', icon: Factory },
    { id: 'accountant', label: 'المحاسب المالي والمخازن', desc: 'سندات الصرف والقبض والمصروفات ومراقبة المخزون', icon: UserCheck },
  ];

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsAssembling(true);

    setTimeout(() => {
      // Find matching user from database
      const dbUser = (users || []).find(u => u.role === selectedRole);
      const expectedPassword = dbUser?.password !== undefined ? dbUser.password : '123';

      if (password === expectedPassword || (expectedPassword === '' && !password)) {
        const loggedUser: User = dbUser || {
          id: `usr-${selectedRole}`,
          username: selectedRole,
          password: expectedPassword,
          name: selectedRole === 'admin' ? (dbUser?.name || 'مدير النظام') : (rolesConfig.find(r => r.id === selectedRole)?.label.split(' ')[0] || 'مستخدم'),
          role: selectedRole,
          permissions: selectedRole === 'admin' ? ['all'] : [selectedRole]
        };
        onLogin(loggedUser);
      } else {
        setLoginError('كلمة المرور والرمز الذي أدخلته غير صحيح لهذا الحساب.');
        setIsAssembling(false);
      }
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 flex flex-col justify-between relative overflow-hidden font-sans select-none" dir="rtl">
      {/* Visual background accents */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-amber-500/10 blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/10 blur-[120px]" />

      {/* Brand Watermark / Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-20 pointer-events-none" />

      {/* Header with engineer name */}
      <header className="p-6 md:p-8 flex flex-col sm:flex-row justify-between items-center border-b border-slate-700/50 bg-[#1e293b]/50 backdrop-blur-md relative z-10 gap-4">
        <div className="flex items-center gap-3">
          {activeProfile.logo ? (
            <img 
              src={activeProfile.logo} 
              alt={activeProfile.name}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-xl object-cover border border-amber-500/30 shadow-lg shadow-amber-500/20"
            />
          ) : (
            <div className="p-2 bg-amber-500 text-slate-950 rounded-lg shadow-lg flex items-center justify-center">
              <Package className="w-8 h-8 font-bold animate-pulse" />
            </div>
          )}
          <div className="text-right">
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-white bg-gradient-to-l from-amber-400 to-amber-200 bg-clip-text text-transparent">
              {activeProfile.name}
            </h1>
            <p className="text-xs text-slate-400">نظام التخطيط وإدارة موارد المؤسسة ERP</p>
          </div>
        </div>
        
        {/* DESIGNER NAME PLACEMENT AS ENFORCED */}
        <div className="bg-slate-900/60 border border-slate-700/50 rounded-xl px-5 py-2 flex items-center gap-3 shadow-md">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
          <span className="text-slate-400 text-xs font-mono">المهندس المطوّر:</span>
          <span className="text-amber-300 font-bold font-sans text-sm tracking-wide">
            تصميم {activeProfile.designer}
          </span>
        </div>
      </header>

      {/* Main Login / Splash Section */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-8 relative z-10 max-w-5xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center w-full">
          
          {/* Animated Carton / Industrial Presentation */}
          <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-right space-y-6">
            <div className="relative w-48 h-48 sm:w-56 sm:h-56">
              {/* Box folding micro-animation */}
              <AnimatePresence mode="wait">
                {isAssembling ? (
                  <motion.div 
                    key="assembling"
                    initial={{ rotate: 0, scale: 0.8 }}
                    animate={{ rotate: 360, scale: 1.1 }}
                    exit={{ scale: 0.9 }}
                    transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                    className="absolute inset-0 flex items-center justify-center"
                  >
                    <svg viewBox="0 0 100 100" className="w-full h-full text-amber-500 opacity-80" stroke="currentColor" fill="none" strokeWidth="1.5">
                      <path d="M50,15 L85,32.5 L85,67.5 L50,85 L15,67.5 L15,32.5 Z" />
                      <path d="M50,15 L50,85" />
                      <line x1="15" y1="32.5" x2="50" y2="50" />
                      <line x1="85" y1="32.5" x2="50" y2="50" />
                      <path d="M15,67.5 L50,50 L85,67.5" strokeDasharray="3 3" />
                    </svg>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="idle"
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="absolute inset-0 flex items-center justify-center"
                  >
                    {/* Glowing outer circle */}
                    <div className="absolute inset-0 rounded-full border border-slate-800 border-dashed animate-spin [animation-duration:30s] pointer-events-none" />
                    <div className="absolute w-[80%] h-[80%] rounded-full bg-gradient-to-tr from-amber-500/20 to-blue-500/10 blur-xl pointer-events-none" />
                    
                    {/* Flat Vector Carton Box Assembly */}
                    <svg viewBox="0 0 120 120" className="w-full h-full text-amber-500 drop-shadow-[0_8px_24px_rgba(245,158,11,0.25)]" stroke="currentColor" fill="none" strokeWidth="1.5">
                      <motion.path 
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1.5, ease: "easeInOut" }}
                        d="M60 15 L105 37 L105 82 L60 105 L15 82 L15 37 Z" 
                      />
                      <motion.path 
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1.5, delay: 0.5, ease: "easeInOut" }}
                        d="M60 15 L60 105" 
                      />
                      <motion.path 
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1, delay: 1, ease: "easeInOut" }}
                        d="M15 37 L60 60 L105 37" 
                      />
                      <motion.path 
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.8, delay: 1.5, ease: "easeInOut" }}
                        d="M32 45 L32 72 M88 45 L88 72" 
                        strokeDasharray="2 2"
                      />
                    </svg>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="space-y-3">
              <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-3 py-1 rounded-full text-xs font-bold leading-none inline-block">
                الإصدار الفرعي v3.4.1 الذكي
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
                الحل التقني الشامل <br className="hidden sm:inline" />
                لإدارة مصانع الكرتون والعلب
              </h2>
              <p className="text-slate-400 text-sm sm:text-base max-w-md leading-relaxed">
                راقب بكر الورق الخام بمستودعاتك، وتتبع عمليات التمويج الآلي، وصمم مطابع فليكسو فوتوغرافية، وأصدر تقارير الأرباح والكفاءة من شاشة موحدة بنسبة أمان فائقة.
              </p>
            </div>

            {/* Industrial values widgets */}
            <div className="grid grid-cols-3 gap-4 w-full max-w-md pt-2">
              <div className="bg-[#1e293b]/50 border border-slate-700/50 p-3 rounded-xl text-center shadow-md">
                <div className="text-amber-400 font-bold font-mono text-lg">100%</div>
                <div className="text-xs text-slate-500 mt-1">آمن ودقيق</div>
              </div>
              <div className="bg-[#1e293b]/50 border border-slate-700/50 p-3 rounded-xl text-center shadow-md">
                <div className="text-blue-400 font-bold font-mono text-lg">RTL</div>
                <div className="text-xs text-slate-500 mt-1">عربي بالكامل</div>
              </div>
              <div className="bg-[#1e293b]/50 border border-slate-700/50 p-3 rounded-xl text-center shadow-md">
                <div className="text-emerald-400 font-bold font-mono text-lg">OFFLINE</div>
                <div className="text-xs text-slate-500 mt-1">حفظ تلقائي</div>
              </div>
            </div>
          </div>

          {/* Secure Login Panel Form */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 80 }}
              className="bg-[#1e293b]/50 border border-slate-700/55 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-md relative"
            >
              <div className="absolute top-4 left-4 text-xs font-mono text-slate-600 bg-slate-900/60 border border-slate-700/50 px-2.5 py-1 rounded">
                SECURE KEY: LOCK
              </div>

              <div className="text-right mb-6">
                <h3 className="text-xl font-bold text-white">تسجيل الدخول للنظام</h3>
                <p className="text-xs text-slate-400 mt-1">يرجى تحديد الوردية أو الدور الوظيفي للمتابعة</p>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                
                {/* Role Switcher */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-400 block pb-1">الدور الوظيفي وصلاحيات التشغيل:</label>
                  <div className="grid grid-cols-2 gap-2 text-right">
                    {rolesConfig.map((role) => {
                      const IconComp = role.icon;
                      const isSelected = selectedRole === role.id;
                      return (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => setSelectedRole(role.id as UserRole)}
                          className={`relative p-3 rounded-xl border text-left flex flex-col justify-between h-24 transition-all duration-300 ${
                            isSelected 
                              ? 'bg-amber-500/20 border-amber-500/80 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]' 
                              : 'bg-slate-900/40 border-slate-700/40 hover:border-slate-600 text-slate-300'
                          }`}
                        >
                          <div className="flex justify-between items-center w-full">
                            <IconComp className={`w-5 h-5 ${isSelected ? 'text-amber-400' : 'text-slate-500'}`} />
                            {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-200 mt-2 truncate w-full block">{role.label.split(' ')[0] + ' ' + (role.label.split(' ')[1] || '')}</div>
                            <div className="text-[9px] text-slate-500 truncate mt-0.5">{role.desc.substring(0, 30)}...</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Password field */}
                <div className="space-y-2 pt-2">
                  <label className="text-xs font-bold text-slate-400 block">رمز المرور المعتمد للدخول:</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 pointer-events-none">
                      <Lock className="w-4 h-4" />
                    </span>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="كلمة المرور الافتراضية الأولية هي: 123"
                      className="w-full bg-slate-900/60 border border-slate-700/50 pr-10 pl-10 py-3 rounded-xl text-left font-mono text-sm tracking-widest text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500 hover:text-slate-300 transition"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 text-right">
                    💡 تلميحة للمستخدم: استخدم الرمز الافتراضي <span className="font-mono text-amber-500">123</span> لأول مرة، ويمكنك تغييره وإضافة حسابات مخصصة بكلمة مرور خاصة من داخل النظام.
                  </p>
                </div>

                {loginError && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    className="p-3 bg-red-950/40 border border-red-800 text-red-200 rounded-lg text-xs leading-relaxed text-right font-medium"
                  >
                    ⚠️ {loginError}
                  </motion.div>
                )}

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isAssembling}
                  className="w-full bg-gradient-to-l from-amber-500 to-amber-600 font-bold text-slate-950 py-3.5 rounded-xl cursor-pointer hover:from-amber-400 hover:to-amber-500 transition duration-300 flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 disabled:opacity-50 text-center"
                >
                  {isAssembling ? (
                    <>
                      <div className="w-4 h-4 rounded-full border-2 border-slate-950 border-t-transparent animate-spin" />
                      <span>جاري مطابقة الرمز وتحميل قواعد البيانات...</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-5 h-5 font-bold" />
                      <span>دخول آمن لنظام المصنع</span>
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        </div>
      </main>

      {/* Footer detailing project authorship credits */}
      <footer className="p-4 border-t border-slate-700/50 bg-[#1e293b]/70 text-center text-xs text-slate-400 relative z-10 font-mono">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          <div>© ٢٠٢٦ نظام ERP لإدارة {companyProfile.name}. جميع الحقوق الفنية محفوظة.</div>
          <div className="text-amber-500 font-semibold">
            تم التصميم بواسطة المهندس عبدالله الحبال
          </div>
        </div>
      </footer>
    </div>
  );
}
