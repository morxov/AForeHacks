# FFmpeg Setup Guide for Video Generation

## Overview

The video presentation system requires FFmpeg to be installed on your system to generate MP4 videos from slides and audio.

## Installation Instructions

### macOS
```bash
# Using Homebrew (recommended)
brew install ffmpeg

# Verify installation
ffmpeg -version
```

### Ubuntu/Debian Linux
```bash
# Update package list
sudo apt update

# Install FFmpeg
sudo apt install ffmpeg

# Verify installation
ffmpeg -version
```

### Windows
1. **Download FFmpeg**:
   - Go to https://ffmpeg.org/download.html
   - Click "Windows" and choose a build (recommend "gyan.dev" builds)
   - Download the "release" version

2. **Install FFmpeg**:
   - Extract the downloaded zip file
   - Move the `ffmpeg` folder to `C:\ffmpeg`
   - Add `C:\ffmpeg\bin` to your system PATH

3. **Verify Installation**:
   ```cmd
   ffmpeg -version
   ```

### Docker (Alternative)
If you prefer using Docker:
```bash
# Pull FFmpeg Docker image
docker pull jrottenberg/ffmpeg

# Test FFmpeg
docker run --rm jrottenberg/ffmpeg -version
```

## Verification

After installation, verify FFmpeg is working:

```bash
# Check version
ffmpeg -version

# Check available codecs
ffmpeg -codecs | grep h264
ffmpeg -codecs | grep aac
```

You should see output showing FFmpeg version and available codecs.

## Troubleshooting

### Common Issues

1. **"ffmpeg: command not found"**
   - FFmpeg is not installed or not in PATH
   - Follow installation instructions above
   - Restart your terminal/IDE after installation

2. **"Permission denied"**
   - On Linux/macOS: `sudo chmod +x /usr/local/bin/ffmpeg`
   - On Windows: Run as administrator

3. **Missing codecs**
   - Ensure you downloaded a "full" build of FFmpeg
   - Some minimal builds don't include h264/aac codecs

### Development Environment

For Next.js development:

1. **Install FFmpeg** using instructions above
2. **Restart your development server**: `npm run dev`
3. **Test the video generation** feature

### Production Deployment

For production environments:

#### Vercel
Vercel doesn't support FFmpeg in serverless functions. Consider:
- Using a separate video processing service
- Deploying to a VPS with FFmpeg installed
- Using cloud video processing APIs

#### Railway/Render/DigitalOcean
Most VPS providers support FFmpeg:
```dockerfile
# Add to your Dockerfile
RUN apt-get update && apt-get install -y ffmpeg
```

#### AWS Lambda
Use FFmpeg Lambda layers:
- Search for "ffmpeg lambda layer" in AWS
- Or use pre-built layers from the community

## Performance Notes

### Video Generation Speed
- **Individual slide videos**: ~2-5 seconds each
- **Final concatenation**: ~5-10 seconds
- **Total time**: Depends on slide count and audio length

### Resource Usage
- **CPU**: High during video encoding
- **Memory**: ~200-500MB per video generation
- **Disk**: Temporary files ~50-100MB per presentation

### Optimization Tips
1. **Limit concurrent generations**: Only process one video at a time
2. **Clean up temp files**: Automatic cleanup after 24 hours
3. **Monitor resources**: Check CPU/memory usage during generation

## Testing Your Setup

Use this simple test to verify everything works:

```bash
# Create a test image
convert -size 1920x1080 xc:blue test_slide.png

# Create a test audio (requires sox)
sox -n -r 44100 -c 2 test_audio.wav synth 3 sine 440

# Convert to MP3 (requires lame)
ffmpeg -i test_audio.wav test_audio.mp3

# Create test video
ffmpeg -loop 1 -i test_slide.png -i test_audio.mp3 \
       -c:v libx264 -tune stillimage -c:a aac \
       -b:a 192k -pix_fmt yuv420p -shortest test_video.mp4

# Clean up
rm test_slide.png test_audio.wav test_audio.mp3 test_video.mp4
```

If this works without errors, your FFmpeg setup is ready for the video presentation system!

## Support

If you encounter issues:
1. Check FFmpeg installation: `ffmpeg -version`
2. Verify codecs: `ffmpeg -codecs | grep -E "(h264|aac)"`
3. Check system resources during generation
4. Review server logs for detailed error messages

The video generation system will automatically detect if FFmpeg is available and provide helpful error messages if it's not properly installed.