/**
 * Dashboard Service — mirrors desktop dashboard.service.ts
 */
import { getDatabase } from '@db/schema';

export interface DashboardStats {
  totalStudents: number;
  totalGroups: number;
  todayAttendance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  netProfit: number;
  unpaidCount: number;
  upcomingExams: number;
}

export async function getDashboardStats(branchId: number): Promise<DashboardStats> {
  const db = await getDatabase();
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const startDate = `${month}-01`;
  const endDate   = `${month}-31`;

  const [students, groups, todayAtt, income, expenses, unpaid, exams] = await Promise.all([
    db.getFirstAsync<{ cnt: number }>(
      'SELECT COUNT(*) AS cnt FROM students WHERE branch_id = ? AND is_active = 1',
      [branchId]
    ),
    db.getFirstAsync<{ cnt: number }>(
      'SELECT COUNT(*) AS cnt FROM groups WHERE branch_id = ? AND is_active = 1',
      [branchId]
    ),
    db.getFirstAsync<{ cnt: number }>(
      "SELECT COUNT(*) AS cnt FROM attendance WHERE branch_id = ? AND attendance_date = ? AND status = 'present'",
      [branchId, today]
    ),
    db.getFirstAsync<{ total: number }>(
      "SELECT COALESCE(SUM(paid_amount),0) AS total FROM payments WHERE branch_id = ? AND payment_date BETWEEN ? AND ? AND status != 'CANCELLED'",
      [branchId, startDate, endDate]
    ),
    db.getFirstAsync<{ total: number }>(
      'SELECT COALESCE(SUM(amount),0) AS total FROM expenses WHERE branch_id = ? AND expense_date BETWEEN ? AND ?',
      [branchId, startDate, endDate]
    ),
    db.getFirstAsync<{ cnt: number }>(
      "SELECT COUNT(DISTINCT student_id) AS cnt FROM student_groups WHERE remaining_amount > 0 AND status = 'active'",
      []
    ),
    db.getFirstAsync<{ cnt: number }>(
      'SELECT COUNT(*) AS cnt FROM exams WHERE branch_id = ? AND exam_date >= ?',
      [branchId, today]
    ),
  ]);

  const totalIncome   = income?.total   ?? 0;
  const totalExpenses = expenses?.total ?? 0;

  return {
    totalStudents:   students?.cnt  ?? 0,
    totalGroups:     groups?.cnt    ?? 0,
    todayAttendance: todayAtt?.cnt  ?? 0,
    monthlyIncome:   totalIncome,
    monthlyExpenses: totalExpenses,
    netProfit:       totalIncome - totalExpenses,
    unpaidCount:     unpaid?.cnt    ?? 0,
    upcomingExams:   exams?.cnt     ?? 0,
  };
}

export async function getRecentActivity(branchId: number, limit = 10) {
  const db = await getDatabase();
  return db.getAllAsync<{
    id: number; action: string; entity_type: string | null;
    details: string | null; created_at: string;
  }>(
    'SELECT * FROM activity_logs WHERE branch_id = ? ORDER BY created_at DESC LIMIT ?',
    [branchId, limit]
  );
}
