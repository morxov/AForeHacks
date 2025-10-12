#!/bin/bash

# M&A Presentation Video Creation Script
# This script automates the creation of MP4 videos from generated slides and audio

set -e  # Exit on any error

# Configuration
SLIDES_DIR="."
OUTPUT_DIR="./output"
FINAL_VIDEO="ma_presentation_final.mp4"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Helper functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check dependencies
check_dependencies() {
    log_info "Checking dependencies..."
    
    if ! command -v ffmpeg &> /dev/null; then
        log_error "FFmpeg is not installed. Please install it first:"
        echo "  macOS: brew install ffmpeg"
        echo "  Ubuntu: sudo apt install ffmpeg"
        echo "  Windows: Download from https://ffmpeg.org/"
        exit 1
    fi
    
    log_success "FFmpeg found: $(ffmpeg -version | head -n1)"
}

# Validate input files
validate_files() {
    log_info "Validating input files..."
    
    # Count PNG and MP3 files
    png_count=$(ls slide*.png 2>/dev/null | wc -l)
    mp3_count=$(ls slide_audio*.mp3 2>/dev/null | wc -l)
    
    if [ "$png_count" -eq 0 ]; then
        log_error "No slide PNG files found. Please ensure slide01.png, slide02.png, etc. are in the current directory."
        exit 1
    fi
    
    if [ "$mp3_count" -eq 0 ]; then
        log_error "No audio MP3 files found. Please ensure slide_audio01.mp3, slide_audio02.mp3, etc. are in the current directory."
        exit 1
    fi
    
    if [ "$png_count" -ne "$mp3_count" ]; then
        log_warning "Mismatch: $png_count PNG files but $mp3_count MP3 files"
        log_warning "Will process the minimum of both counts"
    fi
    
    total_slides=$(( png_count < mp3_count ? png_count : mp3_count ))
    log_success "Found $total_slides complete slide sets (PNG + MP3)"
}

# Create output directory
setup_output() {
    log_info "Setting up output directory..."
    
    if [ -d "$OUTPUT_DIR" ]; then
        log_warning "Output directory exists. Cleaning up..."
        rm -rf "$OUTPUT_DIR"
    fi
    
    mkdir -p "$OUTPUT_DIR"
    log_success "Output directory created: $OUTPUT_DIR"
}

# Create individual slide videos
create_slide_videos() {
    log_info "Creating individual slide videos..."
    
    for i in $(seq -f "%02g" 1 $total_slides); do
        slide_png="slide${i}.png"
        audio_mp3="slide_audio${i}.mp3"
        output_mp4="$OUTPUT_DIR/slide${i}.mp4"
        
        if [ -f "$slide_png" ] && [ -f "$audio_mp3" ]; then
            log_info "Processing slide $i..."
            
            # Get audio duration for video length
            duration=$(ffprobe -v quiet -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$audio_mp3")
            
            # Create slide video
            ffmpeg -y -loglevel warning \
                -loop 1 -i "$slide_png" \
                -i "$audio_mp3" \
                -c:v libx264 -tune stillimage \
                -c:a aac -b:a 192k \
                -pix_fmt yuv420p \
                -t "$duration" \
                "$output_mp4"
            
            log_success "Created slide${i}.mp4 (${duration}s)"
        else
            log_error "Missing files for slide $i: $slide_png or $audio_mp3"
            exit 1
        fi
    done
}

# Create concatenation list
create_concat_list() {
    log_info "Creating concatenation list..."
    
    concat_file="$OUTPUT_DIR/slides.txt"
    > "$concat_file"  # Clear file
    
    for i in $(seq -f "%02g" 1 $total_slides); do
        echo "file 'slide${i}.mp4'" >> "$concat_file"
    done
    
    log_success "Concatenation list created with $total_slides slides"
}

# Concatenate all slides
concatenate_slides() {
    log_info "Concatenating all slides into final video..."
    
    ffmpeg -y -loglevel warning \
        -f concat -safe 0 \
        -i "$OUTPUT_DIR/slides.txt" \
        -c copy \
        "$OUTPUT_DIR/$FINAL_VIDEO"
    
    # Get final video info
    duration=$(ffprobe -v quiet -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$OUTPUT_DIR/$FINAL_VIDEO")
    size=$(du -h "$OUTPUT_DIR/$FINAL_VIDEO" | cut -f1)
    
    log_success "Final video created: $OUTPUT_DIR/$FINAL_VIDEO"
    log_success "Duration: ${duration}s, Size: $size"
}

# Add optional intro/outro
add_branding() {
    if [ "$1" = "--with-branding" ]; then
        log_info "Adding branding elements..."
        
        # Create simple intro slide (3 seconds)
        ffmpeg -y -loglevel warning \
            -f lavfi -i color=c=0x1e3a8a:size=1920x1080:duration=3 \
            -vf "drawtext=text='M&A Risk Analysis':fontcolor=white:fontsize=72:x=(w-text_w)/2:y=(h-text_h)/2" \
            "$OUTPUT_DIR/intro.mp4"
        
        # Create outro slide (2 seconds)
        ffmpeg -y -loglevel warning \
            -f lavfi -i color=c=0x1e3a8a:size=1920x1080:duration=2 \
            -vf "drawtext=text='Thank You':fontcolor=white:fontsize=72:x=(w-text_w)/2:y=(h-text_h)/2" \
            "$OUTPUT_DIR/outro.mp4"
        
        # Update concatenation list
        {
            echo "file 'intro.mp4'"
            cat "$OUTPUT_DIR/slides.txt"
            echo "file 'outro.mp4'"
        } > "$OUTPUT_DIR/slides_with_branding.txt"
        
        # Re-concatenate with branding
        ffmpeg -y -loglevel warning \
            -f concat -safe 0 \
            -i "$OUTPUT_DIR/slides_with_branding.txt" \
            -c copy \
            "$OUTPUT_DIR/branded_$FINAL_VIDEO"
        
        log_success "Branded video created: $OUTPUT_DIR/branded_$FINAL_VIDEO"
    fi
}

# Cleanup temporary files
cleanup() {
    if [ "$1" = "--cleanup" ]; then
        log_info "Cleaning up temporary files..."
        rm -f "$OUTPUT_DIR"/slide*.mp4
        rm -f "$OUTPUT_DIR"/*.txt
        rm -f "$OUTPUT_DIR"/intro.mp4 "$OUTPUT_DIR"/outro.mp4
        log_success "Cleanup completed"
    fi
}

# Main execution
main() {
    echo "🎬 M&A Presentation Video Creator"
    echo "=================================="
    
    check_dependencies
    validate_files
    setup_output
    create_slide_videos
    create_concat_list
    concatenate_slides
    add_branding "$1"
    cleanup "$2"
    
    echo ""
    log_success "🎉 Video creation completed successfully!"
    log_info "Output files:"
    ls -la "$OUTPUT_DIR"/*.mp4
    
    echo ""
    log_info "To play your video:"
    echo "  open $OUTPUT_DIR/$FINAL_VIDEO"
    echo ""
    log_info "To upload to platforms:"
    echo "  YouTube: Recommended 1080p MP4"
    echo "  Vimeo: Supports high-quality uploads"
    echo "  LinkedIn: Max 10 minutes, good quality"
}

# Help function
show_help() {
    echo "M&A Presentation Video Creator"
    echo ""
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Options:"
    echo "  --with-branding    Add intro/outro slides"
    echo "  --cleanup         Remove temporary files after creation"
    echo "  --help           Show this help message"
    echo ""
    echo "Requirements:"
    echo "  - FFmpeg installed"
    echo "  - slide01.png, slide02.png, ... in current directory"
    echo "  - slide_audio01.mp3, slide_audio02.mp3, ... in current directory"
    echo ""
    echo "Example:"
    echo "  $0 --with-branding --cleanup"
}

# Parse arguments
if [ "$1" = "--help" ]; then
    show_help
    exit 0
fi

# Run main function
main "$@"