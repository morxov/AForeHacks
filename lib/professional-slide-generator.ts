import puppeteer from 'puppeteer';
import { AnalysisResult, RiskLevel } from '../types';
import { ElevenLabsService } from './elevenlabs-service';
import fs from 'fs';
import path from 'path';

export interface SlideData {
  slideNumber: number;
  title: string;
  content: any;
  type: 'title' | 'content' | 'chart' | 'comparison' | 'conclusion';
  script: string;
}

export class ProfessionalSlideGenerator {
  private analysisResult: AnalysisResult;
  private outputDir: string;
  private browser: any | null = null;

  constructor(analysisResult: AnalysisResult, outputDir: string = 'temp/professional_slides') {
    this.analysisResult = analysisResult;
    this.outputDir = outputDir;
    
    // Ensure output directory exists
    const fullPath = path.join(process.cwd(), this.outputDir);
    console.log(`Ensuring output directory exists: ${fullPath}`);
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
      console.log(`✓ Created output directory: ${fullPath}`);
    } else {
      console.log(`✓ Output directory already exists: ${fullPath}`);
    }
  }

  async generateSlides(generateAudio: boolean = false): Promise<{
    slides: Array<{
      slideNumber: number;
      imagePath: string;
      audioScript: string;
      audioScriptPath: string;
      audioPath?: string;
      audioSize?: number;
    }>;
    totalSlides: number;
  }> {
    this.browser = await puppeteer.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
      const slides = this.prepareSlideData();
      const results = [];

      for (let i = 0; i < slides.length; i++) {
        const slide = slides[i];
        const paddedNumber = slide.slideNumber.toString().padStart(2, '0');
        
        // Generate slide image
        const imagePath = await this.generateSlideImage(slide, paddedNumber);
        console.log(`Generated slide image: ${imagePath}`);
        
        // Save audio script
        const audioScriptPath = path.join(process.cwd(), this.outputDir, `slide_audio${paddedNumber}.txt`);
        fs.writeFileSync(audioScriptPath, slide.script);
        console.log(`Saved audio script: ${audioScriptPath}`);

        results.push({
          slideNumber: slide.slideNumber,
          imagePath: `slide${paddedNumber}.png`,
          audioScript: slide.script,
          audioScriptPath: `slide_audio${paddedNumber}.txt`
        });
      }

      // Generate audio if requested
      if (generateAudio) {
        try {
          const elevenLabs = new ElevenLabsService();
          const audioResults = await elevenLabs.generateAudioForSlides(
            slides.map(s => ({ slideNumber: s.slideNumber, script: s.script })),
            path.join(process.cwd(), this.outputDir)
          );

          // Merge audio results with slide results
          results.forEach((result: any) => {
            const audioResult = audioResults.find(a => a.slideNumber === result.slideNumber);
            if (audioResult && audioResult.audioPath) {
              result.audioPath = audioResult.audioPath;
              result.audioSize = audioResult.size;
            }
          });
        } catch (error) {
          console.error('Error generating audio:', error);
          // Continue without audio if generation fails
        }
      }

      return {
        slides: results,
        totalSlides: slides.length
      };
    } finally {
      if (this.browser) {
        await this.browser.close();
      }
    }
  }

  private prepareSlideData(): SlideData[] {
    const slides: SlideData[] = [];

    // Title slide
    slides.push({
      slideNumber: 1,
      title: 'M&A Agreement Risk Analysis',
      content: {
        subtitle: 'Comprehensive Risk Assessment Report',
        date: new Date().toLocaleDateString(),
        overallRisk: this.analysisResult.summary.overallRisk,
        totalClauses: this.analysisResult.summary.totalClauses
      },
      type: 'title',
      script: `Welcome to the M&A Agreement Risk Analysis presentation. Today we'll be reviewing a comprehensive analysis of your merger and acquisition agreement. This document has been thoroughly examined for potential risks and red flags across ${this.analysisResult.summary.totalClauses} clauses. The overall risk assessment for this agreement is ${this.analysisResult.summary.overallRisk}. Let's dive into the detailed findings.`
    });

    // Executive Summary
    slides.push({
      slideNumber: 2,
      title: 'Executive Summary',
      content: {
        totalClauses: this.analysisResult.summary.totalClauses,
        riskDistribution: this.analysisResult.summary.riskDistribution,
        overallRisk: this.analysisResult.summary.overallRisk,
        keyMetrics: [
          { label: 'Total Clauses Analyzed', value: this.analysisResult.summary.totalClauses },
          { label: 'High Risk Items', value: this.analysisResult.summary.riskDistribution.high || 0 },
          { label: 'Medium Risk Items', value: this.analysisResult.summary.riskDistribution.medium || 0 },
          { label: 'Low Risk Items', value: this.analysisResult.summary.riskDistribution.low || 0 }
        ]
      },
      type: 'content',
      script: `Let's start with the executive summary. Our comprehensive analysis examined ${this.analysisResult.summary.totalClauses} clauses in total. We identified ${this.analysisResult.summary.riskDistribution.high || 0} high-risk items that require immediate attention, ${this.analysisResult.summary.riskDistribution.medium || 0} medium-risk items for careful consideration, and ${this.analysisResult.summary.riskDistribution.low || 0} low-risk items. The overall risk assessment is classified as ${this.analysisResult.summary.overallRisk} risk.`
    });

    // Risk Distribution Chart
    slides.push({
      slideNumber: 3,
      title: 'Risk Distribution Analysis',
      content: {
        chartData: this.analysisResult.summary.riskDistribution,
        totalRisks: this.analysisResult.riskFlags.length
      },
      type: 'chart',
      script: `This visualization shows the distribution of risks across different severity levels. We can see that ${this.getRiskDistributionInsight()}. This distribution helps us prioritize our focus areas and understand the overall risk profile of the agreement.`
    });

    // Key Findings
    if (this.analysisResult.summary.keyFindings.length > 0) {
      slides.push({
        slideNumber: 4,
        title: 'Key Findings',
        content: {
          findings: this.analysisResult.summary.keyFindings.slice(0, 6) // Limit to 6 for readability
        },
        type: 'content',
        script: `Now let's examine the key findings from our analysis. ${this.analysisResult.summary.keyFindings.slice(0, 3).join('. ')}. These findings represent the most critical areas that could significantly impact the success and terms of this transaction.`
      });
    }

    // Risk Categories
    const risksByType = this.groupRisksByType();
    const topRiskTypes = Object.entries(risksByType)
      .sort(([,a], [,b]) => b.length - a.length)
      .slice(0, 4); // Top 4 risk categories

    topRiskTypes.forEach(([type, risks], index) => {
      slides.push({
        slideNumber: slides.length + 1,
        title: `${this.formatRiskType(type)} Analysis`,
        content: {
          riskType: type,
          risks: risks.slice(0, 5), // Top 5 risks in this category
          totalCount: risks.length,
          severityBreakdown: this.getSeverityBreakdown(risks)
        },
        type: 'content',
        script: `Let's examine ${this.formatRiskType(type)} in detail. We've identified ${risks.length} ${risks.length === 1 ? 'issue' : 'issues'} in this category. ${risks.slice(0, 2).map(r => r.description).join('. ')}. These ${type.replace(/_/g, ' ')} concerns require careful attention during negotiations.`
      });
    });

    // High Priority Recommendations
    const highRiskFlags = this.analysisResult.riskFlags.filter(flag => flag.severity === 'high');
    if (highRiskFlags.length > 0) {
      slides.push({
        slideNumber: slides.length + 1,
        title: 'Priority Recommendations',
        content: {
          recommendations: highRiskFlags.slice(0, 6).map(flag => flag.recommendation),
          urgentCount: highRiskFlags.length
        },
        type: 'content',
        script: `Based on our analysis, here are the priority recommendations for the ${highRiskFlags.length} high-risk items identified. ${highRiskFlags.slice(0, 3).map(flag => flag.recommendation).join('. ')}. Addressing these recommendations will significantly strengthen your position in the transaction.`
      });
    }

    // Conclusion
    slides.push({
      slideNumber: slides.length + 1,
      title: 'Conclusion & Next Steps',
      content: {
        summary: {
          totalRisks: this.analysisResult.riskFlags.length,
          overallRisk: this.analysisResult.summary.overallRisk,
          highPriorityCount: this.analysisResult.summary.riskDistribution.high || 0
        },
        nextSteps: [
          'Address high-priority risk items immediately',
          'Review and negotiate problematic clauses',
          'Implement recommended protective measures',
          'Monitor ongoing compliance requirements',
          'Schedule regular risk assessment updates'
        ]
      },
      type: 'conclusion',
      script: `In conclusion, this comprehensive analysis has identified ${this.analysisResult.riskFlags.length} risk flags across your M&A agreement. The overall risk level is assessed as ${this.analysisResult.summary.overallRisk}. We strongly recommend prioritizing the ${this.analysisResult.summary.riskDistribution.high || 0} high-risk items for immediate attention. Regular monitoring and updates will be essential as negotiations progress. Thank you for your attention, and we're here to support you through this critical transaction.`
    });

    return slides;
  }

  private async generateSlideImage(slide: SlideData, paddedNumber: string): Promise<string> {
    if (!this.browser) throw new Error('Browser not initialized');

    const page = await this.browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });

    const html = this.generateSlideHTML(slide);
    await page.setContent(html);

    // Wait for any animations or dynamic content
    await new Promise(resolve => setTimeout(resolve, 1000));

    const imagePath = path.join(process.cwd(), this.outputDir, `slide${paddedNumber}.png`);
    console.log(`Saving slide image to: ${imagePath}`);
    
    await page.screenshot({
      path: imagePath,
      fullPage: false,
      clip: { x: 0, y: 0, width: 1920, height: 1080 }
    });

    // Verify file was created
    if (fs.existsSync(imagePath)) {
      const stats = fs.statSync(imagePath);
      console.log(`✓ Slide image saved successfully: ${imagePath} (${stats.size} bytes)`);
    } else {
      console.error(`✗ Failed to save slide image: ${imagePath}`);
    }

    await page.close();
    return `slide${paddedNumber}.png`;
  }

  private generateSlideHTML(slide: SlideData): string {
    const baseStyles = `
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          width: 1920px;
          height: 1080px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          display: flex;
          flex-direction: column;
          color: white;
          overflow: hidden;
        }
        .slide-container {
          width: 100%;
          height: 100%;
          padding: 80px;
          display: flex;
          flex-direction: column;
        }
        .slide-header {
          margin-bottom: 60px;
        }
        .slide-title {
          font-size: 72px;
          font-weight: 700;
          margin-bottom: 20px;
          text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
        }
        .slide-subtitle {
          font-size: 36px;
          font-weight: 300;
          opacity: 0.9;
        }
        .slide-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }
        .metric-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 40px;
          margin: 40px 0;
        }
        .metric-card {
          background: rgba(255,255,255,0.1);
          border-radius: 20px;
          padding: 40px;
          text-align: center;
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255,255,255,0.2);
        }
        .metric-value {
          font-size: 64px;
          font-weight: 700;
          margin-bottom: 10px;
        }
        .metric-label {
          font-size: 24px;
          opacity: 0.8;
        }
        .risk-high { color: #ff6b6b; }
        .risk-medium { color: #ffd93d; }
        .risk-low { color: #6bcf7f; }
        .content-list {
          list-style: none;
          font-size: 32px;
          line-height: 1.6;
        }
        .content-list li {
          margin: 20px 0;
          padding-left: 40px;
          position: relative;
        }
        .content-list li:before {
          content: '▶';
          position: absolute;
          left: 0;
          color: #ffd93d;
        }
        .chart-container {
          display: flex;
          justify-content: center;
          align-items: center;
          height: 600px;
        }
        .risk-chart {
          display: flex;
          gap: 60px;
          align-items: end;
        }
        .risk-bar {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
        }
        .bar {
          width: 120px;
          border-radius: 10px 10px 0 0;
          display: flex;
          align-items: end;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 32px;
          padding: 20px 0;
        }
        .bar-label {
          font-size: 28px;
          font-weight: 600;
        }
        .footer {
          margin-top: auto;
          text-align: center;
          font-size: 24px;
          opacity: 0.7;
        }
      </style>
    `;

    switch (slide.type) {
      case 'title':
        return `
          <!DOCTYPE html>
          <html>
          <head>${baseStyles}</head>
          <body>
            <div class="slide-container">
              <div class="slide-content" style="text-align: center; justify-content: center;">
                <h1 class="slide-title">${slide.title}</h1>
                <p class="slide-subtitle">${slide.content.subtitle}</p>
                <div style="margin: 60px 0;">
                  <div class="metric-card" style="display: inline-block; margin: 20px;">
                    <div class="metric-value risk-${slide.content.overallRisk}">${slide.content.overallRisk.toUpperCase()}</div>
                    <div class="metric-label">Overall Risk Level</div>
                  </div>
                </div>
                <div class="footer">
                  ${slide.content.date} • ${slide.content.totalClauses} Clauses Analyzed
                </div>
              </div>
            </div>
          </body>
          </html>
        `;

      case 'content':
        if (slide.content.keyMetrics) {
          return `
            <!DOCTYPE html>
            <html>
            <head>${baseStyles}</head>
            <body>
              <div class="slide-container">
                <div class="slide-header">
                  <h1 class="slide-title">${slide.title}</h1>
                </div>
                <div class="slide-content">
                  <div class="metric-grid">
                    ${slide.content.keyMetrics.map((metric: any) => `
                      <div class="metric-card">
                        <div class="metric-value">${metric.value}</div>
                        <div class="metric-label">${metric.label}</div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              </div>
            </body>
            </html>
          `;
        } else if (slide.content.findings) {
          return `
            <!DOCTYPE html>
            <html>
            <head>${baseStyles}</head>
            <body>
              <div class="slide-container">
                <div class="slide-header">
                  <h1 class="slide-title">${slide.title}</h1>
                </div>
                <div class="slide-content">
                  <ul class="content-list">
                    ${slide.content.findings.map((finding: string) => `<li>${finding}</li>`).join('')}
                  </ul>
                </div>
              </div>
            </body>
            </html>
          `;
        } else if (slide.content.recommendations) {
          return `
            <!DOCTYPE html>
            <html>
            <head>${baseStyles}</head>
            <body>
              <div class="slide-container">
                <div class="slide-header">
                  <h1 class="slide-title">${slide.title}</h1>
                  <p class="slide-subtitle">${slide.content.urgentCount} High-Priority Items</p>
                </div>
                <div class="slide-content">
                  <ul class="content-list">
                    ${slide.content.recommendations.map((rec: string) => `<li>${rec}</li>`).join('')}
                  </ul>
                </div>
              </div>
            </body>
            </html>
          `;
        } else if (slide.content.risks) {
          return `
            <!DOCTYPE html>
            <html>
            <head>${baseStyles}</head>
            <body>
              <div class="slide-container">
                <div class="slide-header">
                  <h1 class="slide-title">${slide.title}</h1>
                  <p class="slide-subtitle">${slide.content.totalCount} Issues Identified</p>
                </div>
                <div class="slide-content">
                  <ul class="content-list">
                    ${slide.content.risks.map((risk: any) => `
                      <li><span class="risk-${risk.severity}">${risk.description}</span></li>
                    `).join('')}
                  </ul>
                </div>
              </div>
            </body>
            </html>
          `;
        } else {
          // Default content slide
          return `
            <!DOCTYPE html>
            <html>
            <head>${baseStyles}</head>
            <body>
              <div class="slide-container">
                <div class="slide-header">
                  <h1 class="slide-title">${slide.title}</h1>
                </div>
                <div class="slide-content">
                  <div class="content-list">
                    <li>Content not available</li>
                  </div>
                </div>
              </div>
            </body>
            </html>
          `;
        }

      case 'chart':
        const { high = 0, medium = 0, low = 0 } = slide.content.chartData;
        const maxValue = Math.max(high, medium, low, 1);
        return `
          <!DOCTYPE html>
          <html>
          <head>${baseStyles}</head>
          <body>
            <div class="slide-container">
              <div class="slide-header">
                <h1 class="slide-title">${slide.title}</h1>
                <p class="slide-subtitle">${slide.content.totalRisks} Total Risk Flags</p>
              </div>
              <div class="slide-content">
                <div class="chart-container">
                  <div class="risk-chart">
                    <div class="risk-bar">
                      <div class="bar risk-high" style="height: ${(high / maxValue) * 400}px;">${high}</div>
                      <div class="bar-label">High Risk</div>
                    </div>
                    <div class="risk-bar">
                      <div class="bar risk-medium" style="height: ${(medium / maxValue) * 400}px;">${medium}</div>
                      <div class="bar-label">Medium Risk</div>
                    </div>
                    <div class="risk-bar">
                      <div class="bar risk-low" style="height: ${(low / maxValue) * 400}px;">${low}</div>
                      <div class="bar-label">Low Risk</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </body>
          </html>
        `;

      case 'conclusion':
        return `
          <!DOCTYPE html>
          <html>
          <head>${baseStyles}</head>
          <body>
            <div class="slide-container">
              <div class="slide-header">
                <h1 class="slide-title">${slide.title}</h1>
              </div>
              <div class="slide-content">
                <div class="metric-grid" style="margin-bottom: 40px;">
                  <div class="metric-card">
                    <div class="metric-value">${slide.content.summary.totalRisks}</div>
                    <div class="metric-label">Total Risk Flags</div>
                  </div>
                  <div class="metric-card">
                    <div class="metric-value risk-${slide.content.summary.overallRisk}">${slide.content.summary.overallRisk.toUpperCase()}</div>
                    <div class="metric-label">Overall Risk</div>
                  </div>
                </div>
                <ul class="content-list">
                  ${slide.content.nextSteps.map((step: string) => `<li>${step}</li>`).join('')}
                </ul>
              </div>
            </div>
          </body>
          </html>
        `;

      default:
        return `<html><body><h1>Error: Unknown slide type</h1></body></html>`;
    }
  }

  private groupRisksByType() {
    return this.analysisResult.riskFlags.reduce((acc, flag) => {
      if (!acc[flag.type]) acc[flag.type] = [];
      acc[flag.type].push(flag);
      return acc;
    }, {} as Record<string, typeof this.analysisResult.riskFlags>);
  }

  private formatRiskType(type: string): string {
    return type.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  }

  private getSeverityBreakdown(risks: any[]) {
    return risks.reduce((acc, risk) => {
      acc[risk.severity] = (acc[risk.severity] || 0) + 1;
      return acc;
    }, {} as Record<RiskLevel, number>);
  }

  private getRiskDistributionInsight(): string {
    const { high = 0, medium = 0, low = 0 } = this.analysisResult.summary.riskDistribution;
    const total = high + medium + low;
    
    if (high > medium && high > low) {
      return `the majority of risks are high-severity, representing ${Math.round((high / total) * 100)}% of all identified issues`;
    } else if (medium > high && medium > low) {
      return `most risks fall into the medium-severity category, accounting for ${Math.round((medium / total) * 100)}% of issues`;
    } else {
      return `the risk profile is relatively balanced across severity levels`;
    }
  }
}