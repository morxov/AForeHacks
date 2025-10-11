import { BaseAgent } from './base-agent';
import { DocumentAgent } from './document-agent';
import { ClauseAgent } from './clause-agent';
import { RiskAgent } from './risk-agent';
import { ConsistencyAgent } from './consistency-agent';
import { ReportAgent } from './report-agent';
import { AgentState, AnalysisResult } from '@/types';

export class OrchestratorAgent extends BaseAgent {
  constructor(documentId: string) {
    super(documentId, 'fetch');
  }

  async execute(): Promise<AgentState> {
    try {
      // Step 1: Fetch and preprocess document
      const documentAgent = new DocumentAgent(this.state.documentId);
      const docState = await documentAgent.execute();
      if (docState.currentStep === 'error') {
        this.state.errors.push(...docState.errors);
        return this.getState();
      }
      this.setData('document', docState.data.document);
      this.updateProgress(20);

      // Step 2: Extract clauses
      this.state.currentStep = 'extract';
      const clauseAgent = new ClauseAgent(this.state.documentId);
      clauseAgent.setState(docState);
      const clauseState = await clauseAgent.execute();
      if (clauseState.currentStep === 'error') {
        this.state.errors.push(...clauseState.errors);
        return this.getState();
      }
      this.setData('clauses', clauseState.data.clauses);
      this.updateProgress(40);

      // Step 3: Evaluate risks
      this.state.currentStep = 'evaluate';
      const riskAgent = new RiskAgent(this.state.documentId);
      riskAgent.setState(clauseState);
      const riskState = await riskAgent.execute();
      if (riskState.currentStep === 'error') {
        this.state.errors.push(...riskState.errors);
        return this.getState();
      }
      this.setData('riskFlags', riskState.data.riskFlags);
      this.updateProgress(60);

      // Step 4: Cross-check consistency
      this.state.currentStep = 'cross_check';
      const consistencyAgent = new ConsistencyAgent(this.state.documentId);
      consistencyAgent.setState(riskState);
      const consistencyState = await consistencyAgent.execute();
      if (consistencyState.currentStep === 'error') {
        this.state.errors.push(...consistencyState.errors);
        return this.getState();
      }
      this.setData('consistencyFlags', consistencyState.data.consistencyFlags);
      this.updateProgress(80);

      // Step 5: Generate report
      this.state.currentStep = 'report';
      const reportAgent = new ReportAgent(this.state.documentId);
      reportAgent.setState(consistencyState);
      const reportState = await reportAgent.execute();
      if (reportState.currentStep === 'error') {
        this.state.errors.push(...reportState.errors);
        return this.getState();
      }
      this.setData('analysisResult', reportState.data.analysisResult);
      this.updateProgress(100);

      this.state.currentStep = 'completed';
      return this.getState();

    } catch (error) {
      this.addError(`Orchestrator error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return this.getState();
    }
  }

  setState(newState: AgentState): void {
    this.state = { ...newState };
  }
}