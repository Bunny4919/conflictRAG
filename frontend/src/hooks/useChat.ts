import { useState, useEffect, useCallback } from "react";
import { Message, SessionStats } from "../types/chat";
import { sendQuery, submitFeedback as apiSubmitFeedback, getAnalytics } from "../services/api/chatService";

const initialStats: SessionStats = {
  totalQueries: 0,
  totalConflicts: 0,
  totalFeedbacks: 0,
  avgConfidence: 0,
  avgLatency: 0,
  confidenceHistory: [],
  evaluationHistory: [],
  conflictSeverity: { HIGH: 0, MEDIUM: 0, LOW: 0 },
  sourceStats: []
};

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [input, setInput] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<SessionStats>(initialStats);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [activeDashboardId, setActiveDashboardId] = useState<string | null>(null);

  // Fetch analytics data
  const refreshAnalytics = useCallback(async () => {
    try {
      const data = await getAnalytics();
      setStats({
        totalQueries: data.total_queries,
        totalConflicts: data.total_queries > 0 ? Object.values(data.conflict_severity).reduce((a: any, b: any) => a + b, 0) as number : 0,
        totalFeedbacks: data.total_feedbacks,
        avgConfidence: data.avg_confidence,
        avgLatency: data.avg_latency_ms,
        confidenceHistory: data.confidence_history,
        evaluationHistory: data.evaluation_history,
        conflictSeverity: data.conflict_severity,
        sourceStats: data.source_stats
      });
    } catch (err) {
      console.error("Failed to fetch analytics:", err);
    }
  }, []);

  // Initial load
  useEffect(() => {
    refreshAnalytics();
  }, [refreshAnalytics]);

  const toggleSection = (messageId: string, section: string) => {
    const key = `${messageId}-${section}`;
    setCollapsedSections(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const isSectionCollapsed = (messageId: string, section: string) => {
    const key = `${messageId}-${section}`;
    if (collapsedSections[key] === undefined) {
      // Default collapsed states
      return section === "thought" || section === "mlreport" || section === "missing";
    }
    return collapsedSections[key];
  };

  const sendMessage = async (customText?: string) => {
    const queryText = customText || input;
    if (!queryText.trim() || loading) return;

    setLoading(true);
    setError(null);
    setInput("");

    // Add user message
    const userMsgId = Math.random().toString(36).substring(2, 9);
    const userMsg: Message = {
      id: userMsgId,
      role: "user",
      content: queryText,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, userMsg]);

    try {
      const data = await sendQuery(queryText);
      
      // Add assistant response
      const assistantMsgId = `assistant-${data.query_id}`;
      const assistantMsg: Message = {
        id: assistantMsgId,
        role: "assistant",
        content: data.answer,
        raw: JSON.stringify(data),
        timestamp: data.timestamp,
        intent: data.intent,
        entities: data.entities,
        confidence: data.confidence,
        rewritten_query: data.rewritten_query,
        sources: data.sources,
        conflicts: data.conflicts,
        evaluations: data.evaluations,
        limitations: data.limitations,
        latency_ms: data.latency_ms,
        feedbackSubmitted: false
      };
      
      setMessages(prev => [...prev, assistantMsg]);
      setActiveDashboardId(assistantMsgId);
      
      // Refresh stats
      await refreshAnalytics();
    } catch (err: any) {
      setError(err.message || "Failed to process RAG query.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFeedback = async (messageId: string, queryId: number, isHelpful: boolean, comment?: string) => {
    try {
      await apiSubmitFeedback(queryId, isHelpful, comment);
      
      // Update UI state to mark feedback as submitted
      setMessages(prev =>
        prev.map(m =>
          m.id === messageId
            ? { ...m, feedbackSubmitted: true, feedbackHelpful: isHelpful }
            : m
        )
      );

      // Refresh stats to capture updated feedbacks count
      await refreshAnalytics();
    } catch (err) {
      console.error("Failed to submit feedback:", err);
    }
  };

  return {
    messages,
    loading,
    input,
    setInput,
    error,
    stats,
    activeDashboardId,
    setActiveDashboardId,
    sendMessage,
    handleFeedback,
    toggleSection,
    isSectionCollapsed,
    refreshAnalytics
  };
}
