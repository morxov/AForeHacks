import { NextRequest, NextResponse } from 'next/server';
import { generateStructuredContent } from '@/lib/gemini';
import { AnalysisResult, Clause, RiskFlag, RiskLevel } from '@/types';
import pdfParse from 'pdf-parse';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'PDF file is required' },
        { status: 400 }
      );
    }

    // Convert file to buffer and parse PDF
    const buffer = await file.arrayBuffer();
    const pdfData = await pdfParse(Buffer.from(buffer));
    
    // Generate unique document ID
    const documentId = `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Simple text processing
    const cleanedText = pdfData.text.replace(/\s+/g, ' ').trim();
    
    // Extract clauses using Gemini
    const clauses = await extractClauses(cleanedText, documentId);
    
    // Analyze risks
    const riskFlags = await analyzeRisks(clauses);
    
    // Generate summary
    const summary = generateSummary(clauses, riskFlags);

    const result: AnalysisResult = {
      documentId,
      clauses,
      riskFlags,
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
  
  // Simple rule-based checks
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

  // Check high-risk clauses
  for (const clause of clauses) {
    if (clause.riskLevel === 'high') {
      flags.push({
        id: `risk-${clause.id}`,
        clauseId: clause.id,
        type: 'unusual_provision',
        severity: 'high',
        description: `High-risk ${clause.type} clause detected`,
        recommendation: 'Review this clause carefully with legal counsel'
      });
    }
  }

  return flags;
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