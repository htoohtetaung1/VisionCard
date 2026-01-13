import { GoogleGenAI, Type, Schema } from "@google/genai";
import { CardExtractionResponse } from "../types";

const genAI = new GoogleGenAI({ apiKey: process.env.API_KEY });

const extractionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    fullName: { type: Type.STRING, description: "The full name of the person." },
    jobTitle: { type: Type.STRING, description: "The job title or position." },
    company: { type: Type.STRING, description: "The company name." },
    email: { type: Type.STRING, description: "Email address found on the card." },
    phoneNumber: { type: Type.STRING, description: "Primary phone number found on the card." },
    address: { type: Type.STRING, description: "Full physical address including street, city, state, zip code, and country." },
    country: { type: Type.STRING, description: "The country inferred from the address or phone number code." },
    whatsapp: { type: Type.STRING, description: "WhatsApp number if explicitly labeled or identified." },
    instagram: { type: Type.STRING, description: "Instagram handle (e.g. @username)." },
    facebook: { type: Type.STRING, description: "Facebook profile name or URL." },
    linkedin: { type: Type.STRING, description: "LinkedIn profile URL or username." },
  },
  required: ["fullName"],
};

const boundingBoxSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    ymin: { type: Type.NUMBER, description: "Top edge normalized coordinate (0.0 - 1.0)" },
    xmin: { type: Type.NUMBER, description: "Left edge normalized coordinate (0.0 - 1.0)" },
    ymax: { type: Type.NUMBER, description: "Bottom edge normalized coordinate (0.0 - 1.0)" },
    xmax: { type: Type.NUMBER, description: "Right edge normalized coordinate (0.0 - 1.0)" },
  },
  required: ["ymin", "xmin", "ymax", "xmax"],
};

const companyEnrichmentSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    industry: { type: Type.STRING, description: "The primary industry sector of the company." },
    description: { type: Type.STRING, description: "A brief 1-2 sentence description of what the company does." },
  },
  required: ["industry", "description"],
};

export const detectCardBoundaries = async (base64Image: string): Promise<{ymin: number, xmin: number, ymax: number, xmax: number} | null> => {
  const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");
  try {
    const response = await genAI.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: cleanBase64 } },
          { text: "Detect crop hints for the business card in this image. Find the salient region containing the text and logo. Return the normalized bounding box coordinates [ymin, xmin, ymax, xmax] of the card's edges. Ignore background clutter." }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: boundingBoxSchema,
        thinkingConfig: { thinkingBudget: 0 },
      }
    });
    
    const text = response.text;
    if (!text) return null;
    
    const box = JSON.parse(text);
    
    // Convert Normalized (0-1) to Percentage (0-100) for the UI
    // If the model actually followed instructions and returned 0-1:
    if (box.ymax <= 1 && box.xmax <= 1) {
        box.ymin *= 100;
        box.xmin *= 100;
        box.ymax *= 100;
        box.xmax *= 100;
    }

    return box;
  } catch (error) {
    console.error("Boundary detection failed:", error);
    return null;
  }
};

export const extractCardData = async (base64Image: string): Promise<CardExtractionResponse> => {
  // Remove data URL prefix if present for the API call
  const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");

  try {
    const response = await genAI.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: cleanBase64,
            },
          },
          {
            text: "Extract the business card information from this image. If a field is not found, return an empty string. Look for social media handles like Instagram, LinkedIn, and Facebook, and WhatsApp numbers. Infer the country from the address.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: extractionSchema,
        thinkingConfig: { thinkingBudget: 0 }, // Speed is priority for this UI interaction
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text) as CardExtractionResponse;
  } catch (error) {
    console.error("Gemini Extraction Error:", error);
    // Return empty fallback on error to prevent app crash
    return {
      fullName: "",
      jobTitle: "",
      company: "",
      email: "",
      phoneNumber: "",
    };
  }
};

export const enrichCompanyData = async (companyName: string): Promise<{ industry: string, description: string }> => {
  try {
    const response = await genAI.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { text: `Provide the industry sector and a brief (1-2 sentence) description for the company: "${companyName}". If the company is not famous or found, make a best guess based on the name or return generic business info.` }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: companyEnrichmentSchema,
        thinkingConfig: { thinkingBudget: 0 },
      }
    });

    const text = response.text;
    if (!text) return { industry: "", description: "" };
    return JSON.parse(text);
  } catch (error) {
    console.error("Company enrichment failed", error);
    return { industry: "", description: "" };
  }
};