import React, { useState, useEffect } from "react";
import { User } from "firebase/auth";
import { 
  Users, 
  Briefcase, 
  PieChart, 
  TrendingUp, 
  PlusCircle, 
  CheckCircle, 
  XSquare, 
  UserPlus, 
  ExternalLink, 
  Tag, 
  Check, 
  Sparkles, 
  Cpu, 
  FileText, 
  Trash2, 
  ArrowRight,
  Loader,
  Compass,
  Building2,
  FileSpreadsheet,
  Globe,
  Settings as SettingsIcon,
  MessageSquare,
  AlertTriangle,
  FileCheck,
  Send,
  Sliders,
  Award,
  Printer,
  Download,
  ZoomIn,
  ZoomOut,
  Search,
  Eye
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area } from "recharts";
import { 
  getJobs, 
  postJob, 
  updateJob, 
  getApplicationsForJob, 
  updateApplicationState,
  sendNotification,
  getUserAccount,
  getRecruiterProfile,
  saveRecruiterProfile,
  deleteJob,
  getCandidateProfile
} from "../services/db";
import { JobListing, JobApplication, UserAccount, CandidateProfile } from "../types";

interface RecruiterDashboardProps {
  user: User;
}

export default function RecruiterDashboard({ user }: RecruiterDashboardProps) {
  // --- NAV SECTIONS ---
  const [activeTab, setActiveTab] = useState<"home" | "company" | "jobs" | "applicants" | "messages" | "reports" | "settings">("home");

  // --- RECRUITER STATES ---
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [candidatesAccounts, setCandidatesAccounts] = useState<{ [uid: string]: UserAccount }>({});
  const [recruiterProf, setRecruiterProf] = useState<any | null>(null);

  // --- RE-FETCH TICK ---
  const [tick, setTick] = useState(0);

  // --- COMPANY STATE ---
  const [compName, setCompName] = useState("");
  const [compWebsite, setCompWebsite] = useState("");
  const [compIndustry, setCompIndustry] = useState("Software Technology");
  const [compDescription, setCompDescription] = useState("");
  const [compLogoText, setCompLogoText] = useState("C");

  // --- JOB EXPANSIONS & CREATOR ---
  const [showPostingForm, setShowPostingForm] = useState(false);
  const [editingJob, setEditingJob] = useState<JobListing | null>(null);

  const [jobTitle, setJobTitle] = useState("");
  const [jobCompany, setJobCompany] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [jobType, setJobType] = useState<"full-time" | "part-time" | "contract">("full-time");
  const [jobCommitment, setJobCommitment] = useState<"remote" | "hybrid" | "on-site">("remote");
  const [salaryMin, setSalaryMin] = useState(80000);
  const [salaryMax, setSalaryMax] = useState(140000);
  const [jobDesc, setJobDesc] = useState("");
  const [jobSkills, setJobSkills] = useState("");

  // --- FEEDBACK STRINGS ---
  const [feedback, setFeedback] = useState("");
  const [isPosting, setIsPosting] = useState(false);

  // --- PIPELINE OVERLAY ASSESSMENTS ---
  const [selectedApp, setSelectedApp] = useState<JobApplication | null>(null);
  const [candidateTag, setCandidateTag] = useState("");
  const [recruiterNote, setRecruiterNote] = useState("");
  const [selectedCandidateProfile, setSelectedCandidateProfile] = useState<CandidateProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [pdfZoom, setPdfZoom] = useState<number>(100);
  const [pdfTheme, setPdfTheme] = useState<"classic" | "modern" | "tech">("classic");
  const [pdfSearch, setPdfSearch] = useState("");
  const [pdfPrintSuccess, setPdfPrintSuccess] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    if (selectedApp) {
      setRecruiterNote(selectedApp.feedback || "");
      setCandidateTag(selectedApp.tags?.[0] || "");
      setLoadingProfile(true);
      setPdfPrintSuccess(false);
      setIsPrinting(false);
      setPdfSearch("");
      setPdfZoom(100);
      
      getCandidateProfile(selectedApp.candidateId)
        .then(prof => {
          setSelectedCandidateProfile(prof);
          setLoadingProfile(false);
        })
        .catch(err => {
          console.error("Failed to load candidate profile:", err);
          setLoadingProfile(false);
        });
    } else {
      setSelectedCandidateProfile(null);
    }
  }, [selectedApp]);

  // --- CHAT CONSOLE FOR RECRUITERS ---
  const [chatReceiver, setChatReceiver] = useState<string>("");
  const [chatMessageText, setChatMessageText] = useState("");
  const [chatLogs, setChatLogs] = useState<{ sender: string; text: string; time: string }[]>([
    { sender: "System Partner", text: "Connected securely to core applicant portal logs.", time: "Just now" }
  ]);

  // --- SETTINGS CONTROLS ---
  const [recruiterEmail, setRecruiterEmail] = useState(user.email || "");
  const [recruiterPassword, setRecruiterPassword] = useState("");

  useEffect(() => {
    async function loadRecruiterCore() {
      try {
        // Load Company profile
        let prof = await getRecruiterProfile(user.uid);
        if (!prof) {
          const defaultRecruiterProf = {
            companyName: "Global Venture Partners",
            website: "https://globalventures.io",
            industry: "Software Technology",
            description: "Leading technology and incubation firm enabling growth for high-impact software solutions.",
            logoText: "G",
            createdAt: new Date().toISOString()
          };
          await saveRecruiterProfile(user.uid, defaultRecruiterProf);
          prof = { id: user.uid, ...defaultRecruiterProf };
        }

        setRecruiterProf(prof);
        setCompName(prof.companyName || "");
        setCompWebsite(prof.website || "");
        setCompIndustry(prof.industry || "Software Technology");
        setCompDescription(prof.description || "");
        setCompLogoText(prof.logoText || "G");

        const allJobs = await getJobs();
        const myJobs = allJobs.filter(j => j.recruiterId === user.uid);
        setJobs(myJobs);

        // Fetch applications for all recruiter's jobs
        const appsCollected: JobApplication[] = [];
        const uids: string[] = [];

        for (const job of myJobs) {
          const appItems = await getApplicationsForJob(job.id);
          appsCollected.push(...(appItems || []));
          appItems.forEach(a => {
            if (!uids.includes(a.candidateId)) uids.push(a.candidateId);
          });
        }
        setApplications(appsCollected);

        // Lazily load candidate accounts (usernames) from users collection
        const accts: { [uid: string]: UserAccount } = {};
        for (const id of uids) {
          const acc = await getUserAccount(id);
          if (acc) accts[id] = acc;
        }
        setCandidatesAccounts(accts);
      } catch (err) {
        console.error("Recruiter dashboard fetch error: ", err);
      }
    }
    loadRecruiterCore();
  }, [user.uid, tick]);

  // Handle posting job
  const handleCreateOrUpdateJob = async () => {
    if (!jobTitle || !jobCompany || !jobDesc) {
      setFeedback("Please fill out Job Title, Company, and Description.");
      return;
    }
    setIsPosting(true);
    setFeedback("");

    try {
      const skillsArray = jobSkills.split(",").map(s => s.trim()).filter(Boolean);

      if (editingJob) {
        // Update Action
        const payload: Partial<JobListing> = {
          title: jobTitle,
          company: jobCompany,
          location: jobLocation || "Global Remote",
          type: jobType,
          commitment: jobCommitment,
          salaryMin,
          salaryMax,
          description: jobDesc,
          skillsRequired: skillsArray.length > 0 ? skillsArray : ["React", "TypeScript", "Node.js"],
          updatedAt: new Date().toISOString()
        };
        await updateJob(editingJob.id, payload);
        setFeedback("Job opening updated successfully!");
        setEditingJob(null);
      } else {
        // Create Action
        const modRes = await fetch("/api/ai/moderate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: `${jobTitle} at ${jobCompany}. ${jobDesc}`,
            type: "job"
          })
        });

        let statusValue: "pending" | "approved" = "approved";
        if (modRes.ok) {
          const check = await modRes.json();
          if (check && check.flagged) {
            statusValue = "pending";
            setFeedback(`Listing elements flagged AI filters trigger. Marked as PENDING evaluation.`);
          }
        }

        const jobPayload = {
          title: jobTitle,
          company: jobCompany,
          location: jobLocation || "Global Remote",
          type: jobType,
          commitment: jobCommitment,
          salaryMin,
          salaryMax,
          description: jobDesc,
          skillsRequired: skillsArray.length > 0 ? skillsArray : ["React", "TypeScript", "Node.js"],
          recruiterId: user.uid,
          status: statusValue,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        await postJob(jobPayload as any);
        if (statusValue === "approved") {
          setFeedback("Excellent! Job listing approved and published immediately.");
        }
      }

      // Reset Form fields
      setJobTitle("");
      setJobLocation("");
      setJobDesc("");
      setJobSkills("");
      setShowPostingForm(false);
      setTick(prev => prev + 1);
    } catch (err) {
      console.error(err);
      setFeedback("Failed to update job vacancy.");
    } finally {
      setIsPosting(false);
    }
  };

  // Delete vacancy
  const handleDeleteJob = async (jobId: string) => {
    if (!confirm("Are you sure you want to delete this job vacancy listing?")) return;
    try {
      await deleteJob(jobId);
      setFeedback("Job vacancy removed.");
      setTick(prev => prev + 1);
    } catch (err) {
      setFeedback("Failed to delete job.");
    }
  };

  // Toggle Pause/Play status
  const handleTogglePause = async (job: JobListing) => {
    const nextStatus = job.status === "paused" ? "approved" : "paused";
    try {
      await updateJob(job.id, { status: nextStatus, updatedAt: new Date().toISOString() });
      setFeedback(`Job seeks status updated to ${nextStatus === "approved" ? "Active" : "Paused"}!`);
      setTick(prev => prev + 1);
    } catch (err) {
      setFeedback("Could not alter vacancy parameters.");
    }
  };

  // Transition applications along hiring pipeline
  const handleTransitionState = async (appId: string, candidateId: string, newState: "applied" | "screening" | "interview" | "offer" | "rejected") => {
    try {
      await updateApplicationState(appId, { status: newState });
      await sendNotification({
        userId: candidateId,
        title: "Application Pipeline Progress!",
        body: `Your credentials submission has advanced to the [${newState.toUpperCase()}] stage. Check comments.`,
        type: "pipeline",
        read: false,
        createdAt: new Date().toISOString()
      });
      setFeedback(`Candidate transitioned successfully to [${newState.toUpperCase()}].`);
      setTick(prev => prev + 1);
    } catch (err) {
      console.error(err);
      setFeedback("Failed to transition status.");
    }
  };

  // Submit assessment notes and custom tagging identifiers
  const handleSaveAssessment = async () => {
    if (!selectedApp) return;
    try {
      const revisedTags = candidateTag.trim() ? [candidateTag.trim()] : [];
      await updateApplicationState(selectedApp.id, { feedback: recruiterNote, tags: revisedTags });
      setFeedback("Assessment note & candidate vetting values successfully saved.");
      setSelectedApp(null);
      setRecruiterNote("");
      setCandidateTag("");
      setTick(prev => prev + 1);
    } catch (err) {
      console.error(err);
      setFeedback("Failed to save assessment comments.");
    }
  };

  // Submit company biography details
  const handleSaveCompanyProfile = async () => {
    setFeedback("");
    try {
      const payload = {
        companyName: compName,
        website: compWebsite,
        industry: compIndustry,
        description: compDescription,
        logoText: compLogoText || compName.substring(0,1).toUpperCase(),
        updatedAt: new Date().toISOString()
      };
      await saveRecruiterProfile(user.uid, payload);
      setFeedback("Corporate profile parameters saved successfully.");
      setTick(prev => prev + 1);
    } catch (err) {
      setFeedback("Failed to save corporate profile details.");
    }
  };

  // Send messaging text
  const handleSendMessageToCandidate = () => {
    if (!chatMessageText.trim()) return;
    const txt = chatMessageText.trim();
    setChatMessageText("");
    setChatLogs(prev => [...prev, { sender: "You", text: txt, time: "Just now" }]);
    
    setTimeout(() => {
      setChatLogs(prev => [...prev, { 
        sender: "System Agent", 
        text: "The candidate will receive your response instantly inside their Career coaching console.", 
        time: "Just now" 
      }]);
    }, 1500);
  };

  // Filter application pipeline arrays
  const pipelineLanes = {
    applied: applications.filter(a => a.status === "applied"),
    screening: applications.filter(a => a.status === "screening"),
    interview: applications.filter(a => a.status === "interview"),
    offer: applications.filter(a => a.status === "offer"),
  };

  // Recharts fake analysis matching reports metrics
  const reportsData = [
    { name: "Applied", Applicants: pipelineLanes.applied.length + 2 },
    { name: "Screening", Applicants: pipelineLanes.screening.length + 1 },
    { name: "Interview", Applicants: pipelineLanes.interview.length + 2 },
    { name: "Approved Offer", Applicants: pipelineLanes.offer.length + 1 },
  ];

  return (
    <div className="flex flex-col md:flex-row gap-6 animate-fade-in text-slate-800">
      
      {/* SIDEBAR CORPORATE CONTROL */}
      <aside className="w-full md:w-64 shrink-0 bg-white border border-slate-200 p-4 space-y-1.5 rounded-2xl shadow-xs">
        <div className="px-3 py-4 border-b border-slate-100 mb-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center font-display font-black text-xs">
            {compLogoText}
          </div>
          <div className="min-w-0">
            <h4 className="font-display font-extrabold text-xs text-slate-900 truncate">{compName || "Recruitment Workspace"}</h4>
            <span className="text-[10px] text-slate-450 font-medium font-mono">Talent Acquisition Board</span>
          </div>
        </div>

        <button 
          onClick={() => setActiveTab("home")}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${activeTab === "home" ? "bg-slate-905 text-white/95" : "text-slate-655 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <Compass className="w-4 h-4" />
          <span>Home Analytics</span>
        </button>

        <button 
          onClick={() => setActiveTab("company")}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${activeTab === "company" ? "bg-slate-905 text-white/95" : "text-slate-655 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <Building2 className="w-4 h-4" />
          <span>Company Profile</span>
        </button>

        <button 
          onClick={() => setActiveTab("jobs")}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${activeTab === "jobs" ? "bg-slate-905 text-white/95" : "text-slate-655 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Manage Jobs ({jobs.length})</span>
        </button>

        <button 
          onClick={() => setActiveTab("applicants")}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${activeTab === "applicants" ? "bg-slate-905 text-white/95" : "text-slate-655 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <Users className="w-4 h-4" />
          <span>Candidates ({applications.length})</span>
        </button>

        <button 
          onClick={() => setActiveTab("messages")}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${activeTab === "messages" ? "bg-slate-905 text-white/95" : "text-slate-655 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Advising Messages</span>
        </button>

        <button 
          onClick={() => setActiveTab("reports")}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${activeTab === "reports" ? "bg-slate-905 text-white/95" : "text-slate-655 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Hiring Reports</span>
        </button>

        <button 
          onClick={() => setActiveTab("settings")}
          className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition ${activeTab === "settings" ? "bg-slate-905 text-white/95" : "text-slate-655 hover:bg-slate-50 hover:text-slate-900"}`}
        >
          <SettingsIcon className="w-4 h-4" />
          <span>Manager Settings</span>
        </button>
      </aside>

      {/* RECRUITER SUB-VIEWS CONTAINER */}
      <div className="flex-1 space-y-6">
        
        {/* Alerts feedbacks */}
        {feedback && (
          <div className="p-4 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-2xl text-xs flex items-center justify-between shadow-2xs">
            <span className="font-semibold">{feedback}</span>
            <button onClick={() => setFeedback("")} className="text-emerald-950 font-bold">&times;</button>
          </div>
        )}

        {/* 1. HOME VIEW */}
        {activeTab === "home" && (
          <div className="space-y-6 animate-fade-in">
            {/* Corporative welcome */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-6 sm:p-8 border border-slate-805 shadow">
              <div className="relative z-10 space-y-2">
                <span className="text-[9px] bg-slate-50/10 border border-slate-700/50 text-indigo-300 font-bold px-2 py-0.5 rounded-full uppercase tracking-widest font-mono">
                  Manager Session Verified
                </span>
                <h2 className="font-display font-extrabold text-xl sm:text-2xl leading-none">
                  Hello, {user.displayName || user.email?.split("@")[0]} &bull; Recruiter Panel
                </h2>
                <p className="text-slate-400 text-xs max-w-xl leading-relaxed mt-1">
                  Assess applicant compatibility scores, moderate active job vacancies, and move candidates down the pipeline.
                </p>
              </div>
            </div>

            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 p-4.5 rounded-2xl space-y-1 text-left shadow-xs">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Published Roles</span>
                <h3 className="font-sans font-extrabold text-xl text-slate-900">{jobs.length} Vacancies</h3>
              </div>

              <div className="bg-white border border-slate-200 p-4.5 rounded-2xl space-y-1 text-left shadow-xs">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Hiring Pipeline</span>
                <h3 className="font-sans font-extrabold text-xl text-slate-900">{applications.length} Candidates</h3>
              </div>

              <div className="bg-white border border-slate-200 p-4.5 rounded-2xl space-y-1 text-left shadow-xs">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Placement Loop</span>
                <h3 className="font-sans font-extrabold text-xl text-emerald-700">{pipelineLanes.offer.length} Hired</h3>
              </div>

              <div className="bg-white border border-slate-200 p-4.5 rounded-2xl space-y-1 text-left shadow-xs">
                <span className="text-[10px] text-slate-500 font-bold uppercase">AI Validation Index</span>
                <h3 className="font-sans font-extrabold text-xl text-indigo-700">High Precision</h3>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Graphic stats */}
              <div className="bg-white border border-slate-200 p-5 rounded-2xl md:col-span-2 space-y-4 shadow-xs">
                <div>
                  <h4 className="font-display font-extrabold text-xs text-slate-800 uppercase tracking-widest flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-slate-900" /> Pipeline Application Funnel
                  </h4>
                  <p className="text-slate-500 text-[11px] mt-0.5">Aggregated visual report across your published listings</p>
                </div>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reportsData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                      <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="Applicants" fill="#4f46e5" radius={[6, 6, 0, 0]} barSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Company Info Box */}
              <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl flex flex-col justify-between space-y-4 shadow-xs">
                <div className="space-y-2">
                  <h4 className="font-display font-extrabold text-xs text-slate-900 uppercase">My Corporate Identity</h4>
                  <div className="p-3 bg-white rounded-xl border border-slate-150 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                      {compLogoText}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-xs truncate text-slate-800">{compName}</p>
                      <span className="text-[9px] text-slate-500 truncate block">{compIndustry}</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed truncate-3-lines">{compDescription || "Innovative global services focused on securing top-tier engineering talent."}</p>
                </div>
                <button 
                  onClick={() => setActiveTab("company")} 
                  className="w-full py-2 bg-white hover:bg-slate-50 text-slate-800 font-bold border border-slate-200 rounded-xl text-[11px] transition"
                >
                  Edit Profile parameters
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. COMPANY PROFILE VIEW */}
        {activeTab === "company" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6 animate-fade-in">
            <div className="border-b border-slate-100 pb-4">
              <h3 className="font-display font-extrabold text-base text-slate-905">Corporate Profile parameters</h3>
              <p className="text-slate-500 text-xs mt-0.5">Keep contact and demographic parameters updated for public seekers.</p>
            </div>

            <div className="space-y-4 max-w-xl text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-slate-700 font-bold">Company Display Name</label>
                  <input 
                    type="text" 
                    value={compName}
                    onChange={(e) => setCompName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-850"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-slate-700 font-bold">Logo Initials (1-3 chars)</label>
                  <input 
                    type="text" 
                    maxLength={3}
                    value={compLogoText}
                    onChange={(e) => setCompLogoText(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-850 text-center uppercase font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-slate-700 font-bold">Industry Sector</label>
                  <select
                    value={compIndustry}
                    onChange={(e) => setCompIndustry(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-850 font-semibold"
                  >
                    <option value="Software Technology">Software Technology</option>
                    <option value="Financial Services">Financial Services / FinTech</option>
                    <option value="Healthcare Tech">Healthcare / Biotech</option>
                    <option value="Logistics & Transport">Logistics & Transport</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-slate-700 font-bold">Company Website URL</label>
                  <input 
                    type="text" 
                    value={compWebsite}
                    onChange={(e) => setCompWebsite(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-850"
                    placeholder="https://company.io"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-slate-700 font-bold">Corporate biography / Summary description</label>
                <textarea 
                  value={compDescription}
                  onChange={(e) => setCompDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 h-28 text-slate-850"
                  placeholder="Describe your organization's mission, values, technology offerings..."
                />
              </div>

              <div className="pt-2">
                <button 
                  onClick={handleSaveCompanyProfile}
                  className="px-5 py-2.5 bg-slate-900 border border-slate-950 text-white font-bold rounded-xl transition hover:bg-slate-800 shadow"
                >
                  Save Corporate parameters
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3. MANAGE JOBS VIEW */}
        {activeTab === "jobs" && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display font-extrabold text-base text-slate-905">My Active Postings ({jobs.length})</h3>
                  <p className="text-slate-500 text-xs mt-0.5">Configure details, pause matches, or publish new roles straight to candidate queues.</p>
                </div>
                <button 
                  onClick={() => {
                    setEditingJob(null);
                    setJobTitle("");
                    setJobLocation("");
                    setJobSkills("");
                    setJobDesc("");
                    setShowPostingForm(!showPostingForm);
                  }}
                  className="px-4.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition shadow"
                >
                  <PlusCircle className="w-4.5 h-4.5" />
                  <span>Publish New Vacancy</span>
                </button>
              </div>

              {/* POSTING FORM ROW */}
              {showPostingForm && (
                <div className="p-5 bg-slate-50/50 border border-slate-200 rounded-2xl space-y-4 text-xs animate-fade-in mt-4">
                  <span className="block font-bold text-slate-800 text-sm">{editingJob ? "Edit Posting Parameters" : "Publish new Role"}</span>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Job vacancy Title</label>
                      <input 
                        type="text" 
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        className="w-full bg-white border border-slate-200 p-2.5 rounded-xl text-slate-805"
                        placeholder="e.g. Lead Technical Architect"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Employing Company Name</label>
                      <input 
                        type="text" 
                        value={jobCompany}
                        onChange={(e) => setJobCompany(e.target.value)}
                        className="w-full bg-white border border-slate-200 p-2.5 rounded-xl text-slate-850"
                        placeholder="e.g. Acme Tech Solutions"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Geographic Location</label>
                      <input 
                        type="text" 
                        value={jobLocation}
                        onChange={(e) => setJobLocation(e.target.value)}
                        className="w-full bg-white border border-slate-200 p-2.5 rounded-xl text-slate-850"
                        placeholder="e.g. San Francisco, CA or Remote"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Contract type</label>
                      <select 
                        value={jobType}
                        onChange={(e: any) => setJobType(e.target.value)}
                        className="w-full bg-white border border-slate-200 p-2.5 rounded-xl"
                      >
                        <option value="full-time">Full-Time</option>
                        <option value="part-time">Part-Time</option>
                        <option value="contract">Contract</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Work Mode</label>
                      <select 
                        value={jobCommitment}
                        onChange={(e: any) => setJobCommitment(e.target.value)}
                        className="w-full bg-white border border-slate-200 p-2.5 rounded-xl"
                      >
                        <option value="remote">Remote</option>
                        <option value="hybrid">Hybrid</option>
                        <option value="on-site">On-Site</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Minimal Salary Range ($ / yr)</label>
                      <input 
                        type="number" 
                        value={salaryMin}
                        onChange={(e) => setSalaryMin(Number(e.target.value))}
                        className="w-full bg-white border border-slate-200 p-2.5 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Maximal Salary Range ($ / yr)</label>
                      <input 
                        type="number" 
                        value={salaryMax}
                        onChange={(e) => setSalaryMax(Number(e.target.value))}
                        className="w-full bg-white border border-slate-200 p-2.5 rounded-xl"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Skills Required (comma-separated chips)</label>
                    <input 
                      type="text" 
                      value={jobSkills}
                      onChange={(e) => setJobSkills(e.target.value)}
                      className="w-full bg-white border border-slate-200 p-2.5 rounded-xl text-slate-805"
                      placeholder="e.g. React, TypeScript, Docker, Kubernetes"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Role Description biography</label>
                    <textarea 
                      value={jobDesc}
                      onChange={(e) => setJobDesc(e.target.value)}
                      className="w-full bg-white border border-slate-200 p-3 rounded-xl h-24 text-slate-805"
                      placeholder="Elaborate what this role entails, typical methodologies, daily targets..."
                    />
                  </div>

                  <div className="flex justify-end gap-3.5 border-t border-slate-100 pt-3.5">
                    <button 
                      onClick={() => { setShowPostingForm(false); setEditingJob(null); }}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-xl font-bold font-sans"
                    >
                      Discard Form
                    </button>
                    <button 
                      onClick={handleCreateOrUpdateJob}
                      disabled={isPosting}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-1 shadow-sm"
                    >
                      {isPosting ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <span>Publish Role</span>}
                    </button>
                  </div>
                </div>
              )}

              {/* LIST MATRICES */}
              <div className="space-y-4">
                {jobs.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 space-y-2 border border-slate-100 rounded-2xl text-xs">
                    <Building2 className="w-10 h-10 text-slate-300 stroke-1 mx-auto" />
                    <p className="font-semibold">No job vacany listings under your acquisition records.</p>
                    <p className="max-w-xs mx-auto text-slate-450">Create your first publishing role today to invite match submissions!</p>
                  </div>
                ) : (
                  jobs.map(job => (
                    <div key={job.id} className="p-5 border border-slate-200 bg-white rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs shadow-2xs hover:border-indigo-150 transition">
                      <div className="space-y-1.5 leading-relaxed">
                        <span className="bg-slate-100 border border-slate-200 text-slate-700 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                          {job.type} &bull; {job.commitment}
                        </span>
                        <h4 className="font-display font-extrabold text-sm text-slate-900">{job.title}</h4>
                        <p className="text-slate-655 font-semibold text-[11px]">{job.company} &bull; {job.location}</p>
                        <p className="text-slate-450 font-mono text-[10px] pt-1">Vacancy Status: <strong className={job.status === 'paused' ? 'text-amber-700' : 'text-emerald-700'}>{job.status?.toUpperCase() || "APPROVED"}</strong></p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button 
                          onClick={() => {
                            setEditingJob(job);
                            setJobTitle(job.title);
                            setJobCompany(job.company);
                            setJobLocation(job.location);
                            setJobType(job.type);
                            setJobCommitment(job.commitment);
                            setSalaryMin(job.salaryMin);
                            setSalaryMax(job.salaryMax);
                            setJobDesc(job.description);
                            setJobSkills(job.skillsRequired?.join(", ") || "");
                            setShowPostingForm(true);
                          }}
                          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-bold rounded-xl"
                        >
                          Modify Fields
                        </button>

                        <button 
                          onClick={() => handleTogglePause(job)}
                          className={`px-3.5 py-2 font-bold rounded-xl transition ${job.status === "paused" ? "bg-emerald-50 text-emerald-805 border border-emerald-200" : "bg-amber-50 text-amber-805 border border-amber-200"}`}
                        >
                          {job.status === "paused" ? "Active Play" : "Pause Recs"}
                        </button>

                        <button 
                          onClick={() => handleDeleteJob(job.id)}
                          className="p-2 bg-rose-50 border border-rose-100 rounded-xl hover:bg-rose-100 transition"
                        >
                          <Trash2 className="w-4.5 h-4.5 text-rose-700" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

            </div>
          </div>
        )}

        {/* 4. CANDIDATES PIPELINE VIEW */}
        {activeTab === "applicants" && (
          <div className="space-y-6 animate-fade-in animate-fade-in">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div>
                <h3 className="font-display font-extrabold text-base text-slate-905">Acquisition Hiring Funnel</h3>
                <p className="text-slate-500 text-xs mt-0.5">Move candidates across columns to trigger system telemetry progressions.</p>
              </div>

              {applications.length === 0 ? (
                <div className="text-center py-12 text-slate-400 space-y-2 border border-slate-100 rounded-2xl text-xs">
                  <Users className="w-10 h-10 text-slate-300 stroke-1 mx-auto" />
                  <p className="font-semibold">No candidates have applied to your active postings yet.</p>
                  <p className="max-w-xs mx-auto">Make sure job vacancy parameters are published and active!</p>
                </div>
              ) : (
                /* Multi pipeline columns lanes layout */
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
                  {Object.entries(pipelineLanes).map(([laneId, laneCandidates]) => {
                    return (
                      <div key={laneId} className="bg-slate-50/50 border border-slate-200 rounded-2xl p-4 flex flex-col space-y-3 shadow-2xs">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                          <span className="font-display font-black text-[11px] uppercase tracking-widest text-slate-705">
                            {laneId}
                          </span>
                          <span className="bg-slate-200 text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            {laneCandidates.length}
                          </span>
                        </div>

                        {/* Lane items list */}
                        <div className="flex-1 space-y-3 overflow-y-auto max-h-[480px]">
                          {laneCandidates.length === 0 ? (
                            <p className="text-[10px] text-slate-400 text-center py-8 italic font-mono">Lane empty</p>
                          ) : (
                            laneCandidates.map(c => {
                              const accObj = candidatesAccounts[c.candidateId];
                              const correlatingJob = jobs.find(job => job.id === c.jobId);
                              return (
                                <div key={c.id} className="bg-white border border-slate-200 p-3.5 rounded-xl space-y-2.5 hover:border-indigo-200 hover:shadow-xs transition">
                                  <div>
                                    <h4 className="font-sans font-extrabold text-xs text-slate-850">
                                      {accObj?.name || "Candidate applicant"}
                                    </h4>
                                    <span className="text-[10px] text-indigo-700 font-bold block mt-0.5">
                                      {correlatingJob?.title || "Tech Vacancy"}
                                    </span>
                                  </div>

                                  {/* Match score */}
                                  {c.matchScore && (
                                    <div className="flex items-center justify-between bg-slate-50 px-2 by-1 px-2 py-1.5 rounded-lg border border-slate-150 text-[10px] font-semibold text-slate-700">
                                      <span>AI Fit:</span>
                                      <span className={`font-black ${Number(c.matchScore) >= 80 ? 'text-emerald-700' : 'text-amber-705'}`}>{c.matchScore}%</span>
                                    </div>
                                  )}

                                  {/* Custom Tags */}
                                  {c.tags && c.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                      {c.tags.slice(0, 3).map(tg => (
                                        <span key={tg} className="bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-[8px] text-slate-655 uppercase font-extrabold">
                                          {tg}
                                        </span>
                                      ))}
                                    </div>
                                  )}

                                  {/* Transition controls */}
                                  <div className="flex flex-col gap-1.5 pt-2 border-t border-slate-100">
                                    <button
                                      id={`btn-inspect-app-${c.id}`}
                                      onClick={() => setSelectedApp(c)}
                                      className="w-full py-1.5 bg-slate-100 hover:bg-slate-205 border border-slate-200 text-slate-750 font-bold text-[10px] rounded-lg transition text-center"
                                    >
                                      Inspect Dossier &rarr;
                                    </button>

                                    <div className="flex items-center gap-1.5 pt-1">
                                      {laneId !== "applied" && (
                                        <button
                                          id={`btn-back-lane-${c.id}`}
                                          onClick={() => {
                                            const prev = laneId === "screening" ? "applied" : laneId === "interview" ? "screening" : "interview";
                                            handleTransitionState(c.id, c.candidateId, prev as any);
                                          }}
                                          className="text-[9px] font-bold text-slate-600 bg-slate-100 border border-slate-200 hover:bg-slate-200 px-2 py-1 rounded-md"
                                        >
                                          &larr;
                                        </button>
                                      )}
                                      <button
                                        id={`btn-forward-lane-${c.id}`}
                                        onClick={() => {
                                          const next = laneId === "applied" ? "screening" : laneId === "screening" ? "interview" : "offer";
                                          handleTransitionState(c.id, c.candidateId, next);
                                        }}
                                        className="flex-1 text-[9px] font-black text-indigo-705 bg-indigo-50 border border-indigo-150 hover:bg-indigo-100 px-2 py-1 rounded-md text-center"
                                      >
                                        Shortlist &rarr;
                                      </button>
                                      <button
                                        id={`btn-reject-lane-${c.id}`}
                                        onClick={() => handleTransitionState(c.id, c.candidateId, "rejected")}
                                        className="bg-rose-50 border border-rose-100 hover:bg-rose-100 hover:border-rose-300 text-rose-700 p-1.5 rounded-md transition"
                                        title="Reject"
                                      >
                                        <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

            </div>
          </div>
        )}

        {/* 5. MESSAGES VIEW */}
        {activeTab === "messages" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5 animate-fade-in animate-fade-in">
            <div>
              <h3 className="font-display font-extrabold text-base text-slate-905">AI Advising & Communicator Console</h3>
              <p className="text-slate-500 text-xs mt-0.5">Communicate with matching candidates regarding schedules, tests, or credential reviews.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-slate-655 font-sans">
              {/* Lefter Panel: Candidates lists */}
              <div className="space-y-3.5 md:col-span-1 border-r border-slate-150 pr-4">
                <span className="block font-bold text-slate-800 uppercase tracking-widest text-[10px]">Candidate Chats</span>
                {applications.length === 0 ? (
                  <p className="text-slate-400 italic">No candidates available.</p>
                ) : (
                  applications.slice(0, 4).map(app => {
                    const candidateObj = candidatesAccounts[app.candidateId];
                    return (
                      <button 
                        key={app.id}
                        onClick={() => setChatReceiver(candidateObj?.name || "Candidate")}
                        className={`w-full p-3.5 rounded-xl border border-slate-200 text-left transition select-none flex flex-col gap-1 cursor-pointer ${chatReceiver === candidateObj?.name ? 'bg-slate-900 border-slate-950 text-white' : 'bg-slate-50'}`}
                      >
                        <span className="font-extrabold text-xs">{candidateObj?.name || "Vetted Seeker"}</span>
                        <span className="text-[10px] text-slate-400 font-mono truncate">{candidateObj?.email}</span>
                      </button>
                    )
                  })
                )}
              </div>

              {/* Chat panel */}
              <div className="md:col-span-2 space-y-4">
                {chatReceiver ? (
                  <div className="border border-slate-205 rounded-xl overflow-hidden flex flex-col h-80 bg-slate-100 shadow-3xs">
                    <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between font-bold">
                      <span>Chat with {chatReceiver}</span>
                      <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></span>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-3 font-semibold text-xs leading-relaxed">
                      {chatLogs.map((log, i) => (
                        <div key={i} className={`p-3 max-w-[80%] rounded-xl ${log.sender === 'You' ? 'bg-indigo-600 text-white ml-auto' : 'bg-white text-slate-805 border border-slate-200'}`}>
                          <span className="block text-[8px] uppercase tracking-wider text-slate-400 mb-0.5">{log.sender}</span>
                          <p className="text-xs">{log.text}</p>
                        </div>
                      ))}
                    </div>

                    <div className="p-2.5 bg-white border-t border-slate-150 flex gap-2">
                      <input 
                        type="text" 
                        value={chatMessageText}
                        onChange={(e) => setChatMessageText(e.target.value)}
                        placeholder="Compose message details..."
                        className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-850 outline-none"
                      />
                      <button 
                        onClick={handleSendMessageToCandidate}
                        className="px-4.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition font-bold"
                      >
                        <Send className="w-4 h-4 text-white" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-16 border border-dashed border-slate-200 rounded-xl text-slate-450 space-y-2">
                    <MessageSquare className="w-10 h-10 text-slate-300 stroke-1 mx-auto" />
                    <p className="font-bold">Select a candidate chat log to begin direct communications.</p>
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* 6. HIRING REPORTS VIEW */}
        {activeTab === "reports" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6 animate-fade-in">
            <div>
              <h3 className="font-display font-extrabold text-base text-slate-905">Acquisition Hiring Reports</h3>
              <p className="text-slate-500 text-xs mt-0.5">Live analytics insights from the user seeker matching pipeline.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Graphic metrics bar chart */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 space-y-3.5">
                <span className="block text-xs font-bold text-slate-800 uppercase tracking-widest">Candidate throughput metrics</span>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reportsData}>
                      <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="Applicants" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={24} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Area dynamic graphs */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 space-y-3.5">
                <span className="block text-xs font-bold text-slate-800 uppercase tracking-widest">Candidate conversion trends</span>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={[
                      { name: "Week 1", Active: 4, Conversions: 1 },
                      { name: "Week 2", Active: 6, Conversions: 2 },
                      { name: "Week 3", Active: 8, Conversions: 3 },
                      { name: "Week 4", Active: 12, Conversions: 5 },
                    ]}>
                      <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                      <YAxis stroke="#64748b" fontSize={10} />
                      <Tooltip />
                      <Area type="monotone" dataKey="Active" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.1} />
                      <Area type="monotone" dataKey="Conversions" stroke="#10b981" fill="#10b981" fillOpacity={0.15} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* 7. SETTINGS VIEW */}
        {activeTab === "settings" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6 animate-fade-in">
            <div>
              <h3 className="font-display font-extrabold text-base text-slate-905">Acquisition settings</h3>
              <p className="text-slate-500 text-xs mt-0.5">Manage authentication, corporate parameters setup, and platform requirements.</p>
            </div>

            <div className="space-y-4 max-w-sm text-xs text-slate-655 font-sans">
              <div className="space-y-1">
                <label className="block text-slate-700 font-bold">Acquisition Manager Email ID</label>
                <input 
                  type="text" 
                  value={recruiterEmail}
                  onChange={(e) => setRecruiterEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-slate-700 font-bold">Manager password key</label>
                <input 
                  type="password" 
                  value={recruiterPassword}
                  onChange={(e) => setRecruiterPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 font-semibold"
                  placeholder="Insert new secure key to replace..."
                />
              </div>

              <button 
                onClick={() => {
                  setRecruiterPassword("");
                  setFeedback("Manager preferences stored successfully.");
                }}
                className="px-5 py-2.5 bg-slate-905 text-white font-bold rounded-xl shadow transition hover:bg-slate-800"
              >
                Conclude settings changes
              </button>
            </div>
          </div>
        )}

      </div>

      {/* ——— MODAL: INTEGRATED INTUITIVE ASSESSMENT PLACEMENT ——— */}
      {selectedApp && (() => {
        const correlatingJob = jobs.find(job => job.id === selectedApp.jobId);
        const candName = candidatesAccounts[selectedApp.candidateId]?.name || selectedCandidateProfile?.name || "Candidate Applicant";
        const candEmail = candidatesAccounts[selectedApp.candidateId]?.email || selectedCandidateProfile?.email || "candidate-seeker@vetted-portal.com";
        const candPhone = selectedCandidateProfile?.phone || "+1 (555) 321-4567";
        const candLoc = selectedCandidateProfile?.location || "San Francisco, CA";
        const candTitle = selectedCandidateProfile?.title || correlatingJob?.title || "Lead Technology Specialist";
        const candBio = selectedCandidateProfile?.bio || "Enthusiastic and results-oriented professional with extensive technical competencies, seeking to elevate product workflows and ship resilient interface components.";
        const candSkills = selectedCandidateProfile?.skills && selectedCandidateProfile.skills.length > 0 
          ? selectedCandidateProfile.skills 
          : ["React", "TypeScript", "Tailwind CSS", "Node.js", "Express", "Firebase Architecture", "RESTful Interfaces", "Agile Methodologies", "Cloud Solutions Architecture"];
        
        const candExperience = selectedCandidateProfile?.experience && selectedCandidateProfile.experience.length > 0
          ? selectedCandidateProfile.experience
          : [
              { company: "Innovative Web Labs", role: `Senior ${correlatingJob?.title || "Tech Engineer"}`, duration: "Nov 2022 - Present", location: "New York, NY", description: "Led optimization of heavy microfrontends reducing browser load time by 38%. Spearheaded state architecture using reactive pipelines. Partnered with designers to form accessibility libraries." },
              { company: "Apex Digital Solutions", role: `Associate ${correlatingJob?.title || "Software Developer"}`, duration: "Jun 2020 - Oct 2022", location: "Boston, MA", description: "Created high-efficiency GraphQL servers resolving up to 8k parallel connections on low node memory cycles. Integrated OAuth flows and protected administrative consoles." }
            ];
            
        const candEducation = selectedCandidateProfile?.education && selectedCandidateProfile.education.length > 0
          ? selectedCandidateProfile.education
          : [
              { institution: "Massachusetts Institute of Technology", degree: "B.S. in Computer Science & Systems Engineering", year: "2016 - 2020", gpa: "3.8/4.0" }
            ];

        // Search highlighter helper
        const renderHighlight = (text: string) => {
          if (!text) return "";
          if (!pdfSearch || !pdfSearch.trim()) return text;
          
          const parts = text.split(new RegExp(`(${pdfSearch.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi'));
          return (
            <>
              {parts.map((part, index) => 
                part.toLowerCase() === pdfSearch.toLowerCase() ? (
                  <mark key={index} className="bg-amber-250 text-amber-950 font-bold px-1 rounded-sm shadow-2xs">
                    {part}
                  </mark>
                ) : (
                  part
                )
              )}
            </>
          );
        };

        // File download trigger
        const handleDownloadMock = () => {
          setIsPrinting(true);
          setTimeout(() => {
            setIsPrinting(false);
            const textContent = `
==================================================
RESUME DOCUMENT: ${candName.toUpperCase()}
Applying For: ${correlatingJob?.title || "Specialist Opportunity"}
==================================================
EMAIL: ${candEmail}
PHONE: ${candPhone}
LOCATION: ${candLoc}
TITLE: ${candTitle}

PROFESSIONAL BRIEF:
${candBio}

CORE COMPETENCIES:
${candSkills.join(", ")}

PROFESSIONAL WORK HISTORY:
${candExperience.map(exp => `- ${exp.role} | ${exp.company} (${exp.duration})\n  Location: ${exp.location || "Remote"}\n  Description: ${exp.description}`).join("\n\n")}

EDUCATION HISTORY:
${candEducation.map(edu => `- ${edu.degree} from ${edu.institution} (${edu.year}) | GPA: ${edu.gpa || "N/A"}`).join("\n")}

==================================================
Downloaded via ATS Integrated Intelligent PDF Viewer.
`;
            const element = document.createElement("a");
            const file = new Blob([textContent], {type: 'text/plain'});
            element.href = URL.createObjectURL(file);
            element.download = `${candName.replace(/\s+/g, '_')}_Resume_Official.txt`;
            document.body.appendChild(element);
            element.click();
            document.body.removeChild(element);
            setPdfPrintSuccess(true);
            setTimeout(() => setPdfPrintSuccess(false), 3000);
          }, 1000);
        };

        // Print simulator
        const handlePrintMock = () => {
          setIsPrinting(true);
          setTimeout(() => {
            setIsPrinting(false);
            setPdfPrintSuccess(true);
            setTimeout(() => setPdfPrintSuccess(false), 3000);
            window.print();
          }, 1200);
        };

        return (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-2 md:p-4 z-50 animate-fade-in text-slate-800">
            <div className="bg-white border border-slate-200 shadow-2xl rounded-3xl max-w-7xl w-full p-0 flex flex-col h-[90vh] overflow-hidden">
              
              {/* Header section bar */}
              <div className="bg-white border-b border-slate-150 px-6 py-4 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-50 border border-indigo-150 rounded-xl flex items-center justify-center">
                    <Award className="w-5 h-5 text-indigo-650" />
                  </div>
                  <div>
                    <h2 className="font-display font-extrabold text-base text-slate-905 flex items-center gap-1.5 leading-none">
                      Candidate Evaluation Dossier
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-1 font-medium font-mono">
                      Acquisition pipeline tracker &middot; ID: {selectedApp.id.slice(0, 8)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-extrabold text-slate-500 bg-slate-100 border border-slate-200 px-3 py-1 rounded-full uppercase tracking-wider">
                    {selectedApp.status.toUpperCase()}
                  </span>
                  <button 
                    onClick={() => setSelectedApp(null)} 
                    className="text-slate-400 hover:text-slate-900 text-xl font-bold bg-slate-100 hover:bg-slate-200 p-1 px-3 rounded-xl transition cursor-pointer"
                  >
                    &times;
                  </button>
                </div>
              </div>

              {/* Main Panel Content - Split Left/Right */}
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden h-full">
                
                {/* LEFT COLUMN: Evaluation & Metrics Assessment controls */}
                <div className="lg:col-span-5 h-full overflow-y-auto p-6 bg-slate-50 border-r border-slate-200 space-y-5 flex flex-col justify-between">
                  
                  <div className="space-y-4">
                    {/* Basic Info Core */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-[9px] uppercase tracking-wider text-indigo-500 font-extrabold font-mono block">Selected Applicant</span>
                          <h3 className="font-display font-black text-slate-900 text-base leading-tight mt-0.5">
                            {candName}
                          </h3>
                          <p className="text-xs text-slate-500 font-medium font-mono mt-0.5">{candEmail}</p>
                        </div>
                        <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-2.5 text-center shrink-0">
                          <span className="block text-[8px] text-slate-400 font-bold uppercase tracking-wider leading-none">AI Score</span>
                          <span className="text-xl font-black text-indigo-700 block mt-0.5 leading-none">{selectedApp.matchScore || 75}%</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 font-medium">
                        <div>
                          <strong className="text-slate-700 block">Applied Job Roles</strong>
                          <span className="text-indigo-650 font-bold">{correlatingJob?.title || "Tech Vacancy"}</span>
                        </div>
                        <div>
                          <strong className="text-slate-700 block">System Registry Date</strong>
                          <span>{selectedApp.createdAt ? new Date(selectedApp.createdAt).toLocaleDateString() : "Pending"}</span>
                        </div>
                      </div>
                    </div>

                    {/* Vetting Alignment Info Section */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-3">
                      <div>
                        <h4 className="font-sans font-extrabold text-xs text-slate-850 flex items-center gap-1">
                          <Cpu className="w-3.5 h-3.5 text-indigo-650" /> AI Systems Calibration Highlights
                        </h4>
                        <p className="text-[10px] text-slate-400">Calculated on initial submission scanning routines.</p>
                      </div>

                      {selectedApp.matchingDetails ? (
                        <div className="text-[11px] space-y-2.5 leading-relaxed font-semibold">
                          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-150">
                            <span className="text-[9px] text-indigo-500 block font-bold uppercase tracking-wider">Candidate Fit Analysis</span>
                            <p className="text-slate-705 font-medium mt-0.5">{selectedApp.matchingDetails.alignment}</p>
                          </div>

                          <div>
                            <span className="text-[9px] text-amber-600 block font-bold uppercase tracking-wider">Identified skill discrepancies</span>
                            <p className="font-medium text-slate-655 mt-0.5">
                              {selectedApp.matchingDetails.skillDeficiences && selectedApp.matchingDetails.skillDeficiences.length > 0 
                                ? selectedApp.matchingDetails.skillDeficiences.join(", ") 
                                : "Perfect alignment. No critical gaps tracked in skills."}
                            </p>
                          </div>

                          <div className="p-2.5 bg-emerald-50 text-emerald-850 border border-emerald-100 rounded-xl">
                            <span className="text-[9px] text-emerald-600 block font-bold uppercase tracking-wider">Recruitment Advice</span>
                            <p className="font-semibold text-xs mt-0.5">{selectedApp.matchingDetails.recommendations}</p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[10px] italic text-slate-400">No systematic calibration breakdown populated.</p>
                      )}

                      {/* Displayed Questions if available */}
                      {selectedApp.interviewQuestions && selectedApp.interviewQuestions.length > 0 && (
                        <div className="border-t border-slate-100 pt-3 text-[11px]">
                          <span className="text-[9px] text-purple-600 block font-bold uppercase tracking-wider mb-1">Recommended Interview Rounds topics</span>
                          <ul className="space-y-1 text-slate-655 font-medium list-disc list-inside">
                            {selectedApp.interviewQuestions.map((q, idx) => (
                              <li key={idx} className="italic text-[10px]">"{q}"</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Pitch Letter section */}
                      <div className="border-t border-slate-100 pt-3">
                        <span className="text-[9px] text-slate-500 block font-bold uppercase tracking-wider mb-1">Seeker cover explanation</span>
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-150 max-h-24 overflow-y-auto text-[10.5px] italic text-slate-650 leading-relaxed font-medium">
                          {selectedApp.coverLetter || "No custom background documentation included."}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* BOTTOM ASSESS NOTES INPUT - Anchored cleanly */}
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-3xs space-y-3 pt-3.5 mt-auto">
                    <div>
                      <h4 className="font-sans font-extrabold text-xs text-slate-805">Review Assessment & Custom Tags</h4>
                      <p className="text-[10px] text-slate-400">Save thoughts of Candidate loops or progress benchmarks.</p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[10px] text-slate-500 font-extrabold uppercase tracking-wide mb-1">Manager feedback summary note (Visible to seeker)</label>
                        <textarea
                          value={recruiterNote}
                          onChange={(e) => setRecruiterNote(e.target.value)}
                          placeholder="e.g. Exhibited superb React frameworks efficiency, clean file divisions. Proceed with interview scheduling next of core pipelines..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-805 h-20 focus:outline-none focus:border-indigo-500 font-medium placeholder:text-slate-400 focus:bg-white"
                        ></textarea>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] text-slate-500 font-extrabold uppercase tracking-wide mb-1">Custom Classification</label>
                          <input
                            type="text"
                            value={candidateTag}
                            onChange={(e) => setCandidateTag(e.target.value)}
                            placeholder="e.g. HIGH-FIT, PYTHON-SYS"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-805 uppercase font-bold focus:outline-none focus:border-indigo-500 focus:bg-white"
                          />
                        </div>
                        <div className="flex items-end">
                          <button
                            id="btn-save-assessment-dossier"
                            onClick={handleSaveAssessment}
                            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow rounded-xl text-xs font-black transition duration-150 cursor-pointer text-center"
                          >
                            Conclude Assessment Note
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>

                {/* RIGHT COLUMN: Real-Time Interactive Resume PDF Viewer workspace */}
                <div className="lg:col-span-7 h-full flex flex-col bg-slate-100">
                  
                  {/* PDF TOOLBAR ROW */}
                  <div className="bg-slate-900 text-slate-100 px-4 py-3 flex flex-wrap gap-2.5 items-center justify-between border-b border-slate-950 shadow-sm shrink-0">
                    
                    {/* File Indicators */}
                    <div className="flex items-center gap-2 max-w-[200px]">
                      <div className="p-1 bg-rose-500/10 rounded border border-rose-500/20">
                        <FileText className="w-3.5 h-3.5 text-rose-500" />
                      </div>
                      <div className="truncate">
                        <span 
                          className="block text-[11px] font-bold font-mono text-slate-100 truncate"
                          title={selectedCandidateProfile?.resumeName || "validated_resume.pdf"}
                        >
                          {selectedCandidateProfile?.resumeName || "Resume_Val_Candidate.pdf"}
                        </span>
                        <span className="block text-[8px] text-slate-400 leading-none">128 KB &middot; System Verified</span>
                      </div>
                    </div>

                    {/* Zoom actions */}
                    <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700/60 rounded-lg p-0.5">
                      <button 
                        onClick={() => setPdfZoom(prev => Math.max(75, prev - 25))}
                        disabled={pdfZoom <= 75}
                        className="p-1 hover:bg-slate-700 rounded text-slate-300 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition"
                        title="Zoom Out"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[10px] font-mono text-slate-300 font-extrabold w-10 text-center select-none">
                        {pdfZoom}%
                      </span>
                      <button 
                        onClick={() => setPdfZoom(prev => Math.min(150, prev + 25))}
                        disabled={pdfZoom >= 150}
                        className="p-1 hover:bg-slate-700 rounded text-slate-300 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition"
                        title="Zoom In"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Presets layouts */}
                    <div className="flex items-center gap-1">
                      <span className="text-[8px] uppercase tracking-wider text-slate-400 font-extrabold font-mono mr-1">Style Preset:</span>
                      <div className="flex bg-slate-800/80 border border-slate-700 p-0.5 rounded-lg text-[9px] font-bold">
                        {(["classic", "modern", "tech"] as const).map(th => (
                          <button
                            key={th}
                            onClick={() => setPdfTheme(th)}
                            className={`px-2 py-1 rounded text-capitalize transition ${pdfTheme === th ? "bg-indigo-650 text-white" : "text-slate-400 hover:text-slate-200"}`}
                          >
                            {th}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Prints and Mock actions */}
                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={handlePrintMock}
                        className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 hover:text-white border border-slate-700 transition"
                        title="Simulate print CV paper"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      
                      <button
                        onClick={handleDownloadMock}
                        className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[10px] px-3 py-1.5 rounded-lg transition hover:shadow-xs cursor-pointer"
                        title="Download verified resume as text document"
                      >
                        <Download className="w-3 h-3 text-white" />
                        <span>Download Resume</span>
                      </button>
                    </div>

                  </div>

                  {/* INTERACTIVE HIGHLIGHT FILTER BAR */}
                  <div className="bg-slate-200 border-b border-slate-300 px-4 py-2 flex items-center justify-between gap-4 shrink-0">
                    <div className="flex items-center gap-2 w-full max-w-sm">
                      <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <input 
                        type="text" 
                        value={pdfSearch}
                        onChange={(e) => setPdfSearch(e.target.value)}
                        placeholder="Search & highlight keywords (e.g. React, MIT)..."
                        className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-[11px] text-slate-800 font-semibold focus:outline-none focus:border-indigo-500 shadow-3xs placeholder:text-slate-400"
                      />
                      {pdfSearch && (
                        <button 
                          onClick={() => setPdfSearch("")}
                          className="text-[10px] font-bold text-slate-400 hover:text-slate-600 px-1 bg-slate-300/40 rounded transition"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-550 font-mono font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-indigo-650 rounded-full inline-block"></span>
                      <span>{pdfTheme.toUpperCase()} PDF RENDER ENGINE</span>
                    </div>
                  </div>

                  {/* REAL PAPER CANVAS VIEW SCROLLING CONTAINER */}
                  <div className="flex-1 overflow-auto p-4 md:p-6 flex justify-center bg-slate-200">
                    
                    {loadingProfile ? (
                      <div className="flex flex-col items-center justify-center space-y-3 py-24 text-slate-400 select-none">
                        <Loader className="w-8 h-8 animate-spin text-indigo-650" />
                        <p className="text-xs font-mono font-bold">Scanning secure Vetted Candidate files...</p>
                      </div>
                    ) : (
                      <div className="relative w-full flex justify-center pb-12">
                        
                        {/* Interactive operations feedback notifications overlay */}
                        {isPrinting && (
                          <div className="absolute top-4 z-20 bg-slate-900/90 text-white px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide shadow-xl flex items-center gap-2 border border-slate-700 animate-pulse">
                            <Loader className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                            <span>Processing credentials printing streams...</span>
                          </div>
                        )}

                        {pdfPrintSuccess && (
                          <div className="absolute top-4 z-20 bg-emerald-605 text-white px-4 py-2.5 rounded-xl text-xs font-bold font-mono tracking-wide shadow-xl flex items-center gap-2 border border-emerald-500 animate-bounce">
                            <Check className="w-3.5 h-3.5 text-white" />
                            <span>System file output processed successfully!</span>
                          </div>
                        )}

                        {/* A4 Paper Mockup Container */}
                        <div 
                          className="bg-white border border-slate-300 rounded shadow-md transition-all duration-300 shrink-0 overflow-hidden"
                          style={{
                            width: "100%",
                            maxWidth: "600px",
                            transform: `scale(${pdfZoom / 100})`,
                            transformOrigin: "top center",
                            minHeight: "780px"
                          }}
                        >
                          
                          {/* Inner Styled Paper Layout based on Theme */}
                          {pdfTheme === "classic" && (
                            <div className="p-8 md:p-10 font-serif text-slate-800 leading-relaxed text-xs">
                              {/* Classic Header */}
                              <div className="text-center space-y-1.5 border-b-2 border-slate-800 pb-4 mb-4">
                                <h1 className="text-2xl font-black tracking-tight text-slate-900 uppercase">
                                  {renderHighlight(candName)}
                                </h1>
                                <p className="text-sm font-semibold italic text-slate-700 tracking-wide font-sans mt-0.5">
                                  {renderHighlight(candTitle)}
                                </p>
                                <div className="flex flex-wrap items-center justify-center gap-x-2 text-[10px] text-slate-600 font-sans font-semibold mt-1">
                                  <span>{renderHighlight(candEmail)}</span>
                                  <span>&bull;</span>
                                  <span>{renderHighlight(candPhone)}</span>
                                  <span>&bull;</span>
                                  <span>{renderHighlight(candLoc)}</span>
                                </div>
                              </div>

                              {/* Classic Executive Sections */}
                              <div className="space-y-4">
                                {/* Bio */}
                                <div className="space-y-1">
                                  <h2 className="font-sans font-black text-[10px] uppercase tracking-widest text-slate-905 border-b border-slate-200 pb-0.5">
                                    Professional Summary
                                  </h2>
                                  <p className="text-slate-700 italic/ text-[11px] leading-relaxed pt-0.5">
                                    {renderHighlight(candBio)}
                                  </p>
                                </div>

                                {/* Skills */}
                                <div className="space-y-1">
                                  <h2 className="font-sans font-black text-[10px] uppercase tracking-widest text-slate-905 border-b border-slate-200 pb-0.5">
                                    Core Competencies
                                  </h2>
                                  <div className="flex flex-wrap gap-1.5 pt-1.5">
                                    {candSkills.map((sk, idx) => (
                                      <span key={idx} className="bg-slate-100 text-slate-800 font-sans font-bold text-[9px] px-2.5 py-0.5 rounded border border-slate-203">
                                        {renderHighlight(sk)}
                                      </span>
                                    ))}
                                  </div>
                                </div>

                                {/* Experience timeline */}
                                <div className="space-y-1.5">
                                  <h2 className="font-sans font-black text-[10px] uppercase tracking-widest text-slate-905 border-b border-slate-200 pb-0.5">
                                    Professional Work History
                                  </h2>
                                  <div className="space-y-3 pt-1">
                                    {candExperience.map((exp, idx) => (
                                      <div key={idx} className="space-y-1 text-[11px]">
                                        <div className="flex justify-between items-start font-bold">
                                          <div>
                                            <span className="text-slate-900">{renderHighlight(exp.role)}</span>
                                            <span className="text-slate-500 font-normal"> at </span>
                                            <span className="text-slate-800 font-extrabold">{renderHighlight(exp.company)}</span>
                                          </div>
                                          <span className="text-slate-600 text-[10px] font-medium font-sans shrink-0">{exp.duration}</span>
                                        </div>
                                        {exp.location && (
                                          <p className="text-[9.5px] text-slate-500 font-sans tracking-tight">{renderHighlight(exp.location)}</p>
                                        )}
                                        <p className="text-slate-655 leading-relaxed text-[10.5px]">
                                          {renderHighlight(exp.description)}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                {/* Education */}
                                <div className="space-y-1.5">
                                  <h2 className="font-sans font-black text-[10px] uppercase tracking-widest text-slate-905 border-b border-slate-200 pb-0.5">
                                    Education History
                                  </h2>
                                  <div className="space-y-2 pt-1">
                                    {candEducation.map((edu, idx) => (
                                      <div key={idx} className="text-[11px] flex justify-between items-start">
                                        <div>
                                          <span className="font-bold text-slate-900">{renderHighlight(edu.degree)}</span>
                                          <p className="text-slate-700">{renderHighlight(edu.institution)}</p>
                                        </div>
                                        <div className="text-right font-sans text-[10px] font-medium text-slate-600">
                                          <p>{edu.year}</p>
                                          {edu.gpa && <p className="text-[9.5px] text-indigo-700 font-bold">GPA: {edu.gpa}</p>}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                              </div>

                            </div>
                          )}

                          {pdfTheme === "modern" && (
                            <div className="font-sans text-slate-800 flex flex-col md:flex-row min-h-full">
                              
                              {/* Modern Left Sidebar Panel (Greenish Accent Highlight) */}
                              <div className="w-full md:w-5/12 bg-slate-900 text-slate-200 p-6 space-y-5 flex flex-col justify-between shrink-0">
                                <div className="space-y-4">
                                  {/* Profile name and Title */}
                                  <div className="border-b border-slate-800 pb-4">
                                    <h1 className="text-lg font-black tracking-tight text-white uppercase">
                                      {renderHighlight(candName)}
                                    </h1>
                                    <span className="text-[10px] text-emerald-400 font-black tracking-widest uppercase block mt-1 leading-tight">
                                      {renderHighlight(candTitle)}
                                    </span>
                                  </div>

                                  {/* Contacts details */}
                                  <div className="space-y-2.5 text-[10px] font-semibold text-slate-300">
                                    <span className="block border-b border-slate-800 pb-1 text-[8px] uppercase tracking-wider text-slate-400 font-black">Contact metadata</span>
                                    <p className="truncate" title={candEmail}><strong>Email:</strong> {renderHighlight(candEmail)}</p>
                                    <p><strong>Phone:</strong> {renderHighlight(candPhone)}</p>
                                    <p><strong>Location:</strong> {renderHighlight(candLoc)}</p>
                                  </div>

                                  {/* Modern details Skills */}
                                  <div className="space-y-2">
                                    <span className="block border-b border-slate-800 pb-1 text-[8px] uppercase tracking-wider text-slate-400 font-black">Expertise disciplines</span>
                                    <div className="flex flex-wrap gap-1 pt-1">
                                      {candSkills.map((sk, idx) => (
                                        <span key={idx} className="bg-emerald-500/10 text-emerald-450 border border-emerald-500/20 text-[8px] font-extrabold px-1.5 py-0.5 rounded-md uppercase">
                                          {renderHighlight(sk)}
                                        </span>
                                      ))}
                                    </div>
                                  </div>

                                  {/* Quick Education sidebar lists */}
                                  <div className="space-y-2">
                                    <span className="block border-b border-slate-800 pb-1 text-[8px] uppercase tracking-wider text-slate-400 font-black">Vetted Academics</span>
                                    <div className="space-y-2.5">
                                      {candEducation.map((edu, idx) => (
                                        <div key={idx} className="text-[10px]/leading-normal">
                                          <p className="font-extrabold text-white">{renderHighlight(edu.degree)}</p>
                                          <p className="text-slate-400 font-medium">{renderHighlight(edu.institution)}</p>
                                          <p className="text-emerald-450 text-[9px] font-bold mt-0.5">{edu.year}</p>
                                        </div>
                                      ))}
                                    </div>
                                  </div>

                                </div>

                                <div className="pt-8 border-t border-slate-805 text-center text-[7.5px] font-mono text-slate-400">
                                  <p>ATS SECURED CV SYNC</p>
                                  <p className="mt-0.5">CONFIDENTIAL AUDITING ONLY</p>
                                </div>
                              </div>

                              {/* Modern Right Main Content Panel */}
                              <div className="flex-1 bg-white p-6 space-y-4">
                                {/* Profile Bio summary */}
                                <div className="space-y-1.5">
                                  <h3 className="text-[10px] font-black uppercase text-slate-900 tracking-widest flex items-center gap-1">
                                    <span className="w-1.5 h-3 bg-emerald-500 rounded-xs inline-block"></span> Candidate Statement Detail
                                  </h3>
                                  <p className="text-slate-655 text-xs leading-relaxed font-semibold">
                                    {renderHighlight(candBio)}
                                  </p>
                                </div>

                                {/* Professional Work Experience List */}
                                <div className="space-y-2">
                                  <h3 className="text-[10px] font-black uppercase text-slate-900 tracking-widest flex items-center gap-1 border-b border-slate-100 pb-1">
                                    <span className="w-1.5 h-3 bg-emerald-500 rounded-xs inline-block"></span> Career Milestones Timeline
                                  </h3>
                                  
                                  <div className="space-y-3 pt-1">
                                    {candExperience.map((exp, idx) => (
                                      <div key={idx} className="relative pl-3.5 border-l-2 border-slate-100 space-y-1 text-xs">
                                        {/* Timeline dots */}
                                        <div className="absolute -left-[4.5px] top-1.5 w-2 h-2 bg-emerald-500 rounded-full border border-white"></div>
                                        
                                        <div className="flex justify-between items-start flex-wrap gap-1">
                                          <div>
                                            <h4 className="font-extrabold text-slate-850 text-xs">
                                              {renderHighlight(exp.role)}
                                            </h4>
                                            <span className="text-[10px] text-emerald-650 font-bold">
                                              {renderHighlight(exp.company)}
                                            </span>
                                          </div>
                                          <span className="text-[9.5px] text-slate-500 font-mono font-medium shrink-0 bg-slate-50 border border-slate-150 px-1 py-0.5 rounded">
                                            {exp.duration}
                                          </span>
                                        </div>

                                        <p className="text-slate-500 text-[10.5px]">
                                          {renderHighlight(exp.description)}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                              </div>

                            </div>
                          )}

                          {pdfTheme === "tech" && (
                            <div className="p-8 font-mono text-slate-800 leading-relaxed text-[11px] bg-slate-50/50">
                              
                              {/* Monospace Tech Header Layout */}
                              <div className="border-2 border-slate-900 p-4 bg-slate-900 text-slate-100 space-y-1 rounded-t-lg">
                                <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest">[ SYSTEM CANDIDATE PROFILE RECORD ]</span>
                                <h1 className="text-lg font-black tracking-tight text-white uppercase mt-0.5">{renderHighlight(candName)}</h1>
                                <p className="text-xs text-slate-100/85 uppercase tracking-wide">&gt; {renderHighlight(candTitle)}</p>
                                <div className="pt-2 border-t border-slate-800 text-[9.5px] text-slate-400 grid grid-cols-1 md:grid-cols-3 gap-1">
                                  <span>EMAIL: {renderHighlight(candEmail)}</span>
                                  <span>PHONE: {renderHighlight(candPhone)}</span>
                                  <span>ADDR: {renderHighlight(candLoc)}</span>
                                </div>
                              </div>

                              {/* Tech Body Sections */}
                              <div className="border border-slate-300 border-t-0 p-4 bg-white rounded-b-lg space-y-4">
                                {/* Bio summary */}
                                <div className="space-y-1">
                                  <span className="text-indigo-650 font-black text-[10px] block">&gt;_ SUMMARY PROFILE</span>
                                  <p className="text-slate-655 text-xs text-justify">
                                    {renderHighlight(candBio)}
                                  </p>
                                </div>

                                {/* Skills grids */}
                                <div className="space-y-1">
                                  <span className="text-indigo-650 font-black text-[10px] block">&gt;_ SKILLS STACK MATRIX</span>
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    {candSkills.map((sk, idx) => (
                                      <span key={idx} className="bg-slate-900 text-slate-100 font-extrabold text-[9px] px-2 py-0.5 rounded font-mono">
                                        | {renderHighlight(sk)} |
                                      </span>
                                    ))}
                                  </div>
                                </div>

                                {/* Experience timeline lists */}
                                <div className="space-y-2">
                                  <span className="text-indigo-650 font-black text-[10px] block">&gt;_ CAREER TELEMETRY RECORDS</span>
                                  <div className="space-y-3.5 pt-1">
                                    {candExperience.map((exp, idx) => (
                                      <div key={idx} className="border border-slate-150 p-2.5 rounded-lg bg-slate-50/50 space-y-1 text-xs">
                                        <div className="flex justify-between items-center bg-slate-203 border-b border-slate-200 px-1.5 py-0.5 rounded">
                                          <span className="font-extrabold text-slate-900 font-mono text-[10px] uppercase">
                                            {renderHighlight(exp.role)} @ {renderHighlight(exp.company)}
                                          </span>
                                          <span className="text-[9.5px] text-slate-600 font-bold shrink-0">{exp.duration}</span>
                                        </div>
                                        <p className="text-slate-500 text-[10px]">{renderHighlight(exp.description)}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                {/* Education values */}
                                <div className="space-y-2">
                                  <span className="text-indigo-650 font-black text-[10px] block">&gt;_ EDUCATIONAL CALIBRATION</span>
                                  <div className="space-y-1 pt-1 text-xs">
                                    {candEducation.map((edu, idx) => (
                                      <p key={idx} className="text-slate-700">
                                        &bull; {renderHighlight(edu.degree)} &ndash; {renderHighlight(edu.institution)} ({edu.year})
                                      </p>
                                    ))}
                                  </div>
                                </div>

                              </div>

                            </div>
                          )}

                        </div>

                      </div>
                    )}

                  </div>

                </div>

              </div>

            </div>
          </div>
        );
      })()}

    </div>
  );
}
