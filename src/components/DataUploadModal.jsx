import React, { useState } from 'react';
import { 
  X, 
  Upload, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  ArrowRight,
  GraduationCap,
  RefreshCw,
  AlertTriangle,
  Flame,
  FileText,
  Info,
  FileType2
} from 'lucide-react';
import { parseUploadedFile, downloadSampleTemplate, EXAM_TYPES } from '../utils/fileParser';
import { parseUploadedPdf } from '../utils/pdfParser';
import { EXAM_STAGES, getSubjectExamDetails } from '../utils/examLifecycle';

export default function DataUploadModal({ 
  onDataUploaded, 
  onClose, 
  batches = [], 
  defaultBatch = '2024-2028', 
  allStudents = [] 
}) {
  const [examType, setExamType] = useState('REGULAR'); // 'REGULAR', 'RETEST', 'KT', 'GOLDEN_KT'
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [uploadStats, setUploadStats] = useState(null);
  const [targetBatch, setTargetBatch] = useState(defaultBatch);
  const [targetSemester, setTargetSemester] = useState(4);

  const cohortStudents = allStudents.filter(s => s.batch === targetBatch);
  const isCohortPreservedBatch = targetBatch === '2024-2028';

  // Count active candidates for the selected remedial stage and semester
  const candidateCount = cohortStudents.filter(s => {
    const sem = s.semesterResults?.[targetSemester];
    if (!sem || !sem.subjects) return false;
    return Object.values(sem.subjects).some(sub => {
      if (!sub.isBacklog && sub.grade !== 'F') return false;
      const details = getSubjectExamDetails(sub, s);
      if (examType === 'GOLDEN_KT') return details.isGoldenKT;
      if (examType === 'KT') return details.isKT;
      if (examType === 'RETEST') return details.isRetest || sub.isBacklog;
      return true;
    });
  }).length;

  const handleFile = async (file) => {
    if (!file) return;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
      const result = isPdf
        ? await parseUploadedPdf(file, targetBatch, targetSemester, cohortStudents, examType)
        : await parseUploadedFile(file, targetBatch, targetSemester, cohortStudents, examType);

      setUploadStats(result);
    } catch (err) {
      console.error("Upload parse error:", err);
      setErrorMsg(err.message || "Failed to parse the file. Ensure valid PDF or Excel format.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleApplyData = () => {
    if (uploadStats && uploadStats.students) {
      onDataUploaded(uploadStats.students, targetBatch, {
        examType,
        semesterNumber: targetSemester,
        fileName: uploadStats.fileName
      });
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl my-8 rounded-2xl glass-panel p-6 sm:p-7 border border-slate-700 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              examType === 'GOLDEN_KT' ? 'bg-amber-500/20 text-amber-400' :
              examType === 'KT' ? 'bg-orange-500/20 text-orange-400' :
              examType === 'RETEST' ? 'bg-rose-500/20 text-rose-400' :
              'bg-sky-500/20 text-sky-400'
            }`}>
              {examType === 'GOLDEN_KT' ? <Flame className="w-5 h-5" /> :
               examType === 'KT' ? <AlertTriangle className="w-5 h-5" /> :
               examType === 'RETEST' ? <RefreshCw className="w-5 h-5" /> :
               <Upload className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <span>Upload Result Gazette</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  examType === 'GOLDEN_KT' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' :
                  examType === 'KT' ? 'bg-orange-500/20 text-orange-300 border-orange-500/40' :
                  examType === 'RETEST' ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' :
                  'bg-sky-500/20 text-sky-300 border-sky-500/40'
                }`}>
                  {EXAM_TYPES[examType]?.badge}
                </span>
              </h3>
              <p className="text-xs text-slate-400">HOD Examination Management: Regular Gazette, Retest, KT & Golden KT</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Exam Cycle Stage Selector (4 Stages) */}
        <div>
          <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
            Select Examination Stage / Category
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {/* Regular Exam */}
            <button
              type="button"
              onClick={() => { setExamType('REGULAR'); setUploadStats(null); }}
              className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                examType === 'REGULAR'
                  ? 'bg-sky-500/20 border-sky-400 text-white shadow-lg shadow-sky-500/10'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <FileText className={`w-4 h-4 ${examType === 'REGULAR' ? 'text-sky-400' : 'text-slate-500'}`} />
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800/80 text-slate-300">Attempt 1</span>
              </div>
              <div className="font-bold text-xs">Regular Exam</div>
              <div className="text-[10px] text-slate-400 leading-tight mt-0.5">End-Sem Gazette</div>
            </button>

            {/* Retest Exam */}
            <button
              type="button"
              onClick={() => { setExamType('RETEST'); setUploadStats(null); }}
              className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                examType === 'RETEST'
                  ? 'bg-rose-500/20 border-rose-400 text-white shadow-lg shadow-rose-500/10'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <RefreshCw className={`w-4 h-4 ${examType === 'RETEST' ? 'text-rose-400' : 'text-slate-500'}`} />
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800/80 text-slate-300">Attempt 2</span>
              </div>
              <div className="font-bold text-xs">Retest Exam</div>
              <div className="text-[10px] text-slate-400 leading-tight mt-0.5">1st Remedial</div>
            </button>

            {/* KT Exam */}
            <button
              type="button"
              onClick={() => { setExamType('KT'); setUploadStats(null); }}
              className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                examType === 'KT'
                  ? 'bg-orange-500/20 border-orange-400 text-white shadow-lg shadow-orange-500/10'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <AlertTriangle className={`w-4 h-4 ${examType === 'KT' ? 'text-orange-400' : 'text-slate-500'}`} />
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800/80 text-slate-300">Attempt 3</span>
              </div>
              <div className="font-bold text-xs">KT Exam</div>
              <div className="text-[10px] text-slate-400 leading-tight mt-0.5">2nd Remedial</div>
            </button>

            {/* Golden KT */}
            <button
              type="button"
              onClick={() => { setExamType('GOLDEN_KT'); setUploadStats(null); }}
              className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                examType === 'GOLDEN_KT'
                  ? 'bg-amber-500/25 border-amber-400 text-white shadow-lg shadow-amber-500/10 animate-pulse'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <Flame className={`w-4 h-4 ${examType === 'GOLDEN_KT' ? 'text-amber-400' : 'text-slate-500'}`} />
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800/80 text-amber-300 font-bold">Attempt 4+</span>
              </div>
              <div className="font-bold text-xs">Golden KT</div>
              <div className="text-[10px] text-slate-400 leading-tight mt-0.5">Final Mercy</div>
            </button>
          </div>
        </div>

        {/* Lifecycle Policy Callout */}
        <div className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
          examType === 'GOLDEN_KT' ? 'bg-amber-950/30 border-amber-500/30 text-amber-200' :
          examType === 'KT' ? 'bg-orange-950/30 border-orange-500/30 text-orange-200' :
          examType === 'RETEST' ? 'bg-rose-950/30 border-rose-500/30 text-rose-200' :
          'bg-sky-950/30 border-sky-500/30 text-sky-200'
        }`}>
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="flex-1 space-y-0.5">
            <div className="font-bold">
              {EXAM_TYPES[examType]?.label}: {EXAM_TYPES[examType]?.description}
            </div>
            <div className="text-[11px] opacity-85">
              {examType === 'REGULAR' && "All failed subjects (< 40) will be logged into stage 2 (Retest Exam)."}
              {examType === 'RETEST' && "Passing papers (≥ 40) clear backlogs and recalculate SGPA. Uncleared papers escalate to Stage 3 (KT Exam)."}
              {examType === 'KT' && "Passing papers clear backlogs. Uncleared papers escalate to Stage 4 (🚨 Golden KT)."}
              {examType === 'GOLDEN_KT' && "High-stakes attempt. Uncleared papers result in Year-Down (YD) cohort transfer requirement."}
            </div>
          </div>
        </div>

        {/* 2. Batch & Semester Target Selector */}
        <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center space-x-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-sky-400" />
              <span>Target Cohort Batch</span>
            </label>
            <select
              value={targetBatch}
              onChange={(e) => { setTargetBatch(e.target.value); setUploadStats(null); }}
              className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-semibold focus:outline-none focus:border-sky-500"
            >
              {batches.map(b => (
                <option key={b.id} value={b.id}>{b.name} ({b.class || b.id})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Examination Semester
            </label>
            <select
              value={targetSemester}
              onChange={(e) => { setTargetSemester(Number(e.target.value)); setUploadStats(null); }}
              className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs font-semibold focus:outline-none focus:border-sky-500"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                <option key={s} value={s}>Semester {s}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Candidate Count Notice for Remedial Stages */}
        {examType !== 'REGULAR' && (
          <div className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-300">
              Current registered students with <strong className="text-white">Semester {targetSemester}</strong> backlogs at this stage:
            </span>
            <span className={`px-2 py-0.5 rounded-md font-mono font-bold ${
              candidateCount > 0 ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'bg-emerald-500/20 text-emerald-300'
            }`}>
              {candidateCount} Student{candidateCount === 1 ? '' : 's'}
            </span>
          </div>
        )}

        {/* 3. Drag & Drop File Upload Zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`p-6 border-2 border-dashed rounded-2xl text-center transition-all cursor-pointer ${
            isDragging
              ? 'border-sky-400 bg-sky-500/10'
              : 'border-slate-700/80 bg-slate-900/50 hover:border-slate-600'
          }`}
          onClick={() => document.getElementById('file-upload-input').click()}
        >
          <input
            id="file-upload-input"
            type="file"
            accept=".pdf, .xlsx, .xls, .csv"
            className="hidden"
            onChange={(e) => e.target.files && handleFile(e.target.files[0])}
          />

          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400">
              <FileText className="w-6 h-6" />
            </div>
            <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
          </div>

          <p className="text-sm font-bold text-white flex items-center justify-center gap-1.5">
            <span>{isLoading ? `Parsing ${EXAM_TYPES[examType]?.label} file...` : `Upload ${EXAM_TYPES[examType]?.label} File`}</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/40">
              PDF Gazette Supported
            </span>
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Drag & drop official <strong>University Gazette PDF</strong> directly, or Excel (.xlsx, .xls) / CSV
          </p>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="flex items-center space-x-2.5 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Success Preview */}
        {uploadStats && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {uploadStats.fileType === 'PDF' ? 'Official PDF Gazette' : 'Excel Sheet'} Validated Successfully
                </span>
                <span className={`px-2 py-0.2 rounded text-[10px] font-mono ${
                  uploadStats.fileType === 'PDF' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'bg-emerald-500/20 text-emerald-300'
                }`}>
                  {uploadStats.fileType || 'EXCEL'}
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">{uploadStats.fileName}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
              <div className="p-2 rounded-lg bg-slate-900/80">
                <div className="font-bold text-white">{uploadStats.updatedStudentCount || uploadStats.studentCount}</div>
                <div className="text-[10px] text-slate-400">Records Parsed</div>
              </div>

              {examType === 'REGULAR' ? (
                <>
                  <div className="p-2 rounded-lg bg-slate-900/80">
                    <div className="font-bold text-white">{uploadStats.maleCount} M / {uploadStats.femaleCount} F</div>
                    <div className="text-[10px] text-slate-400">Demographics</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900/80">
                    <div className="font-bold text-sky-400">Semester {targetSemester}</div>
                    <div className="text-[10px] text-slate-400">Exam Term</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900/80">
                    <div className="font-bold text-emerald-400">Preserved</div>
                    <div className="text-[10px] text-slate-400">63 Roster Lock</div>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-2 rounded-lg bg-slate-900/80">
                    <div className="font-bold text-emerald-400">+{uploadStats.clearedSubjectsCount}</div>
                    <div className="text-[10px] text-slate-400">Papers Cleared</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900/80">
                    <div className="font-bold text-orange-400">{uploadStats.escalatedSubjectsCount}</div>
                    <div className="text-[10px] text-slate-400">Escalated Next Stage</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900/80">
                    <div className="font-bold text-cyan-400">{uploadStats.newlyClearedStudents}</div>
                    <div className="text-[10px] text-slate-400">Newly All-Clear</div>
                  </div>
                </>
              )}
            </div>

            <button
              onClick={handleApplyData}
              className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5 transition-all shadow-lg ${
                examType === 'GOLDEN_KT'
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                  : examType === 'KT'
                  ? 'bg-orange-500 hover:bg-orange-400 text-slate-950 shadow-orange-500/20'
                  : examType === 'RETEST'
                  ? 'bg-rose-500 hover:bg-rose-400 text-white shadow-rose-500/20'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
              }`}
            >
              <span>Apply {EXAM_TYPES[examType]?.label} Results & Save to Database</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 4. Template Downloader */}
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
          <button
            onClick={() => downloadSampleTemplate('SE', targetBatch, targetSemester, cohortStudents, examType)}
            className="flex items-center space-x-1.5 text-xs text-sky-400 hover:text-sky-300 transition-colors font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {examType === 'REGULAR' 
                ? `Download Pre-filled Batch ${targetBatch} Regular Gazette Template`
                : `Download Pre-filled ${EXAM_TYPES[examType]?.label} Candidates Sheet (Sem ${targetSemester})`}
            </span>
          </button>

          <span className="text-[11px] text-slate-500 font-mono">UTF-8 • .xlsx Format</span>
        </div>
      </div>
    </div>
  );
}
