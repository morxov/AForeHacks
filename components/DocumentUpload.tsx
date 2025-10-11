'use client';

import { useState, useCallback } from 'react';
// import { useDropzone } from 'react-dropzone';
// Removed Firebase imports for MVP
// Removed OrchestratorAgent import - moved to server action
import { AnalysisResult } from '@/types';

interface DocumentUploadProps {
  onAnalysisStart: () => void;
  onAnalysisComplete: (result: AnalysisResult) => void;
}

export default function DocumentUpload({ onAnalysisStart, onAnalysisComplete }: DocumentUploadProps) {
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setError('Please upload a PDF file');
      return;
    }

    try {
      setError(null);
      setUploadProgress(10);

      setUploadProgress(50);
      onAnalysisStart();

      // Create FormData to send file directly
      const formData = new FormData();
      formData.append('file', file);

      // Start analysis via API with file upload
      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        onAnalysisComplete(data.result);
      } else {
        throw new Error(data.error || 'Analysis failed');
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      setUploadProgress(0);
    }
  }, [onAnalysisStart, onAnalysisComplete]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onDrop([file]);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="border-2 border-dashed rounded-lg p-8 text-center border-gray-300 hover:border-gray-400">
        <input
          type="file"
          accept=".pdf"
          onChange={handleFileChange}
          className="hidden"
          id="file-upload"
        />
        <label htmlFor="file-upload" className="cursor-pointer">
        
        <div className="space-y-4">
          <div className="mx-auto w-12 h-12 text-gray-400">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
          </div>
          
          <div>
            <p className="text-lg font-medium text-gray-900">
              Upload M&A Agreement
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Click to select your PDF file
            </p>
            <p className="text-xs text-gray-400 mt-2">
              Supports PDF files up to 10MB
            </p>
          </div>
        </div>
        </label>
      </div>

      {uploadProgress > 0 && uploadProgress < 100 && (
        <div className="mt-4">
          <div className="bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <p className="text-sm text-gray-600 mt-2">Uploading... {uploadProgress}%</p>
        </div>
      )}

      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      <div className="mt-8 text-center">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          What we analyze:
        </h3>
        <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
          <div>• Indemnification clauses</div>
          <div>• Termination rights</div>
          <div>• Material adverse changes</div>
          <div>• Representations & warranties</div>
          <div>• Closing conditions</div>
          <div>• Breakup fees</div>
          <div>• Fiduciary duties</div>
          <div>• No-shop provisions</div>
        </div>
      </div>
    </div>
  );
}