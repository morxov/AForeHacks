import { AgentState, AgentStep } from '@/types';

export abstract class BaseAgent {
  protected state: AgentState;

  constructor(documentId: string, initialStep: AgentStep) {
    this.state = {
      currentStep: initialStep,
      documentId,
      progress: 0,
      data: {},
      errors: []
    };
  }

  abstract execute(): Promise<AgentState>;

  protected updateProgress(progress: number): void {
    this.state.progress = Math.min(100, Math.max(0, progress));
  }

  protected addError(error: string): void {
    this.state.errors.push(error);
    this.state.currentStep = 'error';
  }

  protected setData(key: string, value: any): void {
    this.state.data[key] = value;
  }

  protected getData(key: string): any {
    return this.state.data[key];
  }

  getState(): AgentState {
    return { ...this.state };
  }
}