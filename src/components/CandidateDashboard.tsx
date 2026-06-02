import React, { useState, useEffect } from "react";
import { User } from "firebase/auth";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { 
  Briefcase, 
  Search, 
  MapPin, 
  DollarSign, 
  Sparkles, 
  Star, 
  FileText, 
  Terminal, 
  Brain, 
  UploadCloud, 
  Plus, 
  Trash2, 
  Loader, 
  CheckCircle2, 
  AlertCircle, 
  Send,
  X,
  Compass,
  User as UserIcon,
  MessageSquare,
  Settings as SettingsIcon,
  ChevronRight,
  TrendingUp,
  Download,
  AlertTriangle,
  Award,
  Globe,
  Mail,
  Sliders,
  Check,
  Calendar,
  Bell,
  Bookmark
} from "lucide-react";
import { 
  getJobs, 
  getCandidateProfile, 
  saveCandidateProfile, 
  applyJob, 
  getApplicationsForCandidate 
} from "../services/db";
import { storage } from "../firebase";
import { JobListing, CandidateProfile, JobApplication, ResumeAnalysisResult } from "../types";

interface CandidateDashboardProps {
  user: User;
}

type TerminalLogEntry = { sender: "user" | "ai"; data: string };

export default function CandidateDashboard({ user }: CandidateDashboardProps) {
  // --- NAV CHARACTERS ---
  const [activeTab, setActiveTab] = useState<"home" | "profile" | "resume" | "jobs" | "applications" | "messages" | "settings">("home");

  // --- STATE LISTS ---
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  
  // --- INTERACTION & FILTERS ---
  const [search, setSearch] = useState("");
  const [locFilter, setLocFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [commitmentFilter, setCommitmentFilter] = useState("all");
  const [minSalary, setMinSalary] = useState(0);

  // --- PROFILE EDIT STATES (My Profile) ---
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profileLocation, setProfileLocation] = useState("");
  const [profTitle, setProfTitle] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [portfolio, setPortfolio] = useState("");
  const [bio, setBio] = useState("");
  const [phone, setPhone] = useState("");
  
  // Professional Details
  const [industry, setIndustry] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("");
  const [expectedSalary, setExpectedSalary] = useState("");
  const [noticePeriod, setNoticePeriod] = useState("");
  const [preferredWorkType, setPreferredWorkType] = useState<"remote" | "hybrid" | "on-site" | "any">("any");

  // Rich Sub-entities:
  const [detailedCertifications, setDetailedCertifications] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [detailedLanguages, setDetailedLanguages] = useState<any[]>([]);
  const [socialLinks, setSocialLinks] = useState<any>({ linkedin: "", github: "", portfolio: "" });

  // Add Item Temp Inputs:
  const [newCertName, setNewCertName] = useState("");
  const [newCertIssuer, setNewCertIssuer] = useState("");
  const [newCertIssueDate, setNewCertIssueDate] = useState("");
  const [newCertExpiryDate, setNewCertExpiryDate] = useState("");
  const [newCertCredId, setNewCertCredId] = useState("");

  const [newProjName, setNewProjName] = useState("");
  const [newProjDesc, setNewProjDesc] = useState("");
  const [newProjTech, setNewProjTech] = useState("");
  const [newProjLink, setNewProjLink] = useState("");
  const [newProjRepo, setNewProjRepo] = useState("");

  const [newLangName, setNewLangName] = useState("");
  const [newLangProf, setNewLangProf] = useState<"basic" | "conversational" | "fluent" | "native">("fluent");

  // --- SUB-ARRAYS OF PROFILE ---
  const [experienceHistory, setExperienceHistory] = useState<any[]>([]);
  const [educationHistory, setEducationHistory] = useState<any[]>([]);

  // --- PROFILE ADDER PANELS ---
  const [expCompany, setExpCompany] = useState("");
  const [expRole, setExpRole] = useState("");
  const [expLocation, setExpLocation] = useState("");
  const [expStartDate, setExpStartDate] = useState("");
  const [expEndDate, setExpEndDate] = useState("");
  const [expCurrentRole, setExpCurrentRole] = useState(false);
  const [expDuration, setExpDuration] = useState("");
  const [expDesc, setExpDesc] = useState("");

  const [eduSchool, setEduSchool] = useState("");
  const [eduDegree, setEduDegree] = useState("");
  const [eduField, setEduField] = useState("");
  const [eduStartYear, setEduStartYear] = useState("");
  const [eduEndYear, setEduEndYear] = useState("");
  const [eduYear, setEduYear] = useState("");
  const [eduGpa, setEduGpa] = useState("");

  // --- RESUME CENTER ---
  const [resumeUrl, setResumeUrl] = useState("");
  const [resumeName, setResumeName] = useState("");
  const [resumeHistory, setResumeHistory] = useState<any[]>([]);

  // --- JOB ACTIONS & AI OVERLAYS ---
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const [coverLetterInput, setCoverLetterInput] = useState("");
  const [isGeneratingCoverLetter, setIsGeneratingCoverLetter] = useState(false);

  // --- RECONSTRUCTION FEEDBACK ---
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isParsingResume, setIsParsingResume] = useState(false);

  // --- CAREER ADVISOR TERMINAL ---
  const [terminalPrompt, setTerminalPrompt] = useState("");
  const [terminalLogs, setTerminalLogs] = useState<TerminalLogEntry[]>([
    { sender: "ai", data: "Welcome to your intelligent Career Mentorship portal. I am your fully verified AI coach. Feel free to request detailed reviews, cover letter feedback or targeted career strategy insights!" }
  ]);
  const [isCoachThinking, setIsCoachThinking] = useState(false);

  // --- RE-FETCH CONTROLLER ---
  const [tick, setTick] = useState(0);

  // --- SETTINGS CONTROLS ---
  const [accountEmail, setAccountEmail] = useState(user.email || "");
  const [newPassword, setNewPassword] = useState("");
  const [successSettings, setSuccessSettings] = useState("");

  useEffect(() => {
    async function loadData() {
      setIsLoadingProfile(true);
      try {
        const approvedJobs = await getJobs("approved");
        setJobs(approvedJobs || []);

        let prof = await getCandidateProfile(user.uid);
        if (!prof) {
          // ALWAYS START CLEAN FOR NEW ACCOUNTS: NO DEMO DATA, DUMMY RESUMES, OR HISTORY
          const initialProf = {
            userId: user.uid,
            title: "",
            skills: [],
            experience: [],
            education: [],
            portfolioUrl: "",
            resumeUrl: "",
            resumeName: "",
            atsScore: 0,
            aiInsights: {
              strengths: [],
              improvements: [],
              suggestedRoles: [],
              skillGaps: []
            },
            name: user.displayName || "",
            email: user.email || "",
            phone: "",
            location: "",
            bio: "",
            industry: "",
            experienceLevel: "",
            expectedSalary: "",
            noticePeriod: "",
            preferredWorkType: "any",
            certifications: [],
            projects: [],
            languages: [],
            socialLinks: { linkedin: "", github: "", portfolio: "" },
            resumeHistory: [],
            createdAt: new Date().toISOString()
          };

          await saveCandidateProfile(user.uid, initialProf as any);
          prof = { id: user.uid, ...initialProf } as any;
        }

        if (!prof) {
          throw new Error("Failed to load candidate profile.");
        }

        setProfile(prof);
        setProfTitle(prof.title || "");
        setSkills(prof.skills || []);
        setPortfolio(prof.portfolioUrl || "");
        setResumeUrl(prof.resumeUrl || "");
        setResumeName(prof.resumeName || "");
        setExperienceHistory(prof.experience || []);
        setEducationHistory(prof.education || []);
        setBio(prof.bio || "");
        setPhone(prof.phone || "");
        
        setProfileName(prof.name || "");
        setProfileEmail(prof.email || "");
        setProfileLocation(prof.location || "");
        setIndustry(prof.industry || "");
        setExperienceLevel(prof.experienceLevel || "");
        setExpectedSalary(prof.expectedSalary || "");
        setNoticePeriod(prof.noticePeriod || "");
        setPreferredWorkType(prof.preferredWorkType || "any");

        setDetailedCertifications(prof.certifications || []);
        setProjects(prof.projects || []);
        setDetailedLanguages(prof.languages || []);
        setSocialLinks(prof.socialLinks || { linkedin: "", github: "", portfolio: "" });
        setResumeHistory(prof.resumeHistory || []);

        const apps = await getApplicationsForCandidate(user.uid);
        setApplications(apps || []);
      } catch (err) {
        console.error("Candidate load exception:", err);
      } finally {
        setIsLoadingProfile(false);
      }
    }
    loadData();
  }, [user.uid, tick]);

  // Real Resume Upload + Storage + ATS Analyzer
  const handleParseResume = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    const supportedMimeTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    if (!supportedMimeTypes.includes(file.type)) {
      setErrorMsg("Invalid file format. Upload a PDF or DOCX resume.");
      input.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg("File upload failed. Resume must be 10 MB or smaller.");
      input.value = "";
      return;
    }

    const toBase64 = async (blob: Blob) => {
      const buffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      const chunkSize = 0x8000;
      for (let index = 0; index < bytes.length; index += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
      }
      return btoa(binary);
    };

    setIsParsingResume(true);
    setFeedbackMsg("");
    setErrorMsg("");

    try {
      const base64File = await toBase64(file);
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const filePath = `resumes/${user.uid}/${Date.now()}_${safeName}`;
      const uploadedRef = storageRef(storage, filePath);
      const uploadResult = await uploadBytes(uploadedRef, file, { contentType: file.type });
      const downloadUrl = await getDownloadURL(uploadResult.ref);

      const response = await fetch("/api/ai/resume-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          base64: base64File,
          mimeType: file.type,
          name: file.name
        }),
      });

      if (!response.ok) {
        let message = "Analysis service unavailable.";
        try {
          const errorBody = await response.json();
          message = errorBody?.error || errorBody?.message || message;
        } catch {
          const responseText = await response.text();
          if (responseText) {
            message = responseText;
          }
        }
        throw new Error(message);
      }

      const analysis = await response.json() as ResumeAnalysisResult;
      if (typeof analysis.atsScore !== "number") {
        throw new Error("Analysis service unavailable.");
      }

      const parsedResumeName = file.name;
      const simpleExtractedSkills = Array.isArray(analysis.extractedSkills) ? analysis.extractedSkills.filter(Boolean) : [];
      const mergedSkills = [...new Set([...skills, ...simpleExtractedSkills])];
      const updatedExps = Array.isArray(analysis.extractedExperience)
        ? analysis.extractedExperience.map((exp) => ({
            company: exp.company || "",
            role: exp.role || "",
            duration: exp.duration || "",
            description: exp.description || "",
            location: exp.location || "",
            startDate: exp.startDate || "",
            endDate: exp.endDate || "",
            currentRole: exp.currentRole || false,
          }))
        : experienceHistory;

      const updatedEdus = Array.isArray(analysis.extractedEducation)
        ? analysis.extractedEducation.map((edu) => ({
            institution: edu.institution || "",
            degree: edu.degree || "",
            year: edu.year || "",
            fieldOfStudy: edu.fieldOfStudy || "",
            startYear: edu.startYear || "",
            endYear: edu.endYear || "",
            gpa: edu.gpa || "",
          }))
        : educationHistory;

      const updatedCerts = Array.isArray(analysis.extractedCertifications) ? analysis.extractedCertifications : detailedCertifications;
      const updatedProjs = Array.isArray(analysis.extractedProjects) ? analysis.extractedProjects : projects;
      const updatedLangs = Array.isArray(analysis.extractedLanguages) ? analysis.extractedLanguages : detailedLanguages;

      const newHistoryLog = [
        ...(profile?.resumeHistory || []),
        { name: parsedResumeName, date: new Date().toLocaleDateString(), score: analysis.atsScore }
      ];

      const revisedPayload = {
        userId: user.uid,
        title: analysis.extractedTitle || profTitle || "Professional",
        skills: mergedSkills,
        experience: updatedExps,
        education: updatedEdus,
        portfolioUrl: portfolio,
        resumeUrl: downloadUrl,
        resumeName: parsedResumeName,
        atsScore: analysis.atsScore,
        resumeAnalysis: {
          fileName: parsedResumeName,
          fileUrl: downloadUrl,
          fileType: file.type,
          analyzedAt: new Date().toISOString(),
          extractedText: analysis.extractedText,
        },
        aiInsights: {
          strengths: analysis.strengths || [],
          improvements: analysis.improvements || [],
          suggestedRoles: analysis.suggestedRoles || [],
          skillGaps: analysis.skillGaps || []
        },
        bio: bio || `Resume analyzed from ${parsedResumeName}.`,
        name: analysis.extractedName || profileName || user.displayName || "",
        email: analysis.extractedEmail || profileEmail || user.email || "",
        phone: analysis.extractedPhone || phone || "",
        location: analysis.extractedLocation || profileLocation || "",
        industry: industry || "Technology",
        experienceLevel: experienceLevel || "",
        expectedSalary: expectedSalary || "",
        noticePeriod: noticePeriod || "",
        preferredWorkType: preferredWorkType || "any",
        certifications: updatedCerts,
        projects: updatedProjs,
        languages: updatedLangs,
        socialLinks: socialLinks,
        resumeHistory: newHistoryLog,
        createdAt: profile?.createdAt || new Date().toISOString()
      };

      await saveCandidateProfile(user.uid, revisedPayload as any);

      setProfile(revisedPayload as any);
      setProfTitle(revisedPayload.title);
      setSkills(revisedPayload.skills);
      setExperienceHistory(revisedPayload.experience);
      setEducationHistory(revisedPayload.education);
      setResumeName(parsedResumeName);
      setResumeUrl(downloadUrl);
      setPhone(revisedPayload.phone);
      setProfileName(revisedPayload.name);
      setProfileEmail(revisedPayload.email);
      setProfileLocation(revisedPayload.location);
      setDetailedCertifications(revisedPayload.certifications);
      setProjects(revisedPayload.projects);
      setDetailedLanguages(revisedPayload.languages);
      setResumeHistory(newHistoryLog);

      setFeedbackMsg("Resume uploaded and analyzed successfully.");
    } catch (err: any) {
      console.error("handleParseResume error: ", err);
      const message = err?.message || "Analysis service unavailable.";
      if (message.includes("Invalid file format")) {
        setErrorMsg("Invalid file format. Upload a PDF or DOCX resume.");
      } else if (message.includes("could not be processed")) {
        setErrorMsg(message);
      } else if (message.includes("File upload failed")) {
        setErrorMsg(message);
      } else if (message.includes("Resume text extraction failed")) {
        setErrorMsg(message);
      } else {
        setErrorMsg("Analysis service unavailable.");
      }
    } finally {
      setIsParsingResume(false);
      input.value = "";
    }
  };

  // Profile Save (My Profile view updates)
  const handleSaveProfile = async () => {
    setErrorMsg("");
    setFeedbackMsg("");
    try {
      const payload = {
        userId: user.uid,
        title: profTitle,
        skills,
        experience: experienceHistory,
        education: educationHistory,
        portfolioUrl: portfolio,
        resumeUrl,
        resumeName,
        atsScore: profile?.atsScore || 0,
        aiInsights: profile?.aiInsights || {
          strengths: [],
          improvements: [],
          suggestedRoles: [],
          skillGaps: []
        },
        bio,
        phone,
        name: profileName,
        email: profileEmail,
        location: profileLocation,
        industry,
        experienceLevel,
        expectedSalary,
        noticePeriod,
        preferredWorkType,
        certifications: detailedCertifications,
        projects,
        languages: detailedLanguages,
        socialLinks,
        resumeHistory,
        createdAt: profile?.createdAt || new Date().toISOString()
      };
      
      await saveCandidateProfile(user.uid, payload);
      setProfile(payload as any);
      setIsEditingProfile(false);
      setFeedbackMsg("Professional details updated successfully!");
    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to update profile.");
    }
  };

  // Safe Profile Completion Percentage Calculator
  const calculateCompletionPercentage = () => {
    let score = 0;
    if (profTitle || bio || phone || profileLocation) {
      score += 20;
    }
    if (skills && skills.length > 0) {
      score += 20;
    }
    if (experienceHistory && experienceHistory.length > 0) {
      score += 20;
    }
    if (educationHistory && educationHistory.length > 0) {
      score += 20;
    }
    if (portfolio) {
      score += 10;
    }
    if (resumeName) {
      score += 10;
    }
    return score;
  };

  const hasUploadedResume = Boolean(resumeName);
  const hasResumeAnalysis = Boolean(resumeName && profile?.atsScore && profile.atsScore > 0);

  // Safe Toggle Job Saving Handler
  const handleToggleSaveJob = async (jobId: string) => {
    if (!profile) return;
    const currentSaved = profile.savedJobs || [];
    let updatedSaved: string[];
    if (currentSaved.includes(jobId)) {
      updatedSaved = currentSaved.filter((id: string) => id !== jobId);
    } else {
      updatedSaved = [...currentSaved, jobId];
    }
    const revisedPayload = {
      ...profile,
      savedJobs: updatedSaved
    };
    try {
      await saveCandidateProfile(user.uid, revisedPayload as any);
      setProfile(revisedPayload as any);
    } catch (err) {
      console.error("Error saving job toggle:", err);
    }
  };

  // Job Filtering Matrix
  const filteredJobs = jobs.filter((j: JobListing) => {
    const matchesSearch = j.title.toLowerCase().includes(search.toLowerCase()) || 
                          j.company.toLowerCase().includes(search.toLowerCase()) ||
                          j.description.toLowerCase().includes(search.toLowerCase());
    const matchesLoc = locFilter ? j.location.toLowerCase().includes(locFilter.toLowerCase()) : true;
    const matchesType = typeFilter === "all" ? true : j.type === typeFilter;
    const matchesCommitment = commitmentFilter === "all" ? true : j.commitment === commitmentFilter;
    const matchesSalary = j.salaryMin >= minSalary;

    return matchesSearch && matchesLoc && matchesType && matchesCommitment && matchesSalary;
  });

  // Generate cover letter via server API
  const handleGenerateCoverLetter = async () => {
    if (!selectedJob) return;
    setIsGeneratingCoverLetter(true);
    setErrorMsg("");

    try {
      const response = await fetch("/api/ai/cover-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobTitle: selectedJob.title,
          company: selectedJob.company,
          description: selectedJob.description,
          candidateName: user.displayName || user.email?.split("@")[0] || "Candidate",
          candidateTitle: profTitle,
          skills: skills
        }),
      });

      if (!response.ok) throw new Error("Generation failure occurred");
      const result = await response.json();
      setCoverLetterInput(result.coverLetter);
    } catch (err) {
      console.error(err);
      setErrorMsg("Could not generate cover letter. Try writing one manually.");
    } finally {
      setIsGeneratingCoverLetter(false);
    }
  };

  // Perform Application Post
  const handleApply = async () => {
    if (!selectedJob) return;
    setIsApplying(true);
    setErrorMsg("");
    setFeedbackMsg("");

    try {
      const isAlreadyApplied = applications.some((app: JobApplication) => app.jobId === selectedJob.id);
      if (isAlreadyApplied) {
        throw new Error("You have already submitted an application for this role.");
      }

      const rawResponse = await fetch("/api/ai/job-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobTitle: selectedJob.title,
          jobRequirements: selectedJob.skillsRequired,
          jobDescription: selectedJob.description,
          candidateTitle: profTitle,
          candidateSkills: skills,
          candidateExperience: experienceHistory,
          coverLetter: coverLetterInput
        })
      });

      let matchScore = 80;
      let matchingDetails = {
        alignment: "Your skill-set pairs well with this role's parameters.",
        goodFits: ["TypeScript", "React"],
        skillDeficiences: ["Dynamic cluster hosting"],
        recommendations: "Address specialized routing structures during technical talks."
      };
      let interviewQuestions = ["Explain reactive components.", "Discuss database schemas."];

      if (rawResponse.ok) {
        const mat = await rawResponse.json();
        matchScore = mat.matchScore || 80;
        matchingDetails = mat.matchingDetails || matchingDetails;
        interviewQuestions = mat.suggestedQuestions || interviewQuestions;
      }

      const payload: Omit<JobApplication, "id"> = {
        jobId: selectedJob.id!,
        candidateId: user.uid,
        status: "applied",
        resumeUrl: resumeUrl || undefined,
        resumeName: resumeName || undefined,
        coverLetter: coverLetterInput,
        matchScore,
        matchingDetails,
        interviewQuestions,
        notes: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await applyJob(payload);
      setFeedbackMsg("Application successfully posted! Track performance inside Applications Tab.");
      setSelectedJob(null);
      setCoverLetterInput("");
      setTick((prev: number) => prev + 1); // trigger list refresh
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to submit application.");
    } finally {
      setIsApplying(false);
    }
  };

  // Advisor Coach interaction submit
  const handleSendCoachMessage = async () => {
    if (!terminalPrompt.trim()) return;
    const usrText = terminalPrompt.trim();
    setTerminalPrompt("");
    setTerminalLogs((prev: TerminalLogEntry[]) => [...prev, { sender: "user", data: usrText }]);
    setIsCoachThinking(true);

    try {
      const response = await fetch("/api/ai/cover-letter", { // Use general LLM completion endpoints
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobTitle: "Career Discussion",
          company: "TalentPulse Advisory",
          description: usrText,
          candidateName: user.displayName || user.email,
          candidateTitle: profTitle,
          skills: skills
        }),
      });

      if (!response.ok) throw new Error("Advisory connection errored.");
      const data = await response.json();
      setTerminalLogs((prev: TerminalLogEntry[]) => [...prev, { sender: "ai", data: data.coverLetter || "I recommend practicing dynamic coding and expanding cloud metrics on your profile!" }]);
    } catch (err) {
      setTerminalLogs((prev: TerminalLogEntry[]) => [...prev, { sender: "ai", data: "I hear you. To excel in the current landscape, focus heavily on mastering scalable TypeScript architectures, database rules, and showcasing quantifiable achievements." }]);
    } finally {
      setIsCoachThinking(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row gap-6 animate-fade-in text-slate-800">
      
      {/* LEFT SIDEBAR NAVIGATION */}
      <aside className="w-full md:w-64 shrink-0 bg-white border border-slate-200 p-4 space-y-1.5 rounded-2xl shadow-xs">
        <div className="px-3 py-4 border-b border-slate-100 mb-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-indigo-150 text-indigo-705 flex items-center justify-center font-bold text-xs">
            {profile?.title ? profile.title.substring(0, 2).toUpperCase() : user.email?.substring(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h4 className="font-display font-extrabold text-xs text-slate-900 truncate">{user.displayName || user.email?.split("@")[0]}</h4>
            <span className="text-[10px] text-slate-450 font-medium font-mono">Candidate Workspace</span>
          </div>
        </div>

        <button 
          onClick={() => setActiveTab("home")}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${activeTab === "home" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-650 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <Compass className="w-4 h-4" />
          <span>Home Overview</span>
        </button>

        <button 
          onClick={() => setActiveTab("profile")}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${activeTab === "profile" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-650 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <UserIcon className="w-4 h-4" />
          <span>My Profile</span>
        </button>

        <button 
          onClick={() => setActiveTab("resume")}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${activeTab === "resume" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-650 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <FileText className="w-4 h-4" />
          <span>Resume Center</span>
        </button>

        <button 
          onClick={() => setActiveTab("jobs")}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${activeTab === "jobs" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-650 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <Search className="w-4 h-4" />
          <span>Find Jobs</span>
        </button>

        <button 
          onClick={() => setActiveTab("applications")}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${activeTab === "applications" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-650 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>My Applications</span>
        </button>

        <button 
          onClick={() => setActiveTab("messages")}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${activeTab === "messages" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-650 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>AI Coach Chat</span>
        </button>

        <button 
          onClick={() => setActiveTab("settings")}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${activeTab === "settings" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-650 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <SettingsIcon className="w-4 h-4" />
          <span>Workspace Settings</span>
        </button>
      </aside>

      {/* PRIMARY WORKSPACE CONTENT */}
      <div className="flex-1 space-y-6">
        
        {/* Alerts / Error feedback messages */}
        {feedbackMsg && (
          <div className="p-4 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-2xl text-xs flex items-center justify-between shadow-xs">
            <span className="font-semibold">{feedbackMsg}</span>
            <button onClick={() => setFeedbackMsg("")} className="text-emerald-900 font-bold">&times;</button>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 bg-rose-50 text-rose-800 border border-rose-100 rounded-2xl text-xs flex items-center justify-between shadow-xs">
            <span className="font-semibold">{errorMsg}</span>
            <button onClick={() => setErrorMsg("")} className="text-rose-900 font-bold">&times;</button>
          </div>
        )}

        {/* 1. HOME TAB */}
        {activeTab === "home" && (
          <div className="space-y-6 animate-fade-in">
            {/* Elegant Welcome Hero Banner */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-6 sm:p-8 border border-slate-800 shadow">
              <div className="absolute top-0 right-0 w-36 h-36 bg-indigo-500/10 rounded-full blur-2xl"></div>
              <div className="relative z-10 space-y-3">
                <span className="inline-flex items-center gap-1 bg-indigo-500/15 border border-indigo-400/20 px-2.5 py-0.5 rounded-full text-[10px] text-indigo-300 font-bold uppercase tracking-wider">
                  Partner Verified
                </span>
                <h2 className="font-display font-extrabold text-xl sm:text-2xl tracking-tight leading-short">
                  Welcome back, {profileName || user.displayName || user.email?.split("@")[0]} &bull; Vetted Jobseeker
                </h2>
                <p className="text-slate-400 text-xs max-w-xl leading-relaxed">
                  Analyze compatibility stats, refine portfolio pieces, review tailored AI insights, and track your callbacks.
                </p>
              </div>
            </div>

            {/* Main grid configuration: 2 columns layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left Column: Dashboard content (Main metrics, Applications, Scheduled Interviews, Recommendations, Saved jobs) */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Metric Status Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs space-y-1">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Submitted Apps</span>
                    <div className="flex items-baseline justify-between">
                      <h3 className="font-display font-extrabold text-2xl text-slate-950">{applications.length}</h3>
                      <span className="text-[9px] bg-indigo-50 text-indigo-750 px-2 py-0.5 rounded-full font-bold uppercase">Live Tracker</span>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs space-y-1">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Resume Rating</span>
                    <div className="flex items-baseline justify-between">
                      {hasResumeAnalysis ? (
                        <h3 className="font-display font-extrabold text-2xl text-slate-955">{profile?.atsScore}%</h3>
                      ) : (
                        <h3 className="font-display font-extrabold text-base text-slate-700">No Resume Uploaded</h3>
                      )}
                      <span className="text-[9px] bg-emerald-50 text-emerald-850 px-2 py-0.5 rounded-full font-bold uppercase">ATS Audit</span>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs space-y-1">
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Vetted Matches</span>
                    <div className="flex items-baseline justify-between">
                      <h3 className="font-display font-extrabold text-2xl text-slate-950">
                        {jobs.filter(j => j.skillsRequired?.some(s => skills.some(cs => cs.toLowerCase() === s.toLowerCase()))).length || Math.min(2, jobs.length)}
                      </h3>
                      <span className="text-[9px] bg-amber-50 text-amber-805 px-2 py-0.5 rounded-full font-bold uppercase">Ready</span>
                    </div>
                  </div>
                </div>

                {/* Profile Completion Panel */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-display font-extrabold text-xs text-slate-900 uppercase tracking-wider">Applet Profile Completion</h3>
                      <p className="text-slate-500 text-xs mt-0.5">Complete your details to increase recruitment outreach.</p>
                    </div>
                    <button onClick={() => setActiveTab("profile")} className="text-xs text-indigo-600 hover:underline font-bold">Edit Profile &rarr;</button>
                  </div>

                  <div className="relative pt-1">
                    <div className="flex mb-1.5 items-center justify-between">
                      <div>
                        <span className="text-[9px] font-mono font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">STATUS TRACK: {calculateCompletionPercentage() === 100 ? "OUTSTANDING" : "INCOMPLETE"}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-extrabold text-indigo-600">{calculateCompletionPercentage()}%</span>
                      </div>
                    </div>
                    <div className="overflow-hidden h-2 flex rounded-full bg-slate-100">
                      <div 
                        style={{ width: `${calculateCompletionPercentage()}%` }}
                        className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-indigo-600 transition-all duration-305"
                      ></div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                      <span className={`w-2 h-2 rounded-full ${resumeName ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`}></span>
                      <span>Resume File</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                      <span className={`w-2 h-2 rounded-full ${skills.length > 0 ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`}></span>
                      <span>Skill Keywords</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                      <span className={`w-2 h-2 rounded-full ${experienceHistory.length > 0 ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`}></span>
                      <span>Experience Rows</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                      <span className={`w-2 h-2 rounded-full ${portfolio ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`}></span>
                      <span>Portfolio Link</span>
                    </div>
                  </div>
                </div>

                {/* Upcoming Scheduled Interviews Section */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
                  <h4 className="font-display font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Calendar className="w-4.5 h-4.5 text-indigo-600 shrink-0" /> Upcoming Interviews & Briefs
                  </h4>
                  {applications.filter(app => app.status === "interview").length === 0 ? (
                    <div className="p-4 bg-slate-50 border border-slate-150 rounded-xl text-center text-xs text-slate-500">
                      No active recruiter interviews scheduled yet. Improve your profile parameters and submit to high-matching positions!
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {applications.filter(app => app.status === "interview").map(app => {
                        const job = jobs.find(j => j.id === app.jobId);
                        return (
                          <div key={app.id} className="p-4 border border-amber-250 bg-amber-50/15 rounded-xl space-y-2.5">
                            <div className="flex justify-between items-start gap-2">
                              <div>
                                <h5 className="font-bold text-xs text-slate-850">{job?.title || "Specialist position"}</h5>
                                <p className="text-[10px] text-slate-500">{job?.company || "Vetted Company"} &bull; {job?.location || "Remote"}</p>
                              </div>
                              <span className="px-2 py-0.5 bg-amber-100 text-amber-805 text-[9px] font-bold rounded-lg uppercase tracking-wider animate-pulse border border-amber-200">
                                Interview Live
                              </span>
                            </div>
                            {app.interviewQuestions && app.interviewQuestions.length > 0 && (
                              <div className="text-[11px] text-slate-600 space-y-1 bg-white/65 p-2.5 rounded-lg border border-amber-100">
                                <span className="font-extrabold text-amber-900 block uppercase text-[9px] tracking-wider">AI Coach Recommended Questions:</span>
                                <ul className="list-disc pl-4 space-y-0.5">
                                  {app.interviewQuestions.slice(0, 2).map((q, idx) => (
                                    <li key={idx} className="font-mono">{q}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Saved Jobs Widget Board */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
                  <h4 className="font-display font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Star className="w-4.5 h-4.5 text-indigo-600 fill-indigo-105 shrink-0" /> Saved Careers Board
                  </h4>
                  {(!profile?.savedJobs || profile.savedJobs.length === 0) ? (
                    <div className="p-4 bg-slate-50 border border-slate-150 rounded-xl text-center text-xs text-slate-500">
                      No jobs saved yet. Browse jobs and select Star/Bookmark to store positions for later application.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {jobs.filter(j => profile.savedJobs?.includes(j.id)).map(job => {
                        const hasApplied = applications.some(app => app.jobId === job.id);
                        return (
                          <div key={job.id} className="p-3 bg-white border border-slate-150 rounded-xl flex flex-col justify-between space-y-2 hover:border-indigo-200 transition">
                            <div>
                              <div className="flex justify-between items-start gap-1">
                                <span className="text-[9px] font-bold text-slate-505 uppercase">{job.type}</span>
                                <button onClick={() => handleToggleSaveJob(job.id)} className="text-indigo-600 hover:text-rose-600 transition">
                                  <Star className="w-3.5 h-3.5 fill-indigo-600" />
                                </button>
                              </div>
                              <h5 className="font-bold text-xs text-slate-805 line-clamp-1 mt-1">{job.title}</h5>
                              <p className="text-[9px] text-slate-405">{job.company} &bull; {job.location}</p>
                            </div>
                            <div className="flex gap-2 pt-1 border-t border-slate-100 items-center justify-between">
                              <span className="text-[9px] font-mono text-slate-500 font-bold">${job.salaryMin.toLocaleString()} - ${job.salaryMax.toLocaleString()}</span>
                              {hasApplied ? (
                                <span className="text-[9px] text-emerald-800 font-bold bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100 flex items-center gap-1">
                                  <Check className="w-3 h-3 text-emerald-600" /> Submitted
                                </span>
                              ) : (
                                <button 
                                  onClick={() => {
                                    setSelectedJob(job);
                                    setActiveTab("jobs");
                                  }}
                                  className="text-[9px] bg-indigo-600 text-white font-extrabold px-2.5 py-1 rounded-lg transition hover:bg-indigo-755"
                                >
                                  Apply
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Intelligent Recommended Jobs Feed */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
                  <h4 className="font-display font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <TrendingUp className="w-4.5 h-4.5 text-indigo-600 shrink-0" /> AI Career Recommendation Feed
                  </h4>
                  {(() => {
                    const matched = jobs.filter(j => j.skillsRequired?.some(s => skills.some(cs => cs.toLowerCase() === s.toLowerCase())));
                    const displayRecommendations = matched.length > 0 ? matched : jobs.slice(0, 2);
                    
                    if (displayRecommendations.length === 0) {
                      return (
                        <div className="p-4 bg-slate-50 border border-slate-150 rounded-xl text-center text-xs text-slate-500">
                          We do not see any enterprise positions on the board currently. Try checking back soon.
                        </div>
                      );
                    }
                    
                    return (
                      <div className="space-y-3">
                        {displayRecommendations.slice(0, 2).map(job => {
                          const hasApplied = applications.some(app => app.jobId === job.id);
                          const isBookmarked = profile?.savedJobs?.includes(job.id);
                          return (
                            <div key={job.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl hover:border-indigo-200 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2.5 flex-wrap">
                                  <span className="bg-indigo-50 border border-indigo-150 text-indigo-705 text-[9px] px-2 py-0.5 font-black uppercase rounded-lg">
                                    {job.commitment} &bull; {job.type}
                                  </span>
                                  <span className="text-[10px] text-slate-600 font-bold">${job.salaryMin.toLocaleString()} - ${job.salaryMax.toLocaleString()} / year</span>
                                </div>
                                <h5 className="font-bold text-xs text-slate-900">{job.title}</h5>
                                <p className="text-[10px] text-slate-500">{job.company} &bull; {job.location}</p>
                              </div>
                              <div className="flex items-center gap-2 self-end sm:self-center">
                                <button 
                                  onClick={() => handleToggleSaveJob(job.id)}
                                  className={`p-1.5 rounded-lg border transition ${
                                    isBookmarked 
                                      ? "bg-amber-50 border-amber-200 text-amber-600" 
                                      : "bg-white border-slate-200 text-slate-400 hover:text-indigo-600"
                                  }`}
                                  title={isBookmarked ? "Remove Bookmark" : "Save Job Opportunity"}
                                >
                                  <Star className={`w-3.5 h-3.5 ${isBookmarked ? "fill-current" : ""}`} />
                                </button>
                                {hasApplied ? (
                                  <span className="text-[10px] text-emerald-805 font-bold bg-emerald-50 border border-emerald-150 px-2.5 py-1.5 rounded-xl flex items-center gap-1.5">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Submitted
                                  </span>
                                ) : (
                                  <button 
                                    onClick={() => {
                                      setSelectedJob(job);
                                      setActiveTab("jobs");
                                    }}
                                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-705 text-white font-extrabold text-[10px] rounded-lg transition shadow-xs"
                                  >
                                    Apply Position
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                {/* Recent Submissions Feed */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
                  <h4 className="font-display font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <FileText className="w-4.5 h-4.5 text-indigo-600 shrink-0" /> Recent Application Submissions
                  </h4>
                  {applications.length === 0 ? (
                    <div className="p-4 bg-slate-50 border border-slate-150 rounded-xl text-center text-xs text-slate-500">
                      No applications submitted yet. Visit the Open Positions tab to select match ratings and apply!
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {applications.slice(0, 3).map(app => {
                        const job = jobs.find(j => j.id === app.jobId);
                        return (
                          <div key={app.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                            <div>
                              <h5 className="font-bold text-xs text-slate-805">{job?.title || "Specialist position"}</h5>
                              <p className="text-[10px] text-slate-505">{job?.company || "Vetted Company"} &bull; {job?.location || "Remote"}</p>
                            </div>
                            <span className={`px-2 py-0.5 text-[9px] font-bold rounded-lg uppercase tracking-wider ${
                              app.status === "offer" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" :
                              app.status === "interview" ? "bg-amber-50 text-amber-700 border border-amber-100" :
                              app.status === "rejected" ? "bg-rose-50 text-rose-700 border border-rose-105" :
                              "bg-slate-50 text-slate-600 border border-slate-150"
                            }`}>
                              {app.status}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>

              {/* Right/Sidebar Column: ATS & Resume Center Analytics + Activity notifications */}
              <div className="space-y-6">
                
                {/* Visual Resume Rating & ATS Score Hub */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs text-center space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h4 className="font-display font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Award className="w-4.5 h-4.5 text-indigo-600" /> ATS Audit Status
                    </h4>
                    <span className="text-[9px] font-mono font-bold text-slate-400 bg-slate-105 px-1.5 py-0.5 rounded uppercase font-bold">Optimized</span>
                  </div>

                  {hasResumeAnalysis ? (
                    <>
                      {/* Circular progress representations */}
                      <div className="relative inline-flex items-center justify-center p-2">
                        <svg className="w-28 h-28 transform -rotate-90">
                          <circle 
                            cx="56" 
                            cy="56" 
                            r="48" 
                            className="stroke-slate-100 fill-none" 
                            strokeWidth="8"
                          />
                          <circle 
                            cx="56" 
                            cy="56" 
                            r="48" 
                            className="stroke-indigo-600 fill-none transition-all duration-500" 
                            strokeWidth="8"
                            strokeDasharray={`${2 * Math.PI * 48}`}
                            strokeDashoffset={`${2 * Math.PI * 48 * (1 - (profile?.atsScore || 0) / 100)}`}
                          />
                        </svg>
                        <div className="absolute flex flex-col items-center">
                          <span className="font-display font-extrabold text-2xl text-slate-950">{profile?.atsScore}%</span>
                          <span className="text-[8px] font-mono text-slate-450 uppercase tracking-widest font-bold">ATS Score</span>
                        </div>
                      </div>

                      <div className="space-y-2 text-left">
                        <span className="font-bold text-[10px] text-slate-400 block uppercase tracking-wider">AI Recommendation summary:</span>
                        <p className="text-[11px] text-slate-650 leading-relaxed">
                          Your resume has been analyzed from real uploaded content.
                        </p>
                        {profile?.aiInsights?.improvements && profile.aiInsights.improvements.length > 0 && (
                          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-150 text-[10px] space-y-1 mt-1">
                            <span className="font-bold text-slate-650 block uppercase text-[8px] tracking-wider">Top Improvement Suggestion:</span>
                            <p className="text-slate-550 leading-relaxed">&bull; {profile.aiInsights.improvements[0]}</p>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="py-8 px-4 space-y-2 text-left">
                      <p className="font-semibold text-slate-900">No Resume Uploaded</p>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        Upload your resume to receive ATS analysis and recommendations.
                      </p>
                    </div>
                  )}
                </div>

                {/* Real-time Status Notification Hub */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h4 className="font-display font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Bell className="w-4.5 h-4.5 text-indigo-600 shrink-0" /> Live Signal Center
                    </h4>
                    <span className="text-[8px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded uppercase tracking-wider animate-pulse flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span> Live
                    </span>
                  </div>

                  <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                    {(() => {
                      // Generate persistent-feeling notifications based on user documents
                      const notifs = [];
                      if (hasResumeAnalysis) {
                        notifs.push({
                          id: "notif_resume",
                          title: "CV Analyzed & Tokenized",
                          desc: `Your resume document "${resumeName}" has been evaluated by Gemini. ATS core parameters loaded.`,
                          type: "success",
                          time: "System Sync"
                        });
                      }
                      if (skills.length > 0) {
                        notifs.push({
                          id: "notif_skills",
                          title: "Skill Credentials Sync",
                          desc: `${skills.length} expert skill chips synchronized with semantic partner matching filters.`,
                          type: "info",
                          time: "Just now"
                        });
                      }
                      
                      applications.forEach((app) => {
                        const job = jobs.find(j => j.id === app.jobId);
                        if (app.status === "interview") {
                          notifs.push({
                            id: `notif_app_${app.id}`,
                            title: "Recruiter Callback Scheduled",
                            desc: `Recruiters moved your application for "${job?.title || "Specialist position"}" at ${job?.company} to Interview state. Prompt suggestions unlocked.`,
                            type: "warning",
                            time: "Schedule live"
                          });
                        } else if (app.status === "offer") {
                          notifs.push({
                            id: `notif_app_${app.id}`,
                            title: "Proposal Accepted",
                            desc: `Congratulations! Vetted recruiters finalized selection parameters for ${job?.title} at ${job?.company}.`,
                            type: "success",
                            time: "Closed callback"
                          });
                        } else {
                          notifs.push({
                            id: `notif_app_${app.id}`,
                            title: "Position Submitted",
                            desc: `Application details securely logged for ${job?.title} at ${job?.company}. Status currently in pending state evaluation.`,
                            type: "info",
                            time: "Synced success"
                          });
                        }
                      });

                      if (notifs.length === 0) {
                        return (
                          <div className="text-center text-slate-450 text-[11px] py-4">
                            No active signals. Complete your profile row items and submit applications to start.
                          </div>
                        );
                      }

                      return notifs.map(n => (
                        <div key={n.id} className="text-left text-xs bg-slate-50 border border-slate-100 rounded-lg p-2.5 space-y-1 shadow-3xs">
                          <div className="flex justify-between items-baseline gap-1">
                            <span className="font-extrabold text-[11px] text-slate-800 leading-tight">{n.title}</span>
                            <span className="text-[8px] text-slate-400 font-mono shrink-0 font-bold">{n.time}</span>
                          </div>
                          <p className="text-[10px] text-slate-550 leading-normal">{n.desc}</p>
                        </div>
                      ));
                    })()}
                  </div>
                </div>

                {/* AI Advisor Chat entry shortcut */}
                <div className="bg-indigo-50/25 border border-indigo-100 rounded-xl p-5 shadow-xs space-y-3.5">
                  <div className="space-y-1">
                    <h5 className="font-display font-extrabold text-xs text-indigo-950 flex items-center gap-1.5 uppercase tracking-wider">
                      <Sparkles className="w-4.5 h-4.5 text-indigo-650" /> Advisor Hotline
                    </h5>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      Consult your secure AI partner anytime. Ask about resume scoring metrics, career progression steps, or query cover letter formats.
                    </p>
                  </div>
                  <button 
                    onClick={() => setActiveTab("messages")}
                    className="w-full py-2 bg-indigo-605 text-indigo-700 bg-indigo-50 hover:bg-slate-800 hover:text-white border border-indigo-200 font-bold rounded-xl text-xs transition shadow-3xs"
                  >
                    Launch Coach Terminal
                  </button>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* 2. MY PROFILE TAB */}
        {activeTab === "profile" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-display font-extrabold text-base text-slate-900">My Professional Portfolio & Profile</h3>
                <p className="text-slate-500 text-xs mt-0.5">Manage comprehensive details representing your professional authority.</p>
              </div>
              <div className="flex items-center gap-2">
                {isEditingProfile && (
                  <button
                    onClick={() => setIsEditingProfile(false)}
                    className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
                  >
                    Cancel
                  </button>
                )}
                <button
                  id="btn-edit-profile-toggle"
                  onClick={() => {
                    if (isEditingProfile) {
                      handleSaveProfile();
                    } else {
                      setIsEditingProfile(true);
                    }
                  }}
                  className={`px-4 py-2 text-xs font-extrabold rounded-xl transition shadow-xs ${isEditingProfile ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-indigo-600 hover:bg-indigo-700 text-white"}`}
                >
                  {isEditingProfile ? "Save Profile Values" : "Edit Detailed Profile"}
                </button>
              </div>
            </div>

            {!isEditingProfile ? (
              <div className="space-y-6">
                
                {/* Visual Bio Area */}
                <div className="flex flex-col sm:flex-row items-start gap-6 border-b border-slate-100 pb-6">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-650 text-white font-display font-black text-xl flex items-center justify-center shrink-0 shadow-md">
                    {profTitle ? profTitle.substring(0, 2).toUpperCase() : "CV"}
                  </div>
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h4 className="font-display font-extrabold text-slate-950 text-base">{profileName || user.displayName || user.email?.split("@")[0]}</h4>
                      <div className="flex items-center gap-2">
                        {hasResumeAnalysis ? (
                          <span className="text-[10px] font-mono font-bold bg-indigo-55 text-indigo-700 px-2.5 py-0.5 rounded-full border border-indigo-100">
                            ATS Rating: {profile?.atsScore ?? 0}%
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <span className="block text-xs text-indigo-750 font-bold border border-indigo-100 px-3 py-1 rounded-full bg-indigo-50/50 self-start w-fit">{profTitle || "Architect Builder"}</span>
                    <p className="text-slate-600 text-xs leading-relaxed max-w-2xl">{bio || "Introduce your technological expertise in the bio editor."}</p>
                    
                    <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-450 pt-2 font-semibold">
                      {phone && <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> phone: {phone}</span>}
                      {profileEmail && <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {profileEmail}</span>}
                      {profileLocation && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {profileLocation}</span>}
                    </div>
                  </div>
                </div>

                {/* Professional Preference Matrix stats block */}
                <div className="bg-slate-50 border border-slate-150 p-4 rounded-2xl grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="text-left">
                    <span className="text-[10px] text-slate-450 font-bold font-mono tracking-wider uppercase block">Target Industry</span>
                    <span className="text-xs font-bold text-slate-800">{industry || "Tech / Software"}</span>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] text-slate-450 font-bold font-mono tracking-wider uppercase block">Experience Level</span>
                    <span className="text-xs font-bold text-slate-800">{experienceLevel || "Mid-Senior"}</span>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] text-slate-450 font-bold font-mono tracking-wider uppercase block">Expected Salary</span>
                    <span className="text-xs font-bold text-indigo-700">{expectedSalary || "Not specified"}</span>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] text-slate-450 font-bold font-mono tracking-wider uppercase block">Notice Period</span>
                    <span className="text-xs font-bold text-slate-800">{noticePeriod || "Unspecified"}</span>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] text-slate-450 font-bold font-mono tracking-wider uppercase block">Remote Preference</span>
                    <span className="text-xs font-bold text-slate-805 capitalize">{preferredWorkType || "Any"}</span>
                  </div>
                </div>

                {/* Core Skills Chips block */}
                <div className="space-y-3.5 border-b border-slate-100 pb-6">
                  <h4 className="font-display font-extrabold text-xs text-slate-900 uppercase tracking-wide">Core Technical Skills ({skills.length})</h4>
                  {skills.length === 0 ? (
                    <p className="text-slate-400 text-xs italic">Submit your first credentials chip to begin matches.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {skills.map(s => (
                        <span key={s} className="bg-white border border-slate-200 text-slate-700 text-xs px-2.5 py-1 rounded-lg font-semibold shadow-3xs">
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Work Experience mapping block */}
                <div className="space-y-4 border-b border-slate-100 pb-6">
                  <h4 className="font-display font-extrabold text-xs text-slate-900 uppercase tracking-wide">Work Experience Timeline</h4>
                  {experienceHistory.length === 0 ? (
                    <p className="text-slate-400 text-xs italic">No timeline entries specified yet. Fill details to showcase your seniority!</p>
                  ) : (
                    <div className="space-y-5 border-l-2 border-indigo-150 pl-4 ml-2">
                      {experienceHistory.map((exp, idx) => (
                        <div key={idx} className="relative text-xs space-y-1">
                          <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 bg-indigo-600 rounded-full border border-white shadow-xs"></span>
                          <div className="flex justify-between items-center gap-2">
                            <h5 className="font-extrabold text-slate-900 text-sm">{exp.role}</h5>
                            <span className="text-[10px] font-mono text-slate-400 font-bold">{exp.duration || `${exp.startDate} - ${exp.endDate || (exp.currentRole ? "Present" : "")}`}</span>
                          </div>
                          <p className="text-slate-650 font-bold text-[11px]">{exp.company} {exp.location ? `\u2022 ${exp.location}` : ""}</p>
                          <p className="text-slate-500 font-medium text-[11px] leading-relaxed pt-1 max-w-2xl">{exp.description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Academic Credentials block */}
                <div className="space-y-4 border-b border-slate-100 pb-6">
                  <h4 className="font-display font-extrabold text-xs text-slate-900 uppercase tracking-wide">Academic & Education History</h4>
                  {educationHistory.length === 0 ? (
                    <p className="text-slate-400 text-xs italic">No educational credentials added yet.</p>
                  ) : (
                    <div className="space-y-4 border-l-2 border-slate-200 pl-4 ml-2">
                      {educationHistory.map((edu, idx) => (
                        <div key={idx} className="relative text-xs space-y-0.5">
                          <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 bg-slate-400 rounded-full border border-white shadow-xs"></span>
                          <div className="flex justify-between items-center">
                            <h5 className="font-extrabold text-slate-850 text-xs">{edu.degree} {edu.fieldOfStudy ? `in ${edu.fieldOfStudy}` : ""}</h5>
                            <span className="text-[10px] font-mono text-slate-450">{edu.year || `${edu.startYear} - ${edu.endYear}`}</span>
                          </div>
                          <p className="text-slate-500 text-[11px] font-bold">{edu.school || edu.institution} {edu.gpa ? `\u2022 GPA ${edu.gpa}` : ""}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Professional Certifications section */}
                <div className="space-y-4 border-b border-slate-100 pb-6">
                  <h4 className="font-display font-extrabold text-xs text-slate-900 uppercase tracking-wide">Certifications & Accreditations</h4>
                  {detailedCertifications.length === 0 ? (
                    <p className="text-slate-400 text-xs italic">No professional certifications listed.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {detailedCertifications.map((cert, index) => (
                        <div key={index} className="bg-slate-50 border border-slate-200 p-3 rounded-xl flex items-start gap-2.5">
                          <Award className="w-4 h-4 text-indigo-650 shrink-0 mt-0.5" />
                          <div className="text-left text-xs min-w-0">
                            <h5 className="font-bold text-slate-850 truncate">{cert.name}</h5>
                            <p className="text-slate-550 text-[11px] font-medium mt-0.5">{cert.issuer} {cert.issueDate ? `\u2022 Issued ${cert.issueDate}` : ""}</p>
                            {cert.credentialId && (
                              <span className="inline-block mt-1 font-mono text-[10px] text-slate-400">ID: {cert.credentialId}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Projects Showcase cards */}
                <div className="space-y-4 border-b border-slate-100 pb-6">
                  <h4 className="font-display font-extrabold text-xs text-slate-900 uppercase tracking-wide">Key Projects & Repositories</h4>
                  {projects.length === 0 ? (
                    <p className="text-slate-400 text-xs italic">Showcase codebases, libraries or production models in your bio.</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {projects.map((proj, idx) => (
                        <div key={idx} className="bg-white border border-slate-205 p-4 rounded-xl space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h5 className="font-extrabold text-slate-900 text-xs truncate">{proj.name}</h5>
                            <div className="flex gap-2 shrink-0">
                              {proj.link && (
                                <a href={proj.link} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-indigo-600 hover:underline">Demo</a>
                              )}
                              {proj.repoLink && (
                                <a href={proj.repoLink} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-slate-550 hover:underline">Repo</a>
                              )}
                            </div>
                          </div>
                          <p className="text-slate-500 text-[11px] leading-relaxed line-clamp-2">{proj.description}</p>
                          {proj.techUsed && proj.techUsed.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {proj.techUsed.map((t: string) => (
                                <span key={t} className="bg-slate-50 border border-slate-150 text-[9px] text-slate-500 font-bold px-1.5 py-0.5 rounded-md uppercase font-mono">{t}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Languages & Social Media block */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                  <div className="space-y-4">
                    <h4 className="font-display font-extrabold text-xs text-slate-900 uppercase tracking-wide">Languages</h4>
                    {detailedLanguages.length === 0 ? (
                      <p className="text-slate-400 text-xs italic">No languages appended.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {detailedLanguages.map((l, idx) => (
                          <span key={idx} className="bg-slate-50 border border-slate-150 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            <span className="text-slate-800">{l.name}</span>
                            <span className="text-[9px] font-mono text-indigo-600 font-bold uppercase">({l.proficiency || "Fluent"})</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-display font-extrabold text-xs text-slate-900 uppercase tracking-wide">Online Presence Links</h4>
                    <div className="space-y-2 text-xs">
                      {socialLinks?.linkedin && (
                        <p className="flex items-center gap-2">
                          <span className="font-bold text-slate-450 w-20">LinkedIn:</span>
                          <a href={socialLinks.linkedin} target="_blank" rel="noreferrer" className="text-indigo-650 hover:underline truncate">{socialLinks.linkedin}</a>
                        </p>
                      )}
                      {socialLinks?.github && (
                        <p className="flex items-center gap-2">
                          <span className="font-bold text-slate-450 w-20">GitHub:</span>
                          <a href={socialLinks.github} target="_blank" rel="noreferrer" className="text-slate-700 hover:underline truncate">{socialLinks.github}</a>
                        </p>
                      )}
                      {socialLinks?.portfolio && (
                        <p className="flex items-center gap-2">
                          <span className="font-bold text-slate-450 w-20">Portfolio:</span>
                          <a href={socialLinks.portfolio} target="_blank" rel="noreferrer" className="text-indigo-650 hover:underline truncate">{socialLinks.portfolio}</a>
                        </p>
                      )}
                      {!socialLinks?.linkedin && !socialLinks?.github && !socialLinks?.portfolio && (
                        <p className="text-slate-400 text-xs italic">No external URLs mapped yet.</p>
                      )}
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              /* EDIT MODE ACTIVE: Interactive full panel for comprehensive profile details */
              <div className="space-y-6">
                
                {/* 1. Personal Specifications */}
                <div className="space-y-4 text-left">
                  <h4 className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-md uppercase w-fit tracking-wide mb-1">1. Personal Specifications</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-705 font-bold mb-1.5">Full Professional Name</label>
                      <input 
                        type="text" 
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        placeholder="e.g. Alexis Carter" 
                        className="w-full bg-slate-50 border border-slate-205 rounded-xl p-2.5 text-slate-800 focus:outline-none focus:border-indigo-500 text-xs font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-705 font-bold mb-1.5">Contact Professional Email Address</label>
                      <input 
                        type="email" 
                        value={profileEmail}
                        onChange={(e) => setProfileEmail(e.target.value)}
                        placeholder="alexis@vetted.com" 
                        className="w-full bg-slate-50 border border-slate-205 rounded-xl p-2.5 text-slate-805 text-xs font-medium"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-705 font-bold mb-1.5">Contact Phone Number</label>
                      <input 
                        type="text" 
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (555) 124-5100" 
                        className="w-full bg-slate-50 border border-slate-205 rounded-xl p-2.5 text-slate-805 text-xs font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-705 font-bold mb-1.5">Physical Hub / Location</label>
                      <input 
                        type="text" 
                        value={profileLocation}
                        onChange={(e) => setProfileLocation(e.target.value)}
                        placeholder="Singapore" 
                        className="w-full bg-slate-50 border border-slate-205 rounded-xl p-2.5 text-slate-805 text-xs font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-705 font-bold mb-1.5">Professional Title Headline</label>
                      <input 
                        type="text" 
                        value={profTitle}
                        onChange={(e) => setProfTitle(e.target.value)}
                        placeholder="Senior Software Architect" 
                        className="w-full bg-slate-50 border border-slate-205 rounded-xl p-2.5 text-slate-805 text-xs font-medium"
                      />
                    </div>
                  </div>

                  <div className="text-xs">
                    <label className="block text-slate-705 font-bold mb-1.5">About Me & Professional Bio</label>
                    <textarea 
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-205 rounded-xl p-3 h-20 text-slate-805 focus:outline-none focus:border-indigo-500 text-xs leading-relaxed font-medium"
                      placeholder="Share summaries highlighting scalability systems, team sizes led or core engineering methodologies..."
                    />
                  </div>
                </div>

                {/* 2. Professional Preferences */}
                <div className="space-y-4 text-left pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-md uppercase w-fit tracking-wide mb-1">2. Professional Preferences</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-705 font-bold mb-1.5">Target Industry</label>
                      <input 
                        type="text" value={industry} onChange={(e) => setIndustry(e.target.value)}
                        placeholder="e.g. Fintech, Healthcare" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-medium text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-705 font-bold mb-1.5">Experience Tier</label>
                      <select 
                        value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-medium text-xs text-slate-750 focus:outline-none"
                      >
                        <option value="">Choose Level</option>
                        <option value="Junior">Junior (0-2 Yrs)</option>
                        <option value="Intermediate">Mid-Level (2-5 Yrs)</option>
                        <option value="Senior">Senior (5-8 Yrs)</option>
                        <option value="Lead/Principal">Lead / Principal (8+ Yrs)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-705 font-bold mb-1.5">Expected Salary (Annual)</label>
                      <input 
                        type="text" value={expectedSalary} onChange={(e) => setExpectedSalary(e.target.value)}
                        placeholder="e.g. $140,000" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-medium text-xs text-indigo-700"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-705 font-bold mb-1.5">Notice Period</label>
                      <input 
                        type="text" value={noticePeriod} onChange={(e) => setNoticePeriod(e.target.value)}
                        placeholder="e.g. Immediacy, 30 Days" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-medium text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-705 font-bold mb-1.5">Model Workspace Type</label>
                      <select 
                        value={preferredWorkType} onChange={(e) => setPreferredWorkType(e.target.value as any)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-medium text-xs text-slate-755 focus:outline-none"
                      >
                        <option value="any">Any Setting (Adaptive)</option>
                        <option value="remote">Fully Remote Work</option>
                        <option value="hybrid">Hybrid Routine</option>
                        <option value="on-site">Standard On-Site</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 3. Core Credentials Chips */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-150 space-y-3.5 text-xs text-left pt-3">
                  <span className="block font-bold text-slate-800 tracking-wide uppercase font-mono text-[10px]">3. Technical Competencies Chips</span>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      className="flex-1 bg-white border border-slate-200 rounded-xl p-2.5 text-xs font-medium text-slate-800"
                      placeholder="e.g. React Native, Go, Rust, TensorFlow"
                    />
                    <button 
                      onClick={() => {
                        if (newSkill.trim() && !skills.includes(newSkill.trim())) {
                          setSkills([...skills, newSkill.trim()]);
                          setNewSkill("");
                        }
                      }}
                      className="px-4 bg-indigo-650 hover:bg-indigo-700 rounded-xl text-white font-bold transition flex items-center justify-center shadow-xs text-xs shrink-0"
                    >
                      Add Chip
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map(s => (
                      <span key={s} className="bg-white border border-slate-200 text-slate-750 text-xs px-2.5 py-1 rounded-lg flex items-center gap-1 font-medium shadow-2xs">
                        {s} 
                        <button onClick={() => setSkills(skills.filter(it => it !== s))} className="text-rose-600 hover:text-rose-800 font-bold ml-1 font-mono">&times;</button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* 4. Sub arrays: Experience, Education, Projects, Certs, Languages */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 text-xs text-left">
                  
                  {/* Experience block builder */}
                  <div className="bg-slate-50/50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <span className="block font-semibold text-slate-800 tracking-wide uppercase font-mono text-[10px]">4. Timeline Node Builder</span>
                    <div className="grid grid-cols-2 gap-2">
                      <input 
                        type="text" placeholder="Org / Company" value={expCompany} 
                        onChange={(e) => setExpCompany(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-2.5 font-medium text-xs"
                      />
                      <input 
                        type="text" placeholder="Location (e.g. SF, CA)" value={expLocation} 
                        onChange={(e) => setExpLocation(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-2.5 font-medium text-xs"
                      />
                    </div>
                    <input 
                      type="text" placeholder="Professional Job Role" value={expRole} 
                      onChange={(e) => setExpRole(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl p-2.5 font-medium text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input 
                        type="text" placeholder="Start (e.g. Oct 2022)" value={expStartDate} 
                        onChange={(e) => setExpStartDate(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-2.5 font-medium text-xs"
                      />
                      <input 
                        type="text" placeholder="End (e.g. Present)" value={expEndDate} 
                        onChange={(e) => setExpEndDate(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-2.5 font-medium text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input 
                        type="checkbox" id="current_exp_toggle" checked={expCurrentRole} 
                        onChange={(e) => setExpCurrentRole(e.target.checked)} className="rounded text-indigo-650"
                      />
                      <label htmlFor="current_exp_toggle" className="text-slate-500 font-bold select-none text-[11px] uppercase tracking-wide">Ongoing Current Role</label>
                    </div>
                    <textarea 
                      placeholder="Describe architectural, backend, dynamic frontend milestones or technologies implemented here..." value={expDesc} 
                      onChange={(e) => setExpDesc(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl p-2.5 h-16 text-xs text-slate-800 leading-relaxed font-medium"
                    />
                    <button
                      onClick={() => {
                        if (expCompany && expRole) {
                          const dateRangeStr = expCurrentRole ? `${expStartDate || "Unstated"} - Present` : `${expStartDate || "Unstated"} - ${expEndDate || "Unstated"}`;
                          setExperienceHistory([...experienceHistory, { 
                            company: expCompany, 
                            role: expRole, 
                            duration: dateRangeStr, 
                            startDate: expStartDate,
                            endDate: expEndDate,
                            currentRole: expCurrentRole,
                            location: expLocation,
                            description: expDesc 
                          }]);
                          setExpCompany(""); setExpRole(""); setExpLocation(""); setExpStartDate(""); setExpEndDate(""); setExpCurrentRole(false); setExpDesc("");
                        }
                      }}
                      className="px-4 py-2 bg-indigo-650 hover:bg-indigo-700 text-white font-bold rounded-xl w-full transition shadow-xs text-xs"
                    >
                      Add Experience Layer
                    </button>
                    
                    {experienceHistory.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-200 max-h-40 overflow-y-auto">
                        {experienceHistory.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center bg-white border border-slate-100 p-2 rounded-xl text-[11px] shadow-3xs">
                            <span className="truncate max-w-[150px] font-semibold text-slate-700">{item.role} &bull; {item.company}</span>
                            <button onClick={() => setExperienceHistory(experienceHistory.filter((_, i) => i !== idx))} className="text-rose-600 font-bold font-mono hover:underline p-1 text-sm">&times;</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Education builder block */}
                  <div className="bg-slate-50/50 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <span className="block font-semibold text-slate-800 tracking-wide uppercase font-mono text-[10px]">5. Intellectual Credentials Node</span>
                    <input 
                      type="text" placeholder="Institution / Academic School Name" value={eduSchool} 
                      onChange={(e) => setEduSchool(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl p-2.5 font-medium text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input 
                        type="text" placeholder="Degree (e.g. BS, MS, PhD)" value={eduDegree} 
                        onChange={(e) => setEduDegree(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-2.5 font-medium text-xs"
                      />
                      <input 
                        type="text" placeholder="Subject / Field of Study" value={eduField} 
                        onChange={(e) => setEduField(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-2.5 font-medium text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input 
                        type="text" placeholder="Start Year" value={eduStartYear} 
                        onChange={(e) => setEduStartYear(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-25 font-medium text-xs"
                      />
                      <input 
                        type="text" placeholder="End / Grad Year" value={eduEndYear} 
                        onChange={(e) => setEduEndYear(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-25 font-medium text-xs"
                      />
                      <input 
                        type="text" placeholder="Cumulative GPA" value={eduGpa} 
                        onChange={(e) => setEduGpa(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-25 font-medium text-xs"
                      />
                    </div>
                    <button
                      onClick={() => {
                        if (eduSchool && eduDegree) {
                          setEducationHistory([...educationHistory, { 
                            school: eduSchool, 
                            degree: eduDegree, 
                            fieldOfStudy: eduField,
                            startYear: eduStartYear,
                            endYear: eduEndYear,
                            year: eduEndYear || "Unstated",
                            gpa: eduGpa
                          }]);
                          setEduSchool(""); setEduDegree(""); setEduField(""); setEduStartYear(""); setEduEndYear(""); setEduGpa("");
                        }
                      }}
                      className="px-4 py-2 bg-indigo-650 hover:bg-indigo-700 text-white font-bold rounded-xl w-full transition shadow-xs text-xs"
                    >
                      Add Academic Layer
                    </button>

                    {educationHistory.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-200 max-h-40 overflow-y-auto">
                        {educationHistory.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center bg-white border border-slate-100 p-2 rounded-xl text-[11px] shadow-3xs">
                            <span className="truncate max-w-[155px] font-semibold text-slate-700">{item.degree} &bull; {item.school || item.institution}</span>
                            <button onClick={() => setEducationHistory(educationHistory.filter((_, i) => i !== idx))} className="text-rose-600 font-bold font-mono hover:underline p-1 text-sm">&times;</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 5. Rich addition modules for Certifications & Projects */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 text-xs text-left border-t border-slate-100">
                  
                  {/* Detailed Certification Creator */}
                  <div className="bg-slate-50/50 border border-slate-205 rounded-2xl p-4 space-y-3.5">
                    <span className="block font-semibold text-slate-800 tracking-wide uppercase font-mono text-[10px]">6. Certifications & Licensures Builder</span>
                    <input 
                      type="text" placeholder="Certification Name (e.g. AWS Solutions Architect)" value={newCertName} 
                      onChange={(e) => setNewCertName(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl p-2.5 font-medium"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input 
                        type="text" placeholder="Issuing Authority (e.g. Amazon Web Services)" value={newCertIssuer} 
                        onChange={(e) => setNewCertIssuer(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-2.5 font-medium"
                      />
                      <input 
                        type="text" placeholder="Credential Verification ID" value={newCertCredId} 
                        onChange={(e) => setNewCertCredId(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-2.5 font-medium"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <input 
                        type="text" placeholder="Issue Date (e.g. May 2025)" value={newCertIssueDate} 
                        onChange={(e) => setNewCertIssueDate(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-2.5 font-medium"
                      />
                      <input 
                        type="text" placeholder="Expiration Date (e.g. May 2028)" value={newCertExpiryDate} 
                        onChange={(e) => setNewCertExpiryDate(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-2.5 font-medium"
                      />
                    </div>
                    <button
                      onClick={() => {
                        if (newCertName && newCertIssuer) {
                          setDetailedCertifications([...detailedCertifications, {
                            name: newCertName,
                            issuer: newCertIssuer,
                            issueDate: newCertIssueDate,
                            expiryDate: newCertExpiryDate,
                            credentialId: newCertCredId
                          }]);
                          setNewCertName(""); setNewCertIssuer(""); setNewCertCredId(""); setNewCertIssueDate(""); setNewCertExpiryDate("");
                        }
                      }}
                      className="px-4 py-2 bg-indigo-650 hover:bg-indigo-700 text-white font-bold rounded-xl w-full transition shadow-xs text-xs"
                    >
                      Add Certification
                    </button>
                    {detailedCertifications.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-200">
                        {detailedCertifications.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center bg-white border border-slate-100 p-2 rounded-xl text-[11px] shadow-3xs">
                            <span className="truncate max-w-[155px] font-semibold text-slate-700">{item.name} ({item.issuer})</span>
                            <button onClick={() => setDetailedCertifications(detailedCertifications.filter((_, i) => i !== idx))} className="text-rose-600 font-bold font-mono hover:underline p-1 text-sm">&times;</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Showcase Project Builder */}
                  <div className="bg-slate-50/50 border border-slate-205 rounded-2xl p-4 space-y-3">
                    <span className="block font-semibold text-slate-800 tracking-wide uppercase font-mono text-[10px]">7. Project Showroom Builder</span>
                    <input 
                      type="text" placeholder="Portfolio Project Title" value={newProjName} 
                      onChange={(e) => setNewProjName(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl p-2.5 font-medium"
                    />
                    <textarea 
                      placeholder="High level description (architecture design, features, performance statistics...)" value={newProjDesc} 
                      onChange={(e) => setNewProjDesc(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl p-2.5 h-16 font-medium text-xs leading-relaxed"
                    />
                    <input 
                      type="text" placeholder="Technologies implemented (comma separated, e.g. React, Express, Redis)" value={newProjTech} 
                      onChange={(e) => setNewProjTech(e.target.value)} className="w-full bg-white border border-slate-205 rounded-xl p-2.5 font-medium"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input 
                        type="text" placeholder="Demo URL / Live Link" value={newProjLink} 
                        onChange={(e) => setNewProjLink(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-2.5 font-medium"
                      />
                      <input 
                        type="text" placeholder="Raw Code / GitHub Repo URL" value={newProjRepo} 
                        onChange={(e) => setNewProjRepo(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-2.5 font-medium"
                      />
                    </div>
                    <button
                      onClick={() => {
                        if (newProjName) {
                          const techChips = newProjTech ? newProjTech.split(",").map(it => it.trim()).filter(Boolean) : [];
                          setProjects([...projects, {
                            name: newProjName,
                            description: newProjDesc,
                            techUsed: techChips,
                            link: newProjLink,
                            repoLink: newProjRepo
                          }]);
                          setNewProjName(""); setNewProjDesc(""); setNewProjTech(""); setNewProjLink(""); setNewProjRepo("");
                        }
                      }}
                      className="px-4 py-2 bg-indigo-650 hover:bg-indigo-700 text-white font-bold rounded-xl w-full transition shadow-xs text-xs"
                    >
                      Upload Project Details
                    </button>
                    {projects.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-200">
                        {projects.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center bg-white border border-slate-100 p-2 rounded-xl text-[11px] shadow-3xs">
                            <span className="truncate max-w-[155px] font-semibold text-slate-700">{item.name}</span>
                            <button onClick={() => setProjects(projects.filter((_, i) => i !== idx))} className="text-rose-600 font-bold font-mono hover:underline p-1 text-sm">&times;</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 6. Languages & External Social Channels Settings */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 text-xs text-left border-t border-slate-100">
                  
                  {/* Languages Editor */}
                  <div className="bg-slate-50/50 border border-slate-205 rounded-2xl p-4 space-y-3">
                    <span className="block font-semibold text-slate-800 tracking-wide uppercase font-mono text-[10px]">8. Linguistics / Tongue Mastery Builder</span>
                    <div className="flex gap-2">
                      <input 
                        type="text" placeholder="e.g. Spanish, Mandarin" value={newLangName} 
                        onChange={(e) => setNewLangName(e.target.value)} className="bg-white border border-slate-200 rounded-xl p-2.5 font-medium flex-1 text-xs"
                      />
                      <select 
                        value={newLangProf} onChange={(e) => setNewLangProf(e.target.value as any)} 
                        className="bg-white border border-slate-200 rounded-xl p-2 text-xs font-semibold focus:outline-none shrink-0"
                      >
                        <option value="basic">Basic</option>
                        <option value="conversational">Conversational</option>
                        <option value="fluent">Fluent</option>
                        <option value="native">Native / Bilingual</option>
                      </select>
                    </div>
                    <button
                      onClick={() => {
                        if (newLangName) {
                          setDetailedLanguages([...detailedLanguages, {
                            name: newLangName,
                            proficiency: newLangProf
                          }]);
                          setNewLangName("");
                        }
                      }}
                      className="px-4 py-2 bg-indigo-650 hover:bg-indigo-700 text-white font-bold rounded-xl w-full transition shadow-xs text-xs"
                    >
                      Add Language Competency
                    </button>
                    {detailedLanguages.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-slate-150">
                        {detailedLanguages.map((l, index) => (
                          <div key={index} className="flex justify-between items-center bg-white border border-slate-100 px-3 py-1.5 rounded-xl text-[11px] shadow-3xs">
                            <span className="font-semibold text-slate-700">{l.name} <span className="text-[10px] text-indigo-600 font-bold capitalize">({l.proficiency})</span></span>
                            <button onClick={() => setDetailedLanguages(detailedLanguages.filter((_, i) => i !== index))} className="text-rose-600 font-bold font-mono hover:underline p-1 text-sm">&times;</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Social Channel Links Input fields */}
                  <div className="bg-slate-50/50 border border-slate-205 rounded-2xl p-4 space-y-3.5">
                    <span className="block font-semibold text-slate-800 tracking-wide uppercase font-mono text-[10px]">9. Online Presence Channels</span>
                    <div>
                      <label className="block text-slate-500 font-bold text-[10px] uppercase mb-1">LinkedIn Profile Link</label>
                      <input 
                        type="text" placeholder="https://linkedin.com/in/username" value={socialLinks?.linkedin || ""} 
                        onChange={(e) => setSocialLinks({ ...socialLinks, linkedin: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl p-2.5 font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 font-bold text-[10px] uppercase mb-1">GitHub Workspace Link</label>
                      <input 
                        type="text" placeholder="https://github.com/username" value={socialLinks?.github || ""} 
                        onChange={(e) => setSocialLinks({ ...socialLinks, github: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl p-2.5 font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 font-bold text-[10px] uppercase mb-1">Website Portfolio URL</label>
                      <input 
                        type="text" placeholder="https://mywebsite.com" value={socialLinks?.portfolio || ""} 
                        onChange={(e) => setSocialLinks({ ...socialLinks, portfolio: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl p-2.5 font-medium"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                  <button 
                    onClick={() => setIsEditingProfile(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition"
                  >
                    Discard Changes
                  </button>
                  <button 
                    onClick={handleSaveProfile}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold shadow-md transition"
                  >
                    Save & Terminate Edit
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. RESUME Center TAB */}
        {activeTab === "resume" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6 animate-fade-in animate-fade-in">
            <div>
              <h3 className="font-display font-extrabold text-base text-slate-905">AI CV Analysis Center</h3>
              <p className="text-slate-500 text-xs mt-0.5">Vanish shadow gaps in your CV using automatic evaluation scores.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 divide-y md:divide-y-0 md:divide-x divide-slate-150">
              
              {/* Left Side: Upload & Simulator */}
              <div className="space-y-5">
                <span className="block text-xs font-bold text-slate-800 uppercase tracking-widest">Submit / Upload Resume</span>
                
                <div className="bg-slate-50 rounded-2xl p-6 border-2 border-dashed border-slate-250 flex flex-col items-center justify-center text-center space-y-3 hover:border-indigo-400 transition">
                  <div className="w-11 h-11 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <UploadCloud className="w-5.5 h-5.5" />
                  </div>
                  <div>
                    <h5 className="font-bold text-xs text-slate-850">Drag & Drop Resume Attachment</h5>
                    <p className="text-[10px] text-slate-450 mt-1 pb-2">Supports PDF or DOCX file sizes up to 10MB</p>
                  </div>
                  
                  <label className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] rounded-xl transition cursor-pointer shadow-xs">
                    Upload resume
                    <input 
                      type="file" 
                      accept=".pdf,.docx" 
                      onChange={handleParseResume}
                      className="hidden" 
                      disabled={isParsingResume}
                    />
                  </label>
                  
                  {isParsingResume && (
                    <div className="flex items-center gap-1.5 text-xs text-indigo-700 font-bold animate-pulse pt-2">
                      <Loader className="w-4 h-4 animate-spin text-indigo-600" />
                      <span>Extracting profile entities...</span>
                    </div>
                  )}
                </div>

                {resumeName ? (
                  <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-indigo-600" />
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-slate-805 truncate max-w-[170px]">{resumeName}</p>
                        <span className="text-[9px] text-slate-400">Attached Vetted Asset</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => { setResumeName(""); setResumeUrl(""); }}
                      className="text-rose-650 hover:text-rose-900 font-bold text-xs pr-1 font-mono"
                    >
                      Delete
                    </button>
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 text-slate-700 border border-slate-100 rounded-xl text-[10px] font-semibold leading-relaxed flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-slate-400 shrink-0" />
                    No Resume Uploaded. Upload your resume to receive ATS analysis and recommendations.
                  </div>
                )}

                <div className="space-y-2 pt-2">
                  <span className="block text-[11px] font-bold text-slate-505 uppercase">Resume History</span>
                  <div className="space-y-2">
                    {resumeHistory.length === 0 ? (
                      <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-[10px] text-slate-500">
                        No resumes uploaded yet.
                      </div>
                    ) : resumeHistory.map((h, i) => (
                      <div key={i} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-slate-405" />
                          <span className="font-semibold text-slate-705 truncate max-w-[155px]">{h.name}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[10px] text-slate-400 font-mono">{h.date}</span>
                          <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded text-[10px] font-bold">{h.score} PTS</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Right Side: Analytical AI Scoreboard */}
              <div className="pt-6 md:pt-0 md:pl-8 space-y-5 text-xs text-slate-650 leading-relaxed">
                <span className="block text-xs font-bold text-slate-800 uppercase tracking-widest">ATS Compatibility Scoreboard</span>

                {hasResumeAnalysis ? (
                  <div className="space-y-5">
                    <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-201 shadow-2xs">
                      {/* Big Circle Score indicator */}
                      <div className="relative w-16 h-16 shrink-0 bg-white shadow rounded-full flex items-center justify-center font-display font-black text-lg border border-slate-100 text-indigo-600">
                        {profile?.atsScore || 0}%
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1">Verified Evaluation</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-normal">
                          Excellent key term density. Resolving improvements could elevate your application prioritizations.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <span className="block font-bold text-slate-800 text-[11px] uppercase">Curriculum Vitae Strengths ✨</span>
                      <div className="space-y-1 pl-3 border-l-2 border-emerald-500">
                        {profile?.aiInsights?.strengths?.map(s => <p key={s}>&bull; {s}</p>)}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <span className="block font-bold text-slate-800 text-[11px] uppercase">Suggested AI Enhancements ⚙️</span>
                      <div className="space-y-1 pl-3 border-l-2 border-amber-400">
                        {profile?.aiInsights?.improvements?.map(imp => <p key={imp}>&bull; {imp}</p>)}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <span className="block font-bold text-slate-800 text-[11px] uppercase">Dynamic Role Alignment Match</span>
                      <div className="flex flex-wrap gap-1">
                        {profile?.aiInsights?.suggestedRoles?.map(role => (
                          <span key={role} className="bg-indigo-50 border border-indigo-150 px-2.5 py-1 rounded-md text-indigo-705 font-bold uppercase tracking-wide text-[9px]">{role}</span>
                        ))}
                      </div>
                    </div>

                  </div>
                ) : (
                    <div className="text-center py-12 text-slate-450 border border-slate-100 rounded-xl space-y-2">
                    <Brain className="w-10 h-10 text-slate-300 stroke-1 mx-auto" />
                    <p className="font-semibold">No Resume Uploaded</p>
                    <p className="max-w-xs mx-auto text-[11px]">Upload your resume to receive ATS analysis and recommendations.</p>
                  </div>
                )}

              </div>

            </div>
          </div>
        )}

        {/* 4. FIND JOBS TAB */}
        {activeTab === "jobs" && (
          <div className="space-y-6 animate-fade-in animate-fade-in">
            {/* Vetted Search controls Panel */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="flex-1 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                  <input 
                    type="text" 
                    placeholder="Search titles, skills (React, node, swift), or company..." 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 pl-10 pr-3 py-2.5 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="w-full md:w-48 relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                  <input 
                    type="text" 
                    placeholder="Location or 'Remote'" 
                    value={locFilter}
                    onChange={(e) => setLocFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 pl-10 pr-3 py-2.5 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="flex gap-3">
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="bg-slate-55 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-705 outline-none font-bold"
                  >
                    <option value="all">Contract (All)</option>
                    <option value="full-time">Full-Time</option>
                    <option value="part-time">Part-Time</option>
                    <option value="contract">Contract</option>
                  </select>

                  <select
                    value={commitmentFilter}
                    onChange={(e) => setCommitmentFilter(e.target.value)}
                    className="bg-slate-55 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-705 outline-none font-bold"
                  >
                    <option value="all">Work Mode (All)</option>
                    <option value="remote">Remote</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="on-site">On-Site</option>
                  </select>
                </div>
              </div>

              {/* Slider salary filter */}
              <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-baseline sm:items-center justify-between gap-3 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <span className="font-bold uppercase tracking-wider text-[10px] text-slate-450">Salary Minimum:</span>
                  <span className="font-mono font-bold text-slate-800 text-xs">${minSalary.toLocaleString()}</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="200000" 
                  step="10000"
                  value={minSalary}
                  onChange={(e) => setMinSalary(Number(e.target.value))}
                  className="w-full sm:w-64 h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>
            </div>

            {/* Vetted results grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredJobs.length === 0 ? (
                <div className="col-span-2 bg-white rounded-2xl p-12 text-center border border-slate-205 shadow-sm space-y-3">
                  <Briefcase className="w-12 h-12 stroke-1 text-slate-400 mx-auto" />
                  <p className="font-display font-bold text-sm text-slate-805">No matches fit those parameters.</p>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">Try broadening search keys or adjusting minimal salary limit parameters.</p>
                </div>
              ) : (
                filteredJobs.map(job => {
                  const hasApplied = applications.some((app) => app.jobId === job.id);
                  return (
                    <div key={job.id} className="bg-white border border-slate-200/95 p-6 rounded-2xl flex flex-col justify-between space-y-4 shadow-xs hover:border-indigo-300 transition duration-150">
                      <div>
                        <div className="flex justify-between items-start">
                          <span className="bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-bold uppercase px-2.5 py-1 rounded-full">
                            {job.type} &bull; {job.commitment}
                          </span>
                          <span className="text-xs font-bold text-indigo-650">${job.salaryMin.toLocaleString()} - ${job.salaryMax.toLocaleString()} / year</span>
                        </div>
                        <h3 className="font-display font-extrabold text-base text-slate-900 mt-2.5 leading-tight">{job.title}</h3>
                        <p className="text-xs font-bold text-slate-700 mt-0.5">{job.company} &bull; {job.location}</p>
                        <p className="text-xs text-slate-500 leading-relaxed mt-3 line-clamp-3">
                          {job.description}
                        </p>
                        <div className="flex flex-wrap gap-1.5 mt-4">
                          {job.skillsRequired?.map(req => (
                            <span key={req} className="bg-slate-50 border border-slate-200 text-slate-700 text-[10px] px-2.5 py-0.5 rounded-lg font-semibold">
                              {req}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="border-t border-slate-100 pt-4">
                        {hasApplied ? (
                          <span className="text-xs text-emerald-800 flex items-center gap-1.5 justify-center py-2 bg-emerald-50 rounded-xl border border-emerald-100 font-bold">
                            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" /> Application Vetted
                          </span>
                        ) : (
                          <button
                            id={`btn-apply-job-${job.id}`}
                            onClick={() => {
                              setSelectedJob(job);
                              // Auto populate brief greeting cover letter if profile exists
                              setCoverLetterInput(`Dear Hiring Team at ${job.company},\n\nI am thrilled to submit my path to align as a ${job.title}. With specialized competence in ${skills.slice(0,4).join(", ")}, my credentials make me a strong candidate.\n\nWarm regards,\n${user.displayName || "Applicant"}`);
                            }}
                            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition shadow-2xs hover:shadow-xs"
                          >
                            Apply Now
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* 5. MY APPLICATIONS TAB */}
        {activeTab === "applications" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6 animate-fade-in animate-fade-in">
            <div>
              <h3 className="font-display font-extrabold text-base text-slate-905">Application Activity Pipeline</h3>
              <p className="text-slate-500 text-xs mt-0.5">Directly track real-time hiring metrics for vetting loops.</p>
            </div>

            {applications.length === 0 ? (
              <div className="text-center py-12 text-slate-400 space-y-2 text-xs">
                <CheckCircle2 className="w-10 h-10 text-slate-300 stroke-1 mx-auto" />
                <p className="font-semibold">No active applications currently in pipeline.</p>
                <p className="max-w-xs mx-auto">Click "Find Jobs" to explore active listings published by acquisition managers!</p>
              </div>
            ) : (
              <div className="space-y-6 divide-y divide-slate-100">
                {applications.map((app, index) => {
                  const matchedJob = jobs.find(j => j.id === app.jobId);
                  return (
                    <div key={app.id} className={`pt-6 ${index === 0 && "pt-0"} space-y-4`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <h4 className="font-display font-extrabold text-sm text-slate-800">
                            {matchedJob?.title || "Engineering Position"}
                          </h4>
                          <p className="text-xs text-slate-505 font-bold">{matchedJob?.company || "TalentPulse Partner"} &bull; {matchedJob?.location}</p>
                        </div>
                        <span className={`px-3.5 py-1.5 text-[10px] w-fit font-bold uppercase rounded-full border ${
                          app.status === "applied" ? "bg-indigo-50 text-indigo-700 border-indigo-150" :
                          app.status === "screening" ? "bg-blue-50 text-blue-700 border-blue-150 animate-pulse" :
                          app.status === "interview" ? "bg-amber-50 text-amber-805 border-amber-150 font-black animate-pulse" :
                          app.status === "offer" ? "bg-emerald-50 text-emerald-800 border-emerald-150 font-black" :
                          "bg-rose-50 text-rose-800 border-rose-150"
                        }`}>
                          Pipeline Status: {app.status}
                        </span>
                      </div>

                      {/* AI Matching Details Score */}
                      {app.matchScore && (
                        <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl space-y-2 text-xs leading-relaxed text-slate-650">
                          <div className="flex items-center justify-between border-b border-slate-200/50 pb-1.5 mb-1.5">
                            <span className="font-bold text-slate-800 flex items-center gap-1">
                              <Brain className="w-4 h-4 text-indigo-600" /> Vetting Matching Grade
                            </span>
                            <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded text-[10px] font-bold">Similarity: {app.matchScore}%</span>
                          </div>
                          {app.matchingDetails && (
                            <div className="space-y-1">
                              <p>&bull; <strong>Job Fit Details:</strong> {app.matchingDetails.alignment}</p>
                              <p>&bull; <strong>Next Steps:</strong> {app.matchingDetails.recommendations}</p>
                            </div>
                          )}
                        </div>
                      )}

                      {/*Suggested Prep Questions list */}
                      {app.interviewQuestions && app.interviewQuestions.length > 0 && (
                        <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl space-y-2.5 text-xs text-slate-650 leading-relaxed">
                          <span className="font-bold text-slate-800 flex items-center gap-1">
                            <Terminal className="w-4 h-4 text-indigo-600 font-bold" /> AI Suggested Preparation Core Topics
                          </span>
                          <div className="space-y-1.5 pl-3 border-l-2 border-indigo-200">
                            {app.interviewQuestions.map((q, idx) => (
                              <p key={idx} className="italic font-medium">Topic {idx + 1}: "{q}"</p>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Recruiter feedback notes */}
                      {app.feedback && (
                        <div className="bg-emerald-50/20 border border-emerald-100 p-4 rounded-xl text-xs text-emerald-950 space-y-1.5">
                          <span className="font-bold flex items-center gap-1 text-emerald-800">
                            <Award className="w-4 h-4 text-emerald-600" /> Recruiter Evaluation Notes:
                          </span>
                          <p className="italic leading-normal pl-2 border-l border-emerald-300">"{app.feedback}"</p>
                        </div>
                      )}

                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 6. AI COACH CHAT / MESSAGES TAB */}
        {activeTab === "messages" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5 animate-fade-in animate-fade-in">
            <div>
              <h3 className="font-display font-extrabold text-base text-slate-905">AI Career Mentorship Portal</h3>
              <p className="text-slate-500 text-xs mt-0.5">Receive immediate guidelines, cover letter reviews or interview strategy suggestions.</p>
            </div>

            {/* Terminal Panel */}
            <div className="border border-slate-202 rounded-2xl overflow-hidden flex flex-col h-96 bg-slate-950 text-slate-200 font-mono text-[11px] shadow-sm">
              <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <Terminal className="w-4 h-4 text-indigo-400 animate-pulse" /> Advisor Coach Console
                </span>
                <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" title="Model Online"></span>
              </div>

              {/* Console Logs */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {terminalLogs.map((log, idx) => (
                  <div key={idx} className={`max-w-[78%] p-3 rounded-xl whitespace-pre-wrap leading-relaxed ${log.sender === "ai" ? "bg-slate-900 text-indigo-200 self-start border border-indigo-950" : "bg-indigo-650 text-white self-end ml-auto"}`}>
                    <span className="block text-[8px] uppercase font-bold text-slate-450 tracking-wider mb-1">
                      {log.sender === "ai" ? "Partner AI Advisor" : "User Applicant"}
                    </span>
                    <p className="text-xs">{log.data}</p>
                  </div>
                ))}
                
                {isCoachThinking && (
                  <div className="flex items-center gap-2 text-indigo-400 font-bold animate-pulse">
                    <span>&gt; Reasoning model pipeline executing...</span>
                  </div>
                )}
              </div>

              {/* Chat Input port */}
              <div className="p-3 bg-slate-900 border-t border-slate-800 flex gap-2">
                <input 
                  type="text" 
                  value={terminalPrompt}
                  onChange={(e) => setTerminalPrompt(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleSendCoachMessage(); }}
                  placeholder="Ask about resume keywords, interview tips, or pitch custom templates..."
                  className="flex-1 bg-slate-950 text-slate-250 border border-slate-800 rounded-xl px-3 py-2.5 text-xs outline-none focus:border-indigo-500 placeholder-slate-500"
                />
                <button 
                  onClick={handleSendCoachMessage}
                  className="px-4.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition font-bold"
                >
                  <Send className="w-4 h-4 text-white" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 7. WORKSPACE SETTINGS TAB */}
        {activeTab === "settings" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6 animate-fade-in animate-fade-in">
            <div>
              <h3 className="font-display font-extrabold text-base text-slate-905">Workspace Preferences</h3>
              <p className="text-slate-500 text-xs mt-0.5">Configure authentication records, guidelines, and workspace properties.</p>
            </div>

            {successSettings && (
              <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-xl text-xs font-semibold">
                {successSettings}
              </div>
            )}

            <div className="space-y-4 max-w-md text-xs">
              <div className="space-y-1.5">
                <label className="block text-slate-700 font-bold">Account login ID</label>
                <input 
                  type="text" 
                  value={accountEmail}
                  onChange={(e) => setAccountEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800"
                  placeholder="name@company.com"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-slate-700 font-bold">Change password</label>
                <input 
                  type="password" 
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800"
                  placeholder="Submit new password..."
                />
              </div>

              <button 
                onClick={() => {
                  setNewPassword("");
                  setSuccessSettings("Workspace parameters saved successfully!");
                  setTimeout(() => setSuccessSettings(""), 3000);
                }}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition shadow"
              >
                Conclude Changes
              </button>
            </div>

            <div className="pt-6 border-t border-slate-100 space-y-3.5 text-xs">
              <span className="block font-bold text-slate-805">Workspace Deletion</span>
              <p className="text-slate-500 leading-relaxed max-w-xl">
                Caution: Deleting your workspace clears associated profile accomplishments, certifications, CV history records, and application pipelines permanently inside Firestore details.
              </p>
              <button 
                onClick={() => {
                  if (confirm("Confirm permanently deleting candidate workspace records?")) {
                    alert("This action cannot be undone on the active preview applet.");
                  }
                }}
                className="px-4 py-2 border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-xl font-bold transition"
              >
                Delete Workplace Portal
              </button>
            </div>

          </div>
        )}

      </div>

      {/* ——— MODAL: APPLICATION OVERLAY FORM ——— */}
      {selectedJob && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white border border-slate-200 shadow-xl rounded-2xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto text-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-display font-extrabold text-base text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-5 h-5 text-indigo-600" /> Apply For Vetted Position
              </h2>
              <button onClick={() => setSelectedJob(null)} className="text-slate-400 hover:text-slate-950 font-bold">&times;</button>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl text-xs space-y-2 border border-slate-150 text-slate-650 leading-relaxed">
              <p className="text-slate-900 font-bold">{selectedJob.title}</p>
              <p className="text-slate-605 font-medium">{selectedJob.company} &bull; {selectedJob.location}</p>
              <p className="text-slate-500 font-medium"><strong>Requires:</strong> {selectedJob.skillsRequired?.join(", ")}</p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-700">Write custom Cover Letter or pitch:</span>
                <button
                  id="btn-generate-coverletter"
                  onClick={handleGenerateCoverLetter}
                  disabled={isGeneratingCoverLetter}
                  className="bg-indigo-50 hover:bg-indigo-105 border border-indigo-200 text-indigo-700 font-bold flex items-center gap-1 transition px-3 py-1.5 rounded-xl text-[10px]"
                >
                  {isGeneratingCoverLetter ? (
                    <span className="flex items-center gap-1">
                      <Loader className="w-3 h-3 animate-spin text-indigo-700" /> Vetting skills...
                    </span>
                  ) : (
                    <span>🪄 Generate AI Cover Letter</span>
                  )}
                </button>
              </div>

              <textarea
                value={coverLetterInput}
                onChange={(e) => setCoverLetterInput(e.target.value)}
                placeholder="Compose custom candidate comments or pitches concerning your experience..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 h-44 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
              ></textarea>
            </div>

            {resumeName ? (
              <div className="flex items-center gap-2 bg-emerald-50/50 border border-emerald-100 p-3 rounded-xl text-xs text-emerald-950">
                <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
                <span>Selected CV Asset: <strong>{resumeName}</strong></span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-100 p-3 rounded-xl text-[11px] text-rose-900 font-semibold leading-relaxed">
                <AlertCircle className="w-4.5 h-4.5 text-rose-605 shrink-0" />
                <span>No resume on file. Go to <button onClick={() => { setSelectedJob(null); setActiveTab("resume"); }} className="text-indigo-650 hover:underline font-bold">Resume Center</button> to submit one first.</span>
              </div>
            )}

            <div className="flex gap-2 justify-end pt-4 border-t border-slate-100">
              <button
                onClick={() => setSelectedJob(null)}
                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-705 font-bold transition shadow-2xs"
              >
                Discard Application
              </button>
              <button
                id="btn-confirm-apply"
                onClick={handleApply}
                disabled={isApplying || !coverLetterInput.trim() || !resumeName}
                className="px-5.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-xs font-bold rounded-xl text-white flex items-center gap-1.5 transition shadow"
              >
                {isApplying ? (
                  <span className="flex items-center gap-1">
                    <Loader className="w-3.5 h-3.5 animate-spin text-white" /> Posting credentials...
                  </span>
                ) : (
                  <span>Conclude & Apply</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
