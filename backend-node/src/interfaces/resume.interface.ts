export interface Education {
  school: string;
  degree: string;
  status_or_date: string;
}

export interface Experience {
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  description?: string;
  highlights?: string[];
}

export interface ResumeData {
  summary: string;
  education: Education[];
  experience: Experience[];
  skills: string[];
  // Optional fields that might be useful for flexibility
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  github?: string;
  website?: string;
  additional_info?: string[];
}
