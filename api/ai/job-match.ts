import { ai, Type } from "../shared/ai.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const { candidateProfile, jobDetails } = req.body;
    const prompt = `Match this professional candidate profile with the specified job details to determine alignment, score, and gap recommendations:

CANDIDATE:
Title: ${candidateProfile?.title || "Not specified"}
Skills: ${JSON.stringify(candidateProfile?.skills || [])}
Experience: ${JSON.stringify(candidateProfile?.experience || [])}

JOB DETAILS:
Title: ${jobDetails?.title || "Unknown"}
Company: ${jobDetails?.company || "Unknown"}
Location: ${jobDetails?.location || "Unknown"}
Required Skills: ${JSON.stringify(jobDetails?.skillsRequired || [])}
Description: ${jobDetails?.description || ""}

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
    return res.json(JSON.parse(resultText));
  } catch (error) {
    console.error("AI Job match error:", error);
    return res.status(500).json({ error: "Failed to complete AI matching score." });
  }
}
