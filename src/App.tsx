import React, { useState, useEffect } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { 
  Sparkles, 
  Briefcase, 
  Star, 
  ShieldAlert, 
  CheckCircle2,
  Lock,
  ArrowRight
} from "lucide-react";
import { auth, db } from "./firebase";
import { getUserAccount, saveUserAccount } from "./services/db";
import { UserAccount } from "./types";
import Navbar from "./components/Navbar";
import CandidateDashboard from "./components/CandidateDashboard";
import RecruiterDashboard from "./components/RecruiterDashboard";
import AdminDashboard from "./components/AdminDashboard";
import ChatPanel from "./components/ChatPanel";
import AuthForm from "./components/AuthForm";
import PublicHomepage from "./components/PublicHomepage";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Navigator channels (Default is home)
  const [activeView, setActiveView] = useState<"home" | "admin" | "auth">("home");
  const [authFormMode, setAuthFormMode] = useState<"login" | "signup">("login");
  const [authFormRole, setAuthFormRole] = useState<"candidate" | "recruiter">("candidate");
  const [showChat, setShowChat] = useState(false);

  // Fallback onboarding selection
  const [showRoleSelectModal, setShowRoleSelectModal] = useState(false);
  const [onboardingSuccess, setOnboardingSuccess] = useState("");

  const navigateTo = (view: "home" | "admin" | "auth") => {
    setActiveView(view);
    const nextPath = view === "admin" ? "/admin/dashboard" : view === "auth" ? "/auth" : "/";
    if (window.location.pathname !== nextPath) {
      window.history.pushState({ view }, "", nextPath);
    }
  };

  useEffect(() => {
    let unsubSnapshot: (() => void) | null = null;

    const syncViewFromPath = () => {
      const pathname = window.location.pathname;
      if (pathname.startsWith("/admin")) {
        setActiveView("admin");
      } else if (pathname.startsWith("/auth")) {
        setActiveView("auth");
      } else {
        setActiveView("home");
      }
    };

    syncViewFromPath();
    window.addEventListener("popstate", syncViewFromPath);
    
    const unsubAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      
      if (unsubSnapshot) {
        unsubSnapshot();
        unsubSnapshot = null;
      }

      if (currentUser) {
        setIsLoading(true);
        const userRef = doc(db, "users", currentUser.uid);

        unsubSnapshot = onSnapshot(userRef, async (docSnap) => {
          if (docSnap.exists()) {
            const acc = docSnap.data() as UserAccount;
            setAccount(acc);
            setShowRoleSelectModal(false);
            setIsLoading(false);

            if (acc.role === "admin") {
              navigateTo("admin");
            }
          } else {
            // Check race condition key in localStorage
            const registeringRole = localStorage.getItem("registering_role");
            const registeringName = localStorage.getItem("registering_name");

            if (registeringRole) {
              const payload: UserAccount = {
                id: currentUser.uid,
                name: registeringName || currentUser.displayName || currentUser.email?.split("@")[0] || "User",
                email: currentUser.email || "",
                role: registeringRole as any,
                suspended: false,
                ...(registeringRole === "recruiter" ? { verifiedRecruiter: false } : {}),
                createdAt: new Date().toISOString()
              };
              
              try {
                await saveUserAccount(payload);
                setAccount(payload);
                setShowRoleSelectModal(false);
                setIsLoading(false);
                localStorage.removeItem("registering_role");
                localStorage.removeItem("registering_name");
              } catch (err) {
                console.error("Race condition saveUserAccount error: ", err);
                setShowRoleSelectModal(true);
                setIsLoading(false);
              }
            } else {
              setAccount(null);
              setShowRoleSelectModal(true);
              setIsLoading(false);
            }
          }
        }, (err) => {
          console.error("Live user account snapshot listen error: ", err);
          setIsLoading(false);
        });
      } else {
        setAccount(null);
        navigateTo("home");
        setIsLoading(false);
      }
    });

    return () => {
      unsubAuth();
      window.removeEventListener("popstate", syncViewFromPath);
      if (unsubSnapshot) unsubSnapshot();
    };
  }, []);

  // Set up the designated role
  const handleOnboardRole = async (selectedRole: "candidate" | "recruiter") => {
    if (!user) return;
    setIsLoading(true);

    try {
      const payload: UserAccount = {
        id: user.uid,
        name: user.displayName || user.email?.split("@")[0] || "Acquisition Partner",
        email: user.email || "partner@globalrecruitment.co",
        role: selectedRole,
        ...(selectedRole === "recruiter" ? { verifiedRecruiter: false } : {}),
        suspended: false,
        createdAt: new Date().toISOString()
      };

      await saveUserAccount(payload);
      setAccount(payload);
      setShowRoleSelectModal(false);
      setOnboardingSuccess(`Onboarded successfully as ${selectedRole === "recruiter" ? "Recruiter" : "Candidate"}!`);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-4">
        <div className="relative w-12 h-12 rounded-xl bg-indigo-600 animate-spin flex items-center justify-center">
          <div className="w-8 h-8 bg-slate-50 rounded-lg"></div>
        </div>
        <span className="font-sans text-xs text-slate-500 font-semibold tracking-wide animate-pulse">
          Loading your account...
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* 1. Global Navigation */}
      <Navbar 
        user={user} 
        account={account} 
        activeView={activeView}
        setActiveView={(view) => navigateTo(view)}
        onOpenChat={() => setShowChat(!showChat)}
      />

      {/* 2. Primary Views Router */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {onboardingSuccess && (
          <div className="mb-6 p-4 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-2xl text-xs flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4.5 h-4.5 flex-shrink-0 text-emerald-600" />
              <span className="font-semibold">{onboardingSuccess}</span>
            </div>
            <button onClick={() => setOnboardingSuccess("")} className="text-emerald-700 hover:text-emerald-950 font-bold">&times;</button>
          </div>
        )}

        {!user ? (
          /* Handle unauthenticated views (Home Landing vs Auth Panels) */
          <div className="animate-fade-in">
            {activeView === "home" ? (
              <PublicHomepage 
                onNavigateAuth={(mode, role) => {
                  setAuthFormMode(mode as any);
                  if (role) setAuthFormRole(role);
                  setActiveView("auth");
                }}
              />
            ) : (
              <div className="max-w-md mx-auto py-8 space-y-4">
                <button 
                  onClick={() => setActiveView("home")} 
                  className="inline-flex items-center gap-1 text-xs font-bold text-indigo-650 hover:text-indigo-800 transition cursor-pointer"
                >
                  &larr; Back to job board
                </button>
                <div className="bg-white border border-slate-200 rounded-3xl p-1 shadow-sm">
                  <AuthForm 
                    defaultMode={authFormMode} 
                    defaultRole={authFormRole} 
                    onSuccess={(acc) => setAccount(acc)} 
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Authenticated dynamic dashboard pages routing */
          <div className="animate-fade-in">
            {activeView === "admin" && account?.role === "admin" ? (
              <AdminDashboard user={user} />
            ) : (
              /* Role specific views routing */
              <>
                {account?.role === "candidate" && (
                  <CandidateDashboard user={user} />
                )}
                {account?.role === "recruiter" && (
                  <RecruiterDashboard user={user} />
                )}
              </>
            )}
          </div>
        )}
      </main>

      {/* 3. collapsible Real-time floating Chat workspace overlay */}
      {user && showChat && (
        <ChatPanel user={user} onClose={() => setShowChat(false)} />
      )}

      {/* 4. Onboarding Prompt Role Select Modal Overlay if first sign-in */}
      {showRoleSelectModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white border border-slate-200 shadow-xl rounded-3xl p-8 max-w-md w-full space-y-6 text-center">
            <div className="relative w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 mx-auto">
              <Sparkles className="w-6 h-6 text-indigo-600" />
            </div>

            <div>
              <h2 className="font-display font-extrabold text-xl text-slate-900 tracking-tight">Setup Account Type</h2>
              <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">
                Choose how you would like to use our platform to continue.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5">
              <button
                id="btn-signup-role-candidate"
                onClick={() => handleOnboardRole("candidate")}
                className="p-4 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-indigo-300 text-left transition duration-150 flex items-center space-x-4"
              >
                <div className="p-2.5 bg-indigo-50 rounded-xl text-indigo-600 shrink-0">
                  <Star className="w-5 h-5 text-indigo-600" />
                </div>
                <div className="min-w-0">
                  <span className="block font-bold text-slate-900 text-sm">I'm a Candidate</span>
                  <span className="block text-slate-500 text-[11px] mt-0.5 leading-normal">Find job openings, apply with your resume, and track applications.</span>
                </div>
              </button>

              <button
                id="btn-signup-role-recruiter"
                onClick={() => handleOnboardRole("recruiter")}
                className="p-4 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-emerald-300 text-left transition duration-150 flex items-center space-x-4"
              >
                <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-600 shrink-0">
                  <Briefcase className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="min-w-0">
                  <span className="block font-bold text-slate-900 text-sm">I'm a Recruiter</span>
                  <span className="block text-slate-500 text-[11px] mt-0.5 leading-normal">Post job openings, view applications, and find candidates.</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Minimal footer */}
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-450 bg-white font-medium">
        TalentPulse &copy; 2026 &bull; Simple and Vetted Recruitment Platform.
      </footer>
    </div>
  );
}
