"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.api = void 0;
const express_1 = __importDefault(require("express"));
const genai_1 = require("@google/genai");
const dotenv_1 = __importDefault(require("dotenv"));
const https_1 = require("firebase-functions/v2/https");
dotenv_1.default.config();
const app = (0, express_1.default)();
app.use(express_1.default.json({ limit: "25mb" }));
let aiInstance = null;
function getAi() {
    if (!aiInstance) {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            throw new Error("GEMINI_API_KEY environment variable is required.");
        }
        aiInstance = new genai_1.GoogleGenAI({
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
app.get("/api/health", (_req, res) => {
    res.json({ status: "online", time: new Date().toISOString() });
});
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
            const pdfParseModule = await Promise.resolve().then(() => __importStar(require("pdf-parse")));
            const pdfParse = pdfParseModule.default || pdfParseModule;
            const parsed = await pdfParse(resumeBuffer);
            extractedText = parsed.text || "";
        }
        else if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
            const mammoth = await Promise.resolve().then(() => __importStar(require("mammoth")));
            const parsed = await mammoth.extractRawText({ buffer: resumeBuffer });
            extractedText = parsed.value || "";
        }
        else {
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
                    type: genai_1.Type.OBJECT,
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
                        extractedName: { type: genai_1.Type.STRING },
                        extractedEmail: { type: genai_1.Type.STRING },
                        extractedPhone: { type: genai_1.Type.STRING },
                        extractedLocation: { type: genai_1.Type.STRING },
                        extractedTitle: { type: genai_1.Type.STRING },
                        extractedSkills: { type: genai_1.Type.ARRAY, items: { type: genai_1.Type.STRING } },
                        extractedExperience: {
                            type: genai_1.Type.ARRAY,
                            items: {
                                type: genai_1.Type.OBJECT,
                                required: ["company", "role", "duration", "description"],
                                properties: {
                                    company: { type: genai_1.Type.STRING },
                                    role: { type: genai_1.Type.STRING },
                                    location: { type: genai_1.Type.STRING },
                                    startDate: { type: genai_1.Type.STRING },
                                    endDate: { type: genai_1.Type.STRING },
                                    currentRole: { type: genai_1.Type.BOOLEAN },
                                    duration: { type: genai_1.Type.STRING },
                                    description: { type: genai_1.Type.STRING },
                                },
                            },
                        },
                        extractedEducation: {
                            type: genai_1.Type.ARRAY,
                            items: {
                                type: genai_1.Type.OBJECT,
                                required: ["institution", "degree", "year"],
                                properties: {
                                    institution: { type: genai_1.Type.STRING },
                                    degree: { type: genai_1.Type.STRING },
                                    fieldOfStudy: { type: genai_1.Type.STRING },
                                    startYear: { type: genai_1.Type.STRING },
                                    endYear: { type: genai_1.Type.STRING },
                                    year: { type: genai_1.Type.STRING },
                                    gpa: { type: genai_1.Type.STRING },
                                },
                            },
                        },
                        extractedCertifications: {
                            type: genai_1.Type.ARRAY,
                            items: {
                                type: genai_1.Type.OBJECT,
                                required: ["name", "issuer"],
                                properties: {
                                    name: { type: genai_1.Type.STRING },
                                    issuer: { type: genai_1.Type.STRING },
                                    issueDate: { type: genai_1.Type.STRING },
                                    expiryDate: { type: genai_1.Type.STRING },
                                    credentialId: { type: genai_1.Type.STRING },
                                },
                            },
                        },
                        extractedProjects: {
                            type: genai_1.Type.ARRAY,
                            items: {
                                type: genai_1.Type.OBJECT,
                                required: ["name", "description"],
                                properties: {
                                    name: { type: genai_1.Type.STRING },
                                    description: { type: genai_1.Type.STRING },
                                    techUsed: { type: genai_1.Type.ARRAY, items: { type: genai_1.Type.STRING } },
                                    link: { type: genai_1.Type.STRING },
                                    repoLink: { type: genai_1.Type.STRING },
                                },
                            },
                        },
                        extractedLanguages: {
                            type: genai_1.Type.ARRAY,
                            items: {
                                type: genai_1.Type.OBJECT,
                                required: ["name", "proficiency"],
                                properties: {
                                    name: { type: genai_1.Type.STRING },
                                    proficiency: { type: genai_1.Type.STRING },
                                },
                            },
                        },
                        atsScore: { type: genai_1.Type.INTEGER, description: "Candidate ATS suitability rating from 10 to 100" },
                        strengths: { type: genai_1.Type.ARRAY, items: { type: genai_1.Type.STRING } },
                        improvements: { type: genai_1.Type.ARRAY, items: { type: genai_1.Type.STRING } },
                        suggestedRoles: { type: genai_1.Type.ARRAY, items: { type: genai_1.Type.STRING } },
                        skillGaps: { type: genai_1.Type.ARRAY, items: { type: genai_1.Type.STRING } },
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
    }
    catch (error) {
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
                    type: genai_1.Type.OBJECT,
                    required: ["matchScore", "alignment", "goodFits", "skillDeficiences", "recommendations"],
                    properties: {
                        matchScore: { type: genai_1.Type.INTEGER, description: "Recruitment percentage matching score from 0 to 100" },
                        alignment: { type: genai_1.Type.STRING, description: "Paragraph summarising overall fit" },
                        goodFits: { type: genai_1.Type.ARRAY, items: { type: genai_1.Type.STRING } },
                        skillDeficiences: { type: genai_1.Type.ARRAY, items: { type: genai_1.Type.STRING } },
                        recommendations: { type: genai_1.Type.STRING, description: "Actionable instructions for candidate to align closely" },
                    },
                },
            },
        });
        const resultText = response.text?.trim() || "{}";
        res.json(JSON.parse(resultText));
    }
    catch (error) {
        console.error("AI Job match error: ", error);
        res.status(500).json({ error: "Failed to complete AI matching score." });
    }
});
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
                    type: genai_1.Type.OBJECT,
                    required: ["questions"],
                    properties: {
                        questions: {
                            type: genai_1.Type.ARRAY,
                            items: { type: genai_1.Type.STRING },
                            description: "Array of exactly 5 custom interview questions",
                        },
                    },
                },
            },
        });
        const resultText = response.text?.trim() || "{}";
        res.json(JSON.parse(resultText));
    }
    catch (error) {
        console.error("AI Interview Questions error: ", error);
        res.status(500).json({ error: "Failed to generate AI interview questions." });
    }
});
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
                    type: genai_1.Type.OBJECT,
                    required: ["coverLetter"],
                    properties: {
                        coverLetter: { type: genai_1.Type.STRING, description: "The complete Cover Letter body" },
                    },
                },
            },
        });
        const resultText = response.text?.trim() || "{}";
        res.json(JSON.parse(resultText));
    }
    catch (error) {
        console.error("AI Cover Letter error: ", error);
        res.status(500).json({ error: "Failed to generate AI cover letter." });
    }
});
exports.api = (0, https_1.onRequest)({ cors: true }, app);
