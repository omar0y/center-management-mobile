/**
 * Exam & Quiz Service — mirrors desktop exam.service.ts & short-quiz.service.ts
 */
import { getDatabase } from '@db/schema';
import type { Exam, ExamResult, ShortQuiz, ShortQuizResult } from '@entity/index';
export type { Exam, ExamResult, ShortQuiz, ShortQuizResult } from '@entity/index';

export async function getExams(branchId: number): Promise<(Exam & { groupName: string })[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT e.*, g.name AS group_name
     FROM exams e
     JOIN groups g ON g.id = e.group_id
     WHERE e.branch_id = ?
     ORDER BY e.exam_date DESC`,
    [branchId]
  );
  return rows.map(r => ({
    id: r.id as number,
    branchId: r.branch_id as number,
    groupId: r.group_id as number,
    subjectId: r.subject_id as number | null,
    teacherId: r.teacher_id as number | null,
    examName: r.exam_name as string,
    examDate: r.exam_date as string,
    fullMark: r.full_mark as number,
    passMark: r.pass_mark as number | null,
    notes: r.notes as string | null,
    createdBy: r.created_by as number | null,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string | undefined,
    groupName: r.group_name as string,
  }));
}

export async function createExam(data: {
  branchId: number;
  groupId: number;
  examName: string;
  examDate: string;
  fullMark: number;
  passMark?: number;
  notes?: string;
  createdBy?: number;
}): Promise<Exam> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  const res = await db.runAsync(
    `INSERT INTO exams (branch_id, group_id, exam_name, exam_date, full_mark, pass_mark, notes, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.branchId,
      data.groupId,
      data.examName,
      data.examDate,
      data.fullMark,
      data.passMark ?? null,
      data.notes ?? null,
      data.createdBy ?? null,
      now,
      now,
    ]
  );

  const exam = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM exams WHERE id = ?',
    [res.lastInsertRowId]
  );
  return exam as unknown as Exam;
}

export async function getExamResults(examId: number): Promise<(ExamResult & { studentName: string; studentCode: string })[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT er.*, s.full_name AS student_name, s.student_code
     FROM exam_results er
     JOIN students s ON s.id = er.student_id
     WHERE er.exam_id = ?
     ORDER BY er.grade DESC, s.full_name`,
    [examId]
  );
  return rows.map(r => ({
    id: r.id as number,
    examId: r.exam_id as number,
    studentId: r.student_id as number,
    grade: r.grade as number | null,
    rank: r.rank as number | null,
    status: r.status as ExamResult['status'],
    notes: r.notes as string | null,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string | undefined,
    studentName: r.student_name as string,
    studentCode: r.student_code as string,
  }));
}

export async function recordExamGrade(
  examId: number,
  studentId: number,
  grade: number,
  status: ExamResult['status'] = 'pass',
  notes?: string
): Promise<void> {
  const db = await getDatabase();
  const now = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO exam_results (exam_id, student_id, grade, status, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(exam_id, student_id)
     DO UPDATE SET grade = excluded.grade, status = excluded.status, notes = excluded.notes, updated_at = excluded.updated_at`,
    [examId, studentId, grade, status, notes ?? null, now, now]
  );
}
