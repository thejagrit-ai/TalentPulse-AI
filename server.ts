import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Load .env.local first (highest priority), then .env
dotenv.config({ path: ".env.local" });
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "25mb" }));

// Initialize GoogleGenAI SDK on the server with recommended options & User-Agent (lazy loaded)
let aiInstance: GoogleGenAI | null = null;
function getAi(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY environment variable is required. Please populate your Gemini API Key in modern AI Studio Settings > Secrets.");
    }
    aiInstance = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

const ai = {
  get models() {
    return getAi().models;
  }
};

app.use(express.json());

// API: Health probe
app.get("/api/health", (req, res) => {
  res.json({ status: "online", time: new Date().toISOString() });
});

/**
 * API: Resume parsing and AI Career Insights / ATS scoring
 */
app.post("/api/ai/resume-analysis", async (req, res) => {
  try {
    const { base64, mimeType, name, title, skills, experience, education } = req.body;

    if (!base64 || !mimeType) {
      return res.status(400).json({ error: "Invalid file format. Upload a PDF or DOCX resume." });
    }

    const supportedMimeTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ];

    if (!supportedMimeTypes.includes(mimeType)) {
      return res.status(400).json({ error: "Invalid file format. Upload a PDF or DOCX resume." });
    }

    const resumeBuffer = Buffer.from(base64, "base64");
    let extractedText = "";

    if (mimeType === "application/pdf") {
      const pdfParseModule = await import("pdf-parse");
      const pdfParse = (pdfParseModule as any).default || pdfParseModule;
      const parsed = await pdfParse(resumeBuffer);
      extractedText = parsed.text || "";
    } else if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      const mammoth = await import("mammoth");
      const parsed = await mammoth.extractRawText({ buffer: resumeBuffer });
      extractedText = parsed.value || "";
    } else {
      extractedText = resumeBuffer.toString("utf8");
    }

    extractedText = extractedText.replace(/\u0000/g, " ").trim();

    if (!extractedText) {
      if (mimeType === "application/pdf") {
        return res.status(422).json({ error: "PDF could not be processed." });
      }
      if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
        return res.status(422).json({ error: "DOCX could not be processed." });
      }
      return res.status(422).json({ error: "Resume text extraction failed." });
    }

    const analysisPrompt = `You are an expert AI Resume Parsing Engine and Applicant Tracking System (ATS) Auditor.
Analyze the extracted resume text below and return only truthful structured data.

Rules:
1. Extract the actual skills, work experience, education, certifications, projects, languages, and general details written in the document.
2. Calculate a realistic ATS score between 10 and 100 based only on the resume content.
3. Generate concrete strengths, improvements, suggested roles, and skill gaps.
4. If a field is missing, return an empty array or empty string. Do not invent content.

Resume file name: ${name || "Unknown"}
Target title: ${title || "Not specified"}
Known skills: ${JSON.stringify(skills || [])}
Known experience: ${JSON.stringify(experience || [])}
Known education: ${JSON.stringify(education || [])}

Resume text:
${extractedText.slice(0, 18000)}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: analysisPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: [
            "extractedName",
            "extractedEmail",
            "extractedPhone",
            "extractedLocation",
            "extractedTitle",
            "extractedSkills",
            "extractedExperience",
            "extractedEducation",
            "extractedCertifications",
            "extractedProjects",
            "extractedLanguages",
            "atsScore",
            "strengths",
            "improvements",
            "suggestedRoles",
            "skillGaps",
          ],
          properties: {
            extractedName: { type: Type.STRING },
            extractedEmail: { type: Type.STRING },
            extractedPhone: { type: Type.STRING },
            extractedLocation: { type: Type.STRING },
            extractedTitle: { type: Type.STRING },
            extractedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            extractedExperience: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["company", "role", "duration", "description"],
                properties: {
                  company: { type: Type.STRING },
                  role: { type: Type.STRING },
                  location: { type: Type.STRING },
                  startDate: { type: Type.STRING },
                  endDate: { type: Type.STRING },
                  currentRole: { type: Type.BOOLEAN },
                  duration: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
              },
            },
            extractedEducation: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["institution", "degree", "year"],
                properties: {
                  institution: { type: Type.STRING },
                  degree: { type: Type.STRING },
                  fieldOfStudy: { type: Type.STRING },
                  startYear: { type: Type.STRING },
                  endYear: { type: Type.STRING },
                  year: { type: Type.STRING },
                  gpa: { type: Type.STRING },
                },
              },
            },
            extractedCertifications: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["name", "issuer"],
                properties: {
                  name: { type: Type.STRING },
                  issuer: { type: Type.STRING },
                  issueDate: { type: Type.STRING },
                  expiryDate: { type: Type.STRING },
                  credentialId: { type: Type.STRING },
                },
              },
            },
            extractedProjects: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["name", "description"],
                properties: {
                  name: { type: Type.STRING },
                  description: { type: Type.STRING },
                  techUsed: { type: Type.ARRAY, items: { type: Type.STRING } },
                  link: { type: Type.STRING },
                  repoLink: { type: Type.STRING },
                },
              },
            },
            extractedLanguages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["name", "proficiency"],
                properties: {
                  name: { type: Type.STRING },
                  proficiency: { type: Type.STRING },
                },
              },
            },
            atsScore: { type: Type.INTEGER, description: "Candidate ATS suitability rating from 10 to 100" },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestedRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
            skillGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
        },
      },
    });

    const resultText = response.text?.trim() || "{}";
    const analysis = JSON.parse(resultText);

    if (typeof analysis.atsScore !== "number") {
      return res.status(503).json({ error: "Analysis service unavailable." });
    }

    res.json({
      ...analysis,
      extractedText,
    });
  } catch (error: any) {
    console.error("AI Resume analysis error: ", error);
    const errorMessage = error?.message || "Analysis service unavailable.";

    if (errorMessage.includes("PDF could not be processed") || errorMessage.includes("DOCX could not be processed") || errorMessage.includes("Resume text extraction failed")) {
      return res.status(422).json({ error: errorMessage });
    }

    if (errorMessage.includes("Invalid file format")) {
      return res.status(400).json({ error: errorMessage });
    }

    res.status(503).json({ error: "Analysis service unavailable." });
  }
});

/**
 * API: AI Job matching scoring engine
 */
app.post("/api/ai/job-match", async (req, res) => {
  try {
    const { candidateProfile, jobDetails } = req.body;

    const prompt = `Match this professional candidate profile with the specified job details to determine alignment, score, and gap recommendations:
    
    CANDIDATE:
    Title: ${candidateProfile.title || "Not specified"}
    Skills: ${JSON.stringify(candidateProfile.skills || [])}
    Experience: ${JSON.stringify(candidateProfile.experience || [])}

    JOB DETAILS:
    Title: ${jobDetails.title}
    Company: ${jobDetails.company}
    Location: ${jobDetails.location}
    Required Skills: ${JSON.stringify(jobDetails.skillsRequired || [])}
    Description: ${jobDetails.description}

    Provide alignment review, list of specific good fits, outstanding skill deficiencies, concise recommendations, and a consolidated percentage matchScore (integer between 0 and 100).`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["matchScore", "alignment", "goodFits", "skillDeficiences", "recommendations"],
          properties: {
            matchScore: { type: Type.INTEGER, description: "Recruitment percentage matching score from 0 to 100" },
            alignment: { type: Type.STRING, description: "Paragraph summarising overall fit" },
            goodFits: { type: Type.ARRAY, items: { type: Type.STRING } },
            skillDeficiences: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendations: { type: Type.STRING, description: "Actionable instructions for candidate to align closely" },
          },
        },
      },
    });

    const resultText = response.text?.trim() || "{}";
    res.json(JSON.parse(resultText));
  } catch (error) {
    console.error("AI Job match error: ", error);
    res.status(500).json({ error: "Failed to complete AI matching score." });
  }
});

/**
 * API: Interview Question Creator
 */
app.post("/api/ai/interview-questions", async (req, res) => {
  try {
    const { candidateProfile, jobDetails } = req.body;

    const prompt = `Generate a set of 5 tailored professional interview questions for a candidate specializing in "${candidateProfile.title || "their field"}" applying for "${jobDetails.title}" at "${jobDetails.company}".
    Candidate Skills: ${JSON.stringify(candidateProfile.skills || [])}
    Job Responsibilities/Description: ${jobDetails.description}

    Create questions spanning:
    1. Architectural Design or Tech Stack Mastery
    2. Problem Solving in difficult scenarios
    3. Behavioral alignment with ${jobDetails.company}
    4. Navigating conflict or technical debate
    5. Modern software delivery practices

    Return as a clean JSON list of questions.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["questions"],
          properties: {
            questions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Array of exactly 5 custom interview questions",
            },
          },
        },
      },
    });

    const resultText = response.text?.trim() || "{}";
    res.json(JSON.parse(resultText));
  } catch (error) {
    console.error("AI Interview Questions error: ", error);
    res.status(500).json({ error: "Failed to generate AI interview questions." });
  }
});

/**
 * API: Cover Letter Creator
 */
app.post("/api/ai/cover-letter", async (req, res) => {
  try {
    const { candidateProfile, jobDetails } = req.body;

    const prompt = `Draft a high-converting, professional, extremely persuasive Cover Letter for this candidate:
    Candidate Name: ${candidateProfile.name || "Aspirational Candidate"}
    Candidate Title: ${candidateProfile.title || "Professional"}
    Skills: ${JSON.stringify(candidateProfile.skills || []) || "Various technical skills"}
    Selected Experience: ${JSON.stringify(candidateProfile.experience?.[0] || {})}

    Targeting this position:
    Job Title: ${jobDetails.title}
    Company: ${jobDetails.company}
    Location: ${jobDetails.location || "Anywhere"}
    Required Skills: ${JSON.stringify(jobDetails.skillsRequired || [])}
    
    Structure it cleanly with contact placeholders, elegant greeting paragraphs, clear alignment of achievements with the job requirements, and a strong call-to-action closing. Keep it inside the letter format. Return in JSON under a 'coverLetter' property.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["coverLetter"],
          properties: {
            coverLetter: { type: Type.STRING, description: "The complete Cover Letter body" },
          },
        },
      },
    });

    const resultText = response.text?.trim() || "{}";
    res.json(JSON.parse(resultText));
  } catch (error) {
    console.error("AI Cover Letter error: ", error);
    res.status(500).json({ error: "Failed to generate Cover Letter." });
  }
});

/**
 * API: Admin Content Moderation and Fraud Tracker
 */
app.post("/api/ai/moderate", async (req, res) => {
  try {
    const { text, type } = req.body; // type = 'job' | 'profile' | 'message'

    const prompt = `You are a professional enterprise moderator at TalentAI. Filter, review, and classify the following content submitted by a user on our portal.
    Content Type: ${type}
    Submitted Content:
    "${text}"

    Assess this for any:
    - Spam or illegal advertising
    - Obvious corporate fraud or non-existent fake jobs promising crypto returns
    - Abuse, harassment, or vulgar content
    
    Generate boolean flags and explain reasons.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["flagged", "spamRating", "reason", "suggestedAction"],
          properties: {
            flagged: { type: Type.BOOLEAN, description: "True if malicious, spam, or high-probability fraudulent" },
            spamRating: { type: Type.INTEGER, description: "Spam / Fraud score from 1 (entirely clean) to 10 (confirmed danger)" },
            reason: { type: Type.STRING, description: "Concise analysis explanation" },
            suggestedAction: { type: Type.STRING, enum: ["allow", "review", "reject"] },
          },
        },
      },
    });

    const resultText = response.text?.trim() || "{}";
    res.json(JSON.parse(resultText));
  } catch (error) {
    console.error("AI Moderation error: ", error);
    res.status(500).json({ error: "Failed to moderate content." });
  }
});

// Setup Vite Dev Or Production Static Output
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Express with Vite Development Server Middleware...");
    // Mount chat handler early so Vite middleware won't interfere with /api/ai/chat
    try {
      const chatModEarly = await import('./api/ai/chat.ts');
      if (chatModEarly && typeof chatModEarly.default === 'function') {
        app.post('/api/ai/chat', async (req, res) => {
          try {
            await chatModEarly.default(req, res);
          } catch (err) {
            console.error('Local chat handler error (early mount):', err);
            res.status(500).json({ error: 'Local chat handler failed.' });
          }
        });
        console.log('Mounted local /api/ai/chat (early) from ./api/ai/chat.ts');
      }
    } catch (e) {
      // ignore if not present
    }
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving static production assets from /dist...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Attempt to mount local serverless-style handlers for easier local testing
  try {
    const chatMod = await import('./api/ai/chat.ts');
    if (chatMod && typeof chatMod.default === 'function') {
      app.post('/api/ai/chat', async (req, res) => {
        try {
          // Delegate to the serverless handler signature (req, res)
          await chatMod.default(req, res);
        } catch (err) {
          console.error('Local chat handler error:', err);
          res.status(500).json({ error: 'Local chat handler failed.' });
        }
      });
      console.log('Mounted local /api/ai/chat from ./api/ai/chat.ts');
    }
  } catch (e) {
    console.log('No local ./api/ai/chat.ts handler found or failed to load.');
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[TalentAI Production Engine] Running on http://localhost:${PORT}`);
  });
}

startServer();
