import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(
  request: NextRequest,
  { params }: { params: { exportId: string; filename: string } }
) {
  try {
    const { exportId, filename } = params;
    const filePath = path.join(process.cwd(), `temp/complete_presentation_${exportId}`, filename);

    console.log(`Attempting to download file: ${filePath}`);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      console.error(`File not found: ${filePath}`);
      
      // List available files for debugging
      const dirPath = path.join(process.cwd(), `temp/complete_presentation_${exportId}`);
      if (fs.existsSync(dirPath)) {
        const files = fs.readdirSync(dirPath);
        console.log(`Available files in directory:`, files);
      } else {
        console.log(`Directory does not exist: ${dirPath}`);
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
      case '.pdf':
        contentType = 'application/pdf';
        break;
    }

    console.log(`Successfully serving file: ${filename} (${fileBuffer.length} bytes)`);

    // Create response with file
    const response = new NextResponse(fileBuffer);
    response.headers.set('Content-Type', contentType);
    response.headers.set('Content-Disposition', `attachment; filename="${filename}"`);
    response.headers.set('Content-Length', fileBuffer.length.toString());

    return response;

  } catch (error) {
    console.error('Error downloading complete slide file:', error);
    return NextResponse.json(
      { error: 'Failed to download file', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}