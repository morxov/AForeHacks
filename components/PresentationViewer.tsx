import { AnalysisResult } from '@/types';
import UnifiedPresentationGenerator from './UnifiedPresentationGenerator';

interface PresentationViewerProps {
  result: AnalysisResult;
}

export default function PresentationViewer({ result }: PresentationViewerProps) {
  return <UnifiedPresentationGenerator analysisResult={result} />;
}