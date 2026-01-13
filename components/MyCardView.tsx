import React from 'react';
import { Settings, Share2, QrCode, Edit2, Wallet, Plus, ScanLine, Image as ImageIcon } from 'lucide-react';
import { Contact } from '../types';

interface MyCardViewProps {
  myCard: Contact | null;
  onOpenSettings: () => void;
  onScanCard: () => void;
  onEditCard: () => void;
}

export const MyCardView: React.FC<MyCardViewProps> = ({ myCard, onOpenSettings, onScanCard, onEditCard }) => {
  const hasCard = !!myCard;

  return (
    <div className="h-full flex flex-col bg-[#050505] text-white relative overflow-hidden animate-in fade-in duration-500">
      
      {/* Background Ambience */}
      <div className="absolute top-[-20%] right-[-20%] w-[80%] h-[60%] bg-emerald-900/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[60%] h-[60%] bg-blue-900/10 blur-[100px] rounded-full pointer-events-none" />

      {/* Header */}
      <div className="px-6 pt-14 pb-4 flex items-center justify-between z-10 shrink-0">
        <div>
           <h1 className="text-2xl font-bold text-white tracking-tight">My Card</h1>
           <p className="text-slate-400 text-xs mt-0.5">Ready to share</p>
        </div>
        <button 
          onClick={onOpenSettings}
          className="p-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
        >
          <Settings className="w-5 h-5 text-slate-300" />
        </button>
      </div>

      {/* Card Display */}
      <div className="flex-1 flex flex-col items-center pt-8 px-6 z-10 overflow-y-auto no-scrollbar pb-32">
        
        {hasCard ? (
          <>
            {/* The Digital Card */}
            <div className="w-full aspect-[1.586/1] max-w-sm rounded-[24px] relative overflow-hidden group perspective-1000 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] border border-white/10 shrink-0 animate-in zoom-in-95 duration-500">
              
              {/* Card Background */}
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-900 via-slate-900 to-black p-6 flex flex-col justify-between">
                 
                 {/* Background Image if available - Subtle Texture */}
                 {myCard.avatarUrl && (
                   <div className="absolute inset-0 opacity-10 bg-cover bg-center mix-blend-overlay blur-sm" style={{ backgroundImage: `url(${myCard.avatarUrl})` }} />
                 )}

                 {/* Noise Texture */}
                 <div className="absolute inset-0 opacity-20 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay"></div>
                 
                 {/* Abstract Shapes */}
                 <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 blur-[80px] rounded-full translate-x-20 -translate-y-20"></div>

                 {/* Content Top */}
                 <div className="relative flex justify-between items-start">
                   <div className="w-12 h-12 rounded-full border-2 border-emerald-500/30 flex items-center justify-center bg-emerald-500/10 backdrop-blur-md shadow-lg">
                     <Wallet className="w-5 h-5 text-emerald-400" />
                   </div>
                   <div className="text-right">
                     <p className="text-[10px] font-bold tracking-[0.2em] text-emerald-500/80 uppercase">VisionCard</p>
                   </div>
                 </div>

                 {/* Content Bottom */}
                 <div className="relative space-y-1">
                    <h2 className="text-2xl font-bold text-white tracking-tight truncate pr-4">{myCard.fullName}</h2>
                    <p className="text-sm text-emerald-400 font-medium truncate pr-4">{myCard.jobTitle || 'Job Title'}</p>
                    <div className="flex flex-wrap items-center gap-2 pt-2 text-[10px] text-slate-400 font-mono opacity-80">
                      <span className="truncate max-w-[150px]">{myCard.email}</span>
                      {myCard.phoneNumber && (
                        <>
                          <span className="w-1 h-1 rounded-full bg-slate-600"></span>
                          <span>{myCard.phoneNumber}</span>
                        </>
                      )}
                    </div>
                    {myCard.address && (
                       <div className="text-[10px] text-slate-500 font-mono opacity-60 truncate">
                          {myCard.address}
                       </div>
                    )}
                 </div>
              </div>
              
              {/* Glossy Reflection */}
              <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
            </div>

            {/* Original Scanned Card */}
            {myCard.avatarUrl && (
              <div className="w-full max-w-sm mt-6 animate-slide-up-fade" style={{ animationDelay: '100ms' }}>
                 <div className="flex items-center gap-2 mb-3 px-1">
                    <ImageIcon className="w-3 h-3 text-emerald-500" />
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Original Scan</p>
                 </div>
                 <div className="w-full rounded-[20px] overflow-hidden border border-white/10 shadow-2xl relative group bg-black/50">
                    <img 
                      src={myCard.avatarUrl} 
                      alt="Original Scanned Card" 
                      className="w-full h-auto object-cover opacity-90 group-hover:opacity-100 transition-opacity duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
                 </div>
              </div>
            )}

            {/* QR Code Section */}
            <div className="mt-8 p-6 rounded-3xl bg-white/5 border border-white/5 backdrop-blur-md flex flex-col items-center gap-4 w-full max-w-sm shrink-0 animate-slide-up-fade" style={{ animationDelay: '200ms' }}>
               <div className="p-3 bg-white rounded-xl shadow-lg">
                  <QrCode className="w-32 h-32 text-slate-900" />
               </div>
               <p className="text-xs text-slate-400">Scan to save contact</p>
            </div>
          </>
        ) : (
          /* Empty State */
          <div className="w-full max-w-sm mt-8 flex flex-col items-center animate-in zoom-in-95 duration-500">
             <div className="w-full aspect-[1.586/1] rounded-[24px] border-2 border-dashed border-white/10 flex flex-col items-center justify-center gap-4 bg-white/5 backdrop-blur-sm group hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-all cursor-pointer" onClick={onScanCard}>
                <div className="w-16 h-16 rounded-full bg-slate-800/50 flex items-center justify-center border border-white/10 group-hover:scale-110 transition-transform">
                   <ScanLine className="w-7 h-7 text-emerald-400" />
                </div>
                <div className="text-center">
                   <p className="text-lg font-bold text-white">Setup My Card</p>
                   <p className="text-xs text-slate-400 mt-1">Scan your business card</p>
                </div>
             </div>
             
             <div className="mt-8 text-center space-y-2">
               <p className="text-slate-500 text-sm">Or enter details manually</p>
               <button 
                 onClick={onEditCard}
                 className="px-6 py-2 rounded-full bg-white/5 border border-white/10 text-sm font-medium hover:bg-white/10 transition-colors"
               >
                 Create Manually
               </button>
             </div>
          </div>
        )}

        {/* Action Buttons */}
        {hasCard && (
          <div className="flex gap-4 w-full max-w-sm mt-6 shrink-0 animate-slide-up-fade" style={{ animationDelay: '300ms' }}>
             <button className="flex-1 py-4 rounded-2xl bg-emerald-500 text-black font-bold flex items-center justify-center gap-2 hover:bg-emerald-400 transition-colors shadow-[0_0_30px_rgba(16,185,129,0.2)]">
                <Share2 className="w-5 h-5" />
                <span>Share</span>
             </button>
             <button 
                onClick={onEditCard}
                className="flex-1 py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-medium flex items-center justify-center gap-2 hover:bg-white/10 transition-colors"
             >
                <Edit2 className="w-5 h-5" />
                <span>Edit</span>
             </button>
          </div>
        )}

      </div>
    </div>
  );
};