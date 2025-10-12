import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';

export interface SlideVideo {
  slideNumber: number;
  imagePath: string;
  audioPath: string;
  duration: number;
  videoPath: string;
}

export class VideoGenerator {
  private outputDir: string;

  constructor(outputDir: string) {
    this.outputDir = outputDir;
  }

  // Get audio duration in seconds
  async getAudioDuration(audioPath: string): Promise<number> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(audioPath, (err, metadata) => {
        if (err) {
          reject(err);
          return;
        }
        const duration = metadata.format.duration || 0;
        resolve(duration);
      });
    });
  }

  // Create individual slide video
  async createSlideVideo(
    imagePath: string, 
    audioPath: string, 
    outputPath: string,
    slideNumber: number
  ): Promise<{ duration: number; size: number }> {
    return new Promise(async (resolve, reject) => {
      try {
        // Get audio duration first
        const duration = await this.getAudioDuration(audioPath);
        console.log(`Creating video for slide ${slideNumber}: ${duration}s duration`);

        ffmpeg()
          .input(imagePath)
          .inputOptions(['-loop 1'])
          .input(audioPath)
          .outputOptions([
            '-c:v libx264',
            '-tune stillimage',
            '-c:a aac',
            '-b:a 192k',
            '-pix_fmt yuv420p',
            '-shortest',
            '-movflags +faststart' // Optimize for web playback
          ])
          .duration(duration)
          .output(outputPath)
          .on('end', () => {
            const stats = fs.statSync(outputPath);
            console.log(`✓ Created slide video ${slideNumber}: ${outputPath} (${stats.size} bytes, ${duration}s)`);
            resolve({ duration, size: stats.size });
          })
          .on('error', (err) => {
            console.error(`✗ Error creating slide video ${slideNumber}:`, err);
            reject(err);
          })
          .run();
      } catch (error) {
        reject(error);
      }
    });
  }

  // Create all slide videos
  async createAllSlideVideos(slides: Array<{
    slideNumber: number;
    imagePath: string;
    audioPath: string;
  }>): Promise<SlideVideo[]> {
    const slideVideos: SlideVideo[] = [];

    for (const slide of slides) {
      const paddedNumber = slide.slideNumber.toString().padStart(2, '0');
      const videoPath = path.join(this.outputDir, `slide_video${paddedNumber}.mp4`);
      const fullImagePath = path.join(this.outputDir, slide.imagePath);
      const fullAudioPath = path.join(this.outputDir, slide.audioPath);

      // Check if files exist
      if (!fs.existsSync(fullImagePath)) {
        console.error(`Image not found: ${fullImagePath}`);
        continue;
      }
      if (!fs.existsSync(fullAudioPath)) {
        console.error(`Audio not found: ${fullAudioPath}`);
        continue;
      }

      try {
        const { duration, size } = await this.createSlideVideo(
          fullImagePath,
          fullAudioPath,
          videoPath,
          slide.slideNumber
        );

        slideVideos.push({
          slideNumber: slide.slideNumber,
          imagePath: slide.imagePath,
          audioPath: slide.audioPath,
          duration,
          videoPath: `slide_video${paddedNumber}.mp4`
        });
      } catch (error) {
        console.error(`Failed to create video for slide ${slide.slideNumber}:`, error);
      }
    }

    return slideVideos;
  }

  // Concatenate all slide videos into final presentation
  async createFinalVideo(slideVideos: SlideVideo[], finalVideoPath: string): Promise<{
    duration: number;
    size: number;
    slideCount: number;
  }> {
    return new Promise((resolve, reject) => {
      if (slideVideos.length === 0) {
        reject(new Error('No slide videos to concatenate'));
        return;
      }

      console.log(`Concatenating ${slideVideos.length} slide videos into final presentation...`);

      // Create concatenation list file
      const concatListPath = path.join(this.outputDir, 'concat_list.txt');
      const concatContent = slideVideos
        .map(sv => `file '${sv.videoPath}'`)
        .join('\n');
      
      fs.writeFileSync(concatListPath, concatContent);

      const totalDuration = slideVideos.reduce((sum, sv) => sum + sv.duration, 0);

      ffmpeg()
        .input(concatListPath)
        .inputOptions(['-f concat', '-safe 0'])
        .outputOptions([
          '-c copy',
          '-movflags +faststart' // Optimize for web streaming
        ])
        .output(finalVideoPath)
        .on('end', () => {
          const stats = fs.statSync(finalVideoPath);
          console.log(`✓ Final video created: ${finalVideoPath} (${stats.size} bytes, ${totalDuration}s)`);
          
          // Clean up concat list
          fs.unlinkSync(concatListPath);
          
          resolve({
            duration: totalDuration,
            size: stats.size,
            slideCount: slideVideos.length
          });
        })
        .on('error', (err) => {
          console.error('✗ Error creating final video:', err);
          reject(err);
        })
        .run();
    });
  }

  // Complete video generation workflow
  async generateCompleteVideo(slides: Array<{
    slideNumber: number;
    imagePath: string;
    audioPath: string;
  }>): Promise<{
    finalVideoPath: string;
    slideVideos: SlideVideo[];
    totalDuration: number;
    totalSize: number;
    slideCount: number;
  }> {
    console.log(`Starting complete video generation for ${slides.length} slides...`);

    // Step 1: Create individual slide videos
    const slideVideos = await this.createAllSlideVideos(slides);
    
    if (slideVideos.length === 0) {
      throw new Error('No slide videos were created successfully');
    }

    console.log(`Successfully created ${slideVideos.length} slide videos`);

    // Step 2: Create final concatenated video
    const finalVideoPath = path.join(this.outputDir, 'final_presentation.mp4');
    const finalVideoResult = await this.createFinalVideo(slideVideos, finalVideoPath);

    return {
      finalVideoPath: 'final_presentation.mp4',
      slideVideos,
      totalDuration: finalVideoResult.duration,
      totalSize: finalVideoResult.size,
      slideCount: finalVideoResult.slideCount
    };
  }

  // Utility method to format duration
  static formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  // Utility method to format file size
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Check if FFmpeg is available
  static async checkFFmpegAvailability(): Promise<boolean> {
    return new Promise((resolve) => {
      ffmpeg()
        .getAvailableFormats((err, formats) => {
          if (err) {
            console.error('FFmpeg not available:', err.message);
            resolve(false);
          } else {
            console.log('✓ FFmpeg is available');
            resolve(true);
          }
        });
    });
  }
}