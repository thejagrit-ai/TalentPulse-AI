import { ai, Type } from "../shared/ai.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const { text, type } = req.body;
    const prompt = `You are a professional enterprise moderator at TalentAI. Filter, review, and classify the following content submitted by a user on our portal.
Content Type: ${type || "general"}
Submitted Content:
"${text || ""}"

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
    return res.json(JSON.parse(resultText));
  } catch (error) {
    console.error("AI Moderation error:", error);
    return res.status(500).json({ error: "Failed to moderate content." });
  }
}
