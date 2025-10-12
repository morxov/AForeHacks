import { NextRequest, NextResponse } from 'next/server';
import { ProfessionalSlideGenerator } from '../../../lib/professional-slide-generator';
import { VideoGenerator } from '../../../lib/video-generator';
import { AnalysisResult } from '../../../types';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { analysisResult, voiceId } = body;
    
    if (!analysisResult || !analysisResult.clauses) {
      return NextResponse.json(
        { error: 'Invalid analysis result data' },
        { status: 400 }
      );
    }

    // Check FFmpeg availability
    const ffmpegAvailable = await VideoGenerator.checkFFmpegAvailability();
    if (!ffmpegAvailable) {
      return NextResponse.json(
        { error: 'FFmpeg is not available. Please install FFmpeg to generate videos.' },
        { status: 400 }
      );
    }

    const timestamp = Date.now().toString();
    const outputDir = `temp/video_presentation_${timestamp}`;
    
    console.log(`🎬 Starting video presentation generation...`);
    console.log(`📁 Output directory: ${outputDir}`);

    // Step 1: Generate slides and audio
    console.log(`📊 Step 1: Generating slides and audio...`);
    const slideGenerator = new ProfessionalSlideGenerator(analysisResult, outputDir);
    const slideResult = await slideGenerator.generateSlides(true); // Always generate audio for video

    // Verify we have both images and audio for each slide
    const validSlides = slideResult.slides.filter(slide => 
      slide.imagePath && slide.audioPath && slide.audioPath !== ''
    );

    if (validSlides.length === 0) {
      return NextResponse.json(
        { error: 'No valid slides with audio were generated' },
        { status: 500 }
      );
    }

    console.log(`✅ Generated ${validSlides.length} slides with audio`);

    // Step 2: Generate video
    console.log(`🎬 Step 2: Creating video presentation...`);
    const videoGenerator = new VideoGenerator(path.join(process.cwd(), outputDir));
    
    const videoResult = await videoGenerator.generateCompleteVideo(
      validSlides.map(slide => ({
        slideNumber: slide.slideNumber,
        imagePath: slide.imagePath,
        audioPath: slide.audioPath!
      }))
    );

    console.log(`✅ Video generation complete!`);

    // Step 3: Prepare response
    const response = {
      success: true,
      exportId: timestamp,
      video: {
        finalVideoUrl: `/api/download-video/${timestamp}/final_presentation.mp4`,
        duration: VideoGenerator.formatDuration(videoResult.totalDuration),
        durationSeconds: videoResult.totalDuration,
        size: VideoGenerator.formatFileSize(videoResult.totalSize),
        sizeBytes: videoResult.totalSize,
        slideCount: videoResult.slideCount,
        previewUrl: `/api/stream-video/${timestamp}/final_presentation.mp4`
      },
      slides: validSlides.map(slide => ({
        slideNumber: slide.slideNumber,
        imageUrl: `/api/download-video-file/${timestamp}/${slide.imagePath}`,
        audioUrl: `/api/download-video-file/${timestamp}/${slide.audioPath}`,
        videoUrl: `/api/download-video-file/${timestamp}/${videoResult.slideVideos.find(sv => sv.slideNumber === slide.slideNumber)?.videoPath || ''}`,
        duration: VideoGenerator.formatDuration(videoResult.slideVideos.find(sv => sv.slideNumber === slide.slideNumber)?.duration || 0),
        audioScript: slide.audioScript || ''
      })),
      individualVideos: videoResult.slideVideos.map(sv => ({
        slideNumber: sv.slideNumber,
        videoUrl: `/api/download-complete-slide/${timestamp}/${sv.videoPath}`,
        duration: VideoGenerator.formatDuration(sv.duration),
        durationSeconds: sv.duration
      })),
      batchDownloadUrl: `/api/download-video-files/${timestamp}`,
      stats: {
        totalSlides: videoResult.slideCount,
        totalDuration: VideoGenerator.formatDuration(videoResult.totalDuration),
        totalSize: VideoGenerator.formatFileSize(videoResult.totalSize),
        averageSlideDuration: VideoGenerator.formatDuration(videoResult.totalDuration / videoResult.slideCount)
      }
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('❌ Error generating video presentation:', error);
    return NextResponse.json(
      { 
        error: 'Failed to generate video presentation', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}