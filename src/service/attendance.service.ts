/**
 * Attendance Service — mirrors desktop attendance.service.ts
 */
import { getDatabase } from '@db/schema';
import type { Attendance, CreateAttendanceDto, AttendanceStatus } from '@entity/index';

function mapRow(r: Record<string, unknown>): Attendance {
  return {
    id:                     r.id as number,
    branchId:               r.branch_id as number,
    studentId:              r.student_id as number,
    groupId:                r.group_id as number,
    attendanceDate:         r.attendance_date as string,
    status:                 r.status as AttendanceStatus,
    checkInTime:            r.check_in_time as string | null,
    notes:                  r.notes as string | null,
    recordedBy:             r.recorded_by as number | null,
    isCompensation:         (r.is_compensation as number) === 1,
    homeGroupId:            r.home_group_id as number | null,
    compensatedInGroupId:   r.compensated_in_group_id as number | null,
    createdAt:              r.created_at as string,
    updatedAt:              r.updated_at as string | undefined,
  };
}

export async function getGroupAttendance(
  groupId: number,
  date: string
): Promise<(Attendance & { studentName: string; studentCode: string })[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT a.*, s.full_name AS student_name, s.student_code
     FROM attendance a
     JOIN students s ON s.id = a.student_id
     WHERE a.group_id = ? AND a.attendance_date = ?
     ORDER BY s.full_name`,
    [groupId, date]
  );
  return rows.map(r => ({
    ...mapRow(r),
    studentName: r.student_name as string,
    studentCode: r.student_code as string,
  }));
}

export async function getStudentAttendance(
  studentId: number,
  groupId: number
): Promise<Attendance[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM attendance
     WHERE student_id = ? AND group_id = ?
     ORDER BY attendance_date DESC`,
    [studentId, groupId]
  );
  return rows.map(mapRow);
}

export async function recordAttendance(dto: CreateAttendanceDto): Promise<Attendance> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO attendance (
       branch_id, student_id, group_id, attendance_date, status,
       check_in_time, notes, recorded_by, is_compensation,
       home_group_id, created_at, updated_at
     ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(student_id, group_id, attendance_date)
     DO UPDATE SET
       status = excluded.status,
       check_in_time = excluded.check_in_time,
       notes = excluded.notes,
       recorded_by = excluded.recorded_by,
       updated_at = excluded.updated_at`,
    [
      dto.branchId, dto.studentId, dto.groupId,
      dto.attendanceDate, dto.status,
      dto.checkInTime ?? null, dto.notes ?? null,
      dto.recordedBy ?? null,
      dto.isCompensation ? 1 : 0,
      dto.homeGroupId ?? null,
      now, now,
    ]
  );

  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM attendance
     WHERE student_id = ? AND group_id = ? AND attendance_date = ?`,
    [dto.studentId, dto.groupId, dto.attendanceDate]
  );
  if (!row) throw new Error('فشل في تسجيل الحضور');
  return mapRow(row);
}

export async function recordByBarcode(
  barcodeValue: string,
  groupId: number,
  branchId: number,
  recordedBy: number
): Promise<{ student: { fullName: string; studentCode: string }; status: AttendanceStatus }> {
  const db = await getDatabase();

  const student = await db.getFirstAsync<{ id: number; full_name: string; student_code: string }>(
    'SELECT id, full_name, student_code FROM students WHERE barcode_value = ? AND is_active = 1',
    [barcodeValue]
  );
  if (!student) throw new Error('الطالب غير موجود أو غير مسجل بهذا الباركود');

  const today = new Date().toISOString().slice(0, 10);
  await recordAttendance({
    branchId, studentId: student.id, groupId,
    attendanceDate: today, status: 'present',
    checkInTime: new Date().toISOString(),
    recordedBy,
  });

  return {
    student: { fullName: student.full_name, studentCode: student.student_code },
    status: 'present',
  };
}

export async function getAttendanceSummary(studentId: number, groupId: number) {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{
    total: number; present: number; absent: number; late: number; excused: number;
  }>(
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) AS present,
       SUM(CASE WHEN status = 'absent'  THEN 1 ELSE 0 END) AS absent,
       SUM(CASE WHEN status = 'late'    THEN 1 ELSE 0 END) AS late,
       SUM(CASE WHEN status = 'excused' THEN 1 ELSE 0 END) AS excused
     FROM attendance
     WHERE student_id = ? AND group_id = ?`,
    [studentId, groupId]
  );
  const total = row?.total ?? 0;
  const present = (row?.present ?? 0) + (row?.late ?? 0);
  return {
    totalSessions: total,
    presentCount: row?.present ?? 0,
    absentCount: row?.absent ?? 0,
    lateCount: row?.late ?? 0,
    excusedCount: row?.excused ?? 0,
    attendancePercentage: total > 0 ? Math.round((present / total) * 100) : 0,
  };
}
