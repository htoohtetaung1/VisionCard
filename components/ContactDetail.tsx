import React, { useState } from 'react';
import { ArrowLeft, User, Mail, Phone, Calendar, Clock, MessageCircle, Linkedin, Instagram, Facebook, Edit2, Send, MapPin, Briefcase, Building, ChevronDown, Info, Globe, ChevronRight, X, LogIn } from 'lucide-react';
import { Contact } from '../types';
import { emailService, UserProfile } from '../services/emailService';

interface ContactDetailProps {
  contact: Contact;
  onBack: () => void;
  onEdit: () => void;
}

export const ContactDetail: React.FC<ContactDetailProps> = ({ contact, onBack, onEdit }) => {
  const [isCompanyExpanded, setIsCompanyExpanded] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(emailService.getUser());
  
  // Email Modal State
  const [emailScheduledAt, setEmailScheduledAt] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const loggedInUser = await emailService.login();
      setUser(loggedInUser);
    } catch (e) {
      console.error("Login failed", e);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleScheduleSubmit = () => {
    if (!user || !contact.email) return;
    
    emailService.scheduleEmail({
        contactId: contact.id,
        contactName: contact.fullName,
        toEmail: contact.email,
        subject: emailSubject,
        body: emailBody,
        scheduledAt: emailScheduledAt
    });

    // Close modal and clear fields
    setShowEmailModal(false);
    setEmailSubject('');
    setEmailBody('');
    setEmailScheduledAt('');
    
    // In a real app we would update the contact's internal state here too,
    // but the App global listener will pick up the sent email notification eventually.
    // To show immediate feedback we could trigger a toast, but keeping it simple for now.
    alert("Email scheduled successfully!");
  };

  return (
    <div className="h-full flex flex-col bg-slate-950/40 backdrop-blur-3xl text-white overflow-hidden animate-in slide-in-from-right duration-500 relative">
      
      {/* Schedule Email Modal */}
      {showEmailModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl animate-in fade-in duration-300">
             <div className="bg-slate-900 border border-white/10 rounded-3xl p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95">
                 <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold flex items-center gap-2">
                        <Clock className="w-5 h-5 text-blue-400" />
                        Schedule Email
                    </h3>
                    <button onClick={() => setShowEmailModal(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                        <X className="w-5 h-5 text-slate-400" />
                    </button>
                 </div>

                 {!user ? (
                      <div className="flex flex-col items-center gap-4 py-8">
                          <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center">
                              <Mail className="w-8 h-8 text-blue-400" />
                          </div>
                          <p className="text-center text-slate-400 text-sm">Sign in with Google to schedule emails to {contact.fullName.split(' ')[0]}.</p>
                          <button 
                             onClick={handleLogin}
                             disabled={isLoggingIn}
                             className="w-full py-3 rounded-xl bg-white text-black font-bold flex items-center justify-center gap-2 hover:bg-slate-200"
                           >
                              {isLoggingIn ? <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div> : <LogIn className="w-4 h-4" />}
                              Connect Gmail
                           </button>
                      </div>
                 ) : (
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 p-3 bg-white/5 rounded-xl border border-white/5">
                             <img src={user.avatarUrl} className="w-6 h-6 rounded-full" />
                             <span className="text-xs text-slate-300">From: {user.email}</span>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-400 ml-1">Time</label>
                            <input
                              type="datetime-local"
                              value={emailScheduledAt}
                              onChange={(e) => setEmailScheduledAt(e.target.value)}
                              className="w-full bg-black/40 border border-white/10 rounded-xl py-3 px-4 text-white text-sm focus:outline-none focus:border-blue-500/50 [color-scheme:dark]"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-400 ml-1">Subject</label>
                            <input
                              type="text"
                              value={emailSubject}
                              onChange={(e) => setEmailSubject(e.target.value)}
                              placeholder="Follow Up"
                              className="w-full bg-black/40 border border-white/10 rounded-xl py-3 px-4 text-white text-sm focus:outline-none focus:border-blue-500/50"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-400 ml-1">Message</label>
                            <textarea
                              value={emailBody}
                              onChange={(e) => setEmailBody(e.target.value)}
                              rows={4}
                              className="w-full bg-black/40 border border-white/10 rounded-xl py-3 px-4 text-white text-sm focus:outline-none focus:border-blue-500/50 resize-none"
                            />
                        </div>

                        <button
                          onClick={handleScheduleSubmit}
                          disabled={!emailScheduledAt || !emailSubject || !emailBody}
                          className="w-full py-3 bg-blue-500 hover:bg-blue-400 text-white font-bold rounded-xl mt-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            Schedule Send
                        </button>
                    </div>
                 )}
             </div>
        </div>
      )}

      {/* Header / Image Section */}
      <div className="relative h-[42%] w-full shrink-0 overflow-hidden group">
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-40 blur-3xl scale-125 saturate-150 animate-breathe"
          style={{ backgroundImage: contact.avatarUrl ? `url(${contact.avatarUrl})` : 'none' }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-950/10 to-slate-950" />
        
        <div className="absolute inset-0 flex items-center justify-center p-8 pb-12">
           {contact.avatarUrl ? (
             <div className="relative w-full h-full max-w-sm rounded-3xl overflow-hidden shadow-[0_30px_60px_-12px_rgba(0,0,0,0.7)] border border-white/10 bg-black/40 backdrop-blur-md transition-transform duration-700 group-hover:scale-[1.02] group-hover:-translate-y-2">
               <img src={contact.avatarUrl} alt="Business Card" className="w-full h-full object-contain" />
             </div>
           ) : (
             <div className="w-36 h-36 rounded-full bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-xl shadow-2xl">
               <User className="w-16 h-16 text-slate-500" />
             </div>
           )}
        </div>
        
        <button onClick={onBack} className="absolute top-6 left-6 z-20 p-3 rounded-full bg-black/20 backdrop-blur-xl border border-white/10 text-white hover:bg-black/40 transition-colors shadow-lg">
          <ArrowLeft className="w-5 h-5" />
        </button>

        <button onClick={onEdit} className="absolute top-6 right-6 z-20 p-3 rounded-full bg-black/20 backdrop-blur-xl border border-white/10 text-white hover:bg-black/40 transition-colors shadow-lg">
          <Edit2 className="w-5 h-5" />
        </button>
      </div>

      {/* Details Section */}
      <div className="flex-1 overflow-y-auto relative no-scrollbar -mt-6">
        <div className="p-8 space-y-8 pb-12">
          
          <div className="space-y-4 relative z-10 animate-slide-up-fade" style={{ animationDelay: '0ms' }}>
            <div>
              <h1 className="text-4xl font-bold text-white leading-tight drop-shadow-xl tracking-tight mb-3">
                {contact.fullName || "Unnamed Contact"}
              </h1>
              <div className="flex flex-col gap-2">
                  {contact.jobTitle && (
                    <div className="flex items-center gap-2.5 text-emerald-400 font-medium text-xl drop-shadow-md">
                      <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 shrink-0"><Briefcase className="w-4 h-4" /></div>
                      <span>{contact.jobTitle}</span>
                    </div>
                  )}
                  {contact.company && (
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2.5 text-slate-400 font-medium text-lg">
                           <div className="p-1.5 rounded-lg bg-white/5 border border-white/10 shrink-0"><Building className="w-4 h-4" /></div>
                           <span>{contact.company}</span>
                           {(contact.companyIndustry || contact.companyDescription) && (
                                <button onClick={(e) => { e.stopPropagation(); setIsCompanyExpanded(!isCompanyExpanded); }} className={`ml-1 p-1.5 rounded-full transition-all duration-300 ${isCompanyExpanded ? 'bg-emerald-500/20 text-emerald-400 rotate-180' : 'hover:bg-white/10 text-slate-500 hover:text-emerald-400'}`}>
                                    <Info className="w-4 h-4" />
                                </button>
                           )}
                        </div>
                        {isCompanyExpanded && (contact.companyIndustry || contact.companyDescription) && (
                            <div className="ml-9 mt-1 p-3 rounded-xl bg-black/60 border border-white/10 backdrop-blur-md text-sm text-slate-300 animate-in slide-in-from-top-2 duration-300 shadow-xl">
                                 {contact.companyIndustry && (<div className="flex items-center gap-2 mb-2"><Globe className="w-3 h-3 text-emerald-500" /><span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">{contact.companyIndustry}</span></div>)}
                                 {contact.companyDescription && (<p className="leading-relaxed text-xs opacity-90 border-l-2 border-white/10 pl-2">{contact.companyDescription}</p>)}
                            </div>
                        )}
                    </div>
                  )}
              </div>
            </div>

            {/* Quick Actions Row */}
            <div className="flex items-center gap-3 overflow-x-auto pb-2 no-scrollbar">
              {contact.email && (
                 <>
                    <ActionButton icon={<Mail className="w-5 h-5" />} label="Email" onClick={() => window.location.href = `mailto:${contact.email}`} active primary />
                    <ActionButton icon={<Clock className="w-5 h-5" />} label="Schedule" onClick={() => setShowEmailModal(true)} active />
                 </>
              )}
              {contact.phoneNumber && <ActionButton icon={<Phone className="w-5 h-5" />} label="Call" onClick={() => window.location.href = `tel:${contact.phoneNumber}`} active primary />}
              {contact.whatsapp && <ActionButton icon={<MessageCircle className="w-5 h-5" />} label="WhatsApp" onClick={() => window.open(`https://wa.me/${contact.whatsapp?.replace(/[^0-9]/g, '')}`, '_blank')} active />}
              {contact.facebook && <ActionButton icon={<Facebook className="w-5 h-5" />} label="Facebook" onClick={() => window.open(contact.facebook?.startsWith('http') ? contact.facebook : `https://facebook.com/${contact.facebook}`, '_blank')} active />}
              {contact.linkedin && <ActionButton icon={<Linkedin className="w-5 h-5" />} label="LinkedIn" onClick={() => window.open(contact.linkedin?.startsWith('http') ? contact.linkedin : `https://linkedin.com/in/${contact.linkedin}`, '_blank')} active />}
            </div>
          </div>

          <div className="space-y-4">
             {contact.emailScheduledAt && (
               <div className="animate-slide-up-fade opacity-0 fill-mode-forwards" style={{ animationDelay: '75ms' }}>
                 <div className="p-4 rounded-3xl bg-blue-500/10 border border-blue-500/20 flex items-start gap-4">
                    <div className="p-2 bg-blue-500/20 rounded-xl text-blue-400 mt-1"><Send className="w-4 h-4" /></div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-blue-400 mb-0.5">Scheduled Email</p>
                      <p className="font-bold text-white text-sm">{contact.emailSubject}</p>
                      <p className="text-xs text-slate-400 mt-1">{new Date(contact.emailScheduledAt).toLocaleString()}</p>
                    </div>
                 </div>
               </div>
             )}

             {contact.followUpDate && (
               <div className="animate-slide-up-fade opacity-0 fill-mode-forwards" style={{ animationDelay: '100ms' }}>
                 <div className="p-4 rounded-3xl bg-gradient-to-r from-emerald-500/10 to-transparent border border-emerald-500/20 flex items-center gap-5 text-emerald-300 mb-6 shadow-sm">
                   <div className="p-2.5 bg-emerald-500/20 rounded-2xl"><Clock className="w-6 h-6" /></div>
                   <div><p className="text-[10px] font-bold uppercase tracking-wider text-emerald-500">Follow Up</p><p className="font-medium text-lg">{new Date(contact.followUpDate).toLocaleDateString()}</p></div>
                 </div>
               </div>
             )}

             <div className="animate-slide-up-fade opacity-0 fill-mode-forwards" style={{ animationDelay: '150ms' }}><DetailRow label="Email" value={contact.email} icon={<Mail className="w-4 h-4" />} /></div>
             <div className="animate-slide-up-fade opacity-0 fill-mode-forwards" style={{ animationDelay: '200ms' }}><DetailRow label="Phone" value={contact.phoneNumber} icon={<Phone className="w-4 h-4" />} /></div>
             {contact.instagram && <div className="animate-slide-up-fade opacity-0 fill-mode-forwards" style={{ animationDelay: '250ms' }}><DetailRow label="Instagram" value={contact.instagram} icon={<Instagram className="w-4 h-4" />} isLink href={contact.instagram?.startsWith('http') ? contact.instagram : `https://instagram.com/${contact.instagram?.replace('@', '')}`} /></div>}
             <div className="animate-slide-up-fade opacity-0 fill-mode-forwards" style={{ animationDelay: '300ms' }}><DetailRow label="Address" value={contact.address} icon={<MapPin className="w-4 h-4" />} isLink href={`https://maps.google.com/?q=${encodeURIComponent(contact.address || '')}`} /></div>
             {contact.notes && <div className="pt-6 animate-slide-up-fade opacity-0 fill-mode-forwards" style={{ animationDelay: '350ms' }}><h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 ml-1">Notes</h3><div className="p-6 rounded-3xl bg-white/5 border border-white/5 backdrop-blur-xl text-slate-300 text-sm whitespace-pre-wrap leading-relaxed shadow-sm hover:bg-white/10 transition-colors">{contact.notes}</div></div>}
          </div>

          <div className="pt-10 border-t border-white/5 flex justify-center animate-slide-up-fade opacity-0 fill-mode-forwards" style={{ animationDelay: '400ms' }}>
            <div className="flex items-center gap-2 text-xs text-slate-500 bg-white/5 px-4 py-1.5 rounded-full border border-white/5 backdrop-blur-md">
              <Calendar className="w-3 h-3" />
              <span>Added on {new Date(contact.timestamp).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ActionButton = ({ icon, label, onClick, active, primary }: any) => {
    if (!active) return null;
    return (
        <button 
            onClick={onClick}
            className={`flex flex-col items-center justify-center gap-2 min-w-[80px] p-3 rounded-2xl transition-all duration-300 active:scale-95 ${primary ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20 hover:bg-emerald-400' : 'bg-white/5 border border-white/10 text-white hover:bg-white/10'}`}
        >
            <div className={`${primary ? 'text-black' : 'text-slate-300'}`}>{icon}</div>
            <span className={`text-[10px] font-bold ${primary ? 'text-black' : 'text-slate-400'}`}>{label}</span>
        </button>
    )
}

const DetailRow = ({ label, value, icon, isLink, href }: any) => {
  if (!value) return null;
  const Content = (
    <div className="flex items-center gap-5 p-5 rounded-3xl bg-white/5 border border-white/5 backdrop-blur-xl hover:bg-white/10 transition-all duration-300 cursor-default w-full group shadow-[0_4px_20px_rgba(0,0,0,0.1)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.15)] hover:scale-[1.01]">
      <div className="p-3 bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl text-slate-400 group-hover:text-emerald-400 group-hover:from-emerald-900/30 group-hover:to-emerald-900/10 transition-colors border border-white/5 shadow-inner">{icon}</div>
      <div className="flex-1 min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">{label}</p><p className="text-white font-medium truncate text-lg">{value}</p></div>
    </div>
  );
  if (isLink) return <a href={href} target="_blank" rel="noopener noreferrer" className="block active:scale-[0.98] transition-transform">{Content}</a>;
  return Content;
};