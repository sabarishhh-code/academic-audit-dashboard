import * as XLSX from 'xlsx';
import { getGradeInfo, INITIAL_STUDENTS, SUBJECT_METADATA } from '../data/mockData';
import { EXAM_STAGES, STAGE_CONFIG, getSubjectExamDetails } from './examLifecycle';

// Exam Cycle Types supported by the College Examination System
export const EXAM_TYPES = {
  REGULAR: {
    id: 'REGULAR',
    label: 'Regular Exam',
    subLabel: 'End-Sem Regular Gazette',
    stageName: EXAM_STAGES.REGULAR,
    badge: 'Regular Exam Gazette',
    description: 'First official attempt for all enrolled students. Papers < 40 generate a 1st Retest backlog.'
  },
  RETEST: {
    id: 'RETEST',
    label: 'Retest Exam',
    subLabel: '1st Remedial Exam',
    stageName: EXAM_STAGES.RETEST,
    badge: '1st Remedial (Retest)',
    description: 'First remedial re-examination. Papers ≥ 40 are marked Cleared in Retest. Papers < 40 escalate to KT Exam.'
  },
  KT: {
    id: 'KT',
    label: 'KT Exam',
    subLabel: '2nd Remedial (Keep Term)',
    stageName: EXAM_STAGES.KT,
    badge: '2nd Remedial (KT Exam)',
    description: 'Keep-Term examination held in the next semester cycle. Papers < 40 escalate to 🚨 Golden KT.'
  },
  GOLDEN_KT: {
    id: 'GOLDEN_KT',
    label: 'Golden KT Exam',
    subLabel: 'Critical Final Mercy Chance',
    stageName: EXAM_STAGES.GOLDEN_KT,
    badge: '🚨 Golden KT (Final Chance)',
    description: 'High-stakes mercy attempt. Papers < 40 trigger Year-Down (YD) / Cohort Transfer warning.'
  }
};

/**
 * Parse uploaded Excel or CSV file for Regular, Retest, KT Exam, or Golden KT.
 */
export function parseUploadedFile(
  file, 
  targetBatch = "2024-2028", 
  targetSemester = 4, 
  cohortStudents = [], 
  examType = 'REGULAR'
) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        if (!jsonData || jsonData.length < 2) {
          throw new Error("File is empty or missing data rows.");
        }

        const headers = jsonData[0].map(h => String(h || '').trim());
        const rows = jsonData.slice(1);

        // Identify demographic vs subject columns
        const demoKeywords = ['roll', 'seat', 'prn', 'name', 'student', 'class', 'gender', 'sex', 'attendance', 'att %'];
        const subjectCols = [];
        let rollColIdx = 0;
        let nameColIdx = 1;
        let classColIdx = 2;
        let genderColIdx = 3;
        let attendanceColIdx = -1;

        headers.forEach((h, colIdx) => {
          const lower = h.toLowerCase();
          if (lower.includes('roll') || lower.includes('seat')) rollColIdx = colIdx;
          else if (lower.includes('name') || lower.includes('student')) nameColIdx = colIdx;
          else if (lower.includes('class')) classColIdx = colIdx;
          else if (lower.includes('gender') || lower.includes('sex')) genderColIdx = colIdx;
          else if (lower.includes('attend')) attendanceColIdx = colIdx;
          else if (h.length > 0 && !demoKeywords.some(k => lower.includes(k))) {
            // Check if column name contains an official subject code like CSEC301, CSEC402, MDMC40X1, CSEL301
            const codeMatch = h.match(/\b(CSE[CLMP]\d{3}[A-Z\d]?|MDMC\d{2}[A-Z\d]+)\b/i);
            const explicitCode = codeMatch ? codeMatch[0].toUpperCase() : null;
            subjectCols.push({ index: colIdx, name: h, explicitCode });
          }
        });

        // Fallback for subject columns if headers didn't match keyword heuristics
        if (subjectCols.length === 0) {
          for (let c = 5; c < headers.length; c++) {
            if (headers[c]) {
              const codeMatch = String(headers[c]).match(/\b(CSE[CLMP]\d{3}[A-Z\d]?|MDMC\d{2}[A-Z\d]+)\b/i);
              subjectCols.push({ 
                index: c, 
                name: headers[c], 
                explicitCode: codeMatch ? codeMatch[0].toUpperCase() : null 
              });
            }
          }
        }

        // Map uploaded rows
        const uploadedRows = [];
        rows.forEach((row, idx) => {
          if (!row || row.length === 0 || (!row[rollColIdx] && !row[nameColIdx])) return;

          const rawRoll = String(row[rollColIdx] || '').trim();
          const rawName = String(row[nameColIdx] || '').trim();
          const rawClass = String(row[classColIdx] || (targetSemester <= 4 ? "SE" : targetSemester <= 6 ? "TE" : "BE")).toUpperCase().trim();
          const rawGender = genderColIdx !== -1 && row[genderColIdx] ? String(row[genderColIdx]).trim() : '';
          const rawAttendance = attendanceColIdx !== -1 && !isNaN(Number(row[attendanceColIdx])) ? Number(row[attendanceColIdx]) : 85;

          let rawTotalMarks = 0;
          let subjectCount = 0;
          let backlogs = 0;
          const subjectScores = {};

          subjectCols.forEach((col, sIdx) => {
            const rawVal = row[col.index];
            if (rawVal === undefined || rawVal === null || rawVal === '') return;

            // Handle gazette values like "24E", "07F", "38", "A" (Absent)
            const rawStr = String(rawVal).trim().toUpperCase();
            let mark = 0;
            let isAbsent = false;

            if (rawStr === 'A' || rawStr === 'AB' || rawStr === 'ABS') {
              isAbsent = true;
              mark = 0;
            } else {
              const numMatch = rawStr.match(/\d+/);
              mark = numMatch ? Number(numMatch[0]) : 0;
            }

            const maxMark = col.name.includes('50') ? 50 : col.name.includes('25') ? 25 : col.name.includes('75') ? 75 : 100;
            const minPassing = maxMark <= 25 ? 10 : maxMark <= 50 ? 20 : maxMark <= 75 ? 30 : 40;
            const isPassed = !isAbsent && mark >= minPassing && !rawStr.endsWith('F');

            const grade = getGradeInfo(mark, maxMark);
            if (!isPassed) backlogs++;
            rawTotalMarks += mark;
            subjectCount++;

            const cleanSubName = col.name.replace(/\s*\[.*?\]|\s*\(.*?\)/g, '').trim();
            const subCode = col.explicitCode || `SUB_${targetSemester}_${sIdx + 1}`;

            subjectScores[subCode] = {
              code: subCode,
              subjectName: cleanSubName || col.name,
              short: cleanSubName.substring(0, 10),
              credits: maxMark <= 25 ? 1 : maxMark <= 50 ? 2 : maxMark <= 75 ? 2 : 3,
              marks: mark,
              maxMarks: maxMark,
              grade: isPassed ? (rawStr.includes('E') ? `(${grade.grade})` : grade.grade) : 'F',
              points: isPassed ? grade.points : 0,
              isBacklog: !isPassed,
              isAbsent
            };
          });

          const avgMark = subjectCount > 0 ? (rawTotalMarks / subjectCount) : (65 + (idx % 25));
          const calculatedCgpa = Number(((avgMark / 10) * 0.95 + 0.5).toFixed(2));
          const boundedCgpa = Math.min(10.0, Math.max(3.0, calculatedCgpa));

          uploadedRows.push({
            rowIndex: idx,
            rollNo: rawRoll,
            name: rawName,
            class: rawClass,
            gender: rawGender,
            attendance: rawAttendance,
            cgpa: boundedCgpa,
            backlogs,
            subjectScores,
            avgMark
          });
        });

        // Determine effective cohort
        const batchCohort = (cohortStudents && cohortStudents.length > 0)
          ? cohortStudents.filter(s => s.batch === targetBatch)
          : (targetBatch === "2024-2028" ? INITIAL_STUDENTS.filter(s => s.batch === "2024-2028") : []);

        const parsedStudents = [];
        let clearedSubjectsCount = 0;
        let escalatedSubjectsCount = 0;
        let newlyClearedStudents = 0;

        const stageLabel = EXAM_TYPES[examType]?.stageName || EXAM_STAGES.REGULAR;
        const currentDate = new Date().toISOString().split('T')[0];

        if (examType === 'REGULAR') {
          // ==========================================
          // 1. REGULAR EXAM GAZETTE UPLOAD
          // ==========================================
          if (targetBatch === "2024-2028" && batchCohort.length > 0) {
            batchCohort.forEach((existingStudent, cIdx) => {
              const match = uploadedRows.find(u => 
                (u.rollNo && (u.rollNo.toUpperCase() === existingStudent.rollNo.toUpperCase() || (existingStudent.seatNo && u.rollNo.toUpperCase() === existingStudent.seatNo.toUpperCase()))) ||
                (u.name && existingStudent.name && u.name.trim().toLowerCase() === existingStudent.name.trim().toLowerCase())
              ) || (cIdx < uploadedRows.length ? uploadedRows[cIdx] : null);

              if (match && Object.keys(match.subjectScores).length > 0) {
                const currentSem = Number(targetSemester) || 4;
                let sEarned = 0;
                let sCredits = 0;
                let sBacklogs = 0;

                const regularSubjects = {};
                Object.entries(match.subjectScores).forEach(([code, subj]) => {
                  sEarned += subj.points * subj.credits;
                  sCredits += subj.credits;
                  if (subj.isBacklog) sBacklogs++;

                  regularSubjects[code] = {
                    ...subj,
                    examStage: subj.isBacklog ? EXAM_STAGES.RETEST : EXAM_STAGES.REGULAR,
                    clearedInStage: subj.isBacklog ? null : EXAM_STAGES.REGULAR,
                    attemptsHistory: [
                      {
                        stage: EXAM_STAGES.REGULAR,
                        marks: subj.marks,
                        grade: subj.grade,
                        passed: !subj.isBacklog,
                        date: currentDate
                      }
                    ]
                  };
                });

                const semSgpa = sBacklogs === 0 && sCredits > 0 ? Number((sEarned / sCredits).toFixed(2)) : 0;
                const newSemResult = {
                  semesterNumber: currentSem,
                  sgpa: semSgpa,
                  earnedCredits: sEarned,
                  totalCredits: sCredits || 21,
                  backlogs: sBacklogs,
                  status: sBacklogs === 0 ? (semSgpa >= 7.5 ? "Distinction" : "First Class") : "ATKT / Fail",
                  subjects: regularSubjects
                };

                const mergedSemesterResults = {
                  ...(existingStudent.semesterResults || {}),
                  [currentSem]: newSemResult
                };

                // Recalculate cumulative CGPA & backlogs
                let totalEarned = 0;
                let totalCreds = 0;
                let totalActiveBacklogs = 0;
                Object.values(mergedSemesterResults).forEach(sem => {
                  const creds = sem.totalCredits || 21;
                  const earned = sem.earnedCredits || ((sem.sgpa || 0) * creds);
                  totalEarned += earned;
                  totalCreds += creds;
                  if (sem.subjects) {
                    Object.values(sem.subjects).forEach(subj => {
                      if (subj.isBacklog || subj.grade === "F") totalActiveBacklogs++;
                    });
                  } else if (sem.backlogs) {
                    totalActiveBacklogs += sem.backlogs;
                  }
                });

                const overallCgpa = totalCreds > 0 ? Number((totalEarned / totalCreds).toFixed(2)) : semSgpa;
                let tier = "First Class";
                if (totalActiveBacklogs > 0) tier = "At-Risk (Backlogs)";
                else if (overallCgpa >= 8.5) tier = "Outstanding";
                else if (overallCgpa >= 7.5) tier = "Distinction";
                else if (overallCgpa >= 6.0) tier = "First Class";
                else tier = "Pass Class";

                parsedStudents.push({
                  ...existingStudent,
                  attendance: match.attendance || existingStudent.attendance,
                  activeBacklogs: totalActiveBacklogs,
                  cgpa: overallCgpa,
                  performanceTier: tier,
                  result: totalActiveBacklogs === 0 ? 'P' : 'ATKT',
                  semesterResults: mergedSemesterResults
                });
              } else {
                parsedStudents.push(existingStudent);
              }
            });
          }
        } else {
          // ==========================================
          // 2. REMEDIAL EXAM UPLOAD (RETEST / KT / GOLDEN KT)
          // ==========================================
          batchCohort.forEach(existingStudent => {
            // Find match in uploaded rows for this candidate
            const match = uploadedRows.find(u => 
              (u.rollNo && (u.rollNo.toUpperCase() === existingStudent.rollNo.toUpperCase() || (existingStudent.seatNo && u.rollNo.toUpperCase() === existingStudent.seatNo.toUpperCase()))) ||
              (u.name && existingStudent.name && (
                u.name.trim().toLowerCase() === existingStudent.name.trim().toLowerCase() ||
                existingStudent.name.toUpperCase().includes(u.name.split(' ')[0].toUpperCase())
              ))
            );

            if (!match || Object.keys(match.subjectScores).length === 0) {
              parsedStudents.push(existingStudent);
              return;
            }

            const currentSemNum = Number(targetSemester) || 4;
            const existingSemResult = existingStudent.semesterResults?.[currentSemNum] || {
              semesterNumber: currentSemNum,
              sgpa: 0,
              earnedCredits: 0,
              totalCredits: 21,
              backlogs: 0,
              subjects: {}
            };

            const updatedSubjects = { ...(existingSemResult.subjects || {}) };
            const prevActiveBacklogs = existingStudent.activeBacklogs;

            // Merge uploaded remedial marks into the student's subjects
            Object.entries(match.subjectScores).forEach(([subKey, uploadedSub]) => {
              // Match subject in existing semester by exact code or short code
              let targetKey = Object.keys(updatedSubjects).find(k => 
                k.toUpperCase() === subKey.toUpperCase() ||
                (uploadedSub.code && k.toUpperCase() === uploadedSub.code.toUpperCase()) ||
                (updatedSubjects[k]?.short && updatedSubjects[k].short.toUpperCase() === uploadedSub.short.toUpperCase()) ||
                (updatedSubjects[k]?.subjectName && updatedSubjects[k].subjectName.toLowerCase().includes(uploadedSub.subjectName.toLowerCase()))
              );

              if (!targetKey) {
                targetKey = subKey;
                updatedSubjects[targetKey] = {
                  subjectName: uploadedSub.subjectName,
                  short: uploadedSub.short,
                  credits: uploadedSub.credits,
                  maxMarks: uploadedSub.maxMarks
                };
              }

              const targetSub = updatedSubjects[targetKey];
              const previousHistory = Array.isArray(targetSub.attemptsHistory) 
                ? [...targetSub.attemptsHistory] 
                : [{ stage: EXAM_STAGES.REGULAR, marks: targetSub.marks || 0, grade: targetSub.grade || 'F', date: 'Regular Exam' }];

              previousHistory.push({
                stage: stageLabel,
                marks: uploadedSub.marks,
                grade: uploadedSub.grade,
                passed: !uploadedSub.isBacklog,
                date: currentDate
              });

              targetSub.marks = uploadedSub.marks;
              targetSub.grade = uploadedSub.grade;
              targetSub.points = uploadedSub.points;
              targetSub.attemptsHistory = previousHistory;

              if (!uploadedSub.isBacklog) {
                // CLEARED SUBJECT!
                clearedSubjectsCount++;
                targetSub.isBacklog = false;
                targetSub.clearedInStage = stageLabel;
                targetSub.examStage = stageLabel;
              } else {
                // FAILED AGAIN -> ESCALATE TO NEXT STAGE
                escalatedSubjectsCount++;
                targetSub.isBacklog = true;
                targetSub.clearedInStage = null;

                if (examType === 'RETEST') {
                  targetSub.examStage = EXAM_STAGES.KT; // Escalates to KT Exam
                } else if (examType === 'KT') {
                  targetSub.examStage = EXAM_STAGES.GOLDEN_KT; // Escalates to Golden KT
                } else {
                  targetSub.examStage = EXAM_STAGES.GOLDEN_KT; // Critical Year Down Warning
                }
              }
            });

            // Recalculate Semester SGPA & Backlogs
            let semEarned = 0;
            let semCreds = 0;
            let semBacklogs = 0;

            Object.values(updatedSubjects).forEach(sub => {
              const creds = sub.credits || 3;
              semEarned += (sub.points || 0) * creds;
              semCreds += creds;
              if (sub.isBacklog || sub.grade === 'F') semBacklogs++;
            });

            const semSgpa = semBacklogs === 0 && semCreds > 0 ? Number((semEarned / semCreds).toFixed(2)) : 0;
            const updatedSemResult = {
              ...existingSemResult,
              sgpa: semSgpa,
              earnedCredits: semEarned,
              totalCredits: semCreds || 21,
              backlogs: semBacklogs,
              status: semBacklogs === 0 ? (semSgpa >= 7.5 ? "Distinction" : "First Class") : "ATKT / Fail",
              subjects: updatedSubjects
            };

            const mergedSemesterResults = {
              ...(existingStudent.semesterResults || {}),
              [currentSemNum]: updatedSemResult
            };

            // Recalculate overall cumulative active backlogs & CGPA
            let totalEarned = 0;
            let totalCreds = 0;
            let totalActiveBacklogs = 0;

            Object.values(mergedSemesterResults).forEach(sem => {
              const creds = sem.totalCredits || 21;
              const earned = sem.earnedCredits || ((sem.sgpa || 0) * creds);
              totalEarned += earned;
              totalCreds += creds;
              if (sem.subjects) {
                Object.values(sem.subjects).forEach(sub => {
                  if (sub.isBacklog || sub.grade === 'F') totalActiveBacklogs++;
                });
              } else if (sem.backlogs) {
                totalActiveBacklogs += sem.backlogs;
              }
            });

            if (prevActiveBacklogs > 0 && totalActiveBacklogs === 0) {
              newlyClearedStudents++;
            }

            const calculatedCgpa = totalCreds > 0 ? Number((totalEarned / totalCreds).toFixed(2)) : existingStudent.cgpa;
            let tier = "First Class";
            if (totalActiveBacklogs > 0) tier = "At-Risk (Backlogs)";
            else if (calculatedCgpa >= 8.5) tier = "Outstanding";
            else if (calculatedCgpa >= 7.5) tier = "Distinction";
            else if (calculatedCgpa >= 6.0) tier = "First Class";
            else tier = "Pass Class";

            parsedStudents.push({
              ...existingStudent,
              activeBacklogs: totalActiveBacklogs,
              cgpa: calculatedCgpa,
              percentage: Number((calculatedCgpa * 9.5).toFixed(1)),
              performanceTier: tier,
              result: totalActiveBacklogs === 0 ? 'P' : 'ATKT',
              semesterResults: mergedSemesterResults
            });
          });
        }

        const maleCount = parsedStudents.filter(s => s.gender === "Male").length;
        const femaleCount = parsedStudents.filter(s => s.gender === "Female").length;

        resolve({
          fileName: file.name,
          examType,
          stageName: stageLabel,
          studentCount: parsedStudents.length,
          updatedStudentCount: uploadedRows.length,
          clearedSubjectsCount,
          escalatedSubjectsCount,
          newlyClearedStudents,
          maleCount,
          femaleCount,
          isCohortPreserved: targetBatch === "2024-2028",
          students: parsedStudents
        });
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
}

// Download Sample Template for Data Ingestion (supports Regular, Retest, KT Exam, Golden KT)
export function downloadSampleTemplate(
  targetClass = "SE", 
  targetBatch = "2024-2028", 
  targetSemester = 4, 
  cohortStudents = [],
  examType = 'REGULAR'
) {
  const wb = XLSX.utils.book_new();
  const batchCohort = (cohortStudents && cohortStudents.length > 0)
    ? cohortStudents.filter(s => s.batch === targetBatch)
    : (targetBatch === "2024-2028" ? INITIAL_STUDENTS.filter(s => s.batch === "2024-2028") : []);

  const semSubjects = SUBJECT_METADATA[`${targetClass}-SEM${targetSemester}`] || [];

  if (examType === 'REGULAR') {
    // 1. Regular Template: Full cohort with all semester subjects
    const subjectHeaders = semSubjects.length > 0
      ? semSubjects.map(s => `${s.name} [${s.code}] (Max ${s.maxMarks || 100})`)
      : ["Subject 1 (Marks 0-100)", "Subject 2 (Marks 0-100)", "Subject 3 (Marks 0-100)", "Subject 4 (Marks 0-100)", "Subject 5 (Marks 0-100)"];

    const sampleHeaders = [
      "Roll No",
      "Seat No",
      "Student Name",
      "Class",
      "Gender",
      "Attendance %",
      ...subjectHeaders
    ];

    const sampleData = [sampleHeaders];
    batchCohort.forEach(s => {
      const semData = s.semesterResults?.[targetSemester];
      const marksCols = semSubjects.map(sub => {
        if (semData?.subjects?.[sub.code]) return semData.subjects[sub.code].marks;
        return Math.floor(65 + Math.random() * 25);
      });

      sampleData.push([
        s.rollNo,
        s.seatNo || s.rollNo,
        s.name,
        s.class || targetClass,
        s.gender,
        s.attendance || 88,
        ...marksCols
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(sampleData);
    XLSX.utils.book_append_sheet(wb, ws, `Regular_Sem${targetSemester}`);
    XLSX.writeFile(wb, `CSE_IoT_${targetBatch}_Sem${targetSemester}_Regular_Gazette_Template.xlsx`);

  } else {
    // 2. Remedial Templates: Filter only candidates who have backlogs matching this remedial stage
    const targetStageName = EXAM_TYPES[examType]?.stageName || EXAM_STAGES.RETEST;
    
    // Find students who have backlogs in this semester
    const candidates = batchCohort.filter(s => {
      const sem = s.semesterResults?.[targetSemester];
      if (!sem || !sem.subjects) return false;
      return Object.values(sem.subjects).some(sub => {
        if (!sub.isBacklog && sub.grade !== 'F') return false;
        const details = getSubjectExamDetails(sub, s);
        if (examType === 'GOLDEN_KT') return details.isGoldenKT;
        if (examType === 'KT') return details.isKT;
        return details.isRetest || sub.isBacklog;
      });
    });

    const effectiveList = candidates.length > 0 ? candidates : batchCohort.filter(s => s.activeBacklogs > 0);

    // Subject columns for this semester
    const subjectHeaders = semSubjects.length > 0
      ? semSubjects.map(s => `${s.code} [${s.short}]`)
      : ["CSEC301", "CSEC302", "CSEC303", "CSEC304", "CSEC305"];

    const sampleHeaders = [
      "Roll No",
      "Seat No",
      "Student Name",
      "Remedial Exam Stage",
      ...subjectHeaders
    ];

    const sampleData = [sampleHeaders];
    effectiveList.forEach(s => {
      const semData = s.semesterResults?.[targetSemester];
      const marksCols = semSubjects.map(sub => {
        const subData = semData?.subjects?.[sub.code];
        if (subData && (subData.isBacklog || subData.grade === 'F')) {
          return `${subData.marks} (Current F)`;
        }
        return "Cleared";
      });

      sampleData.push([
        s.rollNo,
        s.seatNo || s.rollNo,
        s.name,
        targetStageName,
        ...marksCols
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(sampleData);
    XLSX.utils.book_append_sheet(wb, ws, `${examType}_Sem${targetSemester}`);
    XLSX.writeFile(wb, `CSE_IoT_${targetBatch}_Sem${targetSemester}_${examType}_Candidates_Template.xlsx`);
  }
}

// Download Academic Audit Excel Workbook
export function exportAcademicAuditExcel(students, departmentInfo) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Executive Summary
  const seList = students.filter(s => s.class === "SE");
  const teList = students.filter(s => s.class === "TE");
  const beList = students.filter(s => s.class === "BE");

  const summaryRows = [
    ["DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING (IoT) - ACADEMIC AUDIT REPORT"],
    ["Academic Year", departmentInfo.academicYear],
    ["Generated On", new Date().toLocaleString()],
    ["Total Enrolled Students", students.length],
    [],
    ["Class", "Total Students", "Cleared / Passed", "Pass %", "Distinction Count", "Backlog Count", "Mean CGPA"],
    [
      "SE (Second Year)",
      seList.length,
      seList.filter(s => s.activeBacklogs === 0).length,
      `${((seList.filter(s => s.activeBacklogs === 0).length / (seList.length || 1)) * 100).toFixed(1)}%`,
      seList.filter(s => s.cgpa >= 7.5 && s.activeBacklogs === 0).length,
      seList.filter(s => s.activeBacklogs > 0).length,
      (seList.reduce((a, s) => a + s.cgpa, 0) / (seList.length || 1)).toFixed(2)
    ],
    [
      "TE (Third Year)",
      teList.length,
      teList.filter(s => s.activeBacklogs === 0).length,
      `${((teList.filter(s => s.activeBacklogs === 0).length / (teList.length || 1)) * 100).toFixed(1)}%`,
      teList.filter(s => s.cgpa >= 7.5 && s.activeBacklogs === 0).length,
      teList.filter(s => s.activeBacklogs > 0).length,
      (teList.reduce((a, s) => a + s.cgpa, 0) / (teList.length || 1)).toFixed(2)
    ],
    [
      "BE (Final Year)",
      beList.length,
      beList.filter(s => s.activeBacklogs === 0).length,
      `${((beList.filter(s => s.activeBacklogs === 0).length / (beList.length || 1)) * 100).toFixed(1)}%`,
      beList.filter(s => s.cgpa >= 7.5 && s.activeBacklogs === 0).length,
      beList.filter(s => s.activeBacklogs > 0).length,
      (beList.reduce((a, s) => a + s.cgpa, 0) / (beList.length || 1)).toFixed(2)
    ]
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, "Executive Summary");

  // Sheet 2: Complete Student Directory
  const studentRows = [
    ["Roll No", "PRN", "Name", "Class", "Gender", "Attendance %", "CGPA", "Active Backlogs", "Performance Status"]
  ];
  students.forEach(s => {
    studentRows.push([
      s.rollNo,
      s.prn,
      s.name,
      s.class,
      s.gender,
      `${s.attendance}%`,
      s.cgpa,
      s.activeBacklogs,
      s.performanceTier
    ]);
  });
  const wsStudents = XLSX.utils.aoa_to_sheet(studentRows);
  XLSX.utils.book_append_sheet(wb, wsStudents, "Student Roster");

  // Sheet 3: At-Risk Students for Mentoring
  const atRiskRows = [
    ["ACADEMIC AUDIT - AT-RISK STUDENTS REQUIRING REMEDIAL ACTION"],
    ["Roll No", "Name", "Class", "CGPA", "Backlogs Count", "Attendance %", "Recommended Action"]
  ];
  students.filter(s => s.activeBacklogs > 0 || s.cgpa < 6.0).forEach(s => {
    atRiskRows.push([
      s.rollNo,
      s.name,
      s.class,
      s.cgpa,
      s.activeBacklogs,
      `${s.attendance}%`,
      s.activeBacklogs > 2 ? "Urgent Parent Meeting & Backlog Coaching" : "Assign Faculty Mentor & Tutorial Extra Classes"
    ]);
  });
  const wsAtRisk = XLSX.utils.aoa_to_sheet(atRiskRows);
  XLSX.utils.book_append_sheet(wb, wsAtRisk, "At-Risk Mentoring List");

  // Write and download
  XLSX.writeFile(wb, `CSE_IoT_Academic_Audit_${departmentInfo.academicYear.replace("-", "_")}.xlsx`);
}
