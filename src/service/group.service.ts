/**
 * Group Service — mirrors desktop group.service.ts
 */
import { getDatabase } from '@db/schema';
import type { Group, GroupCurrentStudents } from '@entity/index';
export type { Group, GroupCurrentStudents } from '@entity/index';

function mapRow(r: Record<string, unknown>): Group {
  return {
    id:            r.id as number,
    branchId:      r.branch_id as number,
    teacherId:     r.teacher_id as number,
    subjectId:     r.subject_id as number,
    classroomId:   r.classroom_id as number | null,
    groupCode:     r.group_code as string,
    name:          r.name as string,
    academicLevel: r.academic_level as Group['academicLevel'],
    grade:         r.grade as string | null,
    maxStudents:   r.max_students as number,
    monthlyFee:    r.monthly_fee as number,
    billingType:   r.billing_type as Group['billingType'],
    sessionPrice:  r.session_price as number,
    scheduleDays:  r.schedule_days as string,
    startTime:     r.start_time as string | null,
    endTime:       r.end_time as string | null,
    startDate:     r.start_date as string | null,
    endDate:       r.end_date as string | null,
    academicYear:  r.academic_year as string | null,
    isActive:      (r.is_active as number) === 1,
    createdAt:     r.created_at as string,
    updatedAt:     r.updated_at as string | undefined,
  };
}

export async function getAllGroups(branchId: number, activeOnly = true): Promise<GroupCurrentStudents[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT g.*,
            s.name AS subject_name,
            c.name AS classroom_name,
            COUNT(DISTINCT sg.student_id) AS current_students
     FROM groups g
     LEFT JOIN subjects   s  ON s.id = g.subject_id
     LEFT JOIN classrooms c  ON c.id = g.classroom_id
     LEFT JOIN student_groups sg ON sg.group_id = g.id AND sg.status = 'active'
     WHERE g.branch_id = ? ${activeOnly ? 'AND g.is_active = 1' : ''}
     GROUP BY g.id
     ORDER BY g.name`,
    [branchId]
  );
  return rows.map(r => ({
    groupId:        r.id as number,
    branchId:       r.branch_id as number,
    groupName:      r.name as string,
    academicLevel:  r.academic_level as Group['academicLevel'],
    grade:          r.grade as string | null,
    classroomName:  r.classroom_name as string | null,
    teacherNames:   'صاحب السنتر',
    subjectNames:   r.subject_name as string ?? '',
    scheduleDays:   r.schedule_days as string,
    startTime:      r.start_time as string | null,
    endTime:        r.end_time as string | null,
    maxStudents:    r.max_students as number,
    monthlyFee:     r.monthly_fee as number,
    billingType:    r.billing_type as Group['billingType'],
    sessionPrice:   r.session_price as number,
    currentStudents: r.current_students as number,
  }));
}

export async function getGroupById(id: number): Promise<Group | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM groups WHERE id = ?',
    [id]
  );
  return row ? mapRow(row) : null;
}

export async function getGroupStudents(groupId: number) {
  const db = await getDatabase();
  return db.getAllAsync<{
    id: number; studentId: number; studentCode: string; fullName: string;
    parentPhone: string | null; paidAmount: number; remainingAmount: number; status: string;
  }>(
    `SELECT sg.id, sg.student_id, s.student_code, s.full_name, s.parent_phone,
            sg.paid_amount, sg.remaining_amount, sg.status
     FROM student_groups sg
     JOIN students s ON s.id = sg.student_id
     WHERE sg.group_id = ? AND sg.status = 'active'
     ORDER BY s.full_name`,
    [groupId]
  );
}

export async function createGroup(data: Omit<Group, 'id' | 'createdAt' | 'updatedAt'>): Promise<Group> {
  const db = await getDatabase();

  const count = await db.getFirstAsync<{ cnt: number }>(
    'SELECT COUNT(*) AS cnt FROM groups WHERE branch_id = ?',
    [data.branchId]
  );
  const seq = (count?.cnt ?? 0) + 1;
  const groupCode = `GRP-${String(seq).padStart(3, '0')}`;
  const now = new Date().toISOString();

  const result = await db.runAsync(
    `INSERT INTO groups (
       branch_id, teacher_id, subject_id, classroom_id, group_code, name,
       academic_level, grade, max_students, monthly_fee, billing_type, session_price,
       schedule_days, start_time, end_time, start_date, end_date, academic_year,
       is_active, created_at, updated_at
     ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?)`,
    [
      data.branchId, data.teacherId, data.subjectId,
      data.classroomId ?? null, groupCode, data.name,
      data.academicLevel ?? null, data.grade ?? null,
      data.maxStudents, data.monthlyFee, data.billingType,
      data.sessionPrice, data.scheduleDays,
      data.startTime ?? null, data.endTime ?? null,
      data.startDate ?? null, data.endDate ?? null,
      data.academicYear ?? null, now, now,
    ]
  );

  const group = await getGroupById(result.lastInsertRowId);
  if (!group) throw new Error('فشل في حفظ المجموعة');
  return group;
}

export async function enrollStudent(
  studentId: number,
  groupId: number,
  branchId: number,
  monthlyFee: number,
  discount = 0
): Promise<void> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  await db.runAsync(
    `INSERT OR IGNORE INTO student_groups
       (student_id, group_id, status, total_fees, discount, paid_amount, remaining_amount, enrolled_at, created_at, updated_at)
     VALUES (?,?, 'active', ?, ?, 0, ?, ?, ?, ?)`,
    [studentId, groupId, monthlyFee, discount, monthlyFee - discount, now, now, now]
  );
}

export async function getGroupsCount(branchId: number): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ cnt: number }>(
    'SELECT COUNT(*) AS cnt FROM groups WHERE branch_id = ? AND is_active = 1',
    [branchId]
  );
  return row?.cnt ?? 0;
}
