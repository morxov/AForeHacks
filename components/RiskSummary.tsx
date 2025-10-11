import { AnalysisResult } from '@/types';

interface RiskSummaryProps {
  summary: AnalysisResult['summary'];
}

export default function RiskSummary({ summary }: RiskSummaryProps) {
  const total = summary.riskDistribution.high + summary.riskDistribution.medium + summary.riskDistribution.low;

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Risk Distribution</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-gray-900">{summary.totalClauses}</div>
          <div className="text-sm text-gray-500">Total Clauses</div>
        </div>
        
        <div className="text-center">
          <div className="text-2xl font-bold text-red-600">{summary.riskDistribution.high}</div>
          <div className="text-sm text-gray-500">High Risk</div>
        </div>
        
        <div className="text-center">
          <div className="text-2xl font-bold text-yellow-600">{summary.riskDistribution.medium}</div>
          <div className="text-sm text-gray-500">Medium Risk</div>
        </div>
        
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600">{summary.riskDistribution.low}</div>
          <div className="text-sm text-gray-500">Low Risk</div>
        </div>
      </div>

      {total > 0 && (
        <div className="mt-6">
          <div className="flex rounded-full overflow-hidden h-3 bg-gray-200">
            {summary.riskDistribution.high > 0 && (
              <div 
                className="bg-red-500"
                style={{ width: `${(summary.riskDistribution.high / total) * 100}%` }}
              />
            )}
            {summary.riskDistribution.medium > 0 && (
              <div 
                className="bg-yellow-500"
                style={{ width: `${(summary.riskDistribution.medium / total) * 100}%` }}
              />
            )}
            {summary.riskDistribution.low > 0 && (
              <div 
                className="bg-green-500"
                style={{ width: `${(summary.riskDistribution.low / total) * 100}%` }}
              />
            )}
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-2">
            <span>High Risk</span>
            <span>Medium Risk</span>
            <span>Low Risk</span>
          </div>
        </div>
      )}
    </div>
  );
}