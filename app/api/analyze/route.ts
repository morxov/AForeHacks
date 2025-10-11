import { NextRequest, NextResponse } from 'next/server';
import { generateStructuredContent } from '@/lib/gemini';
import { AnalysisResult, Clause, RiskFlag, RiskLevel, RiskType } from '@/types';
// Dynamic import for pdf-parse

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'File is required' },
        { status: 400 }
      );
    }

    // Generate unique document ID
    const documentId = `doc-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;

    // For MVP: Use mock M&A text for demo purposes
    const cleanedText = `
MERGER AGREEMENT

ARTICLE I - DEFINITIONS
This Agreement contains the following definitions for key terms.

ARTICLE II - INDEMNIFICATION
The Company shall indemnify and hold harmless the Buyer from and against any and all losses, damages, liabilities, costs and expenses arising out of or resulting from any breach of the representations, warranties, covenants or agreements of the Company contained herein. The indemnification obligations shall survive closing for a period of 18 months.

ARTICLE III - TERMINATION
Either party may terminate this Agreement upon written notice if: (a) the other party materially breaches this Agreement and fails to cure such breach within thirty (30) days after written notice; or (b) the Closing has not occurred by December 31, 2024.

ARTICLE IV - MATERIAL ADVERSE CHANGE
A "Material Adverse Change" means any change, event, occurrence or state of facts that, individually or in the aggregate, has had or would reasonably be expected to have a material adverse effect on the business, operations, properties, assets, liabilities, financial condition or results of operations of the Company.

ARTICLE V - REPRESENTATIONS AND WARRANTIES
The Company represents and warrants that: (i) it has full corporate power and authority to execute this Agreement; (ii) all financial statements provided are true and accurate; and (iii) there are no pending or threatened legal proceedings against the Company.

ARTICLE VI - CLOSING CONDITIONS
The obligations of Buyer to consummate the transactions contemplated hereby are subject to satisfaction of the following conditions: (a) receipt of all required regulatory approvals; (b) completion of satisfactory due diligence; and (c) no Material Adverse Change shall have occurred.
    `.trim();

    console.log('Starting agentic analysis with Gemini...');

    // Extract clauses using Gemini (Agent 1)
    console.log('Agent 1: Extracting clauses...');
    const clauses = await extractClauses(cleanedText, documentId);
    console.log(`Found ${clauses.length} clauses`);

    // Analyze risks using Gemini (Agent 2)  
    console.log('Agent 2: Analyzing risks...');
    const riskFlags = await analyzeRisks(clauses);
    console.log(`Identified ${riskFlags.length} risk flags`);

    // Cross-check consistency (Agent 3)
    console.log('Agent 3: Checking consistency...');
    const consistencyFlags = await checkConsistency(clauses);
    console.log(`Found ${consistencyFlags.length} consistency issues`);

    // Combine all risk flags
    const allRiskFlags = [...riskFlags, ...consistencyFlags];

    // Generate summary (Agent 4)
    console.log('Agent 4: Generating summary...');
    const summary = generateSummary(clauses, allRiskFlags);

    const result: AnalysisResult = {
      documentId,
      clauses,
      riskFlags: allRiskFlags,
      summary,
      completedAt: new Date()
    };

    return NextResponse.json({
      success: true,
      result
    });

  } catch (error) {
    console.error('Analysis API error:', error);
    return NextResponse.json(
      {
        error: 'Analysis failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

async function extractClauses(text: string, documentId: string): Promise<Clause[]> {
  const prompt = `
Analyze this M&A document text and extract key clauses:

${text.substring(0, 4000)} // Limit text for API

Identify clauses of these types:
- indemnification
- termination  
- material_adverse_change
- representations_warranties
- closing_conditions
- breakup_fee

Return ONLY a JSON array:
\`\`\`json
[
  {
    "type": "indemnification",
    "text": "exact clause text",
    "confidence": 0.9,
    "riskLevel": "medium"
  }
]
\`\`\`
`;

  try {
    const result = await generateStructuredContent(prompt);

    if (!Array.isArray(result)) return [];

    return result.map((clause: any, index: number) => ({
      id: `${documentId}-clause-${index}`,
      type: clause.type,
      content: clause.text || clause.content || '',
      section: 'general',
      riskLevel: clause.riskLevel || 'low',
      confidence: clause.confidence || 0.5,
    }));
  } catch (error) {
    console.error('Error extracting clauses:', error);
    return [];
  }
}

async function analyzeRisks(clauses: Clause[]): Promise<RiskFlag[]> {
  const flags: RiskFlag[] = [];

  // Rule-based checks for missing clauses
  const criticalTypes = ['indemnification', 'termination', 'material_adverse_change'];
  const presentTypes = new Set(clauses.map(c => c.type));

  for (const type of criticalTypes) {
    if (!presentTypes.has(type as any)) {
      flags.push({
        id: `missing-${type}`,
        clauseId: '',
        type: 'missing_clause',
        severity: 'high',
        description: `Missing critical ${type.replace('_', ' ')} clause`,
        recommendation: `Add standard ${type.replace('_', ' ')} provisions`
      });
    }
  }

  // AI-powered risk analysis for each clause
  for (const clause of clauses) {
    try {
      const riskAnalysis = await analyzeClauseRisk(clause);
      if (riskAnalysis.hasRisk) {
        flags.push({
          id: `ai-risk-${clause.id}`,
          clauseId: clause.id,
          type: riskAnalysis.riskType as RiskType,
          severity: riskAnalysis.severity,
          description: riskAnalysis.description,
          recommendation: riskAnalysis.recommendation
        });
      }
    } catch (error) {
      console.error(`Error analyzing clause ${clause.id}:`, error);
    }
  }

  return flags;
}

async function analyzeClauseRisk(clause: Clause): Promise<{
  hasRisk: boolean;
  riskType: string;
  severity: RiskLevel;
  description: string;
  recommendation: string;
}> {
  const prompt = `
You are an expert M&A lawyer. Analyze this clause for potential risks:

Clause Type: ${clause.type}
Content: "${clause.content}"

Look for these red flags:
- One-sided terms favoring one party
- Missing liability caps or limitations
- Vague or ambiguous language
- Unusual or non-standard provisions
- Inadequate protections
- Regulatory compliance issues

Return ONLY this JSON format:
\`\`\`json
{
  "hasRisk": true/false,
  "riskType": "one_sided_terms" | "inadequate_protection" | "unusual_provision" | "regulatory_risk",
  "severity": "low" | "medium" | "high",
  "description": "Brief description of the specific risk",
  "recommendation": "Specific actionable recommendation"
}
\`\`\`
`;

  try {
    const result = await generateStructuredContent(prompt);
    return {
      hasRisk: result.hasRisk || false,
      riskType: (result.riskType as RiskType) || 'unusual_provision',
      severity: (result.severity as RiskLevel) || 'low',
      description: result.description || 'Potential issue detected',
      recommendation: result.recommendation || 'Review with legal counsel'
    };
  } catch (error) {
    console.error('Error in AI risk analysis:', error);
    return {
      hasRisk: false,
      riskType: 'unusual_provision' as RiskType,
      severity: 'low' as RiskLevel,
      description: 'Analysis failed',
      recommendation: 'Manual review recommended'
    };
  }
}

function generateSummary(clauses: Clause[], riskFlags: RiskFlag[]) {
  const riskDistribution = {
    low: riskFlags.filter(f => f.severity === 'low').length,
    medium: riskFlags.filter(f => f.severity === 'medium').length,
    high: riskFlags.filter(f => f.severity === 'high').length
  };

  let overallRisk: RiskLevel = 'low';
  if (riskDistribution.high > 0) overallRisk = 'high';
  else if (riskDistribution.medium > 2) overallRisk = 'high';
  else if (riskDistribution.medium > 0) overallRisk = 'medium';

  const keyFindings = [];
  if (riskDistribution.high > 0) {
    keyFindings.push(`${riskDistribution.high} high-risk issues require immediate attention`);
  }
  if (riskFlags.some(f => f.type === 'missing_clause')) {
    keyFindings.push('Critical clauses are missing from the agreement');
  }

  return {
    totalClauses: clauses.length,
    riskDistribution,
    keyFindings,
    overallRisk
  };
}

async function checkConsistency(clauses: Clause[]): Promise<RiskFlag[]> {
  const flags: RiskFlag[] = [];

  // Find termination and indemnification clauses for consistency check
  const terminationClauses = clauses.filter(c => c.type === 'termination');
  const indemnificationClauses = clauses.filter(c => c.type === 'indemnification');

  if (terminationClauses.length > 0 && indemnificationClauses.length > 0) {
    try {
      const consistencyCheck = await analyzeConsistency(terminationClauses, indemnificationClauses);
      if (consistencyCheck.hasInconsistency) {
        flags.push({
          id: `consistency-${Date.now()}`,
          clauseId: '',
          type: 'inconsistent_terms',
          severity: consistencyCheck.severity,
          description: consistencyCheck.description,
          recommendation: consistencyCheck.recommendation,
          relatedClauses: [...terminationClauses.map(c => c.id), ...indemnificationClauses.map(c => c.id)]
        });
      }
    } catch (error) {
      console.error('Error in consistency analysis:', error);
    }
  }

  return flags;
}

async function analyzeConsistency(terminationClauses: Clause[], indemnificationClauses: Clause[]): Promise<{
  hasInconsistency: boolean;
  severity: RiskLevel;
  description: string;
  recommendation: string;
}> {
  const prompt = `
You are an expert M&A lawyer. Check for inconsistencies between these clauses:

TERMINATION CLAUSES:
${terminationClauses.map(c => `- ${c.content}`).join('\n')}

INDEMNIFICATION CLAUSES:
${indemnificationClauses.map(c => `- ${c.content}`).join('\n')}

Look for inconsistencies such as:
- Conflicting notice periods
- Mismatched survival periods
- Inconsistent termination rights vs indemnification scope
- Different liability caps or limitations

Return ONLY this JSON format:
\`\`\`json
{
  "hasInconsistency": true/false,
  "severity": "low" | "medium" | "high",
  "description": "Specific inconsistency found",
  "recommendation": "How to resolve the inconsistency"
}
\`\`\`
`;

  try {
    const result = await generateStructuredContent(prompt);
    return {
      hasInconsistency: result.hasInconsistency || false,
      severity: result.severity || 'low',
      description: result.description || 'No inconsistencies detected',
      recommendation: result.recommendation || 'No action needed'
    };
  } catch (error) {
    console.error('Error in consistency analysis:', error);
    return {
      hasInconsistency: false,
      severity: 'low',
      description: 'Consistency analysis failed',
      recommendation: 'Manual review recommended'
    };
  }
}