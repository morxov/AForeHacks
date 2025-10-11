import { BaseAgent } from './base-agent';
import { AgentState, Clause, RiskFlag } from '@/types';

export class ConsistencyAgent extends BaseAgent {
  constructor(documentId: string) {
    super(documentId, 'cross_check');
  }

  async execute(): Promise<AgentState> {
    try {
      const clauses = this.getData('clauses') as Clause[];
      const existingFlags = this.getData('riskFlags') as RiskFlag[];
      
      if (!clauses) {
        this.addError('No clauses data available');
        return this.getState();
      }

      this.updateProgress(20);

      const consistencyFlags: RiskFlag[] = [];

      // Check termination vs notice period consistency
      const terminationConsistency = this.checkTerminationConsistency(clauses);
      consistencyFlags.push(...terminationConsistency);

      this.updateProgress(50);

      // Check closing conditions vs representations consistency
      const closingConsistency = this.checkClosingConditionsConsistency(clauses);
      consistencyFlags.push(...closingConsistency);

      this.updateProgress(80);

      // Check indemnification vs representations consistency
      const indemnificationConsistency = this.checkIndemnificationConsistency(clauses);
      consistencyFlags.push(...indemnificationConsistency);

      // Combine with existing flags
      const allFlags = [...existingFlags, ...consistencyFlags];
      this.setData('riskFlags', allFlags);
      this.setData('consistencyFlags', consistencyFlags);

      this.updateProgress(100);
      this.state.currentStep = 'report';

      return this.getState();

    } catch (error) {
      this.addError(`Consistency check error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return this.getState();
    }
  }

  private checkTerminationConsistency(clauses: Clause[]): RiskFlag[] {
    const flags: RiskFlag[] = [];
    const terminationClauses = clauses.filter(c => c.type === 'termination');
    
    // Look for inconsistent notice periods
    const noticePeriods: number[] = [];
    
    for (const clause of terminationClauses) {
      const matches = clause.content.match(/(\d+)\s*days?\s*notice/gi);
      if (matches) {
        matches.forEach(match => {
          const days = parseInt(match.match(/\d+/)?.[0] || '0');
          noticePeriods.push(days);
        });
      }
    }

    if (noticePeriods.length > 1) {
      const uniquePeriods = [...new Set(noticePeriods)];
      if (uniquePeriods.length > 1) {
        flags.push({
          id: `consistency-notice-periods`,
          clauseId: terminationClauses[0]?.id || '',
          type: 'inconsistent_terms',
          severity: 'medium',
          description: `Inconsistent notice periods found: ${uniquePeriods.join(', ')} days`,
          recommendation: 'Standardize notice periods across all termination clauses',
          relatedClauses: terminationClauses.map(c => c.id)
        });
      }
    }

    return flags;
  }

  private checkClosingConditionsConsistency(clauses: Clause[]): RiskFlag[] {
    const flags: RiskFlag[] = [];
    const closingClauses = clauses.filter(c => c.type === 'closing_conditions');
    const repsClauses = clauses.filter(c => c.type === 'representations_warranties');

    // Check if closing conditions reference representations that don't exist
    for (const closingClause of closingClauses) {
      const referencedReps = this.extractReferencedRepresentations(closingClause.content);
      const availableReps = this.extractAvailableRepresentations(repsClauses);

      const missingReps = referencedReps.filter(ref => !availableReps.includes(ref));
      
      if (missingReps.length > 0) {
        flags.push({
          id: `consistency-missing-reps-${closingClause.id}`,
          clauseId: closingClause.id,
          type: 'inconsistent_terms',
          severity: 'high',
          description: `Closing conditions reference missing representations: ${missingReps.join(', ')}`,
          recommendation: 'Add missing representations or remove references from closing conditions',
          relatedClauses: [...repsClauses.map(c => c.id), closingClause.id]
        });
      }
    }

    return flags;
  }

  private checkIndemnificationConsistency(clauses: Clause[]): RiskFlag[] {
    const flags: RiskFlag[] = [];
    const indemnificationClauses = clauses.filter(c => c.type === 'indemnification');
    const repsClauses = clauses.filter(c => c.type === 'representations_warranties');

    // Check if indemnification scope matches representations
    for (const indemnClause of indemnificationClauses) {
      if (indemnClause.content.toLowerCase().includes('representations and warranties')) {
        const indemnScope = this.extractIndemnificationScope(indemnClause.content);
        const repsScope = this.extractRepresentationsScope(repsClauses);

        // Simple check for major discrepancies
        if (indemnScope.length > 0 && repsScope.length > 0) {
          const coverage = indemnScope.filter(scope => 
            repsScope.some(rep => rep.toLowerCase().includes(scope.toLowerCase()))
          );

          if (coverage.length < indemnScope.length * 0.7) { // Less than 70% coverage
            flags.push({
              id: `consistency-indemn-reps-${indemnClause.id}`,
              clauseId: indemnClause.id,
              type: 'inconsistent_terms',
              severity: 'medium',
              description: 'Indemnification scope may not fully align with representations and warranties',
              recommendation: 'Review indemnification coverage against representations scope',
              relatedClauses: [...repsClauses.map(c => c.id), indemnClause.id]
            });
          }
        }
      }
    }

    return flags;
  }

  private extractReferencedRepresentations(content: string): string[] {
    const patterns = [
      /section\s+(\d+(?:\.\d+)*)/gi,
      /article\s+(\d+(?:\.\d+)*)/gi,
      /paragraph\s+\(([a-z])\)/gi
    ];

    const references: string[] = [];
    patterns.forEach(pattern => {
      const matches = content.match(pattern);
      if (matches) {
        references.push(...matches);
      }
    });

    return references;
  }

  private extractAvailableRepresentations(clauses: Clause[]): string[] {
    const representations: string[] = [];
    
    clauses.forEach(clause => {
      // Extract section/article numbers from representations
      const sectionMatches = clause.content.match(/section\s+(\d+(?:\.\d+)*)/gi);
      if (sectionMatches) {
        representations.push(...sectionMatches);
      }
    });

    return representations;
  }

  private extractIndemnificationScope(content: string): string[] {
    const scopeKeywords = [
      'breach of representations',
      'breach of warranties',
      'breach of covenants',
      'tax matters',
      'environmental',
      'employment',
      'intellectual property'
    ];

    return scopeKeywords.filter(keyword => 
      content.toLowerCase().includes(keyword.toLowerCase())
    );
  }

  private extractRepresentationsScope(clauses: Clause[]): string[] {
    const scope: string[] = [];
    
    clauses.forEach(clause => {
      const content = clause.content.toLowerCase();
      if (content.includes('tax')) scope.push('tax matters');
      if (content.includes('environmental')) scope.push('environmental');
      if (content.includes('employment')) scope.push('employment');
      if (content.includes('intellectual property')) scope.push('intellectual property');
    });

    return scope;
  }

  setState(newState: AgentState): void {
    this.state = { ...newState };
  }
}