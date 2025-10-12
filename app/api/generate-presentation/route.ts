import { NextRequest, NextResponse } from 'next/server';
import { PowerPointGenerator } from '../../../lib/powerpoint-generator';
import { AnalysisResult } from '../../../types';
import fs from 'fs';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    const analysisResult: AnalysisResult = await request.json();
    
    if (!analysisResult || !analysisResult.clauses) {
      return NextResponse.json(
        { error: 'Invalid analysis result data' },
        { status: 400 }
      );
    }

    const generator = new PowerPointGenerator();
    
    // Generate PowerPoint
    const pptxBuffer = await generator.generatePresentation(analysisResult);
    
    // Generate script
    const scripts = generator.generateScript(analysisResult);
    const scriptText = scripts.map(s => 
      `=== SLIDE ${s.slideNumber} ===\n${s.script}\n\n`
    ).join('');

    // Create temp directory if it doesn't exist
    const tempDir = path.join(process.cwd(), 'temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    // Save files with unique names
    const timestamp = Date.now();
    const pptxFilename = `presentation_${timestamp}.pptx`;
    const scriptFilename = `script_${timestamp}.txt`;
    
    const pptxPath = path.join(tempDir, pptxFilename);
    const scriptPath = path.join(tempDir, scriptFilename);

    // Write files
    fs.writeFileSync(pptxPath, pptxBuffer);
    fs.writeFileSync(scriptPath, scriptText);

    return NextResponse.json({
      success: true,
      files: {
        powerpoint: {
          filename: pptxFilename,
          downloadUrl: `/api/download/${pptxFilename}`,
          size: pptxBuffer.length
        },
        script: {
          filename: scriptFilename,
          downloadUrl: `/api/download/${scriptFilename}`,
          size: Buffer.byteLength(scriptText)
        }
      },
      scripts: scripts // Return individual scripts for potential audio generation
    });

  } catch (error) {
    console.error('Error generating presentation:', error);
    return NextResponse.json(
      { error: 'Failed to generate presentation' },
      { status: 500 }
    );
  }
}