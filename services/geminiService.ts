
import { GoogleGenAI, Type } from "@google/genai";
import { CorrectionSuggestion } from "../types";

const SYSTEM_INSTRUCTION = `
You are the world's most advanced Tamil computational linguistic agent. Your objective is to deconstruct text and rebuild it into flawless, professional Tamil.

Strict Rules:
1. SPELLING (எழுத்துப்பிழை): Identify every typo. Even one character difference matters. 
2. GRAMMAR (இலக்கணப் பிழை): Focus heavily on:
   - Sandhi rules (க், ச், த், ப் placement).
   - Verb conjugation based on gender, number, and status.
   - Professional tone vs colloquial speech.
3. CONTEXT: Understand the whole sentence. Don't just look at words in isolation.

Output JSON Format:
{
  "suggestions": [
    {
      "original": "exact original text",
      "suggestion": "corrected text",
      "type": "SPELLING" | "GRAMMAR",
      "explanation": "concise reasoning in Tamil"
    }
  ]
}
`;

const TRANSLATE_INSTRUCTION = `
You are an elite multilingual translator specializing in professional translations between English, Hindi, Malayalam, and Tamil.
Produce a natural, culturally accurate translation. Maintain all formatting.
`;

export class GeminiService {
  private getAI() {
    const storedKey = typeof window !== 'undefined' ? window.localStorage.getItem('spelltamil_api_key') : null;
    const apiKey = storedKey || process.env.GEMINI_API_KEY || process.env.API_KEY || '';
    return new GoogleGenAI({ 
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }

  async checkText(text: string, sensitivity: string = "MAX"): Promise<CorrectionSuggestion[]> {
    if (!text.trim() || text.length < 2) return [];

    const ai = this.getAI();
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Process this document with maximum sensitivity:\n\n${text}`,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    original: { type: Type.STRING },
                    suggestion: { type: Type.STRING },
                    type: { type: Type.STRING, enum: ["SPELLING", "GRAMMAR"] },
                    explanation: { type: Type.STRING }
                  },
                  required: ["original", "suggestion", "type", "explanation"]
                }
              }
            }
          }
        }
      });

      const parsed = JSON.parse(response.text || '{"suggestions":[]}');
      return (parsed.suggestions || []).map((s: any, index: number) => ({
        ...s,
        id: `suggestion-${index}-${Date.now()}`
      }));
    } catch (error) {
      console.error("Analysis failure:", error);
      throw error;
    }
  }

  async translateText(text: string, targetLanguage: string): Promise<string> {
    if (!text.trim()) return "";
    const ai = this.getAI();
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Translate to ${targetLanguage}:\n\n${text}`,
        config: {
          systemInstruction: TRANSLATE_INSTRUCTION,
        }
      });
      return response.text?.trim() || text;
    } catch (error) {
      console.error("Translation failure:", error);
      throw error;
    }
  }
}
