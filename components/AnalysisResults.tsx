'use client';

import { AnalysisResult, RiskLevel } from '@/types';
import RiskSummary from './RiskSummary';
import ClauseTable from './ClauseTable';
import RiskFlagsTable from './RiskFlagsTable';
import PresentationViewer from './PresentationViewer';

interface AnalysisResultsProps {
  result: AnalysisResult;
  onNewAnalysis: () => void;
}

export default function AnalysisResults({ result, onNewAnalysis }: AnalysisResultsProps) {
  const getRiskColor = (risk: RiskLevel) => {
    switch (risk) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
    }
  };

  const downloadReport = () => {
    const reportData = {
      documentId: result.documentId,
      analysisDate: result.completedAt,
      summary: result.summary,
      riskFlags: result.riskFlags.map(flag => ({
        type: flag.type,
        severity: flag.severity,
        description: flag.description,
        recommendation: flag.recommendation
      }))
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], {
      type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ma-analysis-${result.documentId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Analysis Complete</h2>
            <p className="text-sm text-gray-500 mt-1">
              Completed on {new Date(result.completedAt).toLocaleString()}
            </p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={downloadReport}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              Download Report
            </button>
            <button
              onClick={onNewAnalysis}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              New Analysis
            </button>
          </div>
        </div>

        {/* Overall Risk Badge */}
        <div className="mt-4">
          <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getRiskColor(result.summary.overallRisk)}`}>
            Overall Risk: {result.summary.overallRisk.toUpperCase()}
          </div>
        </div>
      </div>

      {/* AI-Generated Presentation */}
      <PresentationViewer result={result} />

      {/* Risk Summary */}
      <RiskSummary summary={result.summary} />

      {/* Key Findings */}
      {result.summary.keyFindings.length > 0 && (
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Key Findings</h3>
          <ul className="space-y-2">
            {result.summary.keyFindings.map((finding, index) => (
              <li key={index} className="flex items-start">
                <span className="flex-shrink-0 w-2 h-2 bg-blue-600 rounded-full mt-2 mr-3" />
                <span className="text-gray-700">{finding}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Risk Flags Table */}
      <RiskFlagsTable riskFlags={result.riskFlags} />

      {/* Clauses Table */}
      <ClauseTable clauses={result.clauses} />
    </div>
  );
}