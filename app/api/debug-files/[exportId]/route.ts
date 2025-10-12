import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(
  request: NextRequest,
  { params }: { params: { exportId: string } }
) {
  try {
    const { exportId } = params;
    const slidesDir = path.join(process.cwd(), `temp/complete_presentation_${exportId}`);

    console.log(`Debug: Looking for files in ${slidesDir}`);

    if (!fs.existsSync(slidesDir)) {
      return NextResponse.json({
        error: 'Directory not found',
        searchPath: slidesDir,
        exists: false
      });
    }

    const files = fs.readdirSync(slidesDir);
    const fileDetails = files.map(file => {
      const filePath = path.join(slidesDir, file);
      const stats = fs.statSync(filePath);
      return {
        name: file,
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
        isFile: stats.isFile(),
        isDirectory: stats.isDirectory()
      };
    });

    return NextResponse.json({
      success: true,
      directory: slidesDir,
      exists: true,
      fileCount: files.length,
      files: fileDetails
    });

  } catch (error) {
    console.error('Error debugging files:', error);
    return NextResponse.json(
      { error: 'Failed to debug files', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}