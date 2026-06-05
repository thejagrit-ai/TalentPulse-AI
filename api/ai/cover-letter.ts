import { ai, Type } from "../shared/ai.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const { candidateProfile, jobDetails } = req.body;
    const prompt = `Draft a high-converting, professional, extremely persuasive Cover Letter for this candidate:
Candidate Name: ${candidateProfile?.name || "Aspirational Candidate"}
Candidate Title: ${candidateProfile?.title || "Professional"}
Skills: ${JSON.stringify(candidateProfile?.skills || []) || "Various technical skills"}
Selected Experience: ${JSON.stringify(candidateProfile?.experience?.[0] || {})}

Targeting this position:
Job Title: ${jobDetails?.title || "Unknown"}
Company: ${jobDetails?.company || "Unknown"}
Location: ${jobDetails?.location || "Anywhere"}
Required Skills: ${JSON.stringify(jobDetails?.skillsRequired || [])}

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
    return res.json(JSON.parse(resultText));
  } catch (error) {
    console.error("AI Cover Letter error:", error);
    return res.status(500).json({ error: "Failed to generate AI cover letter." });
  }
}
