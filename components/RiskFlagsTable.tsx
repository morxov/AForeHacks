import { RiskFlag, RiskLevel } from '@/types';

interface RiskFlagsTableProps {
  riskFlags: RiskFlag[];
}

export default function RiskFlagsTable({ riskFlags }: RiskFlagsTableProps) {
  const getRiskBadge = (risk: RiskLevel) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    switch (risk) {
      case 'high':
        return `${baseClasses} bg-red-100 text-red-800`;
      case 'medium':
        return `${baseClasses} bg-yellow-100 text-yellow-800`;
      case 'low':
        return `${baseClasses} bg-green-100 text-green-800`;
    }
  };

  const formatRiskType = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const sortedFlags = [...riskFlags].sort((a, b) => {
    const severityOrder = { high: 3, medium: 2, low: 1 };
    return severityOrder[b.severity] - severityOrder[a.severity];
  });

  if (riskFlags.length === 0) {
    return (
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Risk Analysis</h3>
        <div className="text-center py-8">
          <div className="text-green-600 text-4xl mb-2">✓</div>
          <p className="text-lg text-gray-900">No significant risks detected</p>
          <p className="text-sm text-gray-500">This agreement appears to have standard, balanced terms</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white shadow rounded-lg overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">Risk Flags</h3>
        <p className="text-sm text-gray-500 mt-1">
          {riskFlags.length} potential issues identified
        </p>
      </div>
      
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Severity
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Description
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Recommendation
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sortedFlags.map((flag) => (
              <tr key={flag.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={getRiskBadge(flag.severity)}>
                    {flag.severity}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  {formatRiskType(flag.type)}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900 max-w-md">
                  {flag.description}
                </td>
                <td className="px-6 py-4 text-sm text-gray-500 max-w-md">
                  {flag.recommendation}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}