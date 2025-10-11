import { BaseAgent } from './base-agent';
import { AgentState } from '@/types';
import { storage } from '@/lib/firebase';
import { ref, getDownloadURL } from 'firebase/storage';
import pdfParse from 'pdf-parse';

export class DocumentAgent extends BaseAgent {
  constructor(documentId: string) {
    super(documentId, 'fetch');
  }

  async execute(): Promise<AgentState> {
    try {
      this.updateProgress(10);

      // Fetch document from Firebase Storage
      const documentRef = ref(storage, `documents/${this.state.documentId}.pdf`);
      const downloadURL = await getDownloadURL(documentRef);
      
      this.updateProgress(30);

      // Download and parse PDF
      const response = await fetch(downloadURL);
      const buffer = await response.arrayBuffer();
      const pdfData = await pdfParse(Buffer.from(buffer));

      this.updateProgress(60);

      // Clean and structure the text
      const cleanedText = this.cleanText(pdfData.text);
      const sections = this.identifySections(cleanedText);

      this.updateProgress(90);

      this.setData('document', {
        id: this.state.documentId,
        text: cleanedText,
        sections,
        pageCount: pdfData.numpages,
        metadata: pdfData.metadata
      });

      this.updateProgress(100);
      this.state.currentStep = 'extract';
      
      return this.getState();

    } catch (error) {
      this.addError(`Document processing error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return this.getState();
    }
  }

  private cleanText(text: string): string {
    return text
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n')
      .trim();
  }

  private identifySections(text: string): Record<string, string> {
    const sections: Record<string, string> = {};
    
    // Common M&A document section patterns
    const sectionPatterns = [
      { name: 'recitals', pattern: /RECITALS|WHEREAS/i },
      { name: 'definitions', pattern: /DEFINITIONS|Article\s+I/i },
      { name: 'purchase_price', pattern: /PURCHASE\s+PRICE|CONSIDERATION/i },
      { name: 'representations', pattern: /REPRESENTATIONS\s+AND\s+WARRANTIES/i },
      { name: 'covenants', pattern: /COVENANTS/i },
      { name: 'conditions', pattern: /CONDITIONS\s+TO\s+CLOSING/i },
      { name: 'indemnification', pattern: /INDEMNIFICATION/i },
      { name: 'termination', pattern: /TERMINATION/i },
      { name: 'miscellaneous', pattern: /MISCELLANEOUS|GENERAL\s+PROVISIONS/i }
    ];

    const lines = text.split('\n');
    let currentSection = 'general';
    let sectionContent = '';

    for (const line of lines) {
      let foundSection = false;
      
      for (const { name, pattern } of sectionPatterns) {
        if (pattern.test(line)) {
          if (sectionContent.trim()) {
            sections[currentSection] = sectionContent.trim();
          }
          currentSection = name;
          sectionContent = '';
          foundSection = true;
          break;
        }
      }
      
      if (!foundSection) {
        sectionContent += line + '\n';
      }
    }

    // Add the last section
    if (sectionContent.trim()) {
      sections[currentSection] = sectionContent.trim();
    }

    return sections;
  }
}