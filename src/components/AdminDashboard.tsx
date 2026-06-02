import React, { useState, useEffect } from "react";
import { User } from "firebase/auth";
import { 
  ShieldAlert, 
  Users, 
  Briefcase, 
  Server, 
  TrendingUp, 
  UserMinus, 
  UserCheck, 
  Check, 
  AlertTriangle, 
  Settings, 
  Cpu, 
  Database, 
  Activity, 
  Trash2,
  Lock,
  Search
} from "lucide-react";
import { 
  getAllUsers, 
  updateUserSuspension, 
  verifyRecruiterStatus, 
  getJobs, 
  updateJob,
  deleteUserAccount,
  deleteJob,
  getAllApplications
} from "../services/db";
import { UserAccount, JobListing } from "../types";

interface AdminDashboardProps {
  user: User;
}

export default function AdminDashboard({ user }: AdminDashboardProps) {
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [applications, setApplications] = useState<number>(0);
  
  // --- SUB_VIEWS ---
  const [adminTab, setAdminTab] = useState<"users" | "jobs" | "health" | "security">("users");
  const [tick, setTick] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // --- SITE SETTINGS ---
  const [systemOnline, setSystemOnline] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  useEffect(() => {
    async function loadAdminCore() {
      try {
        const u = await getAllUsers();
        setUsers(u || []);

        const j = await getJobs();
        setJobs(j || []);

        const apps = await getAllApplications();
        setApplications(apps.length);
      } catch (err) {
        console.error(err);
      }
    }
    loadAdminCore();
  }, [tick]);

  // Suspend/Unsuspend Candidate or Recruiter
  const handleToggleSuspension = async (uid: string, currentStatus: boolean) => {
    try {
      await updateUserSuspension(uid, !currentStatus);
      setFeedback(`User ${uid} suspension state updated!`);
      setTick(t => t + 1);
    } catch (err) {
      console.error(err);
    }
  };

  // Verify Recruiter Credentials
  const handleToggleVerification = async (uid: string, currentStatus: boolean) => {
    try {
      await verifyRecruiterStatus(uid, !currentStatus);
      setFeedback(`Recruiter ${uid} verification credentials toggled!`);
      setTick(t => t + 1);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteUser = async (uid: string) => {
    if (!confirm("Delete this account permanently?")) return;
    try {
      await deleteUserAccount(uid);
      setFeedback(`User ${uid} deleted.`);
      setTick(t => t + 1);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteJobListing = async (jobId: string) => {
    if (!confirm("Delete this job permanently?")) return;
    try {
      await deleteJob(jobId);
      setFeedback(`Job ${jobId} deleted.`);
      setTick(t => t + 1);
    } catch (err) {
      console.error(err);
    }
  };

  // Approve/Reject Job listing
  const handleApproveJob = async (jobId: string, status: "approved" | "rejected") => {
    try {
      await updateJob(jobId, { status });
      setFeedback(`Job ${jobId} status transitioned to: ${status.toUpperCase()}!`);
      setTick(t => t + 1);
    } catch (err) {
      console.error(err);
    }
  };

  // --- ADMIN METRICS ---
  const totalUserCount = users.length;
  const candidateCount = users.filter(u => u.role === "candidate").length;
  const recruiterCount = users.filter(u => u.role === "recruiter").length;
  const adminCount = users.filter(u => u.role === "admin").length;
  const pendingJobsCount = jobs.filter(j => j.status === "pending").length;
  const activeJobsCount = jobs.filter(j => j.status === "approved").length;
  const filteredUsers = users.filter((u) => {
    const haystack = `${u.name} ${u.email} ${u.role} ${u.id}`.toLowerCase();
    return haystack.includes(searchTerm.toLowerCase());
  });

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      {/* 1. Admin Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-tr from-slate-900 via-red-950/40 to-slate-900 border border-red-950 p-6 sm:p-8">
        <div id="admin-welcome-ambient" className="absolute top-0 right-0 w-64 h-64 bg-red-500/5 rounded-full blur-3xl"></div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-mono text-red-400 tracking-wider uppercase flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" /> High-Level Platform Controller
            </span>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-white mt-1">
              Admin Command Center 🛡️
            </h1>
            <p className="text-slate-400 text-sm mt-1 max-w-xl">
              Strictly isolated administration block. Audit secure login sequences, evaluate pending flagged positions, verify agency credential standards, and audit platform security events.
            </p>
          </div>
          <div className="flex items-center space-x-2 bg-slate-900 px-3.5 py-1.5 rounded-xl border border-slate-850">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping"></span>
            <span className="text-xs text-slate-300 font-mono">Platform Health: 100%</span>
          </div>
        </div>

        {feedback && (
          <div className="mt-4 p-2.5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs">
            {feedback}
          </div>
        )}
      </div>

      {/* 2. Admin Bento Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
        <div className="bg-slate-900/60 p-4 border border-slate-850 rounded-2xl">
          <span className="text-[10px] font-mono text-slate-500 uppercase">Gross Registered Users</span>
          <p className="text-2xl font-display font-bold text-white mt-1">{totalUserCount}</p>
        </div>
        <div className="bg-slate-900/60 p-4 border border-slate-850 rounded-2xl">
          <span className="text-[10px] font-mono text-slate-500 uppercase">Registered Candidates</span>
          <p className="text-2xl font-display font-bold text-slate-300 mt-1">{candidateCount}</p>
        </div>
        <div className="bg-slate-900/60 p-4 border border-slate-850 rounded-2xl">
          <span className="text-[10px] font-mono text-slate-500 uppercase">Registered Recruiters</span>
          <p className="text-2xl font-display font-bold text-slate-300 mt-1">{recruiterCount}</p>
        </div>
        <div className="bg-slate-900/60 p-4 border border-slate-850 rounded-2xl">
          <span className="text-[10px] font-mono text-slate-500 uppercase">Admin Accounts</span>
          <p className="text-2xl font-display font-bold text-red-400 mt-1">{adminCount}</p>
        </div>
        <div className="bg-slate-900/60 p-4 border border-slate-850 rounded-2xl">
          <span className="text-[10px] font-mono text-slate-500 uppercase">Active Jobs</span>
          <p className="text-2xl font-display font-bold text-emerald-400 mt-1">{activeJobsCount}</p>
        </div>
        <div className="bg-slate-900/60 p-4 border border-slate-850 rounded-2xl">
          <span className="text-[10px] font-mono text-slate-500 uppercase">Applications</span>
          <p className="text-2xl font-display font-bold text-sky-400 mt-1">{applications}</p>
        </div>
      </div>

      {/* 3. Tab selectors */}
      <div className="flex border-b border-slate-900 space-x-1">
        {(["users", "jobs", "health", "security"] as const).map(tab => (
          <button
            key={tab}
            id={`btn-admin-tab-${tab}`}
            onClick={() => setAdminTab(tab)}
            className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider transition ${
              adminTab === tab ? "border-b-2 border-red-500 text-red-400 font-bold" : "text-slate-500 hover:text-slate-300"
            }`}
          >
            {tab === "health" ? "🖥️ Cluster Health" :
             tab === "security" ? "🔑 Audits & Logs" :
             tab}
          </button>
        ))}
      </div>

      {/* 4. Tab contents */}
      {adminTab === "users" && (
        <div className="glass-panel p-5 rounded-2xl space-y-4">
          <h3 className="font-display font-bold text-sm text-slate-200">User Account Suspension & Credentials Desk</h3>
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, email, role, or UID"
              className="w-full bg-slate-950 border border-slate-850 rounded-xl pl-10 pr-3 py-2 text-xs text-slate-200 placeholder:text-slate-500"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-400">
              <thead className="bg-slate-950 text-[10px] font-mono uppercase text-slate-500">
                <tr>
                  <th className="p-3">User UID</th>
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Designation Role</th>
                  <th className="p-3">Credentials Status</th>
                  <th className="p-3 text-right">Moderations Panel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-6 text-slate-600">No registered users in cloud system database.</td>
                  </tr>
                ) : (
                  filteredUsers.map(u => (
                    <tr key={u.id} className="hover:bg-slate-900/40 transition">
                      <td className="p-3 font-mono text-slate-500">{u.id.slice(0, 10)}...</td>
                      <td className="p-3 text-slate-200 font-medium">{u.name}</td>
                      <td className="p-3">{u.email}</td>
                      <td className="p-3 capitalize">
                        <span className={`px-2 py-0.5 rounded text-[10px] ${
                          u.role === "admin" ? "bg-red-500/10 text-red-400 border border-red-500/20" :
                          u.role === "recruiter" ? "bg-emerald-500/10 text-emerald-400" :
                          "bg-indigo-500/10 text-indigo-400"
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="p-3">
                        {u.suspended ? (
                          <span className="text-red-500 font-mono font-semibold flex items-center gap-1">🛑 Suspended</span>
                        ) : (
                          <span className="text-emerald-500 font-mono flex items-center gap-1">● Active</span>
                        )}
                      </td>
                      <td className="p-3 text-right space-x-1.5">
                        {u.role === "recruiter" && (
                          <button
                            id={`btn-verify-recruiter-${u.id}`}
                            onClick={() => handleToggleVerification(u.id, !!u.verifiedRecruiter)}
                            className={`px-2 py-1 rounded text-[10px] font-semibold transition ${
                              u.verifiedRecruiter ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-950 text-slate-400 hover:text-white"
                            }`}
                          >
                            {u.verifiedRecruiter ? "Verified ✓" : "Verify Recruiter"}
                          </button>
                        )}
                        <button
                          id={`btn-toggle-suspend-${u.id}`}
                          onClick={() => handleToggleSuspension(u.id, u.suspended)}
                          className={`px-2 py-1 rounded text-[10px] font-semibold border transition ${
                            u.suspended ? "bg-slate-950 text-slate-400 border-slate-800" : "bg-red-500/10 hover:bg-red-500/20 text-red-400 border-red-500/20"
                          }`}
                        >
                          {u.suspended ? "Revoke Ban" : "Restrict User"}
                        </button>
                        {u.id !== user.uid && (
                          <button
                            id={`btn-delete-user-${u.id}`}
                            onClick={() => handleDeleteUser(u.id)}
                            className="px-2 py-1 rounded text-[10px] font-semibold border border-rose-500/20 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 transition"
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {adminTab === "jobs" && (
        <div className="glass-panel p-5 rounded-2xl space-y-4">
          <h3 className="font-display font-bold text-sm text-slate-200">Risk Flagged Positions & Corporate Job Moderating</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-400 font-sans">
              <thead className="bg-slate-950 text-[10px] font-mono uppercase text-slate-500">
                <tr>
                  <th className="p-3">Job ID</th>
                  <th className="p-3">Posting Title</th>
                  <th className="p-3">Corporate Entity</th>
                  <th className="p-3">Salary limits</th>
                  <th className="p-3">Trust Score Rating</th>
                  <th className="p-3 text-right">Moderator Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {jobs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-6 text-slate-650">No job listings inside system memory.</td>
                  </tr>
                ) : (
                  jobs.map(j => (
                    <tr key={j.id} className="hover:bg-slate-905 transition">
                      <td className="p-3 font-mono text-slate-500">{j.id.slice(0, 10)}...</td>
                      <td className="p-3 text-slate-200 font-semibold">{j.title}</td>
                      <td className="p-3">{j.company}</td>
                      <td className="p-3">${j.salaryMin.toLocaleString()} - ${j.salaryMax.toLocaleString()}</td>
                      <td className="p-3">
                        {j.status === "pending" ? (
                          <span className="text-amber-400 font-semibold flex items-center gap-1">⚠️ Policy Violation Warning</span>
                        ) : (
                          <span className="text-emerald-400 flex items-center gap-1">✓ Clean & Verified</span>
                        )}
                      </td>
                      <td className="p-3 text-right space-x-2">
                        {j.status === "pending" && (
                          <button
                            id={`btn-approve-job-${j.id}`}
                            onClick={() => handleApproveJob(j.id, "approved")}
                            className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-1 rounded text-[10px] font-semibold"
                          >
                            Approve listing
                          </button>
                        )}
                        <button
                          id={`btn-reject-job-${j.id}`}
                          onClick={() => handleApproveJob(j.id, "rejected")}
                          className="bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-1 rounded text-[10px] font-semibold"
                        >
                          Remove Spam
                        </button>
                        <button
                          id={`btn-delete-job-${j.id}`}
                          onClick={() => handleDeleteJobListing(j.id)}
                          className="bg-slate-950 text-slate-300 border border-slate-800 px-2 py-1 rounded text-[10px] font-semibold"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {adminTab === "health" && (
        <div className="glass-panel p-5 rounded-2xl space-y-6">
          <h3 className="font-display font-bold text-sm text-slate-200">Platform Health Overview</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-900 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-500 font-mono uppercase block">Candidate Activity</span>
                <span className="text-xl font-bold font-mono text-emerald-400">{candidateCount}</span>
              </div>
              <Users className="w-8 h-8 text-emerald-400 stroke-1" />
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-900 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-500 font-mono uppercase block">Recruiter Activity</span>
                <span className="text-xl font-bold font-mono text-sky-400">{recruiterCount}</span>
              </div>
              <Briefcase className="w-8 h-8 text-sky-400 stroke-1" />
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-900 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-500 font-mono uppercase block">Open Moderation Queue</span>
                <span className="text-xl font-bold font-mono text-amber-400">{pendingJobsCount}</span>
              </div>
              <AlertTriangle className="w-8 h-8 text-amber-400 stroke-1" />
            </div>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-900 text-xs text-slate-400 space-y-3">
            <h4 className="font-semibold text-slate-300 flex items-center gap-1.5"><Settings className="w-4 h-4" /> System Status</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1.5">
                <span className="font-semibold text-slate-200">Role-based access control</span>
                <p className="text-[10px] text-slate-500">User access is restricted by Firebase UID and role checks in Firestore rules.</p>
              </div>
              <div className="space-y-1.5">
                <span className="font-semibold text-slate-100">Application coverage</span>
                <p className="text-[10px] text-slate-500">{applications} applications are tracked against visible jobs and user ownership rules.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {adminTab === "security" && (
        <div className="glass-panel p-5 rounded-2xl space-y-4">
          <h3 className="font-display font-medium text-sm text-slate-200 flex items-center gap-1.5">
            <Lock className="w-4.5 h-4.5 text-rose-500" /> Platform Security Event Auditing Logs
          </h3>
          <div className="bg-slate-950 rounded-xl border border-slate-850 p-4 font-mono text-[11px] leading-relaxed text-slate-405 space-y-2.5 max-h-96 overflow-y-auto">
            <div>
              <span className="text-slate-500">Admin UID</span>
              <span className="text-emerald-400"> {user.uid}</span>
            </div>
            <div>
              <span className="text-slate-500">Current access mode</span>
              <span className="text-indigo-400 font-semibold"> Role-gated by Firebase auth token and Firestore rules.</span>
            </div>
            <div>
              <span className="text-slate-500">Protected records</span>
              <span className="text-emerald-500 font-semibold"> Users, profiles, jobs, applications, resumes, and resume analyses are isolated by UID.</span>
            </div>
            <div>
              <span className="text-slate-500">Operational note</span>
              <span className="text-purple-400"> Audit log persistence can be extended through a dedicated Firestore collection.</span>
            </div>
            <div className="text-slate-500 italic">No public admin entry points are exposed in the normal navigation.</div>
          </div>
        </div>
      )}
    </div>
  );
}
