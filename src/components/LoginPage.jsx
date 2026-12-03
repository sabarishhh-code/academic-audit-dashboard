import React, { useState } from 'react';
import { 
  Cpu, 
  ShieldCheck, 
  UserCheck, 
  GraduationCap, 
  ArrowRight, 
  AlertCircle,
  Eye,
  EyeOff,
  UserPlus,
  LogIn,
  KeyRound,
  CheckCircle2
} from 'lucide-react';
import { DEPARTMENT_INFO } from '../data/mockData';
import { api } from '../utils/apiClient';

export const PRESET_USERS = {
  hod: {
    id: 'USER_HOD_SIES',
    name: DEPARTMENT_INFO.hodName,
    email: 'hod@sies.edu.in',
    defaultPass: 'Examcell@2026',
    role: 'HOD / Author',
    roleLabel: 'Head of Department & Author',
    designation: 'Professor & Head (CSE-IoT)',
    canUpload: true,
    canExport: true,
    avatar: 'HOD',
    badgeColor: 'sky',
    description: 'Full administrative authority to upload result sheets, modify benchmarks, and generate formal audit reports.'
  },
  faculty: {
    id: 'USER_FAC_SIES',
    name: 'Prof. Pooja Phad',
    email: 'poojavp@sies.edu.in',
    defaultPass: 'PoojaPhad@12',
    role: 'Course Faculty',
    roleLabel: 'Course Coordinator / Faculty',
    designation: 'Assistant Professor (CSE-IoT)',
    canUpload: false,
    canExport: true,
    avatar: 'PP',
    badgeColor: 'indigo',
    description: 'Read-only access to department academic analytics, subject-level outcomes, and student performance.'
  },
  student: {
    id: 'STU_124AX029',
    name: 'KOKATE PRATYUSH ATUL SANGEETA',
    rollNo: '124AX029',
    email: 'pratyushkiot124@gst.sies.edu.in',
    defaultPass: 'Pratyush@2606',
    class: 'SE',
    role: 'Student',
    roleLabel: 'Undergraduate Student (SE - IoT & CS)',
    designation: 'Seat: 124AX029 (Second Year IoT)',
    canUpload: false,
    canExport: false,
    avatar: 'PK',
    badgeColor: 'emerald',
    description: 'Student view: Private access to personal academic performance, transcripts, and IoT competency radar.'
  }
};

export default function LoginPage({ onLogin, onRegisterStudent, allStudents = [] }) {
  const [authMode, setAuthMode] = useState('signin'); // 'signin' or 'signup'
  const [isLoading, setIsLoading] = useState(false);
  
  // Sign In State (Secure & Empty by Default)
  const [emailOrRoll, setEmailOrRoll] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Student Sign Up Form State
  const [regFullName, setRegFullName] = useState('');
  const [regRollNo, setRegRollNo] = useState('');
  const [regYear, setRegYear] = useState('SE'); // 'SE', 'TE', 'BE'
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Sign In Submission with real validation
  const handleSignIn = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsLoading(true);

    const cleanInput = emailOrRoll.trim().toLowerCase();
    const cleanPass = password.trim();

    try {
      // 1. Authenticate with backend API and SQLite database
      const user = await api.login(cleanInput, cleanPass);
      setIsLoading(false);
      onLogin(user);
    } catch (err) {
      // 2. Offline / Direct Fallback Validation if server is unreachable
      if (cleanInput === 'hod@sies.edu.in' || cleanInput === 'hod@cseiot.edu') {
        if (cleanPass === 'Examcell@2026') {
          setIsLoading(false);
          onLogin(PRESET_USERS.hod);
          return;
        } else {
          setErrorMsg('Invalid password entered for HOD / Author account.');
          setIsLoading(false);
          return;
        }
      }

      if (cleanInput === 'poojavp@sies.edu.in' || cleanInput === 'faculty@cseiot.edu') {
        if (cleanPass === 'PoojaPhad@12') {
          setIsLoading(false);
          onLogin(PRESET_USERS.faculty);
          return;
        } else {
          setErrorMsg('Invalid password entered for Faculty account.');
          setIsLoading(false);
          return;
        }
      }

      // Check student roll or email
      const isPratyush = cleanInput === 'pratyushkiot124@gst.sies.edu.in' || cleanInput === '124ax029';
      if (isPratyush) {
        if (cleanPass === 'Pratyush@2606') {
          setIsLoading(false);
          onLogin(PRESET_USERS.student);
          return;
        } else {
          setErrorMsg('Invalid password entered for Student (124AX029) account.');
          setIsLoading(false);
          return;
        }
      }

      const matched = allStudents.find(
        s => s.rollNo.toLowerCase() === cleanInput || 
             `${s.rollNo.toLowerCase()}@cseiot.edu` === cleanInput ||
             `${s.rollNo.toLowerCase()}@gst.sies.edu.in` === cleanInput
      );

      if (matched) {
        setErrorMsg('Invalid credentials. If you are a registered student, please verify your password or use Register Student.');
        setIsLoading(false);
        return;
      }

      setErrorMsg(err.message || 'Invalid Email/Roll Number or Password.');
      setIsLoading(false);
    }
  };

  // Student Registration Submission
  const handleSignUp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!regFullName.trim() || !regRollNo.trim() || !regPassword) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    const cleanRoll = regRollNo.toUpperCase().trim();
    setIsLoading(true);

    try {
      // Register in backend SQLite database
      await api.registerStudent({
        name: regFullName.trim(),
        rollNo: cleanRoll,
        class: regYear,
        password: regPassword
      });
    } catch (err) {
      console.warn("Backend register error (falling back to client store):", err);
    }

    // Update parent state & navigate
    onRegisterStudent({
      name: regFullName.trim(),
      rollNo: cleanRoll,
      class: regYear,
      password: regPassword
    });
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden font-sans">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-sky-500/15 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-4xl relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Side: Department Info & Scope */}
        <div className="lg:col-span-6 space-y-6">
          {/* Brand */}
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shadow-xl shadow-sky-500/30 text-white">
              <Cpu className="w-6 h-6 text-sky-100" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-black text-white tracking-tight">CSE–IoT</span>
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30">
                  AY 2025-26
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium">
                Academic Audit & Quality Assurance Portal
              </p>
            </div>
          </div>

          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Centralized Academic <br />
              <span className="gradient-text-sky">Audit & Student Portal</span>
            </h1>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Secure role-based access for <strong>HOD & Author</strong>, <strong>Faculty</strong>, and <strong>Students</strong> with SQLite database persistence.
            </p>
          </div>

          {/* Access Scope Cards */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3 text-xs">
            <div className="flex items-center space-x-2 text-sky-400 font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>Institutional Access Scope:</span>
            </div>
            
            <div className="space-y-2">
              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start space-x-2.5">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 flex-shrink-0 mt-0.5">
                  HOD & Author
                </span>
                <div className="text-slate-300">
                  <p className="font-semibold text-white">Department Head & Exam Authority</p>
                  <p className="text-[11px] text-slate-400">Full audit dashboard, result gazette upload, report generation & cohort transfers.</p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start space-x-2.5">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300 flex-shrink-0 mt-0.5">
                  Faculty
                </span>
                <div className="text-slate-300">
                  <p className="font-semibold text-white">Course Faculty & Coordinators</p>
                  <p className="text-[11px] text-slate-400">Class comparisons, subject deep dives, remedial tracking & gazette exports.</p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start space-x-2.5">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 flex-shrink-0 mt-0.5">
                  Student
                </span>
                <div className="text-slate-300">
                  <p className="font-semibold text-white">Enrolled Undergraduates</p>
                  <p className="text-[11px] text-slate-400">Private 360° personal dashboard, transcript history, SGPA/CGPA & backlog audit.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Auth Card (Sign In / Register Student) */}
        <div className="lg:col-span-6 w-full">
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-2xl relative">
            {/* Top Toggle between Sign In & Student Register */}
            <div className="flex items-center bg-slate-900/90 p-1 rounded-2xl border border-slate-800 mb-6">
              <button
                type="button"
                onClick={() => { setAuthMode('signin'); setErrorMsg(''); setSuccessMsg(''); }}
                className={`w-1/2 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                  authMode === 'signin'
                    ? 'bg-sky-500 text-white shadow-md shadow-sky-500/25'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('signup'); setErrorMsg(''); setSuccessMsg(''); }}
                className={`w-1/2 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${
                  authMode === 'signup'
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/25'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register Student</span>
              </button>
            </div>

            {/* --- SIGN IN MODE --- */}
            {authMode === 'signin' ? (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h2 className="text-xl font-bold text-white">Account Login</h2>
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <KeyRound className="w-3.5 h-3.5 text-sky-400" />
                    <span>Credentials Required</span>
                  </span>
                </div>
                <p className="text-xs text-slate-400 mb-4">Enter your institutional email or student roll number & password</p>

                {/* Sign In Form */}
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Institutional Email or Student Roll Number
                    </label>
                    <input
                      type="text"
                      value={emailOrRoll}
                      onChange={(e) => setEmailOrRoll(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 font-mono"
                      placeholder="e.g. name@sies.edu.in or 124AX029"
                      required
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-300">
                        Password
                      </label>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 font-mono pr-10"
                        placeholder="Enter password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Feedback Messages */}
                  {errorMsg && (
                    <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-1.5 animate-fadeIn">
                      <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {successMsg && (
                    <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-1.5 animate-fadeIn">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      <span>{successMsg}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 rounded-xl text-xs font-bold bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white shadow-xl shadow-sky-500/25 transition-all flex items-center justify-center space-x-2 mt-2 disabled:opacity-60"
                  >
                    <span>{isLoading ? 'Verifying Credentials...' : 'Sign In with Email & Password'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {/* Institutional Security Notice */}
                <div className="mt-4 pt-3.5 border-t border-slate-800/80 text-[11px] text-slate-400">
                  <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span className="text-[11px] text-slate-400 leading-tight">
                      Institutional Security Policy: Enter your registered official SIES email or student roll number and password to access your role-based workspace.
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              /* --- STUDENT REGISTRATION MODE --- */
              <div>
                <div className="flex items-center space-x-2 text-emerald-400 mb-1">
                  <UserPlus className="w-5 h-5" />
                  <h2 className="text-xl font-bold text-white">Create Student Account</h2>
                </div>
                <p className="text-xs text-slate-400 mb-4">Set up your student email and password to access your performance portal</p>

                <form onSubmit={handleSignUp} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={regFullName}
                      onChange={(e) => setRegFullName(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      placeholder="e.g. Tanmay Joshi"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Roll Number *
                      </label>
                      <input
                        type="text"
                        value={regRollNo}
                        onChange={(e) => setRegRollNo(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono uppercase"
                        placeholder="24IOT015"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Engineering Year *
                      </label>
                      <select
                        value={regYear}
                        onChange={(e) => setRegYear(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        <option value="SE">SE (Second Year)</option>
                        <option value="TE">TE (Third Year)</option>
                        <option value="BE">BE (Final Year)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Password *
                      </label>
                      <input
                        type="password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
                        placeholder="••••••••"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Confirm Password *
                      </label>
                      <input
                        type="password"
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
                        placeholder="••••••••"
                        required
                      />
                    </div>
                  </div>

                  {errorMsg && (
                    <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white shadow-xl shadow-emerald-500/25 transition-all flex items-center justify-center space-x-2 mt-2 disabled:opacity-60"
                  >
                    <span>{isLoading ? 'Creating Account...' : 'Register & Open My Performance Portal'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
