import { NextRequest, NextResponse } from 'next/server';
import { generateStructuredContent } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    console.log('Testing simple API endpoint...');
    
    const result = await generateStructuredContent(`
Return a simple JSON object with test data:
\`\`\`json
{
  "test": "success",
  "message": "Gemini is working"
}
\`\`\`
`);

    return NextResponse.json({
      success: true,
      result
    });

  } catch (error) {
    console.error('Test API error:', error);
    return NextResponse.json(
      { 
        error: 'Test failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}