import React from "react";
import { Evaluation } from "../../types/chat";
import { Activity, ShieldCheck, CheckCircle2 } from "lucide-react";

interface EvaluationPanelProps {
  evaluation?: Evaluation;
}

export const EvaluationPanel: React.FC<EvaluationPanelProps> = ({ evaluation }) => {
  if (!evaluation) return null;

  const metrics = [
    { label: "Faithfulness", val: evaluation.faithfulness, desc: "Groundedness, absence of hallucination", color: "bg-emerald-500", track: "bg-emerald-500/15" },
    { label: "Answer Relevancy", val: evaluation.answer_relevancy, desc: "Relevance of response to the query", color: "bg-cyan-500", track: "bg-cyan-500/15" },
    { label: "Context Precision", val: evaluation.context_precision, desc: "Saliency of retrieved documents", color: "bg-indigo-500", track: "bg-indigo-500/15" },
    { label: "Context Recall", val: evaluation.context_recall, desc: "Completeness of source fact inclusion", color: "bg-violet-500", track: "bg-violet-500/15" }
  ];

  return (
    <div className="bg-slate-900/60 p-4 border border-slate-800 rounded-xl space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-cyan-400">
          <Activity className="w-4 h-4" />
          <span>Real-time RAGAS Self-Evaluation</span>
        </div>
        <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Verified Grounding</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {metrics.map((m, idx) => (
          <div key={idx} className="space-y-1.5 p-2 bg-slate-950/40 rounded-lg border border-slate-800/40">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">{m.label}</span>
              <span className="font-mono font-bold text-slate-100">{m.val}%</span>
            </div>
            {/* Progress Bar */}
            <div className={`w-full h-1.5 ${m.track} rounded-full overflow-hidden`}>
              <div
                className={`h-full ${m.color} rounded-full transition-all duration-500`}
                style={{ width: `${m.val}%` }}
              />
            </div>
            <p className="text-[10px] text-slate-400 leading-tight">{m.desc}</p>
          </div>
        ))}
      </div>

      <div className="text-xs p-3 bg-slate-950/60 rounded-lg border border-slate-800/80 flex items-start gap-2.5">
        <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
        <div className="space-y-1">
          <span className="font-semibold text-slate-300">Grounding Report Summary</span>
          <p className="text-slate-400 leading-relaxed font-mono text-[10px]">{evaluation.reasoning}</p>
        </div>
      </div>
    </div>
  );
};
