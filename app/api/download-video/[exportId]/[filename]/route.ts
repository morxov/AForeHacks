import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(
  request: NextRequest,
  { params }: { params: { exportId: string; filename: string } }
) {
  try {
    const { exportId, filename } = params;
    const filePath = path.join(process.cwd(), `temp/video_presentation_${exportId}`, filename);

    console.log(`Downloading video: ${filePath}`);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      console.error(`Video file not found: ${filePath}`);
      return NextResponse.json(
        { error: 'Video not found', requestedFile: filename, searchPath: filePath },
        { status: 404 }
      );
    }

    // Read file
    const fileBuffer = fs.readFileSync(filePath);
    const stats = fs.statSync(filePath);
    
    console.log(`Serving video download: ${filename} (${fileBuffer.length} bytes)`);

    // Create response with video file
    const response = new NextResponse(fileBuffer);
    response.headers.set('Content-Type', 'video/mp4');
    response.headers.set('Content-Disposition', `attachment; filename="${filename}"`);
    response.headers.set('Content-Length', fileBuffer.length.toString());
    response.headers.set('Accept-Ranges', 'bytes');

    return response;

  } catch (error) {
    console.error('Error downloading video:', error);
    return NextResponse.json(
      { error: 'Failed to download video', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}