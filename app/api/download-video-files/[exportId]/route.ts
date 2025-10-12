import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function GET(
  request: NextRequest,
  { params }: { params: { exportId: string } }
) {
  try {
    const { exportId } = params;
    const slidesDir = path.join(process.cwd(), `temp/video_presentation_${exportId}`);
    const zipPath = path.join(process.cwd(), 'temp', `video_files_${exportId}.zip`);

    console.log(`Looking for video files in: ${slidesDir}`);

    // Check if slides directory exists
    if (!fs.existsSync(slidesDir)) {
      console.error(`Video files directory not found: ${slidesDir}`);
      return NextResponse.json(
        { error: 'Video files not found', searchPath: slidesDir },
        { status: 404 }
      );
    }

    // List files in directory for debugging
    const files = fs.readdirSync(slidesDir);
    console.log(`Found video files:`, files);

    // Create zip file (using system zip command)
    try {
      await execAsync(`cd "${slidesDir}" && zip -r "${zipPath}" .`);
      console.log(`Created video files zip: ${zipPath}`);
    } catch (zipError) {
      console.log('Zip command failed, trying tar.gz fallback');
      // Fallback: create a tar.gz if zip is not available
      const tarPath = zipPath.replace('.zip', '.tar.gz');
      await execAsync(`cd "${slidesDir}" && tar -czf "${tarPath}" .`);
      
      if (fs.existsSync(tarPath)) {
        const fileBuffer = fs.readFileSync(tarPath);
        const response = new NextResponse(fileBuffer);
        response.headers.set('Content-Type', 'application/gzip');
        response.headers.set('Content-Disposition', `attachment; filename="video_files_${exportId}.tar.gz"`);
        return response;
      }
    }

    // Check if zip was created successfully
    if (!fs.existsSync(zipPath)) {
      // Manual file listing as fallback
      const fileList = files.map(file => {
        const filePath = path.join(slidesDir, file);
        const stats = fs.statSync(filePath);
        return {
          name: file,
          size: stats.size,
          downloadUrl: `/api/download-video-file/${exportId}/${file}`
        };
      });

      return NextResponse.json({
        error: 'Could not create zip file',
        files: fileList,
        message: 'Download files individually using the provided URLs'
      });
    }

    // Send zip file
    const fileBuffer = fs.readFileSync(zipPath);
    const response = new NextResponse(fileBuffer);
    response.headers.set('Content-Type', 'application/zip');
    response.headers.set('Content-Disposition', `attachment; filename="video_files_${exportId}.zip"`);
    response.headers.set('Content-Length', fileBuffer.length.toString());

    console.log(`Serving video files zip: ${zipPath} (${fileBuffer.length} bytes)`);

    // Clean up zip file after sending
    setTimeout(() => {
      if (fs.existsSync(zipPath)) {
        fs.unlinkSync(zipPath);
      }
    }, 5000);

    return response;

  } catch (error) {
    console.error('Error creating video files archive:', error);
    return NextResponse.json(
      { error: 'Failed to create video files archive', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}