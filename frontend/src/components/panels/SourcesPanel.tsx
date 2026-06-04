import React from "react";
import { Source } from "../../types/chat";
import { Database, CheckCircle, Clock, Percent } from "lucide-react";

interface SourcesPanelProps {
  sources?: Source[];
}

export const SourcesPanel: React.FC<SourcesPanelProps> = ({ sources }) => {
  if (!sources || sources.length === 0) return null;

  return (
    <div className="bg-slate-900/60 p-4 border border-slate-800 rounded-xl space-y-4">
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <Database className="w-4 h-4 text-indigo-400" />
        <span className="text-sm font-semibold text-slate-200">Active Knowledge Retrieval Source list</span>
      </div>

      <div className="space-y-3">
        {sources.map((s, idx) => (
          <div key={idx} className="p-3 bg-slate-950/40 border border-slate-800/80 rounded-lg space-y-2 hover:border-slate-700/60 transition-colors">
            {/* Source Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-indigo-300">
                <CheckCircle className="w-3.5 h-3.5 text-indigo-400" />
                <span>[{idx + 1}] {s.name}</span>
              </div>
              
              <div className="flex items-center gap-3 text-slate-400 font-mono text-[10px]">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>Update: {s.last_updated}</span>
                </span>
                
                <span className="flex items-center gap-1 text-emerald-400">
                  <Percent className="w-3 h-3" />
                  <span>Trust: {Math.round(s.trust_weight * 100)}%</span>
                </span>

                <span className="bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 px-1 rounded">
                  Score: {s.score.toFixed(3)}
                </span>
              </div>
            </div>

            {/* Content Snippet */}
            <p className="text-xs text-slate-300 leading-relaxed font-sans italic border-l-2 border-indigo-500/20 pl-2 bg-indigo-500/2">
              "{s.snippet}"
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
