import React, { useState, useEffect } from "react";
import { User } from "firebase/auth";
import { 
  Bell, 
  Sparkles, 
  LogOut, 
  MessageSquare, 
  Check, 
  X, 
  Clock 
} from "lucide-react";
import { logoutUser } from "../firebase";
import { listenToNotifications, markNotificationRead } from "../services/db";
import { UserAccount, SystemNotification } from "../types";

interface NavbarProps {
  user: User | null;
  account: UserAccount | null;
  activeView: string;
  setActiveView: (view: any) => void;
  onOpenChat: () => void;
}

export default function Navbar({ 
  user, 
  account, 
  activeView, 
  setActiveView,
  onOpenChat
}: NavbarProps) {
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    if (user) {
      const unsub = listenToNotifications(user.uid, (list) => {
        setNotifications(list);
      });
      return () => unsub();
    } else {
      setNotifications([]);
    }
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkRead = async (notifId: string) => {
    try {
      await markNotificationRead(notifId);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header id="talent-nav-header" className="sticky top-0 z-40 w-full bg-white border-b border-slate-200 shadow-sm backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand Logo and Platform Title */}
        <div 
          className="flex items-center space-x-3 cursor-pointer" 
          onClick={() => {
            setActiveView("home");
          }}
        >
          <div className="relative w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center font-display font-bold text-white shadow-md">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-extrabold text-lg tracking-tight text-slate-900">
            TalentPulse
          </span>
          <span className="hidden sm:inline bg-indigo-100 text-indigo-800 text-[10px] font-semibold tracking-wider px-2.5 py-0.5 rounded-full border border-indigo-200">
            Job Board
          </span>
        </div>

        {/* View Selection & Session Info */}
        <div className="flex items-center space-x-4">
          {!user && (
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => setActiveView("home")}
                className={`text-slate-600 hover:text-slate-900 text-xs font-bold transition ${activeView === "home" ? "text-indigo-600 underline underline-offset-4" : ""}`}
              >
                Browse Board
              </button>
              <button 
                onClick={() => {
                  localStorage.setItem("auth_default_mode", "login");
                  setActiveView("auth");
                }}
                className={`text-slate-600 hover:text-indigo-650 text-xs font-bold transition px-3 py-1.5 rounded-lg hover:bg-slate-50 ${activeView === "auth" ? "bg-slate-100 text-indigo-600" : ""}`}
              >
                Sign In
              </button>
              <button 
                onClick={() => {
                  localStorage.setItem("auth_default_mode", "signup");
                  setActiveView("auth");
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shadow"
              >
                Get Started
              </button>
            </div>
          )}

          {user && account && (
            <nav className="flex items-center space-x-2">
              <button
                id="btn-nav-home"
                onClick={() => {
                  // Direct to default landing for role
                  setActiveView("home");
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${
                  activeView === "home" ? "bg-indigo-600 text-white shadow" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                Dashboard
              </button>
            </nav>
          )}

          {/* User Sign In and Auth Actions */}
          {user ? (
            <div className="flex items-center space-x-3">
              
              {/* Chat action */}
              <button
                id="btn-chat-toggle"
                onClick={onOpenChat}
                className="relative p-2 text-slate-500 hover:text-indigo-600 hover:bg-slate-50 rounded-xl transition"
                title="Real-time Chat Channels"
              >
                <MessageSquare className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
              </button>

              {/* Real-time Notification bell with drawer overlay */}
              <div className="relative">
                <button
                  id="btn-notification-drawer"
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 relative text-slate-500 hover:text-indigo-600 hover:bg-slate-50 rounded-xl transition"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-indigo-600 text-[10px] font-bold text-white w-4 h-4 rounded-full flex items-center justify-center shadow">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-3 w-80 bg-white shadow-xl rounded-2xl p-4 border border-slate-200 z-50">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                      <span className="font-display font-bold text-xs text-slate-800 uppercase tracking-wide">System Notifications</span>
                      <button 
                        onClick={() => setShowNotifications(false)}
                        className="text-slate-400 hover:text-slate-850"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <div className="text-center py-6 text-slate-400 text-xs font-mono">
                        No recent updates.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {notifications.map((n) => (
                          <div 
                            key={n.id} 
                            className={`p-2.5 rounded-xl text-xs leading-relaxed border transition ${
                              n.read ? "bg-slate-50 border-slate-100 text-slate-500" : "bg-indigo-50/40 border-indigo-100 text-slate-805"
                            }`}
                          >
                            <div className="flex items-center justify-between font-semibold text-[11px] mb-1">
                              <span className="text-slate-900 font-bold">{n.title}</span>
                              {!n.read && (
                                <button
                                  id={`btn-mark-read-${n.id}`}
                                  onClick={() => handleMarkRead(n.id)}
                                  className="text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 font-mono text-[9px] uppercase tracking-wide font-bold"
                                >
                                  <Check className="w-3 h-3" /> Mark Read
                                </button>
                              )}
                            </div>
                            <p className="text-slate-600 text-[11px] leading-relaxed">{n.body}</p>
                            <div className="flex items-center gap-1 text-[9px] text-slate-400 font-mono mt-2">
                              <Clock className="w-2.5 h-2.5" />
                              {new Date(n.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* User Avatar & Logout */}
              <div className="flex items-center space-x-2.5 border-l border-slate-200 pl-3">
                <div className="relative">
                  <img
                    src={`https://api.dicebear.com/7.x/initials/svg?seed=${account?.name || user.email}`}
                    alt="User"
                    className="w-8 h-8 rounded-full border border-slate-200 bg-slate-50"
                    referrerPolicy="no-referrer"
                  />
                  {account?.role === "recruiter" && (
                    <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 text-white rounded-full flex items-center justify-center text-[8px] font-mono font-bold" title="Verified Recruiter">R</span>
                  )}
                </div>
                <button
                  id="btn-sign-out"
                  onClick={logoutUser}
                  className="p-2 text-slate-500 hover:text-red-650 hover:bg-rose-50 rounded-xl transition"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
