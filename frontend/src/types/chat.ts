export interface Source {
  name: string;
  snippet: string;
  trust_weight: number;
  score: number;
  last_updated: string;
}

export interface ConflictSource {
  name: string;
  says: string;
  updated: string;
  trust_weight: number;
}

export interface Conflict {
  topic: string;
  source_a: ConflictSource;
  source_b: ConflictSource;
  recency_winner: string;
  recommended_trust: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  impact: string;
}

export interface Evaluation {
  faithfulness: number;
  answer_relevancy: number;
  context_precision: number;
  context_recall: number;
  reasoning: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string | Record<string, any>;
  raw?: string;
  timestamp: string;
  
  // RAG Fields (only for assistant messages)
  intent?: string;
  entities?: {
    primary_subject: string | null;
    country: string | null;
    category: string | null;
  };
  confidence?: number;
  rewritten_query?: string;
  sources?: Source[];
  conflicts?: Conflict[];
  evaluations?: Evaluation;
  limitations?: string[];
  latency_ms?: number;
  feedbackSubmitted?: boolean;
  feedbackHelpful?: boolean;
}

export interface ChartPoint {
  query: number;
  score: number;
}

export interface EvalChartPoint {
  query: number;
  faithfulness: number;
  relevancy: number;
  precision: number;
  recall: number;
}

export interface SourceStat {
  name: string;
  appearances: number;
  trust_weight: number;
  reward: number;
}

export interface SessionStats {
  totalQueries: number;
  totalConflicts: number;
  totalFeedbacks: number;
  avgConfidence: number;
  avgLatency: number;
  confidenceHistory: ChartPoint[];
  evaluationHistory: EvalChartPoint[];
  conflictSeverity: {
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
  sourceStats: SourceStat[];
}
