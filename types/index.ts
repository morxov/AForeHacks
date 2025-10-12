export interface Document {
  id: string;
  filename: string;
  uploadedAt: Date;
  status: 'pending' | 'processing' | 'completed' | 'error';
  userId: string;
}

export interface Clause {
  id: string;
  type: ClauseType;
  content: string;
  section: string;
  riskLevel: RiskLevel;
  confidence: number;
  pageNumber?: number;
}

export type ClauseType = 
  | 'indemnification'
  | 'termination'
  | 'material_adverse_change'
  | 'representations_warranties'
  | 'closing_conditions'
  | 'breakup_fee'
  | 'fiduciary_duties'
  | 'no_shop'
  | 'financing'
  | 'regulatory_approvals';

export type RiskLevel = 'low' | 'medium' | 'high';

export interface RiskFlag {
  id: string;
  clauseId: string;
  type: RiskType;
  severity: RiskLevel;
  description: string;
  recommendation: string;
  relatedClauses?: string[];
}

export type RiskType =
  | 'missing_clause'
  | 'one_sided_terms'
  | 'inadequate_protection'
  | 'inconsistent_terms'
  | 'unusual_provision'
  | 'regulatory_risk';

export interface AnalysisResult {
  documentId: string;
  clauses: Clause[];
  riskFlags: RiskFlag[];
  summary: {
    totalClauses: number;
    riskDistribution: Record<RiskLevel, number>;
    keyFindings: string[];
    overallRisk: RiskLevel;
  };
  completedAt: Date;
  // New presentation fields
  presentationScript?: {
    title: string;
    slides: Array<{
      title: string;
      content: string[];
      speakerNotes: string;
      slideType: string;
    }>;
    totalDuration: string;
  };
  powerpointUrl?: string;
  audioUrl?: string;
}

export interface AgentState {
  currentStep: AgentStep;
  documentId: string;
  progress: number;
  data: Record<string, any>;
  errors: string[];
}

export type AgentStep = 
  | 'fetch'
  | 'extract'
  | 'evaluate'
  | 'cross_check'
  | 'report'
  | 'completed'
  | 'error';