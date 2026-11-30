import express from 'express';
import cors from 'cors';
import { initDatabase } from './db.js';
import {
  getAllBatches,
  saveBatch,
  deleteBatch,
  getAllStudents,
  getStudentById,
  saveStudent,
  bulkSaveStudents,
  deleteStudent,
  getMultiYearStats,
  authenticateUser,
  registerUser,
  seedDefaultUsers,
  transferStudentBatch,
  getBatchTransfers
} from './repository.js';
import { DEFAULT_BATCHES, INITIAL_STUDENTS } from '../src/data/mockData.js';

// Initialize DB schema and seed default accounts
initDatabase();
seedDefaultUsers();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Authentication API
app.post('/api/auth/login', (req, res) => {
  try {
    const { emailOrRoll, password } = req.body;
    if (!emailOrRoll || !password) {
      return res.status(400).json({ error: 'Email/Roll Number and Password are required.' });
    }

    const authResult = authenticateUser(emailOrRoll, password);
    if (!authResult.success) {
      return res.status(401).json({ error: authResult.error });
    }

    res.json(authResult.user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/register', (req, res) => {
  try {
    const { name, rollNo, class: studentClass, password } = req.body;
    if (!name || !rollNo || !password) {
      return res.status(400).json({ error: 'Name, Roll Number, and Password are required.' });
    }

    const cleanRoll = rollNo.toUpperCase().trim();
    const newUser = registerUser({
      id: `USER_${cleanRoll}`,
      email: `${cleanRoll.toLowerCase()}@cseiot.edu`,
      password: password,
      name: name.trim(),
      role: 'Student',
      roleLabel: `Undergraduate Student (${studentClass || 'SE'})`,
      designation: `Roll: ${cleanRoll} (${studentClass || 'SE'} Engineering)`,
      rollNo: cleanRoll,
      class: studentClass || 'SE',
      canUpload: false,
      canExport: false,
      avatar: name.split(' ').map(n => n[0]).join('').slice(0, 2),
      badgeColor: 'emerald'
    });

    res.status(201).json(newUser);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/demo-credentials', (req, res) => {
  res.json({
    hod: { email: 'hod@cseiot.edu', defaultPass: 'hod@2026', role: 'HOD / Author' },
    faculty: { email: 'faculty@cseiot.edu', defaultPass: 'faculty@2026', role: 'Course Faculty' },
    student: { email: 'student@cseiot.edu', rollNo: '124AX024', defaultPass: 'student@2026', role: 'Student' },
    universalDemoPassword: 'audit@2026'
  });
});

// Batches API
app.get('/api/batches', (req, res) => {
  try {
    const batches = getAllBatches();
    res.json(batches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/batches', (req, res) => {
  try {
    const saved = saveBatch(req.body);
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/batches/:id', (req, res) => {
  try {
    deleteBatch(req.params.id);
    res.json({ success: true, deletedId: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Students API
app.get('/api/students', (req, res) => {
  try {
    const filters = {
      batch: req.query.batch,
      class: req.query.class
    };
    const students = getAllStudents(filters);
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/students/:id', (req, res) => {
  try {
    const student = getStudentById(req.params.id);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    res.json(student);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/students', (req, res) => {
  try {
    const saved = saveStudent(req.body);
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/students/:id', (req, res) => {
  try {
    deleteStudent(req.params.id);
    res.json({ success: true, deletedId: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Transfer Student to another Batch (Year-Down / Remedial Transfer)
app.post('/api/students/:id/transfer-batch', (req, res) => {
  try {
    const { toBatchId, reason, transferredBy } = req.body;
    if (!toBatchId) {
      return res.status(400).json({ error: 'Target batch ID is required.' });
    }
    const updatedStudent = transferStudentBatch(
      req.params.id,
      toBatchId,
      reason || 'Year-Down (ATKT Overlimit)',
      transferredBy || 'HOD / Author'
    );
    res.json({ success: true, student: updatedStudent });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get Cohort Transfers Audit Log
app.get('/api/batch-transfers', (req, res) => {
  try {
    const transfers = getBatchTransfers();
    res.json(transfers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Bulk upload / save students (for multiple years & batches)
app.post('/api/students/bulk', (req, res) => {
  try {
    const { students, batchId, logInfo } = req.body;
    if (!Array.isArray(students)) {
      return res.status(400).json({ error: 'Expected an array of students' });
    }
    const result = bulkSaveStudents(students, batchId, logInfo || {});
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Multi-year comparative stats
app.get('/api/stats/multi-year', (req, res) => {
  try {
    const stats = getMultiYearStats();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Reset database to initial baseline
app.post('/api/reset', (req, res) => {
  try {
    // Re-seed default batches
    for (const b of DEFAULT_BATCHES) {
      saveBatch(b);
    }
    // Re-seed default 2024-2028 students
    bulkSaveStudents(INITIAL_STUDENTS, '2024-2028', {
      filename: 'official_gazette_2024_2028.xlsx',
      uploadedBy: 'HOD / Administrator',
      semesterNumber: 4
    });
    res.json({ success: true, message: 'Database reset to initial baseline' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`🌐 Academic Audit Backend Server listening on http://localhost:${PORT}`);
});
