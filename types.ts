
export type Role = 'ADMIN' | 'STUDENT' | 'GUEST';

export interface User {
  id: string;
  name: string;
  role: Role;
  course?: string;
  batch?: string;
  feeStatus?: 'PAID' | 'PENDING' | 'PARTIAL';
  avatar?: string;
  joinDate?: string;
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
