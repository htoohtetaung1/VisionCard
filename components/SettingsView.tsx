import React, { useState, useRef } from 'react';
import { Settings, Shield, Info, Trash2, ExternalLink, Check, Download, Upload, FileSpreadsheet, X } from 'lucide-react';
import * as XLSX from 'xlsx';
import { Contact } from '../types';

interface SettingsViewProps {
  contacts: Contact[];
  onClearData: () => void;
  onImportContacts: (newContacts: Contact[]) => void;
}

interface ImportCandidate extends Contact {
  isDuplicate: boolean;
  isSelected: boolean;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ contacts, onClearData, onImportContacts }) => {
  const [confirmClear, setConfirmClear] = useState(false);
  
  // Import State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importCandidates, setImportCandidates] = useState<ImportCandidate[]>([]);

  const handleClearClick = () => {
    if (confirmClear) {
      onClearData();
      setConfirmClear(false);
    } else {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3000); 
    }
  };

  const handleExport = () => {
    const data = contacts.map(c => ({
       "Full Name": c.fullName,
       "Job Title": c.jobTitle,
       "Company": c.company,
       "Company Industry": c.companyIndustry,
       "Company Description": c.companyDescription,
       "Email": c.email,
       "Phone": c.phoneNumber,
       "Address": c.address,
       "Country": c.country,
       "WhatsApp": c.whatsapp,
       "Instagram": c.instagram,
       "Facebook": c.facebook,
       "LinkedIn": c.linkedin,
       "Avatar URL": c.avatarUrl,
       "Notes": c.notes,
       "Follow Up Date": c.followUpDate,
       "Priority": c.priority,
       "Email Scheduled At": c.emailScheduledAt,
       "Email Subject": c.emailSubject,
       "Email Body": c.emailBody,
       "Created At": new Date(c.timestamp).toISOString()
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Contacts");
    XLSX.writeFile(wb, "visioncard_contacts.xlsx");
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
     const file = e.target.files?.[0];
     if (!file) return;

     const reader = new FileReader();
     reader.onload = (evt) => {
        const bstr = evt.target?.result;
        try {
            const wb = XLSX.read(bstr, { type: 'binary' });
            const wsname = wb.SheetNames[0];
            const ws = wb.Sheets[wsname];
            const data = XLSX.utils.sheet_to_json(ws);

            // Process Data
            const candidates: ImportCandidate[] = data.map((row: any) => {
                const fullName = row["Full Name"] || row["fullName"] || "Unknown";
                const isDuplicate = contacts.some(c => c.fullName.trim().toLowerCase() === fullName.trim().toLowerCase());
                
                return {
                    id: Math.random().toString(36).substr(2, 9),
                    fullName: fullName,
                    jobTitle: row["Job Title"] || row["jobTitle"] || "",
                    company: row["Company"] || row["company"] || "",
                    companyIndustry: row["Company Industry"] || row["companyIndustry"] || "",
                    companyDescription: row["Company Description"] || row["companyDescription"] || "",
                    email: row["Email"] || row["email"] || "",
                    phoneNumber: row["Phone"] || row["phoneNumber"] || "",
                    address: row["Address"] || row["address"] || "",
                    country: row["Country"] || row["country"] || "",
                    whatsapp: row["WhatsApp"] || row["whatsapp"] || "",
                    instagram: row["Instagram"] || row["instagram"] || "",
                    facebook: row["Facebook"] || row["facebook"] || "",
                    linkedin: row["LinkedIn"] || row["linkedin"] || "",
                    avatarUrl: row["Avatar URL"] || row["avatarUrl"] || "",
                    notes: row["Notes"] || row["notes"] || "",
                    followUpDate: row["Follow Up Date"] || row["followUpDate"] || "",
                    priority: Number(row["Priority"] || row["priority"] || 1),
                    emailScheduledAt: row["Email Scheduled At"] || row["emailScheduledAt"] || "",
                    emailSubject: row["Email Subject"] || row["emailSubject"] || "",
                    emailBody: row["Email Body"] || row["emailBody"] || "",
                    timestamp: row["Created At"] ? new Date(row["Created At"]).getTime() : Date.now(),
                    isDuplicate: isDuplicate,
                    isSelected: !isDuplicate // Auto-select new, uncheck duplicates
                };
            });

            setImportCandidates(candidates);
            setShowImportModal(true);
        } catch (error) {
            console.error("Error parsing file", error);
            alert("Failed to parse the file. Please ensure it is a valid Excel file.");
        }
        if (fileInputRef.current) fileInputRef.current.value = ''; // Reset input
     };
     reader.readAsBinaryString(file);
  };

  const toggleCandidateSelection = (id: string) => {
     setImportCandidates(prev => prev.map(c => 
        c.id === id ? { ...c, isSelected: !c.isSelected } : c
     ));
  };

  const confirmImport = () => {
      const toImport = importCandidates.filter(c => c.isSelected).map(({ isDuplicate, isSelected, ...contact }) => contact);
      onImportContacts(toImport);
      setShowImportModal(false);
      setImportCandidates([]);
  };

  return (
    <div className="h-full flex flex-col pt-4 relative">
      
      {/* Import Modal */}
      {showImportModal && (
         <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-xl flex flex-col animate-in fade-in duration-300">
            <div className="p-6 border-b border-white/10 bg-slate-900 flex items-center justify-between shrink-0">
               <div>
                  <h2 className="text-xl font-bold text-white">Import Contacts</h2>
                  <p className="text-xs text-slate-400">Select contacts to add to your list</p>
               </div>
               <button onClick={() => setShowImportModal(false)} className="p-2 bg-white/5 rounded-full hover:bg-white/10">
                  <X className="w-5 h-5 text-slate-400" />
               </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
               {importCandidates.length === 0 ? (
                   <p className="text-center text-slate-500 py-10">No valid contacts found in file.</p>
               ) : (
                   importCandidates.map((candidate) => (
                       <div 
                         key={candidate.id}
                         onClick={() => toggleCandidateSelection(candidate.id)}
                         className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${candidate.isSelected ? 'bg-emerald-500/10 border-emerald-500/50' : 'bg-white/5 border-white/10 opacity-60'}`}
                       >
                          <div className="flex items-center gap-4">
                             <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${candidate.isSelected ? 'bg-emerald-500 border-emerald-500' : 'border-slate-500'}`}>
                                 {candidate.isSelected && <Check className="w-3.5 h-3.5 text-black stroke-[3px]" />}
                             </div>
                             <div>
                                <h4 className="font-bold text-sm text-white">{candidate.fullName}</h4>
                                <p className="text-xs text-slate-400">{candidate.company || 'No Company'}</p>
                             </div>
                          </div>
                          {candidate.isDuplicate && (
                             <span className="text-[10px] font-bold px-2 py-1 rounded bg-amber-500/20 text-amber-400 border border-amber-500/20">
                                Duplicate
                             </span>
                          )}
                          {!candidate.isDuplicate && (
                             <span className="text-[10px] font-bold px-2 py-1 rounded bg-blue-500/20 text-blue-400 border border-blue-500/20">
                                New
                             </span>
                          )}
                       </div>
                   ))
               )}
            </div>

            <div className="p-6 border-t border-white/10 bg-slate-900 shrink-0">
               <button 
                 onClick={confirmImport}
                 disabled={!importCandidates.some(c => c.isSelected)}
                 className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold rounded-2xl transition-colors shadow-lg shadow-emerald-500/20"
               >
                 Import Selected ({importCandidates.filter(c => c.isSelected).length})
               </button>
            </div>
         </div>
      )}

      <div className="p-6 pb-4">
        <h1 className="text-3xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-br from-white to-slate-400">Settings</h1>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-32 space-y-8 no-scrollbar">
        
        {/* Data Management */}
        <section className="space-y-3">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Data Management</h2>
          
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden shadow-lg shadow-black/10">
             
             {/* Export */}
             <button 
                onClick={handleExport}
                className="w-full p-4 flex items-center justify-between border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer group text-left"
             >
                <div className="flex items-center gap-3">
                   <div className="p-2.5 bg-blue-500/10 rounded-xl text-blue-400 group-hover:bg-blue-500/20 transition-colors">
                     <Download className="w-5 h-5" />
                   </div>
                   <div>
                      <span className="font-medium text-slate-200 block">Export to Excel</span>
                      <span className="text-xs text-slate-500">Download your contact list</span>
                   </div>
                </div>
                <FileSpreadsheet className="w-4 h-4 text-slate-600 group-hover:text-blue-400" />
             </button>

             {/* Import */}
             <div className="relative">
                <input 
                  type="file" 
                  accept=".xlsx, .xls" 
                  ref={fileInputRef}
                  className="hidden"
                  onChange={handleFileSelect}
                />
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full p-4 flex items-center justify-between border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer group text-left"
                >
                    <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400 group-hover:bg-emerald-500/20 transition-colors">
                        <Upload className="w-5 h-5" />
                    </div>
                    <div>
                        <span className="font-medium text-slate-200 block">Import from Excel</span>
                        <span className="text-xs text-slate-500">Add contacts from file</span>
                    </div>
                    </div>
                    <FileSpreadsheet className="w-4 h-4 text-slate-600 group-hover:text-emerald-400" />
                </button>
             </div>

             {/* Clear Data */}
             <button 
                onClick={handleClearClick}
                className={`w-full p-4 flex items-center gap-3 transition-colors text-left group ${confirmClear ? 'bg-red-500/20' : 'hover:bg-red-500/5'}`}
             >
                <div className={`p-2.5 rounded-xl border transition-all ${confirmClear ? 'bg-red-500 text-white border-red-500' : 'bg-red-500/10 border-red-500/10 text-red-400 group-hover:border-red-500/20 group-hover:bg-red-500/20'}`}>
                  {confirmClear ? <Check className="w-5 h-5" /> : <Trash2 className="w-5 h-5" />}
                </div>
                <div className="flex flex-col">
                  <span className={`font-medium ${confirmClear ? 'text-white' : 'text-red-400'}`}>
                    {confirmClear ? 'Tap again to confirm' : 'Clear All Contacts'}
                  </span>
                  {!confirmClear && <span className="text-xs text-slate-500">Permanently delete all data</span>}
                </div>
             </button>
          </div>
        </section>

        {/* Account / General Section */}
        <section className="space-y-3">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">General</h2>
          <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden shadow-lg shadow-black/10">
             <div className="p-4 flex items-center justify-between border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer group">
                <div className="flex items-center gap-3">
                   <div className="p-2.5 bg-slate-800/50 rounded-xl text-slate-400 group-hover:text-emerald-400 group-hover:bg-emerald-500/10 transition-colors">
                     <Shield className="w-5 h-5" />
                   </div>
                   <span className="font-medium text-slate-200">Privacy & Security</span>
                </div>
                <ExternalLink className="w-4 h-4 text-slate-600 group-hover:text-emerald-400/50" />
             </div>
             <div className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer group">
                <div className="flex items-center gap-3">
                   <div className="p-2.5 bg-slate-800/50 rounded-xl text-slate-400 group-hover:text-emerald-400 group-hover:bg-emerald-500/10 transition-colors">
                     <Info className="w-5 h-5" />
                   </div>
                   <span className="font-medium text-slate-200">About VisionCard</span>
                </div>
                <span className="text-xs text-emerald-400/80 bg-emerald-500/10 px-2 py-1 rounded-full border border-emerald-500/20">v1.1.0</span>
             </div>
          </div>
        </section>

        {/* Footer */}
        <div className="pt-8 flex flex-col items-center gap-4 opacity-50">
           <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center border border-white/10">
              <Settings className="w-6 h-6 text-slate-500" />
           </div>
           <div className="text-center">
             <p className="text-xs font-bold text-slate-400">VisionCard AI</p>
             <p className="text-[9px] uppercase tracking-widest text-slate-600 mt-0.5">Local Storage Only</p>
           </div>
        </div>

      </div>
    </div>
  );
};