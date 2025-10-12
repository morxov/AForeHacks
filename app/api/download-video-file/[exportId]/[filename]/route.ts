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

    console.log(`Attempting to download video file: ${filePath}`);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      console.error(`Video file not found: ${filePath}`);
      
      // List available files for debugging
      const dirPath = path.join(process.cwd(), `temp/video_presentation_${exportId}`);
      if (fs.existsSync(dirPath)) {
        const files = fs.readdirSync(dirPath);
        console.log(`Available files in video directory:`, files);
      } else {
        console.log(`Video directory does not exist: ${dirPath}`);
      }
      
      return NextResponse.json(
        { error: 'File not found', requestedFile: filename, searchPath: filePath },
        { status: 404 }
      );
    }

    // Read file
    const fileBuffer = fs.readFileSync(filePath);
    
    // Determine content type
    const ext = path.extname(filename).toLowerCase();
    let contentType = 'application/octet-stream';

    switch (ext) {
      case '.png':
        contentType = 'image/png';
        break;
      case '.jpg':
      case '.jpeg':
        contentType = 'image/jpeg';
        break;
      case '.txt':
        contentType = 'text/plain';
        break;
      case '.mp3':
        contentType = 'audio/mpeg';
        break;
      case '.mp4':
        contentType = 'video/mp4';
        break;
      case '.pdf':
        contentType = 'application/pdf';
        break;
    }

    console.log(`Successfully serving video file: ${filename} (${fileBuffer.length} bytes)`);

    // Create response with file
    const response = new NextResponse(fileBuffer);
    response.headers.set('Content-Type', contentType);
    response.headers.set('Content-Disposition', `attachment; filename="${filename}"`);
    response.headers.set('Content-Length', fileBuffer.length.toString());

    return response;

  } catch (error) {
    console.error('Error downloading video file:', error);
    return NextResponse.json(
      { error: 'Failed to download file', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}