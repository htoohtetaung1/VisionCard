import React from 'react';
import { Scan, Users, IdCard } from 'lucide-react';
import { ViewState } from '../types';

interface BottomNavProps {
  currentView: ViewState;
  onNavigate: (view: ViewState) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentView, onNavigate }) => {
  const navItems = [
    { id: 'MY_CARD', label: 'Me', icon: IdCard },
    { id: 'CAMERA', label: 'Scan', icon: Scan },
    { id: 'LIST', label: 'Contacts', icon: Users },
  ] as const;

  return (
    <div className="h-[60px] rounded-3xl bg-white/10 backdrop-blur-2xl border border-white/20 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.5)] flex items-center justify-center gap-6 px-4 relative overflow-hidden ring-1 ring-white/5">
      
      {/* Glossy Sheen */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />

      {navItems.map((item) => {
        const isActive = currentView === item.id;
        const Icon = item.icon;
        
        return (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`flex flex-col items-center justify-center gap-0.5 w-14 h-full rounded-2xl transition-all duration-500 relative group z-10`}
          >
            {/* Active Indicator Background */}
            <div className={`absolute inset-x-0.5 inset-y-1 bg-white/10 rounded-2xl transition-all duration-500 ease-out ${isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`} />

            {/* Active Indicator Glow */}
            <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-emerald-500/20 blur-xl rounded-full transition-all duration-500 ${isActive ? 'opacity-100' : 'opacity-0'}`} />
            
            <div className={`relative p-1 transition-all duration-500 ${
              isActive ? 'text-emerald-300 -translate-y-0.5' : 'text-slate-400 group-hover:text-slate-200'
            }`}>
              <Icon className={`w-5 h-5 transition-all duration-500 ${isActive ? 'drop-shadow-[0_0_10px_rgba(110,231,183,0.8)] stroke-[2.5px]' : 'stroke-2'}`} />
            </div>
            
            <span className={`text-[9px] font-bold tracking-wide transition-all duration-500 absolute bottom-1.5 ${
              isActive ? 'text-emerald-300 translate-y-0 opacity-100' : 'text-slate-500 translate-y-2 opacity-0'
            }`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};