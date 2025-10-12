# Professional Presentation System

## Overview

The Professional Presentation System generates high-quality, video-ready slides from M&A risk analysis data. This system creates beautiful 1920×1080 slides with professional design and corresponding audio scripts optimized for video production.

## Key Features

### 🎨 Professional Design
- **High Resolution**: 1920×1080 PNG slides
- **Modern Aesthetics**: Gradient backgrounds, clean typography, professional layouts
- **Consistent Branding**: Unified color scheme and design language
- **Visual Hierarchy**: Clear information structure with proper emphasis

### 📊 Smart Content Generation
- **Dynamic Charts**: Risk distribution visualizations
- **Metric Cards**: Key statistics with visual emphasis
- **Bullet Points**: Clean, readable content lists
- **Risk Color Coding**: High/Medium/Low risk visual indicators

### 🎬 Video-Ready Output
- **Perfect Aspect Ratio**: 16:9 format for video production
- **High Quality**: PNG format for crisp video rendering
- **Timed Scripts**: Audio scripts optimized for natural pacing
- **Batch Download**: Easy file management for video creation

## System Architecture

### Core Components

1. **ProfessionalSlideGenerator** (`lib/professional-slide-generator.ts`)
   - Puppeteer-based slide rendering
   - HTML/CSS slide templates
   - Dynamic content injection
   - High-quality image generation

2. **API Endpoints**
   - `/api/generate-professional-slides` - Main generation endpoint
   - `/api/download-professional-slide/[exportId]/[filename]` - Individual file downloads
   - `/api/download-all-slides/[exportId]` - Batch download

3. **React Component** (`components/ProfessionalPresentationGenerator.tsx`)
   - User interface for slide generation
   - Progress tracking and error handling
   - File download management
   - FFmpeg command generation

### Slide Types

1. **Title Slide**
   - Company branding area
   - Overall risk assessment
   - Analysis metadata

2. **Executive Summary**
   - Key metrics in card format
   - Risk distribution overview
   - High-level findings

3. **Risk Distribution Chart**
   - Visual bar chart of risk levels
   - Percentage breakdowns
   - Trend insights

4. **Content Slides**
   - Key findings with bullet points
   - Risk category analysis
   - Recommendations

5. **Conclusion Slide**
   - Summary metrics
   - Next steps
   - Call to action

## Usage Workflow

### 1. Generate Slides
```typescript
// In your React component
const generateSlides = async () => {
  const response = await fetch('/api/generate-professional-slides', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(analysisResult)
  });
  const result = await response.json();
  // Handle result with slide URLs
};
```

### 2. Download Files
- Individual downloads: Click slide-specific buttons
- Batch download: Use "Download All Files" button
- Automatic naming: `slide01.png`, `slide_audio01.txt`, etc.

### 3. Create Video
```bash
# Generate audio with ElevenLabs (example)
curl -X POST "https://api.elevenlabs.io/v1/text-to-speech/VOICE_ID" \
  -H "Accept: audio/mpeg" \
  -H "Content-Type: application/json" \
  -H "xi-api-key: YOUR_API_KEY" \
  -d '{"text": "SCRIPT_CONTENT", "model_id": "eleven_monolingual_v1"}' \
  --output slide_audio01.mp3

# Create slide video
ffmpeg -loop 1 -i slide01.png -i slide_audio01.mp3 \
  -c:v libx264 -tune stillimage -c:a aac -b:a 192k \
  -pix_fmt yuv420p -shortest slide01.mp4

# Concatenate all slides
echo "file 'slide01.mp4'" > slides.txt
echo "file 'slide02.mp4'" >> slides.txt
# ... repeat for all slides
ffmpeg -f concat -safe 0 -i slides.txt -c copy final_presentation.mp4
```

## Technical Specifications

### Image Output
- **Format**: PNG
- **Resolution**: 1920×1080 (Full HD)
- **Color Depth**: 24-bit RGB
- **Compression**: Optimized for quality

### Audio Scripts
- **Format**: Plain text (.txt)
- **Encoding**: UTF-8
- **Length**: Optimized for 15-45 seconds per slide
- **Style**: Professional, conversational tone

### Performance
- **Generation Time**: ~5-10 seconds per slide
- **Memory Usage**: ~100MB during generation
- **File Sizes**: ~200KB per PNG, ~1KB per script
- **Concurrent Limit**: 3 simultaneous generations

## Customization Options

### Design Themes
Modify the CSS in `generateSlideHTML()` method:

```css
/* Custom color scheme */
background: linear-gradient(135deg, #your-color-1 0%, #your-color-2 100%);

/* Custom fonts */
font-family: 'Your-Font', sans-serif;

/* Custom spacing */
padding: 60px; /* Adjust slide padding */
```

### Content Templates
Add new slide types in `prepareSlideData()`:

```typescript
slides.push({
  slideNumber: slides.length + 1,
  title: 'Custom Slide Title',
  content: { /* your data */ },
  type: 'custom',
  script: 'Your custom narration script'
});
```

### Branding
Update the slide templates with:
- Company logos
- Brand colors
- Custom fonts
- Watermarks

## Error Handling

### Common Issues

1. **Puppeteer Launch Failure**
   ```
   Error: Failed to launch browser
   ```
   - Solution: Ensure Puppeteer dependencies are installed
   - Check system resources (memory, disk space)

2. **File Permission Errors**
   ```
   Error: EACCES: permission denied
   ```
   - Solution: Check temp directory permissions
   - Ensure write access to output directory

3. **Memory Issues**
   ```
   Error: Cannot allocate memory
   ```
   - Solution: Reduce concurrent generations
   - Increase system memory or swap

### Debugging

Enable debug mode by setting environment variable:
```bash
DEBUG=puppeteer:* npm run dev
```

## Security Considerations

### File Management
- Temporary files are automatically cleaned up after 24 hours
- No sensitive data is stored in generated files
- All file operations are sandboxed to temp directory

### Input Validation
- Analysis result data is validated before processing
- File names are sanitized to prevent path traversal
- Content is escaped to prevent XSS in generated HTML

### Resource Limits
- Maximum 20 slides per presentation
- File size limits enforced (10MB per slide)
- Generation timeout after 5 minutes

## Performance Optimization

### Caching
- Slide templates are cached in memory
- Puppeteer browser instances are reused when possible
- Generated files are cached for 1 hour

### Resource Management
- Browser instances are properly closed after use
- Memory is garbage collected between generations
- Temporary files are cleaned up automatically

### Scaling
- Horizontal scaling supported with load balancer
- Database not required (stateless operation)
- CDN can serve generated files for better performance

## Future Enhancements

### Planned Features
- [ ] Custom theme selection
- [ ] Animation support for video transitions
- [ ] Multi-language support
- [ ] Real-time collaboration
- [ ] Template marketplace

### Integration Opportunities
- [ ] Direct ElevenLabs API integration
- [ ] Automated video generation pipeline
- [ ] Cloud storage integration (AWS S3, Google Cloud)
- [ ] Webhook notifications for completion

## Support

For technical support or feature requests:
1. Check the error logs in browser console
2. Verify all dependencies are installed
3. Test with a minimal analysis result
4. Contact the development team with reproduction steps

## License

This professional presentation system is part of the M&A Risk Analysis platform and follows the same licensing terms.