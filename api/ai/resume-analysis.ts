import { ai, Type } from "../shared/ai.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const { base64, mimeType, name } = req.body;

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
Target title: Not specified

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
            atsScore: { type: Type.INTEGER },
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
    return res.json({ ...analysis, extractedText });
  } catch (error: any) {
    console.error("AI Resume analysis error:", error);
    const msg = error?.message || "Analysis service unavailable.";
    if (msg.includes("Invalid file format")) {
      return res.status(400).json({ error: msg });
    }
    if (msg.includes("could not be processed") || msg.includes("Resume text extraction failed")) {
      return res.status(422).json({ error: msg });
    }
    if (msg.includes("GEMINI_API_KEY")) {
      return res.status(500).json({ error: msg });
    }
    return res.status(503).json({ error: "Analysis service unavailable." });
  }
}
