import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { getGradeInfo, INITIAL_STUDENTS, SUBJECT_METADATA } from '../data/mockData';
import { EXAM_STAGES, STAGE_CONFIG, getSubjectExamDetails } from './examLifecycle';
import { EXAM_TYPES } from './fileParser';

// Set up the worker for Vite/browser environment
if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
}

/**
 * Extracts raw text items with page coordinates from a PDF file
 */
export async function extractTextFromPDF(file) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;

  const pagesData = [];

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();
    
    // Sort text items by vertical position (Y descending), then horizontal (X ascending)
    const items = textContent.items.map(item => ({
      str: item.str,
      x: item.transform[4],
      y: item.transform[5],
      width: item.width,
      height: item.height
    }));

    // Group items into lines based on Y proximity
    items.sort((a, b) => b.y - a.y || a.x - b.x);

    const lines = [];
    let currentLine = [];
    let currentY = null;

    items.forEach(item => {
      if (item.str.trim() === '') return;
      if (currentY === null || Math.abs(item.y - currentY) <= 3) {
        currentLine.push(item);
        currentY = item.y;
      } else {
        if (currentLine.length > 0) {
          // Sort items in line by X coordinate
          currentLine.sort((a, b) => a.x - b.x);
          lines.push(currentLine.map(i => i.str).join(' '));
        }
        currentLine = [item];
        currentY = item.y;
      }
    });

    if (currentLine.length > 0) {
      currentLine.sort((a, b) => a.x - b.x);
      lines.push(currentLine.map(i => i.str).join(' '));
    }

    pagesData.push({
      pageNum,
      lines,
      fullText: lines.join('\n')
    });
  }

  return pagesData;
}

/**
 * Parses university gazette PDF text to extract student result records
 */
export async function parseUploadedPdf(
  file,
  targetBatch = "2024-2028",
  targetSemester = 4,
  cohortStudents = [],
  examType = 'REGULAR'
) {
  const pagesData = await extractTextFromPDF(file);
  const allLines = pagesData.flatMap(p => p.lines);
  const fullDocumentText = allLines.join('\n');

  // Detect subject codes in the document header (e.g. CSEC301, CSEC402, MDMC40X1)
  const detectedCodes = [];
  const codeRegex = /\b(CSE[CLMP]\d{3}[A-Z\d]?|MDMC\d{2}[A-Z\d]+)\b/g;
  let match;
  while ((match = codeRegex.exec(fullDocumentText)) !== null) {
    const code = match[0].toUpperCase();
    if (!detectedCodes.includes(code)) {
      detectedCodes.push(code);
    }
  }

  // Fallback to official semester metadata if not detected in PDF header
  const semMetadata = SUBJECT_METADATA[`SE-SEM${targetSemester}`] || [];
  const subjectList = detectedCodes.length > 0 
    ? detectedCodes 
    : semMetadata.map(s => s.code);

  const batchCohort = (cohortStudents && cohortStudents.length > 0)
    ? cohortStudents.filter(s => s.batch === targetBatch)
    : (targetBatch === "2024-2028" ? INITIAL_STUDENTS.filter(s => s.batch === "2024-2028") : []);

  const parsedStudents = [];
  let clearedSubjectsCount = 0;
  let escalatedSubjectsCount = 0;
  let newlyClearedStudents = 0;
  let matchedStudentCount = 0;

  const stageLabel = EXAM_TYPES[examType]?.stageName || EXAM_STAGES.REGULAR;
  const currentDate = new Date().toISOString().split('T')[0];

  // For each enrolled student in the batch, search for their record in the PDF text
  batchCohort.forEach(student => {
    const rollPattern = new RegExp(`\\b${student.rollNo}\\b`, 'i');
    const prnPattern = student.prn ? new RegExp(`\\b${student.prn}\\b`, 'i') : null;
    const seatPattern = student.seatNo ? new RegExp(`\\b${student.seatNo}\\b`, 'i') : null;
    
    // Split name into first two significant tokens for fuzzy match
    const nameTokens = student.name.split(' ').filter(t => t.length > 2);
    const firstName = nameTokens[0] || '';
    const lastName = nameTokens[1] || '';

    // Find the text block or line containing this student
    const studentLineIdx = allLines.findIndex(line => {
      const upper = line.toUpperCase();
      return rollPattern.test(upper) ||
             (seatPattern && seatPattern.test(upper)) ||
             (prnPattern && prnPattern.test(upper)) ||
             (firstName && lastName && upper.includes(firstName) && upper.includes(lastName));
    });

    if (studentLineIdx === -1) {
      // Not found in this PDF upload: preserve current student state
      parsedStudents.push(student);
      return;
    }

    matchedStudentCount++;

    // Extract surrounding window of lines for this student's result block (typically 5-15 lines)
    const blockStart = Math.max(0, studentLineIdx - 2);
    const blockEnd = Math.min(allLines.length, studentLineIdx + 16);
    const studentBlockText = allLines.slice(blockStart, blockEnd).join(' ');

    const currentSemNum = Number(targetSemester) || 4;
    const existingSemResult = student.semesterResults?.[currentSemNum] || {
      semesterNumber: currentSemNum,
      sgpa: 0,
      earnedCredits: 0,
      totalCredits: 21,
      backlogs: 0,
      subjects: {}
    };

    const updatedSubjects = { ...(existingSemResult.subjects || {}) };
    const prevActiveBacklogs = student.activeBacklogs;

    // Search for marks for each subject in this student's text block
    subjectList.forEach(subCode => {
      const existingSub = updatedSubjects[subCode] || {
        subjectName: subCode,
        short: subCode,
        credits: subCode.includes('L') ? 1 : subCode.includes('404') || subCode.includes('305') ? 2 : 3,
        maxMarks: subCode.includes('L') ? 50 : 100
      };

      const maxMark = existingSub.maxMarks || (subCode.includes('L') ? 50 : 100);
      const minPass = maxMark <= 25 ? 10 : maxMark <= 50 ? 20 : maxMark <= 75 ? 30 : 40;

      // Regex to find marks near the subject code or in the marks line:
      // Looks for e.g. "CSEC301 ... 46", "31 12 03 46", "24E", "07F", "56 (C)"
      const subPattern = new RegExp(`${subCode}[\\s\\S]{0,80}?(\\b\\d{1,3}[EFP]?|ABS|\\bA\\b)`, 'i');
      const subMatch = studentBlockText.match(subPattern);

      let mark = null;
      let isAbsent = false;
      let hasE = false;
      let hasF = false;

      if (subMatch) {
        const token = subMatch[1].toUpperCase();
        if (token === 'A' || token === 'ABS' || token === 'AB') {
          isAbsent = true;
          mark = 0;
        } else {
          hasE = token.includes('E');
          hasF = token.includes('F');
          const digits = token.match(/\d+/);
          mark = digits ? Number(digits[0]) : null;
        }
      }

      // If subject was not explicitly matched by code in the block, check if student had an active backlog in this subject
      const isCandidatePaper = existingSub.isBacklog || existingSub.grade === 'F';

      if (mark === null && examType !== 'REGULAR') {
        // In remedial exams, if this subject wasn't taken or mentioned, don't overwrite it
        return;
      }

      const effectiveMark = mark !== null ? mark : existingSub.marks || 0;
      const isPassed = !isAbsent && !hasF && effectiveMark >= minPass;
      const grade = getGradeInfo(effectiveMark, maxMark);

      const previousHistory = Array.isArray(existingSub.attemptsHistory)
        ? [...existingSub.attemptsHistory]
        : [{ stage: EXAM_STAGES.REGULAR, marks: existingSub.marks || 0, grade: existingSub.grade || 'F', date: 'Regular Exam' }];

      previousHistory.push({
        stage: stageLabel,
        marks: effectiveMark,
        grade: isPassed ? (hasE ? `(${grade.grade})` : grade.grade) : 'F',
        passed: isPassed,
        date: currentDate
      });

      existingSub.marks = effectiveMark;
      existingSub.grade = isPassed ? (hasE ? `(${grade.grade})` : grade.grade) : 'F';
      existingSub.points = isPassed ? grade.points : 0;
      existingSub.attemptsHistory = previousHistory;

      if (isPassed) {
        if (isCandidatePaper) clearedSubjectsCount++;
        existingSub.isBacklog = false;
        existingSub.clearedInStage = stageLabel;
        existingSub.examStage = stageLabel;
      } else {
        if (isCandidatePaper) escalatedSubjectsCount++;
        existingSub.isBacklog = true;
        existingSub.clearedInStage = null;

        if (examType === 'RETEST') {
          existingSub.examStage = EXAM_STAGES.KT;
        } else if (examType === 'KT') {
          existingSub.examStage = EXAM_STAGES.GOLDEN_KT;
        } else {
          existingSub.examStage = EXAM_STAGES.GOLDEN_KT;
        }
      }

      updatedSubjects[subCode] = existingSub;
    });

    // Check if the PDF line has explicit SGPA / SGPI (e.g. "SGPI 6.77" or "SGPI: 7.82" or "6.77")
    const sgpiMatch = studentBlockText.match(/SGPI[:\s]*([0-9]+\.[0-9]{2})/i) ||
                      studentBlockText.match(/\b([5-9]\.[0-9]{2})\b/);
    const parsedSgpa = sgpiMatch ? Number(sgpiMatch[1]) : null;

    // Recalculate Semester Backlogs & SGPA
    let semEarned = 0;
    let semCreds = 0;
    let semBacklogs = 0;

    Object.values(updatedSubjects).forEach(sub => {
      const creds = sub.credits || 3;
      semEarned += (sub.points || 0) * creds;
      semCreds += creds;
      if (sub.isBacklog || sub.grade === 'F') semBacklogs++;
    });

    const semSgpa = semBacklogs === 0 
      ? (parsedSgpa || (semCreds > 0 ? Number((semEarned / semCreds).toFixed(2)) : 0))
      : 0;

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
      ...(student.semesterResults || {}),
      [currentSemNum]: updatedSemResult
    };

    // Recalculate cumulative CGPA & active backlogs across ALL semesters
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

    const calculatedCgpa = totalCreds > 0 ? Number((totalEarned / totalCreds).toFixed(2)) : student.cgpa;
    let tier = "First Class";
    if (totalActiveBacklogs > 0) tier = "At-Risk (Backlogs)";
    else if (calculatedCgpa >= 8.5) tier = "Outstanding";
    else if (calculatedCgpa >= 7.5) tier = "Distinction";
    else if (calculatedCgpa >= 6.0) tier = "First Class";
    else tier = "Pass Class";

    parsedStudents.push({
      ...student,
      activeBacklogs: totalActiveBacklogs,
      cgpa: calculatedCgpa,
      percentage: Number((calculatedCgpa * 9.5).toFixed(1)),
      performanceTier: tier,
      result: totalActiveBacklogs === 0 ? 'P' : 'ATKT',
      semesterResults: mergedSemesterResults
    });
  });

  const maleCount = parsedStudents.filter(s => s.gender === "Male").length;
  const femaleCount = parsedStudents.filter(s => s.gender === "Female").length;

  return {
    fileName: file.name,
    fileType: 'PDF',
    examType,
    stageName: stageLabel,
    studentCount: parsedStudents.length,
    updatedStudentCount: matchedStudentCount,
    clearedSubjectsCount,
    escalatedSubjectsCount,
    newlyClearedStudents,
    maleCount,
    femaleCount,
    isCohortPreserved: targetBatch === "2024-2028",
    students: parsedStudents
  };
}
