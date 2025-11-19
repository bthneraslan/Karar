import { create } from 'zustand';
import { Decision } from '../types';

interface DecisionState {
  decisions: Decision[];
  currentDecision: Decision | null;
  setDecisions: (decisions: Decision[]) => void;
  setCurrentDecision: (decision: Decision | null) => void;
  addDecision: (decision: Decision) => void;
  updateDecision: (id: string, updates: Partial<Decision>) => void;
}

export const useDecisionStore = create<DecisionState>((set) => ({
  decisions: [],
  currentDecision: null,
  setDecisions: (decisions) => set({ decisions }),
  setCurrentDecision: (currentDecision) => set({ currentDecision }),
  addDecision: (decision) =>
    set((state) => ({ decisions: [decision, ...state.decisions] })),
  updateDecision: (id, updates) =>
    set((state) => ({
      decisions: state.decisions.map((d) =>
        d.id === id ? { ...d, ...updates } : d
      ),
      currentDecision:
        state.currentDecision?.id === id
          ? { ...state.currentDecision, ...updates }
          : state.currentDecision,
    })),
}));
