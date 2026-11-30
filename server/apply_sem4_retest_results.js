import { getAllStudents, saveStudent } from './repository.js';

const sem4RetestResults = [
  {
    rollNo: '124AX014',
    seatNo: '726194001',
    name: 'DESAI PRIYA SANJAY SAYUKTA',
    elective: 'MDMC40X1: Artificial Intelligence (MDM 1)',
    updates: {
      CSEC401: { marks: 51, grade: 'B', points: 6, cleared: true },
      CSEC402: { marks: 55, grade: 'C', points: 5, cleared: true },
      CSEC403: { marks: 51, grade: 'C', points: 5, cleared: true },
    },
    sem4SGPA: 6.38,
    sem4EC: 21,
    sem4ECG: 134,
    sem4Result: 'Pass'
  },
  {
    rollNo: '124AX018',
    seatNo: '726194002',
    name: 'DONGRE ARJUN SUJIT ANITA',
    elective: 'MDMC40X1: Cost Management (MDM 1)',
    updates: {
      CSEC401: { marks: 25, grade: 'F', points: 0, cleared: false }, // 14F
      CSEC402: { marks: 27, grade: 'F', points: 0, cleared: false }, // 08F
      CSEC403: { marks: 27, grade: 'F', points: 0, cleared: false }, // 10F
      CSEC404: { marks: 41, grade: 'C', points: 5, cleared: true },  // 29E cleared!
    },
    sem4SGPA: 0,
    sem4EC: 12,
    sem4ECG: 72,
    sem4Result: 'ATKT / Fail'
  },
  {
    rollNo: '124AX030',
    seatNo: '726194003',
    name: 'KOLI ANKUSH KRISH',
    elective: 'MDMC40X1: Artificial Intelligence (MDM 1)',
    updates: {
      CSEC402: { marks: 58, grade: 'C', points: 5, cleared: true }, // 34 cleared!
    },
    sem4SGPA: 7.10,
    sem4EC: 21,
    sem4ECG: 149,
    sem4Result: 'Pass'
  },
  {
    rollNo: '124AX035',
    seatNo: '726194004',
    name: 'MENDON PRATHAM UMESH KAVITHA',
    elective: 'MDMC40X1: Artificial Intelligence (MDM 1)',
    updates: {
      CSEC402: { marks: 72, grade: 'B+', points: 7, cleared: true }, // 42 cleared!
    },
    sem4SGPA: 7.71,
    sem4EC: 21,
    sem4ECG: 162,
    sem4Result: 'Pass'
  },
  {
    rollNo: '124AX041',
    seatNo: '726194005',
    name: 'NADAR ALAN PAUL JOSHUVA',
    elective: 'MDMC40X1: Artificial Intelligence (MDM 1)',
    updates: {
      CSEC401: { marks: 9, grade: 'F', points: 0, cleared: false },  // Absent
      CSEC402: { marks: 41, grade: 'P', points: 4, cleared: true },  // Cleared
      CSEC403: { marks: 42, grade: 'P', points: 4, cleared: true },  // Cleared
      CSEC404: { marks: 9, grade: 'F', points: 0, cleared: false },  // Absent
      MDMC40X1: { marks: 10, grade: 'F', points: 0, cleared: false }, // Absent
      CSEL401: { marks: 12, grade: 'F', points: 0, cleared: false },  // 00F
    },
    sem4SGPA: 0,
    sem4EC: 12,
    sem4ECG: 56,
    sem4Result: 'ATKT / Fail'
  },
  {
    rollNo: '124AX046',
    seatNo: '726194006',
    name: 'PATIL RUSHI SANTOSH',
    elective: 'MDMC40X1: Cost Management (MDM 1)',
    updates: {
      CSEC401: { marks: 72, grade: 'B+', points: 7, cleared: true }, // 41 cleared!
      CSEC403: { marks: 75, grade: 'A', points: 8, cleared: true },  // 47 cleared!
    },
    sem4SGPA: 8.14,
    sem4EC: 21,
    sem4ECG: 171,
    sem4Result: 'Pass'
  },
  {
    rollNo: '124AX053',
    seatNo: '726194007',
    name: 'SHOOR SOHAM PRASHANT JYOTI',
    elective: 'MDMC40X1: Artificial Intelligence (MDM 1)',
    updates: {
      CSEC401: { marks: 42, grade: 'P', points: 4, cleared: true },  // 24E cleared!
      CSEC403: { marks: 37, grade: 'F', points: 0, cleared: false }, // 16F
    },
    sem4SGPA: 0,
    sem4EC: 18,
    sem4ECG: 101,
    sem4Result: 'ATKT / Fail'
  },
  {
    rollNo: '124AX054',
    seatNo: '726194008',
    name: 'SHRINIVASAN PALANI',
    elective: 'MDMC40X1: Artificial Intelligence (MDM 1)',
    updates: {
      CSEC401: { marks: 44, grade: 'P', points: 4, cleared: true },  // 37E cleared!
      CSEC402: { marks: 38, grade: 'F', points: 0, cleared: false }, // 21F
      CSEC404: { marks: 28, grade: 'F', points: 0, cleared: false }, // 27F
    },
    sem4SGPA: 0,
    sem4EC: 16,
    sem4ECG: 78,
    sem4Result: 'ATKT / Fail'
  },
  {
    rollNo: '124AX059',
    seatNo: '726194009',
    name: 'VAISHYA RISHABH RAMASHANKAR SHIVKUMARI',
    elective: 'MDMC40X1: Artificial Intelligence (MDM 1)',
    updates: {
      CSEC402: { marks: 69, grade: 'B', points: 6, cleared: true }, // 49 cleared!
      CSEC403: { marks: 61, grade: 'B', points: 6, cleared: true }, // 38 cleared!
    },
    sem4SGPA: 6.43,
    sem4EC: 21,
    sem4ECG: 135,
    sem4Result: 'Pass'
  },
  {
    rollNo: '124AX060',
    seatNo: '726194010',
    name: 'VELAR SUDHAN RAMAYAN',
    elective: 'MDMC40X1: Artificial Intelligence (MDM 1)',
    updates: {
      CSEC404: { marks: 34, grade: 'P', points: 4, cleared: true },  // 28E cleared!
      MDMC40X1: { marks: 7, grade: 'F', points: 0, cleared: false },  // Absent
    },
    sem4SGPA: 0,
    sem4EC: 18,
    sem4ECG: 95,
    sem4Result: 'ATKT / Fail'
  }
];

const allStudents = getAllStudents();

console.log("Applying official Semester 4 Retest results...\n");

for (const ret of sem4RetestResults) {
  const student = allStudents.find(s => s.rollNo === ret.rollNo);
  if (!student) {
    console.error(`Student not found with rollNo: ${ret.rollNo}`);
    continue;
  }

  const sem4 = student.semesterResults?.['4'];
  if (!sem4) {
    console.error(`Sem 4 results not found for ${student.name}`);
    continue;
  }

  const prevBacklogs = student.activeBacklogs;
  const prevCGPA = student.cgpa;

  // Update subjects in Sem 4
  for (const [subCode, upd] of Object.entries(ret.updates)) {
    const sub = sem4.subjects[subCode];
    if (!sub) continue;

    const previousAttempt = {
      stage: 'Regular',
      marks: sub.marks,
      grade: sub.grade,
      date: '2025-05-20'
    };

    const attemptsHistory = sub.attemptsHistory ? [...sub.attemptsHistory] : [previousAttempt];
    attemptsHistory.push({
      stage: 'Retest',
      marks: upd.marks,
      grade: upd.grade,
      date: '2025-07-15'
    });

    sub.marks = upd.marks;
    sub.grade = upd.grade;
    sub.points = upd.points;
    sub.attemptsHistory = attemptsHistory;

    if (upd.cleared) {
      sub.isBacklog = false;
      sub.clearedInStage = 'Retest';
      sub.examStage = 'Retest';
    } else {
      sub.isBacklog = true;
      sub.clearedInStage = null;
      sub.examStage = 'KT'; // Progresses to KT Exam (Stage 3)
    }
  }

  // Recalculate Sem 4 backlogs
  const remainingSem4Backlogs = Object.values(sem4.subjects).filter(s => s.isBacklog || s.grade === 'F').length;
  sem4.backlogs = remainingSem4Backlogs;
  sem4.sgpa = ret.sem4SGPA;
  sem4.status = remainingSem4Backlogs === 0 ? 'First Class' : 'ATKT / Fail';
  sem4.earnedCredits = ret.sem4EC;

  // Recalculate student total active backlogs across ALL semesters
  let totalActiveBacklogs = 0;
  for (const [sNum, sData] of Object.entries(student.semesterResults)) {
    const semB = Object.values(sData.subjects || {}).filter(s => s.isBacklog || s.grade === 'F').length;
    totalActiveBacklogs += semB;
  }
  student.activeBacklogs = totalActiveBacklogs;

  // Compute overall CGPA
  const sem3 = student.semesterResults?.['3'];
  const sem3ECG = sem3 ? (sem3.sgpa > 0 ? Number((sem3.sgpa * 22).toFixed(1)) : (sem3.earnedCredits || 0)) : 0;
  const totalECG = sem3ECG + ret.sem4ECG;
  const totalCredits = 43;

  if (student.activeBacklogs === 0 && sem3?.sgpa > 0 && ret.sem4SGPA > 0) {
    // Completely clear student
    student.cgpa = Number((((sem3.sgpa * 22) + (ret.sem4SGPA * 21)) / 43).toFixed(2));
    student.result = 'P';
    student.performanceTier = student.cgpa >= 7.5 ? 'Distinction' : student.cgpa >= 6.0 ? 'First Class' : 'Second Class';
  } else {
    // ATKT student
    student.cgpa = Number((totalECG / totalCredits).toFixed(2));
    student.result = totalActiveBacklogs === 0 ? 'P' : 'ATKT';
    student.performanceTier = student.cgpa >= 7.5 ? 'Distinction' : student.cgpa >= 6.0 ? 'First Class' : 'Pass Class';
  }

  student.percentage = Number((student.cgpa * 9.5).toFixed(1));
  student.elective = ret.elective;

  // Save student to SQLite
  saveStudent(student);

  console.log(`Updated ${student.name} (${student.rollNo}):`);
  console.log(`  Sem 4 Backlogs: ${remainingSem4Backlogs} | Total Active Backlogs: ${prevBacklogs} -> ${student.activeBacklogs}`);
  console.log(`  Sem 4 SGPA: ${ret.sem4SGPA} | CGPA: ${prevCGPA} -> ${student.cgpa}`);
  console.log(`  Result: ${student.result} (${student.performanceTier})\n`);
}

console.log("All 10 students successfully updated for Semester 4 Retest in SQLite database!");
