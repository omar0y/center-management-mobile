/**
 * Student Service — mirrors desktop student.service.ts
 */
import { getDatabase } from '@db/schema';
import type { Student, CreateStudentDto, UpdateStudentDto } from '@entity/index';
export type { Student, CreateStudentDto, UpdateStudentDto } from '@entity/index';

function mapRow(row: Record<string, unknown>): Student {
  return {
    id:                       row.id as number,
    branchId:                 row.branch_id as number,
    studentCode:              row.student_code as string,
    fullName:                 row.full_name as string,
    fullNameKey:              row.full_name_key as string | null,
    gender:                   row.gender as Student['gender'],
    dateOfBirth:              row.date_of_birth as string | null,
    school:                   row.school as string | null,
    grade:                    row.grade as string | null,
    academicLevel:            row.academic_level as Student['academicLevel'],
    parentName:               row.parent_name as string | null,
    parentPhone:              row.parent_phone as string | null,
    parentRelationship:       row.parent_relationship as Student['parentRelationship'],
    parentRelationshipOther:  row.parent_relationship_other as string | null,
    studentPhone:             row.student_phone as string | null,
    email:                    row.email as string | null,
    address:                  row.address as string | null,
    registrationDate:         row.registration_date as string,
    notes:                    row.notes as string | null,
    profilePicturePath:       row.profile_picture_path as string | null,
    barcodeValue:             row.barcode_value as string | null,
    isActive:                 (row.is_active as number) === 1,
    walletBalance:            row.wallet_balance as number,
    remainingAmount:          row.remaining_amount as number | undefined,
    absenceCount:             row.absence_count as number | undefined,
    createdAt:                row.created_at as string,
    updatedAt:                row.updated_at as string | undefined,
  };
}

export async function getAllStudents(branchId: number, activeOnly = true): Promise<Student[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT s.*,
            COALESCE(SUM(sg.remaining_amount), 0) AS remaining_amount
     FROM students s
     LEFT JOIN student_groups sg ON sg.student_id = s.id AND sg.status = 'active'
     WHERE s.branch_id = ? ${activeOnly ? 'AND s.is_active = 1' : ''}
     GROUP BY s.id
     ORDER BY s.full_name`,
    [branchId]
  );
  return rows.map(mapRow);
}

export async function getStudentById(id: number): Promise<Student | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT s.*,
            COALESCE(SUM(sg.remaining_amount), 0) AS remaining_amount
     FROM students s
     LEFT JOIN student_groups sg ON sg.student_id = s.id AND sg.status = 'active'
     WHERE s.id = ?
     GROUP BY s.id`,
    [id]
  );
  return row ? mapRow(row) : null;
}

export async function searchStudents(branchId: number, query: string): Promise<Student[]> {
  const db = await getDatabase();
  const q = `%${query}%`;
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT s.*,
            COALESCE(SUM(sg.remaining_amount), 0) AS remaining_amount
     FROM students s
     LEFT JOIN student_groups sg ON sg.student_id = s.id AND sg.status = 'active'
     WHERE s.branch_id = ? AND s.is_active = 1
       AND (s.full_name LIKE ? OR s.student_code LIKE ? OR s.parent_phone LIKE ? OR s.student_phone LIKE ?)
     GROUP BY s.id
     ORDER BY s.full_name
     LIMIT 50`,
    [branchId, q, q, q, q]
  );
  return rows.map(mapRow);
}

export async function getStudentByBarcode(barcodeValue: string): Promise<Student | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM students WHERE barcode_value = ? AND is_active = 1',
    [barcodeValue]
  );
  return row ? mapRow(row) : null;
}

export async function createStudent(dto: CreateStudentDto): Promise<Student> {
  const db = await getDatabase();

  const count = await db.getFirstAsync<{ cnt: number }>(
    'SELECT COUNT(*) AS cnt FROM students WHERE branch_id = ?',
    [dto.branchId]
  );
  const seq = (count?.cnt ?? 0) + 1;
  const studentCode = `STD-${String(seq).padStart(4, '0')}`;
  const now = new Date().toISOString();

  const result = await db.runAsync(
    `INSERT INTO students (
       branch_id, student_code, full_name, full_name_key, gender, date_of_birth,
       school, grade, academic_level, parent_name, parent_phone, parent_relationship,
       parent_relationship_other, student_phone, email, address, registration_date,
       notes, profile_picture_path, barcode_value, wallet_balance, is_active,
       created_at, updated_at
     ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?)`,
    [
      dto.branchId, studentCode,
      dto.fullName, dto.fullNameKey ?? null,
      dto.gender ?? null, dto.dateOfBirth ?? null,
      dto.school ?? null, dto.grade ?? null,
      dto.academicLevel ?? null, dto.parentName ?? null,
      dto.parentPhone ?? null, dto.parentRelationship ?? null,
      dto.parentRelationshipOther ?? null, dto.studentPhone ?? null,
      dto.email ?? null, dto.address ?? null,
      dto.registrationDate, dto.notes ?? null,
      dto.profilePicturePath ?? null, dto.barcodeValue ?? studentCode,
      dto.walletBalance ?? 0, now, now,
    ]
  );

  const student = await getStudentById(result.lastInsertRowId);
  if (!student) throw new Error('فشل في حفظ الطالب');
  return student;
}

export async function updateStudent(dto: UpdateStudentDto): Promise<Student> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  await db.runAsync(
    `UPDATE students SET
       full_name = COALESCE(?, full_name),
       gender = COALESCE(?, gender),
       date_of_birth = COALESCE(?, date_of_birth),
       school = COALESCE(?, school),
       grade = COALESCE(?, grade),
       academic_level = COALESCE(?, academic_level),
       parent_name = COALESCE(?, parent_name),
       parent_phone = COALESCE(?, parent_phone),
       parent_relationship = COALESCE(?, parent_relationship),
       student_phone = COALESCE(?, student_phone),
       email = COALESCE(?, email),
       address = COALESCE(?, address),
       notes = COALESCE(?, notes),
       updated_at = ?
     WHERE id = ?`,
    [
      dto.fullName ?? null, dto.gender ?? null,
      dto.dateOfBirth ?? null, dto.school ?? null,
      dto.grade ?? null, dto.academicLevel ?? null,
      dto.parentName ?? null, dto.parentPhone ?? null,
      dto.parentRelationship ?? null, dto.studentPhone ?? null,
      dto.email ?? null, dto.address ?? null,
      dto.notes ?? null, now, dto.id,
    ]
  );

  const student = await getStudentById(dto.id);
  if (!student) throw new Error('الطالب غير موجود');
  return student;
}

export async function deactivateStudent(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    "UPDATE students SET is_active = 0, updated_at = ? WHERE id = ?",
    [new Date().toISOString(), id]
  );
}

export async function getStudentsCount(branchId: number): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ cnt: number }>(
    'SELECT COUNT(*) AS cnt FROM students WHERE branch_id = ? AND is_active = 1',
    [branchId]
  );
  return row?.cnt ?? 0;
}
