/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Customer, Supplier, Employee, Expense, Revenue } from '../types';

export interface FinancialBreakdown {
  // Inflows (الأموال الداخلة)
  customerPaymentsTotal: number;
  directRevenuesTotal: number;
  totalCashIn: number;
  inflowTransactionsCount: number;

  // Outflows (الأموال الخارجة)
  supplierPaymentsTotal: number;
  operationalExpensesTotal: number;
  payrollDisbursementsTotal: number;
  workerAdvancesTotal: number;
  totalPayrollAndAdvances: number;
  totalCashOut: number;
  outflowTransactionsCount: number;

  // Net Cash Flow (صافي الحركة النقدية)
  netCashFlow: number;
}

/**
 * Calculates complete, accurate cash inflows and outflows across all ERP modules
 * ensuring strict deduplication between operational expenses, supplier payments, and payroll.
 */
export function calculateFinancialSummary(
  customers: Customer[] = [],
  suppliers: Supplier[] = [],
  expenses: Expense[] = [],
  revenues: Revenue[] = [],
  employees: Employee[] = []
): FinancialBreakdown {
  // 1. INFLOWS: Customer Payments
  const customerPaymentIds = new Set<string>();
  let customerPaymentsTotal = 0;
  let customerPaymentsCount = 0;

  customers.forEach((cust) => {
    (cust.paymentsList || []).forEach((pay) => {
      customerPaymentIds.add(pay.id);
      customerPaymentsTotal += Number(pay.amount) || 0;
      customerPaymentsCount++;
    });
  });

  // Direct Revenues (that are not duplicate customer payments)
  let directRevenuesTotal = 0;
  let directRevenuesCount = 0;

  revenues.forEach((rev) => {
    if (!customerPaymentIds.has(rev.id) && !rev.id.startsWith('pay-')) {
      directRevenuesTotal += Number(rev.amount) || 0;
      directRevenuesCount++;
    }
  });

  const totalCashIn = customerPaymentsTotal + directRevenuesTotal;
  const inflowTransactionsCount = customerPaymentsCount + directRevenuesCount;

  // 2. OUTFLOWS: Supplier Payments (Actual Cash Paid to Suppliers)
  const supplierPaymentIds = new Set<string>();
  let supplierPaymentsTotal = 0;
  let supplierPaymentsCount = 0;

  suppliers.forEach((supp) => {
    (supp.paymentsList || []).forEach((pay) => {
      supplierPaymentIds.add(pay.id);
      supplierPaymentsTotal += Number(pay.amount) || 0;
      supplierPaymentsCount++;
    });
  });

  // 3. OUTFLOWS: Operational Expenses (Excluding supplier payments & salaries to prevent double counting)
  let operationalExpensesTotal = 0;
  let operationalExpensesCount = 0;

  // Track salary expenses recorded in expenses list
  let salaryExpensesFromExpenseList = 0;
  let salaryExpensesCount = 0;

  expenses.forEach((exp) => {
    // If this expense is a synced supplier payment, skip it (already counted in supplierPaymentsTotal)
    if (supplierPaymentIds.has(exp.id) || exp.id.startsWith('pay-')) {
      return;
    }

    // Check if it is a salary payment
    const isSalary = exp.category === 'salaries' || exp.id.startsWith('exp-sal-');
    if (isSalary) {
      salaryExpensesFromExpenseList += Number(exp.amount) || 0;
      salaryExpensesCount++;
    } else {
      operationalExpensesTotal += Number(exp.amount) || 0;
      operationalExpensesCount++;
    }
  });

  // 4. OUTFLOWS: Payroll & Worker Advances
  // Track salary payouts from employees (if any payouts exist that weren't captured in expenses)
  let employeePayoutsTotal = 0;
  let employeePayoutsCount = 0;
  let workerAdvancesTotal = 0;
  let workerAdvancesCount = 0;

  employees.forEach((emp) => {
    (emp.payoutsList || []).forEach((payout) => {
      employeePayoutsTotal += Number(payout.amountPaid) || 0;
      employeePayoutsCount++;
    });

    (emp.advancesList || []).forEach((adv) => {
      workerAdvancesTotal += Number(adv.amount) || 0;
      workerAdvancesCount++;
    });
  });

  // Use the higher/most complete salary disbursement record to avoid undercounting or double counting
  const payrollDisbursementsTotal = salaryExpensesFromExpenseList > 0 
    ? salaryExpensesFromExpenseList 
    : employeePayoutsTotal;

  const totalPayrollAndAdvances = payrollDisbursementsTotal + workerAdvancesTotal;

  const totalCashOut = supplierPaymentsTotal + operationalExpensesTotal + totalPayrollAndAdvances;
  const outflowTransactionsCount = supplierPaymentsCount + operationalExpensesCount + salaryExpensesCount + workerAdvancesCount;

  // 5. NET CASH FLOW
  const netCashFlow = totalCashIn - totalCashOut;

  return {
    customerPaymentsTotal,
    directRevenuesTotal,
    totalCashIn,
    inflowTransactionsCount,
    supplierPaymentsTotal,
    operationalExpensesTotal,
    payrollDisbursementsTotal,
    workerAdvancesTotal,
    totalPayrollAndAdvances,
    totalCashOut,
    outflowTransactionsCount,
    netCashFlow
  };
}
