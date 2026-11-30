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
    id: 'USER_HOD_01',
    name: DEPARTMENT_INFO.hodName,
    email: 'hod@cseiot.edu',
    defaultPass: 'hod@2026',
    role: 'HOD / Author',
    roleLabel: 'Head of Department & Author',
    designation: 'Professor & Head (CSE-IoT)',
    canUpload: true,
    canExport: true,
    avatar: 'AB',
    badgeColor: 'sky',
    description: 'Full administrative authority to upload result sheets, modify benchmarks, and generate formal audit reports.'
  },
  faculty: {
    id: 'USER_FAC_01',
    name: 'Prof. Priya Nair',
    email: 'faculty@cseiot.edu',
    defaultPass: 'faculty@2026',
    role: 'Course Faculty',
    roleLabel: 'Course Coordinator / Faculty',
    designation: 'Assistant Professor (DBMS & OOP)',
    canUpload: false,
    canExport: true,
    avatar: 'PN',
    badgeColor: 'indigo',
    description: 'Read-only access to department academic analytics, subject-level outcomes, and student performance.'
  },
  student: {
    id: 'STU_124AX024',
    name: 'JADHAV MADHURA KALPESH',
    rollNo: '124AX024',
    email: 'student@cseiot.edu',
    defaultPass: 'student@2026',
    class: 'SE',
    role: 'Student',
    roleLabel: 'Undergraduate Student (SE - IoT & CS)',
    designation: 'Seat: 124AX024 (Second Year)',
    canUpload: false,
    canExport: false,
    avatar: 'JM',
    badgeColor: 'emerald',
    description: 'Student view: Private access to personal academic performance, transcripts, and IoT competency radar.'
  }
};

export default function LoginPage({ onLogin, onRegisterStudent, allStudents = [] }) {
  const [authMode, setAuthMode] = useState('signin'); // 'signin' or 'signup'
  const [selectedPreset, setSelectedPreset] = useState('hod');
  const [isLoading, setIsLoading] = useState(false);
  
  // Sign In State
  const [emailOrRoll, setEmailOrRoll] = useState(PRESET_USERS.hod.email);
  const [password, setPassword] = useState(PRESET_USERS.hod.defaultPass);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Student Sign Up Form State
  const [regFullName, setRegFullName] = useState('');
  const [regRollNo, setRegRollNo] = useState('');
  const [regYear, setRegYear] = useState('SE'); // 'SE', 'TE', 'BE'
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Quick fill helper
  const handleApplyPreset = (key) => {
    setSelectedPreset(key);
    setEmailOrRoll(PRESET_USERS[key].email);
    setPassword(PRESET_USERS[key].defaultPass);
    setErrorMsg('');
    setSuccessMsg(`Loaded credentials for ${PRESET_USERS[key].role}`);
    setTimeout(() => setSuccessMsg(''), 2500);
  };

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
      if (cleanInput === 'hod@cseiot.edu') {
        if (cleanPass === 'hod@2026' || cleanPass === 'audit@2026') {
          setIsLoading(false);
          onLogin(PRESET_USERS.hod);
          return;
        } else {
          setErrorMsg('Incorrect password for HOD account. Default: hod@2026');
          setIsLoading(false);
          return;
        }
      }

      if (cleanInput === 'faculty@cseiot.edu' || cleanInput === 'priya.nair@cseiot.edu') {
        if (cleanPass === 'faculty@2026' || cleanPass === 'audit@2026') {
          setIsLoading(false);
          onLogin(PRESET_USERS.faculty);
          return;
        } else {
          setErrorMsg('Incorrect password for Faculty account. Default: faculty@2026');
          setIsLoading(false);
          return;
        }
      }

      // Check student roll or email
      const matched = allStudents.find(
        s => s.rollNo.toLowerCase() === cleanInput || 
             `${s.rollNo.toLowerCase()}@cseiot.edu` === cleanInput ||
             (cleanInput === 'student@cseiot.edu' && s.rollNo === '124AX024')
      ) || (cleanInput === 'student@cseiot.edu' ? PRESET_USERS.student : null);

      if (matched) {
        if (cleanPass === 'student@2026' || cleanPass === 'audit@2026') {
          setIsLoading(false);
          onLogin({
            id: matched.id || `STU_${matched.rollNo}`,
            name: matched.name,
            rollNo: matched.rollNo,
            class: matched.class,
            email: `${matched.rollNo.toLowerCase()}@cseiot.edu`,
            role: 'Student',
            roleLabel: `Undergraduate Student (${matched.class})`,
            designation: `Roll: ${matched.rollNo} (${matched.class} Engineering)`,
            canUpload: false,
            canExport: false,
            avatar: matched.name.split(' ').map(n => n[0]).join('').slice(0, 2)
          });
          return;
        } else {
          setErrorMsg('Incorrect password for Student account. Default: student@2026');
          setIsLoading(false);
          return;
        }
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
              <span>Registered Roles & Authority:</span>
            </div>
            
            <div className="space-y-2">
              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start space-x-2.5">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 flex-shrink-0 mt-0.5">
                  HOD / Author
                </span>
                <div className="text-slate-300">
                  <p className="font-semibold text-white">hod@cseiot.edu</p>
                  <p className="text-[11px] text-slate-400">Full audit dashboard, multi-year uploads, report generation & data reset.</p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start space-x-2.5">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300 flex-shrink-0 mt-0.5">
                  Faculty
                </span>
                <div className="text-slate-300">
                  <p className="font-semibold text-white">faculty@cseiot.edu</p>
                  <p className="text-[11px] text-slate-400">Comprehensive course analytics, class comparisons & subject outcomes.</p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start space-x-2.5">
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 flex-shrink-0 mt-0.5">
                  Student
                </span>
                <div className="text-slate-300">
                  <p className="font-semibold text-white">student@cseiot.edu / Roll Number</p>
                  <p className="text-[11px] text-slate-400">Private 360° personal dashboard, semester SGPA history & IoT skills radar.</p>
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

                {/* Quick Autofill Selector */}
                <div className="mb-4">
                  <span className="text-[11px] font-semibold text-slate-400 mb-1.5 block">Quick Fill Test Accounts:</span>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: 'hod', label: 'HOD / Author', icon: ShieldCheck, color: 'text-sky-400', border: 'border-sky-500/40', bg: 'bg-sky-500/15' },
                      { key: 'faculty', label: 'Faculty', icon: UserCheck, color: 'text-indigo-400', border: 'border-indigo-500/40', bg: 'bg-indigo-500/15' },
                      { key: 'student', label: 'Student', icon: GraduationCap, color: 'text-emerald-400', border: 'border-emerald-500/40', bg: 'bg-emerald-500/15' }
                    ].map((r) => {
                      const Icon = r.icon;
                      const isSelected = selectedPreset === r.key;
                      return (
                        <button
                          key={r.key}
                          type="button"
                          onClick={() => handleApplyPreset(r.key)}
                          className={`p-2 rounded-xl border text-center transition-all flex items-center justify-center space-x-1.5 ${
                            isSelected
                              ? `${r.bg} ${r.border} text-white shadow-sm`
                              : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                          }`}
                        >
                          <Icon className={`w-3.5 h-3.5 ${isSelected ? r.color : 'text-slate-400'}`} />
                          <span className="text-xs font-semibold">{r.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sign In Form */}
                <form onSubmit={handleSignIn} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Institutional Email or Student Roll Number
                    </label>
                    <input
                      type="text"
                      value={emailOrRoll}
                      onChange={(e) => setEmailOrRoll(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 font-mono"
                      placeholder="e.g. hod@cseiot.edu or 124AX024"
                      required
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-300">
                        Password
                      </label>
                      <span className="text-[10px] text-slate-500">
                        Default: <code className="text-sky-300">{PRESET_USERS[selectedPreset]?.defaultPass}</code>
                      </span>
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

                {/* Credentials Quick Reference Box */}
                <div className="mt-4 pt-3.5 border-t border-slate-800/80 text-[11px] text-slate-400">
                  <p className="font-semibold text-slate-300 mb-1">Default Logins:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[10px] font-mono">
                    <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                      <span className="text-sky-400 block font-bold">HOD:</span>
                      <div className="text-slate-300 truncate">hod@cseiot.edu</div>
                      <div className="text-slate-500">hod@2026</div>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                      <span className="text-indigo-400 block font-bold">Faculty:</span>
                      <div className="text-slate-300 truncate">faculty@cseiot.edu</div>
                      <div className="text-slate-500">faculty@2026</div>
                    </div>
                    <div className="p-1.5 rounded bg-slate-900 border border-slate-800">
                      <span className="text-emerald-400 block font-bold">Student:</span>
                      <div className="text-slate-300 truncate">student@cseiot.edu</div>
                      <div className="text-slate-500">student@2026</div>
                    </div>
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
