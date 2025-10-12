import fs from 'fs';
import path from 'path';

export class CleanupUtility {
  private static readonly TEMP_DIR = path.join(process.cwd(), 'temp');
  private static readonly MAX_AGE_HOURS = 24; // Clean up files older than 24 hours

  static async cleanupOldFiles(): Promise<void> {
    try {
      if (!fs.existsSync(this.TEMP_DIR)) {
        return;
      }

      const now = Date.now();
      const maxAge = this.MAX_AGE_HOURS * 60 * 60 * 1000; // Convert to milliseconds

      const items = fs.readdirSync(this.TEMP_DIR);
      
      for (const item of items) {
        const itemPath = path.join(this.TEMP_DIR, item);
        const stats = fs.statSync(itemPath);
        
        if (now - stats.mtime.getTime() > maxAge) {
          if (stats.isDirectory()) {
            fs.rmSync(itemPath, { recursive: true, force: true });
          } else {
            fs.unlinkSync(itemPath);
          }
          console.log(`Cleaned up old temp file/directory: ${item}`);
        }
      }
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }

  static async ensureTempDirectory(): Promise<void> {
    if (!fs.existsSync(this.TEMP_DIR)) {
      fs.mkdirSync(this.TEMP_DIR, { recursive: true });
    }
  }

  static getFileSize(filePath: string): number {
    try {
      const stats = fs.statSync(filePath);
      return stats.size;
    } catch {
      return 0;
    }
  }

  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}