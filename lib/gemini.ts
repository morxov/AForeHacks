import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
if (!apiKey) {
  console.error('GOOGLE_GEMINI_API_KEY is not set');
}
const genAI = new GoogleGenerativeAI(apiKey || '');

// Try different model names that might work
const modelNames = [
  'gemini-1.5-pro',
  'gemini-pro', 
  'models/gemini-1.5-pro',
  'models/gemini-pro'
];

export const geminiModel = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

export async function generateContent(prompt: string): Promise<string> {
  try {
    const result = await geminiModel.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini API error:', error);
    throw new Error('Failed to generate content with Gemini');
  }
}

export async function generateStructuredContent(prompt: string): Promise<any> {
  try {
    const result = await generateContent(prompt);
    
    // Try to extract JSON from the response
    const jsonMatch = result.match(/```json\n([\s\S]*?)\n```/) || result.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      return JSON.parse(jsonMatch[1] || jsonMatch[0]);
    }
    
    // If no JSON found, try to parse the entire response
    return JSON.parse(result);
  } catch (error) {
    console.error('Error parsing structured content:', error);
    throw new Error('Failed to parse structured response from Gemini');
  }
}