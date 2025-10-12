import { NextRequest, NextResponse } from 'next/server';
import { SlideExporter } from '../../../lib/slide-exporter';
import { AnalysisResult } from '../../../types';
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

    const timestamp = Date.now().toString();
    const outputDir = `temp/slides_${timestamp}`;
    
    const exporter = new SlideExporter(analysisResult, outputDir);
    const result = await exporter.exportSlides();

    // Get the paths for external processing
    const paths = exporter.getExportPaths(timestamp);

    return NextResponse.json({
      success: true,
      exportId: timestamp,
      totalSlides: result.totalSlides,
      slides: result.slides.map(slide => ({
        slideNumber: slide.slideNumber,
        pptxDownloadUrl: `/api/download-slide/${timestamp}/slide${slide.slideNumber.toString().padStart(2, '0')}.pptx`,
        audioScriptUrl: `/api/download-slide/${timestamp}/slide_audio${slide.slideNumber.toString().padStart(2, '0')}.txt`,
        audioScript: slide.audioScript
      })),
      paths: {
        slidesDirectory: paths.slidesDir,
        slidePattern: paths.slidePattern,
        audioPattern: paths.audioPattern
      },
      instructions: {
        nextSteps: [
          "1. Download individual slide files (PPTX format)",
          "2. Convert PPTX files to PDF using your preferred tool",
          "3. Use the audio scripts with ElevenLabs to generate MP3 files",
          "4. Name audio files as: slide_audio01.mp3, slide_audio02.mp3, etc.",
          "5. Use video editing software to combine PDFs and audio into MP4"
        ],
        recommendedTools: [
          "PPTX to PDF: LibreOffice, PowerPoint, or online converters",
          "Audio generation: ElevenLabs API",
          "Video creation: FFmpeg, Adobe Premiere, or similar"
        ]
      }
    });

  } catch (error) {
    console.error('Error exporting slides:', error);
    return NextResponse.json(
      { error: 'Failed to export slides' },
      { status: 500 }
    );
  }
}