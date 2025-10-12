'use client';

import React, { useState } from 'react';
import { AnalysisResult } from '../types';

interface ProfessionalPresentationGeneratorProps {
  analysisResult: AnalysisResult;
}

interface ProfessionalSlide {
  slideNumber: number;
  imageUrl: string;
  audioScriptUrl: string;
  audioScript: string;
  audioUrl?: string | null;
  audioSize?: number;
}

interface ElevenLabsVoice {
  id: string;
  name: string;
  category: string;
  recommended: boolean;
}

export default function ProfessionalPresentationGenerator({ analysisResult }: ProfessionalPresentationGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [slides, setSlides] = useState<ProfessionalSlide[] | null>(null);
  const [exportId, setExportId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewSlide, setPreviewSlide] = useState<number | null>(null);
  const [generateAudio, setGenerateAudio] = useState(false);
  const [voices, setVoices] = useState<ElevenLabsVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>('');
  const [audioGenerated, setAudioGenerated] = useState(false);
  const [totalAudioSize, setTotalAudioSize] = useState(0);

  // Load voices on component mount
  React.useEffect(() => {
    const loadVoices = async () => {
      try {
        const response = await fetch('/api/elevenlabs-voices');
        if (response.ok) {
          const data = await response.json();
          setVoices(data.voices || []);
          setSelectedVoice(data.recommendedVoice || '');
        }
      } catch (error) {
        console.error('Error loading voices:', error);
      }
    };

    loadVoices();
  }, []);

  const generateProfessionalSlides = async () => {
    setIsGenerating(true);
    setError(null);
    setSlides(null);

    try {
      const response = await fetch('/api/generate-complete-presentation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          analysisResult,
          generateAudio,
          voiceId: selectedVoice
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate slides');
      }

      const result = await response.json();
      setSlides(result.slides);
      setExportId(result.exportId);
      setAudioGenerated(result.audioGenerated);
      setTotalAudioSize(result.totalAudioSize || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadFile = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadAllSlides = () => {
    if (exportId) {
      window.open(`/api/download-complete-slides/${exportId}`, '_blank');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const copyFFmpegCommands = () => {
    if (!slides) return;
    
    const commands = [
      '# Professional M&A Presentation Video Creation Commands',
      '# Step 1: Create individual slide videos',
      ...slides.map(slide => 
        `ffmpeg -loop 1 -i slide${slide.slideNumber.toString().padStart(2, '0')}.png -i slide_audio${slide.slideNumber.toString().padStart(2, '0')}.mp3 -c:v libx264 -tune stillimage -c:a aac -b:a 192k -pix_fmt yuv420p -shortest slide${slide.slideNumber.toString().padStart(2, '0')}.mp4`
      ),
      '',
      '# Step 2: Create concatenation file',
      'echo "# Slide list for concatenation" > slides.txt',
      ...slides.map(slide => 
        `echo "file 'slide${slide.slideNumber.toString().padStart(2, '0')}.mp4'" >> slides.txt`
      ),
      '',
      '# Step 3: Concatenate all slides into final video',
      'ffmpeg -f concat -safe 0 -i slides.txt -c copy final_ma_presentation.mp4',
      '',
      '# Optional: Add fade transitions between slides',
      '# ffmpeg -i slide01.mp4 -i slide02.mp4 -filter_complex "[0][1]xfade=transition=fade:duration=1:offset=29[v]" -map "[v]" -c:a copy output_with_fade.mp4'
    ].join('\n');

    navigator.clipboard.writeText(commands).then(() => {
      alert('FFmpeg commands copied to clipboard!');
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Professional Presentation Generator</h2>
          <p className="text-gray-600 mt-1">Generate high-quality slides for video creation</p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
            1920×1080 HD
          </div>
          <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
            Professional Design
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Generation Error</h3>
              <div className="mt-2 text-sm text-red-700">{error}</div>
            </div>
          </div>
        </div>
      )}

      {!slides && !isGenerating && (
        <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg">
          <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
            <svg fill="none" stroke="currentColor" viewBox="0 0 48 48">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 14v20c0 4.418 7.163 8 16 8 1.381 0 2.721-.087 4-.252M8 14c0 4.418 7.163 8 16 8s16-3.582 16-8M8 14c0-4.418 7.163-8 16-8s16 3.582 16 8m0 0v14m-16-4c0 4.418 7.163 8 16 8 1.381 0 2.721-.087 4-.252" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Ready to Generate Professional Slides</h3>
          <p className="text-gray-500 mb-6">
            Create high-quality presentation slides optimized for video production
          </p>
          
          {/* Audio Generation Options */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-center space-x-3 mb-4">
              <input
                type="checkbox"
                id="generateAudio"
                checked={generateAudio}
                onChange={(e) => setGenerateAudio(e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="generateAudio" className="text-sm font-medium text-blue-900">
                🎵 Generate Audio with ElevenLabs
              </label>
            </div>
            
            {generateAudio && (
              <div className="ml-7">
                <label className="block text-sm font-medium text-blue-800 mb-2">
                  Select Voice:
                </label>
                <select
                  value={selectedVoice}
                  onChange={(e) => setSelectedVoice(e.target.value)}
                  className="block w-full px-3 py-2 border border-blue-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                >
                  {voices.map((voice) => (
                    <option key={voice.id} value={voice.id}>
                      {voice.name} {voice.recommended ? '(Recommended)' : ''} - {voice.category}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-blue-600">
                  Audio will be generated automatically for each slide using ElevenLabs TTS
                </p>
              </div>
            )}
          </div>

          <button
            onClick={generateProfessionalSlides}
            className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 font-medium shadow-lg"
          >
            {generateAudio ? 'Generate Slides + Audio' : 'Generate Professional Slides'}
          </button>
        </div>
      )}

      {isGenerating && (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Generating Professional Slides</h3>
          <p className="text-gray-500">Creating high-quality slides with Puppeteer...</p>
          <div className="mt-4 bg-blue-50 border border-blue-200 rounded-md p-3 max-w-md mx-auto">
            <p className="text-sm text-blue-700">
              This may take 30-60 seconds as we render each slide at 1920×1080 resolution
            </p>
          </div>
        </div>
      )}

      {slides && (
        <div className="space-y-6">
          {/* Success Message & Actions */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3 flex-1">
                <h3 className="text-sm font-medium text-green-800">
                  {slides.length} Professional Slides Generated Successfully!
                  {audioGenerated && ` + Audio Files (${formatFileSize(totalAudioSize)})`}
                </h3>
                <div className="mt-2 text-sm text-green-700">
                  <p>High-quality slides ready for video production. Each slide is 1920×1080 resolution.</p>
                  {audioGenerated && <p>Audio files generated with ElevenLabs and ready for video creation.</p>}
                </div>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    onClick={downloadAllSlides}
                    className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors font-medium"
                  >
                    📦 Download All Files
                  </button>
                  <button
                    onClick={copyFFmpegCommands}
                    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors font-medium"
                  >
                    📋 Copy FFmpeg Commands
                  </button>
                  <button
                    onClick={() => window.open(`/api/debug-files/${exportId}`, '_blank')}
                    className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors font-medium"
                  >
                    🔍 Debug Files
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Slide Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {slides.map((slide) => (
              <div key={slide.slideNumber} className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow">
                <div className="aspect-video bg-gray-100 relative group cursor-pointer"
                     onClick={() => setPreviewSlide(previewSlide === slide.slideNumber ? null : slide.slideNumber)}>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-600 mb-2">Slide {slide.slideNumber}</div>
                      <div className="text-sm text-gray-500">Click to preview</div>
                    </div>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-purple-600 opacity-20"></div>
                  <div className="absolute top-2 right-2 bg-white bg-opacity-90 rounded-full p-1">
                    <svg className="h-4 w-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </div>
                </div>
                
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium text-gray-900">Slide {slide.slideNumber}</h3>
                    <div className="flex items-center space-x-1">
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">PNG</span>
                      <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium">HD</span>
                      {slide.audioUrl && (
                        <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded text-xs font-medium">MP3</span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={() => downloadFile(slide.imageUrl, `slide${slide.slideNumber.toString().padStart(2, '0')}.png`)}
                      className="flex-1 bg-blue-600 text-white px-3 py-2 rounded text-sm hover:bg-blue-700 transition-colors"
                    >
                      📷 Image
                    </button>
                    {slide.audioUrl ? (
                      <button
                        onClick={() => downloadFile(slide.audioUrl!, `slide_audio${slide.slideNumber.toString().padStart(2, '0')}.mp3`)}
                        className="flex-1 bg-purple-600 text-white px-3 py-2 rounded text-sm hover:bg-purple-700 transition-colors"
                      >
                        🎵 Audio
                      </button>
                    ) : (
                      <button
                        onClick={() => downloadFile(slide.audioScriptUrl, `slide_audio${slide.slideNumber.toString().padStart(2, '0')}.txt`)}
                        className="flex-1 bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700 transition-colors"
                      >
                        📝 Script
                      </button>
                    )}
                  </div>

                  {previewSlide === slide.slideNumber && (
                    <div className="mt-3 p-3 bg-gray-50 rounded text-xs text-gray-600 max-h-24 overflow-y-auto">
                      <strong>Audio Script:</strong><br />
                      {slide.audioScript.substring(0, 200)}...
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Video Creation Guide */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h3 className="text-lg font-medium text-blue-900 mb-4">🎬 Video Creation Workflow</h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-blue-800 mb-2">Step 1: Audio Generation</h4>
                <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
                  <li>Download all audio script files</li>
                  <li>Use ElevenLabs to generate MP3 files</li>
                  <li>Name files: slide_audio01.mp3, slide_audio02.mp3, etc.</li>
                </ol>
              </div>
              <div>
                <h4 className="font-medium text-blue-800 mb-2">Step 2: Video Creation</h4>
                <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
                  <li>Download all slide images (PNG format)</li>
                  <li>Use FFmpeg commands (copy button above)</li>
                  <li>Combine images + audio into MP4 videos</li>
                  <li>Concatenate all slides into final presentation</li>
                </ol>
              </div>
            </div>
            <div className="mt-4 p-3 bg-blue-100 rounded">
              <p className="text-sm text-blue-800">
                <strong>Pro Tip:</strong> Each slide is optimized at 1920×1080 resolution for professional video quality. 
                The generated scripts are timed for natural pacing in presentations.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}