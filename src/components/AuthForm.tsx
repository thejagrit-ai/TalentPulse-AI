import React, { useState } from "react";
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  sendPasswordResetEmail, 
  sendEmailVerification,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  signInWithPopup,
  GoogleAuthProvider
} from "firebase/auth";
import { auth, db } from "../firebase";
import { doc, setDoc } from "firebase/firestore";
import { UserAccount } from "../types";
import { saveUserAccount } from "../services/db";
import { 
  Mail, 
  Lock, 
  User, 
  Check, 
  Sparkles,
  ArrowRight, 
  CheckCircle2, 
  AlertCircle 
} from "lucide-react";

interface AuthFormProps {
  onSuccess?: (account: UserAccount) => void;
  defaultMode?: "login" | "signup" | "forgot";
  defaultRole?: "candidate" | "recruiter";
}

export default function AuthForm({ onSuccess, defaultMode = "login", defaultRole = "candidate" }: AuthFormProps) {
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(defaultMode);
  
  // Form fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"candidate" | "recruiter">(defaultRole);
  const [rememberMe, setRememberMe] = useState(true);

  // States
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Set effects for external state changes
  React.useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  React.useEffect(() => {
    setRole(defaultRole);
  }, [defaultRole]);

  const handleModeChange = (newMode: "login" | "signup" | "forgot") => {
    setMode(newMode);
    setFeedback(null);
    setPassword("");
    setConfirmPassword("");
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setFeedback(null);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error("Google Auth error:", err);
      let errorMsg = err.message || "Could not authenticate with Google.";
      if (err.code === "auth/operation-not-allowed") {
        errorMsg = "Google Sign-In is disabled. Please verify your Firebase project settings.";
      }
      setFeedback({ type: "error", text: errorMsg });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setFeedback(null);

    try {
      if (mode === "login") {
        await setPersistence(
          auth, 
          rememberMe ? browserLocalPersistence : browserSessionPersistence
        );
        
        await signInWithEmailAndPassword(auth, email, password);
        // Successful login is handled globally via App's onAuthStateChanged listener
      } else if (mode === "signup") {
        if (password !== confirmPassword) {
          throw new Error("Passwords do not match. Please verify your passwords.");
        }

        // Set draft states in localStorage before creating user to bypass race condition hooks
        localStorage.setItem("registering_role", role);
        localStorage.setItem("registering_name", name || email.split("@")[0]);

        const credential = await createUserWithEmailAndPassword(auth, email, password);
        const user = credential.user;

        try {
          await sendEmailVerification(user);
        } catch (verifErr) {
          console.warn("Could not dispatch verification email: ", verifErr);
        }

        const newUserAccount: UserAccount = {
          id: user.uid,
          name: name || email.split("@")[0],
          email: user.email || email,
          role: role,
          suspended: false,
          ...(role === "recruiter" ? { verifiedRecruiter: false } : {}),
          createdAt: new Date().toISOString()
        };

        await saveUserAccount(newUserAccount);
        
        setFeedback({
          type: "success",
          text: "Account created successfully! We sent a validation email to confirm your access."
        });
        
        setTimeout(() => {
          setMode("login");
        }, 2500);
      } else if (mode === "forgot") {
        await sendPasswordResetEmail(auth, email);
        setFeedback({
          type: "success",
          text: "We sent an email with instructions to reset your password."
        });
      }
    } catch (err: any) {
      console.error("Auth error:", err);
      let errorMsg = err.message || "Something went wrong. Please check your login details.";
      if (err.code === "auth/user-not-found") {
        errorMsg = "We could not find an account with this email address.";
      } else if (err.code === "auth/wrong-password") {
        errorMsg = "Incorrect password. Please try again.";
      } else if (err.code === "auth/email-already-in-use") {
        errorMsg = "This email is already in use by another account.";
      } else if (err.code === "auth/weak-password") {
        errorMsg = "Your password must be at least 6 characters long.";
      } else if (err.code === "auth/invalid-email") {
        errorMsg = "Please enter a valid email address.";
      } else if (err.code === "auth/operation-not-allowed" || (err.message && err.message.includes("operation-not-allowed"))) {
        errorMsg = "Sign-in method 'Email/Password' is disabled in your Firebase Console. Please enable it under Authentication > Sign-in method, or sign in using Google below.";
      }
      setFeedback({ type: "error", text: errorMsg });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center py-10 px-4">
      <div className="bg-white border border-slate-200/80 rounded-3xl p-8 sm:p-10 w-full max-w-md shadow-lg space-y-6">
        
        {/* Simple Brand Header */}
        <div className="text-center space-y-1.5">
          <div className="w-11 h-11 rounded-2xl bg-indigo-600 flex items-center justify-center mx-auto text-white shadow-sm">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <h2 className="font-display font-extrabold text-2xl text-slate-900 tracking-tight">
            {mode === "login" && "Welcome Back"}
            {mode === "signup" && "Create Account"}
            {mode === "forgot" && "Reset Password"}
          </h2>
          <p className="text-slate-500 text-xs mt-1">
            {mode === "login" && "Sign in to access your jobs and account dashboard"}
            {mode === "signup" && "Join our platform to get hired or recruit candidates"}
            {mode === "forgot" && "Enter your email to reset your credentials"}
          </p>
        </div>

        {feedback && (
          <div className={`p-4 rounded-xl text-xs flex items-start gap-2.5 border ${
            feedback.type === "success" 
              ? "bg-emerald-50 border-emerald-100 text-emerald-800" 
              : "bg-rose-50 border-rose-100 text-rose-850"
          }`}>
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-650 shrink-0 mt-0.5" />
            )}
            <span className="leading-relaxed font-medium">{feedback.text}</span>
          </div>
        )}

        <form onSubmit={handleAuthSubmit} className="space-y-4">
          {/* signup only field: Name */}
          {mode === "signup" && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-9 pr-4 py-2.5 text-xs text-slate-800 placeholder-slate-400"
                  placeholder="John Doe"
                />
              </div>
            </div>
          )}

          {/* Email input (universal) */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 block">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-9 pr-4 py-2.5 text-xs text-slate-800 placeholder-slate-400"
                placeholder="name@example.com"
              />
            </div>
          </div>

          {/* Password inputs */}
          {mode !== "forgot" && (
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-slate-700">Password</label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => handleModeChange("forgot")}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-850 hover:underline"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 pr-4 py-2.5 text-xs text-slate-800 placeholder-slate-400"
                  placeholder="••••••••"
                />
              </div>
            </div>
          )}

          {/* Confirm Password (signup only) */}
          {mode === "signup" && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">Confirm Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-9 pr-4 py-2.5 text-xs text-slate-800 placeholder-slate-400"
                  placeholder="••••••••"
                />
              </div>
            </div>
          )}

          {/* Choose Account Type (signup only) */}
          {mode === "signup" && (
            <div className="space-y-2 mt-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
              <span className="block text-xs font-semibold text-slate-700">Choose Account Type</span>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setRole("candidate")}
                  className={`p-3 rounded-xl border text-left transition ${
                    role === "candidate"
                      ? "border-indigo-600 bg-indigo-50/40 text-indigo-900"
                      : "border-slate-200 bg-white hover:border-slate-355 text-slate-600"
                  }`}
                >
                  <span className="block font-bold text-xs">Candidate</span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">Find jobs & apply</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole("recruiter")}
                  className={`p-3 rounded-xl border text-left transition ${
                    role === "recruiter"
                      ? "border-emerald-600 bg-emerald-50/40 text-emerald-900"
                      : "border-slate-200 bg-white hover:border-slate-355 text-slate-600"
                  }`}
                >
                  <span className="block font-bold text-xs">Recruiter</span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">Post jobs & hire</span>
                </button>
              </div>
            </div>
          )}

          {/* Remember Me (login only) */}
          {mode === "login" && (
            <div className="flex items-center justify-between py-1 text-xs">
              <label className="flex items-center gap-2 text-slate-605 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 bg-white"
                />
                <span className="text-slate-600 font-normal">Remember Me</span>
              </label>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-xl font-bold text-xs text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 transition duration-150 flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></div>
            ) : (
              <>
                <span>
                  {mode === "login" && "Login"}
                  {mode === "signup" && "Create Account"}
                  {mode === "forgot" && "Reset Password"}
                </span>
                <ArrowRight className="w-4 h-4 text-white" />
              </>
            )}
          </button>
        </form>

        {mode !== "forgot" && (
          <div className="space-y-4">
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-100"></div>
              <span className="flex-shrink mx-4 text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">or continue with</span>
              <div className="flex-grow border-t border-slate-100"></div>
            </div>

            <button
              type="button"
              id="google-signin-btn"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-705 font-bold text-xs transition shadow-sm cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#ea4335"
                  d="M12.24 10.285V14.4h6.887c-.648 2.433-2.51 4.13-5.267 4.13-3.667 0-6.643-2.976-6.643-6.643s2.976-6.643 6.643-6.643c1.731 0 3.3.662 4.49 1.74l3.153-3.153C19.231 1.77 15.96 0 12 0 5.372 0 0 5.372 0 12s5.372 12 12 12c6 0 11.24-4.321 11.24-11.24a10.8 10.8 0 00-.24-2.475H12.24z"
                />
              </svg>
              <span>Sign in with Google</span>
            </button>
          </div>
        )}

        {/* Footer toggling link */}
        <div className="border-t border-slate-100 pt-5 text-center text-xs">
          {mode === "login" ? (
            <p className="text-slate-605 font-medium">
              Don't have an account?{" "}
              <button
                type="button"
                onClick={() => handleModeChange("signup")}
                className="font-bold text-indigo-600 hover:text-indigo-805 hover:underline"
              >
                Create Account
              </button>
            </p>
          ) : mode === "signup" ? (
            <p className="text-slate-605 font-medium">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => handleModeChange("login")}
                className="font-bold text-indigo-600 hover:text-indigo-805 hover:underline"
              >
                Login
              </button>
            </p>
          ) : (
            <p className="text-slate-605 font-medium">
              Ready to sign in?{" "}
              <button
                type="button"
                onClick={() => handleModeChange("login")}
                className="font-bold text-indigo-600 hover:text-indigo-855 hover:underline"
              >
                Login
              </button>
            </p>
          )}
        </div>

      </div>
    </div>
  );
}
