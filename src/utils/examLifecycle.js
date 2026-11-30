import { getGradeInfo } from '../data/mockData';

// College Exam Stages Progression
export const EXAM_STAGES = {
  REGULAR: 'Regular',      // Attempt 1: Regular End-Sem Exam
  RETEST: 'Retest',        // Attempt 2: Immediate Remedial Retest
  KT: 'KT Exam',          // Attempt 3: Keep-Term Exam (Subsequent Sem)
  GOLDEN_KT: 'Golden KT'   // Attempt 4+: Final Mercy Chance before Year-Down
};

export const STAGE_CONFIG = {
  [EXAM_STAGES.REGULAR]: {
    label: 'Regular Exam',
    attemptNumber: 1,
    description: 'First official attempt at the end of semester term.',
    nextOnFail: EXAM_STAGES.RETEST
  },
  [EXAM_STAGES.RETEST]: {
    label: 'Retest (1st Remedial)',
    attemptNumber: 2,
    description: 'Remedial re-examination conducted immediately following regular results.',
    nextOnFail: EXAM_STAGES.KT
  },
  [EXAM_STAGES.KT]: {
    label: 'KT Exam (2nd Remedial)',
    attemptNumber: 3,
    description: 'Allowed To Keep Term examination held in the next semester cycle.',
    nextOnFail: EXAM_STAGES.GOLDEN_KT
  },
  [EXAM_STAGES.GOLDEN_KT]: {
    label: 'Golden KT (Final Chance)',
    attemptNumber: 4,
    description: 'High-stakes mercy attempt. Failure to clear results in a Year-Down (YD).',
    nextOnFail: 'Year-Down (YD)'
  }
};

/**
 * Derives the detailed examination stage for a given subject.
 * If not explicitly recorded, applies realistic academic heuristics based on attempts history or marks.
 */
export function getSubjectExamDetails(subject, student = {}) {
  const isBacklog = Boolean(subject.isBacklog || subject.grade === 'F');

  // If already cleared, check if it was cleared in a remedial attempt
  if (!isBacklog) {
    if (subject.clearedInStage) {
      return {
        stage: subject.clearedInStage,
        attemptNumber: STAGE_CONFIG[subject.clearedInStage]?.attemptNumber || 2,
        isBacklog: false,
        status: `Cleared in ${subject.clearedInStage}`,
        badgeLabel: `Cleared in ${subject.clearedInStage}`,
        badgeColor: 'emerald',
        cleared: true
      };
    }
    return {
      stage: EXAM_STAGES.REGULAR,
      attemptNumber: 1,
      isBacklog: false,
      status: 'Passed (Regular)',
      badgeLabel: 'Passed',
      badgeColor: 'slate',
      cleared: true
    };
  }

  // Active Backlog: determine stage
  let stage = subject.examStage;

  if (!stage) {
    // If no explicit stage saved, infer based on attempts count or marks
    const attempts = subject.attemptsHistory?.length || subject.attempts || 1;
    if (attempts === 1) {
      stage = EXAM_STAGES.RETEST; // failed regular, currently in Retest
    } else if (attempts === 2) {
      stage = EXAM_STAGES.KT;
    } else {
      stage = EXAM_STAGES.GOLDEN_KT;
    }
  }

  const isGoldenKT = stage === EXAM_STAGES.GOLDEN_KT;
  const isKT = stage === EXAM_STAGES.KT;
  const isRetest = stage === EXAM_STAGES.RETEST;

  return {
    stage,
    attemptNumber: STAGE_CONFIG[stage]?.attemptNumber || 2,
    isBacklog: true,
    isGoldenKT,
    isKT,
    isRetest,
    cleared: false,
    status: isGoldenKT
      ? 'Golden KT Pending (Critical)'
      : isKT
      ? 'KT Exam Pending'
      : 'Retest Pending',
    badgeLabel: isGoldenKT
      ? '🚨 Golden KT'
      : isKT
      ? 'KT Exam'
      : 'Retest',
    badgeColor: isGoldenKT ? 'amber' : isKT ? 'orange' : 'rose',
    description: STAGE_CONFIG[stage]?.description
  };
}

/**
 * Counts students and subjects across Retest, KT Exam, and Golden KT stages.
 */
export function computeRemedialExamStats(students = []) {
  let retestCount = 0;
  let ktCount = 0;
  let goldenKtCount = 0;
  const goldenKtStudents = [];

  students.forEach(student => {
    let studentHasGoldenKT = false;
    const goldenSubjects = [];

    Object.entries(student.semesterResults || {}).forEach(([semNum, sem]) => {
      Object.entries(sem.subjects || {}).forEach(([code, subj]) => {
        if (subj.isBacklog || subj.grade === 'F') {
          const details = getSubjectExamDetails(subj, student);
          if (details.isGoldenKT) {
            goldenKtCount++;
            studentHasGoldenKT = true;
            goldenSubjects.push({ semester: semNum, code, name: subj.subjectName, marks: subj.marks });
          } else if (details.isKT) {
            ktCount++;
          } else {
            retestCount++;
          }
        }
      });
    });

    if (studentHasGoldenKT) {
      goldenKtStudents.push({
        student,
        subjects: goldenSubjects
      });
    }
  });

  return {
    retestCount,
    ktCount,
    goldenKtCount,
    goldenKtStudents,
    totalRemedialPapers: retestCount + ktCount + goldenKtCount
  };
}

/**
 * Executes a remedial exam attempt for a subject (Retest, KT, or Golden KT)
 * and returns the updated student object with recalculated SGPA/CGPA.
 */
export function recordExamAttempt(student, semNum, subjectCode, newMarks, stage) {
  const currentSem = student.semesterResults?.[semNum];
  if (!currentSem || !currentSem.subjects?.[subjectCode]) {
    throw new Error(`Subject ${subjectCode} not found in Semester ${semNum}.`);
  }

  const subject = currentSem.subjects[subjectCode];
  const maxMarks = subject.maxMarks || 100;
  const passed = Number(newMarks) >= 40;
  const gradeInfo = getGradeInfo(newMarks, maxMarks);

  // Deep clone student
  const updatedStudent = JSON.parse(JSON.stringify(student));
  const targetSub = updatedStudent.semesterResults[semNum].subjects[subjectCode];

  // Append to attempts history
  const previousAttempts = targetSub.attemptsHistory || [
    { stage: EXAM_STAGES.REGULAR, marks: targetSub.marks, grade: targetSub.grade, passed: false }
  ];

  previousAttempts.push({
    stage,
    marks: Number(newMarks),
    grade: gradeInfo.grade,
    passed,
    attemptDate: new Date().toISOString().slice(0, 10)
  });

  targetSub.attemptsHistory = previousAttempts;
  targetSub.marks = Number(newMarks);

  if (passed) {
    // Subject Cleared!
    targetSub.grade = gradeInfo.grade;
    targetSub.points = gradeInfo.points;
    targetSub.isBacklog = false;
    targetSub.clearedInStage = stage;
    targetSub.examStage = stage;
  } else {
    // Failed again: escalate to the next stage in the college system
    targetSub.grade = 'F';
    targetSub.points = 0;
    targetSub.isBacklog = true;

    if (stage === EXAM_STAGES.RETEST) {
      targetSub.examStage = EXAM_STAGES.KT;
    } else if (stage === EXAM_STAGES.KT) {
      targetSub.examStage = EXAM_STAGES.GOLDEN_KT;
    } else {
      targetSub.examStage = EXAM_STAGES.GOLDEN_KT; // stays on Golden KT (Year-Down warning)
    }
  }

  // Recalculate Semester SGPA & Backlogs
  let semEarned = 0;
  let semCreds = 0;
  let semBacklogs = 0;

  Object.values(updatedStudent.semesterResults[semNum].subjects).forEach(s => {
    const creds = s.credits || 3;
    semEarned += (s.points || 0) * creds;
    semCreds += creds;
    if (s.isBacklog || s.grade === 'F') semBacklogs++;
  });

  updatedStudent.semesterResults[semNum].earnedCredits = semEarned;
  updatedStudent.semesterResults[semNum].totalCredits = semCreds || 21;
  updatedStudent.semesterResults[semNum].sgpa = Number((semEarned / (semCreds || 1)).toFixed(2));
  updatedStudent.semesterResults[semNum].backlogs = semBacklogs;
  updatedStudent.semesterResults[semNum].status = semBacklogs === 0 ? 'Passed' : 'ATKT / Fail';

  // Recalculate Overall Student CGPA & Cumulative Active Backlogs
  let totalEarned = 0;
  let totalCreds = 0;
  let totalActiveBacklogs = 0;

  Object.values(updatedStudent.semesterResults).forEach(sem => {
    totalEarned += sem.earnedCredits || 0;
    totalCreds += sem.totalCredits || 21;
    totalActiveBacklogs += sem.backlogs || 0;
  });

  updatedStudent.activeBacklogs = totalActiveBacklogs;
  updatedStudent.cgpa = totalCreds > 0 ? Number((totalEarned / totalCreds).toFixed(2)) : updatedStudent.cgpa;
  
  if (totalActiveBacklogs > 0) {
    updatedStudent.performanceTier = 'At-Risk (Backlogs)';
  } else if (updatedStudent.cgpa >= 8.5) {
    updatedStudent.performanceTier = 'Outstanding';
  } else if (updatedStudent.cgpa >= 7.5) {
    updatedStudent.performanceTier = 'Distinction';
  } else if (updatedStudent.cgpa >= 6.0) {
    updatedStudent.performanceTier = 'First Class';
  } else {
    updatedStudent.performanceTier = 'Pass Class';
  }

  return updatedStudent;
}
