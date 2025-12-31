
import React, { useState, useEffect, useMemo } from 'react';
import { User, Role, Batch, Notice, Course, BankDetails, Transaction, AttendanceRecord, Teacher, CoursePurchaseRequest } from './types';
import { ACiLogo, COLORS } from './constants';
import { Card, Button, Keypad, Toggle, Drawer, FormInput } from './components/Shared';
import { AiAssistant } from './components/AiAssistant';
import { login } from './services/authService';

const App: React.FC = () => {
  // Helper to generate a random 4-digit PIN for students
  const generateRandomPin = () => Math.floor(1000 + Math.random() * 9000).toString();

  // Helper to format ISO date strings for the UI
  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', { 
        day: '2-digit', 
        month: 'short', 
        year: 'numeric' 
      });
    } catch (e) {
      return dateStr;
    }
  };

  // Helper to format ISO time strings for the UI
  const formatTime = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleTimeString('en-IN', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } catch (e) {
      return '';
    }
  };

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
      bankName: 'ICICI Bank', accountHolder: 'Abhiraj Computer Institute', accountNumber: '987654321098', ifsc: 'ICIC0001234', upiId: 'aci@upi', qrCode: undefined
    };
  });
  const [teachers] = useState<Teacher[]>([
    { id: 'T1', name: 'Abhiraj Sir', subject: 'Computer Science', experience: '10+ Years', avatar: 'https://i.pravatar.cc/150?u=abhiraj', bio: 'Expert in ADCA & Programming.' },
    { id: 'T2', name: 'Priya Sharma', subject: 'Web Development', experience: '5 Years', avatar: 'https://i.pravatar.cc/150?u=priya', bio: 'Full-stack developer and UI/UX enthusiast.' },
    { id: 'T3', name: 'Rahul Verma', subject: 'Digital Marketing', experience: '7 Years', avatar: 'https://i.pravatar.cc/150?u=rahul', bio: 'SEO and Social Media Marketing specialist.' }
  ]);

  // --- Session States ---
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [view, setView] = useState<'LOGIN' | 'SIGNUP' | 'DASHBOARD' | 'STUDENTS' | 'COURSES' | 'PENDING' | 'TEACHERS' | 'PURCHASE_QUEUE'>('LOGIN');
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'ADD_STUDENT' | 'USER_DETAIL' | 'ADD_COURSE' | 'BANK_EDIT' | 'RECORD_PAYMENT' | 'STUDENT_PAY_VIEW' | 'COURSE_PAYMENT'>('ADD_STUDENT');
  const [activeItem, setActiveItem] = useState<any>(null);
  const [showAiAssistant, setShowAiAssistant] = useState(false);

  // --- Form States ---
  const [formName, setFormName] = useState('');
  const [formMobile, setFormMobile] = useState('');
  const [formCourse, setFormCourse] = useState('');
  const [formPhoto, setFormPhoto] = useState<string | null>(null);
  
  // Transaction/Purchase Form
  const [payAmount, setPayAmount] = useState('');
  const [payRemark, setPayRemark] = useState('');
  const [payType, setPayType] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [utrInput, setUtrInput] = useState('');

  // Course Form
  const [cName, setCName] = useState('');
  const [cDur, setCDur] = useState('');
  const [cFee, setCFee] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cImage, setCImage] = useState<string | null>(null);

  // Attendance Controls
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);

  // Bank Form States
  const [bName, setBName] = useState(bankDetails.bankName);
  const [bHolder, setBHolder] = useState(bankDetails.accountHolder);
  const [bAcc, setBAcc] = useState(bankDetails.accountNumber);
  const [bIfsc, setBIfsc] = useState(bankDetails.ifsc);
  const [bUpi, setBUpi] = useState(bankDetails.upiId);
  const [bQr, setBQr] = useState<string | undefined>(bankDetails.qrCode);

  // --- Persistent Savings ---
  useEffect(() => { localStorage.setItem('aci_users', JSON.stringify(users)); }, [users]);
  useEffect(() => { localStorage.setItem('aci_pending', JSON.stringify(pendingRegistrations)); }, [pendingRegistrations]);
  useEffect(() => { localStorage.setItem('aci_purchases_pending', JSON.stringify(pendingPurchases)); }, [pendingPurchases]);
  useEffect(() => { localStorage.setItem('aci_courses', JSON.stringify(courses)); }, [courses]);
  useEffect(() => { localStorage.setItem('aci_bank', JSON.stringify(bankDetails)); }, [bankDetails]);

  const isAdmin = currentUser?.role === 'ADMIN';

  // Sync session user
  useEffect(() => {
    if (currentUser && currentUser.role === 'STUDENT') {
      const updated = users.find(u => u.id === currentUser.id);
      if (updated) setCurrentUser(updated);
    }
  }, [users]);

  const handleLogin = (pin: string) => {
    const loggedInUser = login(pin, users);
    if (loggedInUser) {
      setCurrentUser(loggedInUser);
      setView('DASHBOARD');
    } else {
      alert("Invalid PIN.");
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setSelectedRole(null);
    setView('LOGIN');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string | null) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setter(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  // Helper to generate a personal UPI Payment QR (Fallback if Admin QR is missing)
  const generatePersonalPaymentQr = (user: User) => {
    if (bankDetails.qrCode) return bankDetails.qrCode;
    const remark = encodeURIComponent(`Fee Payment - ${user.name} (${user.id})`);
    const upiUrl = `upi://pay?pa=${bankDetails.upiId}&pn=${encodeURIComponent(bankDetails.accountHolder)}&tn=${remark}&cu=INR`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(upiUrl)}`;
  };

  const approveRegistration = (reg: any) => {
    const courseObj = courses.find(c => c.name === reg.course);
    const totalFee = courseObj ? courseObj.fee : 0;
    const newId = `STU${String(users.filter(u => u.role === 'STUDENT').length + 1).padStart(3, '0')}`;
    const newPin = generateRandomPin();
    
    const newStudent: User = {
      id: newId,
      loginPin: newPin,
      name: reg.name,
      role: 'STUDENT',
      activeCourses: courseObj ? [courseObj.id] : [],
      avatar: reg.avatar,
      feeStatus: 'PENDING',
      joinDate: new Date().toISOString().split('T')[0],
      totalFee: totalFee,
      paidAmount: 0,
      dueAmount: totalFee,
      transactions: [],
      attendance: [],
      qrCode: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${newPin}`
    };
    
    setUsers([...users, newStudent]);
    setPendingRegistrations(pendingRegistrations.filter(p => p.id !== reg.id));
    alert(`Approved! Access PIN: ${newPin}`);
  };

  const submitCoursePurchase = () => {
    if (!utrInput.trim()) return alert("UTR Number is mandatory for verification.");
    if (!currentUser) return;

    const request: CoursePurchaseRequest = {
      id: `PUR${Date.now()}`,
      studentId: currentUser.id,
      studentName: currentUser.name,
      courseId: activeItem.id,
      courseName: activeItem.name,
      amount: activeItem.fee,
      utrNumber: utrInput,
      date: new Date().toISOString(),
      status: 'PENDING'
    };

    setPendingPurchases([...pendingPurchases, request]);
    setUtrInput('');
    setShowDrawer(false);
    alert("Purchase request submitted! Admin will verify your UTR and activate the program.");
  };

  const approveCoursePurchase = (purchase: CoursePurchaseRequest) => {
    const updatedUsers = users.map(u => {
      if (u.id === purchase.studentId) {
        const transaction: Transaction = {
          id: `TXN${Date.now()}`,
          amount: purchase.amount,
          date: new Date().toISOString(),
          type: 'CREDIT',
          method: 'UPI Purchase',
          remark: `Enrollment: ${purchase.courseName}`,
          recordedBy: 'System Auto-Approve'
        };

        return {
          ...u,
          activeCourses: [...(u.activeCourses || []), purchase.courseId],
          paidAmount: u.paidAmount + purchase.amount,
          dueAmount: Math.max(0, u.dueAmount - purchase.amount),
          transactions: [transaction, ...u.transactions]
        };
      }
      return u;
    });

    setUsers(updatedUsers);
    setPendingPurchases(pendingPurchases.filter(p => p.id !== purchase.id));
    alert("Program activated for student!");
  };

  const recordPayment = () => {
    const amount = parseFloat(payAmount);
    if (isNaN(amount) || amount <= 0) return alert("Enter valid amount");
    const transaction: Transaction = {
      id: `TXN${Date.now()}`,
      amount: amount,
      date: new Date().toISOString(),
      type: payType,
      method: 'Manual Ledger',
      remark: payRemark || (payType === 'CREDIT' ? 'Fee Received' : 'Fee Adjusted'),
      recordedBy: currentUser?.name || 'Admin'
    };
    const updatedUsers = users.map(u => {
      if (u.id === activeItem.id) {
        const newPaid = payType === 'CREDIT' ? u.paidAmount + amount : u.paidAmount - amount;
        const newDue = Math.max(0, u.totalFee - newPaid);
        return {
          ...u,
          paidAmount: newPaid,
          dueAmount: newDue,
          feeStatus: (newDue <= 0 ? 'PAID' : (newPaid > 0 ? 'PARTIAL' : 'PENDING')) as any,
          transactions: [transaction, ...u.transactions]
        };
      }
      return u;
    });
    setUsers(updatedUsers);
    setActiveItem(updatedUsers.find(u => u.id === activeItem.id));
    setPayAmount(''); setPayRemark('');
    alert(`Transaction Recorded as ${payType}`);
  };

  const markAttendance = (status: 'PRESENT' | 'ABSENT' | 'HOLIDAY') => {
    const updatedUsers = users.map(u => {
      if (u.id === activeItem.id) {
        const filtered = u.attendance.filter(a => a.date !== attendanceDate);
        return {
          ...u,
          attendance: [{ date: attendanceDate, status, recordedAt: new Date().toISOString() }, ...filtered]
        };
      }
      return u;
    });
    setUsers(updatedUsers);
    setActiveItem(updatedUsers.find(u => u.id === activeItem.id));
    alert(`Marked ${status} for ${attendanceDate}`);
  };

  // Calendar Helpers
  const daysInMonth = (month: number, year: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (month: number, year: number) => new Date(year, month, 1).getDay();
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const years = [2024, 2025, 2026, 2027];

  const renderCalendar = (user: User) => {
    const totalDays = daysInMonth(selectedMonth, selectedYear);
    const offset = firstDayOfMonth(selectedMonth, selectedYear);
    const days = [];
    
    for (let i = 0; i < offset; i++) days.push(<div key={`off-${i}`} className="p-2"></div>);
    
    for (let d = 1; d <= totalDays; d++) {
      const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const record = user.attendance.find(a => a.date === dateStr);
      
      let style = "bg-slate-50 text-slate-400";
      
      if (record) {
        if (record.status === 'PRESENT') style = "bg-emerald-500 text-white shadow-emerald-200 shadow-lg";
        if (record.status === 'ABSENT') style = "bg-rose-500 text-white shadow-rose-200 shadow-lg";
        if (record.status === 'HOLIDAY') style = "bg-amber-500 text-white shadow-amber-200 shadow-lg";
      }

      days.push(
        <div 
          key={d} 
          onClick={() => { if(isAdmin) setAttendanceDate(dateStr); }}
          className={`h-10 w-10 flex items-center justify-center rounded-xl text-xs font-black transition-all cursor-pointer hover:scale-110 ${style} ${attendanceDate === dateStr && isAdmin ? 'ring-4 ring-indigo-200' : ''}`}
        >
          {d}
        </div>
      );
    }
    return days;
  };

  const stats = useMemo(() => {
    const stds = users.filter(u => u.role === 'STUDENT');
    const totalRevenue = stds.reduce((acc, curr) => acc + curr.paidAmount, 0);
    const totalDue = stds.reduce((acc, curr) => acc + curr.dueAmount, 0);
    return { count: stds.length, revenue: totalRevenue, due: totalDue };
  }, [users]);

  if (!currentUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#f0f4f8]">
        <div className="mb-14 animate-pulse">
            <ACiLogo className="h-24" />
        </div>
        {!selectedRole ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-3xl">
            <Card onClick={() => setSelectedRole('STUDENT')} className="flex flex-col items-center py-14 hover:scale-105 transition-all bg-white border-none shadow-2xl rounded-[3.5rem] group cursor-pointer">
              <div className="w-28 h-28 rounded-full bg-indigo-50 flex items-center justify-center mb-8 group-hover:bg-indigo-600 transition-colors shadow-inner">
                <svg className="w-12 h-12 text-indigo-600 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
              </div>
              <h2 className="text-3xl font-black text-slate-800 tracking-tight">Student</h2>
              <p className="text-slate-400 mt-2 font-bold uppercase text-[10px] tracking-widest opacity-60">Personal Hub</p>
            </Card>
            <Card onClick={() => setSelectedRole('ADMIN')} className="flex flex-col items-center py-14 hover:scale-105 transition-all bg-white border-none shadow-2xl rounded-[3.5rem] group cursor-pointer">
              <div className="w-28 h-28 rounded-full bg-rose-50 flex items-center justify-center mb-8 group-hover:bg-rose-600 transition-colors shadow-inner">
                <svg className="w-12 h-12 text-rose-600 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
              </div>
              <h2 className="text-3xl font-black text-slate-800 tracking-tight">Admin</h2>
              <p className="text-slate-400 mt-2 font-bold uppercase text-[10px] tracking-widest opacity-60">Management</p>
            </Card>
            <div className="md:col-span-2 text-center mt-6">
               <button onClick={() => setView('SIGNUP')} className="text-indigo-600 font-black text-lg hover:underline transition-all">New Admission 2024 →</button>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-md animate-fade-in flex flex-col items-center">
            <button onClick={() => setSelectedRole(null)} className="mb-8 flex items-center text-slate-500 font-black hover:text-slate-800 transition-all bg-white px-8 py-3 rounded-full shadow-lg">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
              Back
            </button>
            <div className="text-center mb-10">
                <h3 className="text-4xl font-black text-slate-900 uppercase mb-2">{selectedRole === 'ADMIN' ? 'Secure Master' : 'Student Access'}</h3>
                <p className="text-slate-400 font-black text-[10px] uppercase tracking-[0.4em]">PIN Verification Required</p>
            </div>
            <div className="p-10 shadow-2xl border-none bg-white rounded-[4rem]">
                <Keypad onComplete={handleLogin} maxLength={selectedRole === 'ADMIN' ? 6 : 4} />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc]">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-40 px-8 py-6 flex items-center justify-between shadow-sm">
        <ACiLogo className="h-10 cursor-pointer" onClick={() => setView('DASHBOARD')} />
        <div className="flex items-center gap-8">
          {isAdmin && (
            <div className="relative group">
              <button onClick={() => setView('PURCHASE_QUEUE')} className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center relative hover:bg-indigo-600 hover:text-white transition-all">
                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
                {pendingPurchases.length > 0 && <span className="absolute -top-2 -right-2 bg-rose-600 text-white text-[10px] font-black w-6 h-6 flex items-center justify-center rounded-full border-4 border-white">{pendingPurchases.length}</span>}
              </button>
            </div>
          )}
          <button onClick={handleLogout} className="w-14 h-14 flex items-center justify-center bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-[1.5rem] transition-all shadow-sm active:scale-95">
             <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
          </button>
        </div>
      </header>

      <main className="flex-1 p-6 sm:p-14 max-w-7xl mx-auto w-full pb-48">
        {view === 'DASHBOARD' && (
          <div className="animate-fade-in space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
               <div>
                  <h1 className="text-5xl font-black text-slate-900 tracking-tighter">Academic <span className="text-indigo-600">Console.</span></h1>
                  <p className="text-slate-400 font-black uppercase text-[10px] tracking-[0.4em] mt-2">Verified Profile: {currentUser.name}</p>
               </div>
            </div>

            {isAdmin ? (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                  <Card onClick={() => setView('STUDENTS')} className="bg-indigo-600 text-white p-10 rounded-[3rem] shadow-2xl flex flex-col justify-between h-56 group cursor-pointer hover:translate-y-[-8px] transition-all">
                    <p className="text-[10px] font-black opacity-60 uppercase tracking-widest relative z-10">Total Students</p>
                    <p className="text-7xl font-black leading-none relative z-10">{stats.count}</p>
                  </Card>
                  <Card onClick={() => setView('PURCHASE_QUEUE')} className="bg-emerald-600 text-white p-10 rounded-[3rem] shadow-2xl flex flex-col justify-between h-56 group cursor-pointer hover:translate-y-[-8px] transition-all">
                    <p className="text-[10px] font-black opacity-60 uppercase tracking-widest relative z-10">Purchase Requests</p>
                    <p className="text-5xl font-black leading-none relative z-10">{pendingPurchases.length}</p>
                  </Card>
                  <Card onClick={() => setView('PENDING')} className="bg-amber-500 text-white p-10 rounded-[3rem] shadow-2xl flex flex-col justify-between h-56 group cursor-pointer hover:translate-y-[-8px] transition-all">
                    <p className="text-[10px] font-black opacity-60 uppercase tracking-widest relative z-10">New Admissions</p>
                    <p className="text-7xl font-black leading-none relative z-10">{pendingRegistrations.length}</p>
                  </Card>
                  <Card onClick={() => { setDrawerMode('BANK_EDIT'); setShowDrawer(true); }} className="bg-slate-900 text-white p-10 rounded-[3rem] shadow-2xl flex flex-col justify-between h-56 group cursor-pointer">
                    <p className="text-[10px] font-black opacity-60 uppercase tracking-widest relative z-10">Bank Master</p>
                    <p className="text-xl font-black leading-tight uppercase relative z-10">Financial Settings</p>
                  </Card>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-1 space-y-8">
                  {/* Summary Card */}
                  <Card className="p-10 border-none shadow-2xl bg-white rounded-[3.5rem] text-center">
                    <div className="w-32 h-32 rounded-[2.5rem] bg-indigo-50 border-4 border-white shadow-xl overflow-hidden mb-6 mx-auto">
                       {currentUser.avatar ? <img src={currentUser.avatar} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-5xl font-black text-indigo-200">{currentUser.name[0]}</div>}
                    </div>
                    <h3 className="text-3xl font-black text-slate-900 tracking-tight">{currentUser.name}</h3>
                    <p className="text-indigo-600 font-black uppercase text-[10px] tracking-[0.4em] mt-2 mb-8">{currentUser.activeCourses?.length ? courses.find(c => c.id === currentUser.activeCourses[0])?.name : 'No Active Course'}</p>
                    <div className="grid grid-cols-1 gap-4">
                       <div className="bg-rose-50 p-6 rounded-[2rem] border border-rose-100">
                          <span className="text-rose-400 font-black text-[10px] uppercase tracking-widest mb-1 block">Unpaid Dues</span>
                          <span className="text-3xl font-black text-rose-600">₹{currentUser.dueAmount}</span>
                       </div>
                       <button 
                         onClick={() => { setDrawerMode('STUDENT_PAY_VIEW'); setShowDrawer(true); }}
                         className="w-full py-5 bg-indigo-600 text-white font-black rounded-3xl flex items-center justify-center gap-3 active:scale-95 shadow-lg"
                       >
                         <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
                         Submit Payment
                       </button>
                    </div>
                  </Card>

                  {/* Enhanced Attendance Calendar */}
                  <Card className="p-8 border-none shadow-2xl bg-white rounded-[3rem]">
                     <div className="flex flex-col gap-4 mb-8">
                        <div className="flex items-center justify-between">
                           <h4 className="text-xl font-black text-slate-900">Attendance Log</h4>
                           <div className="flex gap-2">
                              <select 
                                value={selectedMonth} 
                                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                                className="bg-slate-50 text-[10px] font-black uppercase px-3 py-1.5 rounded-lg outline-none"
                              >
                                {months.map((m, i) => <option key={i} value={i}>{m}</option>)}
                              </select>
                              <select 
                                value={selectedYear} 
                                onChange={(e) => setSelectedYear(Number(e.target.value))}
                                className="bg-slate-50 text-[10px] font-black uppercase px-3 py-1.5 rounded-lg outline-none"
                              >
                                {years.map(y => <option key={y} value={y}>{y}</option>)}
                              </select>
                           </div>
                        </div>
                     </div>
                     <div className="grid grid-cols-7 gap-2">
                        {["S","M","T","W","T","F","S"].map(d => <div key={d} className="text-center text-[10px] font-black text-slate-300">{d}</div>)}
                        {renderCalendar(currentUser)}
                     </div>
                     <div className="mt-8 grid grid-cols-3 gap-2">
                        <div className="flex flex-col items-center gap-1"><div className="w-full h-1 rounded-full bg-emerald-500"></div><span className="text-[8px] font-black uppercase text-emerald-600">Present</span></div>
                        <div className="flex flex-col items-center gap-1"><div className="w-full h-1 rounded-full bg-rose-500"></div><span className="text-[8px] font-black uppercase text-rose-600">Absent</span></div>
                        <div className="flex flex-col items-center gap-1"><div className="w-full h-1 rounded-full bg-amber-500"></div><span className="text-[8px] font-black uppercase text-amber-600">Holiday</span></div>
                     </div>
                  </Card>
                </div>

                <div className="lg:col-span-2 space-y-8">
                  <div className="flex gap-4">
                     <button onClick={() => setView('DASHBOARD')} className={`px-8 py-3 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] transition-all bg-indigo-600 text-white shadow-xl`}>Ledger Feed</button>
                     <button onClick={() => setView('COURSES')} className={`px-8 py-3 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] transition-all bg-white text-slate-400`}>Purchase Programs</button>
                     <button onClick={() => setView('TEACHERS')} className={`px-8 py-3 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] transition-all bg-white text-slate-400`}>Our Faculty</button>
                  </div>

                  {/* Personal Payment QR Card */}
                  <Card className="p-10 border-none shadow-2xl bg-indigo-600 text-white rounded-[3.5rem] flex flex-col md:flex-row items-center gap-10 overflow-hidden relative group">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-20 -mt-20 blur-3xl group-hover:bg-white/10 transition-all duration-700"></div>
                    <div className="bg-white p-6 rounded-[2.5rem] shadow-2xl relative z-10 shrink-0">
                      <img 
                        src={generatePersonalPaymentQr(currentUser)} 
                        className="w-48 h-48 rounded-xl object-contain" 
                        alt="UPI Payment QR"
                      />
                    </div>
                    <div className="relative z-10 text-center md:text-left">
                       <h4 className="text-3xl font-black mb-2 uppercase tracking-tighter">Institute Secure Pay</h4>
                       <p className="text-indigo-100/60 text-[10px] font-black uppercase tracking-widest mb-6 leading-relaxed">Official Payment Handle.<br/>Verified Account: {bankDetails.accountHolder}</p>
                       <div className="flex flex-wrap justify-center md:justify-start gap-4">
                          <div className="bg-white/10 backdrop-blur-md px-5 py-2 rounded-2xl border border-white/20">
                             <p className="text-[8px] font-black text-white/50 uppercase">Recipient UPI</p>
                             <p className="text-sm font-black">{bankDetails.upiId}</p>
                          </div>
                          <div className="bg-white/10 backdrop-blur-md px-5 py-2 rounded-2xl border border-white/20">
                             <p className="text-[8px] font-black text-white/50 uppercase">Bank Name</p>
                             <p className="text-sm font-black">{bankDetails.bankName}</p>
                          </div>
                       </div>
                    </div>
                  </Card>

                  <Card className="p-0 border-none shadow-2xl bg-white rounded-[3rem] overflow-hidden">
                    <div className="p-10 border-b border-slate-50 flex justify-between items-center bg-slate-50/30">
                       <h4 className="text-2xl font-black text-slate-900">Institute Ledger</h4>
                       <div className="px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest bg-indigo-100 text-indigo-700">Official Record</div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="bg-slate-50/50">
                            <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Payment Note</th>
                            <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Time</th>
                            <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Credit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {currentUser.transactions.length === 0 ? (
                             <tr><td colSpan={3} className="px-10 py-20 text-center opacity-30 font-black uppercase text-xs tracking-[0.5em]">Empty Transaction History</td></tr>
                          ) : (
                            currentUser.transactions.map(t => (
                              <tr key={t.id} className="hover:bg-slate-50/20 transition-all">
                                <td className="px-10 py-8">
                                   <p className="font-black text-slate-900 text-lg leading-tight">{t.remark}</p>
                                   <p className="text-[8px] font-bold text-slate-400 uppercase mt-1">REF: {t.id} • BY: {t.recordedBy}</p>
                                </td>
                                <td className="px-10 py-8">
                                   <p className="text-sm font-black text-slate-800">{formatDate(t.date)}</p>
                                   <p className="text-[10px] font-bold text-slate-400">{formatTime(t.date)}</p>
                                </td>
                                <td className="px-10 py-8 text-right text-emerald-600 font-black text-2xl">
                                  {t.type === 'CREDIT' ? `+₹${t.amount}` : `-₹${t.amount}`}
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

        {view === 'COURSES' && (
          <div className="animate-fade-in space-y-12">
            <div className="flex items-center justify-between">
               <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase">Academic Directory.</h2>
               {isAdmin && <Button onClick={() => { setDrawerMode('ADD_COURSE'); setShowDrawer(true); }} className="bg-indigo-600 px-10 py-5 rounded-3xl font-black uppercase text-xs tracking-widest">+ Create</Button>}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
              {courses.map(c => {
                const isPurchased = currentUser?.activeCourses?.includes(c.id);
                const isPending = pendingPurchases.find(p => p.courseId === c.id && p.studentId === currentUser?.id);
                
                return (
                  <Card key={c.id} className="relative overflow-hidden group p-0 flex flex-col rounded-[3rem] border-none shadow-2xl pb-10">
                    <div className="h-56 w-full bg-slate-100 overflow-hidden relative">
                      {c.image ? <img src={c.image} className="w-full h-full object-cover group-hover:scale-110 transition-all duration-700" /> : <div className="w-full h-full flex items-center justify-center text-slate-300 font-black text-6xl">{c.name[0]}</div>}
                      <div className="absolute top-0 right-0 p-6">
                         <span className="bg-white/95 backdrop-blur-md text-[10px] font-black px-4 py-2 rounded-2xl text-slate-900 shadow-xl border border-slate-100 uppercase tracking-widest">₹{c.fee}</span>
                      </div>
                    </div>
                    <div className="px-10 pt-8 flex-1">
                      <h4 className="text-3xl font-black text-slate-900 mb-2 leading-none">{c.name}</h4>
                      <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-4">{c.duration}</p>
                      <p className="text-slate-400 text-sm font-medium leading-relaxed">{c.description || 'Elevate your skills with ACi expert training.'}</p>
                    </div>
                    <div className="px-10 mt-8">
                       {isAdmin ? (
                         <button onClick={() => setCourses(courses.filter(x => x.id !== c.id))} className="text-rose-400 font-black text-[10px] uppercase hover:text-rose-600 transition-colors">Terminate Program</button>
                       ) : isPurchased ? (
                         <div className="w-full py-4 bg-emerald-50 text-emerald-600 rounded-2xl font-black text-[10px] uppercase text-center border border-emerald-100">Activated Program</div>
                       ) : isPending ? (
                         <div className="w-full py-4 bg-amber-50 text-amber-600 rounded-2xl font-black text-[10px] uppercase text-center border border-amber-100">Verification Pending</div>
                       ) : (
                         <Button onClick={() => { setActiveItem(c); setDrawerMode('COURSE_PAYMENT'); setShowDrawer(true); }} className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase shadow-lg shadow-indigo-100">Apply & Purchase</Button>
                       )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {view === 'PURCHASE_QUEUE' && isAdmin && (
          <div className="animate-fade-in space-y-12">
            <div className="flex items-center gap-8">
               <button onClick={() => setView('DASHBOARD')} className="w-14 h-14 bg-white rounded-2xl shadow-lg flex items-center justify-center text-slate-900">←</button>
               <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase">Purchase Queue.</h2>
            </div>
            <div className="grid grid-cols-1 gap-8">
               {pendingPurchases.map(p => (
                  <Card key={p.id} className="p-10 border-none shadow-2xl bg-white rounded-[3rem] flex flex-col md:flex-row items-center justify-between gap-10">
                    <div className="flex-1">
                       <h4 className="text-2xl font-black text-slate-900 mb-2">{p.studentName} <span className="text-indigo-600 text-sm">wants to purchase</span></h4>
                       <p className="text-3xl font-black text-slate-800 mb-4">{p.courseName}</p>
                       <div className="flex gap-8">
                          <div><p className="text-[8px] font-black text-slate-400 uppercase mb-1">UTR Number</p><p className="text-lg font-black text-emerald-600 tracking-widest">{p.utrNumber}</p></div>
                          <div><p className="text-[8px] font-black text-slate-400 uppercase mb-1">Fee Amount</p><p className="text-lg font-black text-slate-900">₹{p.amount}</p></div>
                          <div><p className="text-[8px] font-black text-slate-400 uppercase mb-1">Request Date</p><p className="text-sm font-black text-slate-500">{formatDate(p.date)}</p></div>
                       </div>
                    </div>
                    <div className="flex gap-4">
                       <Button variant="ghost" onClick={() => setPendingPurchases(pendingPurchases.filter(x => x.id !== p.id))} className="bg-rose-50 text-rose-500 font-black border-none px-10 rounded-2xl py-4">Reject</Button>
                       <Button onClick={() => approveCoursePurchase(p)} className="bg-emerald-600 text-white font-black px-12 rounded-2xl py-4 shadow-xl shadow-emerald-100">Verify & Activate</Button>
                    </div>
                  </Card>
               ))}
               {pendingPurchases.length === 0 && <div className="py-40 text-center opacity-10 font-black text-4xl uppercase tracking-[0.5em]">Queue Empty</div>}
            </div>
          </div>
        )}

        {view === 'STUDENTS' && (
          <div className="animate-fade-in space-y-12">
            <div className="flex items-center justify-between">
               <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase">Registry.</h2>
               <Button onClick={() => { setDrawerMode('ADD_STUDENT'); setShowDrawer(true); }} className="bg-indigo-600 px-10 py-5 rounded-3xl font-black uppercase text-xs tracking-widest">+ Enroll</Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
               {users.filter(u => u.role === 'STUDENT').map(s => (
                  <Card key={s.id} className="group border-none shadow-2xl bg-white p-0 overflow-hidden flex flex-col rounded-[3.5rem] hover:-translate-y-2 transition-all">
                     <div className="p-10 flex items-center gap-8 border-b border-slate-50">
                        <div className="w-24 h-24 rounded-[2.2rem] bg-indigo-50 overflow-hidden border-4 border-white shadow-lg">
                           {s.avatar ? <img src={s.avatar} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center font-black text-indigo-200 text-4xl">{s.name[0]}</div>}
                        </div>
                        <div className="flex-1 min-w-0">
                           <h4 className="font-black text-slate-900 text-2xl truncate mb-1">{s.name}</h4>
                           <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-4">ID: {s.id}</p>
                           <div className="bg-rose-50 text-rose-600 px-4 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest inline-block">₹{s.dueAmount} DUE</div>
                        </div>
                     </div>
                     <div className="bg-slate-50/50 px-10 py-8 flex items-center justify-between">
                        <div>
                           <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">ACCESS PIN</p>
                           <p className="text-3xl font-black text-slate-900 tracking-[0.2em]">{s.loginPin}</p>
                        </div>
                        <button onClick={() => { setActiveItem(s); setDrawerMode('USER_DETAIL'); setShowDrawer(true); }} className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg hover:rotate-12 transition-all">
                           <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
                        </button>
                     </div>
                  </Card>
               ))}
            </div>
          </div>
        )}

        {view === 'PENDING' && (
          <div className="animate-fade-in space-y-12">
            <div className="flex items-center gap-8">
               <button onClick={() => setView('DASHBOARD')} className="w-14 h-14 bg-white rounded-2xl shadow-lg flex items-center justify-center text-slate-900">←</button>
               <h2 className="text-5xl font-black text-slate-900 tracking-tighter uppercase">Admissions.</h2>
            </div>
            <div className="grid grid-cols-1 gap-8">
               {pendingRegistrations.map(reg => (
                  <Card key={reg.id} className="p-10 border-none shadow-2xl bg-white rounded-[3rem] flex flex-col md:flex-row items-center justify-between gap-10">
                     <div className="flex items-center gap-10 flex-1">
                        <div className="w-24 h-24 bg-slate-50 rounded-3xl overflow-hidden shadow-inner flex items-center justify-center">
                           {reg.avatar ? <img src={reg.avatar} className="w-full h-full object-cover" /> : <span className="font-black text-3xl text-slate-300">{reg.name[0]}</span>}
                        </div>
                        <div>
                           <h4 className="text-3xl font-black text-slate-900 mb-2">{reg.name}</h4>
                           <p className="text-xs font-black text-indigo-500 uppercase tracking-widest">Interested in: {reg.course}</p>
                           <p className="text-xs font-bold text-slate-400 mt-2">Mobile: {reg.mobile}</p>
                        </div>
                     </div>
                     <div className="flex gap-4">
                        <Button variant="ghost" onClick={() => setPendingRegistrations(pendingRegistrations.filter(x => x.id !== reg.id))} className="px-10 py-4 bg-rose-50 text-rose-500 font-black rounded-2xl border-none">Reject</Button>
                        <Button onClick={() => approveRegistration(reg)} className="px-10 py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-xl">Approve</Button>
                     </div>
                  </Card>
               ))}
               {pendingRegistrations.length === 0 && <div className="py-40 text-center opacity-10 font-black text-4xl uppercase tracking-[0.5em]">No New Applications</div>}
            </div>
          </div>
        )}
      </main>

      {/* Dynamic Nav */}
      {currentUser && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-2xl border-t border-slate-100 flex items-center justify-around py-6 px-10 z-40 shadow-[0_-20px_60px_rgba(0,0,0,0.08)] rounded-t-[3.5rem] sm:max-w-md sm:mx-auto sm:mb-8 sm:rounded-[4rem] sm:border">
          <button onClick={() => setView('DASHBOARD')} className={`p-3 flex flex-col items-center gap-2 ${view === 'DASHBOARD' ? 'text-indigo-600 scale-110' : 'text-slate-400 opacity-40'} transition-all`}>
             <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
             <span className="text-[8px] font-black uppercase tracking-widest">Home</span>
          </button>
          <button onClick={() => setView('COURSES')} className={`p-3 flex flex-col items-center gap-2 ${view === 'COURSES' ? 'text-indigo-600 scale-110' : 'text-slate-400 opacity-40'} transition-all`}>
             <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
             <span className="text-[8px] font-black uppercase tracking-widest">Courses</span>
          </button>
          {isAdmin ? (
            <button onClick={() => setView('STUDENTS')} className={`p-3 flex flex-col items-center gap-2 ${view === 'STUDENTS' ? 'text-indigo-600 scale-110' : 'text-slate-400 opacity-40'} transition-all`}>
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
              <span className="text-[8px] font-black uppercase tracking-widest">Users</span>
            </button>
          ) : (
            <button onClick={() => setView('TEACHERS')} className={`p-3 flex flex-col items-center gap-2 ${view === 'TEACHERS' ? 'text-indigo-600 scale-110' : 'text-slate-400 opacity-40'} transition-all`}>
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
              <span className="text-[8px] font-black uppercase tracking-widest">Faculty</span>
            </button>
          )}
        </nav>
      )}

      {/* Advanced Drawer System */}
      <Drawer isOpen={showDrawer} onClose={() => { setShowDrawer(false); setActiveItem(null); }} 
        title={drawerMode === 'ADD_STUDENT' ? "Registration" : drawerMode === 'USER_DETAIL' ? "Student Record" : drawerMode === 'RECORD_PAYMENT' ? "Record Transaction" : drawerMode === 'STUDENT_PAY_VIEW' ? "Payments" : drawerMode === 'COURSE_PAYMENT' ? "Secure Purchase" : drawerMode === 'ADD_COURSE' ? "Builder" : "Controls"}>
         
         {drawerMode === 'USER_DETAIL' && activeItem && (
            <div className="space-y-10 pb-20 animate-fade-in">
               <div className="flex flex-col items-center text-center">
                  <div className="w-40 h-40 rounded-[3rem] bg-indigo-50 border-8 border-indigo-100 overflow-hidden shadow-2xl mb-6 ring-8 ring-white">
                     {activeItem.avatar ? <img src={activeItem.avatar} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-6xl font-black text-indigo-200 uppercase">{activeItem.name[0]}</div>}
                  </div>
                  <h3 className="text-4xl font-black text-slate-900">{activeItem.name}</h3>
                  <div className="flex flex-wrap justify-center gap-2 mt-2">
                     {activeItem.activeCourses?.map((cid: string) => (
                        <span key={cid} className="text-[8px] font-black bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full uppercase tracking-widest">{courses.find(c => c.id === cid)?.name}</span>
                     ))}
                  </div>
               </div>

               {/* Personal Payment QR for Admins to view */}
               <Card className="bg-slate-50 border-2 border-slate-100 p-6 rounded-[2.5rem] flex flex-col items-center">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Current Payment QR</p>
                  <img 
                    src={generatePersonalPaymentQr(activeItem)} 
                    className="w-40 h-40 bg-white p-2 rounded-2xl shadow-sm mb-4 object-contain" 
                    alt="Student UPI"
                  />
                  <p className="text-sm font-black text-slate-800">{bankDetails.upiId}</p>
                  <p className="text-[8px] font-bold text-slate-400 uppercase mt-1">Status: Active Institute QR</p>
               </Card>

               {/* Manual Attendance Marking for Admins */}
               <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Mark Attendance & Holiday</h4>
                  <div className="grid grid-cols-1 gap-4 bg-slate-50 p-6 rounded-[2.5rem]">
                    <FormInput label="Calendar Day Selection" type="date" value={attendanceDate} onChange={setAttendanceDate} placeholder="Today" />
                    <div className="grid grid-cols-3 gap-2">
                       <button onClick={() => markAttendance('PRESENT')} className="py-4 bg-emerald-500 text-white font-black rounded-2xl text-[10px] uppercase shadow-lg shadow-emerald-100 active:scale-95 transition-all">Present</button>
                       <button onClick={() => markAttendance('ABSENT')} className="py-4 bg-rose-500 text-white font-black rounded-2xl text-[10px] uppercase shadow-lg shadow-rose-100 active:scale-95 transition-all">Absent</button>
                       <button onClick={() => markAttendance('HOLIDAY')} className="py-4 bg-amber-500 text-white font-black rounded-2xl text-[10px] uppercase shadow-lg shadow-amber-100 active:scale-95 transition-all">Holiday</button>
                    </div>
                  </div>
                  <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100">
                     <div className="flex items-center justify-between mb-6">
                        <div className="flex gap-2">
                           <select value={selectedMonth} onChange={(e) => setSelectedMonth(Number(e.target.value))} className="bg-slate-100 text-[10px] font-black px-4 py-2 rounded-xl outline-none">
                              {months.map((m, i) => <option key={i} value={i}>{m}</option>)}
                           </select>
                           <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="bg-slate-100 text-[10px] font-black px-4 py-2 rounded-xl outline-none">
                              {years.map(y => <option key={y} value={y}>{y}</option>)}
                           </select>
                        </div>
                        <span className="text-[10px] font-black text-slate-300 uppercase">Records</span>
                     </div>
                     <div className="grid grid-cols-7 gap-1">
                        {renderCalendar(activeItem)}
                     </div>
                  </div>
               </div>

               <Card className="bg-slate-900 text-white p-10 rounded-[3.5rem] border-none shadow-2xl relative overflow-hidden group">
                  <div className="flex justify-between items-end border-b border-white/5 pb-8 mb-8">
                     <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Fee Balance</p>
                        <p className="text-5xl font-black">₹{activeItem.dueAmount}</p>
                     </div>
                     <div className="text-right">
                        <p className="text-[10px] font-black text-slate-500 uppercase mb-1">Total Received</p>
                        <p className="text-xl font-black text-emerald-400">₹{activeItem.paidAmount}</p>
                     </div>
                  </div>
                  <Button onClick={() => setDrawerMode('RECORD_PAYMENT')} className="w-full bg-indigo-600 py-6 font-black rounded-[2.5rem] text-[10px] uppercase tracking-widest">Add Ledger Entry</Button>
               </Card>

               <Button variant="danger" className="w-full py-6 rounded-[2.5rem] border-none font-black uppercase text-[10px]" onClick={() => { if(confirm("Erase student record?")) { setUsers(users.filter(u => u.id !== activeItem.id)); setShowDrawer(false); } }}>Terminate Registry</Button>
            </div>
         )}

         {drawerMode === 'RECORD_PAYMENT' && (
            <div className="space-y-8 animate-fade-in">
               <button onClick={() => setDrawerMode('USER_DETAIL')} className="w-14 h-14 bg-slate-100 rounded-[1.5rem] flex items-center justify-center text-slate-900">←</button>
               <h3 className="text-3xl font-black text-slate-900 uppercase">New Transaction.</h3>
               <div className="space-y-6">
                  <div className="flex flex-col gap-1.5 w-full">
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Type</label>
                    <div className="flex gap-2">
                       <button 
                         onClick={() => setPayType('CREDIT')}
                         className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${payType === 'CREDIT' ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}
                       >
                         Credit (+)
                       </button>
                       <button 
                         onClick={() => setPayType('DEBIT')}
                         className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${payType === 'DEBIT' ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-400'}`}
                       >
                         Debit (-)
                       </button>
                    </div>
                  </div>
                  <FormInput label="Amount (₹)" type="number" placeholder="0.00" value={payAmount} onChange={setPayAmount} />
                  <FormInput label="Remark / Description" placeholder="e.g. Monthly Fee" value={payRemark} onChange={setPayRemark} />
               </div>
               <Button onClick={recordPayment} className={`w-full py-7 ${payType === 'CREDIT' ? 'bg-emerald-600' : 'bg-rose-600'} text-white font-black rounded-[2.5rem] uppercase text-[10px] tracking-widest mt-8`}>
                 Record ${payType === 'CREDIT' ? 'Payment' : 'Adjustment'}
               </Button>
            </div>
         )}

         {drawerMode === 'COURSE_PAYMENT' && activeItem && (
            <div className="space-y-10 pb-20 animate-fade-in">
               <Card className="bg-indigo-600 text-white p-10 rounded-[3rem] text-center border-none shadow-2xl">
                  <h4 className="text-2xl font-black mb-1">Checkout for</h4>
                  <p className="text-4xl font-black uppercase mb-6">{activeItem.name}</p>
                  <p className="text-6xl font-black mb-4">₹{activeItem.fee}</p>
                  <span className="text-[10px] font-black bg-white/20 px-4 py-2 rounded-full uppercase tracking-widest">Lifetime Access</span>
               </Card>

               <Card className="bg-white border-4 border-slate-50 p-10 rounded-[3rem] text-center shadow-lg">
                  <h4 className="text-xl font-black text-slate-900 mb-8 uppercase tracking-widest">Scan to Pay</h4>
                  <div className="bg-slate-50 p-8 rounded-[3rem] border-2 border-slate-100 inline-block mb-8 shadow-inner">
                     <img 
                        src={bankDetails.qrCode || `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(`upi://pay?pa=${bankDetails.upiId}&pn=${encodeURIComponent(bankDetails.accountHolder)}&am=${activeItem.fee}&tn=${encodeURIComponent(`Course: ${activeItem.name}`)}&cu=INR`)}`} 
                        className="w-48 h-48 object-contain" 
                        alt="UPI QR" 
                      />
                  </div>
                  <div className="space-y-2">
                     <p className="text-xl font-black text-slate-900">{bankDetails.upiId}</p>
                     <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{bankDetails.accountHolder}</p>
                  </div>
               </Card>

               <div className="space-y-6">
                  <h4 className="text-xl font-black text-slate-900 text-center uppercase tracking-tighter">Enter Transaction Proof</h4>
                  <FormInput 
                    label="UTR / Transaction Reference Number" 
                    placeholder="12-Digit ID from App" 
                    value={utrInput} 
                    onChange={setUtrInput} 
                  />
                  <p className="text-[10px] text-slate-400 font-bold leading-relaxed text-center">Your activation will be pending until admin verifies this UTR number in the bank statement.</p>
                  <Button onClick={submitCoursePurchase} className="w-full py-6 bg-slate-900 text-white font-black rounded-3xl uppercase text-[10px] tracking-widest shadow-2xl active:scale-95 transition-all">Submit for Activation</Button>
               </div>
            </div>
         )}

         {drawerMode === 'STUDENT_PAY_VIEW' && (
            <div className="space-y-10 pb-20 animate-fade-in">
               <Card className="bg-white border-2 border-indigo-100 p-8 rounded-[3rem] text-center">
                  <h4 className="text-2xl font-black text-slate-900 mb-2">Instant Pay</h4>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-8">Scan institute QR to pay</p>
                  <div className="bg-slate-50 p-6 rounded-[2.5rem] border border-slate-100 inline-block mb-8">
                     <img 
                        src={generatePersonalPaymentQr(currentUser!)} 
                        className="w-48 h-48 object-contain rounded-xl" 
                        alt="UPI" 
                      />
                  </div>
                  <p className="text-lg font-black text-slate-800">{bankDetails.upiId}</p>
                  <p className="text-[8px] font-bold text-slate-400 uppercase mt-2">Verified Academic Account</p>
               </Card>
               <div className="space-y-4">
                  <FormInput label="Self Report UTR (Optional)" placeholder="12 Digit ID" value={utrInput} onChange={setUtrInput} />
                  <Button onClick={() => { alert("Thank you! Admin will verify your claim."); setUtrInput(''); setShowDrawer(false); }} className="w-full py-5 bg-slate-900 text-white font-black rounded-2xl text-[10px] uppercase">Submit Proof</Button>
               </div>
            </div>
         )}

         {drawerMode === 'BANK_EDIT' && (
           <div className="space-y-8 animate-fade-in pb-10">
              <div className="flex flex-col items-center mb-4">
                 <div className="w-full h-48 rounded-[2.5rem] bg-indigo-50 border-4 border-dashed border-indigo-200 flex items-center justify-center overflow-hidden mb-4 cursor-pointer shadow-inner group relative" onClick={() => document.getElementById('dr-qr-img')?.click()}>
                    {bQr ? <img src={bQr} className="w-full h-full object-contain p-4" /> : <div className="text-center p-6"><span className="text-3xl block mb-2">📸</span><span className="text-[10px] font-black text-indigo-300 uppercase">Upload official Payment QR</span></div>}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                       <span className="text-white font-black text-[10px] uppercase tracking-widest">Change QR</span>
                    </div>
                 </div>
                 <input type="file" id="dr-qr-img" hidden accept="image/*" onChange={(e) => handleFileChange(e, (val) => setBQr(val || undefined))} />
                 <p className="text-[10px] font-bold text-slate-400 text-center uppercase tracking-widest">This QR will be visible to all students</p>
              </div>
              <div className="space-y-6">
                <FormInput label="Institute Bank" placeholder="e.g. HDFC Bank" value={bName} onChange={setBName} />
                <FormInput label="Official Account Name" placeholder="Institute Name" value={bHolder} onChange={setBHolder} />
                <FormInput label="Official UPI ID" placeholder="aci@upi" value={bUpi} onChange={setBUpi} />
                <FormInput label="A/C Number" placeholder="Numbers only" value={bAcc} onChange={setBAcc} />
                <FormInput label="Bank IFSC" placeholder="IFSC CODE" value={bIfsc} onChange={setBIfsc} />
              </div>
              <Button onClick={() => { setBankDetails({ bankName: bName, accountHolder: bHolder, accountNumber: bAcc, ifsc: bIfsc, upiId: bUpi, qrCode: bQr }); setShowDrawer(false); alert("Bank Configuration Saved!"); }} className="w-full py-6 bg-rose-600 text-white font-black rounded-[2.5rem] text-[10px] uppercase shadow-2xl">Save Master Configuration</Button>
           </div>
         )}

         {drawerMode === 'ADD_STUDENT' && (
           <div className="space-y-8 pb-10 animate-fade-in">
              <div className="flex flex-col items-center mb-4">
                 <div className="w-24 h-24 rounded-[2rem] bg-indigo-50 border-2 border-dashed border-indigo-200 flex items-center justify-center overflow-hidden mb-4 cursor-pointer" onClick={() => document.getElementById('dr-stu-img')?.click()}>
                    {formPhoto ? <img src={formPhoto} className="w-full h-full object-cover" /> : <svg className="w-10 h-10 text-indigo-100" fill="currentColor" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>}
                 </div>
                 <input type="file" id="dr-stu-img" hidden accept="image/*" onChange={(e) => handleFileChange(e, setFormPhoto)} />
                 <span className="text-indigo-600 text-[10px] font-black uppercase tracking-widest">Attach Photo</span>
              </div>
              <div className="space-y-6">
                <FormInput label="Full Name" placeholder="Student Name" value={formName} onChange={setFormName} />
                <FormInput label="Phone" placeholder="10-digit" value={formMobile} onChange={setFormMobile} />
                <FormInput label="Program" placeholder="Initial Selection" value={formCourse} onChange={setFormCourse} options={courses.map(c => c.name)} />
              </div>
              <Button onClick={() => {
                if(!formName || !formCourse) return alert("Fields missing.");
                const newId = `STU${String(users.filter(u => u.role === 'STUDENT').length + 1).padStart(3, '0')}`;
                const newPin = generateRandomPin();
                const courseObj = courses.find(c => c.name === formCourse);
                const totalFee = courseObj ? courseObj.fee : 0;
                setUsers([...users, { 
                  id: newId, loginPin: newPin, name: formName, role: 'STUDENT', activeCourses: courseObj ? [courseObj.id] : [], 
                  totalFee, paidAmount: 0, dueAmount: totalFee, transactions: [], attendance: [], 
                  avatar: formPhoto || undefined, joinDate: new Date().toISOString().split('T')[0], 
                  qrCode: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${newPin}` 
                }]);
                alert(`Added! Secret PIN: ${newPin}`);
                setShowDrawer(false);
              }} className="w-full py-7 bg-indigo-600 text-white font-black rounded-[2.5rem] uppercase text-[10px]">Enroll & Issue PIN</Button>
           </div>
         )}

         {drawerMode === 'ADD_COURSE' && (
           <div className="space-y-8 pb-10 animate-fade-in">
              <div className="flex flex-col items-center mb-4 cursor-pointer" onClick={() => document.getElementById('dr-course-img')?.click()}>
                 <div className="w-full h-40 rounded-[2rem] bg-indigo-50 border-2 border-dashed border-indigo-200 flex items-center justify-center overflow-hidden mb-4 shadow-inner">
                    {cImage ? <img src={cImage} className="w-full h-full object-cover" /> : <svg className="w-12 h-12 text-indigo-100" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>}
                 </div>
                 <input type="file" id="dr-course-img" hidden accept="image/*" onChange={(e) => handleFileChange(e, setCImage)} />
                 <label className="text-indigo-600 text-[10px] font-black uppercase tracking-widest">Program Identity Photo</label>
              </div>
              <div className="space-y-6">
                <FormInput label="Title" placeholder="Graphic Design Pro" value={cName} onChange={setCName} />
                <FormInput label="Duration" placeholder="e.g. 12 Months" value={cDur} onChange={setCDur} />
                <FormInput label="Fee (₹)" type="number" placeholder="10000" value={cFee} onChange={setCFee} />
                <FormInput label="Summary" placeholder="Short program bio" value={cDesc} onChange={setCDesc} />
              </div>
              <Button onClick={() => {
                if(!cName || !cFee) return alert("Title and Fee required.");
                const newCourse: Course = { id: Date.now().toString(), name: cName, duration: cDur, fee: parseFloat(cFee), description: cDesc, image: cImage || undefined };
                setCourses([...courses, newCourse]);
                setShowDrawer(false);
                alert("Program Published.");
              }} className="w-full py-7 bg-indigo-600 text-white font-black rounded-[2.5rem] uppercase text-[10px]">Create Program</Button>
           </div>
         )}
      </Drawer>

      {/* Floating AI FAB */}
      {currentUser && (
        <button 
          onClick={() => setShowAiAssistant(true)}
          className="fixed bottom-32 right-8 sm:bottom-32 sm:right-12 w-20 h-20 bg-indigo-600 text-white rounded-[2rem] shadow-2xl flex flex-col items-center justify-center gap-1 group active:scale-90 transition-all z-50 overflow-hidden"
        >
          <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <span className="text-2xl group-hover:animate-bounce">🎙️</span>
          <span className="text-[8px] font-black uppercase tracking-tighter">Aria AI</span>
        </button>
      )}

      {/* AI Assistant Overlay */}
      <AiAssistant isOpen={showAiAssistant} onClose={() => setShowAiAssistant(false)} courses={courses} />
    </div>
  );
};

export default App;
