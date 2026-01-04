import { GoogleGenAI } from "@google/genai";

export const generateTestCase = async (): Promise<string> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      console.warn("API_KEY not found");
      return "10, 5, 2, 6; 100";
    }

    const ai = new GoogleGenAI({ apiKey });
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate a test case for "Subarray Product Less Than K".
      Format: comma separated integers for array, followed by semicolon, then integer k.
      Example: 10, 5, 2, 6; 100
      Constraints: 5-8 elements, numbers 1-50, k between 10-200.
      Return ONLY the raw string.`,
    });

    const text = response.text?.trim();
    if (text) {
        return text.replace(/^["']|["']$/g, '');
    }
    return "10, 5, 2, 6; 100";
  } catch (error) {
    console.error("Failed to generate test case:", error);
    return "2, 3, 4, 5, 6; 20"; // Fallback
  }
};
