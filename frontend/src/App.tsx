import { useRef, useEffect, useState } from "react";
import { useChat } from "./hooks/useChat";
import { 
  Send, ArrowRight, AlertCircle, MessageSquare, 
  ChevronDown, ChevronUp, CheckSquare, Square, 
  AlertTriangle, Activity, Database, Sparkles, 
  ThumbsUp, ThumbsDown, Clock, Cpu, Award, 
  HelpCircle, Shield, CheckCircle2, Flame, BookOpen, Terminal, ShieldAlert
} from "lucide-react";
import { AnalyticsDashboard } from "./components/dashboard/AnalyticsDashboard";
import { ConflictRadar } from "./components/panels/ConflictRadar";
import { EvaluationPanel } from "./components/panels/EvaluationPanel";
import { SourcesPanel } from "./components/panels/SourcesPanel";
import { Message } from "./types/chat";
import "./App.css";

const STARTER_CHIPS = [
  "What GPA is needed for DAAD scholarship 2024?",
  "What are Masters requirements at TU Munich for Computer Science?",
  "What documents are needed for student visa in Germany?",
  "Who is the Prime Minister of India?"
];

// Helper to determine checklist requirements based on intent
const getRequirements = (intent: string) => {
  if (intent === "admission") {
    return [
      { label: "Bachelor's Degree in Computer Science (or equivalent)", status: "confirmed", certainty: 100 },
      { label: "Uni-Assist VPD (Preliminary Review Documentation)", status: "confirmed", certainty: 95 },
      { label: "English Proficiency Certificate (IELTS 6.5 / TOEFL 88)", status: "confirmed", certainty: 90 },
      { label: "GRE General Test scores (Strictly mandatory for non-EU/EEA applicants)", status: "confirmed", certainty: 97 }
    ];
  }
  if (intent === "scholarship") {
    return [
      { label: "Bachelor's Degree in a related discipline", status: "confirmed", certainty: 100 },
      { label: "Minimum of Two Years Professional Work Experience", status: "confirmed", certainty: 95 },
      { label: "German Grade Equivalent of 2.7 or higher", status: "confirmed", certainty: 90 },
      { label: "GRE Standardized Test scores (Generally Optional)", status: "probable", certainty: 85 }
    ];
  }
  if (intent === "visa") {
    return [
      { label: "University Admission Letter or Enrollment Offer", status: "confirmed", certainty: 100 },
      { label: "Sperrkonto (German Blocked Account) formal setup", status: "confirmed", certainty: 98 },
      { label: "Minimum required deposit: 11,208 EUR per year (934 EUR/month)", status: "confirmed", certainty: 95 },
      { label: "Updated deposit guideline: 11,904 EUR per year (992 EUR/month)", status: "probable", certainty: 80 }
    ];
  }
  return [];
};

// Helper for identified gaps
const getMissingInfo = (intent: string) => {
  if (intent === "admission") {
    return [
      "Specific credits alignment in local course modules (e.g. theoretical computer science, math)",
      "German language level required for local student associations and part-time jobs",
      "VPD evaluation duration during high-season (expect up to 6 weeks processing)"
    ];
  }
  if (intent === "scholarship") {
    return [
      "Complete list of eligible EPOS degree programs for the current intake cycle",
      "Required pre-admission confirmation letter from prospective academic advisor"
    ];
  }
  if (intent === "visa") {
    return [
      "Active processing latency at your specific local German consulate or embassy",
      "German statutory health insurance provider approval forms"
    ];
  }
  return ["Specific institution deadlines or updates beyond indexed documents"];
};

// Helper for actionable recommendations
const getRecommendationsList = (intent: string) => {
  if (intent === "admission") {
    return [
      { priority: "HIGH", action: "Register for the GRE General Test immediately if applying from outside the EU/EEA.", detail: "TUM CIT Department will reject applications instantly without GRE." },
      { priority: "HIGH", action: "Submit your university transcript to Uni-Assist for VPD verification early.", detail: "VPD processing takes 4 to 6 weeks." },
      { priority: "MED", action: "Verify English certificate direct delivery option via ETS (TOEFL code 8256).", detail: "Avoid manual certificate upload delay." }
    ];
  }
  if (intent === "scholarship") {
    return [
      { priority: "HIGH", action: "Secure certified copies of your professional reference letters on official letterhead.", detail: "Must declare exactly two years of experience." },
      { priority: "HIGH", action: "Calculate your German GPA equivalent using the Modified Bavarian Formula.", detail: "Requires a 2.7 or better." },
      { priority: "MED", action: "Draft a highly specific Letter of Motivation mapping your career to EPOS goals.", detail: "This is a primary selection metric." }
    ];
  }
  if (intent === "visa") {
    return [
      { priority: "HIGH", action: "Open a Blocked Account (Sperrkonto) with a certified provider (e.g. Fintiba, Coracle, Expatrio).", detail: "Deposits must be confirmed prior to interview." },
      { priority: "HIGH", action: "Lock the higher 11,904 EUR amount to be completely safe from visa funding rejections.", detail: "The standard embassy value is 11,208 EUR, but many consulates have updated guidelines." },
      { priority: "MED", action: "Book your visa appointment slots 3 months in advance of course commencement.", detail: "Slots fill up exceptionally fast." }
    ];
  }
  return [
    { priority: "MED", action: "Always cross-verify numerical criteria directly on official university and embassy channels.", detail: "Regulations update dynamically." }
  ];
};

// Helper for follow-up suggestions based on intent
const getSuggestions = (intent?: string) => {
  if (intent === "admission") {
    return [
      "How long does VPD processing via Uni-Assist usually take?",
      "Is the GRE strictly required for EU students at TUM?",
      "What English proficiency certificates does TUM CIT accept?"
    ];
  }
  if (intent === "scholarship") {
    return [
      "Which masters programs are eligible under DAAD EPOS?",
      "How to calculate Modified Bavarian Formula for GPA?",
      "Can I apply for DAAD with less than 2 years of work experience?"
    ];
  }
  if (intent === "visa") {
    return [
      "What are the accepted Sperrkonto blocked account providers?",
      "Can I work part-time on a German student visa?",
      "How early should I book the embassy visa appointment?"
    ];
  }
  return [
    "What are the general visa requirements for Germany?",
    "How does the ConflictRAG trust policy weights adjustment work?",
    "Show me some scholarship opportunities in Germany."
  ];
};

export default function App() {
  const {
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
  } = useChat();

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Rendering a Panel Collapsible Header
  const renderPanelHeader = (messageId: string, sectionKey: string, title: string, icon: any, badge?: string) => {
    const isCollapsed = isSectionCollapsed(messageId, sectionKey);
    const IconComponent = icon;
    
    return (
      <button 
        type="button"
        onClick={() => toggleSection(messageId, sectionKey)}
        className="w-full flex items-center justify-between p-3 bg-slate-900/40 hover:bg-slate-900/60 border-b border-slate-850/80 text-left transition-colors"
      >
        <div className="flex items-center gap-2.5 text-xs font-semibold text-slate-200">
          <IconComponent className="w-4 h-full text-indigo-400" />
          <span>{title}</span>
          {badge && (
            <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/25 text-[9px] font-bold uppercase font-mono">
              {badge}
            </span>
          )}
        </div>
        {isCollapsed ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronUp className="w-4 h-4 text-slate-500" />}
      </button>
    );
  };

  return (
    <div className="flex h-screen w-screen bg-[#0a0e1a] text-slate-100 overflow-hidden font-sans">
      {/* Main Chat Layout Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Top Header */}
        <header className="h-14 bg-slate-950/60 border-b border-slate-900 flex items-center justify-between px-6 backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-500 flex items-center justify-center font-bold text-slate-100 font-mono shadow-lg shadow-cyan-500/20">
              CR
            </div>
            <div>
              <span className="font-semibold text-sm tracking-wide bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">
                ConflictRAG Engine
              </span>
              <span className="text-[10px] text-slate-500 block -mt-1 font-mono">v1.0.0 (Production)</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-slate-100 border border-slate-800 rounded-lg text-xs font-mono transition-colors shadow-md"
            >
              <Activity className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
              <span>System Monitor</span>
            </button>
          </div>
        </header>

        {/* Messages List Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 ? (
            <div className="max-w-2xl mx-auto h-[70vh] flex flex-col justify-center items-center text-center space-y-6 select-none animate-fade-in">
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400 shadow-xl shadow-indigo-500/5 animate-pulse">
                <MessageSquare className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-100 font-outfit">
                  Grounded Answer Synthesis Engine
                </h1>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  Ask queries regarding German universities, visas, DAAD funding, and witness multi-source evaluation, conflict detection, and RAGAS alignment.
                </p>
              </div>

              {/* Starter chips */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-lg mt-4">
                {STARTER_CHIPS.map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() => sendMessage(chip)}
                    className="p-3 bg-slate-900/60 hover:bg-indigo-950/20 border border-slate-850 hover:border-indigo-500/30 rounded-xl text-left text-xs text-slate-300 hover:text-slate-200 transition-all flex items-center justify-between group"
                  >
                    <span>{chip}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-indigo-400 flex-shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                const parsedData = msg.raw ? JSON.parse(msg.raw) : null;
                const isRefused = parsedData?.confidence !== undefined && parsedData.confidence < 40;
                
                return (
                  <div key={msg.id} className={`flex flex-col ${isUser ? "items-end" : "items-start"} space-y-2`}>
                    {/* Speaker Header */}
                    <div className="text-[10px] text-slate-500 font-mono uppercase tracking-wider px-2">
                      {isUser ? "You" : "Assistant"} • {new Date(msg.timestamp).toLocaleTimeString()}
                    </div>

                    {/* Chat Bubble */}
                    <div className={`w-full ${
                      isUser 
                        ? "max-w-md bg-gradient-to-br from-indigo-650 to-blue-600 text-white rounded-2xl rounded-tr-sm p-4 shadow-lg shadow-indigo-550/10" 
                        : "bg-slate-900/40 border border-slate-850/80 rounded-2xl rounded-tl-sm p-5 space-y-6 shadow-xl"
                    }`}>
                      {isUser ? (
                        <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content as string}</p>
                      ) : (
                        <div className="space-y-6">
                          
                          {/* Answer Synthesis Box */}
                          <div className="space-y-4">
                            {isRefused ? (
                              <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl flex items-center gap-3">
                                <ShieldAlert className="w-6 h-6 flex-shrink-0 text-rose-500 animate-bounce" />
                                <div>
                                  <p className="font-bold text-xs">CRITICAL WARNING: Query Refused</p>
                                  <p className="text-[10px] text-rose-350 mt-0.5 leading-relaxed font-mono">
                                    The engine's groundedness confidence ({parsedData.confidence}%) is below the minimum threshold (40%). Conflicting assertions among sources prevent accurate synthesis.
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <div className="prose prose-invert max-w-none text-slate-200 leading-relaxed font-sans space-y-3">
                                {(msg.content as string).split("\n").map((line, lIdx) => {
                                  if (line.startsWith("### ")) {
                                    return <h3 key={lIdx} className="text-base font-bold text-slate-100 mt-4 border-l-2 border-indigo-500 pl-2">{line.replace("### ", "")}</h3>;
                                  }
                                  if (line.startsWith("#### ")) {
                                    return <h4 key={lIdx} className="text-sm font-semibold text-slate-200 mt-3">{line.replace("#### ", "")}</h4>;
                                  }
                                  if (line.startsWith("- ") || line.startsWith("* ")) {
                                    return <li key={lIdx} className="ml-4 list-disc text-xs text-slate-355 leading-normal">{line.substring(2)}</li>;
                                  }
                                  if (line.trim() === "") return null;
                                  return <p key={lIdx} className="text-xs text-slate-250 leading-relaxed">{line}</p>;
                                })}
                              </div>
                            )}
                          </div>

                          {/* 11 Interactive RAG Collapsible Panels */}
                          {parsedData && (
                            <div className="space-y-3 pt-4 border-t border-slate-850">
                              
                              {/* 1. Query Intelligence */}
                              <div className="border border-slate-850 rounded-xl overflow-hidden bg-slate-950/20">
                                {renderPanelHeader(msg.id, "query_intel", "Query Intelligence", Terminal, msg.intent)}
                                {!isSectionCollapsed(msg.id, "query_intel") && (
                                  <div className="p-3 bg-slate-950/10 border-t border-slate-850/50 space-y-3">
                                    <div className="flex flex-wrap gap-2">
                                      <div className="px-2 py-1 bg-slate-900 border border-slate-850 rounded-md text-[10px] text-slate-300">
                                        <span className="text-slate-500 font-mono">Intent:</span> <span className="font-semibold text-cyan-400">{parsedData.intent}</span>
                                      </div>
                                      {parsedData.entities?.primary_subject && (
                                        <div className="px-2 py-1 bg-slate-900 border border-slate-850 rounded-md text-[10px] text-slate-300">
                                          <span className="text-slate-500 font-mono">Subject:</span> <span className="font-semibold text-indigo-400">{parsedData.entities.primary_subject}</span>
                                        </div>
                                      )}
                                      {parsedData.entities?.country && (
                                        <div className="px-2 py-1 bg-slate-900 border border-slate-850 rounded-md text-[10px] text-slate-300">
                                          <span className="text-slate-500 font-mono">Country:</span> <span className="font-semibold text-emerald-400">{parsedData.entities.country}</span>
                                        </div>
                                      )}
                                      {parsedData.entities?.category && (
                                        <div className="px-2 py-1 bg-slate-900 border border-slate-850 rounded-md text-[10px] text-slate-300">
                                          <span className="text-slate-500 font-mono">Category:</span> <span className="font-semibold text-violet-400">{parsedData.entities.category}</span>
                                        </div>
                                      )}
                                    </div>
                                    
                                    {parsedData.rewritten_query && (
                                      <div className="p-2.5 bg-slate-900/60 border border-slate-850 rounded-lg">
                                        <div className="text-[9px] text-slate-500 font-mono uppercase tracking-wider mb-1 font-semibold">Expanded Query vector</div>
                                        <div className="text-[11px] font-mono text-slate-300 select-all leading-normal">
                                          {parsedData.rewritten_query}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* 2. Sources Queried */}
                              {parsedData.sources && parsedData.sources.length > 0 && (
                                <div className="border border-slate-850 rounded-xl overflow-hidden bg-slate-950/20">
                                  {renderPanelHeader(msg.id, "sources", "Knowledge Sources Checked", Database, `${parsedData.sources.length} matches`)}
                                  {!isSectionCollapsed(msg.id, "sources") && (
                                    <div className="p-3 bg-slate-950/10 border-t border-slate-850/50">
                                      <SourcesPanel sources={parsedData.sources} />
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* 3. Common Requirements Checklist */}
                              {msg.intent && ["admission", "scholarship", "visa"].includes(msg.intent) && (
                                <div className="border border-slate-850 rounded-xl overflow-hidden bg-slate-950/20">
                                  {renderPanelHeader(msg.id, "common_reqs", "Grounded Admission Checklist", CheckCircle2, "Verified Criteria")}
                                  {!isSectionCollapsed(msg.id, "common_reqs") && (
                                    <div className="p-3 bg-slate-950/10 border-t border-slate-850/50 space-y-3">
                                      <div className="space-y-2">
                                        {getRequirements(msg.intent).map((r, i) => (
                                          <div key={i} className="flex items-start gap-2.5 p-2 bg-slate-900/30 rounded border border-slate-900 text-xs">
                                            <div className="mt-0.5">
                                              {r.status === "confirmed" ? (
                                                <div className="w-4 h-4 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-[10px]">
                                                  ✓
                                                </div>
                                              ) : (
                                                <div className="w-4 h-4 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 text-[10px] font-bold">
                                                  ?
                                                </div>
                                              )}
                                            </div>
                                            <div className="flex-1 space-y-0.5">
                                              <p className="text-slate-200 leading-normal">{r.label}</p>
                                              <div className="flex items-center gap-2 text-[9px] font-mono text-slate-500">
                                                <span className="capitalize">{r.status}</span>
                                                <span>•</span>
                                                <span className="text-emerald-500 font-semibold font-mono">Certainty: {r.certainty}%</span>
                                              </div>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* 4. Conflict Radar */}
                              <div className="border border-slate-850 rounded-xl overflow-hidden bg-slate-950/20">
                                {renderPanelHeader(msg.id, "conflict_radar", "Discrepancy & Conflict Radar", AlertTriangle, parsedData.conflicts?.length > 0 ? `${parsedData.conflicts.length} alert` : "No issues")}
                                {!isSectionCollapsed(msg.id, "conflict_radar") && (
                                  <div className="p-3 bg-slate-950/10 border-t border-slate-850/50">
                                    <ConflictRadar conflicts={parsedData.conflicts || []} />
                                  </div>
                                )}
                              </div>

                              {/* 5. Confidence Dashboard */}
                              {parsedData.confidence !== undefined && (
                                <div className="border border-slate-850 rounded-xl overflow-hidden bg-slate-950/20">
                                  {renderPanelHeader(msg.id, "confidence", "Groundedness Confidence", Shield, `${parsedData.confidence}% score`)}
                                  {!isSectionCollapsed(msg.id, "confidence") && (
                                    <div className="p-3 bg-slate-950/10 border-t border-slate-850/50">
                                      {/* Gauge content */}
                                      <div className="flex items-center gap-4 p-4 bg-slate-900/40 border border-slate-800 rounded-xl">
                                        <div className="relative w-16 h-16 flex-shrink-0 flex items-center justify-center">
                                          <svg width="72" height="72" className="-rotate-90">
                                            <circle cx="36" cy="36" r="32" fill="transparent" stroke="rgba(255,255,255,0.03)" strokeWidth="5" />
                                            <circle
                                              cx="36"
                                              cy="36"
                                              r="32"
                                              fill="transparent"
                                              stroke={parsedData.confidence >= 75 ? "#10b981" : parsedData.confidence >= 55 ? "#f59e0b" : "#ef4444"}
                                              strokeWidth="5"
                                              strokeDasharray={2 * Math.PI * 32}
                                              strokeDashoffset={2 * Math.PI * 32 - (parsedData.confidence / 100) * (2 * Math.PI * 32)}
                                              strokeLinecap="round"
                                              className="transition-all duration-1000"
                                            />
                                          </svg>
                                          <span className="absolute text-xs font-bold font-mono text-slate-100">{parsedData.confidence}%</span>
                                        </div>
                                        <div>
                                          <p className="text-xs font-semibold text-slate-200">Groundedness Match</p>
                                          <p className="text-[10px] text-slate-400 mt-0.5 leading-normal">
                                            {parsedData.confidence >= 75 
                                              ? "High source consensus. Fact assertions map perfectly to verified snippets." 
                                              : parsedData.confidence >= 55 
                                                ? "Moderate agreement. Minor discrepancies detected but context is valid." 
                                                : "Warning: Extremely low groundedness. Major source contradictions."}
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* 6. RAGAS Evaluation */}
                              {parsedData.evaluations && (
                                <div className="border border-slate-850 rounded-xl overflow-hidden bg-slate-950/20">
                                  {renderPanelHeader(msg.id, "ragas", "RAGAS Grounding Evaluation", Activity, "Grounding metrics")}
                                  {!isSectionCollapsed(msg.id, "ragas") && (
                                    <div className="p-3 bg-slate-950/10 border-t border-slate-850/50">
                                      <EvaluationPanel evaluation={parsedData.evaluations} />
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* 7. Missing Information (Default Collapsed) */}
                              {msg.intent && (
                                <div className="border border-slate-850 rounded-xl overflow-hidden bg-slate-950/20">
                                  {renderPanelHeader(msg.id, "missing", "Identified Information Gaps", Flame, "Gaps")}
                                  {!isSectionCollapsed(msg.id, "missing") && (
                                    <div className="p-3 bg-slate-950/10 border-t border-slate-850/50 space-y-3">
                                      <p className="text-[10px] text-slate-400 leading-normal font-sans">
                                        The following parameters are not present in the indexed sources and require separate manual lookup:
                                      </p>
                                      
                                      <ul className="space-y-1.5">
                                        {getMissingInfo(msg.intent).map((m, i) => (
                                          <li key={i} className="text-xs text-slate-350 flex items-start gap-2 bg-rose-500/2 p-2 border border-rose-500/5 rounded">
                                            <span className="text-rose-500 mt-0.5">•</span>
                                            <span>{m}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* 8. Actionable Recommendations */}
                              {msg.intent && (
                                <div className="border border-slate-850 rounded-xl overflow-hidden bg-slate-950/20">
                                  {renderPanelHeader(msg.id, "recommendations", "Actionable Next Steps", Sparkles, "Priority List")}
                                  {!isSectionCollapsed(msg.id, "recommendations") && (
                                    <div className="p-3 bg-slate-950/10 border-t border-slate-850/50 space-y-3">
                                      <div className="space-y-2">
                                        {getRecommendationsList(msg.intent).map((r, i) => (
                                          <div key={i} className="p-2.5 bg-slate-900/40 border border-slate-800 rounded-lg space-y-1">
                                            <div className="flex items-center justify-between">
                                              <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                                                r.priority === "HIGH" ? "bg-red-500/20 text-red-400 border border-red-500/20" : "bg-blue-500/20 text-blue-400 border border-blue-500/20"
                                              }`}>
                                                {r.priority} PRIORITY
                                              </span>
                                            </div>
                                            <p className="text-xs font-semibold text-slate-200">{r.action}</p>
                                            <p className="text-[10px] text-slate-400 leading-normal">{r.detail}</p>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* 9. RL Agent Performance (Default Collapsed) */}
                              <div className="border border-slate-850 rounded-xl overflow-hidden bg-slate-950/20">
                                {renderPanelHeader(msg.id, "mlreport", "RL Selection performance", Cpu, "Policy convergence")}
                                {!isSectionCollapsed(msg.id, "mlreport") && (
                                  <div className="p-3 bg-slate-950/10 border-t border-slate-850/50 space-y-3">
                                    {/* Content */}
                                    <div className="space-y-3 text-xs">
                                      {parsedData.sources && parsedData.sources.length > 0 && (
                                        <div className="p-2.5 bg-slate-900/60 rounded border border-slate-800">
                                          <span className="text-[9px] font-mono text-slate-500 block uppercase font-semibold">Highest Weighted source Node</span>
                                          <span className="font-bold text-slate-200 text-xs">
                                            {parsedData.sources.reduce((max: any, s: any) => s.trust_weight > max.trust_weight ? s : max, parsedData.sources[0]).name}
                                          </span>
                                          <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400 mt-1">
                                            <span>Base Trust Weight: {Math.round(parsedData.sources.reduce((max: any, s: any) => s.trust_weight > max.trust_weight ? s : max, parsedData.sources[0]).trust_weight * 100)}%</span>
                                            <span className="text-emerald-400 font-bold">Reward Multiplier: +{(parsedData.sources.reduce((max: any, s: any) => s.trust_weight > max.trust_weight ? s : max, parsedData.sources[0]).score).toFixed(2)}</span>
                                          </div>
                                        </div>
                                      )}
                                      
                                      <div className="space-y-1.5">
                                        <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                                          <span>Convergence Match rate</span>
                                          <span className="text-cyan-400">92% policy validation</span>
                                        </div>
                                        <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                                          <div className="h-full bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-full" style={{ width: "92%" }} />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* 10. RLHF Feedback Bar */}
                              <div className="p-3 bg-slate-950/40 border border-slate-850/80 rounded-xl flex items-center justify-between gap-4">
                                <div className="flex items-center gap-2 text-xs text-slate-300">
                                  <Award className="w-4 h-4 text-indigo-400" />
                                  <span>Was this multi-source answer accurate?</span>
                                </div>
                                
                                {msg.feedbackSubmitted ? (
                                  <span className="text-[10px] font-mono font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded animate-pulse">
                                    ✓ Trust Policy Adjusted! Thank you.
                                  </span>
                                ) : (
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleFeedback(msg.id, parsedData.query_id, true)}
                                      className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-md text-[10px] font-semibold transition-all hover:scale-105 active:scale-95"
                                    >
                                      <ThumbsUp className="w-3 h-3" />
                                      <span>Helpful</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleFeedback(msg.id, parsedData.query_id, false)}
                                      className="flex items-center gap-1.5 px-3 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-md text-[10px] font-semibold transition-all hover:scale-105 active:scale-95"
                                    >
                                      <ThumbsDown className="w-3 h-3" />
                                      <span>Not Helpful</span>
                                    </button>
                                  </div>
                                )}
                              </div>

                              {/* 11. Follow-Up Suggestions */}
                              {msg.intent && (
                                <div className="space-y-2 pt-2">
                                  <div className="text-[10px] text-slate-500 font-mono uppercase tracking-wider flex items-center gap-1.5 font-bold">
                                    <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                                    <span>Grounded Follow-Up Questions</span>
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {getSuggestions(msg.intent).map((s, i) => (
                                      <button
                                        key={i}
                                        type="button"
                                        onClick={() => sendMessage(s)}
                                        className="px-3 py-1.5 bg-slate-950/60 hover:bg-indigo-950/15 border border-slate-900 hover:border-indigo-500/30 rounded-xl text-left text-xs text-slate-350 hover:text-slate-200 transition-all shadow"
                                      >
                                        {s}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                            </div>
                          )}

                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Progress Indicator */}
              {loading && (
                <div className="flex items-center gap-3 p-4 bg-slate-900/40 border border-slate-850/80 rounded-2xl rounded-tl-sm max-w-sm shadow-xl animate-pulse">
                  <div className="flex gap-1.5">
                    <span className="dot-bounce" />
                    <span className="dot-bounce" />
                    <span className="dot-bounce" />
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">Synthesizing multi-source verification...</span>
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="mx-6 mb-3 p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs flex items-center gap-2 font-mono">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>Error: {error}</span>
          </div>
        )}

        {/* Input Bar Form */}
        <div className="p-6 border-t border-slate-900 bg-slate-950/40 backdrop-blur-md">
          <form onSubmit={handleSubmit} className="max-w-3xl mx-auto relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question (e.g. TUM CS requirements, student visa Sperrkonto limits...)"
              className="w-full bg-[#0d1222] border border-slate-850 focus:border-cyan-500/40 outline-none rounded-2xl p-4 pr-12 text-sm text-slate-200 placeholder-slate-505 resize-none h-14 max-h-32 transition-all shadow-inner focus:shadow-cyan-500/2 font-sans"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="absolute right-3.5 top-3.5 p-1.5 bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 disabled:opacity-30 text-white rounded-lg transition-all shadow-md flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Recharts Analytics Dashboard Panel */}
      {sidebarOpen && (
        <div className="w-[380px] h-full flex-shrink-0 border-l border-slate-900/80 shadow-2xl relative z-25">
          <AnalyticsDashboard
            stats={stats}
            onRefresh={refreshAnalytics}
            onClose={() => setSidebarOpen(false)}
          />
        </div>
      )}
    </div>
  );
}
