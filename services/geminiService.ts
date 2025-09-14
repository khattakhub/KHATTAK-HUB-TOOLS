
import { GoogleGenAI, GenerateContentResponse, Chat } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Summarizes the provided text using the Gemini model.
 * @param text The text to summarize.
 * @returns A promise that resolves to the summarized text.
 */
export async function summarizeText(text: string): Promise<string> {
    const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Summarize the following text concisely:\n\n${text}`,
    });
    return response.text;
}

/**
 * Corrects grammar and spelling mistakes in the provided text.
 * @param text The text to check.
 * @returns A promise that resolves to the corrected text.
 */
export async function checkGrammar(text: string): Promise<string> {
    const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Correct the grammar and spelling mistakes in the following text. Only return the corrected text, without any explanation or pleasantries:\n\n${text}`,
    });
    return response.text;
}

/**
 * Extracts text from a base64 encoded image.
 * @param base64Image The base64 encoded image string.
 * @param mimeType The MIME type of the image (e.g., 'image/jpeg').
 * @returns A promise that resolves to the extracted text.
 */
export async function extractTextFromImage(base64Image: string, mimeType: string): Promise<string> {
    const imagePart = {
      inlineData: {
        mimeType: mimeType,
        data: base64Image,
      },
    };
    const textPart = {
      text: 'Extract all text from this image. If there is no text, return an empty response.'
    };
    
    const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [imagePart, textPart] },
    });
    return response.text;
}

/**
 * Gets the current exchange rate between two currencies using Google Search grounding.
 * @param fromCurrency The currency code to convert from (e.g., 'USD').
 * @param toCurrency The currency code to convert to (e.g., 'EUR').
 * @returns A promise that resolves to the numerical exchange rate.
 */
export async function getCurrencyRate(fromCurrency: string, toCurrency: string): Promise<number> {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `What is the current exchange rate for 1 ${fromCurrency} to ${toCurrency}? Return only the number.`,
        config: {
            tools: [{googleSearch: {}}],
        },
    });

    const rateText = response.text.trim();
    const rate = parseFloat(rateText);

    if (isNaN(rate)) {
        throw new Error(`Could not parse exchange rate from response: "${rateText}"`);
    }
    
    return rate;
}

/**
 * Creates a new chat session with the Gemini model.
 * @returns A Chat instance.
 */
export function createChat(): Chat {
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: 'You are a helpful and friendly AI assistant. Provide concise and accurate answers.',
        },
    });
}