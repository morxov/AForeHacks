'use client';

import React, { useState } from 'react';
import { AnalysisResult } from '../types';

interface VideoPresentationGeneratorProps {
  analysisResult: AnalysisResult;
}

interface VideoPresentation {
  finalVideoUrl: string;
  duration: string;
  durationSeconds: number;
  size: string;
  sizeBytes: number;
  slideCount: number;
  previewUrl: string;
}

interface SlideVideo {
  slideNumber: number;
  imageUrl: string;
  audioUrl: string;
  videoUrl: string;
  duration: string;
}

interface ElevenLabsVoice {
  id: string;
  name: string;
  category: string;
  recommended: boolean;
}

export default function VideoPresentationGenerator({ analysisResult }: VideoPresentationGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [video, setVideo] = useState<VideoPresentation | null>(null);
  const [slides, setSlides] = useState<SlideVideo[]>([]);
  const [exportId, setExportId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [voices, setVoices] = useState<ElevenLabsVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>('');
  const [generationProgress, setGenerationProgress] = useState<string>('');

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

  const generateVideoPresentation = async () => {
    setIsGenerating(true);
    setError(null);
    setVideo(null);
    setSlides([]);
    setGenerationProgress('Initializing...');

    try {
      setGenerationProgress('Generating slides and audio...');
      
      const response = await fetch('/api/generate-video-presentation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          analysisResult,
          voiceId: selectedVoice
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate video presentation');
      }

      setGenerationProgress('Processing video...');
      const result = await response.json();
      
      setVideo(result.video);
      setSlides(result.slides);
      setExportId(result.exportId);
      setGenerationProgress('Complete!');
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setGenerationProgress('');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadVideo = () => {
    if (video) {
      window.open(video.finalVideoUrl, '_blank');
    }
  };

  const downloadAllFiles = () => {
    if (exportId) {
      window.open(`/api/download-complete-slides/${exportId}`, '_blank');
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">🎬 Video Presentation Generator</h2>
          <p className="text-gray-600 mt-1">Generate complete MP4 video with synchronized audio</p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium">
            MP4 Video
          </div>
          <div className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm font-medium">
            Auto-Sync Audio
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

      {!video && !isGenerating && (
        <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg">
          <div className="mx-auto h-16 w-16 text-gray-400 mb-4">
            <svg fill="none" stroke="currentColor" viewBox="0 0 64 64">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M49 14l-4.553 2.276A1 1 0 0143 15.382V8.618a1 1 0 011.447-.894L49 10M21 16v32a2 2 0 002 2h18a2 2 0 002-2V16M21 16h18" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Ready to Generate Video Presentation</h3>
          <p className="text-gray-500 mb-6">
            Create a complete MP4 video with slides synchronized to audio narration
          </p>
          
          {/* Voice Selection */}
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-6 max-w-md mx-auto">
            <label className="block text-sm font-medium text-purple-800 mb-2">
              Select Narrator Voice:
            </label>
            <select
              value={selectedVoice}
              onChange={(e) => setSelectedVoice(e.target.value)}
              className="block w-full px-3 py-2 border border-purple-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm"
            >
              {voices.map((voice) => (
                <option key={voice.id} value={voice.id}>
                  {voice.name} {voice.recommended ? '(Recommended)' : ''} - {voice.category}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-purple-600">
              Professional narration will be generated for each slide
            </p>
          </div>

          <button
            onClick={generateVideoPresentation}
            className="bg-gradient-to-r from-red-600 to-purple-600 text-white px-8 py-4 rounded-lg hover:from-red-700 hover:to-purple-700 transition-all duration-200 font-medium shadow-lg text-lg"
          >
            🎬 Generate Complete Video Presentation
          </button>
        </div>
      )}

      {isGenerating && (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-b-2 border-red-600 mb-4"></div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Generating Video Presentation</h3>
          <p className="text-gray-500 mb-4">{generationProgress}</p>
          <div className="bg-blue-50 border border-blue-200 rounded-md p-4 max-w-lg mx-auto">
            <p className="text-sm text-blue-700">
              This process includes: slide generation, audio synthesis, and video encoding.
              <br />
              <strong>Estimated time: 2-5 minutes</strong>
            </p>
          </div>
        </div>
      )}

      {video && (
        <div className="space-y-6">
          {/* Video Player & Info */}
          <div className="bg-gradient-to-r from-red-50 to-purple-50 border border-red-200 rounded-lg p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-medium text-red-900 mb-2">
                  🎬 Video Presentation Ready!
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Duration:</span>
                    <div className="font-medium text-red-800">{video.duration}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Size:</span>
                    <div className="font-medium text-red-800">{video.size}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Slides:</span>
                    <div className="font-medium text-red-800">{video.slideCount}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Quality:</span>
                    <div className="font-medium text-red-800">1080p HD</div>
                  </div>
                </div>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={downloadVideo}
                  className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors font-medium"
                >
                  📥 Download MP4
                </button>
                <button
                  onClick={downloadAllFiles}
                  className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition-colors font-medium"
                >
                  📦 Download All
                </button>
              </div>
            </div>

            {/* Video Player */}
            <div className="bg-black rounded-lg overflow-hidden">
              <video
                controls
                className="w-full h-auto"
                poster="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1920 1080'%3E%3Crect width='1920' height='1080' fill='%23000'/%3E%3Ctext x='960' y='540' text-anchor='middle' fill='white' font-size='48'%3EM%26A Risk Analysis%3C/text%3E%3C/svg%3E"
              >
                <source src={video.previewUrl} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            </div>
          </div>

          {/* Individual Slides */}
          <div className="bg-gray-50 rounded-lg p-6">
            <h4 className="text-lg font-medium text-gray-900 mb-4">Individual Slides</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {slides.map((slide) => (
                <div key={slide.slideNumber} className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                  <div className="aspect-video bg-gray-100 relative">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-xl font-bold text-gray-600 mb-1">Slide {slide.slideNumber}</div>
                        <div className="text-sm text-gray-500">{slide.duration}</div>
                      </div>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-br from-red-500 to-purple-600 opacity-20"></div>
                  </div>
                  
                  <div className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <h5 className="font-medium text-gray-900">Slide {slide.slideNumber}</h5>
                      <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-xs font-medium">
                        {slide.duration}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        onClick={() => window.open(slide.imageUrl, '_blank')}
                        className="bg-blue-600 text-white px-2 py-1 rounded text-xs hover:bg-blue-700 transition-colors"
                      >
                        📷 PNG
                      </button>
                      <button
                        onClick={() => window.open(slide.audioUrl, '_blank')}
                        className="bg-purple-600 text-white px-2 py-1 rounded text-xs hover:bg-purple-700 transition-colors"
                      >
                        🎵 MP3
                      </button>
                      <button
                        onClick={() => window.open(slide.videoUrl, '_blank')}
                        className="bg-red-600 text-white px-2 py-1 rounded text-xs hover:bg-red-700 transition-colors"
                      >
                        🎬 MP4
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Usage Instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h4 className="text-lg font-medium text-blue-900 mb-4">🎯 Your Video is Ready!</h4>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h5 className="font-medium text-blue-800 mb-2">What You Get:</h5>
                <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
                  <li>Complete MP4 video with synchronized audio</li>
                  <li>Each slide duration matches its narration</li>
                  <li>Professional 1080p HD quality</li>
                  <li>Ready for presentations or sharing</li>
                </ul>
              </div>
              <div>
                <h5 className="font-medium text-blue-800 mb-2">Perfect For:</h5>
                <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
                  <li>Client presentations</li>
                  <li>Team meetings and reviews</li>
                  <li>Training materials</li>
                  <li>Documentation and reports</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}