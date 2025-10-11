'use client';

import { useState } from 'react';
import DocumentUpload from '@/components/DocumentUpload';
import AnalysisResults from '@/components/AnalysisResults';
import { AnalysisResult } from '@/types';

export default function Home() {
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleAnalysisComplete = (result: AnalysisResult) => {
    setAnalysisResult(result);
    setIsAnalyzing(false);
  };

  const handleAnalysisStart = () => {
    setIsAnalyzing(true);
    setAnalysisResult(null);
  };

  return (
    <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
      <div className="px-4 py-6 sm:px-0">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            M&A Agreement Analysis
          </h2>
          <p className="mt-3 max-w-2xl mx-auto text-xl text-gray-500 sm:mt-4">
            Upload your M&A documents and get instant risk analysis with AI-powered clause detection
          </p>
        </div>

        {!analysisResult && !isAnalyzing && (
          <DocumentUpload 
            onAnalysisStart={handleAnalysisStart}
            onAnalysisComplete={handleAnalysisComplete}
          />
        )}

        {isAnalyzing && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-lg text-gray-600">Analyzing your M&A agreement...</p>
            <p className="text-sm text-gray-500">This may take 30-60 seconds</p>
          </div>
        )}

        {analysisResult && (
          <AnalysisResults 
            result={analysisResult}
            onNewAnalysis={() => {
              setAnalysisResult(null);
              setIsAnalyzing(false);
            }}
          />
        )}
      </div>
    </div>
  );
}