/**
 * Payment Service — mirrors desktop payment.service.ts
 */
import { getDatabase } from '@db/schema';
import type { Payment, CreatePaymentDto, PaymentStatus } from '@entity/index';
export type { Payment, CreatePaymentDto, PaymentStatus } from '@entity/index';

function mapRow(r: Record<string, unknown>): Payment {
  return {
    id:               r.id as number,
    branchId:         r.branch_id as number,
    studentId:        r.student_id as number,
    studentGroupId:   r.student_group_id as number | null,
    totalFees:        r.total_fees as number,
    discount:         r.discount as number,
    paidAmount:       r.paid_amount as number,
    remainingAmount:  r.remaining_amount as number,
    paymentDate:      r.payment_date as string,
    paymentMethod:    r.payment_method as Payment['paymentMethod'],
    notes:            r.notes as string | null,
    collectedBy:      r.collected_by as number | null,
    status:           r.status as PaymentStatus,
    dueDate:          r.due_date as string | null,
    walletAmountUsed: r.wallet_amount_used as number,
    createdAt:        r.created_at as string,
    updatedAt:        r.updated_at as string | undefined,
  };
}

export async function getStudentPayments(studentId: number): Promise<Payment[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM payments WHERE student_id = ? ORDER BY payment_date DESC`,
    [studentId]
  );
  return rows.map(mapRow);
}

export async function getAllPayments(
  branchId: number,
  options?: { dateFrom?: string; dateTo?: string; limit?: number; offset?: number }
): Promise<(Payment & { studentName: string; studentCode: string })[]> {
  const db = await getDatabase();
  const { dateFrom, dateTo, limit = 50, offset = 0 } = options ?? {};

  let sql = `
    SELECT p.*, s.full_name AS student_name, s.student_code
    FROM payments p
    JOIN students s ON s.id = p.student_id
    WHERE p.branch_id = ?
  `;
  const params: (string | number)[] = [branchId];

  if (dateFrom) { sql += ' AND p.payment_date >= ?'; params.push(dateFrom); }
  if (dateTo)   { sql += ' AND p.payment_date <= ?'; params.push(dateTo);   }

  sql += ' ORDER BY p.payment_date DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const rows = await db.getAllAsync<Record<string, unknown>>(sql, params);
  return rows.map(r => ({
    ...mapRow(r),
    studentName: r.student_name as string,
    studentCode: r.student_code as string,
  }));
}

export async function createPayment(dto: CreatePaymentDto): Promise<Payment> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  const remaining = dto.totalFees - dto.discount - dto.paidAmount;

  const result = await db.runAsync(
    `INSERT INTO payments (
       branch_id, student_id, student_group_id, total_fees, discount,
       paid_amount, remaining_amount, payment_date, payment_method,
       notes, collected_by, status, due_date, wallet_amount_used,
       created_at, updated_at
     ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      dto.branchId, dto.studentId,
      dto.studentGroupId ?? null,
      dto.totalFees, dto.discount, dto.paidAmount,
      Math.max(0, remaining),
      dto.paymentDate, dto.paymentMethod,
      dto.notes ?? null, dto.collectedBy ?? null,
      remaining <= 0 ? 'COMPLETED' : 'DEFERRED',
      dto.dueDate ?? null,
      dto.walletAmountUsed ?? 0,
      now, now,
    ]
  );

  // Update student_groups remaining amount
  if (dto.studentGroupId) {
    await db.runAsync(
      `UPDATE student_groups
       SET paid_amount = paid_amount + ?,
           remaining_amount = MAX(0, remaining_amount - ?),
           updated_at = ?
       WHERE id = ?`,
      [dto.paidAmount, dto.paidAmount, now, dto.studentGroupId]
    );
  }

  const payment = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM payments WHERE id = ?',
    [result.lastInsertRowId]
  );
  if (!payment) throw new Error('فشل في حفظ الدفعة');
  return mapRow(payment);
}

export async function getFinancialSummary(branchId: number, month: string) {
  const db = await getDatabase();
  const [year, mon] = month.split('-');
  const startDate = `${year}-${mon}-01`;
  const endDate   = `${year}-${mon}-31`;

  const income = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(paid_amount), 0) AS total
     FROM payments
     WHERE branch_id = ? AND payment_date BETWEEN ? AND ? AND status != 'CANCELLED'`,
    [branchId, startDate, endDate]
  );

  const expenses = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM expenses
     WHERE branch_id = ? AND expense_date BETWEEN ? AND ?`,
    [branchId, startDate, endDate]
  );

  const totalIncome   = income?.total ?? 0;
  const totalExpenses = expenses?.total ?? 0;

  return {
    totalIncome,
    totalExpenses,
    netProfit: totalIncome - totalExpenses,
  };
}
