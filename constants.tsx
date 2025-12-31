
import React from 'react';
import { User, Batch, Notice, Certificate, InstituteSettings } from './types';

export const COLORS = {
  royalBlue: '#002366',
  redAccent: '#FF0000',
  white: '#FFFFFF',
  gray: '#F8FAFC'
};

// Added onClick prop to ACiLogo to fix type error in App.tsx
export const ACiLogo: React.FC<{ className?: string; onClick?: () => void }> = ({ className = "h-12", onClick }) => (
  <svg 
    viewBox="0 0 200 80" 
    className={className} 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg"
    onClick={onClick}
  >
    {/* Body text ACi */}
    <text x="10" y="60" fontSize="60" fontWeight="bold" fill={COLORS.royalBlue} style={{ fontFamily: 'Inter, sans-serif' }}>AC</text>
    <text x="90" y="60" fontSize="60" fontWeight="bold" fill={COLORS.royalBlue} style={{ fontFamily: 'Inter, sans-serif' }}>i</text>
    {/* Red Swoosh */}
    <path d="M5,45 Q50,15 100,45" stroke={COLORS.redAccent} strokeWidth="4" fill="none" />
    {/* Dot of i */}
    <circle cx="98" cy="18" r="6" fill={COLORS.redAccent} />
    {/* Full Name */}
    <text x="10" y="78" fontSize="10" fontWeight="600" fill={COLORS.royalBlue} style={{ fontFamily: 'Inter, sans-serif', letterSpacing: '0.1em' }}>ABHIRAJ COMPUTER INSTITUTE</text>
  </svg>
);

// Cleared mock students for fresh admin experience
export const MOCK_STUDENTS: User[] = [];

// Cleared mock batches for fresh admin experience
export const MOCK_BATCHES: Batch[] = [];

// Cleared mock notices for fresh admin experience
export const MOCK_NOTICES: Notice[] = [];

export const DEFAULT_SETTINGS: InstituteSettings = {
  name: "Abhiraj Computer Institute",
  address: "123 Main Street, Education Hub, City",
  mapsLink: "https://maps.google.com",
  contact: "+91 9876543210",
  whatsapp: "+91 9876543210",
  email: "contact@abhiraj.edu",
  workingHours: "08:00 AM - 08:00 PM",
  footerText: "Empowering Futures through Technology.",
  primaryColor: COLORS.royalBlue,
  accentColor: COLORS.redAccent
};