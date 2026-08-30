/**
 * Auth Service — mirrors desktop auth.service.ts logic
 * Uses bcryptjs for password hashing (no native deps needed on mobile)
 */
import * as bcrypt from 'bcryptjs';
import { getDatabase } from '@db/schema';
import type { UserPublic, RoleName } from '@entity/index';

export interface Session {
  user: UserPublic;
  token: string;
}

function generateToken(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export async function login(username: string, password: string): Promise<Session> {
  const db = await getDatabase();

  const row = await db.getFirstAsync<{
    id: number;
    branch_id: number | null;
    role_id: number;
    role_name: string;
    username: string;
    password_hash: string;
    full_name: string;
    is_active: number;
    last_login_at: string | null;
  }>(
    `SELECT u.*, r.name AS role_name
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.username = ? AND u.is_active = 1`,
    [username]
  );

  if (!row) throw new Error('اسم المستخدم أو كلمة المرور غير صحيحة');

  const valid = await bcrypt.compare(password, row.password_hash);
  if (!valid) throw new Error('اسم المستخدم أو كلمة المرور غير صحيحة');

  await db.runAsync(
    'UPDATE users SET last_login_at = ? WHERE id = ?',
    [new Date().toISOString(), row.id]
  );

  const user: UserPublic = {
    id: row.id,
    branchId: row.branch_id,
    roleId: row.role_id,
    roleName: row.role_name as RoleName,
    username: row.username,
    fullName: row.full_name,
    isActive: true,
    lastLoginAt: new Date().toISOString(),
  };

  return { user, token: generateToken() };
}

export async function createInitialAdmin(
  username: string,
  password: string,
  fullName: string
): Promise<void> {
  const db = await getDatabase();

  const existing = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM users WHERE username = ?',
    [username]
  );
  if (existing) return;

  const hash = await bcrypt.hash(password, 12);

  const role = await db.getFirstAsync<{ id: number }>(
    "SELECT id FROM roles WHERE name = 'admin'"
  );
  const branch = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM branches LIMIT 1'
  );

  if (!role || !branch) throw new Error('الأدوار أو الفروع غير مهيأة');

  await db.runAsync(
    `INSERT INTO users (branch_id, role_id, username, password_hash, full_name, is_active)
     VALUES (?, ?, ?, ?, ?, 1)`,
    [branch.id, role.id, username, hash, fullName]
  );
}

export async function changePassword(
  userId: number,
  oldPassword: string,
  newPassword: string
): Promise<void> {
  const db = await getDatabase();

  const row = await db.getFirstAsync<{ password_hash: string }>(
    'SELECT password_hash FROM users WHERE id = ?',
    [userId]
  );
  if (!row) throw new Error('المستخدم غير موجود');

  const valid = await bcrypt.compare(oldPassword, row.password_hash);
  if (!valid) throw new Error('كلمة المرور الحالية غير صحيحة');

  const hash = await bcrypt.hash(newPassword, 12);
  await db.runAsync(
    'UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?',
    [hash, new Date().toISOString(), userId]
  );
}
