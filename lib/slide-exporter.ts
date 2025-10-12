import pptxgen from 'pptxgenjs';
import { AnalysisResult } from '../types';
import fs from 'fs';
import path from 'path';

export class SlideExporter {
  private analysisResult: AnalysisResult;
  private outputDir: string;

  constructor(analysisResult: AnalysisResult, outputDir: string = 'temp/slides') {
    this.analysisResult = analysisResult;
    this.outputDir = outputDir;
    
    // Ensure output directory exists
    const fullPath = path.join(process.cwd(), this.outputDir);
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
    }
  }

  async exportSlides(): Promise<{
    slides: Array<{
      slideNumber: number;
      pdfPath: string;
      audioScript: string;
      audioScriptPath: string;
    }>;
    totalSlides: number;
  }> {
    const slides = [];
    const slideContents = this.generateSlideContents();
    const scripts = this.generateScripts();

    for (let i = 0; i < slideContents.length; i++) {
      const slideNumber = i + 1;
      const paddedNumber = slideNumber.toString().padStart(2, '0');
      
      // Create individual PowerPoint for this slide
      const pptx = new pptxgen();
      const slide = pptx.addSlide();
      
      // Add slide content
      this.addSlideContent(slide, slideContents[i]);
      
      // Export as PDF (Note: pptxgenjs doesn't directly export PDF, 
      // but we can save as PPTX and convert later)
      const pptxBuffer = await pptx.write({ outputType: 'nodebuffer' }) as Buffer;
      const pptxPath = path.join(process.cwd(), this.outputDir, `slide${paddedNumber}.pptx`);
      fs.writeFileSync(pptxPath, pptxBuffer);

      // Save audio script
      const audioScript = scripts[i]?.script || '';
      const audioScriptPath = path.join(process.cwd(), this.outputDir, `slide_audio${paddedNumber}.txt`);
      fs.writeFileSync(audioScriptPath, audioScript);

      slides.push({
        slideNumber,
        pdfPath: `slide${paddedNumber}.pptx`, // Will be converted to PDF later
        audioScript,
        audioScriptPath: `slide_audio${paddedNumber}.txt`
      });
    }

    return {
      slides,
      totalSlides: slideContents.length
    };
  }

  private generateSlideContents() {
    const slides = [];

    // Title slide
    slides.push({
      type: 'title',
      title: 'M&A Agreement Risk Analysis',
      subtitle: 'Document Analysis Report',
      content: [
        `Generated: ${new Date().toLocaleDateString()}`,
        `Overall Risk Level: ${this.analysisResult.summary.overallRisk.toUpperCase()}`
      ]
    });

    // Executive summary
    slides.push({
      type: 'content',
      title: 'Executive Summary',
      content: [
        `Total clauses analyzed: ${this.analysisResult.summary.totalClauses}`,
        `High risk items: ${this.analysisResult.summary.riskDistribution.high || 0}`,
        `Medium risk items: ${this.analysisResult.summary.riskDistribution.medium || 0}`,
        `Low risk items: ${this.analysisResult.summary.riskDistribution.low || 0}`,
        `Overall risk assessment: ${this.analysisResult.summary.overallRisk.toUpperCase()}`
      ]
    });

    // Risk overview
    slides.push({
      type: 'chart',
      title: 'Risk Distribution Overview',
      content: ['Risk distribution chart will be displayed here'],
      chartData: this.analysisResult.summary.riskDistribution
    });

    // Key findings
    slides.push({
      type: 'content',
      title: 'Key Findings',
      content: this.analysisResult.summary.keyFindings
    });

    // Risk flags by category
    const riskFlagsByType = this.analysisResult.riskFlags.reduce((acc, flag) => {
      if (!acc[flag.type]) acc[flag.type] = [];
      acc[flag.type].push(flag);
      return acc;
    }, {} as Record<string, typeof this.analysisResult.riskFlags>);

    Object.entries(riskFlagsByType).forEach(([type, flags]) => {
      slides.push({
        type: 'content',
        title: `${type.replace(/_/g, ' ').toUpperCase()} Risks`,
        content: flags.map(flag => 
          `${flag.description} (${flag.severity.toUpperCase()})`
        )
      });
    });

    // Recommendations
    const recommendations = this.analysisResult.riskFlags
      .filter(flag => flag.severity === 'high')
      .map(flag => flag.recommendation)
      .slice(0, 8);

    slides.push({
      type: 'content',
      title: 'Recommendations',
      content: recommendations
    });

    // Conclusion
    slides.push({
      type: 'content',
      title: 'Conclusion',
      content: [
        `This analysis identified ${this.analysisResult.riskFlags.length} risk flags across ${this.analysisResult.summary.totalClauses} clauses.`,
        `The overall risk level is assessed as ${this.analysisResult.summary.overallRisk.toUpperCase()}.`,
        `Priority should be given to addressing the ${this.analysisResult.summary.riskDistribution.high || 0} high-risk items identified.`,
        'Detailed recommendations are provided for each risk category.',
        'Regular monitoring and updates are recommended as negotiations progress.'
      ]
    });

    return slides;
  }

  private generateScripts() {
    const scripts = [];

    scripts.push({
      slideNumber: 1,
      script: `Welcome to the M&A Agreement Risk Analysis presentation. Today we'll be reviewing the comprehensive analysis of your merger and acquisition agreement. This document has been thoroughly examined for potential risks and red flags. The overall risk assessment for this agreement is ${this.analysisResult.summary.overallRisk}. Let's dive into the details.`
    });

    scripts.push({
      slideNumber: 2,
      script: `Let's start with the executive summary. Our analysis examined ${this.analysisResult.summary.totalClauses} clauses in total. We identified ${this.analysisResult.summary.riskDistribution.high || 0} high-risk items that require immediate attention, ${this.analysisResult.summary.riskDistribution.medium || 0} medium-risk items for consideration, and ${this.analysisResult.summary.riskDistribution.low || 0} low-risk items. The overall risk assessment is ${this.analysisResult.summary.overallRisk}.`
    });

    scripts.push({
      slideNumber: 3,
      script: `This chart shows the distribution of risks across different severity levels. The majority of identified issues require careful attention during negotiations. This visualization helps prioritize our focus areas.`
    });

    scripts.push({
      slideNumber: 4,
      script: `Now let's examine the key findings from our analysis. ${this.analysisResult.summary.keyFindings.join('. ')}. These findings represent the most critical areas that could impact the success of this transaction.`
    });

    // Add scripts for risk category slides
    const riskFlagsByType = this.analysisResult.riskFlags.reduce((acc, flag) => {
      if (!acc[flag.type]) acc[flag.type] = [];
      acc[flag.type].push(flag);
      return acc;
    }, {} as Record<string, typeof this.analysisResult.riskFlags>);

    let slideNumber = 5;
    Object.entries(riskFlagsByType).forEach(([type, flags]) => {
      scripts.push({
        slideNumber: slideNumber++,
        script: `Let's examine the ${type.replace(/_/g, ' ')} risks in detail. We've identified ${flags.length} issues in this category. ${flags.map(flag => flag.description).slice(0, 3).join('. ')}. These issues require careful consideration during negotiations.`
      });
    });

    scripts.push({
      slideNumber: slideNumber++,
      script: `Based on our analysis, here are our key recommendations. Focus should be placed on addressing the high-priority items first. These recommendations will help mitigate the identified risks and strengthen your position in the transaction.`
    });

    scripts.push({
      slideNumber: slideNumber,
      script: `In conclusion, this comprehensive analysis has identified ${this.analysisResult.riskFlags.length} risk flags across your M&A agreement. The overall risk level is ${this.analysisResult.summary.overallRisk}. We recommend prioritizing the high-risk items for immediate attention. Regular monitoring and updates will be essential as negotiations progress. Thank you for your attention.`
    });

    return scripts;
  }

  private addSlideContent(slide: any, slideContent: any) {
    if (slideContent.type === 'title') {
      // Title slide
      slide.addText(slideContent.title, {
        x: 1, y: 2, w: 8, h: 1.5,
        fontSize: 36, bold: true, align: 'center', color: '2F4F4F'
      });
      
      slide.addText(slideContent.subtitle, {
        x: 1, y: 3.5, w: 8, h: 1,
        fontSize: 24, align: 'center', color: '666666'
      });

      slideContent.content.forEach((text: string, index: number) => {
        slide.addText(text, {
          x: 1, y: 5 + (index * 0.6), w: 8, h: 0.5,
          fontSize: 14, align: 'center', color: '888888'
        });
      });

    } else if (slideContent.type === 'content') {
      // Content slide
      slide.addText(slideContent.title, {
        x: 0.5, y: 0.5, w: 9, h: 1,
        fontSize: 28, bold: true, color: '2F4F4F'
      });

      slide.addText(slideContent.content, {
        x: 0.5, y: 1.8, w: 9, h: 5,
        fontSize: 16, bullet: true, color: '333333'
      });

    } else if (slideContent.type === 'chart') {
      // Chart slide
      slide.addText(slideContent.title, {
        x: 0.5, y: 0.5, w: 9, h: 1,
        fontSize: 28, bold: true, color: '2F4F4F'
      });

      // Add a simple text representation of the chart
      const chartText = [
        `High Risk: ${slideContent.chartData.high || 0}`,
        `Medium Risk: ${slideContent.chartData.medium || 0}`,
        `Low Risk: ${slideContent.chartData.low || 0}`
      ];

      slide.addText(chartText, {
        x: 2, y: 3, w: 6, h: 3,
        fontSize: 20, bullet: true, color: '333333', align: 'center'
      });
    }
  }

  // Helper method to get file paths for external processing
  getExportPaths(timestamp: string = Date.now().toString()) {
    const basePath = path.join(process.cwd(), this.outputDir);
    return {
      slidesDir: basePath,
      slidePattern: 'slide*.pptx',
      audioPattern: 'slide_audio*.txt'
    };
  }
}