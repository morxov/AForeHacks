import { NextRequest, NextResponse } from 'next/server';
import { ProfessionalSlideGenerator } from '../../../lib/professional-slide-generator';
import { ElevenLabsService } from '../../../lib/elevenlabs-service';
import { AnalysisResult } from '../../../types';
import fs from 'fs';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { analysisResult, generateAudio = false, voiceId } = body;
    
    if (!analysisResult || !analysisResult.clauses) {
      return NextResponse.json(
        { error: 'Invalid analysis result data' },
        { status: 400 }
      );
    }

    // Test ElevenLabs connection if audio generation is requested
    if (generateAudio) {
      try {
        const elevenLabs = new ElevenLabsService();
        const isConnected = await elevenLabs.testConnection();
        if (!isConnected) {
          return NextResponse.json(
            { error: 'ElevenLabs API connection failed. Please check your API key.' },
            { status: 400 }
          );
        }
      } catch (error) {
        return NextResponse.json(
          { error: `ElevenLabs setup error: ${error instanceof Error ? error.message : 'Unknown error'}` },
          { status: 400 }
        );
      }
    }

    const timestamp = Date.now().toString();
    const outputDir = `temp/complete_presentation_${timestamp}`;
    
    const generator = new ProfessionalSlideGenerator(analysisResult, outputDir);
    const result = await generator.generateSlides(generateAudio);

    // Create download info
    const downloadInfo = {
      slides: result.slides.map(slide => ({
        slideNumber: slide.slideNumber,
        imageUrl: `/api/download-complete-slide/${timestamp}/${slide.imagePath}`,
        audioScriptUrl: `/api/download-complete-slide/${timestamp}/${slide.audioScriptPath}`,
        audioScript: slide.audioScript,
        audioUrl: slide.audioPath ? `/api/download-complete-slide/${timestamp}/${slide.audioPath}` : null,
        audioSize: slide.audioSize || 0
      })),
      batchDownloadUrl: `/api/download-complete-slides/${timestamp}`
    };

    // Calculate total audio size
    const totalAudioSize = result.slides.reduce((sum, slide) => sum + (slide.audioSize || 0), 0);

    return NextResponse.json({
      success: true,
      exportId: timestamp,
      totalSlides: result.totalSlides,
      audioGenerated: generateAudio,
      totalAudioSize: totalAudioSize,
      slides: downloadInfo.slides,
      batchDownloadUrl: downloadInfo.batchDownloadUrl,
      instructions: {
        videoCreation: generateAudio ? [
          "1. Download all slide images (PNG format, 1920x1080)",
          "2. Download all audio files (MP3 format, ready to use)",
          "3. Use FFmpeg to combine images and audio into MP4 videos",
          "4. Concatenate all slide videos into final presentation"
        ] : [
          "1. Download all slide images (PNG format, 1920x1080)",
          "2. Download all audio scripts (TXT format)",
          "3. Use audio scripts with ElevenLabs to generate MP3 files",
          "4. Use FFmpeg to combine images and audio into MP4 videos",
          "5. Concatenate all slide videos into final presentation"
        ],
        ffmpegCommands: generateAudio ? [
          "# Create individual slide videos (audio already generated):",
          "ffmpeg -loop 1 -i slide01.png -i slide_audio01.mp3 -c:v libx264 -tune stillimage -c:a aac -b:a 192k -pix_fmt yuv420p -shortest slide01.mp4",
          "",
          "# Concatenate all slides:",
          "echo 'file slide01.mp4' > slides.txt",
          "echo 'file slide02.mp4' >> slides.txt",
          "# ... (repeat for all slides)",
          "ffmpeg -f concat -safe 0 -i slides.txt -c copy final_presentation.mp4"
        ] : [
          "# Generate audio first with ElevenLabs, then:",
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
        imageFormat: "PNG",
        audioFormat: generateAudio ? "MP3 (44.1kHz, 128kbps)" : "TXT scripts for TTS",
        quality: "Professional HD"
      }
    });

  } catch (error) {
    console.error('Error generating complete presentation:', error);
    return NextResponse.json(
      { 
        error: 'Failed to generate presentation', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}