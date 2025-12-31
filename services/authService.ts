
import { User } from '../types';

export const login = (pin: string, localUsers: User[]): User | null => {
  // Admin Check: 6-digit PIN 756486
  if (pin === '756486') {
    return {
      id: 'ADMIN_01',
      loginPin: '756486',
      name: 'Abhiraj Sir',
      role: 'ADMIN',
      avatar: 'https://picsum.photos/200',
      // Adding missing properties required by the User interface
      // Fix: Add missing activeCourses property to satisfy User interface
      activeCourses: [],
      totalFee: 0,
      paidAmount: 0,
      dueAmount: 0,
      transactions: [],
      attendance: []
    };
  }
  
  // Student/Teacher Check: Match loginPin
  const user = localUsers.find(u => u.loginPin === pin);
  if (user) return user;

  return null;
};
