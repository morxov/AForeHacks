import { NextRequest, NextResponse } from 'next/server';
import { ProfessionalSlideGenerator } from '../../../lib/professional-slide-generator';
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

    const timestamp = Date.now().toString();
    const outputDir = `temp/professional_slides_${timestamp}`;
    
    const generator = new ProfessionalSlideGenerator(analysisResult, outputDir);
    const result = await generator.generateSlides();

    // Create a zip-like structure info for easy download
    const downloadInfo = {
      slides: result.slides.map(slide => ({
        slideNumber: slide.slideNumber,
        imageUrl: `/api/download-professional-slide/${timestamp}/${slide.imagePath}`,
        audioScriptUrl: `/api/download-professional-slide/${timestamp}/${slide.audioScriptPath}`,
        audioScript: slide.audioScript
      })),
      batchDownloadUrl: `/api/download-all-slides/${timestamp}`
    };

    return NextResponse.json({
      success: true,
      exportId: timestamp,
      totalSlides: result.totalSlides,
      slides: downloadInfo.slides,
      batchDownloadUrl: downloadInfo.batchDownloadUrl,
      instructions: {
        videoCreation: [
          "1. Download all slide images (PNG format, 1920x1080)",
          "2. Download all audio scripts (TXT format)",
          "3. Use audio scripts with ElevenLabs to generate MP3 files",
          "4. Name audio files as: slide_audio01.mp3, slide_audio02.mp3, etc.",
          "5. Use FFmpeg to combine images and audio into MP4 videos",
          "6. Concatenate all slide videos into final presentation"
        ],
        ffmpegCommands: [
          "# Create individual slide videos:",
          "ffmpeg -loop 1 -i slide01.png -i slide_audio01.mp3 -c:v libx264 -tune stillimage -c:a aac -b:a 192k -pix_fmt yuv420p -shortest slide01.mp4",
          "",
          "# Concatenate all slides:",
          "echo 'file slide01.mp4' > slides.txt",
          "echo 'file slide02.mp4' >> slides.txt",
          "# ... (repeat for all slides)",
          "ffmpeg -f concat -safe 0 -i slides.txt -c copy final_presentation.mp4"
        ]
      },
      slideSpecs: {
        resolution: "1920x1080",
        format: "PNG",
        quality: "High (Professional)",
        audioFormat: "Plain text scripts for TTS"
      }
    });

  } catch (error) {
    console.error('Error generating professional slides:', error);
    return NextResponse.json(
      { error: 'Failed to generate professional slides', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}