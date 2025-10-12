import pptxgen from 'pptxgenjs';
import { AnalysisResult, RiskLevel } from '../types';
import fs from 'fs';
import path from 'path';

export class PowerPointGenerator {
    private pptx: pptxgen;

    constructor() {
        this.pptx = new pptxgen();
        this.setupDefaults();
    }

    private setupDefaults() {
        // Set presentation properties
        this.pptx.author = 'M&A Risk Analyzer';
        this.pptx.company = 'Risk Analysis Platform';
        this.pptx.subject = 'M&A Agreement Risk Analysis';
        this.pptx.title = 'Risk Analysis Presentation';
    }

    private getRiskColor(riskLevel: RiskLevel): string {
        switch (riskLevel) {
            case 'high': return 'FF4444';
            case 'medium': return 'FFA500';
            case 'low': return '44AA44';
            default: return '666666';
        }
    }

    async generatePresentation(analysisResult: AnalysisResult): Promise<Buffer> {
        // Title slide
        this.addTitleSlide(analysisResult);

        // Executive summary
        this.addExecutiveSummary(analysisResult);

        // Risk overview
        this.addRiskOverview(analysisResult);

        // Key findings slides
        this.addKeyFindings(analysisResult);

        // Risk flags by category
        this.addRiskFlagsByCategory(analysisResult);

        // Recommendations
        this.addRecommendations(analysisResult);

        // Conclusion
        this.addConclusion(analysisResult);

        // Generate and return buffer
        return await this.pptx.write({ outputType: 'nodebuffer' }) as Buffer;
    }

    private addTitleSlide(analysisResult: AnalysisResult) {
        const slide = this.pptx.addSlide();

        slide.addText('M&A Agreement Risk Analysis', {
            x: 1,
            y: 2,
            w: 8,
            h: 1.5,
            fontSize: 36,
            bold: true,
            align: 'center',
            color: '2F4F4F'
        });

        slide.addText(`Document Analysis Report`, {
            x: 1,
            y: 3.5,
            w: 8,
            h: 1,
            fontSize: 24,
            align: 'center',
            color: '666666'
        });

        slide.addText(`Generated: ${new Date().toLocaleDateString()}`, {
            x: 1,
            y: 5,
            w: 8,
            h: 0.5,
            fontSize: 14,
            align: 'center',
            color: '888888'
        });

        slide.addText(`Overall Risk Level: ${analysisResult.summary.overallRisk.toUpperCase()}`, {
            x: 1,
            y: 6,
            w: 8,
            h: 0.8,
            fontSize: 20,
            bold: true,
            align: 'center',
            color: this.getRiskColor(analysisResult.summary.overallRisk)
        });
    }

    private addExecutiveSummary(analysisResult: AnalysisResult) {
        const slide = this.pptx.addSlide();

        slide.addText('Executive Summary', {
            x: 0.5,
            y: 0.5,
            w: 9,
            h: 1,
            fontSize: 28,
            bold: true,
            color: '2F4F4F'
        });

        const summaryPoints = [
            `Total clauses analyzed: ${analysisResult.summary.totalClauses}`,
            `High risk items: ${analysisResult.summary.riskDistribution.high || 0}`,
            `Medium risk items: ${analysisResult.summary.riskDistribution.medium || 0}`,
            `Low risk items: ${analysisResult.summary.riskDistribution.low || 0}`,
            `Overall risk assessment: ${analysisResult.summary.overallRisk.toUpperCase()}`
        ];

        slide.addText(summaryPoints.map(point => ({ text: point, options: {} })), {
            x: 0.5,
            y: 1.8,
            w: 9,
            h: 4,
            fontSize: 18,
            bullet: true,
            color: '333333'
        });
    }

    private addRiskOverview(analysisResult: AnalysisResult) {
        const slide = this.pptx.addSlide();

        slide.addText('Risk Distribution Overview', {
            x: 0.5,
            y: 0.5,
            w: 9,
            h: 1,
            fontSize: 28,
            bold: true,
            color: '2F4F4F'
        });

        // Create a simple chart data
        const chartData = [
            {
                name: 'High Risk',
                labels: ['High Risk'],
                values: [analysisResult.summary.riskDistribution.high || 0]
            },
            {
                name: 'Medium Risk',
                labels: ['Medium Risk'],
                values: [analysisResult.summary.riskDistribution.medium || 0]
            },
            {
                name: 'Low Risk',
                labels: ['Low Risk'],
                values: [analysisResult.summary.riskDistribution.low || 0]
            }
        ];

        slide.addChart(this.pptx.ChartType.pie, chartData, {
            x: 1,
            y: 2,
            w: 8,
            h: 4,
            showLegend: true,
            legendPos: 'r'
        });
    }

    private addKeyFindings(analysisResult: AnalysisResult) {
        const slide = this.pptx.addSlide();

        slide.addText('Key Findings', {
            x: 0.5,
            y: 0.5,
            w: 9,
            h: 1,
            fontSize: 28,
            bold: true,
            color: '2F4F4F'
        });

        slide.addText(analysisResult.summary.keyFindings.map(finding => ({ text: finding, options: {} })), {
            x: 0.5,
            y: 1.8,
            w: 9,
            h: 5,
            fontSize: 16,
            bullet: true,
            color: '333333'
        });
    }

    private addRiskFlagsByCategory(analysisResult: AnalysisResult) {
        const riskFlagsByType = analysisResult.riskFlags.reduce((acc, flag) => {
            if (!acc[flag.type]) acc[flag.type] = [];
            acc[flag.type].push(flag);
            return acc;
        }, {} as Record<string, typeof analysisResult.riskFlags>);

        Object.entries(riskFlagsByType).forEach(([type, flags]) => {
            const slide = this.pptx.addSlide();

            slide.addText(`${type.replace(/_/g, ' ').toUpperCase()} Risks`, {
                x: 0.5,
                y: 0.5,
                w: 9,
                h: 1,
                fontSize: 24,
                bold: true,
                color: '2F4F4F'
            });

            const flagTexts = flags.map(flag =>
                `${flag.description} (${flag.severity.toUpperCase()})`
            );

            slide.addText(flagTexts.map(text => ({ text, options: {} })), {
                x: 0.5,
                y: 1.8,
                w: 9,
                h: 5,
                fontSize: 14,
                bullet: true,
                color: '333333'
            });
        });
    }

    private addRecommendations(analysisResult: AnalysisResult) {
        const slide = this.pptx.addSlide();

        slide.addText('Recommendations', {
            x: 0.5,
            y: 0.5,
            w: 9,
            h: 1,
            fontSize: 28,
            bold: true,
            color: '2F4F4F'
        });

        const recommendations = analysisResult.riskFlags
            .filter(flag => flag.severity === 'high')
            .map(flag => flag.recommendation)
            .slice(0, 8); // Limit to top 8 recommendations

        slide.addText(recommendations.map(rec => ({ text: rec, options: {} })), {
            x: 0.5,
            y: 1.8,
            w: 9,
            h: 5,
            fontSize: 14,
            bullet: true,
            color: '333333'
        });
    }

    private addConclusion(analysisResult: AnalysisResult) {
        const slide = this.pptx.addSlide();

        slide.addText('Conclusion', {
            x: 0.5,
            y: 0.5,
            w: 9,
            h: 1,
            fontSize: 28,
            bold: true,
            color: '2F4F4F'
        });

        const conclusionText = [
            `This analysis identified ${analysisResult.riskFlags.length} risk flags across ${analysisResult.summary.totalClauses} clauses.`,
            `The overall risk level is assessed as ${analysisResult.summary.overallRisk.toUpperCase()}.`,
            `Priority should be given to addressing the ${analysisResult.summary.riskDistribution.high || 0} high-risk items identified.`,
            'Detailed recommendations are provided for each risk category.',
            'Regular monitoring and updates are recommended as negotiations progress.'
        ];

        slide.addText(conclusionText.map(text => ({ text, options: {} })), {
            x: 0.5,
            y: 1.8,
            w: 9,
            h: 5,
            fontSize: 16,
            bullet: true,
            color: '333333'
        });
    }

    // Generate script for each slide
    generateScript(analysisResult: AnalysisResult): Array<{ slideNumber: number, script: string }> {
        const scripts = [];

        // Title slide script
        scripts.push({
            slideNumber: 1,
            script: `Welcome to the M&A Agreement Risk Analysis presentation. Today we'll be reviewing the comprehensive analysis of your merger and acquisition agreement. This document has been thoroughly examined for potential risks and red flags. The overall risk assessment for this agreement is ${analysisResult.summary.overallRisk}. Let's dive into the details.`
        });

        // Executive summary script
        scripts.push({
            slideNumber: 2,
            script: `Let's start with the executive summary. Our analysis examined ${analysisResult.summary.totalClauses} clauses in total. We identified ${analysisResult.summary.riskDistribution.high || 0} high-risk items that require immediate attention, ${analysisResult.summary.riskDistribution.medium || 0} medium-risk items for consideration, and ${analysisResult.summary.riskDistribution.low || 0} low-risk items. The overall risk assessment is ${analysisResult.summary.overallRisk}.`
        });

        // Risk overview script
        scripts.push({
            slideNumber: 3,
            script: `This chart shows the distribution of risks across different severity levels. As you can see, the majority of identified issues fall into the ${Object.entries(analysisResult.summary.riskDistribution).reduce((a, b) => analysisResult.summary.riskDistribution[a[0] as RiskLevel] > analysisResult.summary.riskDistribution[b[0] as RiskLevel] ? a : b)[0]} risk category. This gives us a clear picture of where to focus our attention during negotiations.`
        });

        // Key findings script
        scripts.push({
            slideNumber: 4,
            script: `Now let's examine the key findings from our analysis. ${analysisResult.summary.keyFindings.join('. ')}. These findings represent the most critical areas that could impact the success of this transaction.`
        });

        // Add scripts for risk category slides
        const riskFlagsByType = analysisResult.riskFlags.reduce((acc, flag) => {
            if (!acc[flag.type]) acc[flag.type] = [];
            acc[flag.type].push(flag);
            return acc;
        }, {} as Record<string, typeof analysisResult.riskFlags>);

        let slideNumber = 5;
        Object.entries(riskFlagsByType).forEach(([type, flags]) => {
            scripts.push({
                slideNumber: slideNumber++,
                script: `Let's examine the ${type.replace(/_/g, ' ')} risks in detail. We've identified ${flags.length} issues in this category. ${flags.map(flag => flag.description).join('. ')}. These issues range from ${flags.reduce((min, flag) => flag.severity < min ? flag.severity : min, 'high')} to ${flags.reduce((max, flag) => flag.severity > max ? flag.severity : max, 'low')} severity.`
            });
        });

        // Recommendations script
        scripts.push({
            slideNumber: slideNumber++,
            script: `Based on our analysis, here are our key recommendations. Focus should be placed on addressing the high-priority items first. ${analysisResult.riskFlags.filter(flag => flag.severity === 'high').map(flag => flag.recommendation).slice(0, 5).join('. ')}. These recommendations will help mitigate the identified risks and strengthen your position in the transaction.`
        });

        // Conclusion script
        scripts.push({
            slideNumber: slideNumber,
            script: `In conclusion, this comprehensive analysis has identified ${analysisResult.riskFlags.length} risk flags across your M&A agreement. The overall risk level is ${analysisResult.summary.overallRisk}. We recommend prioritizing the ${analysisResult.summary.riskDistribution.high || 0} high-risk items for immediate attention. Regular monitoring and updates will be essential as negotiations progress. Thank you for your attention, and we're here to support you through this transaction.`
        });

        return scripts;
    }
}