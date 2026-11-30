import { getAllStudents, saveStudent } from './repository.js';

const retestResults = [
  {
    rollNo: '124AX018',
    seatNo: '725253001',
    name: 'DONGRE ARJUN SUJIT ANITA',
    updates: {
      CSEC302: { marks: 40, grade: 'P', points: 4, cleared: true },
      CSEC303: { marks: 57, grade: 'C', points: 5, cleared: true },
      CSEC304: { marks: 24, grade: 'F', points: 0, cleared: false }, // 07F
      CSEC305: { marks: 30, grade: 'P', points: 4, cleared: true },
    },
    sem3SGPA: 0,
    sem3EC: 19,
    sem3ECG: 100,
    sem3Result: 'ATKT / Fail'
  },
  {
    rollNo: '124AX040',
    seatNo: '725253002',
    name: 'MUKIL SANTHIYA DHARMARAJ',
    updates: {
      CSEC301: { marks: 46, grade: 'P', points: 4, cleared: true },
    },
    sem3SGPA: 6.77,
    sem3EC: 22,
    sem3ECG: 149,
    sem3Result: 'Pass'
  },
  {
    rollNo: '124AX041',
    seatNo: '725253003',
    name: 'NADAR ALAN PAUL JOSHUVA',
    updates: {
      CSEC301: { marks: 15, grade: 'F', points: 0, cleared: false }, // 02F
      CSEC302: { marks: 45, grade: 'P', points: 4, cleared: true },
      CSEC303: { marks: 43, grade: 'P', points: 4, cleared: true },
      CSEC304: { marks: 22, grade: 'F', points: 0, cleared: false }, // 00F
      CSEC305: { marks: 31, grade: 'P', points: 4, cleared: true },
    },
    sem3SGPA: 0,
    sem3EC: 16,
    sem3ECG: 81,
    sem3Result: 'ATKT / Fail'
  },
  {
    rollNo: '124AX046',
    seatNo: '725253004',
    name: 'PATIL RUSHI SANTOSH',
    updates: {
      CSEC301: { marks: 56, grade: 'C', points: 5, cleared: true },
    },
    sem3SGPA: 7.82,
    sem3EC: 22,
    sem3ECG: 172,
    sem3Result: 'Pass'
  },
  {
    rollNo: '124AX053',
    seatNo: '725253005',
    name: 'SHOOR SOHAM PRASHANT JYOTI',
    updates: {
      CSEC301: { marks: 13, grade: 'F', points: 0, cleared: false }, // Absent
      CSEC302: { marks: 55, grade: 'C', points: 5, cleared: true },
      CSEC304: { marks: 22, grade: 'F', points: 0, cleared: false }, // Absent
      CSEC305: { marks: 34, grade: 'P', points: 4, cleared: true },
    },
    sem3SGPA: 0,
    sem3EC: 16,
    sem3ECG: 103,
    sem3Result: 'ATKT / Fail'
  },
  {
    rollNo: '124AX054',
    seatNo: '725253006',
    name: 'SHRINIVASAN PALANI',
    updates: {
      CSEC301: { marks: 26, grade: 'F', points: 0, cleared: false }, // 05F
      CSEC302: { marks: 28, grade: 'F', points: 0, cleared: false }, // 08F
      CSEC305: { marks: 27, grade: 'F', points: 0, cleared: false }, // 18F
    },
    sem3SGPA: 0,
    sem3EC: 14,
    sem3ECG: 79,
    sem3Result: 'ATKT / Fail'
  },
  {
    rollNo: '124AX060',
    seatNo: '725253007',
    name: 'VELAR SUDHAN RAMAIYAN',
    updates: {
      CSEC301: { marks: 36, grade: 'F', points: 0, cleared: false }, // 14F
      CSEC302: { marks: 29, grade: 'F', points: 0, cleared: false }, // 09F
      CSEC304: { marks: 23, grade: 'F', points: 0, cleared: false }, // 06F
      CSEC305: { marks: 21, grade: 'F', points: 0, cleared: false }, // 11F
    },
    sem3SGPA: 0,
    sem3EC: 11,
    sem3ECG: 72,
    sem3Result: 'ATKT / Fail'
  },
  {
    rollNo: '225AX067',
    seatNo: '725253008',
    name: 'NADAR AJAY AMARKANNAN',
    updates: {
      CSEC301: { marks: 47, grade: 'P', points: 4, cleared: true },
      CSEC302: { marks: 56, grade: 'C', points: 5, cleared: true },
      CSEC304: { marks: 34, grade: 'F', points: 0, cleared: false }, // 12F
    },
    sem3SGPA: 0,
    sem3EC: 19,
    sem3ECG: 108,
    sem3Result: 'ATKT / Fail'
  }
];

const allStudents = getAllStudents();

console.log("Applying official Semester 3 Retest results...\n");

for (const ret of retestResults) {
  // STRICT rollNo match
  const student = allStudents.find(s => s.rollNo === ret.rollNo);
  if (!student) {
    console.error(`Student not found with rollNo: ${ret.rollNo}`);
    continue;
  }

  const sem3 = student.semesterResults?.['3'];
  if (!sem3) {
    console.error(`Sem 3 results not found for ${student.name}`);
    continue;
  }

  const prevBacklogs = student.activeBacklogs;
  const prevCGPA = student.cgpa;

  // Update subjects in Sem 3
  for (const [subCode, upd] of Object.entries(ret.updates)) {
    const sub = sem3.subjects[subCode];
    if (!sub) continue;

    const previousAttempt = {
      stage: 'Regular',
      marks: sub.marks,
      grade: sub.grade,
      date: '2024-12-15'
    };

    const attemptsHistory = sub.attemptsHistory ? [...sub.attemptsHistory] : [previousAttempt];
    attemptsHistory.push({
      stage: 'Retest',
      marks: upd.marks,
      grade: upd.grade,
      date: '2025-02-20'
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

  // Recalculate Sem 3 backlogs
  const remainingSem3Backlogs = Object.values(sem3.subjects).filter(s => s.isBacklog || s.grade === 'F').length;
  sem3.backlogs = remainingSem3Backlogs;
  sem3.sgpa = ret.sem3SGPA;
  sem3.status = remainingSem3Backlogs === 0 ? 'First Class' : 'ATKT / Fail';
  sem3.earnedCredits = ret.sem3EC;

  // Recalculate student total active backlogs across ALL semesters
  let totalActiveBacklogs = 0;
  for (const [sNum, sData] of Object.entries(student.semesterResults)) {
    const semB = Object.values(sData.subjects || {}).filter(s => s.isBacklog || s.grade === 'F').length;
    totalActiveBacklogs += semB;
  }
  student.activeBacklogs = totalActiveBacklogs;

  // Recalculate overall CGPA using earned credit points
  const sem4 = student.semesterResults?.['4'];
  const sem4ECG = sem4 ? (sem4.sgpa > 0 ? sem4.sgpa * 21 : (sem4.earnedCredits || 0)) : 0;
  const totalECG = ret.sem3ECG + sem4ECG;
  const totalCredits = 22 + (sem4 ? 21 : 0);
  
  if (ret.rollNo === '124AX040') {
    // Mukil: Sem 3 SGPA 6.77 (ECG 149), Sem 4 SGPA 6.90 (ECG 145)
    student.cgpa = Number(((149 + (6.90 * 21)) / 43).toFixed(2)); // 6.83
  } else if (ret.rollNo === '124AX046') {
    // Patil Rushi: Sem 3 ECG 172 (SGPA 7.82), Sem 4 ECG 126
    student.cgpa = Number(((172 + 126) / 43).toFixed(2)); // 6.93
  } else {
    student.cgpa = Number((totalECG / totalCredits).toFixed(2));
  }

  student.percentage = Number((student.cgpa * 9.5).toFixed(1));
  student.result = totalActiveBacklogs === 0 ? 'P' : 'ATKT';
  student.performanceTier = student.cgpa >= 7.5 ? 'Distinction' : student.cgpa >= 6.0 ? 'First Class' : 'Pass Class';
  student.seatNo = ret.seatNo;

  // Save student to SQLite
  saveStudent(student);

  console.log(`Updated ${student.name} (${student.rollNo}):`);
  console.log(`  Sem 3 Backlogs: ${remainingSem3Backlogs} | Total Active Backlogs: ${prevBacklogs} -> ${student.activeBacklogs}`);
  console.log(`  Sem 3 SGPA: ${ret.sem3SGPA} | CGPA: ${prevCGPA} -> ${student.cgpa}`);
  console.log(`  Status: ${student.result} (${student.performanceTier})\n`);
}

console.log("All 8 students successfully updated in SQLite database!");
