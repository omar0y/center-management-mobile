/**
 * SQLite Database — schema creation & migration runner.
 * Mirrors the PostgreSQL schema from the desktop app.
 */
import * as SQLite from 'expo-sqlite';

let _db: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (_db) return _db;
  _db = await SQLite.openDatabaseAsync('center_management.db');
  await _db.execAsync('PRAGMA journal_mode = WAL;');
  await _db.execAsync('PRAGMA foreign_keys = ON;');
  return _db;
}

export async function runMigrations(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      version    TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  for (const migration of MIGRATIONS) {
    const existing = await db.getFirstAsync<{ id: number }>(
      'SELECT id FROM schema_migrations WHERE version = ?',
      [migration.version]
    );
    if (!existing) {
      await db.execAsync(migration.sql);
      await db.runAsync(
        'INSERT INTO schema_migrations (version) VALUES (?)',
        [migration.version]
      );
    }
  }
}

// ── Migrations ─────────────────────────────────────────────────────────────────

const MIGRATIONS: { version: string; sql: string }[] = [
  {
    version: '001_auth_settings_branches',
    sql: `
      CREATE TABLE IF NOT EXISTS branches (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_code TEXT    NOT NULL UNIQUE,
        name        TEXT    NOT NULL,
        address     TEXT,
        phone       TEXT,
        is_active   INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
        created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS roles (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        name        TEXT    NOT NULL UNIQUE,
        description TEXT,
        created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS users (
        id              INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id       INTEGER REFERENCES branches(id) ON DELETE SET NULL,
        role_id         INTEGER NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
        username        TEXT    NOT NULL UNIQUE,
        password_hash   TEXT    NOT NULL,
        full_name       TEXT    NOT NULL,
        is_active       INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
        last_login_at   TEXT,
        created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS settings (
        id        INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id INTEGER REFERENCES branches(id) ON DELETE CASCADE,
        key       TEXT    NOT NULL,
        value     TEXT,
        updated_at TEXT   NOT NULL DEFAULT (datetime('now')),
        UNIQUE (branch_id, key)
      );
    `,
  },
  {
    version: '002_academic_core',
    sql: `
      CREATE TABLE IF NOT EXISTS students (
        id                        INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id                 INTEGER NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
        student_code              TEXT    NOT NULL UNIQUE,
        full_name                 TEXT    NOT NULL,
        full_name_key             TEXT,
        gender                    TEXT    CHECK (gender IN ('male','female','other')),
        date_of_birth             TEXT,
        school                    TEXT,
        grade                     TEXT,
        academic_level            TEXT    CHECK (academic_level IN ('elementary','middle','high')),
        parent_name               TEXT,
        parent_phone              TEXT,
        parent_relationship       TEXT    CHECK (parent_relationship IN ('father','mother','brother','other')),
        parent_relationship_other TEXT,
        student_phone             TEXT,
        email                     TEXT,
        address                   TEXT,
        registration_date         TEXT    NOT NULL DEFAULT (date('now')),
        notes                     TEXT,
        profile_picture_path      TEXT,
        barcode_value             TEXT    UNIQUE,
        wallet_balance            REAL    NOT NULL DEFAULT 0,
        is_active                 INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
        created_at                TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at                TEXT    NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_students_branch_id    ON students(branch_id);
      CREATE INDEX IF NOT EXISTS idx_students_full_name    ON students(full_name);
      CREATE INDEX IF NOT EXISTS idx_students_parent_phone ON students(parent_phone);
      CREATE INDEX IF NOT EXISTS idx_students_is_active    ON students(is_active);

      CREATE TABLE IF NOT EXISTS subjects (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id   INTEGER NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
        name        TEXT    NOT NULL,
        description TEXT,
        is_active   INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
        created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
        UNIQUE (branch_id, name)
      );

      CREATE TABLE IF NOT EXISTS classrooms (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id   INTEGER NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
        name        TEXT    NOT NULL,
        capacity    INTEGER CHECK (capacity IS NULL OR capacity > 0),
        notes       TEXT,
        is_active   INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
        created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
        UNIQUE (branch_id, name)
      );

      CREATE TABLE IF NOT EXISTS groups (
        id             INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id      INTEGER NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
        teacher_id     INTEGER NOT NULL,
        subject_id     INTEGER NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
        classroom_id   INTEGER REFERENCES classrooms(id) ON DELETE SET NULL,
        group_code     TEXT    NOT NULL UNIQUE,
        name           TEXT    NOT NULL,
        academic_level TEXT    CHECK (academic_level IN ('elementary','middle','high')),
        grade          TEXT,
        max_students   INTEGER NOT NULL DEFAULT 20 CHECK (max_students > 0),
        monthly_fee    REAL    NOT NULL DEFAULT 0,
        billing_type   TEXT    NOT NULL DEFAULT 'monthly' CHECK (billing_type IN ('monthly','per_session')),
        session_price  REAL    NOT NULL DEFAULT 0,
        schedule_days  TEXT    NOT NULL DEFAULT '[]',
        start_time     TEXT,
        end_time       TEXT,
        start_date     TEXT,
        end_date       TEXT,
        academic_year  TEXT,
        is_active      INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
        created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at     TEXT    NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_groups_branch_id  ON groups(branch_id);
      CREATE INDEX IF NOT EXISTS idx_groups_is_active  ON groups(is_active);

      CREATE TABLE IF NOT EXISTS student_groups (
        id               INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id       INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        group_id         INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
        enrolled_at      TEXT    NOT NULL DEFAULT (datetime('now')),
        status           TEXT    NOT NULL DEFAULT 'active' CHECK (status IN ('active','transferred','withdrawn','completed')),
        total_fees       REAL    NOT NULL DEFAULT 0,
        discount         REAL    NOT NULL DEFAULT 0,
        paid_amount      REAL    NOT NULL DEFAULT 0,
        remaining_amount REAL    NOT NULL DEFAULT 0,
        notes            TEXT,
        created_at       TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at       TEXT    NOT NULL DEFAULT (datetime('now')),
        UNIQUE (student_id, group_id)
      );
      CREATE INDEX IF NOT EXISTS idx_student_groups_student_id ON student_groups(student_id);
      CREATE INDEX IF NOT EXISTS idx_student_groups_group_id   ON student_groups(group_id);
    `,
  },
  {
    version: '003_financial',
    sql: `
      CREATE TABLE IF NOT EXISTS payments (
        id               INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id        INTEGER NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
        student_id       INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        student_group_id INTEGER REFERENCES student_groups(id) ON DELETE SET NULL,
        total_fees       REAL    NOT NULL DEFAULT 0,
        discount         REAL    NOT NULL DEFAULT 0,
        paid_amount      REAL    NOT NULL DEFAULT 0,
        remaining_amount REAL    NOT NULL DEFAULT 0,
        payment_date     TEXT    NOT NULL DEFAULT (date('now')),
        payment_method   TEXT    NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash','card','bank_transfer','mobile_wallet','other')),
        notes            TEXT,
        collected_by     INTEGER REFERENCES users(id) ON DELETE SET NULL,
        status           TEXT    NOT NULL DEFAULT 'COMPLETED' CHECK (status IN ('COMPLETED','DEFERRED','OVERDUE','CANCELLED')),
        due_date         TEXT,
        wallet_amount_used REAL  NOT NULL DEFAULT 0,
        created_at       TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at       TEXT    NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_payments_branch_id  ON payments(branch_id);
      CREATE INDEX IF NOT EXISTS idx_payments_student_id ON payments(student_id);
      CREATE INDEX IF NOT EXISTS idx_payments_date       ON payments(payment_date);

      CREATE TABLE IF NOT EXISTS wallet_transactions (
        id               INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id        INTEGER NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
        student_id       INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        type             TEXT    NOT NULL CHECK (type IN ('DEPOSIT','WITHDRAWAL','PAYMENT_DEDUCTION','REFUND','OVERPAYMENT')),
        amount           REAL    NOT NULL,
        balance_before   REAL    NOT NULL,
        balance_after    REAL    NOT NULL,
        related_payment_id INTEGER REFERENCES payments(id) ON DELETE SET NULL,
        description      TEXT,
        payment_method   TEXT,
        created_by       INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at       TEXT    NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS expenses (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id    INTEGER NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
        expense_name TEXT    NOT NULL,
        amount       REAL    NOT NULL CHECK (amount > 0),
        expense_date TEXT    NOT NULL DEFAULT (date('now')),
        category     TEXT    NOT NULL DEFAULT 'other',
        notes        TEXT,
        teacher_id   INTEGER,
        created_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at   TEXT    NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_expenses_branch_id    ON expenses(branch_id);
      CREATE INDEX IF NOT EXISTS idx_expenses_expense_date ON expenses(expense_date);
    `,
  },
  {
    version: '004_attendance',
    sql: `
      CREATE TABLE IF NOT EXISTS attendance (
        id                     INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id              INTEGER NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
        student_id             INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        group_id               INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
        attendance_date        TEXT    NOT NULL,
        status                 TEXT    NOT NULL DEFAULT 'present' CHECK (status IN ('present','absent','late','excused')),
        check_in_time          TEXT,
        notes                  TEXT,
        recorded_by            INTEGER REFERENCES users(id) ON DELETE SET NULL,
        is_compensation        INTEGER NOT NULL DEFAULT 0 CHECK (is_compensation IN (0, 1)),
        home_group_id          INTEGER REFERENCES groups(id) ON DELETE SET NULL,
        compensated_in_group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
        created_at             TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at             TEXT    NOT NULL DEFAULT (datetime('now')),
        UNIQUE (student_id, group_id, attendance_date)
      );
      CREATE INDEX IF NOT EXISTS idx_attendance_branch_id       ON attendance(branch_id);
      CREATE INDEX IF NOT EXISTS idx_attendance_student_id      ON attendance(student_id);
      CREATE INDEX IF NOT EXISTS idx_attendance_group_id        ON attendance(group_id);
      CREATE INDEX IF NOT EXISTS idx_attendance_date            ON attendance(attendance_date);
    `,
  },
  {
    version: '005_exams_quizzes',
    sql: `
      CREATE TABLE IF NOT EXISTS exams (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id    INTEGER NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
        group_id     INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
        subject_id   INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
        teacher_id   INTEGER,
        exam_name    TEXT    NOT NULL,
        exam_date    TEXT    NOT NULL,
        full_mark    REAL    NOT NULL DEFAULT 100,
        pass_mark    REAL,
        notes        TEXT,
        created_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at   TEXT    NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS exam_results (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        exam_id    INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        grade      REAL,
        rank       INTEGER,
        status     TEXT    NOT NULL DEFAULT 'pending' CHECK (status IN ('pass','fail','absent','pending')),
        notes      TEXT,
        created_at TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT    NOT NULL DEFAULT (datetime('now')),
        UNIQUE (exam_id, student_id)
      );

      CREATE TABLE IF NOT EXISTS short_quizzes (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id    INTEGER NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
        group_id     INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
        subject_id   INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
        quiz_name    TEXT    NOT NULL,
        quiz_date    TEXT    NOT NULL,
        full_mark    REAL    NOT NULL DEFAULT 10,
        pass_mark    REAL,
        notes        TEXT,
        created_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
        source       TEXT    DEFAULT 'manual' CHECK (source IN ('manual','auto_recitation')),
        sync_attendance_from_results INTEGER NOT NULL DEFAULT 0,
        created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at   TEXT    NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS short_quiz_results (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        quiz_id    INTEGER NOT NULL REFERENCES short_quizzes(id) ON DELETE CASCADE,
        student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        grade      REAL,
        rank       INTEGER,
        status     TEXT    NOT NULL DEFAULT 'pending' CHECK (status IN ('pass','fail','absent','pending')),
        notes      TEXT,
        created_at TEXT    NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT    NOT NULL DEFAULT (datetime('now')),
        UNIQUE (quiz_id, student_id)
      );
    `,
  },
  {
    version: '006_notifications_activity',
    sql: `
      CREATE TABLE IF NOT EXISTS notifications (
        id             INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id      INTEGER REFERENCES branches(id) ON DELETE CASCADE,
        user_id        INTEGER REFERENCES users(id) ON DELETE CASCADE,
        type           TEXT    NOT NULL,
        title          TEXT    NOT NULL,
        message        TEXT    NOT NULL,
        reference_type TEXT,
        reference_id   INTEGER,
        is_read        INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
        created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
        read_at        TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_notifications_user_id  ON notifications(user_id);
      CREATE INDEX IF NOT EXISTS idx_notifications_is_read  ON notifications(is_read);

      CREATE TABLE IF NOT EXISTS activity_logs (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        branch_id   INTEGER REFERENCES branches(id) ON DELETE CASCADE,
        user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
        action      TEXT    NOT NULL,
        entity_type TEXT,
        entity_id   INTEGER,
        details     TEXT,
        created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
      );
    `,
  },
  {
    version: '007_sync_queue',
    sql: `
      -- Offline sync queue: stores operations to push to Supabase when online
      CREATE TABLE IF NOT EXISTS sync_queue (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        table_name  TEXT    NOT NULL,
        operation   TEXT    NOT NULL CHECK (operation IN ('INSERT','UPDATE','DELETE')),
        record_id   INTEGER NOT NULL,
        payload     TEXT    NOT NULL,
        created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
        synced_at   TEXT,
        sync_error  TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_sync_queue_unsynced ON sync_queue(synced_at) WHERE synced_at IS NULL;
    `,
  },
  {
    version: '008_seed_rbac',
    sql: `
      INSERT OR IGNORE INTO roles (name, description) VALUES
        ('admin',       'مدير النظام — صلاحيات كاملة'),
        ('manager',     'مدير السنتر'),
        ('receptionist','موظف استقبال'),
        ('teacher',     'مدرس');

      INSERT OR IGNORE INTO branches (branch_code, name, is_active) VALUES
        ('MAIN', 'الفرع الرئيسي', 1);
    `,
  },
];
