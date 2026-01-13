import React, { useState, useEffect, useRef } from 'react';
import { CameraView } from './components/CameraView';
import { ContactForm } from './components/ContactForm';
import { ContactList } from './components/ContactList';
import { ContactDetail } from './components/ContactDetail';
import { SettingsView } from './components/SettingsView';
import { BottomNav } from './components/BottomNav';
import { CropView } from './components/CropView';
import { MyCardView } from './components/MyCardView';
import { Contact, ViewState, DetectedRect } from './types';
import { CheckCircle2, Send } from 'lucide-react';
import { emailService } from './services/emailService';

// Simple UUID generator fallback
const generateId = () => Math.random().toString(36).substr(2, 9);

declare global {
  interface Window {
    cv: any;
  }
}

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>('MY_CARD');
  
  // State for images
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [detectedCrop, setDetectedCrop] = useState<DetectedRect | undefined>(undefined);
  
  // UX States
  const [showContactAdded, setShowContactAdded] = useState(false);
  const [showEmailSentNotification, setShowEmailSentNotification] = useState<{to: string, time: string} | null>(null);

  const [cvReady, setCvReady] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Initialize contacts from local storage
  const [contacts, setContacts] = useState<Contact[]>(() => {
    try {
      const saved = localStorage.getItem('vision_contacts');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Failed to load contacts", e);
      return [];
    }
  });

  // Initialize My Card from local storage
  const [myCard, setMyCard] = useState<Contact | null>(() => {
    try {
      const saved = localStorage.getItem('vision_my_card');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      console.error("Failed to load my card", e);
      return null;
    }
  });

  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [isMyCardMode, setIsMyCardMode] = useState(false);

  // Check for OpenCV
  useEffect(() => {
    const checkCv = setInterval(() => {
      if (window.cv && window.cv.Mat) {
        setCvReady(true);
        clearInterval(checkCv);
      }
    }, 500);
    return () => clearInterval(checkCv);
  }, []);

  // Email Scheduling Checker
  useEffect(() => {
    const checkEmails = () => {
        const sent = emailService.processQueue();
        if (sent.length > 0) {
            // Just show notification for the first one for simplicity in UI
            const lastSent = sent[sent.length - 1];
            setShowEmailSentNotification({
                to: lastSent.contactName,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            });
            setTimeout(() => setShowEmailSentNotification(null), 4000);
            
            // Optional: Request system notification
            if (Notification.permission === 'granted') {
                new Notification('Email Sent', {
                    body: `Scheduled email to ${lastSent.contactName} has been sent.`,
                    icon: '/vite.svg'
                });
            }
        }
    };

    const interval = setInterval(checkEmails, 10000); // Check every 10 seconds for demo purposes
    return () => clearInterval(interval);
  }, []);

  // Notification Logic
  useEffect(() => {
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
    const checkFollowUps = () => {
      const now = new Date();
      if (now.getHours() === 9 && now.getMinutes() === 0) {
        const todayStr = now.toISOString().split('T')[0];
        const dueContacts = contacts.filter(c => c.followUpDate === todayStr);
        if (dueContacts.length > 0 && Notification.permission === 'granted') {
             new Notification("Follow Up Reminder", {
               body: `You have ${dueContacts.length} follow-ups due today.`,
               icon: '/vite.svg' 
             });
        }
      }
    };
    const interval = setInterval(checkFollowUps, 60000); 
    return () => clearInterval(interval);
  }, [contacts]);

  // Persist contacts whenever they change with Error Handling (Quota Exceeded)
  useEffect(() => {
    try {
      localStorage.setItem('vision_contacts', JSON.stringify(contacts));
    } catch (e: any) {
      console.error("Storage failed", e);
      if (e.name === 'QuotaExceededError' || e.code === 22) {
         alert("Storage full! Some images might not be saved.");
         const strippedContacts = contacts.map(c => ({...c, avatarUrl: ''}));
         try {
            localStorage.setItem('vision_contacts', JSON.stringify(strippedContacts));
         } catch(e2) {
            console.error("Critical storage failure", e2);
         }
      }
    }
  }, [contacts]);

  // Persist My Card whenever it changes
  useEffect(() => {
    try {
      if (myCard) {
        localStorage.setItem('vision_my_card', JSON.stringify(myCard));
      } else {
        localStorage.removeItem('vision_my_card');
      }
    } catch (e: any) {
       console.error("My Card storage failed", e);
       if ((e.name === 'QuotaExceededError' || e.code === 22) && myCard) {
          const strippedCard = { ...myCard, avatarUrl: '' };
          localStorage.setItem('vision_my_card', JSON.stringify(strippedCard));
       }
    }
  }, [myCard]);

  const processOpenCV = async (dataUrl: string): Promise<DetectedRect | undefined> => {
      if (!cvReady || !window.cv) return undefined;

      return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
              try {
                  const cv = window.cv;
                  const src = cv.imread(img);
                  const gray = new cv.Mat();
                  const blur = new cv.Mat();
                  const edges = new cv.Mat();
                  const dilated = new cv.Mat();
                  const contours = new cv.MatVector();
                  const hierarchy = new cv.Mat();
                  const poly = new cv.Mat();

                  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY, 0);
                  cv.GaussianBlur(gray, blur, new cv.Size(5, 5), 0, 0, cv.BORDER_DEFAULT);
                  cv.Canny(blur, edges, 75, 200);

                  const M = cv.Mat.ones(3, 3, cv.CV_8U);
                  cv.dilate(edges, dilated, M, new cv.Point(-1, -1), 1, cv.BORDER_CONSTANT, cv.morphologyDefaultBorderValue());
                  cv.findContours(dilated, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

                  let maxArea = 0;
                  let largestRect = undefined;

                  for (let i = 0; i < contours.size(); ++i) {
                      let cnt = contours.get(i);
                      let area = cv.contourArea(cnt);
                      
                      if (area > (src.cols * src.rows * 0.05)) { 
                          let peri = cv.arcLength(cnt, true);
                          cv.approxPolyDP(cnt, poly, 0.02 * peri, true);
                          if (poly.rows === 4 && cv.isContourConvex(poly)) {
                              if (area > maxArea) {
                                  maxArea = area;
                                  const rect = cv.boundingRect(poly);
                                  largestRect = {
                                      x: (rect.x / src.cols) * 100,
                                      y: (rect.y / src.rows) * 100,
                                      width: (rect.width / src.cols) * 100,
                                      height: (rect.height / src.rows) * 100
                                  };
                              }
                          }
                      }
                  }

                  src.delete(); gray.delete(); blur.delete(); 
                  edges.delete(); dilated.delete(); M.delete();
                  contours.delete(); hierarchy.delete(); poly.delete();

                  resolve(largestRect);
              } catch (e) {
                  console.error("CV Process Error", e);
                  resolve(undefined);
              }
          };
          img.src = dataUrl;
      });
  };

  const handleCapture = async (imageData: string) => {
    setIsAnalyzing(true);
    setOriginalImage(imageData);
    setSelectedContact(null); 
    const rect = await processOpenCV(imageData);
    setDetectedCrop(rect); 
    setIsAnalyzing(false);
    setCurrentView('CROP');
  };

  const handleCropConfirm = (croppedImageData: string) => {
    setProcessedImage(croppedImageData);
    setCurrentView('FORM');
  };

  const handleRetake = () => {
    setOriginalImage(null);
    setProcessedImage(null);
    setDetectedCrop(undefined);
    setCurrentView('CAMERA');
  };
  
  const handleBackToCrop = () => {
    if (originalImage) {
      setCurrentView('CROP');
    } else {
      setCurrentView('CAMERA');
    }
  };

  const handleCheckDuplicate = (name: string): boolean => {
    if (isMyCardMode) return false;
    const normalizedName = name.trim().toLowerCase();
    return contacts.some(c => 
      c.fullName.trim().toLowerCase() === normalizedName && 
      c.id !== selectedContact?.id
    );
  };

  const handleSaveContact = (contactData: Omit<Contact, 'id' | 'timestamp'>) => {
    if (isMyCardMode) {
      const updatedCard: Contact = {
        ...contactData,
        id: myCard?.id || generateId(),
        timestamp: myCard?.timestamp || Date.now(),
      };
      setMyCard(updatedCard);
      setCurrentView('MY_CARD');
    } else {
      if (selectedContact) {
         const updatedContact: Contact = {
            ...selectedContact,
            ...contactData,
         };
         setContacts(prev => prev.map(c => c.id === updatedContact.id ? updatedContact : c));
         setSelectedContact(updatedContact);
         setCurrentView('CONTACT_DETAIL');
      } else {
         const newId = generateId();
         const newContact: Contact = {
           ...contactData,
           id: newId,
           timestamp: Date.now(),
         };

         // If we had a pending scheduled email, update it with the real contact ID
         // (Handled implicitly by emailService in this simplified flow, but 
         // strictly speaking we should update 'pending-creation' ID to newId in emailService)
         
         setContacts(prev => [...prev, newContact]);
         setCurrentView('LIST');
         
         setShowContactAdded(true);
         setTimeout(() => setShowContactAdded(false), 2500);
      }
    }
    
    setOriginalImage(null);
    setProcessedImage(null);
    setDetectedCrop(undefined);
    setIsMyCardMode(false);
  };

  const handleDeleteContact = () => {
    if (selectedContact && !isMyCardMode) {
      setContacts(prev => prev.filter(c => c.id !== selectedContact.id));
      setSelectedContact(null);
      setCurrentView('LIST');
    }
  };

  const handleSelectContact = (contact: Contact) => {
    setSelectedContact(contact);
    setCurrentView('CONTACT_DETAIL');
  };
  
  const handleEditContact = () => {
    if (selectedContact) {
        setIsMyCardMode(false);
        setProcessedImage(selectedContact.avatarUrl || null);
        setCurrentView('FORM');
    }
  };

  const handleBackFromDetail = () => {
    setSelectedContact(null);
    setCurrentView('LIST');
  };
  
  const handleScanMyCard = () => {
    setIsMyCardMode(true);
    setSelectedContact(null);
    setOriginalImage(null);
    setProcessedImage(null);
    setCurrentView('CAMERA');
  };

  const handleEditMyCard = () => {
    setIsMyCardMode(true);
    if (myCard?.avatarUrl) {
       setProcessedImage(myCard.avatarUrl);
    }
    setCurrentView('FORM');
  };

  const handleClearData = () => {
    setContacts([]);
    setMyCard(null);
    localStorage.removeItem('vision_contacts');
    localStorage.removeItem('vision_my_card');
  };

  const handleNavClick = (view: ViewState) => {
    if (view === 'CAMERA') {
      setIsMyCardMode(false);
      setSelectedContact(null);
    }
    setCurrentView(view);
  };

  const showNav = currentView !== 'FORM' && currentView !== 'CONTACT_DETAIL' && currentView !== 'CROP';

  return (
    <div className="w-full h-screen bg-[#050505] overflow-hidden font-sans text-slate-200 flex flex-col relative selection:bg-emerald-500/30">
      
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-20%] w-[80%] h-[80%] bg-emerald-900/20 blur-[150px] rounded-full animate-float opacity-60" />
        <div className="absolute bottom-[-10%] right-[-20%] w-[80%] h-[80%] bg-blue-900/10 blur-[150px] rounded-full animate-float-delayed opacity-50" />
        <div className="absolute top-[40%] left-[30%] w-[40%] h-[40%] bg-indigo-900/10 blur-[120px] rounded-full animate-breathe" />
      </div>
      
      {/* Contact Added Animation */}
      {showContactAdded && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center pb-24 pointer-events-none">
            <div className="bg-slate-900/90 backdrop-blur-xl border border-emerald-500/30 text-white px-6 py-4 rounded-3xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] flex items-center gap-4 animate-in slide-in-from-bottom-10 fade-in duration-500">
                <div className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center text-black shadow-lg shadow-emerald-500/20">
                    <CheckCircle2 className="w-6 h-6 stroke-[3px]" />
                </div>
                <div>
                    <h3 className="font-bold text-lg leading-tight">Contact Added</h3>
                    <p className="text-slate-400 text-xs">Successfully saved to your list.</p>
                </div>
            </div>
        </div>
      )}

      {/* Email Sent Animation */}
      {showEmailSentNotification && (
        <div className="fixed top-8 left-0 right-0 z-[80] flex justify-center pointer-events-none">
            <div className="bg-slate-900/95 backdrop-blur-xl border border-blue-500/30 text-white px-6 py-3 rounded-full shadow-2xl flex items-center gap-4 animate-in slide-in-from-top-10 fade-in duration-500 max-w-[90%]">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                    <Send className="w-4 h-4" />
                </div>
                <div>
                    <h3 className="font-bold text-sm leading-tight">Email Sent to {showEmailSentNotification.to}</h3>
                    <p className="text-slate-400 text-[10px]">{showEmailSentNotification.time}</p>
                </div>
            </div>
        </div>
      )}

      {/* Analyzing Overlay */}
      {isAnalyzing && (
        <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-200">
           <div className="flex flex-col items-center gap-4">
             <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
             <p className="text-emerald-400 font-bold tracking-widest text-sm uppercase">Detecting Card...</p>
           </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-md mx-auto relative z-10 flex flex-col h-full overflow-hidden">
        
        <div className="flex-1 relative overflow-hidden flex flex-col">
          {currentView === 'MY_CARD' && (
            <MyCardView 
              myCard={myCard}
              onOpenSettings={() => setCurrentView('SETTINGS')} 
              onScanCard={handleScanMyCard}
              onEditCard={handleEditMyCard}
            />
          )}

          {currentView === 'CAMERA' && (
            <CameraView 
              onCapture={handleCapture} 
            />
          )}

          {currentView === 'CROP' && originalImage && (
            <CropView 
              imageSrc={originalImage}
              initialCrop={detectedCrop}
              onConfirm={handleCropConfirm}
              onCancel={handleRetake}
            />
          )}

          {currentView === 'FORM' && (
            <ContactForm 
              imageSrc={processedImage || ''}
              initialData={isMyCardMode ? (myCard || undefined) : (selectedContact || undefined)}
              onSave={handleSaveContact}
              onCheckDuplicate={handleCheckDuplicate}
              onDelete={handleDeleteContact}
              onCancel={() => {
                setProcessedImage(null);
                if (selectedContact && !isMyCardMode) {
                    setCurrentView('CONTACT_DETAIL');
                } else {
                    setCurrentView(isMyCardMode ? 'MY_CARD' : 'CAMERA');
                }
                setIsMyCardMode(false);
              }}
              onEditImage={handleBackToCrop}
              isMyCardMode={isMyCardMode}
            />
          )}

          {currentView === 'LIST' && (
            <ContactList 
              contacts={contacts} 
              onSelectContact={handleSelectContact}
            />
          )}

          {currentView === 'CONTACT_DETAIL' && selectedContact && (
            <ContactDetail 
              contact={selectedContact}
              onBack={handleBackFromDetail}
              onEdit={handleEditContact}
            />
          )}

          {currentView === 'SETTINGS' && (
            <SettingsView 
              contacts={contacts}
              onClearData={handleClearData} 
              onImportContacts={(newContacts) => {
                 setContacts(prev => [...prev, ...newContacts]);
                 setCurrentView('LIST');
                 setShowContactAdded(true);
                 setTimeout(() => setShowContactAdded(false), 2500);
              }}
            />
          )}
        </div>

        {showNav && (
          <div className="absolute bottom-0 left-0 right-0 px-4 pointer-events-none z-50 flex justify-center pb-2">
            <div className="pointer-events-auto w-auto">
              <BottomNav 
                currentView={currentView} 
                onNavigate={handleNavClick} 
              />
            </div>
          </div>
        )}

      </main>
    </div>
  );
};

export default App;