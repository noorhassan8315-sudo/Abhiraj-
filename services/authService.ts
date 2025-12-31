
import { User } from '../types';

export const login = (pin: string, localStudents: User[]): User | null => {
  // Updated Admin Password to 756486
  if (pin === '756486') {
    return {
      id: 'ADMIN_01',
      name: 'Abhiraj Sir',
      role: 'ADMIN',
      avatar: 'https://picsum.photos/200'
    };
  }
  
  // Check against students added in current session/local storage
  const student = localStudents.find(s => s.id === pin);
  if (student) return student;

  return null;
};
