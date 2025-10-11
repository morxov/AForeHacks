import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  return NextResponse.json({
    success: true,
    currentModel: 'gemini-2.0-flash-exp',
    message: 'This is the model currently configured in lib/gemini.ts'
  });
}