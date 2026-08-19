/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Employee, EmployeeAdvance, EmployeePayout, Expense } from '../types';

export interface CalculatedPayroll {
  dailyRate: number;
  grossAttendanceSalary: number;
  totalAdvances: number;
  otherDeductions: number;
  netSalary: number; // Net salary due
  amountPaid: number;
  remainingDue: number;
  status: 'paid' | 'pending' | 'partially_paid';
}

export const payrollService = {
  /**
   * Calculates current payroll numbers for an employee.
   */
  calculatePayroll(employee: Employee): CalculatedPayroll {
    const monthlySalary = employee.monthlySalary || 0;
    const workingDays = employee.workingDays !== undefined ? employee.workingDays : 26;
    
    // Standard daily rate based on 26 days
    const dailyRate = monthlySalary / 26;
    const grossAttendanceSalary = Math.round(dailyRate * workingDays);

    // Calculate total outstanding advances from advancesList if available
    let totalAdvances = 0;
    if (employee.advancesList && employee.advancesList.length > 0) {
      totalAdvances = employee.advancesList.reduce((sum, adv) => {
        const remaining = Math.max(0, adv.amount - (adv.repaidAmount || 0));
        return sum + remaining;
      }, 0);
    } else {
      totalAdvances = employee.advances || 0;
    }

    const otherDeductions = employee.otherDeductions || 0;
    const totalDeductions = totalAdvances + otherDeductions;
    const netSalary = Math.max(0, Math.round(grossAttendanceSalary - totalDeductions));

    const amountPaid = employee.amountPaid || (employee.status === 'paid' ? netSalary : 0);
    const remainingDue = Math.max(0, netSalary - amountPaid);

    let status: 'paid' | 'pending' | 'partially_paid' = 'pending';
    if (netSalary === 0) {
      status = 'paid';
    } else if (amountPaid >= netSalary) {
      status = 'paid';
    } else if (amountPaid > 0) {
      status = 'partially_paid';
    } else {
      status = employee.status === 'paid' ? 'paid' : 'pending';
    }

    return {
      dailyRate: Math.round(dailyRate),
      grossAttendanceSalary,
      totalAdvances,
      otherDeductions,
      netSalary,
      amountPaid,
      remainingDue,
      status
    };
  },

  /**
   * Adds an advance to an employee independently of salary payout.
   */
  addAdvance(
    employee: Employee, 
    advanceData: { amount: number; date: string; notes?: string }
  ): Employee {
    const amount = Number(advanceData.amount);
    if (isNaN(amount) || amount <= 0) {
      throw new Error('مبلغ السلفة يجب أن يكون رقماً أكبر من الصفر');
    }

    const newAdvanceItem: EmployeeAdvance = {
      id: 'adv-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      date: advanceData.date || new Date().toISOString().substring(0, 10),
      amount: amount,
      repaidAmount: 0,
      status: 'outstanding',
      notes: advanceData.notes?.trim() || 'سلفة مالية'
    };

    const currentList = employee.advancesList || [];
    const updatedAdvancesList = [newAdvanceItem, ...currentList];

    // Recalculate total advances
    const totalAdvances = updatedAdvancesList.reduce((sum, adv) => {
      return sum + Math.max(0, adv.amount - (adv.repaidAmount || 0));
    }, 0);

    const tempEmp: Employee = {
      ...employee,
      advances: totalAdvances,
      advancesList: updatedAdvancesList
    };

    const calc = this.calculatePayroll(tempEmp);

    return {
      ...tempEmp,
      netSalary: calc.netSalary,
      status: calc.status
    };
  },

  /**
   * Repays or deducts a specific advance amount independently.
   */
  repayAdvance(
    employee: Employee,
    advanceId: string,
    repayAmount: number
  ): Employee {
    const currentList = employee.advancesList || [];
    const updatedAdvancesList = currentList.map(adv => {
      if (adv.id === advanceId) {
        const newRepaid = Math.min(adv.amount, (adv.repaidAmount || 0) + repayAmount);
        const status = newRepaid >= adv.amount ? 'repaid' : 'partially_repaid';
        return {
          ...adv,
          repaidAmount: newRepaid,
          status: status as 'repaid' | 'partially_repaid'
        };
      }
      return adv;
    });

    const totalAdvances = updatedAdvancesList.reduce((sum, adv) => {
      return sum + Math.max(0, adv.amount - (adv.repaidAmount || 0));
    }, 0);

    const tempEmp: Employee = {
      ...employee,
      advances: totalAdvances,
      advancesList: updatedAdvancesList
    };

    const calc = this.calculatePayroll(tempEmp);

    return {
      ...tempEmp,
      netSalary: calc.netSalary,
      status: calc.status
    };
  },

  /**
   * Disburses salary to an employee (partial or full) and returns updated employee + expense entry.
   */
  disburseSalary(
    employee: Employee,
    payoutData: { 
      amountToPay: number; 
      paymentMethod: 'cash' | 'bank_transfer' | 'check'; 
      date: string; 
      notes?: string;
      deductAdvances?: boolean;
    }
  ): { updatedEmployee: Employee; expenseRecord: Expense } {
    const calc = this.calculatePayroll(employee);
    const amountToPay = Number(payoutData.amountToPay);

    if (isNaN(amountToPay) || amountToPay <= 0) {
      throw new Error('مبلغ الصرف يجب أن يكون رقماً أكبر من الصفر');
    }

    const currentPaid = calc.amountPaid;
    const newTotalPaid = currentPaid + amountToPay;
    const newRemaining = Math.max(0, calc.netSalary - newTotalPaid);
    const newStatus: 'paid' | 'partially_paid' = newRemaining === 0 ? 'paid' : 'partially_paid';

    const dateStr = payoutData.date || new Date().toISOString().substring(0, 10);
    const payoutId = 'payout-' + Date.now() + '-' + Math.floor(Math.random() * 1000);

    const newPayout: EmployeePayout = {
      id: payoutId,
      date: dateStr,
      period: dateStr.substring(0, 7),
      basicSalary: employee.monthlySalary,
      workingDays: employee.workingDays,
      advancesDeducted: calc.totalAdvances,
      otherDeductions: calc.otherDeductions,
      netDue: calc.netSalary,
      amountPaid: amountToPay,
      remainingAmount: newRemaining,
      paymentMethod: payoutData.paymentMethod,
      notes: payoutData.notes?.trim() || 'صرف مسير الراتب'
    };

    // Expense item for treasury
    const expenseRecord: Expense = {
      id: 'exp-sal-' + Date.now(),
      date: dateStr,
      category: 'salaries',
      amount: amountToPay,
      paidTo: `الموظف: ${employee.name} [${employee.role}]`,
      notes: `مسيرات رواتب - حضور ${employee.workingDays} يوم - سلفيات ${calc.totalAdvances} ج - ${payoutData.notes || 'صرف راتب'}`,
      paymentMethod: payoutData.paymentMethod
    };

    const updatedEmployee: Employee = {
      ...employee,
      amountPaid: newTotalPaid,
      netSalary: calc.netSalary,
      status: newStatus,
      payoutDate: dateStr,
      payoutMethod: payoutData.paymentMethod,
      payoutsList: [newPayout, ...(employee.payoutsList || [])]
    };

    return { updatedEmployee, expenseRecord };
  },

  /**
   * Resets monthly attendance for new month while keeping advances and historical payout logs intact.
   */
  resetMonthlyPayroll(employees: Employee[]): Employee[] {
    return employees.map(emp => {
      const calc = this.calculatePayroll(emp);
      return {
        ...emp,
        workingDays: 26,
        amountPaid: 0,
        otherDeductions: 0,
        netSalary: Math.max(0, emp.monthlySalary - calc.totalAdvances),
        status: 'pending' as const
      };
    });
  }
};
