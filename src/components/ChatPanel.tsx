import React, { useState, useEffect, useRef } from "react";
import { User } from "firebase/auth";
import { 
  MessageSquare, 
  Send, 
  X, 
  Paperclip, 
  CornerDownRight, 
  Smile, 
  MoreVertical, 
  CheckCheck,
  Clock 
} from "lucide-react";
import { listenToChatMessages, sendChatMessage, getUserAccount } from "../services/db";
import { ChatMessage, UserAccount } from "../types";

interface ChatPanelProps {
  user: User;
  onClose: () => void;
}

export default function ChatPanel({ user, onClose }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [buddyId, setBuddyId] = useState("");
  const [buddyName, setBuddyName] = useState("Corporate Talents");
  const [chatId, setChatId] = useState("general_chat");
  const [isTyping, setIsTyping] = useState(false);

  // Attachment simulators
  const [attachedUrl, setAttachedUrl] = useState("");
  const [attachedName, setAttachedName] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);

  // Detect and resolve contacts lazily based on general context
  useEffect(() => {
    // Generate static candidate-to-recruiter chatId context based on custom string
    // Let's resolve standard test buddies dynamically
    const mockRecruiterId = "T0z79y1W82q9YF1s9B"; // Sample system recruiter ID
    const resolvedBuddyId = user.uid === mockRecruiterId ? "Candidate_Buddy_01" : mockRecruiterId;
    setBuddyId(resolvedBuddyId);

    async function loadBuddy() {
      try {
        const acc = await getUserAccount(resolvedBuddyId);
        if (acc) {
          setBuddyName(acc.name);
        } else {
          setBuddyName(user.uid === mockRecruiterId ? "Aspirational Candidate" : "Google Elite Recruiter");
        }
      } catch (err) {
        setBuddyName("Enterprise Talent Team");
      }
    }
    loadBuddy();
    
    // Sort identifiers to generate stable symmetric chatId
    const compositeChatId = [user.uid, resolvedBuddyId].sort().join("_");
    setChatId(compositeChatId);

    // Attach immediate real-time Firestore listener
    const unsub = listenToChatMessages(
      compositeChatId,
      (list) => {
        setMessages(list);
        if (scrollRef.current) {
          scrollRef.current.scrollIntoView({ behavior: "smooth" });
        }
      },
      (err) => {
        console.error("Realtime message error: ", err);
      }
    );

    return () => unsub();
  }, [user.uid, buddyId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Send message
  const handleSend = async () => {
    if (!inputText.trim() && !attachedUrl) return;

    try {
      const messagePayloadObj = {
        chatId,
        senderId: user.uid,
        receiverId: buddyId,
        text: inputText,
        fileUrl: attachedUrl || "",
        fileName: attachedName || "",
        read: false,
        createdAt: new Date().toISOString()
      };

      await sendChatMessage(messagePayloadObj);
      setInputText("");
      setAttachedUrl("");
      setAttachedName("");
    } catch (err) {
      console.error(err);
    }
  };

  // Attach sample simulated files (CV/Portfolio PDF etc.)
  const handleSimulateAttachment = () => {
    setAttachedUrl("https://talentai.storage/sample_achievements.pdf");
    setAttachedName("Achievements_Dossier.pdf");
    setInputText(prev => prev + " Check attached specifications:");
  };

  return (
    <div className="fixed bottom-4 right-4 w-96 h-[500px] bg-white border border-slate-200 rounded-2xl shadow-xl flex flex-col justify-between overflow-hidden z-50">
      {/* 1. Header Bar */}
      <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-indigo-650 flex items-center justify-center text-white text-xs font-bold">
              {buddyName.charAt(0)}
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white"></span>
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800">{buddyName}</h4>
            <span className="text-[9px] text-slate-500 font-mono">TalentAI Real-time messaging</span>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button 
            id="btn-close-chat"
            onClick={onClose} 
            className="p-1 px-1.5 hover:bg-slate-100 rounded text-slate-405 hover:text-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. Messages lists */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-white">
        {messages.length === 0 ? (
          <div className="text-center py-16 text-slate-500 text-xs leading-relaxed max-w-[80%] mx-auto">
            <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p>Start messaging with candidate. Real-time channels are live & secure.</p>
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.senderId === user.uid;
            return (
              <div 
                key={m.id} 
                className={`flex flex-col max-w-[75%] ${isMe ? "ml-auto text-right" : "mr-auto text-left"}`}
              >
                <div 
                  className={`p-3 rounded-2xl text-xs leading-relaxed ${
                    isMe 
                      ? "bg-indigo-600 text-white rounded-br-none" 
                      : "bg-slate-100 text-slate-800 rounded-bl-none border border-slate-200/60"
                  }`}
                >
                  <p>{m.text}</p>
                  
                  {/* Attached simulator */}
                  {m.fileUrl && (
                    <a 
                      href={m.fileUrl} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="mt-2 block p-1.5 bg-indigo-50/50 rounded border border-indigo-100/60 text-[10px] text-indigo-700 hover:underline flex items-center gap-1.5 matches-white-text"
                    >
                      <Paperclip className="w-3 h-3 text-indigo-600" /> {m.fileName}
                    </a>
                  )}
                </div>

                <div className={`flex items-center gap-1 text-[8px] text-slate-400 mt-1 font-mono ${isMe && "justify-end"}`}>
                  <Clock className="w-2.5 h-2.5 text-slate-300" />
                  <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  {isMe && <CheckCheck className="w-3 h-3 text-emerald-500" />}
                </div>
              </div>
            );
          })
        )}
        <div ref={scrollRef}></div>
      </div>

      {/* Attachment info panel if present */}
      {attachedUrl && (
        <div className="bg-slate-50 p-2.5 pl-4 flex items-center justify-between text-[10px] text-slate-600 border-t border-slate-200 font-mono">
          <span className="flex items-center gap-1">📍 Attached: "{attachedName}"</span>
          <button onClick={() => { setAttachedUrl(""); setAttachedName(""); }} className="text-red-500 hover:underline">Remove</button>
        </div>
      )}

      {/* 3. Message typing inputs bar */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center gap-2">
        <button 
          id="btn-simulate-attach"
          onClick={handleSimulateAttachment} 
          className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-700 transition animate-pulse"
          title="Share portfolio dossier or Achievements"
        >
          <Paperclip className="w-4.5 h-4.5" />
        </button>
        <input 
          type="text" 
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSend();
          }}
          className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none"
          placeholder="Write real-time message..."
        />
        <button
          id="btn-send-message"
          onClick={handleSend}
          className="p-2 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-white transition glowing-button flex items-center justify-center shrink-0"
        >
          <Send className="w-4 h-4 text-white" />
        </button>
      </div>
    </div>
  );
}
