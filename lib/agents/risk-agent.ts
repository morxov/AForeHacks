import { BaseAgent } from './base-agent';
import { AgentState, Clause, RiskFlag, RiskLevel, RiskType } from '@/types';
import { generateStructuredContent } from '@/lib/gemini';

export class RiskAgent extends BaseAgent {
  constructor(documentId: string) {
    super(documentId, 'evaluate');
  }

  async execute(): Promise<AgentState> {
    try {
      const clauses = this.getData('clauses') as Clause[];
      if (!clauses) {
        this.addError('No clauses data available');
        return this.getState();
      }

      this.updateProgress(10);

      const riskFlags: RiskFlag[] = [];

      // Rule-based risk detection
      const ruleBasedFlags = this.detectRuleBasedRisks(clauses);
      riskFlags.push(...ruleBasedFlags);

      this.updateProgress(40);

      // LLM-based risk analysis
      const llmFlags = await this.detectLLMBasedRisks(clauses);
      riskFlags.push(...llmFlags);

      this.updateProgress(80);

      // Check for missing critical clauses
      const missingClauseFlags = this.detectMissingClauses(clauses);
      riskFlags.push(...missingClauseFlags);

      this.setData('riskFlags', riskFlags);
      this.updateProgress(100);
      this.state.currentStep = 'cross_check';

      return this.getState();

    } catch (error) {
      this.addError(`Risk analysis error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return this.getState();
    }
  }

  private detectRuleBasedRisks(clauses: Clause[]): RiskFlag[] {
    const flags: RiskFlag[] = [];

    // Check for one-sided termination rights
    const terminationClauses = clauses.filter(c => c.type === 'termination');
    for (const clause of terminationClauses) {
      if (this.isOneSidedTermination(clause.content)) {
        flags.push({
          id: `risk-${clause.id}-onesided`,
          clauseId: clause.id,
          type: 'one_sided_terms',
          severity: 'high',
          description: 'Termination clause appears to favor one party',
          recommendation: 'Review termination rights for balance between parties'
        });
      }
    }

    // Check indemnification caps
    const indemnificationClauses = clauses.filter(c => c.type === 'indemnification');
    for (const clause of indemnificationClauses) {
      if (!this.hasIndemnificationCap(clause.content)) {
        flags.push({
          id: `risk-${clause.id}-nocap`,
          clauseId: clause.id,
          type: 'inadequate_protection',
          severity: 'medium',
          description: 'Indemnification clause lacks liability cap',
          recommendation: 'Consider adding liability caps to limit exposure'
        });
      }
    }

    return flags;
  }

  private async detectLLMBasedRisks(clauses: Clause[]): Promise<RiskFlag[]> {
    const flags: RiskFlag[] = [];

    for (const clause of clauses) {
      const prompt = `
Analyze this M&A clause for potential risks:

Clause Type: ${clause.type}
Content: ${clause.content}

Identify any red flags such as:
- Unusual or non-standard provisions
- Terms that heavily favor one party
- Vague or ambiguous language
- Missing standard protections
- Regulatory compliance issues

Rate the overall risk level (low/medium/high) and provide specific recommendations.

Return ONLY a valid JSON object in this format:
\`\`\`json
{
  "riskLevel": "medium",
  "issues": ["Issue 1", "Issue 2"],
  "recommendations": ["Recommendation 1", "Recommendation 2"]
}
\`\`\`
`;

      try {
        const analysis = await generateStructuredContent(prompt);
        
        if (analysis.issues && analysis.issues.length > 0) {
          for (let i = 0; i < analysis.issues.length; i++) {
            flags.push({
              id: `risk-${clause.id}-gemini-${i}`,
              clauseId: clause.id,
              type: 'unusual_provision',
              severity: analysis.riskLevel as RiskLevel,
              description: analysis.issues[i],
              recommendation: analysis.recommendations[i] || 'Review clause for potential issues'
            });
          }
        }

      } catch (error) {
        console.error(`Error analyzing clause ${clause.id}:`, error);
      }
    }

    return flags;
  }

  private detectMissingClauses(clauses: Clause[]): RiskFlag[] {
    const flags: RiskFlag[] = [];
    const presentTypes = new Set(clauses.map(c => c.type));
    
    const criticalClauses = [
      'indemnification',
      'termination',
      'material_adverse_change',
      'representations_warranties',
      'closing_conditions'
    ];

    for (const requiredType of criticalClauses) {
      if (!presentTypes.has(requiredType as any)) {
        flags.push({
          id: `missing-${requiredType}`,
          clauseId: '',
          type: 'missing_clause',
          severity: 'high',
          description: `Missing critical ${requiredType.replace('_', ' ')} clause`,
          recommendation: `Add standard ${requiredType.replace('_', ' ')} provisions`
        });
      }
    }

    return flags;
  }

  private isOneSidedTermination(content: string): boolean {
    const buyerTerms = ['buyer may terminate', 'purchaser may terminate'];
    const sellerTerms = ['seller may terminate', 'company may terminate'];
    
    const hasBuyerRights = buyerTerms.some(term => 
      content.toLowerCase().includes(term)
    );
    const hasSellerRights = sellerTerms.some(term => 
      content.toLowerCase().includes(term)
    );

    return hasBuyerRights !== hasSellerRights; // One-sided if only one party has rights
  }

  private hasIndemnificationCap(content: string): boolean {
    const capPatterns = [
      /cap of \$[\d,]+/i,
      /limited to \$[\d,]+/i,
      /not exceed \$[\d,]+/i,
      /maximum.*\$[\d,]+/i
    ];

    return capPatterns.some(pattern => pattern.test(content));
  }

  setState(newState: AgentState): void {
    this.state = { ...newState };
  }
}