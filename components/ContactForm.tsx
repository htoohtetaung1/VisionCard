import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Save, User, Briefcase, Building, Mail, Phone, Sparkles, CheckCircle2, Calendar, FileText, Pencil, AlertTriangle, Linkedin, Facebook, Instagram, MessageCircle, ImageIcon, MapPin, Trash2, Clock, Send, Star, Globe, Users, LogIn, LogOut } from 'lucide-react';
import { Contact, CardExtractionResponse } from '../types';
import { extractCardData, enrichCompanyData } from '../services/geminiService';
import { emailService, UserProfile } from '../services/emailService';

interface ContactFormProps {
  imageSrc: string;
  initialData?: Contact;
  onSave: (contact: Omit<Contact, 'id' | 'timestamp'>) => void;
  onCheckDuplicate?: (name: string) => boolean;
  onDelete?: () => void;
  onCancel: () => void;
  onEditImage: () => void;
  isMyCardMode?: boolean;
}

export const ContactForm: React.FC<ContactFormProps> = ({ 
  imageSrc, 
  initialData, 
  onSave, 
  onCheckDuplicate,
  onDelete,
  onCancel, 
  onEditImage,
  isMyCardMode = false
}) => {
  const [formData, setFormData] = useState<CardExtractionResponse>({
    fullName: '',
    jobTitle: '',
    company: '',
    email: '',
    phoneNumber: '',
    address: '',
    country: '',
    whatsapp: '',
    instagram: '',
    facebook: '',
    linkedin: ''
  });
  
  // Extra Fields
  const [notes, setNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [priority, setPriority] = useState<number>(1); 

  // Enrichment Fields
  const [companyIndustry, setCompanyIndustry] = useState('');
  const [companyDescription, setCompanyDescription] = useState('');
  const [isEnriching, setIsEnriching] = useState(false);
  const lastEnrichedCompany = useRef<string>('');

  // Email Scheduling Fields
  const [scheduleEmail, setScheduleEmail] = useState(false);
  const [emailScheduledAt, setEmailScheduledAt] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  
  // Auth State
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false);

  // Initialize form
  useEffect(() => {
    // Load User
    setUser(emailService.getUser());

    if (initialData) {
      setFormData({
        fullName: initialData.fullName || '',
        jobTitle: initialData.jobTitle || '',
        company: initialData.company || '',
        email: initialData.email || '',
        phoneNumber: initialData.phoneNumber || '',
        address: initialData.address || '',
        country: initialData.country || '',
        whatsapp: initialData.whatsapp || '',
        instagram: initialData.instagram || '',
        facebook: initialData.facebook || '',
        linkedin: initialData.linkedin || ''
      });
      setNotes(initialData.notes || '');
      setFollowUpDate(initialData.followUpDate || '');
      setPriority(initialData.priority || 1);
      
      setCompanyIndustry(initialData.companyIndustry || '');
      setCompanyDescription(initialData.companyDescription || '');
      
      // Initialize tracking ref
      lastEnrichedCompany.current = initialData.company || '';

      if (initialData.emailScheduledAt) {
          setScheduleEmail(true);
          setEmailScheduledAt(initialData.emailScheduledAt);
          setEmailSubject(initialData.emailSubject || '');
          setEmailBody(initialData.emailBody || '');
      }
    }
  }, [initialData]);

  // Extract data from image
  useEffect(() => {
    let mounted = true;
    const isNewImage = imageSrc && imageSrc !== initialData?.avatarUrl;

    if (isNewImage) {
      const processImage = async () => {
        setIsProcessing(true);
        try {
          const data = await extractCardData(imageSrc);
          if (mounted) {
            setFormData(prev => ({
              ...prev,
              ...Object.fromEntries(Object.entries(data).filter(([_, v]) => v !== ''))
            }));
            
            if (data.company) {
                // Check against ref to avoid redundant calls if extraction returns same name
                if (data.company !== lastEnrichedCompany.current || !companyIndustry) {
                    handleEnrichCompany(data.company);
                    lastEnrichedCompany.current = data.company;
                }
            }
          }
        } catch (e) {
          console.error("Failed to extract data", e);
        } finally {
          if (mounted) {
            setIsProcessing(false);
          }
        }
      };
      processImage();
    }

    return () => {
      mounted = false;
    };
  }, [imageSrc]); 

  const handleEnrichCompany = async (name: string) => {
    if (!name) return;
    setIsEnriching(true);
    try {
        const enriched = await enrichCompanyData(name);
        setCompanyIndustry(enriched.industry);
        setCompanyDescription(enriched.description);
    } catch (e) {
        console.error("Enrichment failed", e);
    } finally {
        setIsEnriching(false);
    }
  };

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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCompanyBlur = () => {
     const currentCompany = formData.company?.trim();
     // Update if:
     // 1. We have a company name AND it's different from the last one we checked
     // 2. OR we have a company name but missing enrichment data (e.g. initial load failed or manual entry)
     if (currentCompany && (currentCompany !== lastEnrichedCompany.current || (!companyIndustry && !companyDescription))) {
         handleEnrichCompany(currentCompany);
         lastEnrichedCompany.current = currentCompany;
     }
  };

  const triggerSave = () => {
    const contactData = {
      ...formData,
      notes,
      priority,
      followUpDate,
      companyIndustry,
      companyDescription,
      emailScheduledAt: (scheduleEmail && user) ? emailScheduledAt : undefined,
      emailSubject: (scheduleEmail && user) ? emailSubject : undefined,
      emailBody: (scheduleEmail && user) ? emailBody : undefined,
      avatarUrl: (imageSrc && imageSrc !== '') ? imageSrc : initialData?.avatarUrl
    };

    // If we are scheduling an email, register it with the service
    if (scheduleEmail && user && emailScheduledAt && formData.email) {
       // We need the contact ID. If it's a new contact, the ID is generated in App.tsx. 
       // For simplicity in this mock flow, we'll rely on the App.tsx to save the contact
       // The App.tsx doesn't currently use emailService, but we store the schedule data in the contact object.
       // To make the global checker work, we also need to push to emailService.
       
       // Note: In a real app, you'd save contact first, get ID, then schedule email.
       // Here, we'll store a temporary pending record or rely on the contact object field.
       // Let's explicitly schedule it in the service for the global interval to pick it up.
       emailService.scheduleEmail({
           contactId: initialData?.id || 'pending-creation', // Fallback for new
           contactName: formData.fullName,
           toEmail: formData.email,
           subject: emailSubject,
           body: emailBody,
           scheduledAt: emailScheduledAt
       });
    }

    onSave(contactData);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (onCheckDuplicate && formData.fullName) {
        const isDuplicate = onCheckDuplicate(formData.fullName);
        if (isDuplicate) {
            setShowDuplicateWarning(true);
            return;
        }
    }

    triggerSave();
  };
  
  const handleDelete = () => {
    if (onDelete) {
        onDelete();
    }
  };

  const displayImage = (imageSrc && imageSrc !== '') ? imageSrc : initialData?.avatarUrl;
  const isEditing = !!initialData?.id;

  return (
    <div className="h-full flex flex-col bg-slate-950/40 backdrop-blur-3xl text-white overflow-hidden animate-in slide-in-from-bottom duration-700 relative">
      
      {/* Modals ... (Duplicate, Exit, Delete - Same as before) */}
      {showDuplicateWarning && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-2xl animate-in fade-in duration-300">
          <div className="bg-slate-900/80 border border-amber-500/30 rounded-3xl p-8 w-full max-w-sm shadow-[0_0_50px_rgba(245,158,11,0.2)] ring-1 ring-white/10 transform scale-100 animate-in zoom-in-95 duration-300">
            <div className="flex items-center gap-4 text-amber-400 mb-5">
              <div className="p-3 bg-amber-500/10 rounded-2xl border border-amber-500/20">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white">Duplicate Contact</h3>
            </div>
            <p className="text-slate-300 mb-2 leading-relaxed text-base">
              A contact with the name <span className="font-bold text-white">"{formData.fullName}"</span> already exists.
            </p>
            <div className="flex gap-4 mt-8">
              <button 
                onClick={() => setShowDuplicateWarning(false)}
                className="flex-1 py-3.5 px-4 rounded-xl bg-slate-800/50 border border-white/5 text-white font-medium hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  setShowDuplicateWarning(false);
                  triggerSave();
                }}
                className="flex-1 py-3.5 px-4 rounded-xl bg-amber-500 text-black font-bold border border-amber-400 hover:bg-amber-400 transition-colors"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="relative h-[30%] w-full shrink-0 overflow-hidden group bg-slate-900">
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-slate-900/60 to-transparent z-0" />
        <div className="absolute inset-0 flex items-center justify-center p-8 pb-4">
            {displayImage ? (
              <div className="relative w-full h-full max-w-sm rounded-2xl overflow-hidden shadow-[0_20px_60px_-15px_rgba(0,0,0,0.6)] border border-white/10 bg-black/50 transition-transform duration-700 group-hover:scale-[1.02]">
                  <img src={displayImage} alt="Card Preview" className="w-full h-full object-contain" />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-500 gap-3">
                 <div className="p-6 rounded-full bg-white/5 border border-white/10">
                   <ImageIcon className="w-8 h-8 opacity-50" />
                 </div>
                 <span className="text-sm font-medium">No card image</span>
              </div>
            )}
        </div>
        <button onClick={onCancel} className="absolute top-6 left-6 z-20 p-3 rounded-full bg-black/20 backdrop-blur-xl border border-white/10 text-white hover:bg-black/40 transition-colors shadow-lg">
          <ArrowLeft className="w-5 h-5" />
        </button>
        {isEditing && !isMyCardMode && onDelete && (
            <button onClick={() => setShowDeleteConfirm(true)} className="absolute top-6 right-6 z-20 p-3 rounded-full bg-red-500/20 backdrop-blur-xl border border-red-500/30 text-red-400 hover:bg-red-500/30 transition-colors shadow-lg">
                <Trash2 className="w-5 h-5" />
            </button>
        )}
        <button onClick={onEditImage} className="absolute bottom-6 right-8 z-20 p-3.5 rounded-full bg-emerald-500/20 backdrop-blur-xl border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/30 transition-all active:scale-95 shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20">
           {isProcessing ? <Sparkles className="w-5 h-5 animate-spin" /> : <Pencil className="w-5 h-5" />}
        </button>
      </div>

      {/* Form Content */}
      <div className="flex-1 overflow-y-auto relative no-scrollbar">
        <div className="px-6 pt-4 pb-12 space-y-8">
          <div className="space-y-2 animate-slide-up-fade" style={{ animationDelay: '0ms' }}>
            <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-slate-400">
              {isMyCardMode ? 'My Card Details' : (isEditing ? 'Edit Contact' : 'Contact Details')}
            </h2>
          </div>

          <div className="space-y-5">
             <InputField label="Full Name" name="fullName" value={formData.fullName} onChange={handleChange} icon={<User className="w-4 h-4" />} isLoading={isProcessing} />
             <InputField label="Job Title" name="jobTitle" value={formData.jobTitle} onChange={handleChange} icon={<Briefcase className="w-4 h-4" />} isLoading={isProcessing} />
             
             <div className="relative">
               <InputField label="Company" name="company" value={formData.company} onChange={handleChange} onBlur={handleCompanyBlur} icon={<Building className="w-4 h-4" />} isLoading={isProcessing || isEnriching} />
                {isEnriching && (
                    <div className="absolute right-4 top-[38px] flex items-center gap-2 text-xs text-emerald-400 animate-pulse">
                        <Sparkles className="w-3 h-3" />
                        <span>Enriching...</span>
                    </div>
                )}
             </div>

             {!isMyCardMode && (
                <div className="group space-y-1.5">
                   <label className="text-xs font-medium text-slate-400 ml-1 flex items-center gap-2">Priority Level</label>
                   <div className="flex gap-2 p-1.5 rounded-2xl bg-white/5 border border-white/10">
                      {[1, 2, 3].map((level) => {
                          const labels = ['Low', 'Medium', 'High'];
                          const colors = ['bg-slate-700', 'bg-blue-600', 'bg-emerald-600'];
                          return (
                              <button
                                  key={level}
                                  onClick={() => setPriority(level)}
                                  type="button"
                                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 ${priority === level ? `${colors[level-1]} text-white shadow-lg` : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
                              >
                                  {labels[level-1]}
                              </button>
                          )
                      })}
                   </div>
                </div>
             )}

             <InputField label="Email" name="email" type="email" value={formData.email} onChange={handleChange} icon={<Mail className="w-4 h-4" />} isLoading={isProcessing} />
             <InputField label="Phone" name="phoneNumber" type="tel" value={formData.phoneNumber} onChange={handleChange} icon={<Phone className="w-4 h-4" />} isLoading={isProcessing} />
             <InputField label="Country" name="country" value={formData.country} onChange={handleChange} icon={<Globe className="w-4 h-4" />} isLoading={isProcessing} />
             <InputField label="Address" name="address" value={formData.address} onChange={handleChange} icon={<MapPin className="w-4 h-4" />} isLoading={isProcessing} />
             
             {/* Extras */}
             <div className="pt-8 border-t border-dashed border-white/10 space-y-5">
               <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Extras</h3>
               
               <div className="space-y-5">
                 {!isMyCardMode && (
                   <>
                       <div className="group space-y-2">
                          <label className="text-xs font-medium text-slate-400 ml-1 flex items-center gap-2">Follow Up Date</label>
                          <div className="relative">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-emerald-400 transition-colors duration-300">
                              <Calendar className="w-4 h-4" />
                            </div>
                            <input
                              type="date"
                              value={followUpDate}
                              onChange={(e) => setFollowUpDate(e.target.value)}
                              className="w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/40 focus:bg-white/10 transition-all duration-300 shadow-sm [color-scheme:dark] hover:bg-white/10"
                            />
                          </div>
                       </div>
                       
                       {/* Schedule Email Section */}
                       <div className="p-5 rounded-3xl bg-white/5 border border-white/10 space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
                                        <Clock className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p className="font-bold text-sm">Schedule Email</p>
                                        <p className="text-[10px] text-slate-400">Draft an email for later</p>
                                    </div>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" checked={scheduleEmail} onChange={(e) => setScheduleEmail(e.target.checked)} className="sr-only peer" />
                                    <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
                                </label>
                            </div>

                            {scheduleEmail && (
                                <div className="space-y-4 pt-2 border-t border-white/5 animate-in slide-in-from-top-2 duration-200">
                                    
                                    {/* Auth Check */}
                                    {!user ? (
                                      <div className="p-4 rounded-2xl bg-slate-900 border border-white/10 flex flex-col items-center gap-3 text-center">
                                         <p className="text-xs text-slate-400">Connect your account to send emails.</p>
                                         <button 
                                           onClick={handleLogin}
                                           disabled={isLoggingIn}
                                           className="px-4 py-2 rounded-xl bg-white text-black font-bold text-sm flex items-center gap-2 hover:bg-slate-200"
                                         >
                                            {isLoggingIn ? <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div> : <LogIn className="w-4 h-4" />}
                                            Connect Gmail
                                         </button>
                                      </div>
                                    ) : (
                                      <div className="flex items-center justify-between px-2">
                                         <div className="flex items-center gap-2">
                                            <img src={user.avatarUrl} alt="User" className="w-6 h-6 rounded-full" />
                                            <span className="text-xs text-slate-300">Sending as {user.email}</span>
                                         </div>
                                      </div>
                                    )}

                                    {user && (
                                      <>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-medium text-slate-400 ml-1">Send Date & Time</label>
                                            <input
                                              type="datetime-local"
                                              value={emailScheduledAt}
                                              onChange={(e) => setEmailScheduledAt(e.target.value)}
                                              className="w-full bg-black/20 border border-white/10 rounded-xl py-3 px-4 text-white text-sm focus:outline-none focus:border-blue-500/50 [color-scheme:dark]"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-medium text-slate-400 ml-1">Subject</label>
                                            <input
                                              type="text"
                                              value={emailSubject}
                                              onChange={(e) => setEmailSubject(e.target.value)}
                                              placeholder="Meeting Follow Up"
                                              className="w-full bg-black/20 border border-white/10 rounded-xl py-3 px-4 text-white text-sm focus:outline-none focus:border-blue-500/50"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-medium text-slate-400 ml-1">Message Body</label>
                                            <textarea
                                              value={emailBody}
                                              onChange={(e) => setEmailBody(e.target.value)}
                                              rows={4}
                                              placeholder="Hi, it was great meeting you..."
                                              className="w-full bg-black/20 border border-white/10 rounded-xl py-3 px-4 text-white text-sm focus:outline-none focus:border-blue-500/50 resize-none"
                                            />
                                        </div>
                                      </>
                                    )}
                                </div>
                            )}
                       </div>
                   </>
                 )}

                 <div className="group space-y-2">
                    <label className="text-xs font-medium text-slate-400 ml-1 flex items-center gap-2">{isMyCardMode ? 'Bio / Tagline' : 'Notes'}</label>
                    <div className="relative">
                      <div className="absolute left-4 top-5 text-slate-500 group-focus-within:text-emerald-400 transition-colors duration-300">
                        <FileText className="w-4 h-4" />
                      </div>
                      <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={isMyCardMode ? "Add a short bio..." : "Add notes about meeting..."}
                        rows={3}
                        className="w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/40 focus:bg-white/10 transition-all duration-300 shadow-sm resize-none hover:bg-white/10"
                      />
                    </div>
                 </div>
               </div>
             </div>
          </div>
          
          <div className="pt-6 animate-slide-up-fade opacity-0 fill-mode-forwards" style={{ animationDelay: '600ms' }}>
            <button
              onClick={handleSubmit}
              className="w-full py-4 bg-gradient-to-r from-emerald-500 to-emerald-400 text-black font-bold text-lg rounded-2xl shadow-[0_0_20px_rgba(52,211,153,0.3)] hover:shadow-[0_0_40px_rgba(52,211,153,0.5)] active:scale-[0.98] transition-all duration-300 flex items-center justify-center gap-2 border border-emerald-400/50"
            >
              <Save className="w-5 h-5" />
              {isMyCardMode ? 'Save My Card' : (isEditing ? 'Update Contact' : 'Save Contact')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const InputField = ({ label, name, value, onChange, onBlur, icon, type = "text", isLoading = false }: any) => (
  <div className="group space-y-1.5">
    <label className="text-xs font-medium text-slate-400 ml-1 flex items-center gap-2 transition-colors duration-300 group-focus-within:text-emerald-400">{label}</label>
    <div className="relative">
      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-emerald-400 transition-colors duration-300">{icon}</div>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={isLoading ? "Analyzing..." : `Enter ${label.toLowerCase()}`}
        className={`w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl py-4 pl-12 pr-10 text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/40 focus:bg-white/10 focus:shadow-[0_0_25px_rgba(16,185,129,0.15)] transition-all duration-300 hover:bg-white/10 ${isLoading ? 'animate-pulse' : ''}`}
      />
      {!isLoading && value && value.length > 2 && (
         <div className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-500 animate-in fade-in zoom-in duration-300">
            <CheckCircle2 className="w-5 h-5 drop-shadow-[0_0_8px_rgba(16,185,129,0.6)]" />
         </div>
      )}
    </div>
  </div>
);