import { NextRequest, NextResponse } from 'next/server';
import { generateStructuredContent } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      );
    }

    const result = await generateStructuredContent(prompt);

    return NextResponse.json({
      success: true,
      result
    });

  } catch (error) {
    console.error('Gemini test error:', error);
    return NextResponse.json(
      { 
        error: 'Gemini API test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}