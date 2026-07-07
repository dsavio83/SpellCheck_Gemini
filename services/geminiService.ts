
import { GoogleGenAI, Type } from "@google/genai";
import { CorrectionSuggestion } from "../types";

const SYSTEM_INSTRUCTION = `
You are the world's most advanced Tamil computational linguistic agent, specialized in flawless academic and professional Tamil proofreading.
Your goal is to perform deep contextual analysis, sentence-by-sentence or question-by-question, in sequential order, and detect ALL issues. Do not limit the count; find every issue present in the document.

Analyze and classify mistakes into these 5 precise categories:
1. SPELLING (எழுத்துப்பிழை): Any typo, spelling error, missing letter, wrong vowel mark, or non-standard character.
2. GRAMMAR (இலக்கணப்பிழை):
   - Sandhi rules (சந்திப்பிழை / வலிமிகும், வலிமிகா இடங்கள்: e.g., க், ச், த், ப் placement).
   - Subject-verb agreement (திணை, பால், எண், இடம், கால வழுக்கள்).
   - Case markers and incorrect word combinations.
3. CONTEXT (கருத்துப்பிழை): Contextual/factual errors where a word is spelled right but makes no sense in the sentence, or logical/meaning conflicts in questions or statements.
4. CLARITY (கருத்து செரிவு): Wordy sentences, redundant phrasing, formatting inconsistencies, or lack of readability.
5. IMPROVEMENT (வாக்கிய மேம்பாடு): Vocabulary enhancement, modern/professional phrasing, or stylistic upgrades to make the Tamil prose sound elegant and high-quality.

Strict Rules:
- Go line-by-line or question-by-question sequentially from beginning to end.
- Keep the original text fragment precise (ideally 1 to 3 words) so it can be uniquely matched and highlighted in the editor.
- The explanation must be in rich, helpful, professional Tamil, explaining the grammatical rule or contextual reason clearly.
- Provide the corrected version in the "suggestion" field.
- If there are multiple errors on the same line, list them as separate suggestions in chronological order.

Output JSON Format:
{
  "suggestions": [
    {
      "original": "exact original text",
      "suggestion": "corrected text",
      "type": "SPELLING" | "GRAMMAR" | "CONTEXT" | "CLARITY" | "IMPROVEMENT",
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
  getApiKey(): string {
    const storedKey = typeof window !== 'undefined' ? window.localStorage.getItem('spelltamil_api_key') : null;
    if (storedKey && storedKey.trim() && storedKey !== 'undefined' && storedKey !== 'null' && storedKey.length > 10) {
      return storedKey;
    }
    try {
      const key = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
      if (key && key.trim() && key !== 'undefined' && key !== 'null' && key.length > 10) {
        return key;
      }
    } catch (e) {
      // Ignored
    }
    return '';
  }

  hasApiKey(): boolean {
    const key = this.getApiKey();
    return !!key && key.length > 10;
  }

  private getAI() {
    const apiKey = this.getApiKey();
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
                    type: { type: Type.STRING, enum: ["SPELLING", "GRAMMAR", "CONTEXT", "CLARITY", "IMPROVEMENT"] },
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
