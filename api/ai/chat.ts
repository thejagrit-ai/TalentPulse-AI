import { Type } from "../shared/ai.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const { message, history = [], jobs = [] } = req.body || {};
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Missing message body." });
    }

    // Build a concise system prompt plus conversation context
    const system = `You are TalentPulse AI Coach — a professional career coach assistant. Answer user career and job questions helpfully, concisely, and with examples. If the user asks about job availability, consult the provided jobs list exactly and reference titles/companies. Keep responses actionable and avoid repeating static template text.`;

    const convoText = history
      .map((m: any) => `${m.sender === "user" ? "User" : "AI"}: ${m.data}`)
      .join("\n");

    const jobsSummary = (Array.isArray(jobs) && jobs.length > 0)
      ? `AvailableJobs: ${jobs.slice(0,20).map((j:any)=>`${j.title} at ${j.company} (${j.location || 'Remote'})`).join("; ")}`
      : "AvailableJobs: none";

    const prompt = `${system}\n\n${jobsSummary}\n\nConversation:\n${convoText}\nUser: ${message}\nAI:`;

    let response: any;
    try {
      // Dynamically import the AI wrapper so missing env/key errors can be caught here
      const { ai } = await import('../shared/ai.js');
      response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: ["reply"],
            properties: {
              reply: { type: Type.STRING, description: "AI reply text" }
            }
          },
          maxOutputTokens: 512
        }
      });
    } catch (e: any) {
      // Log the actual error for debugging
      console.error("GenAI SDK error:", e?.message || e);
      
      // If the GenAI key is missing or SDK fails, provide a deterministic local fallback for testing
      if (e && typeof e.message === 'string' && e.message.includes('GEMINI_API_KEY')) {
        console.error("Falling back — GEMINI_API_KEY not found.");
        const fallbackReply = Array.isArray(jobs) && jobs.length > 0
          ? `Yes — I can see ${jobs.length} matching roles. For example: ${jobs.slice(0,3).map((j:any)=>`${j.title} at ${j.company}`).join('; ')}. Would you like details on any of these?` 
          : "I don't see any jobs listed right now. Try searching for roles or refresh the jobs list.";
        return res.json({ reply: fallbackReply });
      }
      throw e;
    }

    const text = (response.text || "").trim();
    if (!text) {
      // fallback: try to find any returned content
      const fallback = (response.output?.[0]?.content || []).map((c:any)=>c.text||"").join("\n").trim();
      if (fallback) return res.json({ reply: fallback });
      return res.status(500).json({ error: "Empty response from AI model." });
    }

    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed.reply === "string") {
        return res.json({ reply: parsed.reply });
      }
      // if parsed but missing 'reply', attempt to stringify entire parsed object
      return res.json({ reply: String(parsed) });
    } catch (e) {
      // Not JSON — return raw text as reply
      return res.json({ reply: text });
    }
  } catch (err: any) {
    console.error("AI chat error:", err);
    
    // Provide better error messages based on the error type
    if (err?.status === 403) {
      return res.status(503).json({ 
        error: "AI service is temporarily unavailable. Please try again later or contact support if this persists." 
      });
    }
    
    return res.status(500).json({ error: "AI chat failed." });
  }
}
