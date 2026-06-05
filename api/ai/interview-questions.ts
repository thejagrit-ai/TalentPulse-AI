import { ai, Type } from "../shared/ai.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const { candidateProfile, jobDetails } = req.body;
    const prompt = `Generate a set of 5 tailored professional interview questions for a candidate specializing in "${candidateProfile?.title || "their field"}" applying for "${jobDetails?.title || "this job"}" at "${jobDetails?.company || "the company"}".
Candidate Skills: ${JSON.stringify(candidateProfile?.skills || [])}
Job Responsibilities/Description: ${jobDetails?.description || ""}

Create questions spanning:
1. Architectural Design or Tech Stack Mastery
2. Problem Solving in difficult scenarios
3. Behavioral alignment with ${jobDetails?.company || "the company"}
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
    return res.json(JSON.parse(resultText));
  } catch (error) {
    console.error("AI Interview Questions error:", error);
    return res.status(500).json({ error: "Failed to generate AI interview questions." });
  }
}
