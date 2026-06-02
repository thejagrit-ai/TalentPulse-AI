export type UserRole = "candidate" | "recruiter" | "admin";

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  suspended: boolean;
  verifiedRecruiter?: boolean;
  createdAt: string;
}

export interface CandidateProfile {
  id: string;
  userId: string;
  title: string;
  skills: string[];
  experience: {
    company: string;
    role: string;
    location?: string;
    startDate?: string;
    endDate?: string;
    currentRole?: boolean;
    duration: string;
    description: string;
  }[];
  education: {
    institution: string;
    degree: string;
    fieldOfStudy?: string;
    startYear?: string;
    endYear?: string;
    year: string;
    gpa?: string;
  }[];
  portfolioUrl: string;
  resumeUrl: string;
  resumeName: string;
  atsScore: number;
  resumeAnalysis?: {
    fileName: string;
    fileUrl: string;
    fileType: string;
    analyzedAt: string;
    extractedText?: string;
  };
  aiInsights: {
    strengths: string[];
    improvements: string[];
    suggestedRoles: string[];
    skillGaps: string[];
  };
  // NEW INDUSTRY-LEVEL DETAILS
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  avatarUrl?: string;
  bio?: string;
  industry?: string;
  experienceLevel?: string;
  expectedSalary?: string;
  noticePeriod?: string;
  preferredWorkType?: "remote" | "hybrid" | "on-site" | "any";
  skillsList?: {
    name: string;
    category?: string;
    proficiency?: "beginner" | "intermediate" | "expert";
    years?: number;
  }[];
  certifications?: {
    name: string;
    issuer: string;
    issueDate?: string;
    expiryDate?: string;
    credentialId?: string;
  }[];
  projects?: {
    name: string;
    description: string;
    techUsed?: string[];
    link?: string;
    repoLink?: string;
  }[];
  languages?: {
    name: string;
    proficiency?: "basic" | "conversational" | "fluent" | "native";
  }[];
  socialLinks?: {
    linkedin?: string;
    github?: string;
    portfolio?: string;
  };
  resumeHistory?: {
    name: string;
    date: string;
    score: number;
  }[];
  savedJobs?: string[];
  createdAt: string;
}

export interface ResumeAnalysisResult {
  extractedName: string;
  extractedEmail: string;
  extractedPhone: string;
  extractedLocation: string;
  extractedTitle: string;
  extractedSkills: string[];
  extractedExperience: CandidateProfile["experience"];
  extractedEducation: CandidateProfile["education"];
  extractedCertifications: NonNullable<CandidateProfile["certifications"]>;
  extractedProjects: NonNullable<CandidateProfile["projects"]>;
  extractedLanguages: NonNullable<CandidateProfile["languages"]>;
  atsScore: number;
  strengths: string[];
  improvements: string[];
  suggestedRoles: string[];
  skillGaps: string[];
  extractedText: string;
}

export interface JobListing {
  id: string;
  title: string;
  description: string;
  company: string;
  location: string;
  type: "full-time" | "part-time" | "contract";
  commitment: "remote" | "hybrid" | "on-site";
  salaryMin: number;
  salaryMax: number;
  skillsRequired: string[];
  recruiterId: string;
  status: "pending" | "approved" | "rejected" | "paused";
  createdAt: string;
  updatedAt?: string;
}

export interface JobApplication {
  id: string;
  jobId: string;
  candidateId: string;
  status: "applied" | "screening" | "interview" | "offer" | "rejected";
  resumeUrl?: string;
  resumeName?: string;
  atsScore?: number;
  matchScore?: number;
  matchingDetails?: {
    alignment: string;
    goodFits: string[];
    skillDeficiences: string[];
    recommendations: string;
  };
  coverLetter?: string;
  interviewQuestions?: string[];
  notes?: string;
  feedback?: string;
  tags?: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  receiverId: string;
  text: string;
  fileUrl?: string;
  fileName?: string;
  read: boolean;
  createdAt: string;
}

export interface SystemNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: string;
  read: boolean;
  createdAt: string;
}
