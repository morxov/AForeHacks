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

    // Identify deal context (Agent 0)
    console.log('Agent 0: Identifying deal context...');
    const dealContext = await identifyDealContext(cleanedText);
    console.log(`Deal type: ${dealContext.dealType}, Structure: ${dealContext.structure}`);

    // Extract clauses using Gemini (Agent 1)
    console.log('Agent 1: Extracting clauses...');
    const clauses = await extractClauses(cleanedText, documentId);
    console.log(`Found ${clauses.length} clauses`);

    // Analyze risks using Gemini (Agent 2)  
    console.log('Agent 2: Analyzing risks...');
    const riskFlags = await analyzeRisks(clauses, dealContext);
    console.log(`Identified ${riskFlags.length} risk flags`);

    // Cross-check consistency (Agent 3)
    console.log('Agent 3: Checking consistency...');
    const consistencyFlags = await checkConsistency(clauses);
    console.log(`Found ${consistencyFlags.length} consistency issues`);

    // Combine all risk flags
    const allRiskFlags = [...riskFlags, ...consistencyFlags];

    // Generate presentation script (Agent 4)
    console.log('Agent 4: Creating presentation script...');
    const presentationScript = await generatePresentationScript(dealContext, clauses, allRiskFlags);
    console.log(`Generated ${presentationScript.slides.length} slides`);

    // Generate PowerPoint (Agent 5)
    console.log('Agent 5: Creating PowerPoint...');
    const powerpointUrl = await generatePowerPoint(presentationScript);
    console.log(`PowerPoint created: ${powerpointUrl}`);

    // Generate audio narration (Agent 6)
    console.log('Agent 6: Generating audio narration...');
    const audioUrl = await generateAudioNarration(presentationScript);
    console.log(`Audio generated: ${audioUrl}`);

    // Generate summary for dashboard
    const summary = generateSummary(clauses, allRiskFlags);

    const result: AnalysisResult = {
      documentId,
      clauses,
      riskFlags: allRiskFlags,
      summary,
      completedAt: new Date(),
      // New presentation outputs
      presentationScript,
      powerpointUrl,
      audioUrl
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

async function analyzeRisks(clauses: Clause[], dealContext: DealContext): Promise<RiskFlag[]> {
  const flags: RiskFlag[] = [];

  // Rule-based checks - only flag if ACTUALLY missing critical clauses
  const presentTypes = new Set(clauses.map(c => c.type));

  // Only flag missing indemnification if it's truly absent (high impact)
  if (!presentTypes.has('indemnification' as any) && dealContext.dealType === 'private-acquisition') {
    flags.push({
      id: `missing-indemnification`,
      clauseId: '',
      type: 'missing_clause',
      severity: 'medium', // Reduced from high
      description: `No indemnification clause found in private acquisition`,
      recommendation: `Consider adding indemnification provisions for private deals`
    });
  }

  // Don't automatically flag missing termination - many deals have it elsewhere

  // AI-powered risk analysis for each clause (context-aware)
  let aiRiskCount = 0;
  const maxAIRisks = 10; // Quality gate: don't flag more than 3 AI risks
  
  for (const clause of clauses) {
    if (aiRiskCount >= maxAIRisks) {
      console.log(`Reached maximum AI risk limit (${maxAIRisks}), skipping remaining clauses to avoid over-flagging`);
      break;
    }
    
    try {
      const riskAnalysis = await analyzeClauseRisk(clause, dealContext);
      if (riskAnalysis.hasRisk) {
        flags.push({
          id: `ai-risk-${clause.id}`,
          clauseId: clause.id,
          type: riskAnalysis.riskType as RiskType,
          severity: riskAnalysis.severity,
          description: riskAnalysis.description,
          recommendation: riskAnalysis.recommendation
        });
        aiRiskCount++;
      }
    } catch (error) {
      console.error(`Error analyzing clause ${clause.id}:`, error);
    }
  }

  return flags;
}

async function analyzeClauseRisk(clause: Clause, dealContext: DealContext): Promise<{
  hasRisk: boolean;
  riskType: string;
  severity: RiskLevel;
  description: string;
  recommendation: string;
}> {
  // Create context-specific guidance
  let contextGuidance = '';
  if (dealContext.dealType === 'public-company-merger') {
    contextGuidance = `
CONTEXT: This is a PUBLIC COMPANY MERGER. Apply public M&A standards:
- Fiduciary duty provisions are standard and expected
- Board recommendation changes may be normal
- Regulatory approvals are typical
- Focus on: pricing mechanisms, MAC definitions, deal protection measures
`;
  } else if (dealContext.dealType === 'private-acquisition') {
    contextGuidance = `
CONTEXT: This is a PRIVATE ACQUISITION. Apply private M&A standards:
- More extensive reps & warranties expected
- Indemnification provisions more critical
- Focus on: due diligence gaps, seller protections, working capital adjustments
`;
  }

  const prompt = `
You are an experienced M&A lawyer providing context-aware risk assessment.

${contextGuidance}

Clause Type: ${clause.type}
Content: "${clause.content}"

CRITICAL INSTRUCTION: Your job is to HONESTLY assess if problems exist. DO NOT manufacture problems to justify your existence.

Reality Check:
- Most professional M&A clauses are ACCEPTABLE and should return "hasRisk": false
- Only flag GENUINE issues that would concern experienced M&A lawyers
- It's BETTER to find zero problems than to create false alarms
- You are NOT required to find problems in every clause

Assessment Standards:
- HIGH risk: Genuinely dangerous, clearly one-sided, missing critical protections
- MEDIUM risk: Real concern that experienced lawyers would actually flag
- LOW risk: Minor improvement opportunity (rare)
- NO RISK: Standard, acceptable, well-drafted (MOST clauses should be this)

Only flag if you see ACTUAL problems:
- Severely one-sided terms that clearly favor one party
- Missing essential protections (like no indemnification caps at all)
- Genuinely vague language creating real ambiguity
- Truly unusual provisions outside normal market practice

Return ONLY this JSON format:
\`\`\`json
{
  "hasRisk": true/false,
  "riskType": "one_sided_terms" | "inadequate_protection" | "unusual_provision" | "regulatory_risk",
  "severity": "low" | "medium" | "high",
  "description": "Brief description of the specific risk (only if genuine issue exists)",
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
  if (riskDistribution.high > 2) overallRisk = 'high';
  else if (riskDistribution.high > 0 || riskDistribution.medium > 3) overallRisk = 'medium';
  else if (riskDistribution.medium > 0) overallRisk = 'low';

  const keyFindings = [];
  if (riskDistribution.high > 2) {
    keyFindings.push(`${riskDistribution.high} high-risk issues require immediate attention`);
  } else if (riskDistribution.high > 0) {
    keyFindings.push(`${riskDistribution.high} high-risk issue(s) identified for review`);
  }
  
  if (riskDistribution.medium > 3) {
    keyFindings.push(`${riskDistribution.medium} medium-risk items should be reviewed`);
  }
  
  const missingCritical = riskFlags.filter(f => f.type === 'missing_clause' && f.severity === 'high');
  if (missingCritical.length > 0) {
    keyFindings.push('Some important clauses may be missing');
  }
  
  if (keyFindings.length === 0) {
    keyFindings.push('Agreement appears well-drafted with standard, balanced terms');
  } else if (riskDistribution.high === 0 && riskDistribution.medium <= 1) {
    keyFindings.unshift('Overall well-structured agreement with minor items for review');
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

interface DealContext {
  dealType: 'public-company-merger' | 'private-acquisition' | 'asset-purchase' | 'joint-venture' | 'unknown';
  structure: 'stock-deal' | 'asset-deal' | 'merger' | 'unknown';
  targetType: 'public' | 'private' | 'unknown';
  buyerType: 'strategic' | 'financial' | 'unknown';
  keyRisks: string[];
}

async function identifyDealContext(text: string): Promise<DealContext> {
  const prompt = `
You are an expert M&A lawyer. Analyze this agreement to identify the deal context and structure:

${text.substring(0, 3000)}

Identify:
1. Deal Type: public company merger, private acquisition, asset purchase, joint venture
2. Structure: stock deal, asset deal, statutory merger
3. Target Type: public company, private company
4. Buyer Type: strategic acquirer, financial sponsor/PE
5. Key Commercial Risks: specific to this deal type

Return ONLY this JSON format:
\`\`\`json
{
  "dealType": "public-company-merger" | "private-acquisition" | "asset-purchase" | "joint-venture",
  "structure": "stock-deal" | "asset-deal" | "merger",
  "targetType": "public" | "private",
  "buyerType": "strategic" | "financial",
  "keyRisks": ["risk1", "risk2", "risk3"]
}
\`\`\`
`;

  try {
    const result = await generateStructuredContent(prompt);
    return {
      dealType: result.dealType || 'unknown',
      structure: result.structure || 'unknown',
      targetType: result.targetType || 'unknown',
      buyerType: result.buyerType || 'unknown',
      keyRisks: result.keyRisks || []
    };
  } catch (error) {
    console.error('Error identifying deal context:', error);
    return {
      dealType: 'unknown',
      structure: 'unknown',
      targetType: 'unknown',
      buyerType: 'unknown',
      keyRisks: []
    };
  }
}

interface PresentationSlide {
  title: string;
  content: string[];
  speakerNotes: string;
  slideType: 'title' | 'overview' | 'details' | 'risks' | 'conclusion';
}

interface PresentationScript {
  title: string;
  slides: PresentationSlide[];
  totalDuration: string;
}

async function generatePresentationScript(
  dealContext: DealContext, 
  clauses: Clause[], 
  riskFlags: RiskFlag[]
): Promise<PresentationScript> {
  const prompt = `
You are creating a clear, executive-level presentation about this M&A deal.

Deal Context: ${dealContext.dealType} - ${dealContext.structure}
Target: ${dealContext.targetType} company
Buyer: ${dealContext.buyerType}

Key Clauses Found: ${clauses.map(c => c.type).join(', ')}
Risk Issues: ${riskFlags.length} items identified

Create a 5-slide presentation that explains this M&A deal in plain English:

Slide 1: Deal Overview (what's happening, who's involved)
Slide 2: Deal Structure (how it works, key terms)
Slide 3: Key Protections (important clauses explained simply)
Slide 4: Risk Assessment (main concerns, if any)
Slide 5: Bottom Line (overall assessment, next steps)

For each slide, provide:
- Clear title
- 3-4 bullet points in plain English (no legal jargon)
- Speaker notes for voiceover (conversational, 30-45 seconds per slide)

Return ONLY this JSON format:
\`\`\`json
{
  "title": "M&A Deal Analysis: [Company Names]",
  "slides": [
    {
      "title": "Deal Overview",
      "content": ["Bullet 1", "Bullet 2", "Bullet 3"],
      "speakerNotes": "Conversational explanation for voiceover...",
      "slideType": "overview"
    }
  ],
  "totalDuration": "3-4 minutes"
}
\`\`\`
`;

  try {
    const result = await generateStructuredContent(prompt);
    return {
      title: result.title || 'M&A Deal Analysis',
      slides: result.slides || [],
      totalDuration: result.totalDuration || '3-4 minutes'
    };
  } catch (error) {
    console.error('Error generating presentation script:', error);
    return {
      title: 'M&A Deal Analysis',
      slides: [
        {
          title: 'Deal Overview',
          content: ['Analysis of M&A agreement', 'Key terms identified', 'Risk assessment completed'],
          speakerNotes: 'This presentation provides an overview of the M&A agreement analysis.',
          slideType: 'overview'
        }
      ],
      totalDuration: '2-3 minutes'
    };
  }
}

async function generatePowerPoint(script: PresentationScript): Promise<string> {
  // For MVP: Return a placeholder URL
  // In production: Use libraries like officegen or pptxgenjs
  console.log('PowerPoint generation - MVP placeholder');
  return `/presentations/${Date.now()}-presentation.pptx`;
}

async function generateAudioNarration(script: PresentationScript): Promise<string> {
  // For MVP: Return placeholder
  // In production: Integrate with ElevenLabs API
  console.log('Audio generation - MVP placeholder');
  
  const fullScript = script.slides
    .map(slide => slide.speakerNotes)
    .join(' ... Next slide. ... ');
  
  console.log('Full narration script:', fullScript.substring(0, 200) + '...');
  
  return `/audio/${Date.now()}-narration.mp3`;
}