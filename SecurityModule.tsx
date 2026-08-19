/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { Shield, Key, UserCheck, Plus, Trash, HelpCircle, Save, Lock, Edit } from 'lucide-react';

interface SecurityModuleProps {
  users: User[];
  onSaveUsers: (updatedUsers: User[]) => void;
  currentUser: User;
}

export default function SecurityModule({ users = [], onSaveUsers, currentUser }: SecurityModuleProps) {
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('sales');

  // New user form state
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('sales');

  const startEdit = (user: User) => {
    setEditingUserId(user.id);
    setEditName(user.name);
    setEditPassword(user.password || '123');
    setEditUsername(user.username);
    setEditRole(user.role);
  };

  const handleSaveEdit = () => {
    if (!editName.trim() || !editUsername.trim() || !editPassword.trim()) {
      alert('الرجاء إدخال جميع الخانات المطلوبة بشكل صحيح.');
      return;
    }

    const updated = users.map(u => u.id === editingUserId ? {
      ...u,
      name: editName,
      username: editUsername,
      password: editPassword,
      role: editRole,
      permissions: editRole === 'admin' ? ['all'] : [editRole]
    } : u);

    onSaveUsers(updated);
    setEditingUserId(null);
  };

  const handleAddNewUser = () => {
    if (!newName.trim() || !newUsername.trim() || !newPassword.trim()) {
      alert('الرجاء تعبئة الاسم واسم المستخدم وكلمة المرور لإكمال إضافة الحساب الجديد.');
      return;
    }

    const exists = users.some(u => u.username.toLowerCase() === newUsername.trim().toLowerCase());
    if (exists) {
      alert('اسم المستخدم هذا مدخل مسبقاً في قائمة التراخيص، يرجى اختيار اسم آخر.');
      return;
    }

    const newUser: User = {
      id: 'usr-' + Date.now(),
      name: newName,
      username: newUsername.trim(),
      password: newPassword,
      role: newRole,
      permissions: newRole === 'admin' ? ['all'] : [newRole]
    };

    onSaveUsers([...users, newUser]);
    setNewName('');
    setNewUsername('');
    setNewPassword('');
    setIsAdding(false);
  };

  const handleDeleteUser = (userId: string) => {
    if (userId === currentUser.id) {
      alert('عذراً، لا يمكنك حذف حسابك الحالي الذي قمت بتسجيل الدخول منه.');
      return;
    }
    if (users.length <= 1) {
      alert('يجب الإبقاء على حساب مستخدم واحد على الأقل بالمصنع لضمان إمكانية تسجيل الدخول المستقبلي.');
      return;
    }
    if (window.confirm('هل أنت متأكد تماماً من رغبتك في حذف هذا الحساب؟ ستفقد القدرة للولوج منه فوراً.')) {
      onSaveUsers(users.filter(u => u.id !== userId));
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return <span className="bg-amber-500/10 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded text-[10px] font-bold">⚜️ مدير عام</span>;
      case 'sales':
        return <span className="bg-blue-500/10 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded text-[10px] font-bold">📦 المبيعات</span>;
      case 'production':
        return <span className="bg-purple-500/10 text-purple-400 border border-purple-500/30 px-2 py-0.5 rounded text-[10px] font-bold">⚙️ الإنتاج</span>;
      case 'accountant':
        return <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded text-[10px] font-bold">💵 المحاسبة</span>;
      default:
        return <span className="bg-slate-500/10 text-slate-400 px-2 py-0.5 rounded text-[10px] font-bold">مستخدم</span>;
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      
      {/* Top action header info */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-[#1e293b] border border-slate-800 rounded-2xl p-6 gap-4 shadow-md">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Lock className="w-5 h-5 text-amber-500" />
            إدارة صلاحيات مستخدمي نظام مصنع الكرتون
          </h2>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            من هنا يمكنك ضبط وإضافة حسابات مستخدمي النظام الصناعي، تغيير أسماء المهندسين والمحاسبين، وتعديل كلمات المرور في أي وقت لحماية سجلات المؤسسة.
          </p>
        </div>

        <button
          onClick={() => setIsAdding(!isAdding)}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-amber-500/15 cursor-pointer"
        >
          <Plus className="w-4 h-4 font-bold" />
          {isAdding ? 'إغلاق نافذة الإضافة' : 'إضافة حساب مستخدم جديد'}
        </button>
      </div>

      {/* Adding account sub-form */}
      {isAdding && (
        <div className="bg-slate-900 border border-amber-500/20 p-5 rounded-2xl space-y-4">
          <h3 className="text-sm font-black text-amber-400 flex items-center gap-1.5 border-b border-slate-800 pb-2">
            <Plus className="w-4 h-4 text-amber-500" />
            قيد حساب تشغيل جديد
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">الاسم الكامل للمستخدم:</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="مثال: م. وائل الشريف"
                className="w-full bg-[#1e293b] border border-slate-800 px-3 py-2 text-xs rounded-lg text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">اسم المستخدم للولوج (اللغة الإنجليزية):</label>
              <input
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="مثال: wael"
                className="w-full bg-[#1e293b] border border-slate-800 px-3 py-2 text-xs rounded-lg text-white text-left font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">كلمة المرور الجديدة:</label>
              <input
                type="text"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="مثال: 4567"
                className="w-full bg-[#1e293b] border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400">قسم الصلاحيات والولوج:</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="w-full bg-[#1e293b] border border-slate-800 px-3 py-2 text-xs rounded-lg text-white font-sans"
              >
                <option value="admin">المدير العام (صلاحيات كاملة)</option>
                <option value="sales">المبيعات والعملاء وعقود الكرتون</option>
                <option value="production">الإنتاج والمطابع وخط التمويج</option>
                <option value="accountant">المحاسبات المالية والمصروفات</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-850">
            <button
              onClick={() => setIsAdding(false)}
              className="bg-slate-800 hover:bg-slate-750 text-slate-300 px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              onClick={handleAddNewUser}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition flex items-center gap-1"
            >
              <Save className="w-3.5 h-3.5" />
              حفظ وتثبيت الحساب الجديد
            </button>
          </div>
        </div>
      )}

      {/* Users List Data Grid */}
      <div className="bg-[#1e293b]/70 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#1e293b] text-slate-400 border-b border-slate-800 font-bold">
              <tr>
                <th className="p-4">اسم المستخدم</th>
                <th className="p-4">الاسم المعروض</th>
                <th className="p-4">المسؤولية / الدور</th>
                <th className="p-4">كلمة المرور المشفرة</th>
                <th className="p-4 text-center">التحكم والتعديل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              {users.map((u) => {
                const isEditingThis = editingUserId === u.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-900/30 transition duration-150">
                    {isEditingThis ? (
                      <>
                        <td className="p-3">
                          <input
                            type="text"
                            value={editUsername}
                            onChange={(e) => setEditUsername(e.target.value)}
                            className="bg-slate-900 text-white text-xs p-1.5 border border-slate-800 rounded font-mono text-left w-28"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="bg-slate-900 text-white text-xs p-1.5 border border-slate-800 rounded w-full"
                          />
                        </td>
                        <td className="p-3">
                          <select
                            value={editRole}
                            onChange={(e) => setEditRole(e.target.value as UserRole)}
                            className="bg-slate-900 text-white text-xs p-1.5 border border-slate-800 rounded font-sans"
                          >
                            <option value="admin">المدير العام</option>
                            <option value="sales">المبيعات والعملاء</option>
                            <option value="production">الإنتاج والمطابع</option>
                            <option value="accountant">المحاسبات والمالية</option>
                          </select>
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={editPassword}
                            onChange={(e) => setEditPassword(e.target.value)}
                            className="bg-slate-900 text-amber-400 text-xs p-1.5 border border-slate-800 rounded font-mono text-left w-24"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex justify-center gap-1.5">
                            <button
                              onClick={handleSaveEdit}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold py-1 px-2.5 rounded hover:scale-105 cursor-pointer"
                            >
                              حفظ
                            </button>
                            <button
                              onClick={() => setEditingUserId(null)}
                              className="bg-slate-800 text-slate-300 text-[10px] font-semibold py-1 px-2 rounded cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="p-4 font-mono text-slate-400 text-left" dir="ltr">
                          {u.username}
                        </td>
                        <td className="p-4 font-bold text-white flex items-center gap-2">
                          <div className="w-7 h-7 bg-[#0f172a] border border-slate-800 text-amber-500 rounded-full flex items-center justify-center font-bold text-xs uppercase shadow-inner">
                            {u.name.substring(0, 1)}
                          </div>
                          {u.name}
                          {u.id === currentUser.id && (
                            <span className="text-[9px] bg-slate-900 border border-slate-800 text-slate-400 px-1.5 py-0.5 rounded">حسابك الحالي</span>
                          )}
                        </td>
                        <td className="p-4">{getRoleBadge(u.role)}</td>
                        <td className="p-4 text-left font-mono font-black text-amber-500 tracking-wider">
                          {u.password || '123'}
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex justify-center gap-1.5">
                            <button
                              onClick={() => startEdit(u)}
                              className="bg-slate-900 hover:bg-slate-800 border border-slate-850/80 text-white text-[10.5px] font-bold px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer"
                            >
                              <Edit className="w-3 h-3 text-amber-500" />
                              تغيير PIN
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u.id)}
                              className="bg-[#0f172a] text-red-400 hover:text-red-350 border border-slate-850 text-[10.5px] font-bold px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer"
                            >
                              <Trash className="w-3 h-3" />
                              حذف
                            </button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      
    </div>
  );
}
