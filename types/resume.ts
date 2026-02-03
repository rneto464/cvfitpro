export interface Resume {
  name: string;
  email: string;
  phone?: string;
  location?: string;
  summary?: string;
  experience: WorkExperience[];
  education: Education[];
  skills: string[];
  languages: Language[];
  certifications?: Certification[];
}

export interface WorkExperience {
  title: string;
  company: string;
  location?: string;
  startDate: string;
  endDate?: string;
  current?: boolean;
  description: string[];
}

export interface Education {
  degree: string;
  institution: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  gpa?: string;
}

export interface Language {
  name: string;
  proficiency: "basic" | "intermediate" | "advanced" | "fluent" | "native";
}

export interface Certification {
  name: string;
  issuer: string;
  date?: string;
  expiryDate?: string;
}

export type SupportedLanguage = "pt-BR" | "en-US" | "es-ES";

export const SUPPORTED_LANGUAGES: Record<
  SupportedLanguage,
  { code: SupportedLanguage; name: string; flag: string }
> = {
  "pt-BR": { code: "pt-BR", name: "Português (Brasil)", flag: "🇧🇷" },
  "en-US": { code: "en-US", name: "English (US)", flag: "🇺🇸" },
  "es-ES": { code: "es-ES", name: "Español", flag: "🇪🇸" },
};
