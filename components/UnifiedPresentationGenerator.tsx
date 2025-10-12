'use client';

import React, { useState } from 'react';
import { AnalysisResult } from '../types';

interface UnifiedPresentationGeneratorProps {
  analysisResult: AnalysisResult;
}

interface GeneratedPresentation {
  exportId: string;
  video: {
    finalVideoUrl: string;
    previewUrl: string;
    duration: string;
    durationSeconds: number;
    size: string;
    sizeBytes: number;
    slideCount: number;
  };
  slides: Array<{
    slideNumber: number;
    imageUrl: string;
    audioUrl: string;
    videoUrl: string;
    duration: string;
    audioScript: string;
  }>;
  batchDownloadUrl: string;
  stats: {
    totalSlides: number;
    totalDuration: string;
    totalSize: string;
    averageSlideDuration: string;
  };
}

interface ElevenLabsVoice {
  id: string;
  name: string;
  category: string;
  recommended: boolean;
}

interface GenerationStep {
  step: string;
  status: 'pending' | 'active' | 'completed' | 'error';
  message: string;
}

export default function UnifiedPresentationGenerator({ analysisResult }: UnifiedPresentationGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [presentation, setPresentation] = useState<GeneratedPresentation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [voices, setVoices] = useState<ElevenLabsVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>('');
  const [generationSteps, setGenerationSteps] = useState<GenerationStep[]>([]);
  const [currentStep, setCurrentStep] = useState<string>('');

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

  const updateStep = (step: string, status: 'pending' | 'active' | 'completed' | 'error', message: string) => {
    setCurrentStep(message);
    setGenerationSteps(prev => {
      const newSteps = [...prev];
      const existingIndex = newSteps.findIndex(s => s.step === step);
      
      if (existingIndex >= 0) {
        newSteps[existingIndex] = { step, status, message };
      } else {
        newSteps.push({ step, status, message });
      }
      
      return newSteps;
    });
  };

  const generateCompletePresentation = async () => {
    setIsGenerating(true);
    setError(null);
    setPresentation(null);
    setGenerationSteps([]);
    setCurrentStep('');

    try {
      // Initialize steps
      const steps = [
        { step: 'init', status: 'pending' as const, message: 'Initializing presentation generation...' },
        { step: 'slides', status: 'pending' as const, message: 'Generating professional slides...' },
        { step: 'audio', status: 'pending' as const, message: 'Creating audio narration...' },
        { step: 'video', status: 'pending' as const, message: 'Combining slides and audio into video...' },
        { step: 'finalize', status: 'pending' as const, message: 'Finalizing presentation...' }
      ];
      
      setGenerationSteps(steps);

      // Step 1: Initialize
      updateStep('init', 'active', 'Checking system requirements...');
      
      // Step 2: Generate complete video presentation
      updateStep('slides', 'active', 'Generating slides with Puppeteer...');
      updateStep('audio', 'active', 'Generating audio with ElevenLabs...');
      updateStep('video', 'active', 'Creating video with FFmpeg...');
      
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
        throw new Error(errorData.error || 'Failed to generate presentation');
      }

      const result = await response.json();
      
      // Mark all steps as completed
      updateStep('init', 'completed', 'System ready ✓');
      updateStep('slides', 'completed', `Generated ${result.video.slideCount} slides ✓`);
      updateStep('audio', 'completed', `Created ${result.video.slideCount} audio files ✓`);
      updateStep('video', 'completed', `Video ready (${result.video.duration}) ✓`);
      updateStep('finalize', 'completed', 'Presentation complete! ✓');
      
      setPresentation(result);
      setCurrentStep('🎉 Your presentation is ready!');
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      
      // Mark current step as error
      const currentActiveStep = generationSteps.find(s => s.status === 'active');
      if (currentActiveStep) {
        updateStep(currentActiveStep.step, 'error', `Error: ${errorMessage}`);
      }
      
      setCurrentStep('❌ Generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadVideo = () => {
    if (presentation?.video) {
      window.open(presentation.video.finalVideoUrl, '_blank');
    }
  };

  const downloadAllFiles = () => {
    if (presentation?.batchDownloadUrl) {
      window.open(presentation.batchDownloadUrl, '_blank');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">🎬 M&A Presentation Generator</h2>
          <p className="text-gray-600 mt-1">Generate slides, audio, and video all in one step</p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium">
            1920×1080 HD
          </div>
          <div className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm font-medium">
            ElevenLabs Audio
          </div>
          <div className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium">
            MP4 Video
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

      {!presentation && !isGenerating && (
        <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg">
          <div className="mx-auto h-16 w-16 text-gray-400 mb-4">
            <svg fill="none" stroke="currentColor" viewBox="0 0 64 64">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M49 14l-4.553 2.276A1 1 0 0143 15.382V8.618a1 1 0 011.447-.894L49 10M21 16v32a2 2 0 002 2h18a2 2 0 002-2V16M21 16h18" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Ready to Generate Complete Presentation</h3>
          <p className="text-gray-500 mb-6">
            One click creates slides, audio narration, and final MP4 video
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
            onClick={generateCompletePresentation}
            className="bg-gradient-to-r from-blue-600 via-purple-600 to-red-600 text-white px-8 py-4 rounded-lg hover:from-blue-700 hover:via-purple-700 hover:to-red-700 transition-all duration-200 font-medium shadow-lg text-lg"
          >
            🎬 Generate Complete Presentation
          </button>
          
          <div className="mt-4 text-sm text-gray-500">
            <p>This will create:</p>
            <div className="flex justify-center space-x-6 mt-2">
              <span>📊 HD Slides</span>
              <span>🎵 Audio Files</span>
              <span>🎬 MP4 Video</span>
            </div>
          </div>
        </div>
      )}

      {isGenerating && (
        <div className="py-12">
          <div className="text-center mb-8">
            <div className="inline-block animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mb-4"></div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Generating Your Presentation</h3>
            <p className="text-gray-500">{currentStep}</p>
          </div>

          {/* Progress Steps */}
          <div className="max-w-2xl mx-auto">
            <div className="space-y-4">
              {generationSteps.map((step, index) => (
                <div key={step.step} className="flex items-center">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    step.status === 'completed' ? 'bg-green-100 text-green-800' :
                    step.status === 'active' ? 'bg-blue-100 text-blue-800' :
                    step.status === 'error' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-500'
                  }`}>
                    {step.status === 'completed' ? '✓' :
                     step.status === 'active' ? '⟳' :
                     step.status === 'error' ? '✗' :
                     index + 1}
                  </div>
                  <div className="ml-4 flex-1">
                    <p className={`text-sm font-medium ${
                      step.status === 'completed' ? 'text-green-800' :
                      step.status === 'active' ? 'text-blue-800' :
                      step.status === 'error' ? 'text-red-800' :
                      'text-gray-500'
                    }`}>
                      {step.message}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 bg-blue-50 border border-blue-200 rounded-md p-4 max-w-lg mx-auto">
            <p className="text-sm text-blue-700 text-center">
              <strong>Estimated time: 2-5 minutes</strong>
              <br />
              Generating slides, audio, and video...
            </p>
          </div>
        </div>
      )}

      {presentation && (
        <div className="space-y-6">
          {/* Video Player & Stats */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-6">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h3 className="text-xl font-bold text-blue-900 mb-2">
                  🎉 Your Presentation is Ready!
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Duration:</span>
                    <div className="font-medium text-blue-800">{presentation.video.duration}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Size:</span>
                    <div className="font-medium text-blue-800">{presentation.video.size}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Slides:</span>
                    <div className="font-medium text-blue-800">{presentation.video.slideCount}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Quality:</span>
                    <div className="font-medium text-blue-800">1080p HD</div>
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
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors font-medium"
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
                <source src={presentation.video.previewUrl} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            </div>
          </div>

          {/* Individual Slides */}
          <div className="bg-gray-50 rounded-lg p-6">
            <h4 className="text-lg font-medium text-gray-900 mb-4">
              Individual Files ({presentation.slides.length} slides)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {presentation.slides.map((slide) => (
                <div key={slide.slideNumber} className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                  <div className="aspect-video bg-gray-100 relative">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <div className="text-xl font-bold text-gray-600 mb-1">Slide {slide.slideNumber}</div>
                        <div className="text-sm text-gray-500">{slide.duration}</div>
                      </div>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-purple-600 opacity-20"></div>
                  </div>
                  
                  <div className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <h5 className="font-medium text-gray-900">Slide {slide.slideNumber}</h5>
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                        {slide.duration}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-1 mb-2">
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
                    
                    <div className="text-xs text-gray-500 max-h-12 overflow-hidden">
                      {slide.audioScript.substring(0, 80)}...
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Success Message */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-6">
            <h4 className="text-lg font-medium text-green-900 mb-4">🎯 Perfect for:</h4>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h5 className="font-medium text-green-800 mb-2">Business Use:</h5>
                <ul className="text-sm text-green-700 space-y-1 list-disc list-inside">
                  <li>Client presentations and pitches</li>
                  <li>Board meetings and reviews</li>
                  <li>Training and onboarding</li>
                  <li>Documentation and reports</li>
                </ul>
              </div>
              <div>
                <h5 className="font-medium text-green-800 mb-2">Technical Details:</h5>
                <ul className="text-sm text-green-700 space-y-1 list-disc list-inside">
                  <li>1920×1080 HD video quality</li>
                  <li>Synchronized audio narration</li>
                  <li>Professional slide design</li>
                  <li>Web-optimized MP4 format</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}