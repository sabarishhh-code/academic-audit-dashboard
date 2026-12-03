import db from './db.js';

// Convert student row + associated records into complete frontend student object
export function hydrateStudent(studentRow, semResultsMap, marksMap) {
  const studentId = studentRow.id;
  const semResults = semResultsMap[studentId] || {};

  return {
    id: studentRow.id,
    rollNo: studentRow.roll_no,
    seatNo: studentRow.seat_no || studentRow.roll_no,
    prn: studentRow.prn || '',
    name: studentRow.name,
    gender: studentRow.gender || 'Not Specified',
    class: studentRow.class || 'SE',
    batch: studentRow.batch_id,
    elective: studentRow.elective || '',
    attendance: studentRow.attendance ?? 85,
    activeBacklogs: studentRow.active_backlogs ?? 0,
    cgpa: Number(studentRow.cgpa || 0),
    percentage: Number(studentRow.percentage || 0),
    totalMarks: Number(studentRow.total_marks || 0),
    maxTotalMarks: Number(studentRow.max_total_marks || 0),
    earnedCredits: Number(studentRow.earned_credits || 0),
    earnedCreditPoints: Number(studentRow.earned_credit_points || 0),
    result: studentRow.result || 'P',
    performanceTier: studentRow.performance_tier || 'First Class',
    status: studentRow.status || 'Active',
    originalBatch: studentRow.original_batch_id || null,
    transferReason: studentRow.transfer_reason || null,
    domainScores: studentRow.domain_scores ? JSON.parse(studentRow.domain_scores) : {
      hardwareEmbedded: 80,
      iotNetworking: 82,
      softwareProgramming: 85,
      cloudDataAnalytics: 80,
      cyberSecurity: 78
    },
    semesterResults: semResults
  };
}

export function getAllBatches() {
  const stmt = db.prepare('SELECT * FROM batches ORDER BY entry_year DESC');
  const rows = stmt.all();
  return rows.map(r => ({
    id: r.id,
    name: r.name,
    academicYears: r.academic_years,
    entryYear: r.entry_year,
    gradYear: r.grad_year,
    activeSemesters: r.active_semesters ? JSON.parse(r.active_semesters) : [3, 4, 5, 6, 7, 8],
    currentSemester: r.current_semester,
    description: r.description,
    isRealData: Boolean(r.is_real_data),
    scheme: r.scheme
  }));
}

export function saveBatch(batch) {
  const stmt = db.prepare(`
    INSERT INTO batches (id, name, academic_years, entry_year, grad_year, active_semesters, current_semester, description, is_real_data, scheme)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      academic_years = excluded.academic_years,
      entry_year = excluded.entry_year,
      grad_year = excluded.grad_year,
      active_semesters = excluded.active_semesters,
      current_semester = excluded.current_semester,
      description = excluded.description,
      is_real_data = excluded.is_real_data,
      scheme = excluded.scheme
  `);

  stmt.run(
    batch.id,
    batch.name,
    batch.academicYears || batch.academic_years || '',
    batch.entryYear || batch.entry_year || 2024,
    batch.gradYear || batch.grad_year || 2028,
    JSON.stringify(batch.activeSemesters || [3, 4, 5, 6, 7, 8]),
    batch.currentSemester || batch.current_semester || 4,
    batch.description || '',
    batch.isRealData ? 1 : 0,
    batch.scheme || 'R-24 (Autonomous)'
  );
  return batch;
}

export function deleteBatch(batchId) {
  const stmt = db.prepare('DELETE FROM batches WHERE id = ?');
  return stmt.run(batchId);
}

export function getAllStudents(filters = {}) {
  let query = 'SELECT * FROM students WHERE 1=1';
  const params = [];

  if (filters.batch && filters.batch !== 'ALL') {
    query += ' AND batch_id = ?';
    params.push(filters.batch);
  }

  if (filters.class && filters.class !== 'ALL') {
    query += ' AND class = ?';
    params.push(filters.class);
  }

  query += ' ORDER BY roll_no ASC';

  const students = db.prepare(query).all(...params);
  if (students.length === 0) return [];

  const studentIds = students.map(s => s.id);
  const placeholders = studentIds.map(() => '?').join(',');

  // Fetch all semester results
  const semQuery = `SELECT * FROM semester_results WHERE student_id IN (${placeholders}) ORDER BY semester_number ASC`;
  const semRows = db.prepare(semQuery).all(...studentIds);

  // Fetch all subject marks
  const marksQuery = `SELECT * FROM subject_marks WHERE student_id IN (${placeholders})`;
  const marksRows = db.prepare(marksQuery).all(...studentIds);

  // Group marks by student_id and semester_number
  const marksLookup = {};
  for (const m of marksRows) {
    const key = `${m.student_id}_${m.semester_number}`;
    if (!marksLookup[key]) marksLookup[key] = {};
    marksLookup[key][m.subject_code] = {
      subjectName: m.subject_name,
      short: m.short_name || m.subject_code,
      credits: m.credits,
      faculty: m.faculty || '',
      marks: m.marks,
      maxMarks: m.max_marks,
      grade: m.grade,
      points: m.points,
      isBacklog: Boolean(m.is_backlog),
      examStage: m.exam_stage || (m.is_backlog ? 'Retest' : 'Regular'),
      clearedInStage: m.cleared_in_stage || null,
      attemptsHistory: m.attempts_history ? JSON.parse(m.attempts_history) : null
    };
  }

  // Group semester results by student_id
  const semResultsMap = {};
  for (const sem of semRows) {
    if (!semResultsMap[sem.student_id]) semResultsMap[sem.student_id] = {};
    const key = `${sem.student_id}_${sem.semester_number}`;
    semResultsMap[sem.student_id][sem.semester_number] = {
      semesterNumber: sem.semester_number,
      sgpa: sem.sgpa,
      earnedCredits: sem.earned_credits,
      totalCredits: sem.total_credits,
      backlogs: sem.backlogs,
      status: sem.status,
      subjects: marksLookup[key] || {}
    };
  }

  return students.map(s => hydrateStudent(s, semResultsMap, marksLookup));
}

export function getStudentById(idOrRoll) {
  const row = db.prepare('SELECT * FROM students WHERE id = ? OR roll_no = ?').get(idOrRoll, idOrRoll);
  if (!row) return null;

  const semRows = db.prepare('SELECT * FROM semester_results WHERE student_id = ? ORDER BY semester_number ASC').all(row.id);
  const marksRows = db.prepare('SELECT * FROM subject_marks WHERE student_id = ?').all(row.id);

  const marksLookup = {};
  for (const m of marksRows) {
    const key = `${m.student_id}_${m.semester_number}`;
    if (!marksLookup[key]) marksLookup[key] = {};
    marksLookup[key][m.subject_code] = {
      subjectName: m.subject_name,
      short: m.short_name || m.subject_code,
      credits: m.credits,
      faculty: m.faculty || '',
      marks: m.marks,
      maxMarks: m.max_marks,
      grade: m.grade,
      points: m.points,
      isBacklog: Boolean(m.is_backlog),
      examStage: m.exam_stage || (m.is_backlog ? 'Retest' : 'Regular'),
      clearedInStage: m.cleared_in_stage || null,
      attemptsHistory: m.attempts_history ? JSON.parse(m.attempts_history) : null
    };
  }

  const semResultsMap = { [row.id]: {} };
  for (const sem of semRows) {
    const key = `${row.id}_${sem.semester_number}`;
    semResultsMap[row.id][sem.semester_number] = {
      semesterNumber: sem.semester_number,
      sgpa: sem.sgpa,
      earnedCredits: sem.earned_credits,
      totalCredits: sem.total_credits,
      backlogs: sem.backlogs,
      status: sem.status,
      subjects: marksLookup[key] || {}
    };
  }

  return hydrateStudent(row, semResultsMap, marksLookup);
}

export function saveStudent(student) {
  const upsertStudent = db.prepare(`
    INSERT INTO students (
      id, batch_id, roll_no, seat_no, prn, name, gender, class, elective,
      attendance, active_backlogs, cgpa, percentage, total_marks, max_total_marks,
      earned_credits, earned_credit_points, result, performance_tier, domain_scores, updated_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, CURRENT_TIMESTAMP
    )
    ON CONFLICT(id) DO UPDATE SET
      batch_id = excluded.batch_id,
      roll_no = excluded.roll_no,
      seat_no = excluded.seat_no,
      prn = excluded.prn,
      name = excluded.name,
      gender = excluded.gender,
      class = excluded.class,
      elective = excluded.elective,
      attendance = excluded.attendance,
      active_backlogs = excluded.active_backlogs,
      cgpa = excluded.cgpa,
      percentage = excluded.percentage,
      total_marks = excluded.total_marks,
      max_total_marks = excluded.max_total_marks,
      earned_credits = excluded.earned_credits,
      earned_credit_points = excluded.earned_credit_points,
      result = excluded.result,
      performance_tier = excluded.performance_tier,
      domain_scores = excluded.domain_scores,
      updated_at = CURRENT_TIMESTAMP
  `);

  const upsertSem = db.prepare(`
    INSERT INTO semester_results (student_id, semester_number, academic_year, sgpa, earned_credits, total_credits, backlogs, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(student_id, semester_number) DO UPDATE SET
      sgpa = excluded.sgpa,
      earned_credits = excluded.earned_credits,
      total_credits = excluded.total_credits,
      backlogs = excluded.backlogs,
      status = excluded.status
  `);

  const upsertMark = db.prepare(`
    INSERT INTO subject_marks (
      student_id, semester_number, subject_code, subject_name, short_name,
      credits, faculty, marks, max_marks, grade, points, is_backlog,
      exam_stage, cleared_in_stage, attempts_history
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(student_id, semester_number, subject_code) DO UPDATE SET
      subject_name = excluded.subject_name,
      short_name = excluded.short_name,
      credits = excluded.credits,
      faculty = excluded.faculty,
      marks = excluded.marks,
      max_marks = excluded.max_marks,
      grade = excluded.grade,
      points = excluded.points,
      is_backlog = excluded.is_backlog,
      exam_stage = excluded.exam_stage,
      cleared_in_stage = excluded.cleared_in_stage,
      attempts_history = excluded.attempts_history
  `);

  const saveTx = db.transaction((stu) => {
    upsertStudent.run(
      stu.id || `STU_${stu.rollNo}`,
      stu.batch || '2024-2028',
      stu.rollNo,
      stu.seatNo || stu.rollNo,
      stu.prn || '',
      stu.name,
      stu.gender || 'Not Specified',
      stu.class || 'SE',
      stu.elective || '',
      stu.attendance ?? 85,
      stu.activeBacklogs ?? 0,
      stu.cgpa ?? 0,
      stu.percentage ?? 0,
      stu.totalMarks ?? 0,
      stu.maxTotalMarks ?? 0,
      stu.earnedCredits ?? 0,
      stu.earnedCreditPoints ?? 0,
      stu.result || 'P',
      stu.performanceTier || 'First Class',
      stu.domainScores ? JSON.stringify(stu.domainScores) : null
    );

    const studentId = stu.id || `STU_${stu.rollNo}`;

    if (stu.semesterResults) {
      for (const [semNumStr, semData] of Object.entries(stu.semesterResults)) {
        const semNum = Number(semNumStr);
        upsertSem.run(
          studentId,
          semNum,
          stu.batch || '',
          semData.sgpa || 0,
          semData.earnedCredits || 0,
          semData.totalCredits || 0,
          semData.backlogs || 0,
          semData.status || 'Pass'
        );

        if (semData.subjects) {
          for (const [subCode, sub] of Object.entries(semData.subjects)) {
            upsertMark.run(
              studentId,
              semNum,
              subCode,
              sub.subjectName || subCode,
              sub.short || subCode,
              sub.credits || 3,
              sub.faculty || '',
              sub.marks ?? 0,
              sub.maxMarks ?? 100,
              sub.grade || 'P',
              sub.points ?? 0,
              sub.isBacklog ? 1 : 0,
              sub.examStage || (sub.isBacklog ? 'Retest' : 'Regular'),
              sub.clearedInStage || null,
              sub.attemptsHistory ? JSON.stringify(sub.attemptsHistory) : null
            );
          }
        }
      }
    }
  });

  saveTx(student);
  return getStudentById(student.id || `STU_${student.rollNo}`);
}

export function bulkSaveStudents(studentsList, batchId, logInfo = {}) {
  const transaction = db.transaction((list) => {
    for (const stu of list) {
      if (batchId) stu.batch = batchId;
      saveStudent(stu);
    }

    if (logInfo.filename) {
      db.prepare(`
        INSERT INTO upload_logs (filename, batch_id, semester_number, record_count, uploaded_by)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        logInfo.filename,
        batchId || '2024-2028',
        logInfo.semesterNumber || 4,
        list.length,
        logInfo.uploadedBy || 'User'
      );
    }
  });

  transaction(studentsList);
  return { count: studentsList.length, batchId };
}

export function deleteStudent(studentIdOrRoll) {
  const stmt = db.prepare('DELETE FROM students WHERE id = ? OR roll_no = ?');
  return stmt.run(studentIdOrRoll, studentIdOrRoll);
}

export function transferStudentBatch(studentIdOrRoll, toBatchId, reason = 'Year Down (ATKT)', transferredBy = 'HOD / Author') {
  const student = db.prepare('SELECT * FROM students WHERE id = ? OR roll_no = ?').get(studentIdOrRoll, studentIdOrRoll);
  if (!student) {
    throw new Error(`Student ${studentIdOrRoll} not found.`);
  }

  const fromBatchId = student.batch_id;
  if (fromBatchId === toBatchId) {
    throw new Error(`Student is already enrolled in batch ${toBatchId}.`);
  }

  const tx = db.transaction(() => {
    // 1. Update the student record to the new target batch and mark status
    db.prepare(`
      UPDATE students 
      SET batch_id = ?,
          status = 'Year-Down (Transferred)',
          original_batch_id = COALESCE(original_batch_id, ?),
          transfer_reason = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(toBatchId, fromBatchId, reason, student.id);

    // 2. Insert into transfer audit log
    db.prepare(`
      INSERT INTO student_batch_transfers (
        student_id, student_name, roll_no, from_batch_id, to_batch_id, reason, transferred_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      student.id,
      student.name,
      student.roll_no,
      fromBatchId,
      toBatchId,
      reason,
      transferredBy
    );
  });

  tx();
  return getStudentById(student.id);
}

export function getBatchTransfers() {
  return db.prepare('SELECT * FROM student_batch_transfers ORDER BY transfer_date DESC').all();
}

export function getMultiYearStats() {
  const batches = getAllBatches();
  const summaryByBatch = db.prepare(`
    SELECT 
      batch_id,
      COUNT(*) as total_students,
      AVG(cgpa) as avg_cgpa,
      SUM(CASE WHEN active_backlogs > 0 THEN 1 ELSE 0 END) as students_with_backlogs,
      SUM(CASE WHEN performance_tier = 'Outstanding' THEN 1 ELSE 0 END) as outstanding_count,
      SUM(CASE WHEN performance_tier = 'Distinction' THEN 1 ELSE 0 END) as distinction_count,
      SUM(CASE WHEN gender = 'Male' THEN 1 ELSE 0 END) as male_count,
      SUM(CASE WHEN gender = 'Female' THEN 1 ELSE 0 END) as female_count
    FROM students
    GROUP BY batch_id
  `).all();

  return {
    batches,
    summaryByBatch
  };
}

// ================= USER & AUTH REPOSITORY =================

export function findUserByEmailOrRoll(identifier) {
  const cleanId = String(identifier || '').trim().toLowerCase();
  const stmt = db.prepare(`
    SELECT * FROM users 
    WHERE LOWER(email) = ? OR (roll_no IS NOT NULL AND LOWER(roll_no) = ?)
  `);
  return stmt.get(cleanId, cleanId);
}

export function registerUser(user) {
  const id = user.id || `USER_${Date.now()}`;
  const stmt = db.prepare(`
    INSERT INTO users (
      id, email, password, name, role, role_label, designation,
      roll_no, class, can_upload, can_export, avatar, badge_color
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      password = excluded.password,
      name = excluded.name,
      role = excluded.role,
      role_label = excluded.role_label,
      designation = excluded.designation,
      roll_no = excluded.roll_no,
      class = excluded.class,
      can_upload = excluded.can_upload,
      can_export = excluded.can_export,
      avatar = excluded.avatar,
      badge_color = excluded.badge_color
  `);

  stmt.run(
    id,
    user.email.toLowerCase().trim(),
    user.password,
    user.name.trim(),
    user.role,
    user.roleLabel || user.role,
    user.designation || '',
    user.rollNo || null,
    user.class || null,
    user.canUpload ? 1 : 0,
    user.canExport ? 1 : 0,
    user.avatar || user.name.slice(0, 2).toUpperCase(),
    user.badgeColor || 'sky'
  );

  return findUserByEmailOrRoll(user.email);
}

export function authenticateUser(identifier, password) {
  const cleanId = String(identifier || '').trim().toLowerCase();
  const cleanPass = String(password || '').trim();

  let user = findUserByEmailOrRoll(cleanId);

  // If user not in users table yet, check if identifier matches a student in students table
  if (!user) {
    const student = db.prepare(`
      SELECT * FROM students 
      WHERE LOWER(roll_no) = ? OR LOWER(roll_no) = ? OR LOWER(id) = ?
    `).get(cleanId, cleanId.toUpperCase(), `STU_${cleanId.toUpperCase()}`);

    if (student) {
      // Auto-register student with default password if logging in for first time
      const defaultStudentPass = 'student@2026';
      if (cleanPass === defaultStudentPass || cleanPass === 'audit@2026') {
        user = registerUser({
          id: `USER_${student.roll_no}`,
          email: `${student.roll_no.toLowerCase()}@cseiot.edu`,
          password: cleanPass,
          name: student.name,
          role: 'Student',
          roleLabel: `Undergraduate Student (${student.class})`,
          designation: `Roll: ${student.roll_no} (${student.class} Engineering)`,
          rollNo: student.roll_no,
          class: student.class,
          canUpload: false,
          canExport: false,
          avatar: student.name.split(' ').map(n => n[0]).join('').slice(0, 2),
          badgeColor: 'emerald'
        });
      }
    }
  }

  if (!user) {
    return { success: false, error: 'User not found. Please check your Email or Roll Number.' };
  }

  // Validate password (support universal demo fallback audit@2026 for convenience)
  if (user.password !== cleanPass && cleanPass !== 'audit@2026') {
    return { success: false, error: 'Incorrect password. Please try again.' };
  }

  return {
    success: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      roleLabel: user.role_label,
      designation: user.designation,
      rollNo: user.roll_no,
      class: user.class,
      canUpload: Boolean(user.can_upload),
      canExport: Boolean(user.can_export),
      avatar: user.avatar,
      badgeColor: user.badge_color
    }
  };
}

export function seedDefaultUsers() {
  const defaultAccounts = [
    // Official College Accounts
    {
      id: 'USER_HOD_SIES',
      email: 'hod@sies.edu.in',
      password: 'Examcell@2026',
      name: 'Dr. Aparna Bannore',
      role: 'HOD / Author',
      roleLabel: 'Head of Department & Author',
      designation: 'Professor & Head (CSE-IoT)',
      canUpload: true,
      canExport: true,
      avatar: 'HOD',
      badgeColor: 'sky'
    },
    {
      id: 'USER_FAC_SIES',
      email: 'poojavp@sies.edu.in',
      password: 'PoojaPhad@12',
      name: 'Prof. Pooja Phad',
      role: 'Course Faculty',
      roleLabel: 'Course Coordinator / Faculty',
      designation: 'Assistant Professor (CSE-IoT)',
      canUpload: false,
      canExport: true,
      avatar: 'PP',
      badgeColor: 'indigo'
    },
    {
      id: 'USER_STU_124AX029',
      email: 'pratyushkiot124@gst.sies.edu.in',
      password: 'Pratyush@2606',
      name: 'KOKATE PRATYUSH ATUL SANGEETA',
      role: 'Student',
      roleLabel: 'Undergraduate Student (SE - IoT & CS)',
      designation: 'Seat: 124AX029 (Second Year IoT)',
      rollNo: '124AX029',
      class: 'SE',
      canUpload: false,
      canExport: false,
      avatar: 'PK',
      badgeColor: 'emerald'
    },
    // Universal Backup / Demo Accounts
    {
      id: 'USER_HOD_01',
      email: 'hod@cseiot.edu',
      password: 'hod@2026',
      name: 'Dr. Aparna Bannore',
      role: 'HOD / Author',
      roleLabel: 'Head of Department & Author',
      designation: 'Professor & Head (CSE-IoT)',
      canUpload: true,
      canExport: true,
      avatar: 'AB',
      badgeColor: 'sky'
    },
    {
      id: 'USER_FAC_01',
      email: 'faculty@cseiot.edu',
      password: 'faculty@2026',
      name: 'Prof. Priya Nair',
      role: 'Course Faculty',
      roleLabel: 'Course Coordinator / Faculty',
      designation: 'Assistant Professor (DBMS & OOP)',
      canUpload: false,
      canExport: true,
      avatar: 'PN',
      badgeColor: 'indigo'
    },
    {
      id: 'USER_STU_DEMO',
      email: 'student@cseiot.edu',
      password: 'student@2026',
      name: 'JADHAV MADHURA KALPESH',
      role: 'Student',
      roleLabel: 'Undergraduate Student (SE - IoT & CS)',
      designation: 'Seat: 124AX024 (Second Year)',
      rollNo: '124AX024',
      class: 'SE',
      canUpload: false,
      canExport: false,
      avatar: 'JM',
      badgeColor: 'emerald'
    }
  ];

  for (const acc of defaultAccounts) {
    registerUser(acc);
  }
}

