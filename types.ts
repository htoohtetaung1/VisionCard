export interface Contact {
  id: string;
  fullName: string;
  jobTitle: string;
  company: string;
  email: string;
  phoneNumber: string;
  address?: string;
  country?: string; // New field for filtering
  whatsapp?: string;
  instagram?: string;
  facebook?: string;
  linkedin?: string;
  avatarUrl?: string; // The captured card image
  notes?: string;
  followUpDate?: string;
  priority?: number; // 1 (Low), 2 (Medium), 3 (High)
  timestamp: number;
  
  // Enriched Data
  companyIndustry?: string;
  companyDescription?: string;

  // Scheduled Email
  emailScheduledAt?: string; // ISO String
  emailSubject?: string;
  emailBody?: string;
}

export type ViewState = 'CAMERA' | 'CROP' | 'FORM' | 'LIST' | 'SETTINGS' | 'CONTACT_DETAIL' | 'MY_CARD';

export interface CardExtractionResponse {
  fullName: string;
  jobTitle: string;
  company: string;
  email: string;
  phoneNumber: string;
  address?: string;
  country?: string;
  whatsapp?: string;
  instagram?: string;
  facebook?: string;
  linkedin?: string;
}

export interface DetectedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}