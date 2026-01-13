import React, { useState, useMemo } from 'react';
import { Search, Phone, User, Bell, Calendar, ChevronRight, Filter, SortDesc, Briefcase, Globe, Building, Factory } from 'lucide-react';
import { Contact } from '../types';

interface ContactListProps {
  contacts: Contact[];
  onSelectContact: (contact: Contact) => void;
}

type SortOption = 'priority' | 'name' | 'role';

export const ContactList: React.FC<ContactListProps> = ({ contacts, onSelectContact }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  
  // Sort and Filter States
  const [sortOption, setSortOption] = useState<SortOption>('priority');
  const [filterCountry, setFilterCountry] = useState<string>('');
  const [filterCompany, setFilterCompany] = useState<string>('');
  const [filterIndustry, setFilterIndustry] = useState<string>(''); // New Industry Filter
  const [isCLevelOnly, setIsCLevelOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Helper to determine Role Rank
  const getRoleRank = (title: string): number => {
      const t = title.toLowerCase();
      if (t.includes('chief') || t.includes('ceo') || t.includes('cto') || t.includes('cfo') || t.includes('president') || t.includes('founder') || t.includes('owner')) return 4; // C-Level
      if (t.includes('vp') || t.includes('vice president')) return 3;
      if (t.includes('director') || t.includes('head')) return 2;
      if (t.includes('manager') || t.includes('lead')) return 1;
      return 0;
  };

  // Get unique lists for filter dropdowns
  const uniqueCountries = useMemo(() => {
     const countries = contacts.map(c => c.country).filter(Boolean) as string[];
     return Array.from(new Set(countries)).sort();
  }, [contacts]);

  const uniqueCompanies = useMemo(() => {
     const companies = contacts.map(c => c.company).filter(Boolean) as string[];
     return Array.from(new Set(companies)).sort();
  }, [contacts]);

  const uniqueIndustries = useMemo(() => {
     const industries = contacts.map(c => c.companyIndustry).filter(Boolean) as string[];
     return Array.from(new Set(industries)).sort();
  }, [contacts]);

  // Derived Data: Pending Follow Ups
  const pendingFollowUps = useMemo(() => contacts
    .filter(c => c.followUpDate)
    .sort((a, b) => new Date(a.followUpDate!).getTime() - new Date(b.followUpDate!).getTime()), [contacts]);

  // Derived Data: Filtered & Sorted Contacts
  const filteredAndSortedContacts = useMemo(() => {
      let result = contacts;

      // 1. Filter by Search
      if (searchTerm) {
          const lowerTerm = searchTerm.toLowerCase();
          result = result.filter(contact =>
            contact.fullName.toLowerCase().includes(lowerTerm) ||
            contact.company.toLowerCase().includes(lowerTerm) ||
            contact.jobTitle.toLowerCase().includes(lowerTerm)
          );
      }

      // 2. Filter by Country
      if (filterCountry) {
          result = result.filter(c => c.country === filterCountry);
      }

      // 3. Filter by Company
      if (filterCompany) {
          result = result.filter(c => c.company === filterCompany);
      }

      // 4. Filter by Industry
      if (filterIndustry) {
          result = result.filter(c => c.companyIndustry === filterIndustry);
      }

      // 5. Filter by C-Level
      if (isCLevelOnly) {
          result = result.filter(c => getRoleRank(c.jobTitle) === 4);
      }

      // 6. Sort
      result = [...result].sort((a, b) => {
          if (sortOption === 'priority') {
             // Default to Low (1) if undefined
             const pA = a.priority || 1;
             const pB = b.priority || 1;
             return pB - pA; // Descending Priority
          } else if (sortOption === 'role') {
              return getRoleRank(b.jobTitle) - getRoleRank(a.jobTitle);
          } else {
              // Name
              return a.fullName.localeCompare(b.fullName);
          }
      });

      return result;
  }, [contacts, searchTerm, filterCountry, filterCompany, filterIndustry, isCLevelOnly, sortOption]);

  const activeFiltersCount = (filterCountry ? 1 : 0) + (filterCompany ? 1 : 0) + (filterIndustry ? 1 : 0) + (isCLevelOnly ? 1 : 0);

  return (
    <div className="h-full flex flex-col pt-8 relative">
      {/* Header Row with Notifications */}
      <div className="px-8 pb-4 animate-slide-up-fade flex items-center justify-between z-20" style={{ animationDelay: '0ms' }}>
        <h1 className="text-4xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-br from-white via-slate-200 to-slate-500 drop-shadow-sm">
          Contacts
        </h1>

        <button 
          onClick={() => setShowNotifications(!showNotifications)}
          className="relative p-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all active:scale-95 group"
        >
          <Bell className={`w-6 h-6 text-slate-400 group-hover:text-emerald-400 transition-colors ${pendingFollowUps.length > 0 ? 'group-hover:rotate-12' : ''}`} />
          
          {pendingFollowUps.length > 0 && (
            <span className="absolute top-2.5 right-3 w-2.5 h-2.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 border border-black"></span>
            </span>
          )}
        </button>
      </div>

      {/* Notifications Dropdown */}
      {showNotifications && (
        <>
          <div className="fixed inset-0 z-40 bg-black/10 backdrop-blur-[1px]" onClick={() => setShowNotifications(false)} />
          <div className="absolute top-24 right-6 z-50 w-80 bg-[#0A0A0A]/95 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-[0_20px_50px_-10px_rgba(0,0,0,0.7)] animate-in zoom-in-95 slide-in-from-top-4 duration-200 overflow-hidden ring-1 ring-white/10">
             
             {/* Dropdown Header */}
             <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/5">
                <h3 className="font-bold text-white flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-emerald-400" />
                  Follow Ups
                </h3>
                <span className="text-[10px] font-bold text-slate-900 bg-emerald-500 px-2 py-0.5 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.4)]">
                  {pendingFollowUps.length} Pending
                </span>
             </div>
             
             {/* Dropdown List */}
             <div className="max-h-[50vh] overflow-y-auto no-scrollbar">
                {pendingFollowUps.length === 0 ? (
                  <div className="p-8 text-center flex flex-col items-center justify-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">
                        <Bell className="w-5 h-5 text-slate-600" />
                    </div>
                    <p className="text-slate-500 text-xs">No pending follow-ups</p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/5">
                    {pendingFollowUps.map(contact => {
                      const date = new Date(contact.followUpDate!);
                      const now = new Date();
                      now.setHours(0,0,0,0);
                      // Adjust date timezone for comparison logic roughly
                      const compareDate = new Date(date);
                      compareDate.setHours(compareDate.getHours() + compareDate.getTimezoneOffset()/60);

                      const isOverdue = date < now;
                      const isToday = date.toDateString() === now.toDateString();
                      
                      return (
                        <button 
                          key={contact.id} 
                          onClick={() => {
                            onSelectContact(contact);
                            setShowNotifications(false);
                          }}
                          className="w-full p-4 hover:bg-white/5 transition-colors cursor-pointer flex items-center gap-3 group text-left"
                        >
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 border border-white/5 shadow-inner ${
                            isOverdue ? 'bg-red-500/10 text-red-400' : 
                            (isToday ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800/50 text-slate-400')
                          }`}>
                             {contact.fullName.charAt(0)}
                          </div>
                          <div className="flex-1 min-w-0">
                             <p className="text-sm font-bold text-slate-200 truncate group-hover:text-emerald-400 transition-colors">
                               {contact.fullName}
                             </p>
                             <div className="flex items-center gap-2 mt-0.5">
                               <p className={`text-[10px] font-medium uppercase tracking-wider ${
                                 isOverdue ? 'text-red-400' : (isToday ? 'text-emerald-400' : 'text-slate-500')
                               }`}>
                                 {isToday ? 'Today' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                               </p>
                               {isOverdue && <span className="text-[9px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-400">Overdue</span>}
                             </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-700 group-hover:text-white transition-colors" />
                        </button>
                      );
                    })}
                  </div>
                )}
             </div>
          </div>
        </>
      )}

      {/* Search Bar */}
      <div className="px-6 pt-4 pb-2 animate-slide-up-fade" style={{ animationDelay: '100ms' }}>
        <div className="relative group z-10">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4 group-focus-within:text-emerald-400 transition-colors duration-300" />
            <input 
              type="text" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search contacts..." 
              className="w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/30 focus:bg-white/10 transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.1)] focus:shadow-[0_0_20px_rgba(16,185,129,0.1)]"
            />
        </div>
      </div>

      {/* Sort & Filter Bar */}
      <div className="px-6 py-2 flex items-center gap-3 overflow-x-auto no-scrollbar animate-slide-up-fade" style={{ animationDelay: '150ms' }}>
         <button 
           onClick={() => setShowFilters(!showFilters)}
           className={`p-2 rounded-xl border flex items-center gap-2 text-xs font-bold transition-all whitespace-nowrap ${showFilters || activeFiltersCount > 0 ? 'bg-white/10 border-emerald-500/50 text-white' : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'}`}
         >
            <Filter className="w-3.5 h-3.5" />
            <span>Filter {activeFiltersCount > 0 && `(${activeFiltersCount})`}</span>
         </button>

         <div className="h-6 w-[1px] bg-white/10 mx-1 shrink-0"></div>

         <div className="flex p-1 bg-white/5 rounded-xl border border-white/5">
            {[
                { id: 'priority', label: 'Priority' },
                { id: 'name', label: 'Name' },
                { id: 'role', label: 'Role' }
            ].map((opt) => (
                <button
                   key={opt.id}
                   onClick={() => setSortOption(opt.id as SortOption)}
                   className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all ${sortOption === opt.id ? 'bg-white/10 text-emerald-400 shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
                >
                   {opt.label}
                </button>
            ))}
         </div>
      </div>

      {/* Expandable Filter Panel */}
      {showFilters && (
          <div className="px-6 py-4 mx-6 mb-4 mt-2 bg-white/5 border border-white/10 rounded-2xl animate-in slide-in-from-top-4 duration-300 space-y-4">
             <div className="space-y-2">
                 <label className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-2">
                    <Factory className="w-3 h-3" /> Industry
                 </label>
                 <select 
                   value={filterIndustry} 
                   onChange={(e) => setFilterIndustry(e.target.value)}
                   className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50"
                 >
                    <option value="">All Industries</option>
                    {uniqueIndustries.map(i => <option key={i} value={i}>{i}</option>)}
                 </select>
             </div>

             <div className="space-y-2">
                 <label className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-2">
                    <Globe className="w-3 h-3" /> Country
                 </label>
                 <select 
                   value={filterCountry} 
                   onChange={(e) => setFilterCountry(e.target.value)}
                   className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50"
                 >
                    <option value="">All Countries</option>
                    {uniqueCountries.map(c => <option key={c} value={c}>{c}</option>)}
                 </select>
             </div>

             <div className="space-y-2">
                 <label className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-2">
                    <Building className="w-3 h-3" /> Company
                 </label>
                 <select 
                   value={filterCompany} 
                   onChange={(e) => setFilterCompany(e.target.value)}
                   className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50"
                 >
                    <option value="">All Companies</option>
                    {uniqueCompanies.map(c => <option key={c} value={c}>{c}</option>)}
                 </select>
             </div>

             <div className="flex items-center justify-between pt-1">
                 <label className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-2">
                    <Briefcase className="w-3 h-3" /> C-Level Only
                 </label>
                 <div 
                   onClick={() => setIsCLevelOnly(!isCLevelOnly)}
                   className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors ${isCLevelOnly ? 'bg-emerald-500' : 'bg-slate-700'}`}
                 >
                    <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${isCLevelOnly ? 'translate-x-5' : 'translate-x-0'}`} />
                 </div>
             </div>
             
             {activeFiltersCount > 0 && (
                 <button 
                   onClick={() => { setFilterCountry(''); setFilterCompany(''); setFilterIndustry(''); setIsCLevelOnly(false); }}
                   className="w-full py-2 text-xs text-red-400 hover:bg-red-500/10 rounded-xl transition-colors"
                 >
                    Clear Filters
                 </button>
             )}
          </div>
      )}

      <div className="flex-1 overflow-y-auto px-6 pb-36 space-y-4 no-scrollbar">
        {filteredAndSortedContacts.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-500 animate-slide-up-fade" style={{ animationDelay: '200ms' }}>
            <div className="w-24 h-24 bg-gradient-to-tr from-white/5 to-transparent rounded-full flex items-center justify-center mb-6 border border-white/5 shadow-inner">
              <User className="w-10 h-10 opacity-30" />
            </div>
            <p className="font-medium text-lg text-slate-400">No contacts found</p>
            {searchTerm || activeFiltersCount > 0 ? (
                <p className="text-sm mt-2 opacity-60">Adjust filters to see results</p>
            ) : (
                <p className="text-sm mt-2 opacity-60">Tap Scan to add one</p>
            )}
          </div>
        ) : (
          filteredAndSortedContacts.map((contact, index) => {
             const priority = contact.priority || 1;
             const priorityColor = priority === 3 ? 'bg-emerald-500' : (priority === 2 ? 'bg-blue-500' : 'bg-slate-700');

             return (
                <div 
                  key={contact.id} 
                  onClick={() => onSelectContact(contact)}
                  className="group relative bg-white/5 backdrop-blur-md border border-white/5 hover:border-white/20 rounded-3xl p-4 flex gap-5 items-center transition-all duration-500 hover:bg-white/10 hover:scale-[1.02] cursor-pointer shadow-[0_4px_20px_rgba(0,0,0,0.1)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.2)] animate-slide-up-fade opacity-0 fill-mode-forwards"
                  style={{ animationDelay: `${200 + index * 50}ms` }}
                >
                  <div className="w-14 h-14 rounded-2xl overflow-hidden bg-gradient-to-br from-slate-700 to-slate-900 shrink-0 border border-white/10 shadow-inner relative">
                    {contact.avatarUrl ? (
                      <img src={contact.avatarUrl} alt={contact.fullName} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold text-xl">
                        {contact.fullName.charAt(0)}
                      </div>
                    )}
                    {/* Priority Dot */}
                    {priority > 1 && (
                        <div className={`absolute bottom-0 right-0 w-3 h-3 ${priorityColor} rounded-tl-lg`} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 py-1">
                    <h3 className="font-semibold text-white truncate text-lg group-hover:text-emerald-300 transition-colors duration-300">{contact.fullName}</h3>
                    <p className="text-sm text-slate-400 truncate mt-0.5">{contact.jobTitle}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                       <p className="text-xs text-slate-500 truncate max-w-[100px]">{contact.company}</p>
                       {contact.country && (
                           <span className="text-[10px] px-1.5 py-0.5 bg-white/5 rounded text-slate-400 truncate max-w-[80px]">
                               {contact.country}
                           </span>
                       )}
                    </div>
                  </div>
                  
                  <div className="flex flex-col gap-2 items-end">
                     {/* Show mini notification dot on card if it has a pending follow up */}
                     {contact.followUpDate && (
                        <div className="p-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20" title="Follow up set">
                            <Calendar className="w-3 h-3 text-emerald-400" />
                        </div>
                     )}
                     {contact.phoneNumber && (
                       <div 
                         className="p-2.5 bg-white/5 rounded-full text-slate-400 border border-white/5 group-hover:border-emerald-500/30 group-hover:bg-emerald-500/10 group-hover:text-emerald-400 transition-all duration-300 shadow-sm" 
                       >
                          <Phone className="w-4 h-4" />
                       </div>
                     )}
                  </div>
                </div>
             );
          })
        )}
      </div>
    </div>
  );
};