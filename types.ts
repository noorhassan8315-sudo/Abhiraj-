
export type Role = 'ADMIN' | 'STUDENT' | 'TEACHER' | 'GUEST';

export interface Transaction {
  id: string;
  amount: number;
  date: string; // ISO String with time
  type: 'CREDIT' | 'DEBIT'; // CREDIT is payment received
  method: string;
  remark: string;
  recordedBy: string; // Name of the admin/teacher who recorded it
}

export interface AttendanceRecord {
  date: string; // YYYY-MM-DD
  status: 'PRESENT' | 'ABSENT' | 'HOLIDAY';
  recordedAt: string; // ISO String with time
}

export interface Teacher {
  id: string;
  name: string;
  subject: string;
  experience: string;
  avatar: string;
  bio: string;
}

export interface CoursePurchaseRequest {
  id: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseName: string;
  amount: number;
  utrNumber: string;
  date: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface User {
  id: string; // Internal ID (Hidden from students)
  loginPin: string; // 4-digit PIN for login
  name: string;
  role: Role;
  course?: string; // Legacy field for initial registration
  activeCourses: string[]; // List of course IDs the student is officially enrolled in
  batch?: string;
  feeStatus?: 'PAID' | 'PENDING' | 'PARTIAL';
  avatar?: string;
  joinDate?: string;
  qrCode?: string;
  
  // Advanced Financials
  totalFee: number;
  paidAmount: number;
  dueAmount: number;
  transactions: Transaction[];
  
  // Attendance tracking
  attendance: AttendanceRecord[];
}

export interface Course {
  id: string;
  name: string;
  duration: string;
  fee: number;
  description?: string;
  image?: string;
}

export interface BankDetails {
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  ifsc: string;
  upiId: string;
  qrCode?: string;
}

export interface Batch {
  id: string;
  name: string;
  timing: string;
  course: string;
  studentCount: number;
}

export interface Notice {
  id: string;
  title: string;
  content: string;
  date: string;
  type: 'TEXT' | 'IMAGE';
  imageUrl?: string;
  published: boolean;
}

export interface Certificate {
  id: string;
  studentId: string;
  studentName: string;
  course: string;
  issueDate: string;
  status: 'ISSUED' | 'PENDING';
  qrCode: string;
}

export interface InstituteSettings {
  name: string;
  address: string;
  mapsLink: string;
  contact: string;
  whatsapp: string;
  email: string;
  workingHours: string;
  footerText: string;
  primaryColor: string;
  accentColor: string;
}
