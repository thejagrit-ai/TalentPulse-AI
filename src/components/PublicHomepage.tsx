import React, { useState, useEffect } from "react";
import { 
  Search, 
  MapPin, 
  Briefcase, 
  Target, 
  Users, 
  CheckCircle2, 
  ArrowRight, 
  Compass, 
  Sparkles, 
  TrendingUp, 
  Award, 
  ChevronRight,
  ShieldCheck
} from "lucide-react";
import { getJobs } from "../services/db";
import { JobListing } from "../types";

interface PublicHomepageProps {
  onNavigateAuth: (mode: "login" | "signup", defaultRole?: "candidate" | "recruiter") => void;
}

export default function PublicHomepage({ onNavigateAuth }: PublicHomepageProps) {
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [searchText, setSearchText] = useState("");
  const [locationText, setLocationText] = useState("");
  const [filteredJobs, setFilteredJobs] = useState<JobListing[]>([]);

  // Simulated companies data
  const companies = [
    { name: "Stripe", logo: "💳", industry: "Fintech", size: "Global", jobs: 12 },
    { name: "Linear", logo: "📉", industry: "Software", size: "150-500", jobs: 4 },
    { name: "Vercel", logo: "▲", industry: "Cloud Tech", size: "500-1000", jobs: 9 },
    { name: "Supabase", logo: "⚡", industry: "Database", size: "100-250", jobs: 3 },
    { name: "Duolingo", logo: "🦉", industry: "EdTech", size: "500-1000", jobs: 6 },
    { name: "Retool", logo: "🛠️", industry: "Enterprise", size: "250-500", jobs: 8 },
  ];

  // Testimonials
  const successStories = [
    {
      quote: "TalentPulse transformed our developer hiring pipeline. We found an exceptional full-stack developer in just 6 days, vetted completely through their intelligent evaluation boards.",
      author: "Marcus Vance",
      role: "VP of Engineering, Linear Corp",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120"
    },
    {
      quote: "As a Candidate, the ATS scoring analyzer and AI match recommendations made me realize exactly where my resume was lacking. Applied to three dream jobs, got two interview rounds!",
      author: "Serena Zhao",
      role: "Senior React Architect, Stripe Alumni",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120"
    }
  ];

  useEffect(() => {
    async function loadLandingJobs() {
      try {
        const approved = await getJobs("approved");
        setJobs(approved || []);
        setFilteredJobs(approved?.slice(0, 4) || []);
      } catch (err) {
        console.error("Landing jobs read failure:", err);
      }
    }
    loadLandingJobs();
  }, []);

  const handleSearch = () => {
    const results = jobs.filter(j => {
      const matchQuery = j.title.toLowerCase().includes(searchText.toLowerCase()) || 
                          j.company.toLowerCase().includes(searchText.toLowerCase()) ||
                          j.description.toLowerCase().includes(searchText.toLowerCase());
      const matchLoc = j.location.toLowerCase().includes(locationText.toLowerCase());
      return matchQuery && matchLoc;
    });
    setFilteredJobs(results.slice(0, 6));
  };

  return (
    <div className="space-y-20 pb-16 animate-fade-in text-slate-800">
      
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden rounded-3xl bg-slate-900 text-white p-8 sm:p-12 md:p-16 shadow-xl border border-slate-800">
        <div className="absolute top-0 right-0 w-[45%] h-[45%] bg-indigo-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-[30%] h-[30%] bg-emerald-500/5 rounded-full blur-2xl"></div>
        
        <div className="relative z-10 max-w-4xl space-y-6">
          <div className="inline-flex items-center gap-1.5 bg-slate-800/80 border border-slate-750 p-1.5 pr-3 rounded-full text-xs text-indigo-300 font-semibold tracking-wide">
            <span className="bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">NEW</span>
            <span>Unveiling ATS Optimizer & Core Candidate Verification</span>
          </div>
          
          <h1 className="font-display font-extrabold text-4xl sm:text-5xl md:text-6xl tracking-tight leading-[1.08] text-white">
            Aligning human expertise <br className="hidden sm:inline" />
            with <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-300 to-emerald-300">elite career opportunities</span>.
          </h1>
          
          <p className="text-slate-350 text-sm sm:text-base leading-relaxed max-w-2xl">
            The modern, non-cluttered workspace engineered to empower jobseekers with AI-coached credentials and help acquisition leads secure vetted tech talent instantly.
          </p>

          {/* Interactive Job Seek Search Row */}
          <div className="bg-white rounded-2xl p-2.5 sm:p-3.5 shadow-lg border border-slate-100 flex flex-col md:flex-row gap-3.5 mt-8 max-w-3xl">
            <div className="flex-1 relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
              <input 
                type="text" 
                placeholder="Job title, key skills, or company..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="w-full bg-transparent text-slate-850 pl-11 pr-4 py-3 placeholder-slate-400 text-xs border-0 focus:ring-0 focus:outline-none"
              />
            </div>
            
            <div className="w-full md:w-56 relative border-t md:border-t-0 md:border-l border-slate-100">
              <MapPin className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5 md:left-4" />
              <input 
                type="text" 
                placeholder="Location or 'Remote'"
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                className="w-full bg-transparent text-slate-850 pl-11 pr-4 py-3 placeholder-slate-400 text-xs border-0 focus:ring-0 focus:outline-none"
              />
            </div>

            <button 
              onClick={handleSearch}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-3.5 px-6 rounded-xl transition shrink-0 flex items-center justify-center gap-1.5 shadow"
            >
              <span>Explore Roles</span>
              <ArrowRight className="w-4 h-4 text-white" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-4 text-xs text-slate-400">
            <span className="font-bold uppercase tracking-wider text-[10px] text-slate-500">Popular:</span>
            <button onClick={() => { setSearchText("React"); handleSearch(); }} className="hover:text-white transition">React Architect</button>
            <button onClick={() => { setSearchText("Data"); handleSearch(); }} className="hover:text-white transition">Data Engineer</button>
            <button onClick={() => { setSearchText("TypeScript"); handleSearch(); }} className="hover:text-white transition">TypeScript Specialist</button>
            <button onClick={() => { setSearchText("Manager"); handleSearch(); }} className="hover:text-white transition">Product Lead</button>
          </div>
        </div>
      </section>

      {/* 2. FEATURES SECTION */}
      <section className="space-y-12">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="text-xs font-bold text-indigo-605 uppercase tracking-widest">Built For Better Hiring</span>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">
            Comprehensive pipelines, minimal noise. It's that simple.
          </h2>
          <p className="text-slate-500 text-xs leading-relaxed">
            Eliminating back-and-forth threads with direct profile evaluations, live chat portals, and autonomous matching tools.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white border border-slate-200/85 p-6 rounded-2xl shadow-sm space-y-4 hover:border-indigo-300 transition duration-150">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Compass className="w-5.5 h-5.5" />
            </div>
            <h3 className="font-display font-bold text-sm text-slate-900">1. Clean Career Matchmaking</h3>
            <p className="text-slate-500 text-xs leading-relaxed">
              Find positions exactly matching your stack. Let our adaptive compatibility indicator rate your credentials instantly.
            </p>
            <button 
              onClick={() => onNavigateAuth("signup", "candidate")} 
              className="text-xs text-indigo-600 font-bold hover:text-indigo-800 inline-flex items-center gap-1 transition"
            >
              Sign Up as Candidate <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white border border-slate-200/85 p-6 rounded-2xl shadow-sm space-y-4 hover:border-emerald-300 transition duration-150">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Users className="w-5.5 h-5.5" />
            </div>
            <h3 className="font-display font-bold text-sm text-slate-900">2. Secure Talent Pipeline</h3>
            <p className="text-slate-500 text-xs leading-relaxed">
              Draft comprehensive job listings, screen applications utilizing rigorous grading, and shortlist talent seamlessly.
            </p>
            <button 
              onClick={() => onNavigateAuth("signup", "recruiter")} 
              className="text-xs text-emerald-600 font-bold hover:text-emerald-800 inline-flex items-center gap-1 transition"
            >
              Post Open Roles <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white border border-slate-200/85 p-6 rounded-2xl shadow-sm space-y-4 hover:border-purple-300 transition duration-150">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Sparkles className="w-5.5 h-5.5" />
            </div>
            <h3 className="font-display font-bold text-sm text-slate-900">3. Interactive AI Mentorship</h3>
            <p className="text-slate-500 text-xs leading-relaxed">
              Optimize your curriculum vitae using automated scoring. Gain deep real-time advice from our built-in Career Advisor.
            </p>
            <button 
              onClick={() => onNavigateAuth("signup", "candidate")} 
              className="text-xs text-purple-650 font-bold hover:text-purple-800 inline-flex items-center gap-1 transition"
            >
              Analyze Your Resume <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 3. POPULAR JOBS LISTING */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row items-baseline sm:items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-display font-extrabold text-xl text-slate-900 tracking-tight">Vetted Job Openings</h2>
            <p className="text-slate-500 text-xs mt-0.5">Explore active career choices published by vetted recruiters.</p>
          </div>
          <button 
            onClick={() => onNavigateAuth("login")}
            className="text-xs text-slate-500 hover:text-indigo-650 font-bold transition flex items-center gap-1"
          >
            <span>View All {jobs.length} Active Jobs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredJobs.length === 0 ? (
            <div className="col-span-2 bg-slate-50 rounded-2xl p-10 text-center border border-slate-200">
              <Briefcase className="w-10 h-10 text-slate-400 stroke-1 mx-auto mb-2" />
              <p className="font-bold text-sm text-slate-700">No active job listings are listed yet.</p>
              <p className="text-xs text-slate-500 mt-1">Recruiters: log in to publish the very first opening!</p>
              <button 
                onClick={() => onNavigateAuth("login", "recruiter")}
                className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow"
              >
                Post a Job
              </button>
            </div>
          ) : (
            filteredJobs.map(j => (
              <div key={j.id} className="bg-white border border-slate-200/90 p-6 rounded-2xl hover:shadow transition duration-150 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="bg-indigo-50 border border-indigo-100 text-indigo-705 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">
                      {j.type} &bull; {j.commitment}
                    </span>
                    <span className="text-xs font-bold text-indigo-650">${j.salaryMin.toLocaleString()} - ${j.salaryMax.toLocaleString()} / yr</span>
                  </div>
                  <h3 className="font-display font-extrabold text-sm text-slate-900 mt-3">{j.title}</h3>
                  <p className="text-xs text-slate-655 font-bold mt-0.5">{j.company} &bull; {j.location}</p>
                  <p className="text-xs text-slate-500 leading-relaxed mt-2.5 line-clamp-2">{j.description}</p>
                  
                  <div className="flex flex-wrap gap-1 mt-4">
                    {j.skillsRequired?.slice(0, 4).map(skill => (
                      <span key={skill} className="bg-slate-50 border border-slate-250 text-slate-600 text-[10px] px-2.5 py-0.5 rounded-lg">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-100 mt-5 pt-4 flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-505" />
                    <span>Applications Open</span>
                  </div>
                  <button 
                    onClick={() => onNavigateAuth("login", "candidate")}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shadow-sm"
                  >
                    Apply Now
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 4. FEATURED COMPANIES */}
      <section className="space-y-8 bg-slate-50 rounded-2xl p-8 border border-slate-100">
        <div className="text-center space-y-1.5">
          <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">World Class Engineering Organizations</span>
          <h2 className="font-display font-bold text-base text-slate-800">Featured Hiring Hubs</h2>
        </div>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {companies.map(c => (
            <div 
              key={c.name} 
              className="bg-white border border-slate-150 p-4 rounded-xl text-center shadow-xs flex flex-col items-center space-y-2 hover:border-indigo-300 transition"
            >
              <span className="text-2xl">{c.logo}</span>
              <div>
                <h4 className="font-bold text-xs text-slate-900">{c.name}</h4>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">{c.industry}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. HOW IT WORKS */}
      <section className="space-y-12">
        <div className="text-center space-y-2.5 max-w-xl mx-auto">
          <span className="text-xs font-bold text-indigo-605 uppercase tracking-wider">Simple Process</span>
          <h2 className="font-display font-extrabold text-2xl text-slate-900 tracking-tight">How TalentPulse Coordinates Your Fit</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center relative">
          <div className="space-y-3">
            <div className="w-11 h-11 bg-indigo-600 text-white text-xs font-mono font-extrabold rounded-full flex items-center justify-center mx-auto shadow-md">01</div>
            <h3 className="font-display font-bold text-sm text-slate-850">Establish Authenticated Account</h3>
            <p className="text-slate-500 text-xs leading-relaxed max-w-xs mx-auto">
              Create a Candidate or Recruiter workspace and select your role permanently inside Firestore details.
            </p>
          </div>
          <div className="space-y-3">
            <div className="w-11 h-11 bg-slate-900 text-white text-xs font-mono font-extrabold rounded-full flex items-center justify-center mx-auto shadow-md">02</div>
            <h3 className="font-display font-bold text-sm text-slate-850">Refine Profile and Vetting Parameters</h3>
            <p className="text-slate-500 text-xs leading-relaxed max-w-xs mx-auto">
              Add professional accomplishments, experiences and assets. Analyze alignment using specialized assessment algorithms.
            </p>
          </div>
          <div className="space-y-3">
            <div className="w-11 h-11 bg-indigo-600 text-white text-xs font-mono font-extrabold rounded-full flex items-center justify-center mx-auto shadow-md">03</div>
            <h3 className="font-display font-bold text-sm text-slate-850">Secure the Target Partnership</h3>
            <p className="text-slate-500 text-xs leading-relaxed max-w-xs mx-auto">
              Engage candidate-recruiter logs via live messaging, track offer checklists, and conclude contract arrangements.
            </p>
          </div>
        </div>
      </section>

      {/* 6. SUCCESS STORIES */}
      <section className="bg-slate-900 text-white rounded-3xl p-8 sm:p-12 relative overflow-hidden border border-slate-800 shadow-xl">
        <div className="absolute top-0 left-0 w-32 h-32 bg-indigo-650/10 rounded-full blur-2xl"></div>
        
        <div className="relative z-10 space-y-8">
          <div className="flex items-center gap-1.5 text-xs text-indigo-300 font-semibold uppercase tracking-wider">
            <Award className="w-4.5 h-4.5 text-indigo-305" />
            <span>Candidate & Recruiter Endorsements</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 divide-y md:divide-y-0 md:divide-x divide-slate-800">
            {successStories.map((s, index) => (
              <div key={s.author} className={`space-y-4 ${index > 0 && "pt-6 md:pt-0 md:pl-8"}`}>
                <p className="text-slate-300 italic text-xs leading-relaxed font-semibold">"{s.quote}"</p>
                <div className="flex items-center gap-3">
                  <img src={s.avatar} alt={s.author} className="w-9 h-9 rounded-full object-cover border border-slate-700 bg-slate-800" referrerPolicy="no-referrer" />
                  <div>
                    <h5 className="text-xs font-bold text-white">{s.author}</h5>
                    <p className="text-[10px] text-slate-400 font-medium">{s.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to action footer banner */}
      <section className="text-center space-y-6">
        <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900">
          Ready to experience the next evolution of job acquisition?
        </h2>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <button 
            onClick={() => onNavigateAuth("signup", "candidate")}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shadow hover:shadow-md flex items-center gap-1"
          >
            Create Candidate Account <ChevronRight className="w-4 h-4 text-white" />
          </button>
          <button 
            onClick={() => onNavigateAuth("signup", "recruiter")}
            className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition shadow hover:shadow-md flex items-center gap-1"
          >
            Recruit Premium Talent <ChevronRight className="w-4 h-4 text-white" />
          </button>
        </div>
      </section>

    </div>
  );
}
