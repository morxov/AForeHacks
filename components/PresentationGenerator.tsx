'use client';

import React, { useState } from 'react';
import { AnalysisResult } from '../types';

interface PresentationGeneratorProps {
  analysisResult: AnalysisResult;
}

interface GeneratedFiles {
  powerpoint: {
    filename: string;
    downloadUrl: string;
    size: number;
  };
  script: {
    filename: string;
    downloadUrl: string;
    size: number;
  };
}

interface SlideExport {
  slideNumber: number;
  pptxDownloadUrl: string;
  audioScriptUrl: string;
  audioScript: string;
}

export default function PresentationGenerator({ analysisResult }: PresentationGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExportingSlides, setIsExportingSlides] = useState(false);
  const [generatedFiles, setGeneratedFiles] = useState<GeneratedFiles | null>(null);
  const [slideExports, setSlideExports] = useState<SlideExport[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generatePresentation = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/generate-presentation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(analysisResult),
      });

      if (!response.ok) {
        throw new Error('Failed to generate presentation');
      }

      const result = await response.json();
      setGeneratedFiles(result.files);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsGenerating(false);
    }
  };

  const exportSlides = async () => {
    setIsExportingSlides(true);
    setError(null);

    try {
      const response = await fetch('/api/export-slides', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(analysisResult),
      });

      if (!response.ok) {
        throw new Error('Failed to export slides');
      }

      const result = await response.json();
      setSlideExports(result.slides);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsExportingSlides(false);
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

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Presentation Generator</h2>
      
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
          <div className="flex">
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <div className="mt-2 text-sm text-red-700">{error}</div>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {/* Standard Presentation Generation */}
        <div className="border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Complete Presentation</h3>
          <p className="text-gray-600 mb-4">
            Generate a complete PowerPoint presentation with accompanying script for the entire analysis.
          </p>
          
          <button
            onClick={generatePresentation}
            disabled={isGenerating}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGenerating ? 'Generating...' : 'Generate Presentation & Script'}
          </button>

          {generatedFiles && (
            <div className="mt-4 space-y-3">
              <div className="bg-green-50 border border-green-200 rounded-md p-3">
                <h4 className="font-medium text-green-800 mb-2">Files Generated Successfully!</h4>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-green-700">
                      📊 PowerPoint ({formatFileSize(generatedFiles.powerpoint.size)})
                    </span>
                    <button
                      onClick={() => downloadFile(generatedFiles.powerpoint.downloadUrl, generatedFiles.powerpoint.filename)}
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                    >
                      Download
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-green-700">
                      📝 Script ({formatFileSize(generatedFiles.script.size)})
                    </span>
                    <button
                      onClick={() => downloadFile(generatedFiles.script.downloadUrl, generatedFiles.script.filename)}
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                    >
                      Download
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Slide-by-Slide Export */}
        <div className="border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Slide-by-Slide Export</h3>
          <p className="text-gray-600 mb-4">
            Export individual slides and audio scripts for video creation. Perfect for creating MP4 presentations with narration.
          </p>
          
          <button
            onClick={exportSlides}
            disabled={isExportingSlides}
            className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isExportingSlides ? 'Exporting...' : 'Export Individual Slides'}
          </button>

          {slideExports && (
            <div className="mt-4">
              <div className="bg-purple-50 border border-purple-200 rounded-md p-3 mb-4">
                <h4 className="font-medium text-purple-800 mb-2">
                  {slideExports.length} Slides Exported Successfully!
                </h4>
                <div className="text-sm text-purple-700">
                  <p className="mb-2">Next steps for video creation:</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs">
                    <li>Download all slide files (PPTX format)</li>
                    <li>Convert PPTX files to PDF using PowerPoint or LibreOffice</li>
                    <li>Use audio scripts with ElevenLabs to generate MP3 files</li>
                    <li>Name audio files as: slide_audio01.mp3, slide_audio02.mp3, etc.</li>
                    <li>Use FFmpeg or video editing software to combine PDFs and audio</li>
                  </ol>
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto">
                <div className="grid gap-2">
                  {slideExports.map((slide) => (
                    <div key={slide.slideNumber} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                      <span className="text-sm font-medium">Slide {slide.slideNumber}</span>
                      <div className="space-x-2">
                        <button
                          onClick={() => downloadFile(slide.pptxDownloadUrl, `slide${slide.slideNumber.toString().padStart(2, '0')}.pptx`)}
                          className="text-blue-600 hover:text-blue-800 text-xs font-medium"
                        >
                          PPTX
                        </button>
                        <button
                          onClick={() => downloadFile(slide.audioScriptUrl, `slide_audio${slide.slideNumber.toString().padStart(2, '0')}.txt`)}
                          className="text-green-600 hover:text-green-800 text-xs font-medium"
                        >
                          Script
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
                <h5 className="font-medium text-blue-800 mb-2">Video Creation Command (FFmpeg)</h5>
                <code className="text-xs text-blue-700 bg-blue-100 p-2 rounded block">
                  {`# After converting slides to PDF and generating audio:\n# ffmpeg -loop 1 -i slide01.pdf -i slide_audio01.mp3 -c:v libx264 -tune stillimage -c:a aac -b:a 192k -pix_fmt yuv420p -shortest slide01.mp4\n# Repeat for each slide, then concatenate all MP4s`}
                </code>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}