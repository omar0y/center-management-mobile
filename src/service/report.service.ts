/**
 * Report & PDF Generator Service — uses expo-print & expo-sharing
 */
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { getDatabase } from '@db/schema';
import { getFinancialSummary } from './payment.service';

export async function generateStudentAttendanceReportPDF(studentId: number): Promise<void> {
  const db = await getDatabase();
  const student = await db.getFirstAsync<{ full_name: string; student_code: string }>(
    'SELECT full_name, student_code FROM students WHERE id = ?',
    [studentId]
  );
  if (!student) throw new Error('الطالب غير موجود');

  const history = await db.getAllAsync<{
    group_name: string;
    attendance_date: string;
    status: string;
    check_in_time: string | null;
  }>(
    `SELECT g.name AS group_name, a.attendance_date, a.status, a.check_in_time
     FROM attendance a
     JOIN groups g ON g.id = a.group_id
     WHERE a.student_id = ?
     ORDER BY a.attendance_date DESC`,
    [studentId]
  );

  const statusLabel: Record<string, string> = {
    present: 'حاضر',
    absent: 'غائب',
    late: 'متأخر',
    excused: 'معذور',
  };

  const rowsHtml = history
    .map(
      (h, idx) => `
    <tr style="background-color: ${idx % 2 === 0 ? '#f8fafc' : '#ffffff'};">
      <td style="padding: 10px; border: 1px solid #e2e8f0; text-align: center;">${idx + 1}</td>
      <td style="padding: 10px; border: 1px solid #e2e8f0; text-align: right;">${h.group_name}</td>
      <td style="padding: 10px; border: 1px solid #e2e8f0; text-align: center;">${h.attendance_date}</td>
      <td style="padding: 10px; border: 1px solid #e2e8f0; text-align: center; color: ${
        h.status === 'present' ? '#16a34a' : h.status === 'absent' ? '#dc2626' : '#d97706'
      }; font-weight: bold;">
        ${statusLabel[h.status] || h.status}
      </td>
    </tr>
  `
    )
    .join('');

  const html = `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Cairo', sans-serif, Tahoma; padding: 24px; color: #1e293b; }
          .header { text-align: center; margin-bottom: 24px; border-bottom: 2px solid #1e40af; padding-bottom: 12px; }
          .title { font-size: 24px; font-weight: bold; color: #1e40af; }
          .info { margin-top: 8px; font-size: 14px; color: #475569; }
          table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
          th { background-color: #1e40af; color: white; padding: 10px; border: 1px solid #1e40af; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">تقرير حضور الطالب</div>
          <div class="info">اسم الطالب: <b>${student.full_name}</b> | كود الطالب: <b>${student.student_code}</b></div>
          <div class="info">تاريخ التقرير: ${new Date().toLocaleDateString('ar-EG')}</div>
        </div>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>المجموعة</th>
              <th>التاريخ</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="4" style="text-align: center; padding: 20px;">لا توجد سجلات حضور</td></tr>'}
          </tbody>
        </table>
      </body>
    </html>
  `;

  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri);
  }
}

export async function generateFinancialReportPDF(branchId: number, month: string): Promise<void> {
  const summary = await getFinancialSummary(branchId, month);
  const db = await getDatabase();

  const [year, mon] = month.split('-');
  const startDate = `${year}-${mon}-01`;
  const endDate = `${year}-${mon}-31`;

  const payments = await db.getAllAsync<{
    student_name: string;
    student_code: string;
    paid_amount: number;
    payment_date: string;
    payment_method: string;
  }>(
    `SELECT s.full_name AS student_name, s.student_code, p.paid_amount, p.payment_date, p.payment_method
     FROM payments p
     JOIN students s ON s.id = p.student_id
     WHERE p.branch_id = ? AND p.payment_date BETWEEN ? AND ?
     ORDER BY p.payment_date DESC`,
    [branchId, startDate, endDate]
  );

  const paymentsHtml = payments
    .map(
      (p, i) => `
    <tr style="background-color: ${i % 2 === 0 ? '#f8fafc' : '#ffffff'};">
      <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center;">${i + 1}</td>
      <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: right;">${p.student_name} (${p.student_code})</td>
      <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center;">${p.paid_amount} ج.م</td>
      <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center;">${p.payment_date}</td>
      <td style="padding: 8px; border: 1px solid #e2e8f0; text-align: center;">${p.payment_method}</td>
    </tr>
  `
    )
    .join('');

  const html = `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Cairo', sans-serif, Tahoma; padding: 24px; color: #1e293b; }
          .header { text-align: center; margin-bottom: 24px; border-bottom: 2px solid #1e40af; padding-bottom: 12px; }
          .title { font-size: 24px; font-weight: bold; color: #1e40af; }
          .cards { display: flex; justify-content: space-around; margin: 20px 0; gap: 10px; }
          .card { flex: 1; padding: 15px; border-radius: 8px; text-align: center; border: 1px solid #cbd5e1; }
          .income { background: #f0fdf4; color: #16a34a; }
          .expense { background: #fef2f2; color: #dc2626; }
          .profit { background: #eff6ff; color: #1e40af; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
          th { background-color: #1e40af; color: white; padding: 8px; border: 1px solid #1e40af; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">التقرير المالي لشهر ${month}</div>
          <div>نظام إدارة السنتر</div>
        </div>

        <div class="cards">
          <div class="card income">
            <div>إجمالي الإيرادات</div>
            <h2>${summary.totalIncome.toLocaleString('ar-EG')} ج.م</h2>
          </div>
          <div class="card expense">
            <div>إجمالي المصروفات</div>
            <h2>${summary.totalExpenses.toLocaleString('ar-EG')} ج.م</h2>
          </div>
          <div class="card profit">
            <div>صافي الأرباح</div>
            <h2>${summary.netProfit.toLocaleString('ar-EG')} ج.م</h2>
          </div>
        </div>

        <h3>سجل المقبوضات</h3>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>الطالب</th>
              <th>المبلغ</th>
              <th>التاريخ</th>
              <th>طريقة الدفع</th>
            </tr>
          </thead>
          <tbody>
            ${paymentsHtml || '<tr><td colspan="5" style="text-align: center; padding: 15px;">لا توجد مدفوعات مسجلة هذا الشهر</td></tr>'}
          </tbody>
        </table>
      </body>
    </html>
  `;

  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri);
  }
}
