import { GoogleGenAI, Type, Schema } from "@google/genai";
import { 
  LessonListResponse, 
  ShortExplanationResponse, 
  ImportantQuestionsResponse, 
  MockTestResponse, 
  VideoExplanationResponse 
} from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = "gemini-2.5-flash";

// Robust JSON cleaner to handle AI preamble/postscript and Markdown
const cleanJson = (text: string): string => {
  if (!text) return "{}";
  
  // Find the first '{' and the last '}' to extract just the JSON object
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  
  if (start !== -1 && end !== -1 && end > start) {
    return text.substring(start, end + 1);
  }

  // Fallback: simple markdown stripping if regex fails (unlikely)
  let clean = text.trim();
  if (clean.startsWith("```json")) {
    clean = clean.replace(/^```json/, "").replace(/```$/, "");
  } else if (clean.startsWith("```")) {
    clean = clean.replace(/^```/, "").replace(/```$/, "");
  }
  return clean;
};

export const fetchLessonList = async (stdClass: string, subject: string): Promise<string[]> => {
  const prompt = `List the official Tamil Nadu Samacheer Kalvi syllabus lesson titles for Class ${stdClass}, Subject: ${subject}. 
  Do not invent lessons. Only list the chapter names found in the official textbook.`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            lessons: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["lessons"]
        }
      }
    });

    const cleanText = cleanJson(response.text || "");
    const data = JSON.parse(cleanText) as LessonListResponse;
    return data.lessons || [];
  } catch (error) {
    console.error("Error fetching lesson list:", error);
    // Return empty list instead of throwing to allow UI to handle gracefully if needed
    throw new Error("Could not load lessons.");
  }
};

export const fetchShortExplanation = async (lesson: string, stdClass: string, subject: string): Promise<string> => {
  const prompt = `Write a short explanation for the lesson "${lesson}" (Class ${stdClass} ${subject} Samacheer Kalvi). 
  Strictly exactly 100 words. Simple and exam-focused. Do not exceed 100 words.`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            explanation: { type: Type.STRING }
          },
          required: ["explanation"]
        }
      }
    });

    const cleanText = cleanJson(response.text || "");
    const data = JSON.parse(cleanText) as ShortExplanationResponse;
    return data.explanation || "No explanation available.";
  } catch (error) {
    console.error("Error fetching explanation:", error);
    throw new Error("Could not load explanation.");
  }
};

export const fetchImportantQuestions = async (lesson: string, stdClass: string, subject: string): Promise<ImportantQuestionsResponse> => {
  const prompt = `Generate important questions for "${lesson}" (Class ${stdClass} ${subject}, Samacheer Kalvi).
  Include:
  1. 5 One-word questions.
  2. 5 One-mark questions.
  3. 5 Important long answer questions.
  4. 5 MCQs with options and answer.
  Strictly based on the syllabus.`;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      oneWord: { type: Type.ARRAY, items: { type: Type.STRING } },
      oneMark: { type: Type.ARRAY, items: { type: Type.STRING } },
      important: { type: Type.ARRAY, items: { type: Type.STRING } },
      mcqs: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            answer: { type: Type.STRING }
          },
          required: ["question", "options", "answer"]
        }
      }
    },
    required: ["oneWord", "oneMark", "important", "mcqs"]
  };

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    const cleanText = cleanJson(response.text || "");
    return JSON.parse(cleanText) as ImportantQuestionsResponse;
  } catch (error) {
    console.error("Error fetching questions:", error);
    throw new Error("Could not load questions.");
  }
};

export const fetchMockTest = async (lesson: string, stdClass: string, subject: string): Promise<MockTestResponse> => {
  const prompt = `Create a Mock Test for "${lesson}" (Class ${stdClass} ${subject}).
  Generate exactly 10 multiple choice questions based on the Samacheer Kalvi textbook.
  Each question must have 4 options and 1 correct option.`;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctOption: { type: Type.STRING }
          },
          required: ["question", "options", "correctOption"]
        }
      }
    },
    required: ["questions"]
  };

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    const cleanText = cleanJson(response.text || "");
    return JSON.parse(cleanText) as MockTestResponse;
  } catch (error) {
    console.error("Error fetching mock test:", error);
    throw new Error("Could not load mock test.");
  }
};

export const fetchVideoExplanation = async (lesson: string, stdClass: string, subject: string): Promise<VideoExplanationResponse> => {
  const prompt = `Create a Video Explanation plan for "${lesson}" (Class ${stdClass} ${subject}).
  Include:
  1. Title
  2. Narration Script (45-60 seconds)
  3. 6 Scene prompts (visual descriptions)
  4. Style guide points (e.g., "Clean visuals", "Friendly tone")`;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      script: { type: Type.STRING },
      scenes: { type: Type.ARRAY, items: { type: Type.STRING } },
      styleGuide: { type: Type.ARRAY, items: { type: Type.STRING } }
    },
    required: ["title", "script", "scenes", "styleGuide"]
  };

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    const cleanText = cleanJson(response.text || "");
    return JSON.parse(cleanText) as VideoExplanationResponse;
  } catch (error) {
    console.error("Error fetching video explanation:", error);
    throw new Error("Could not load video plan.");
  }
};