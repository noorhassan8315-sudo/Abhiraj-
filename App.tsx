
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { User, Role, Batch, Notice, Course, BankDetails, Transaction, AttendanceRecord, Teacher, CoursePurchaseRequest } from './types';
import { ACiLogo, COLORS } from './constants';
import { Card, Button, Keypad, Toggle, Drawer, FormInput } from './components/Shared';
import { AiAssistant } from './components/AiAssistant';
import { login } from './services/authService';

const App: React.FC = () => {
  const generateRandomPin = () => Math.floor(1000 + Math.random() * 9000).toString();

  // --- Persistent States ---
  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('aci_users');
    return saved ? JSON.parse(saved) : [];
  });
  const [pendingRegistrations, setPendingRegistrations] = useState<any[]>(() => {
    const saved = localStorage.getItem('aci_pending');
    return saved ? JSON.parse(saved) : [];
  });
  const [pendingPurchases, setPendingPurchases] = useState<CoursePurchaseRequest[]>(() => {
    const saved = localStorage.getItem('aci_purchases_pending');
    return saved ? JSON.parse(saved) : [];
  });
  const [courses, setCourses] = useState<Course[]>(() => {
    const saved = localStorage.getItem('aci_courses');
    return saved ? JSON.parse(saved) : [
      { id: '1', name: 'ADCA', duration: '12 Months', fee: 15000, description: 'Advanced Diploma in Computer Applications' },
      { id: '2', name: 'DCA', duration: '6 Months', fee: 8000, description: 'Diploma in Computer Applications' },
      { id: '3', name: 'Basic Computer', duration: '3 Months', fee: 4000, description: 'Fundamentals of Computer Systems' }
    ];
  });
  const [bankDetails, setBankDetails] = useState<BankDetails>(() => {
    const saved = localStorage.getItem('aci_bank');
    return saved ? JSON.parse(saved) : {
      bankName: 'ICICI Bank', accountHolder: 'Abhiraj Computer Institute', accountNumber: '987654321098', ifsc: 'ICIC0001234', upiId: '7903956221@paytm', qrCode: undefined
    };
  });

  // --- Session & View States ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [view, setView] = useState<'LOGIN' | 'DASHBOARD' | 'STUDENTS' | 'COURSES' | 'PENDING' | 'PURCHASE_QUEUE'>('LOGIN');
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  
  // Drawer & Selection States
  const [showDrawer, setShowDrawer] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'ADD_STUDENT' | 'USER_DETAIL' | 'ADD_COURSE' | 'BANK_EDIT' | 'RECORD_PAYMENT'>('ADD_STUDENT');
  const [activeItem, setActiveItem] = useState<any>(null);
  const [showAiAssistant, setShowAiAssistant] = useState(false);

  // Form States
  const [fName, setFName] = useState('');
  const [fMobile, setFMobile] = useState('');
  const [fCourse, setFCourse] = useState('');
  const [fPhoto, setFPhoto] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payRemark, setPayRemark] = useState('');

  // Calendar States
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  useEffect(() => { localStorage.setItem('aci_users', JSON.stringify(users)); }, [users]);
  useEffect(() => { localStorage.setItem('aci_pending', JSON.stringify(pendingRegistrations)); }, [pendingRegistrations]);
  useEffect(() => { localStorage.setItem('aci_purchases_pending', JSON.stringify(pendingPurchases)); }, [pendingPurchases]);
  useEffect(() => { localStorage.setItem('aci_courses', JSON.stringify(courses)); }, [courses]);
  useEffect(() => { localStorage.setItem('aci_bank', JSON.stringify(bankDetails)); }, [bankDetails]);

  const isAdmin = currentUser?.role === 'ADMIN';

  const handleLogin = (pin: string) => {
    const loggedInUser = login(pin, users);
    if (loggedInUser) {
      setCurrentUser(loggedInUser);
      setView('DASHBOARD');
    } else {
      alert("Invalid Pin. Please try again.");
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setSelectedRole(null);
    setView('LOGIN');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, isForNew: boolean = true) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        if (isForNew) setFPhoto(base64);
        else {
          const updated = users.map(u => u.id === activeItem.id ? { ...u, avatar: base64 } : u);
          setUsers(updated);
          setActiveItem({ ...activeItem, avatar: base64 });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const daysInMonth = (m: number, y: number) => new Date(y, m + 1, 0).getDate();
  const firstDay = (m: number, y: number) => new Date(y, m, 1).getDay();

  const stats = useMemo(() => {
    const stds = users.filter(u => u.role === 'STUDENT');
    return { count: stds.length };
  }, [users]);

  if (!currentUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-100 font-sans relative overflow-hidden">
        <div className="mb-14 relative z-10 animate-fade-in">
          <ACiLogo className="h-28" />
        </div>

        {!selectedRole ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-2xl relative z-10">
            <Card onClick={() => setSelectedRole('STUDENT')} className="flex flex-col items-center py-16 px-10 border-none shadow-2xl rounded-[3.5rem] bg-white/80 backdrop-blur-2xl group cursor-pointer hover:translate-y-[-10px] transition-all border border-white/40">
              <div className="w-24 h-24 rounded-[2rem] bg-indigo-50 flex items-center justify-center mb-8 group-hover:bg-[#002366] transition-all duration-500 shadow-inner group-hover:rotate-6">
                <svg className="w-12 h-12 text-[#002366] group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
              </div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">Student</h2>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mt-2">Personal Portal</p>
            </Card>
            <Card onClick={() => setSelectedRole('ADMIN')} className="flex flex-col items-center py-16 px-10 border-none shadow-2xl rounded-[3.5rem] bg-white/80 backdrop-blur-2xl group cursor-pointer hover:translate-y-[-10px] transition-all border border-white/40">
              <div className="w-24 h-24 rounded-[2rem] bg-rose-50 flex items-center justify-center mb-8 group-hover:bg-rose-600 transition-all duration-500 shadow-inner group-hover:rotate-[-6deg]">
                <svg className="w-12 h-12 text-rose-600 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
              </div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">Admin</h2>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mt-2">Command Center</p>
            </Card>
          </div>
        ) : (
          <div className="w-full max-w-md flex flex-col items-center animate-fade-in relative z-10 px-4">
            <button onClick={() => setSelectedRole(null)} className="mb-8 flex items-center gap-3 text-slate-500 font-black hover:text-[#002366] transition-all bg-white/60 backdrop-blur-xl px-8 py-3 rounded-full border border-white/30 shadow-lg">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
              BACK
            </button>
            <div className="bg-white/95 backdrop-blur-3xl p-12 rounded-[4rem] shadow-2xl w-full border border-white">
                <div className="text-center mb-10">
                  <h3 className="text-3xl font-black text-[#002366] tracking-tighter uppercase">{selectedRole} ACCESS</h3>
                  <p className="text-[9px] font-black text-slate-400 tracking-[0.3em] mt-1">SECURE PIN VERIFICATION</p>
                </div>
                <Keypad onComplete={handleLogin} maxLength={selectedRole === 'ADMIN' ? 6 : 4} />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc]">
      <header className="bg-white/80 backdrop-blur-xl border-b border-slate-100 sticky top-0 z-40 px-6 py-4 flex items-center justify-between shadow-sm">
        <ACiLogo className="h-10" onClick={() => setView('DASHBOARD')} />
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex flex-col items-end mr-2">
            <span className="text-sm font-black text-slate-900 tracking-tight">{currentUser.name}</span>
            <span className="text-[9px] font-black text-indigo-500 uppercase tracking-[0.2em]">{currentUser.role}</span>
          </div>
          <button onClick={handleLogout} className="p-3 bg-rose-50 text-rose-500 rounded-2xl hover:bg-rose-500 hover:text-white transition-all shadow-sm active:scale-90">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
          </button>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-7xl mx-auto w-full pb-48">
        {view === 'DASHBOARD' && (
          <div className="space-y-12 animate-fade-in">
            {isAdmin ? (
              <>
                <div className="flex flex-col gap-1">
                  <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Academic <span className="text-[#002366]">Control Console.</span></h1>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em] mt-1">Operational Summary</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                  {/* Registry Card */}
                  <Card onClick={() => setView('STUDENTS')} className="bg-[#002366] text-white p-10 h-64 flex flex-col justify-between border-none shadow-2xl rounded-[3.5rem] cursor-pointer hover:translate-y-[-8px] transition-all relative overflow-hidden group">
                    <div className="absolute top-[-10%] right-[-10%] w-32 h-32 bg-white/10 rounded-full group-hover:scale-110 transition-transform blur-2xl"></div>
                    <div className="flex items-center justify-between relative z-10">
                      <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-widest opacity-60">Database</span>
                    </div>
                    <div>
                      <h3 className="text-xl font-black uppercase tracking-tighter leading-none mb-2">Student Registry</h3>
                      <p className="text-7xl font-black tracking-tighter">{stats.count}</p>
                    </div>
                    <div className="flex justify-between items-center relative z-10">
                      <span className="text-xs font-black opacity-60">Manage Users</span>
                      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-black">→</div>
                    </div>
                  </Card>

                  {/* Fee Verification Card */}
                  <Card onClick={() => setView('PURCHASE_QUEUE')} className="bg-emerald-600 text-white p-10 h-64 flex flex-col justify-between border-none shadow-2xl rounded-[3.5rem] cursor-pointer hover:translate-y-[-8px] transition-all relative overflow-hidden group">
                    <div className="absolute top-[-10%] right-[-10%] w-32 h-32 bg-white/10 rounded-full group-hover:scale-110 transition-transform blur-2xl"></div>
                    <div className="flex items-center justify-between relative z-10">
                      <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-widest opacity-60">Financials</span>
                    </div>
                    <div>
                      <h3 className="text-xl font-black uppercase tracking-tighter leading-none mb-2">Fee Approvals</h3>
                      <p className="text-7xl font-black tracking-tighter">{pendingPurchases.length}</p>
                    </div>
                    <div className="flex justify-between items-center relative z-10">
                      <span className="text-xs font-black opacity-60">Verify Payments</span>
                      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-black">→</div>
                    </div>
                  </Card>

                  {/* New Admissions Card */}
                  <Card onClick={() => setView('PENDING')} className="bg-rose-600 text-white p-10 h-64 flex flex-col justify-between border-none shadow-2xl rounded-[3.5rem] cursor-pointer hover:translate-y-[-8px] transition-all relative overflow-hidden group">
                    <div className="absolute top-[-10%] right-[-10%] w-32 h-32 bg-white/10 rounded-full group-hover:scale-110 transition-transform blur-2xl"></div>
                    <div className="flex items-center justify-between relative z-10">
                      <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/></svg>
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-widest opacity-60">Admissions</span>
                    </div>
                    <div>
                      <h3 className="text-xl font-black uppercase tracking-tighter leading-none mb-2">New Applications</h3>
                      <p className="text-7xl font-black tracking-tighter">{pendingRegistrations.length}</p>
                    </div>
                    <div className="flex justify-between items-center relative z-10">
                      <span className="text-xs font-black opacity-60">Process Entries</span>
                      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-black">→</div>
                    </div>
                  </Card>

                  {/* Bank Console Card */}
                  <Card onClick={() => { setDrawerMode('BANK_EDIT'); setShowDrawer(true); }} className="bg-slate-900 text-white p-10 h-64 flex flex-col justify-between border-none shadow-2xl rounded-[3.5rem] cursor-pointer hover:translate-y-[-8px] transition-all relative overflow-hidden group">
                    <div className="absolute top-[-10%] right-[-10%] w-32 h-32 bg-indigo-500/10 rounded-full group-hover:scale-110 transition-transform blur-2xl"></div>
                    <div className="flex items-center justify-between relative z-10">
                      <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-widest opacity-60">Financials</span>
                    </div>
                    <div>
                      <h3 className="text-xl font-black uppercase tracking-tighter leading-none mb-2">Bank Master</h3>
                      <p className="text-3xl font-black tracking-tighter uppercase leading-tight">Institute<br/>Console</p>
                    </div>
                    <div className="flex justify-between items-center relative z-10">
                      <span className="text-xs font-black opacity-60">Configure Pay</span>
                      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-black">→</div>
                    </div>
                  </Card>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 animate-fade-in">
                {/* Student Sidebar */}
                <div className="lg:col-span-1 space-y-10">
                  <Card className="p-12 border-none shadow-2xl bg-white rounded-[4rem] text-center flex flex-col items-center">
                    <div className="w-40 h-40 rounded-[3.5rem] bg-indigo-50 border-[6px] border-white shadow-xl overflow-hidden mb-8 ring-8 ring-indigo-50/50">
                       {currentUser.avatar ? <img src={currentUser.avatar} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-7xl font-black text-indigo-200 uppercase">{currentUser.name[0]}</div>}
                    </div>
                    <h3 className="text-4xl font-black text-slate-900 tracking-tighter">{currentUser.name}</h3>
                    <p className="text-indigo-600 font-black uppercase text-[10px] tracking-[0.5em] mt-2 mb-10">REG ID: {currentUser.id}</p>
                    
                    <div className="w-full space-y-4">
                       <div className="bg-slate-50 px-8 py-6 rounded-[2.5rem] border border-slate-100 flex items-center justify-between">
                          <div className="text-left">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Fee Investment</p>
                            <p className="text-3xl font-black text-slate-900">₹{currentUser.totalFee}</p>
                          </div>
                          <span className="text-3xl">💳</span>
                       </div>
                       <div className="grid grid-cols-2 gap-4">
                          <div className="bg-emerald-50 px-6 py-6 rounded-[2.5rem] border border-emerald-100 text-center">
                             <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest mb-1">Paid</p>
                             <p className="text-2xl font-black text-emerald-600">₹{currentUser.paidAmount}</p>
                          </div>
                          <div className="bg-rose-50 px-6 py-6 rounded-[2.5rem] border border-rose-100 text-center">
                             <p className="text-[9px] font-black text-rose-400 uppercase tracking-widest mb-1">Due</p>
                             <p className="text-2xl font-black text-rose-600">₹{currentUser.dueAmount}</p>
                          </div>
                       </div>
                    </div>
                  </Card>
                </div>

                {/* Student Content Area */}
                <div className="lg:col-span-2 space-y-12">
                   {/* Attendance Calendar */}
                   <Card className="p-10 border-none shadow-2xl bg-white rounded-[3.5rem]">
                      <div className="flex items-center justify-between mb-10 px-2">
                         <div>
                            <h4 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">Attendance Log.</h4>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{monthNames[selectedMonth]} {selectedYear}</p>
                         </div>
                         <div className="flex gap-2">
                            <button onClick={() => { if(selectedMonth === 0){setSelectedMonth(11); setSelectedYear(y=>y-1);} else setSelectedMonth(m=>m-1); }} className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 hover:bg-indigo-50 transition-all">←</button>
                            <button onClick={() => { if(selectedMonth === 11){setSelectedMonth(0); setSelectedYear(y=>y+1);} else setSelectedMonth(m=>m+1); }} className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 hover:bg-indigo-50 transition-all">→</button>
                         </div>
                      </div>
                      <div className="grid grid-cols-7 gap-4">
                         {['S','M','T','W','T','F','S'].map(d=><div key={d} className="text-center text-[11px] font-black text-slate-300 uppercase">{d}</div>)}
                         {[...Array(firstDay(selectedMonth, selectedYear))].map((_,i)=><div key={`off-${i}`}></div>)}
                         {[...Array(daysInMonth(selectedMonth, selectedYear))].map((_,i)=>{
                           const day = i + 1;
                           const dStr = `${selectedYear}-${String(selectedMonth+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
                           const record = currentUser.attendance?.find(a => a.date === dStr);
                           let color = "bg-slate-50 text-slate-400";
                           if(record?.status === 'PRESENT') color = "bg-emerald-500 text-white shadow-emerald-200 shadow-xl scale-110";
                           if(record?.status === 'ABSENT') color = "bg-rose-500 text-white shadow-rose-200 shadow-xl";
                           if(record?.status === 'HOLIDAY') color = "bg-amber-500 text-white shadow-amber-200 shadow-xl";
                           return <div key={day} className={`h-14 flex items-center justify-center rounded-[1.5rem] font-black text-sm transition-all ${color}`}>{day}</div>;
                         })}
                      </div>
                   </Card>

                   {/* Ledger History */}
                   <Card className="p-0 border-none shadow-2xl bg-white rounded-[3.5rem] overflow-hidden">
                      <div className="p-10 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
                         <h4 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Financial Ledger</h4>
                         <span className="px-5 py-2 bg-[#002366] text-white rounded-full text-[9px] font-black uppercase tracking-widest">Verified Feed</span>
                      </div>
                      <div className="overflow-x-auto">
                         <table className="w-full text-left">
                            <thead className="bg-slate-50">
                               <tr>
                                  <th className="px-10 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest">Transaction Info</th>
                                  <th className="px-10 py-6 text-[10px] font-black uppercase text-slate-400 tracking-widest text-right">Credit/Debit</th>
                               </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                               {currentUser.transactions?.length === 0 ? (
                                  <tr><td colSpan={2} className="px-10 py-20 text-center text-slate-300 font-bold italic">No financial activity recorded yet.</td></tr>
                               ) : (
                                 currentUser.transactions.map(t => (
                                    <tr key={t.id} className="hover:bg-slate-50/50 transition-all">
                                       <td className="px-10 py-8">
                                          <p className="font-black text-slate-900 text-lg leading-tight">{t.remark}</p>
                                          <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">REF: {t.id} • BY: {t.recordedBy}</p>
                                          <p className="text-[9px] font-bold text-indigo-400 mt-1">{new Date(t.date).toLocaleString()}</p>
                                       </td>
                                       <td className={`px-10 py-8 text-right font-black text-2xl ${t.type === 'CREDIT' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                          {t.type === 'CREDIT' ? '+' : '-'}₹{t.amount}
                                       </td>
                                    </tr>
                                 ))
                               )}
                            </tbody>
                         </table>
                      </div>
                   </Card>
                </div>
              </div>
            )}
          </div>
        )}

        {view === 'STUDENTS' && isAdmin && (
          <div className="space-y-12 animate-fade-in">
            <div className="flex items-center justify-between">
              <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">Registry.</h2>
              <Button onClick={() => { setFName(''); setFMobile(''); setFCourse(''); setFPhoto(null); setDrawerMode('ADD_STUDENT'); setShowDrawer(true); }} className="bg-[#002366] px-10 py-4 rounded-3xl shadow-2xl">+ NEW ENROLLMENT</Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
              {users.filter(u => u.role === 'STUDENT').map(s => (
                <Card key={s.id} onClick={() => { setActiveItem(s); setDrawerMode('USER_DETAIL'); setShowDrawer(true); }} className="cursor-pointer hover:shadow-2xl transition-all rounded-[3rem] p-0 overflow-hidden border-none shadow-xl bg-white flex flex-col group">
                  <div className="p-8 flex items-center gap-6">
                    <div className="w-24 h-24 bg-indigo-50 rounded-[2.2rem] flex items-center justify-center overflow-hidden shadow-inner border-[6px] border-white shrink-0 group-hover:scale-105 transition-transform duration-500">
                      {s.avatar ? <img src={s.avatar} className="w-full h-full object-cover" /> : <div className="text-4xl font-black text-indigo-200 uppercase">{s.name[0]}</div>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-black text-slate-900 text-2xl truncate tracking-tight">{s.name}</h4>
                      <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mt-1">ID: {s.id}</p>
                      <div className="mt-3">
                        <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${s.dueAmount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                          {s.dueAmount > 0 ? `DUE: ₹${s.dueAmount}` : 'ACCOUNTS CLEAR'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="bg-slate-50 px-10 py-6 flex items-center justify-between">
                    <div>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Secure Access</p>
                      <p className="text-3xl font-black text-slate-900 tracking-[0.2em] leading-none mt-1">{s.loginPin}</p>
                    </div>
                    <div className="w-14 h-14 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-center text-[#002366] font-black group-hover:bg-[#002366] group-hover:text-white transition-all">→</div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Persistence Drawer Logic */}
      <Drawer isOpen={showDrawer} onClose={() => { setShowDrawer(false); setActiveItem(null); }} title={drawerMode.replace('_',' ')}>
         {drawerMode === 'USER_DETAIL' && activeItem && (
           <div className="space-y-10 pb-24 animate-fade-in">
              <div className="flex flex-col items-center text-center">
                 <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                    <div className="w-44 h-44 rounded-[3.5rem] bg-indigo-50 border-[8px] border-white overflow-hidden shadow-2xl ring-4 ring-indigo-100/50 mb-8">
                       {activeItem.avatar ? <img src={activeItem.avatar} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-7xl font-black text-indigo-200 uppercase">{activeItem.name[0]}</div>}
                    </div>
                    <div className="absolute inset-0 bg-black/40 rounded-[3.5rem] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center mb-8">
                       <span className="text-white font-black text-[11px] uppercase tracking-widest">Update Photo</span>
                    </div>
                    <input type="file" ref={fileInputRef} hidden accept="image/*" onChange={(e) => handlePhotoUpload(e, false)} />
                 </div>
                 <h3 className="text-4xl font-black text-slate-900 tracking-tighter">{activeItem.name}</h3>
                 <p className="text-indigo-600 font-black uppercase text-[11px] tracking-[0.4em] mt-2">Registration ID: {activeItem.id}</p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                 <div className="bg-slate-50 p-8 rounded-[3rem] border border-slate-100 flex items-center justify-between">
                    <div>
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Academic Fee</p>
                       <p className="text-3xl font-black text-slate-900 tracking-tighter">₹{activeItem.totalFee}</p>
                    </div>
                    <span className="text-4xl">💰</span>
                 </div>
                 <div className="grid grid-cols-2 gap-5">
                    <div className="bg-emerald-50 p-8 rounded-[3rem] border border-emerald-100 text-center">
                       <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1">Paid</p>
                       <p className="text-2xl font-black text-emerald-600">₹{activeItem.paidAmount}</p>
                    </div>
                    <div className="bg-rose-50 p-8 rounded-[3rem] border border-rose-100 text-center">
                       <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest mb-1">Due</p>
                       <p className="text-2xl font-black text-rose-600">₹{activeItem.dueAmount}</p>
                    </div>
                 </div>
              </div>

              <div className="space-y-6">
                 <div className="flex items-center justify-between px-2">
                    <h4 className="text-xl font-black text-slate-900 uppercase tracking-tight">Financial Ledger</h4>
                    <Button onClick={() => setDrawerMode('RECORD_PAYMENT')} className="bg-[#002366] text-[9px] py-2.5 px-6 rounded-2xl">+ ADD ENTRY</Button>
                 </div>
                 <div className="overflow-hidden border border-slate-100 rounded-[3rem] bg-white shadow-sm">
                    <table className="w-full text-left">
                       <thead className="bg-slate-50 border-b border-slate-100">
                          <tr>
                             <th className="px-6 py-4 font-black text-[10px] uppercase text-slate-400">Transaction</th>
                             <th className="px-6 py-4 font-black text-[10px] uppercase text-slate-400 text-right">Amt</th>
                          </tr>
                       </thead>
                       <tbody className="divide-y divide-slate-50">
                          {activeItem.transactions?.length === 0 ? (
                             <tr><td colSpan={2} className="px-6 py-14 text-center text-slate-300 font-bold italic text-sm tracking-wide">Empty ledger history</td></tr>
                          ) : (
                             activeItem.transactions.map((txn: Transaction) => (
                                <tr key={txn.id} className="hover:bg-slate-50 transition-colors">
                                   <td className="px-6 py-5">
                                      <p className="font-black text-slate-800 text-sm">{new Date(txn.date).toLocaleDateString()}</p>
                                      <p className="text-[10px] font-bold text-slate-400 uppercase">{txn.remark || 'N/A'}</p>
                                   </td>
                                   <td className={`px-6 py-5 text-right font-black text-lg ${txn.type === 'CREDIT' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                      {txn.type === 'CREDIT' ? '+' : '-'}₹{txn.amount}
                                   </td>
                                </tr>
                             ))
                          )}
                       </tbody>
                    </table>
                 </div>
              </div>

              <div className="flex gap-4">
                <Button variant="danger" className="flex-1 py-6 rounded-3xl uppercase tracking-widest text-[10px] font-black" onClick={() => { if(confirm("Permanently delete this record?")) { setUsers(users.filter(u=>u.id!==activeItem.id)); setShowDrawer(false); } }}>Terminate Record</Button>
              </div>
           </div>
         )}

         {drawerMode === 'ADD_STUDENT' && (
           <div className="space-y-10 pb-20 animate-fade-in">
              <div className="flex flex-col items-center">
                 <div className="w-40 h-40 rounded-[3rem] bg-slate-50 border-[6px] border-dashed border-slate-200 flex items-center justify-center overflow-hidden cursor-pointer hover:border-indigo-400 transition-all group relative ring-8 ring-slate-50/50" onClick={() => fileInputRef.current?.click()}>
                    {fPhoto ? <img src={fPhoto} className="w-full h-full object-cover" /> : <div className="text-center p-6"><span className="text-4xl block mb-2">📷</span><span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Enroll Photo</span></div>}
                    <div className="absolute inset-0 bg-indigo-600/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                 </div>
                 <input type="file" ref={fileInputRef} hidden accept="image/*" onChange={(e)=>handlePhotoUpload(e, true)} />
              </div>
              <div className="space-y-6 px-2">
                <FormInput label="Student Name" placeholder="Full Legal Name" value={fName} onChange={setFName} />
                <FormInput label="Verified Mobile" placeholder="10-digit primary contact" value={fMobile} onChange={setFMobile} />
                <FormInput label="Academic Program" placeholder="Choose official course" value={fCourse} onChange={setFCourse} options={courses.map(c => c.name)} />
              </div>
              <Button onClick={() => {
                if(!fName || !fCourse) return alert("Missing required enrollment data.");
                const newId = `STU${String(users.filter(u=>u.role==='STUDENT').length+1).padStart(3,'0')}`;
                const newPin = generateRandomPin();
                const courseObj = courses.find(c=>c.name===fCourse);
                const fee = courseObj ? courseObj.fee : 0;
                setUsers([...users, { id: newId, loginPin: newPin, name: fName, role: 'STUDENT', activeCourses: courseObj?[courseObj.id]:[], totalFee: fee, paidAmount: 0, dueAmount: fee, transactions: [], attendance: [], avatar: fPhoto || undefined, joinDate: new Date().toISOString().split('T')[0] }]);
                alert(`SUCCESS! New Registry Issued.\nPIN: ${newPin}`);
                setShowDrawer(false);
              }} className="w-full bg-[#002366] py-7 rounded-[2.5rem] shadow-2xl shadow-indigo-100 font-black tracking-widest text-xs">ACTIVATE NEW STUDENT</Button>
           </div>
         )}

         {drawerMode === 'RECORD_PAYMENT' && activeItem && (
           <div className="space-y-10 pb-20 animate-fade-in">
              <div className="p-8 bg-slate-50 rounded-[3rem] text-center border border-slate-100 ring-8 ring-slate-50/50">
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Outstanding Balance</p>
                 <p className="text-5xl font-black text-rose-600 tracking-tighter">₹{activeItem.dueAmount}</p>
              </div>
              <div className="space-y-6 px-2">
                <FormInput label="Collection Amount (₹)" type="number" placeholder="0.00" value={payAmount} onChange={setPayAmount} />
                <FormInput label="Collection Note" placeholder="e.g. Installment, Registration" value={payRemark} onChange={setPayRemark} />
              </div>
              <Button onClick={() => {
                const amt = parseFloat(payAmount);
                if (isNaN(amt) || amt <= 0) return alert("Invalid amount entered.");
                const txn: Transaction = { id: `TXN${Date.now()}`, amount: amt, date: new Date().toISOString(), type: 'CREDIT', method: 'Manual Post', remark: payRemark || 'Fee Collection', recordedBy: currentUser?.name || 'Admin' };
                const updated = users.map(u => {
                  if (u.id === activeItem.id) {
                    const newPaid = u.paidAmount + amt;
                    return { ...u, paidAmount: newPaid, dueAmount: Math.max(0, u.totalFee - newPaid), transactions: [txn, ...u.transactions] };
                  }
                  return u;
                });
                setUsers(updated);
                setActiveItem(updated.find(u=>u.id===activeItem.id));
                setDrawerMode('USER_DETAIL');
                alert("Ledger Entry Recorded.");
              }} className="w-full bg-emerald-600 py-7 rounded-[2.5rem] text-xs font-black tracking-widest shadow-2xl shadow-emerald-100">VERIFY & POST PAYMENT</Button>
           </div>
         )}
      </Drawer>

      {/* Persistence AI FAB */}
      {currentUser && (
        <button 
          onClick={() => setShowAiAssistant(true)}
          className="fixed bottom-32 right-8 w-20 h-20 bg-[#002366] text-white rounded-[2rem] shadow-2xl flex flex-col items-center justify-center gap-1 group active:scale-90 transition-all z-50 overflow-hidden"
        >
          <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <span className="text-2xl group-hover:animate-bounce">🎙️</span>
          <span className="text-[8px] font-black uppercase tracking-tighter">ARIA AI</span>
        </button>
      )}

      {/* AI Assistant Overlay */}
      <AiAssistant isOpen={showAiAssistant} onClose={() => setShowAiAssistant(false)} courses={courses} />

      {/* Floating Bottom Nav for Student Context */}
      {currentUser && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-6">
          <nav className="bg-[#002366] backdrop-blur-3xl border border-white/10 flex items-center justify-around py-4 px-8 shadow-2xl rounded-[2.5rem] ring-4 ring-black/5">
            <button onClick={() => setView('DASHBOARD')} className={`p-2 flex flex-col items-center gap-1.5 transition-all ${view === 'DASHBOARD' ? 'text-white scale-110' : 'text-white/40 hover:text-white/70'}`}>
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
               <span className="text-[7px] font-black uppercase tracking-widest">Home</span>
            </button>
            <button onClick={() => setView('COURSES')} className={`p-2 flex flex-col items-center gap-1.5 transition-all ${view === 'COURSES' ? 'text-white scale-110' : 'text-white/40 hover:text-white/70'}`}>
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
               <span className="text-[7px] font-black uppercase tracking-widest">Courses</span>
            </button>
            {isAdmin && (
              <button onClick={() => setView('STUDENTS')} className={`p-2 flex flex-col items-center gap-1.5 transition-all ${view === 'STUDENTS' ? 'text-white scale-110' : 'text-white/40 hover:text-white/70'}`}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
                <span className="text-[7px] font-black uppercase tracking-widest">Registry</span>
              </button>
            )}
          </nav>
        </div>
      )}
    </div>
  );
};

export default App;
