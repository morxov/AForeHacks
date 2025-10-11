import { BaseAgent } from './base-agent';
import { AgentState, Clause, ClauseType } from '@/types';
import { generateStructuredContent } from '@/lib/gemini';

export class ClauseAgent extends BaseAgent {
    constructor(documentId: string) {
        super(documentId, 'extract');
    }

    async execute(): Promise<AgentState> {
        try {
            const document = this.getData('document');
            if (!document) {
                this.addError('No document data available');
                return this.getState();
            }

            this.updateProgress(10);

            const clauses: Clause[] = [];
            const sections = document.sections;

            // Process each section to extract clauses
            const sectionEntries = Object.keys(sections).map(key => [key, sections[key]]);
            for (let i = 0; i < sectionEntries.length; i++) {
                const [sectionName, content] = sectionEntries[i];
                this.updateProgress(10 + (i / sectionEntries.length) * 80);

                const sectionClauses = await this.extractClausesFromSection(sectionName, content as string);
                clauses.push(...sectionClauses);
            }

            this.setData('clauses', clauses);
            this.updateProgress(100);
            this.state.currentStep = 'evaluate';

            return this.getState();

        } catch (error) {
            this.addError(`Clause extraction error: ${error instanceof Error ? error.message : 'Unknown error'}`);
            return this.getState();
        }
    }

    private async extractClausesFromSection(sectionName: string, content: string): Promise<Clause[]> {
        const prompt = `
Analyze the following M&A document section and extract key clauses. 

Section: ${sectionName}
Content: ${content}

Identify and extract clauses of these types:
- indemnification
- termination
- material_adverse_change
- representations_warranties
- closing_conditions
- breakup_fee
- fiduciary_duties
- no_shop
- financing
- regulatory_approvals

For each clause found, provide:
1. The clause type (from the list above)
2. The exact text of the clause
3. A confidence score (0-1)
4. Initial risk assessment (low/medium/high)

Return ONLY a valid JSON array in this format:
\`\`\`json
[
  {
    "type": "indemnification",
    "text": "exact clause text here",
    "confidence": 0.9,
    "riskLevel": "medium"
  }
]
\`\`\`
`;

        try {
            const parsedClauses = await generateStructuredContent(prompt);

            if (!Array.isArray(parsedClauses)) {
                console.error(`Invalid response format for ${sectionName}`);
                return [];
            }

            return parsedClauses.map((clause: any, index: number) => ({
                id: `${this.state.documentId}-${sectionName}-${index}`,
                type: clause.type as ClauseType,
                content: clause.text,
                section: sectionName,
                riskLevel: clause.riskLevel,
                confidence: clause.confidence,
            }));

        } catch (error) {
            console.error(`Error extracting clauses from ${sectionName}:`, error);
            return [];
        }
    }

    setState(newState: AgentState): void {
        this.state = { ...newState };
    }
}