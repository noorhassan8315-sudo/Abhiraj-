
import React from 'react';
import { COLORS } from '../constants';

export const Card: React.FC<{ children: React.ReactNode; className?: string; onClick?: () => void }> = ({ children, className = "", onClick }) => (
  <div 
    onClick={onClick}
    className={`bg-white rounded-2xl shadow-sm border border-slate-100 p-5 transition-all hover:shadow-md ${onClick ? 'cursor-pointer active:scale-[0.98]' : ''} ${className}`}
  >
    {children}
  </div>
);

export const Button: React.FC<{ 
  children: React.ReactNode; 
  onClick?: () => void; 
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  className?: string;
  type?: "button" | "submit";
}> = ({ children, onClick, variant = 'primary', className = "", type = "button" }) => {
  const variants = {
    primary: `bg-[${COLORS.royalBlue}] text-white hover:bg-opacity-90`,
    secondary: `bg-slate-100 text-slate-700 hover:bg-slate-200`,
    danger: `bg-[${COLORS.redAccent}] text-white hover:bg-opacity-90`,
    ghost: `bg-transparent border-2 border-slate-200 text-slate-600 hover:border-[${COLORS.royalBlue}]`
  };

  return (
    <button 
      type={type}
      onClick={onClick}
      className={`px-6 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 active:scale-95 ${variants[variant]} ${className}`}
      style={variant === 'primary' ? { backgroundColor: COLORS.royalBlue } : variant === 'danger' ? { backgroundColor: COLORS.redAccent } : {}}
    >
      {children}
    </button>
  );
};

export const FormInput: React.FC<{ 
  label: string; 
  placeholder: string; 
  type?: string; 
  value: string; 
  onChange: (val: string) => void; 
  options?: string[];
}> = ({ label, placeholder, type = "text", value, onChange, options }) => (
  <div className="flex flex-col gap-1.5 w-full">
    <label className="text-xs font-bold text-slate-500 uppercase ml-1">{label}</label>
    {options ? (
      <select 
        value={value} 
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none transition-all appearance-none"
      >
        <option value="">{placeholder}</option>
        {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    ) : (
      <input 
        type={type} 
        value={value} 
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
      />
    )}
  </div>
);

// Toggle component for switching between boolean states (e.g., fee payment status)
export const Toggle: React.FC<{ active: boolean; onChange: () => void }> = ({ active, onChange }) => (
  <button 
    onClick={onChange}
    className={`w-12 h-6 rounded-full transition-colors relative focus:outline-none ${active ? 'bg-emerald-500' : 'bg-slate-300'}`}
  >
    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all duration-200 ease-in-out ${active ? 'left-7' : 'left-1'}`} />
  </button>
);

export const Keypad: React.FC<{ onComplete: (pin: string) => void }> = ({ onComplete }) => {
  const [pin, setPin] = React.useState('');

  const handlePress = React.useCallback((char: string) => {
    setPin(prev => {
      if (prev.length >= 12) return prev;
      const newPin = prev + char;
      // Immediate check (Updated Admin Password to 756486)
      if (newPin === '756486') {
         onComplete(newPin);
      }
      return newPin;
    });
  }, [onComplete]);

  const handleClear = React.useCallback(() => setPin(''), []);
  const handleBackspace = React.useCallback(() => setPin(p => p.slice(0, -1)), []);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && pin.length > 0) {
        onComplete(pin);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape') {
        handleClear();
      } else if (e.key.length === 1) {
        handlePress(e.key);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePress, handleBackspace, handleClear, onComplete, pin]);

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex gap-2 h-12 items-center">
        {[...Array(pin.length)].map((_, i) => (
          <div key={i} className="w-3 h-3 rounded-full bg-slate-800 animate-pulse" />
        ))}
        {pin.length === 0 && <span className="text-slate-400 italic">Enter Password/PIN</span>}
      </div>
      <div className="grid grid-cols-3 gap-4">
        {['1','2','3','4','5','6','7','8','9','C','0','⌫'].map((k) => (
          <button
            key={k}
            onClick={() => {
              if (k === 'C') handleClear();
              else if (k === '⌫') handleBackspace();
              else handlePress(k);
            }}
            className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center text-xl font-bold text-slate-700 active:bg-slate-200 transition-colors"
          >
            {k}
          </button>
        ))}
      </div>
      <Button onClick={() => onComplete(pin)} variant="primary" className="w-full mt-2">Login</Button>
    </div>
  );
};

export const Drawer: React.FC<{ isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl animate-slide-left p-6 flex flex-col">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-2xl font-bold text-slate-800">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};
