import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'audit.sqlite');
const db = new Database(dbPath);

// Enable foreign keys and WAL mode for high concurrency
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS batches (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      academic_years TEXT,
      entry_year INTEGER,
      grad_year INTEGER,
      active_semesters TEXT,
      current_semester INTEGER,
      description TEXT,
      is_real_data INTEGER DEFAULT 0,
      scheme TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      batch_id TEXT NOT NULL,
      roll_no TEXT NOT NULL,
      seat_no TEXT,
      prn TEXT,
      name TEXT NOT NULL,
      gender TEXT DEFAULT 'Not Specified',
      class TEXT DEFAULT 'SE',
      elective TEXT,
      attendance REAL DEFAULT 85,
      active_backlogs INTEGER DEFAULT 0,
      cgpa REAL DEFAULT 0.0,
      percentage REAL DEFAULT 0.0,
      total_marks REAL DEFAULT 0,
      max_total_marks REAL DEFAULT 0,
      earned_credits REAL DEFAULT 0,
      earned_credit_points REAL DEFAULT 0,
      result TEXT DEFAULT 'P',
      performance_tier TEXT DEFAULT 'First Class',
      domain_scores TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (batch_id) REFERENCES batches(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_students_batch ON students(batch_id);
    CREATE INDEX IF NOT EXISTS idx_students_roll ON students(roll_no);
    CREATE INDEX IF NOT EXISTS idx_students_class ON students(class);

    CREATE TABLE IF NOT EXISTS semester_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL,
      semester_number INTEGER NOT NULL,
      academic_year TEXT,
      sgpa REAL DEFAULT 0.0,
      earned_credits REAL DEFAULT 0,
      total_credits REAL DEFAULT 0,
      backlogs INTEGER DEFAULT 0,
      status TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(student_id, semester_number),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sem_results_student ON semester_results(student_id);

    CREATE TABLE IF NOT EXISTS subject_marks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL,
      semester_number INTEGER NOT NULL,
      subject_code TEXT NOT NULL,
      subject_name TEXT NOT NULL,
      short_name TEXT,
      credits REAL DEFAULT 3,
      faculty TEXT,
      marks REAL NOT NULL,
      max_marks REAL DEFAULT 100,
      grade TEXT,
      points REAL DEFAULT 0,
      is_backlog INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(student_id, semester_number, subject_code),
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_subj_marks_lookup ON subject_marks(student_id, semester_number);
    CREATE INDEX IF NOT EXISTS idx_subj_code ON subject_marks(subject_code);

    CREATE TABLE IF NOT EXISTS upload_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT,
      batch_id TEXT,
      semester_number INTEGER,
      record_count INTEGER,
      uploaded_by TEXT,
      uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      role_label TEXT,
      designation TEXT,
      roll_no TEXT,
      class TEXT,
      can_upload INTEGER DEFAULT 0,
      can_export INTEGER DEFAULT 0,
      avatar TEXT,
      badge_color TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_users_roll ON users(roll_no);

    CREATE TABLE IF NOT EXISTS student_batch_transfers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL,
      student_name TEXT NOT NULL,
      roll_no TEXT NOT NULL,
      from_batch_id TEXT NOT NULL,
      to_batch_id TEXT NOT NULL,
      reason TEXT,
      transferred_by TEXT,
      transfer_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_transfers_student ON student_batch_transfers(student_id);
  `);

  // Safe migration for existing database columns
  try { db.exec(`ALTER TABLE students ADD COLUMN status TEXT DEFAULT 'Active';`); } catch {}
  try { db.exec(`ALTER TABLE students ADD COLUMN original_batch_id TEXT;`); } catch {}
  try { db.exec(`ALTER TABLE students ADD COLUMN transfer_reason TEXT;`); } catch {}
  try { db.exec(`ALTER TABLE subject_marks ADD COLUMN exam_stage TEXT DEFAULT 'Regular';`); } catch {}
  try { db.exec(`ALTER TABLE subject_marks ADD COLUMN cleared_in_stage TEXT;`); } catch {}
  try { db.exec(`ALTER TABLE subject_marks ADD COLUMN attempts_history TEXT;`); } catch {}
}

export default db;
