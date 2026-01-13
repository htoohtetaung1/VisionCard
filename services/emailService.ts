// Mock Email Service to simulate OAuth and Gmail API interactions
// In a real app, this would interact with a backend or Google Identity Services SDK

export interface ScheduledEmail {
  id: string;
  contactId: string;
  contactName: string;
  toEmail: string;
  subject: string;
  body: string;
  scheduledAt: string; // ISO string
  status: 'pending' | 'sent' | 'failed';
}

export interface UserProfile {
  name: string;
  email: string;
  avatarUrl: string;
}

const STORAGE_KEY_EMAILS = 'vision_scheduled_emails';
const STORAGE_KEY_USER = 'vision_email_user';

export const emailService = {
  // Check if user is "logged in"
  getUser: (): UserProfile | null => {
    const stored = localStorage.getItem(STORAGE_KEY_USER);
    return stored ? JSON.parse(stored) : null;
  },

  // Simulate OAuth Login
  login: async (): Promise<UserProfile> => {
    return new Promise((resolve) => {
      // Simulate network delay and popup interaction
      setTimeout(() => {
        const mockUser: UserProfile = {
          name: "Demo User",
          email: "user@example.com",
          avatarUrl: "https://ui-avatars.com/api/?name=Demo+User&background=10b981&color=fff"
        };
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(mockUser));
        resolve(mockUser);
      }, 1500);
    });
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEY_USER);
  },

  // Get all scheduled emails
  getScheduledEmails: (): ScheduledEmail[] => {
    const stored = localStorage.getItem(STORAGE_KEY_EMAILS);
    return stored ? JSON.parse(stored) : [];
  },

  // Schedule an email
  scheduleEmail: (email: Omit<ScheduledEmail, 'id' | 'status'>) => {
    const emails = emailService.getScheduledEmails();
    const newEmail: ScheduledEmail = {
      ...email,
      id: Math.random().toString(36).substr(2, 9),
      status: 'pending'
    };
    emails.push(newEmail);
    localStorage.setItem(STORAGE_KEY_EMAILS, JSON.stringify(emails));
    return newEmail;
  },

  // "Send" emails that are due
  processQueue: (): ScheduledEmail[] => {
    const emails = emailService.getScheduledEmails();
    const now = new Date();
    const sentEmails: ScheduledEmail[] = [];
    const updatedEmails = emails.map(email => {
      if (email.status === 'pending' && new Date(email.scheduledAt) <= now) {
        // Simulate sending
        console.log(`[Email Service] Sending to ${email.toEmail}: ${email.subject}`);
        const sent = { ...email, status: 'sent' as const };
        sentEmails.push(sent);
        return sent;
      }
      return email;
    });

    if (sentEmails.length > 0) {
      localStorage.setItem(STORAGE_KEY_EMAILS, JSON.stringify(updatedEmails));
    }
    
    return sentEmails;
  }
};