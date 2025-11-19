export interface User {
  id: string;
  email: string;
  displayName: string;
  photoURL?: string;
  createdAt: Date;
}

export interface DecisionOption {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  votes: number;
  voters: string[]; // user IDs
}

export interface Decision {
  id: string;
  title: string;
  description?: string;
  createdBy: string; // user ID
  createdByName: string;
  options: DecisionOption[];
  participants: string[]; // user IDs
  inviteLink: string;
  deadline: Date;
  status: 'active' | 'completed' | 'expired';
  aiDecision?: string; // option ID chosen by AI
  aiReasoning?: string;
  createdAt: Date;
  completedAt?: Date;
}

export interface Vote {
  userId: string;
  optionId: string;
  rating: number; // 1-5
  timestamp: Date;
}

export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  CreateDecision: undefined;
  DecisionDetail: { decisionId: string };
  Vote: { decisionId: string };
  Results: { decisionId: string };
};
