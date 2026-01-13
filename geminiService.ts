
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Throttle configuration: prevent spamming the API
let lastCallTime = 0;
const MIN_INTERVAL = 15000; // 15 seconds between AI requests
let isThrottled = false;

export async function getCombatCommentary(event: 'kill' | 'low_health' | 'start' | 'game_over', score: number): Promise<string> {
  const now = Date.now();
  
  // If we called the API too recently, return a default tactical phrase immediately
  if (now - lastCallTime < MIN_INTERVAL && event !== 'start' && event !== 'game_over') {
    return "Check your corners.";
  }

  try {
    const prompt = `You are a tactical radio operator in a 3D shooter game called GeminiStrike. 
    The current event is: ${event}. 
    The player's current score is: ${score}.
    Generate a very short, gritty, tactical radio message (max 10 words). 
    Example: "Target neutralized. Good shooting, soldier." or "Critical damage! Fall back!" 
    Keep it immersive and professional.`;

    lastCallTime = now;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        temperature: 0.8,
        maxOutputTokens: 25,
        thinkingConfig: { thinkingBudget: 0 }
      }
    });

    return response.text?.trim() || "Stay frosty.";
  } catch (error: any) {
    // Handle 429 specifically
    if (error?.message?.includes('429') || error?.status === 429) {
      console.warn("AI Commentary: Quota exceeded. Using fallback messages.");
      // Temporarily increase interval if we hit a hard limit
      lastCallTime = now + 60000; // Wait a minute before trying again
      return "Maintain radio silence.";
    }
    
    console.error("AI Commentary Error:", error);
    return "Stay focused.";
  }
}
