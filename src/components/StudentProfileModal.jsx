import React, { useState } from 'react';
import { 
  X, 
  Award, 
  AlertTriangle, 
  GraduationCap,
  Trash2,
  ArrowRightLeft,
  CheckCircle2,
  History,
  Flame,
  FileEdit,
  RefreshCw,
  HelpCircle
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar 
} from 'recharts';
import { getSubjectExamDetails, recordExamAttempt, EXAM_STAGES, STAGE_CONFIG } from '../utils/examLifecycle';

export default function StudentProfileModal({ 
  student, 
  onClose, 
  isHOD = false, 
  onDeleteStudent,
  batches = [],
  onTransferStudent,
  onUpdateStudent
}) {
  const [studentToDelete, setStudentToDelete] = useState(null);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [examModalSubject, setExamModalSubject] = useState(null);
  const [newExamMarks, setNewExamMarks] = useState(45);
  const [selectedExamStage, setSelectedExamStage] = useState(EXAM_STAGES.RETEST);
  const [targetBatchId, setTargetBatchId] = useState(
    batches.find(b => b.id !== (student?.batch || '2024-2028'))?.id || '2025-2029'
  );
  const [transferReason, setTransferReason] = useState('Year Down (ATKT Over-limit)');

  if (!student) return null;

  // Check if student has active Golden KT backlogs
  const goldenKtSubjects = [];
  Object.entries(student.semesterResults || {}).forEach(([sem, semData]) => {
    Object.entries(semData.subjects || {}).forEach(([code, sub]) => {
      if (sub.isBacklog || sub.grade === 'F') {
        const d = getSubjectExamDetails(sub, student);
        if (d.isGoldenKT) goldenKtSubjects.push({ sem, code, ...sub });
      }
    });
  });

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
        <div className="relative w-full max-w-4xl rounded-2xl glass-panel p-6 sm:p-8 border border-slate-700 shadow-2xl my-8 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95">
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
            title="Close Profile"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Modal Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white font-extrabold text-xl shadow-lg shadow-sky-500/20">
                {student.name.charAt(0)}
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-2xl font-bold text-white">{student.name}</h3>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                    {student.class} ({student.batch || '2024-2028'})
                  </span>
                  {student.originalBatch && student.originalBatch !== (student.batch || '2024-2028') && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                      <History className="w-3 h-3 inline" />
                      <span>Transferred from {student.originalBatch}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  Roll No: {student.rollNo} • PRN: {student.prn} • Gender: {student.gender}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3 bg-slate-900/90 p-3 rounded-xl border border-slate-800">
              <div className="text-right">
                <p className="text-[10px] text-slate-400">Cumulative CGPA</p>
                <p className="text-2xl font-black text-amber-400 font-mono">{student.cgpa}</p>
              </div>
              <div className="pl-3 border-l border-slate-800 text-right">
                <p className="text-[10px] text-slate-400">Attendance</p>
                <p className={`text-base font-bold ${student.attendance < 75 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {student.attendance}%
                </p>
              </div>
            </div>
          </div>

          {/* Golden KT Academic Warning Banner (if student has Golden KT papers) */}
          {goldenKtSubjects.length > 0 && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-orange-500/15 to-rose-500/15 border-2 border-amber-500/40 text-xs shadow-xl shadow-amber-500/10 flex items-start justify-between gap-3 animate-fadeIn">
              <div className="flex items-start space-x-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Flame className="w-5 h-5 text-amber-400 animate-bounce" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-extrabold text-amber-300 text-sm tracking-wide">
                      🚨 Critical Academic Alert: Golden KT Active ({goldenKtSubjects.length} Subject{goldenKtSubjects.length > 1 ? 's' : ''})
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/30 text-amber-200 border border-amber-400/40">
                      Final Chance
                    </span>
                  </div>
                  <p className="text-slate-300 text-[11px] mt-1 leading-relaxed">
                    Student has failed both the <strong>Regular Exam</strong>, <strong>Retest</strong>, and the subsequent <strong>KT Exam</strong>. 
                    This is the final <strong>Golden KT Mercy Attempt</strong>. Failure to clear will immediately result in a <strong>Year Down (YD)</strong> requiring cohort transfer.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {goldenKtSubjects.map(g => (
                      <span key={g.code} className="px-2 py-0.5 rounded bg-slate-950/80 border border-amber-500/40 font-mono text-[10px] text-amber-300">
                        {g.code} - {g.subjectName} ({g.marks}/100)
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Progression & IoT Competency Radar Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-6">
            {/* SGPA Progression Chart */}
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-white">Semester-Wise SGPA Progression</span>
                <span className="text-[10px] text-sky-400">Term Trajectory</span>
              </div>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart 
                    data={Object.entries(student.semesterResults || {}).map(([sem, res]) => ({
                      semester: `Sem ${sem}`,
                      sgpa: res.sgpa
                    }))}
                    margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                    <XAxis dataKey="semester" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#94a3b8" domain={[4.0, 10.0]} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff' }} />
                    <Line 
                      type="monotone" 
                      dataKey="sgpa" 
                      stroke="#38bdf8" 
                      strokeWidth={3} 
                      dot={{ r: 4, fill: '#0284c7' }} 
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* IoT Skill Domain Radar */}
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-white">IoT Domain Competencies</span>
                <span className="text-[10px] text-indigo-400">Technical Skill Matrix</span>
              </div>
              <div className="h-48 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart 
                    data={[
                      { domain: 'Hardware / Embedded', score: student.domainScores?.hardwareEmbedded || 75 },
                      { domain: 'IoT Networking', score: student.domainScores?.iotNetworking || 80 },
                      { domain: 'Programming / DSA', score: student.domainScores?.softwareProgramming || 85 },
                      { domain: 'Cloud & Analytics', score: student.domainScores?.cloudDataAnalytics || 78 },
                      { domain: 'Cyber Security', score: student.domainScores?.cyberSecurity || 72 }
                    ]}
                    margin={{ top: 5, right: 15, left: 15, bottom: 5 }}
                  >
                    <PolarGrid stroke="#334155" />
                    <PolarAngleAxis dataKey="domain" stroke="#94a3b8" tick={{ fontSize: 9 }} />
                    <PolarRadiusAxis stroke="#64748b" domain={[0, 100]} />
                    <Radar name="Proficiency" dataKey="score" stroke="#818cf8" fill="#818cf8" fillOpacity={0.4} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Complete Semester Transcripts */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-sky-400" /> Academic Transcript Breakdown
            </h4>

            {Object.entries(student.semesterResults || {}).map(([semNum, semData]) => (
              <div key={semNum} className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-white text-sm">Semester {semNum}</span>
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-slate-800 text-sky-400">
                      SGPA: {semData.sgpa}
                    </span>
                  </div>
                  <span className={`text-xs font-bold ${semData.backlogs === 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {semData.backlogs === 0 ? 'Passed / Clear' : `${semData.backlogs} Backlog(s)`}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3">Subject</th>
                        <th className="py-2.5 px-3">Faculty</th>
                        <th className="py-2.5 px-3">Marks</th>
                        <th className="py-2.5 px-3">Grade</th>
                        <th className="py-2.5 px-3">Credits</th>
                        <th className="py-2.5 px-3">Exam Stage & Status</th>
                        <th className="py-2.5 px-3 text-right">Remedial Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-slate-300">
                      {Object.entries(semData.subjects || {}).map(([sCode, sInfo]) => {
                        const examDetails = getSubjectExamDetails(sInfo, student);
                        return (
                          <tr key={sCode} className={examDetails.isGoldenKT ? "bg-amber-500/5" : "hover:bg-slate-950/40"}>
                            <td className="py-2.5 px-3">
                              <span className="font-semibold text-white">{sInfo.subjectName}</span>
                              <span className="text-[10px] text-slate-500 font-mono ml-1.5">({sInfo.short})</span>
                            </td>
                            <td className="py-2.5 px-3 text-slate-400">{sInfo.faculty}</td>
                            <td className="py-2.5 px-3 font-mono font-semibold text-white">{sInfo.marks}/100</td>
                            <td className="py-2.5 px-3 font-bold font-mono text-sky-400">{sInfo.grade}</td>
                            <td className="py-2.5 px-3">{sInfo.credits}</td>
                            <td className="py-2.5 px-3">
                              {sInfo.isBacklog ? (
                                <div className="space-y-1">
                                  {examDetails.isGoldenKT ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-500/10 animate-pulse">
                                      <Flame className="w-3 h-3 text-amber-400" />
                                      <span>Golden KT (Final Chance)</span>
                                    </span>
                                  ) : examDetails.isKT ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-500/20 text-orange-300 border border-orange-500/40">
                                      <RefreshCw className="w-3 h-3 text-orange-400" />
                                      <span>KT Exam (2nd Attempt)</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                                      <AlertTriangle className="w-3 h-3 text-rose-400" />
                                      <span>Retest (1st Remedial)</span>
                                    </span>
                                  )}
                                </div>
                              ) : sInfo.clearedInStage ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                  <span>Cleared in {sInfo.clearedInStage}</span>
                                </span>
                              ) : (
                                <span className="text-emerald-400 text-[11px] font-medium flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Passed (Regular)
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              {sInfo.isBacklog ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setExamModalSubject({ semNum, sCode, sInfo, examDetails });
                                    setNewExamMarks(45);
                                    setSelectedExamStage(examDetails.stage);
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all inline-flex items-center gap-1 ${
                                    examDetails.isGoldenKT
                                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20'
                                      : 'bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700'
                                  }`}
                                  title={`Record ${examDetails.stage} examination score`}
                                >
                                  <FileEdit className="w-3 h-3" />
                                  <span>Take {examDetails.stage}</span>
                                </button>
                              ) : (
                                <span className="text-[10px] text-slate-500 font-mono">-</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>

          {/* Mentoring & Action Item Footer */}
          <div className="mt-6 p-4 rounded-xl bg-slate-900/90 border border-slate-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-bold text-sky-400">Faculty Mentoring Recommendation:</p>
              <p className="text-slate-300 mt-0.5">
                {student.activeBacklogs > 0
                  ? `Student requires intensive remedial tutoring for backlogged courses. Target 1:1 guidance with subject coordinators.`
                  : student.cgpa >= 8.5
                  ? `Encourage student for competitive programming, IoT research publications, and Tier-1 product company placements.`
                  : `Student maintains steady academic progression. Recommend participation in hardware hackathons.`}
              </p>
            </div>
            <div className="flex items-center space-x-2">
              {isHOD && onTransferStudent && (
                <button
                  onClick={() => setIsTransferModalOpen(true)}
                  className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold whitespace-nowrap transition-all"
                  title="Transfer student to a junior repeating cohort due to year-down / drop out"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>Transfer Cohort (Year Down)</span>
                </button>
              )}
              {isHOD && onDeleteStudent && (
                <button
                  onClick={() => setStudentToDelete(student)}
                  className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-semibold whitespace-nowrap transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Student</span>
                </button>
              )}
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-white font-semibold whitespace-nowrap transition-all"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal (HOD / Author Only) */}
      {studentToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="relative w-full max-w-md rounded-2xl glass-panel p-6 border border-rose-500/40 shadow-2xl bg-slate-900 text-slate-100 animate-in fade-in zoom-in-95">
            <div className="flex items-start space-x-3.5">
              <div className="p-3 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex-shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-white">Delete Student Record?</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Are you sure you want to permanently delete this student's records from the academic audit dataset?
                </p>
                <div className="mt-3 p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs space-y-1">
                  <div className="font-bold text-white flex items-center justify-between">
                    <span>{studentToDelete.name}</span>
                    <span className="font-mono text-sky-400">{studentToDelete.rollNo}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center justify-between">
                    <span>PRN: {studentToDelete.prn}</span>
                    <span>CGPA: <strong className="text-amber-400 font-mono">{studentToDelete.cgpa}</strong></span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Class: {studentToDelete.class} • Cohort: {studentToDelete.batch || '2024-2028'}
                  </div>
                </div>
                <p className="text-[11px] text-rose-400 mt-3 flex items-center gap-1.5 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                  This will immediately update batch metrics, class averages, and local storage.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end space-x-2 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setStudentToDelete(null)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteStudent) {
                    onDeleteStudent(studentToDelete.id);
                  }
                  setStudentToDelete(null);
                  onClose();
                }}
                className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-lg shadow-rose-600/30 transition-all flex items-center space-x-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cohort Transfer / Year-Down Modal (HOD / Author Only) */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl glass-panel p-6 border border-slate-700 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                <ArrowRightLeft className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Transfer Cohort (Year Down / Drop)</h3>
                <p className="text-[11px] text-slate-400">Reassign student to repeating junior batch</p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1">
              <div className="flex justify-between font-semibold text-white">
                <span>{student.name}</span>
                <span className="font-mono text-sky-400">{student.rollNo}</span>
              </div>
              <div className="flex justify-between text-slate-400 text-[11px]">
                <span>Current Batch: <strong className="text-white">{student.batch || '2024-2028'}</strong></span>
                <span>Active Backlogs: <strong className="text-rose-400">{student.activeBacklogs}</strong></span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  Destination Repeating Batch:
                </label>
                <select
                  value={targetBatchId}
                  onChange={(e) => setTargetBatchId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-semibold text-xs focus:outline-none focus:border-amber-500"
                >
                  {batches
                    .filter(b => b.id !== (student.batch || '2024-2028'))
                    .map(b => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.academicYears || b.class || b.id})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  Academic Reason for Transfer:
                </label>
                <select
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-amber-500"
                >
                  <option value="Year Down (ATKT Over-limit)">Year Down (ATKT Over-limit)</option>
                  <option value="Academic Drop / Medical Gap Year">Academic Drop / Medical Gap Year</option>
                  <option value="Remedial Course Repeater">Remedial Course Repeater</option>
                  <option value="Voluntary Term Drop">Voluntary Term Drop</option>
                </select>
              </div>

              <div className="p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/20 text-[11px] text-sky-300 flex items-start gap-1.5">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-sky-400 mt-0.5" />
                <span>All past semester transcripts, earned credits, and university PRN records will be strictly preserved in SQLite database.</span>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(false)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onTransferStudent) {
                    onTransferStudent(student.id, targetBatchId, transferReason);
                  }
                  setIsTransferModalOpen(false);
                  onClose();
                }}
                className="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-lg shadow-amber-500/20 transition-all flex items-center space-x-1.5"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>Confirm Transfer</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Remedial Exam Attempt Modal (Retest / KT / Golden KT) */}
      {examModalSubject && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl glass-panel p-6 border border-slate-700 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 pb-3 border-b border-slate-800">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                selectedExamStage === EXAM_STAGES.GOLDEN_KT
                  ? 'bg-amber-500/20 text-amber-400'
                  : selectedExamStage === EXAM_STAGES.KT
                  ? 'bg-orange-500/20 text-orange-400'
                  : 'bg-rose-500/20 text-rose-400'
              }`}>
                {selectedExamStage === EXAM_STAGES.GOLDEN_KT ? (
                  <Flame className="w-5 h-5 text-amber-400 animate-pulse" />
                ) : (
                  <RefreshCw className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Record Remedial Exam Score</h3>
                <p className="text-[11px] text-slate-400">Semester {examModalSubject.semNum} Examination Progression</p>
              </div>
            </div>

            {/* Subject Summary Card */}
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1.5">
              <div className="flex items-center justify-between font-bold text-white">
                <span className="truncate">{examModalSubject.sInfo.subjectName}</span>
                <span className="font-mono text-sky-400 ml-2">{examModalSubject.sCode}</span>
              </div>
              <div className="flex items-center justify-between text-slate-400 text-[11px]">
                <span>Previous Score: <strong className="text-rose-400 font-mono">{examModalSubject.sInfo.marks}/100 ({examModalSubject.sInfo.grade})</strong></span>
                <span>Current Stage: <strong className="text-amber-300 font-mono">{examModalSubject.examDetails.stage}</strong></span>
              </div>
            </div>

            {/* Exam Progression Ladder */}
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/80 text-[11px]">
              <span className="text-slate-400 font-semibold block mb-2">College Exam Lifecycle:</span>
              <div className="grid grid-cols-4 gap-1 text-center font-mono text-[10px]">
                <div className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-400">
                  1. Regular
                </div>
                <div className={`p-1 rounded border ${selectedExamStage === EXAM_STAGES.RETEST ? 'bg-rose-500/20 border-rose-500/40 text-rose-300 font-bold' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
                  2. Retest
                </div>
                <div className={`p-1 rounded border ${selectedExamStage === EXAM_STAGES.KT ? 'bg-orange-500/20 border-orange-500/40 text-orange-300 font-bold' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
                  3. KT Exam
                </div>
                <div className={`p-1 rounded border ${selectedExamStage === EXAM_STAGES.GOLDEN_KT ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 font-bold animate-pulse' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
                  4. Golden KT 🚨
                </div>
              </div>
            </div>

            {/* Input Form */}
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  Examination Session Attempt:
                </label>
                <select
                  value={selectedExamStage}
                  onChange={(e) => setSelectedExamStage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-semibold text-xs focus:outline-none focus:border-sky-500 font-mono"
                >
                  <option value={EXAM_STAGES.RETEST}>Retest (Immediate Remedial Attempt)</option>
                  <option value={EXAM_STAGES.KT}>KT Exam (Allowed To Keep Term Attempt)</option>
                  <option value={EXAM_STAGES.GOLDEN_KT}>Golden KT (Final Mercy Attempt before YD)</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-300">
                    New Marks Obtained (Passing: 40/100):
                  </label>
                  <span className={`font-mono font-bold text-xs ${Number(newExamMarks) >= 40 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {Number(newExamMarks) >= 40 ? 'CLEARS SUBJECT ✅' : 'FAILS (ESCALATES NEXT) ❌'}
                  </span>
                </div>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={newExamMarks}
                  onChange={(e) => setNewExamMarks(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-base font-bold focus:outline-none focus:border-sky-500"
                  placeholder="e.g. 45"
                  required
                />
              </div>

              {Number(newExamMarks) < 40 && selectedExamStage === EXAM_STAGES.KT && (
                <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[11px] text-amber-300 flex items-start gap-1.5 font-medium">
                  <Flame className="w-4 h-4 flex-shrink-0 text-amber-400 mt-0.5" />
                  <span>Failing in KT Exam will advance this subject to <strong>Golden KT (Final Chance)</strong>!</span>
                </div>
              )}

              {Number(newExamMarks) < 40 && selectedExamStage === EXAM_STAGES.GOLDEN_KT && (
                <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-[11px] text-rose-300 flex items-start gap-1.5 font-medium">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-400 mt-0.5" />
                  <span>Failing in Golden KT triggers a mandatory <strong>Year Down (YD)</strong> requiring cohort reassignment.</span>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setExamModalSubject(null)}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!examModalSubject) return;
                  try {
                    const updated = recordExamAttempt(
                      student,
                      examModalSubject.semNum,
                      examModalSubject.sCode,
                      Number(newExamMarks),
                      selectedExamStage
                    );
                    if (onUpdateStudent) {
                      onUpdateStudent(updated);
                    }
                    setExamModalSubject(null);
                  } catch (err) {
                    console.error("Failed to record exam attempt:", err);
                  }
                }}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold shadow-lg transition-all flex items-center space-x-1.5 ${
                  Number(newExamMarks) >= 40
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
                    : 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/20'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Save {selectedExamStage} Result</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
