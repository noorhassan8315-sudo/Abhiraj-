
import React, { useState, useEffect } from 'react';
import { User, Role, Batch, Notice } from './types';
import { ACiLogo, COLORS } from './constants';
import { Card, Button, Keypad, Toggle, Drawer, FormInput } from './components/Shared';
import { login } from './services/authService';

const App: React.FC = () => {
  // State from LocalStorage
  const [students, setStudents] = useState<User[]>(() => {
    const saved = localStorage.getItem('aci_students');
    return saved ? JSON.parse(saved) : [];
  });
  const [pendingRegistrations, setPendingRegistrations] = useState<any[]>(() => {
    const saved = localStorage.getItem('aci_pending');
    return saved ? JSON.parse(saved) : [];
  });
  const [batches, setBatches] = useState<Batch[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);

  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'LOGIN' | 'SIGNUP' | 'DASHBOARD' | 'STUDENTS' | 'BATCHES' | 'CERTIFICATES' | 'NOTICES' | 'PENDING'>('LOGIN');
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'ADD_STUDENT' | 'STUDENT_DETAIL'>('ADD_STUDENT');
  const [activeItem, setActiveItem] = useState<any>(null);

  // Form States
  const [formName, setFormName] = useState('');
  const [formFather, setFormFather] = useState('');
  const [formMobile, setFormMobile] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formQual, setFormQual] = useState('');
  const [formCourse, setFormCourse] = useState('');
  const [formPhoto, setFormPhoto] = useState<string | null>(null);

  // Persistent Savings
  useEffect(() => { localStorage.setItem('aci_students', JSON.stringify(students)); }, [students]);
  useEffect(() => { localStorage.setItem('aci_pending', JSON.stringify(pendingRegistrations)); }, [pendingRegistrations]);

  const handleLogin = (pin: string) => {
    const loggedInUser = login(pin, students);
    if (loggedInUser) {
      setUser(loggedInUser);
      setView('DASHBOARD');
    } else {
      alert("Invalid ID or Password");
    }
  };

  const handleLogout = () => {
    setUser(null);
    setSelectedRole(null);
    setView('LOGIN');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setFormPhoto(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const clearForm = () => {
    setFormName(''); setFormFather(''); setFormMobile(''); setFormAddress('');
    setFormQual(''); setFormCourse(''); setFormPhoto(null);
  };

  const handleUserSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formMobile || !formCourse) return alert("Please fill required fields");
    const newReg = {
      id: `REG${Date.now()}`,
      name: formName,
      fatherName: formFather,
      mobile: formMobile,
      address: formAddress,
      qualification: formQual,
      course: formCourse,
      avatar: formPhoto,
      status: 'PENDING'
    };
    setPendingRegistrations([...pendingRegistrations, newReg]);
    alert("Application submitted! Contact admin for approval.");
    clearForm();
    setView('LOGIN');
  };

  const approveStudent = (reg: any) => {
    const newId = `STU${String(students.length + 1).padStart(3, '0')}`;
    const newStudent: User = {
      id: newId,
      name: reg.name,
      role: 'STUDENT',
      course: reg.course,
      avatar: reg.avatar,
      feeStatus: 'PENDING',
      joinDate: new Date().toISOString().split('T')[0]
    };
    setStudents([...students, newStudent]);
    setPendingRegistrations(pendingRegistrations.filter(p => p.id !== reg.id));
    alert(`Approved! New Student ID: ${newId}`);
  };

  if (!user && view === 'SIGNUP') {
    return (
      <div className="min-h-screen p-6 bg-slate-50 flex justify-center items-start overflow-y-auto">
        <div className="w-full max-w-xl animate-fade-in py-8">
          <div className="flex items-center gap-4 mb-8">
             <Button variant="ghost" onClick={() => setView('LOGIN')}>Back</Button>
             <h2 className="text-2xl font-bold text-slate-800">Student Admission Form</h2>
          </div>
          <Card className="p-8">
            <form onSubmit={handleUserSignUp} className="space-y-6">
              <div className="flex flex-col items-center mb-4">
                 <div className="w-24 h-24 rounded-full bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden mb-2">
                    {formPhoto ? <img src={formPhoto} className="w-full h-full object-cover" /> : <svg className="w-8 h-8 text-slate-300" fill="currentColor" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>}
                 </div>
                 <input type="file" id="signup-photo" hidden accept="image/*" onChange={handleFileChange} />
                 <label htmlFor="signup-photo" className="text-blue-600 text-xs font-bold cursor-pointer hover:underline">UPLOAD PHOTO</label>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput label="Full Name *" placeholder="Enter student name" value={formName} onChange={setFormName} />
                <FormInput label="Father's Name" placeholder="Enter father's name" value={formFather} onChange={setFormFather} />
                <FormInput label="Mobile Number *" placeholder="10-digit number" value={formMobile} onChange={setFormMobile} />
                <FormInput label="Qualification" placeholder="e.g. 10th, 12th" value={formQual} onChange={setFormQual} />
                <FormInput label="Course *" placeholder="Select Course" value={formCourse} onChange={setFormCourse} options={['Basic Computer', 'ADCA', 'DCA', 'Tally Prime', 'CCC']} />
                <FormInput label="Address" placeholder="Full residential address" value={formAddress} onChange={setFormAddress} />
              </div>
              <Button type="submit" className="w-full py-4 text-lg">Apply for Admission</Button>
            </form>
          </Card>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-50">
        <ACiLogo className="h-24 mb-12" />
        
        {!selectedRole ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
            <Card onClick={() => setSelectedRole('STUDENT')} className="flex flex-col items-center py-10">
              <div className="w-20 h-20 rounded-full bg-blue-50 flex items-center justify-center mb-4">
                <svg className="w-10 h-10 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
              </div>
              <h2 className="text-2xl font-bold text-slate-800">Student Login</h2>
              <p className="text-slate-500 mt-2">Check ID & Fees</p>
            </Card>
            <Card onClick={() => setSelectedRole('ADMIN')} className="flex flex-col items-center py-10">
              <div className="w-20 h-20 rounded-full bg-red-50 flex items-center justify-center mb-4">
                <svg className="w-10 h-10 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
              </div>
              <h2 className="text-2xl font-bold text-slate-800">Admin Access</h2>
              <p className="text-slate-500 mt-2">Manage Institute</p>
            </Card>
            <div className="md:col-span-2 text-center mt-4">
               <button onClick={() => setView('SIGNUP')} className="text-blue-600 font-bold hover:underline">New Admission? Register Here</button>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-md animate-fade-in">
            <button onClick={() => setSelectedRole(null)} className="mb-6 flex items-center text-slate-500 font-medium hover:text-slate-800 transition-colors">
              <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
              Back
            </button>
            <Card className="p-8">
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-slate-800">{selectedRole === 'ADMIN' ? 'Admin Access' : 'Student Login'}</h3>
                <p className="text-slate-500">{selectedRole === 'ADMIN' ? 'Enter Password' : 'Enter Student ID (e.g. STU001)'}</p>
              </div>
              <Keypad onComplete={handleLogin} />
            </Card>
          </div>
        )}
      </div>
    );
  }

  const isAdmin = user.role === 'ADMIN';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-white border-b border-slate-100 sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
        <ACiLogo className="h-10" />
        <div className="flex items-center gap-6">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-slate-800">{user.name}</p>
            <p className="text-xs text-slate-500 uppercase tracking-tighter font-bold">{user.role}</p>
          </div>
          <button onClick={handleLogout} className="p-3 bg-slate-50 hover:bg-red-50 hover:text-red-600 rounded-2xl transition-all">
             <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
          </button>
        </div>
      </header>

      <main className="flex-1 p-6 sm:p-10 max-w-7xl mx-auto w-full pb-32">
        {view === 'DASHBOARD' && (
          <div className="animate-fade-in space-y-10">
            <div>
               <h1 className="text-4xl font-black text-slate-800">Hello, {user.name.split(' ')[0]}!</h1>
               <p className="text-slate-400 font-medium">Dashboard Overview</p>
            </div>

            {isAdmin ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-6">
                   <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <Card className="bg-blue-600 text-white border-none p-6">
                        <p className="text-xs font-bold opacity-70">STUDENTS</p>
                        <p className="text-4xl font-black">{students.length}</p>
                      </Card>
                      <Card className="bg-emerald-600 text-white border-none p-6">
                        <p className="text-xs font-bold opacity-70">BATCHES</p>
                        <p className="text-4xl font-black">{batches.length}</p>
                      </Card>
                      <Card className="bg-orange-500 text-white border-none p-6" onClick={() => setView('PENDING')}>
                        <p className="text-xs font-bold opacity-70">PENDING</p>
                        <p className="text-4xl font-black">{pendingRegistrations.length}</p>
                      </Card>
                      <Card className="bg-slate-800 text-white border-none p-6">
                        <p className="text-xs font-bold opacity-70">FEES</p>
                        <p className="text-2xl font-black">₹ 0</p>
                      </Card>
                   </div>
                   <Card className="h-64 flex flex-col items-center justify-center text-slate-300 border-dashed border-2">
                      <svg className="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
                      <p className="font-bold">Growth Report (Add students to see data)</p>
                   </Card>
                </div>
                <div className="space-y-4">
                   <Card onClick={() => setView('STUDENTS')} className="hover:bg-blue-50 cursor-pointer">
                      <h4 className="font-bold text-slate-800">Manage Students</h4>
                      <p className="text-sm text-slate-400">View/Add/Delete students</p>
                   </Card>
                   <Card onClick={() => setView('PENDING')} className="border-orange-200 bg-orange-50 cursor-pointer">
                      <h4 className="font-bold text-orange-800">Approval Requests ({pendingRegistrations.length})</h4>
                      <p className="text-sm text-orange-600">Review new registrations</p>
                   </Card>
                   <Card onClick={() => setView('BATCHES')} className="hover:bg-emerald-50 cursor-pointer">
                      <h4 className="font-bold text-slate-800">Course Batches</h4>
                      <p className="text-sm text-slate-400">Time table & schedule</p>
                   </Card>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <Card className="p-8">
                    <div className="flex items-center gap-6 mb-8">
                       <div className="w-20 h-20 rounded-3xl bg-slate-100 overflow-hidden shadow-inner">
                          {user.avatar ? <img src={user.avatar} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-slate-300">{user.name[0]}</div>}
                       </div>
                       <div>
                          <h3 className="text-2xl font-bold text-slate-800">{user.name}</h3>
                          <p className="text-slate-400 font-bold">ID: {user.id}</p>
                       </div>
                    </div>
                    <div className="space-y-4">
                       <div className="flex justify-between py-3 border-b border-slate-50"><span className="text-slate-500 font-medium">Course</span><span className="font-bold text-slate-800">{user.course}</span></div>
                       <div className="flex justify-between py-3 border-b border-slate-50"><span className="text-slate-500 font-medium">Batch</span><span className="font-bold text-slate-800">{user.batch || 'Unassigned'}</span></div>
                       <div className="flex justify-between py-3 border-b border-slate-50"><span className="text-slate-500 font-medium">Join Date</span><span className="font-bold text-slate-800">{user.joinDate}</span></div>
                    </div>
                 </Card>
                 <Card className="bg-slate-800 text-white p-8 flex flex-col justify-between">
                    <div>
                       <h4 className="text-xl font-bold opacity-80">Fee Status</h4>
                       <p className={`text-4xl font-black mt-2 ${user.feeStatus === 'PAID' ? 'text-emerald-400' : 'text-orange-400'}`}>{user.feeStatus}</p>
                    </div>
                    <Button variant="secondary" className="w-full mt-10">Download ID Card</Button>
                 </Card>
              </div>
            )}
          </div>
        )}

        {view === 'STUDENTS' && (
          <div className="animate-fade-in space-y-8">
            <div className="flex items-center justify-between">
               <Button variant="ghost" onClick={() => setView('DASHBOARD')}>← Home</Button>
               <h2 className="text-3xl font-black text-slate-800">Students ({students.length})</h2>
               <Button onClick={() => { setDrawerMode('ADD_STUDENT'); setShowDrawer(true); }}>+ New Student</Button>
            </div>
            {students.length === 0 ? (
               <Card className="p-20 flex flex-col items-center justify-center border-dashed border-2 text-slate-300">
                  <svg className="w-20 h-20 mb-4 opacity-10" fill="currentColor" viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5s-3 1.34-3 3 1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
                  <p className="font-bold text-xl">Directory is empty</p>
                  <p className="text-sm">Click "New Student" or check "Approval Requests".</p>
               </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 {students.map(s => (
                    <Card key={s.id} className="flex flex-col gap-4">
                       <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-2xl bg-slate-100 overflow-hidden shadow-sm">
                             {s.avatar ? <img src={s.avatar} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center font-bold text-slate-400">{s.name[0]}</div>}
                          </div>
                          <div className="flex-1">
                             <h4 className="font-bold text-slate-800 truncate">{s.name}</h4>
                             <p className="text-xs text-slate-400 font-bold uppercase">{s.course}</p>
                          </div>
                          <div className={`w-3 h-3 rounded-full ${s.feeStatus === 'PAID' ? 'bg-emerald-500' : 'bg-orange-500'}`}></div>
                       </div>
                       <div className="flex gap-2">
                          <Button variant="secondary" className="flex-1 py-2 text-sm" onClick={() => { setActiveItem(s); setDrawerMode('STUDENT_DETAIL'); setShowDrawer(true); }}>Details</Button>
                          <Button variant="ghost" className="px-4 py-2" onClick={() => { if(confirm("Delete student?")) setStudents(students.filter(x => x.id !== s.id)) }}>
                             <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                          </Button>
                       </div>
                    </Card>
                 ))}
              </div>
            )}
          </div>
        )}

        {view === 'PENDING' && (
          <div className="animate-fade-in space-y-8">
            <div className="flex items-center justify-between">
               <Button variant="ghost" onClick={() => setView('DASHBOARD')}>← Home</Button>
               <h2 className="text-3xl font-black text-slate-800">Approval Requests ({pendingRegistrations.length})</h2>
            </div>
            {pendingRegistrations.length === 0 ? (
               <Card className="p-20 flex flex-col items-center justify-center border-dashed border-2 text-slate-300">
                  <p className="font-bold">No pending registrations.</p>
               </Card>
            ) : (
              <div className="space-y-4">
                 {pendingRegistrations.map(reg => (
                    <Card key={reg.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-l-4 border-orange-400">
                       <div className="flex items-center gap-4">
                          <div className="w-16 h-16 rounded-2xl bg-slate-100 overflow-hidden">
                             {reg.avatar ? <img src={reg.avatar} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold">{reg.name[0]}</div>}
                          </div>
                          <div>
                             <h4 className="font-bold text-slate-800 text-lg">{reg.name}</h4>
                             <p className="text-sm text-slate-500">Course: <span className="font-bold text-slate-700">{reg.course}</span> | Father: {reg.fatherName || 'N/A'}</p>
                             <p className="text-xs text-slate-400">Apply Date: {reg.id.replace('REG','')}</p>
                          </div>
                       </div>
                       <div className="flex gap-2">
                          <Button variant="ghost" onClick={() => { if(confirm("Reject registration?")) setPendingRegistrations(pendingRegistrations.filter(p => p.id !== reg.id)) }}>Reject</Button>
                          <Button variant="primary" onClick={() => approveStudent(reg)}>Approve Admission</Button>
                       </div>
                    </Card>
                 ))}
              </div>
            )}
          </div>
        )}
      </main>

      <nav className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 flex items-center justify-around py-3 px-6 z-40">
        <button onClick={() => setView('DASHBOARD')} className={`p-2 flex flex-col items-center gap-1 ${view === 'DASHBOARD' ? 'text-blue-600' : 'text-slate-400'}`}>
           <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
           <span className="text-[10px] font-black uppercase">Home</span>
        </button>
        {isAdmin && (
           <>
            <button onClick={() => setView('STUDENTS')} className={`p-2 flex flex-col items-center gap-1 ${view === 'STUDENTS' ? 'text-blue-600' : 'text-slate-400'}`}>
               <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
               <span className="text-[10px] font-black uppercase">Users</span>
            </button>
            <button onClick={() => setView('PENDING')} className={`p-2 flex flex-col items-center gap-1 ${view === 'PENDING' ? 'text-orange-600' : 'text-slate-400'}`}>
               <div className="relative">
                 <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                 {pendingRegistrations.length > 0 && <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[8px] flex items-center justify-center text-white border-2 border-white">{pendingRegistrations.length}</div>}
               </div>
               <span className="text-[10px] font-black uppercase text-center">Approvals</span>
            </button>
           </>
        )}
      </nav>

      <Drawer isOpen={showDrawer} onClose={() => { setShowDrawer(false); setActiveItem(null); }} title={drawerMode === 'ADD_STUDENT' ? "Quick Admission" : "Student Details"}>
         {drawerMode === 'ADD_STUDENT' ? (
            <div className="space-y-6">
               <div className="flex flex-col items-center">
                  <div className="w-24 h-24 rounded-full bg-slate-100 overflow-hidden mb-2">
                     {formPhoto ? <img src={formPhoto} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-300"><svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg></div>}
                  </div>
                  <input type="file" id="admin-photo" hidden accept="image/*" onChange={handleFileChange} />
                  <label htmlFor="admin-photo" className="text-blue-600 text-xs font-bold cursor-pointer">SELECT PHOTO</label>
               </div>
               <FormInput label="Full Name" placeholder="Student's name" value={formName} onChange={setFormName} />
               <FormInput label="Course" placeholder="Select Course" value={formCourse} onChange={setFormCourse} options={['Basic Computer', 'ADCA', 'DCA', 'Tally Prime', 'CCC']} />
               <Button className="w-full py-4" onClick={() => {
                  if(!formName || !formCourse) return alert("Fill required fields");
                  const newId = `STU${String(students.length + 1).padStart(3, '0')}`;
                  setStudents([...students, {
                    id: newId, name: formName, role: 'STUDENT', course: formCourse, avatar: formPhoto, feeStatus: 'PENDING', joinDate: new Date().toISOString().split('T')[0]
                  }]);
                  alert("Student Added Successfully!");
                  clearForm(); setShowDrawer(false);
               }}>Save Enrollment</Button>
            </div>
         ) : activeItem && (
            <div className="space-y-8">
               <div className="flex flex-col items-center text-center">
                  <div className="w-32 h-32 rounded-3xl bg-slate-100 overflow-hidden shadow-md mb-4">
                     {activeItem.avatar ? <img src={activeItem.avatar} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-5xl font-bold text-slate-300">{activeItem.name[0]}</div>}
                  </div>
                  <h3 className="text-2xl font-bold text-slate-800">{activeItem.name}</h3>
                  <p className="text-slate-400 font-bold">{activeItem.id}</p>
               </div>
               <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-2xl flex justify-between items-center">
                     <span className="text-xs font-bold text-slate-400 uppercase">Fee Status</span>
                     <Toggle active={activeItem.feeStatus === 'PAID'} onChange={() => {
                        setStudents(students.map(s => s.id === activeItem.id ? {...s, feeStatus: s.feeStatus === 'PAID' ? 'PENDING' : 'PAID'} : s));
                        setActiveItem({...activeItem, feeStatus: activeItem.feeStatus === 'PAID' ? 'PENDING' : 'PAID'});
                     }} />
                  </div>
                  <Card className="bg-slate-50 border-none space-y-3">
                     <p className="text-xs font-bold text-slate-400 uppercase">Academic History</p>
                     <div className="flex justify-between"><span className="text-sm">Course</span><span className="text-sm font-bold">{activeItem.course}</span></div>
                     <div className="flex justify-between"><span className="text-sm">Joining</span><span className="text-sm font-bold">{activeItem.joinDate}</span></div>
                  </Card>
               </div>
               <Button variant="danger" className="w-full" onClick={() => { if(confirm("Delete student?")) { setStudents(students.filter(x => x.id !== activeItem.id)); setShowDrawer(false); } }}>Delete Record</Button>
            </div>
         )}
      </Drawer>
    </div>
  );
};

export default App;
