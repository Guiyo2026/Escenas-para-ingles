import { GoogleGenAI, Type } from "@google/genai";

export interface SceneData {
  imageUrl: string;
  questions: string[];
}

export async function generateScene(description: string): Promise<SceneData> {
  // Initialize AI inside the function to pick up the latest API key
  const apiKey = process.env.GEMINI_API_KEY || "";
  const ai = new GoogleGenAI({ apiKey });

  // 1. Generate Image - Using the most compatible free model
  const imageResponse = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: [
      {
        text: `A simple black and white cartoon illustration of: ${description}. Clean lines, minimal shading, suitable for a classroom worksheet.`,
      },
    ],
    config: {
      imageConfig: {
        aspectRatio: "1:1",
      },
    },
  });

  let imageUrl = "";
  for (const part of imageResponse.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      imageUrl = `data:image/png;base64,${part.inlineData.data}`;
      break;
    }
  }

  // 2. Generate Questions - Using the standard flash model
  const textResponse = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        text: `Based on this scene description: "${description}", generate 5 simple English comprehension questions for students. Return them as a JSON array of strings.`,
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.STRING,
        },
      },
    },
  });

  const questions = JSON.parse(textResponse.text || "[]");

  return {
    imageUrl,
    questions,
  };
}
