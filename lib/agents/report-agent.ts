import { BaseAgent } from './base-agent';
import { AgentState, Clause, RiskFlag, AnalysisResult, RiskLevel } from '@/types';
import { db } from '@/lib/firebase';
import { doc, setDoc } from 'firebase/firestore';

export class ReportAgent extends BaseAgent {
  constructor(documentId: string) {
    super(documentId, 'report');
  }

  async execute(): Promise<AgentState> {
    try {
      const clauses = this.getData('clauses') as Clause[];
      const riskFlags = this.getData('riskFlags') as RiskFlag[];
      
      if (!clauses || !riskFlags) {
        this.addError('Missing required data for report generation');
        return this.getState();
      }

      this.updateProgress(20);

      // Generate analysis summary
      const summary = this.generateSummary(clauses, riskFlags);
      
      this.updateProgress(50);

      // Create structured analysis result
      const analysisResult: AnalysisResult = {
        documentId: this.state.documentId,
        clauses,
        riskFlags,
        summary,
        completedAt: new Date()
      };

      this.updateProgress(80);

      // Save to Firebase
      await this.saveAnalysisResult(analysisResult);

      this.setData('analysisResult', analysisResult);
      this.updateProgress(100);
      this.state.currentStep = 'completed';

      return this.getState();

    } catch (error) {
      this.addError(`Report generation error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return this.getState();
    }
  }

  private generateSummary(clauses: Clause[], riskFlags: RiskFlag[]) {
    // Calculate risk distribution
    const riskDistribution: Record<RiskLevel, number> = {
      low: riskFlags.filter(f => f.severity === 'low').length,
      medium: riskFlags.filter(f => f.severity === 'medium').length,
      high: riskFlags.filter(f => f.severity === 'high').length
    };

    // Determine overall risk level
    let overallRisk: RiskLevel = 'low';
    if (riskDistribution.high > 0) {
      overallRisk = 'high';
    } else if (riskDistribution.medium > 2) {
      overallRisk = 'high';
    } else if (riskDistribution.medium > 0) {
      overallRisk = 'medium';
    }

    // Generate key findings
    const keyFindings = this.generateKeyFindings(riskFlags);

    return {
      totalClauses: clauses.length,
      riskDistribution,
      keyFindings,
      overallRisk
    };
  }

  private generateKeyFindings(riskFlags: RiskFlag[]): string[] {
    const findings: string[] = [];

    // Group flags by type
    const flagsByType = riskFlags.reduce((acc, flag) => {
      if (!acc[flag.type]) acc[flag.type] = [];
      acc[flag.type].push(flag);
      return acc;
    }, {} as Record<string, RiskFlag[]>);

    // Generate findings for each type
    Object.entries(flagsByType).forEach(([type, flags]) => {
      const highRiskFlags = flags.filter(f => f.severity === 'high');
      
      switch (type) {
        case 'missing_clause':
          if (flags.length > 0) {
            findings.push(`${flags.length} critical clauses are missing from the agreement`);
          }
          break;
        case 'one_sided_terms':
          if (highRiskFlags.length > 0) {
            findings.push(`${highRiskFlags.length} clauses contain terms that heavily favor one party`);
          }
          break;
        case 'inadequate_protection':
          if (flags.length > 0) {
            findings.push(`${flags.length} clauses lack adequate protection mechanisms`);
          }
          break;
        case 'inconsistent_terms':
          if (flags.length > 0) {
            findings.push(`${flags.length} inconsistencies found between related clauses`);
          }
          break;
        case 'unusual_provision':
          if (flags.length > 0) {
            findings.push(`${flags.length} unusual or non-standard provisions identified`);
          }
          break;
        case 'regulatory_risk':
          if (flags.length > 0) {
            findings.push(`${flags.length} potential regulatory compliance issues detected`);
          }
          break;
      }
    });

    // Add overall assessment
    const totalHighRisk = riskFlags.filter(f => f.severity === 'high').length;
    if (totalHighRisk > 3) {
      findings.unshift('This agreement contains multiple high-risk provisions requiring immediate attention');
    } else if (totalHighRisk > 0) {
      findings.unshift(`${totalHighRisk} high-risk issues require careful review`);
    }

    return findings.slice(0, 5); // Limit to top 5 findings
  }

  private async saveAnalysisResult(result: AnalysisResult): Promise<void> {
    try {
      const docRef = doc(db, 'analyses', result.documentId);
      await setDoc(docRef, {
        ...result,
        completedAt: result.completedAt.toISOString()
      });
    } catch (error) {
      console.error('Error saving analysis result:', error);
      throw error;
    }
  }

  setState(newState: AgentState): void {
    this.state = { ...newState };
  }
}