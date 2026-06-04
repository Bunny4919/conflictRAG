import React from "react";
import { SessionStats } from "../../types/chat";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, BarChart, Bar, Cell, AreaChart, Area, Legend } from "recharts";
import { Zap, Activity, Clock, ShieldAlert, Award, RefreshCw, X } from "lucide-react";

interface AnalyticsDashboardProps {
  stats: SessionStats;
  onRefresh: () => void;
  onClose?: () => void;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ stats, onRefresh, onClose }) => {
  const averageConfidence = stats.avgConfidence;
  
  // Circ gauge dimensions
  const radius = 32;
  const stroke = 6;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (averageConfidence / 100) * circumference;

  // Conflict severity charts format
  const severityData = [
    { name: "Low", count: stats.conflictSeverity.LOW, color: "#3b82f6" },
    { name: "Med", count: stats.conflictSeverity.MEDIUM, color: "#f59e0b" },
    { name: "High", count: stats.conflictSeverity.HIGH, color: "#ef4444" }
  ];

  return (
    <div className="flex flex-col h-full bg-slate-950/95 border-l border-slate-800 text-slate-200 overflow-y-auto select-none">
      {/* Title bar */}
      <div className="flex items-center justify-between p-4 border-b border-slate-850 bg-slate-900/60 sticky top-0 z-10 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-cyan-400 animate-pulse" />
          <span className="font-semibold text-sm tracking-wide text-slate-100 font-mono">System Audit Monitoring</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onRefresh}
            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-100 rounded-lg transition-colors"
            title="Refresh logs"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-100 rounded-lg transition-colors"
              title="Close panel"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="p-4 space-y-6 flex-1">
        {/* Aggregated indicators */}
        <div className="grid grid-cols-2 gap-3">
          {/* Conf Circular Gauge */}
          <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl flex items-center gap-3">
            <div className="relative w-16 h-16 flex-shrink-0 flex items-center justify-center">
              <svg width="72" height="72" className="-rotate-90">
                <circle cx="36" cy="36" r={radius} fill="transparent" stroke="rgba(255,255,255,0.03)" strokeWidth={stroke} />
                <circle
                  cx="36"
                  cy="36"
                  r={radius}
                  fill="transparent"
                  stroke={averageConfidence > 75 ? "#10b981" : averageConfidence > 55 ? "#f59e0b" : "#ef4444"}
                  strokeWidth={stroke}
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-all duration-1000"
                />
              </svg>
              <span className="absolute text-[11px] font-bold font-mono text-slate-100">{Math.round(averageConfidence)}%</span>
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Avg Grounding</span>
              <p className="text-xs font-mono font-bold text-slate-200">
                {averageConfidence > 75 ? "High Accuracy" : averageConfidence > 55 ? "Moderate Trust" : "Low grounded"}
              </p>
            </div>
          </div>

          {/* Latency meter */}
          <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Clock className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Avg Latency</span>
              <p className="text-sm font-bold font-mono text-slate-200">{stats.avgLatency}ms</p>
            </div>
          </div>

          {/* Conflict warnings count */}
          <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Conflicts</span>
              <p className="text-sm font-bold font-mono text-slate-200">{stats.totalConflicts}</p>
            </div>
          </div>

          {/* RL rewards/Feedback indicator */}
          <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Award className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Feedbacks</span>
              <p className="text-sm font-bold font-mono text-slate-200">{stats.totalFeedbacks}</p>
            </div>
          </div>
        </div>

        {/* Confidence Chart */}
        <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
            <span>Confidence History Track</span>
          </div>
          <div className="h-[140px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.confidenceHistory} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <XAxis dataKey="query" stroke="rgba(255,255,255,0.2)" fontSize={9} fontClassName="font-mono" />
                <YAxis domain={[0, 100]} stroke="rgba(255,255,255,0.2)" fontSize={9} fontClassName="font-mono" />
                <Tooltip
                  contentStyle={{ background: "#0a0e17", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px" }}
                  labelStyle={{ fontSize: "10px", color: "rgba(255,255,255,0.5)", fontFamily: "monospace" }}
                  itemStyle={{ fontSize: "10px", color: "#22d3ee" }}
                />
                <ReferenceLine y={80} stroke="#10b981" strokeDasharray="3 3" />
                <ReferenceLine y={60} stroke="#f59e0b" strokeDasharray="3 3" />
                <Line type="monotone" dataKey="score" stroke="#22d3ee" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* RAGAS Area Chart */}
        <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span>RAGAS Grounding metrics Convergence</span>
          </div>
          <div className="h-[140px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.evaluationHistory} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <XAxis dataKey="query" stroke="rgba(255,255,255,0.2)" fontSize={9} />
                <YAxis domain={[0, 100]} stroke="rgba(255,255,255,0.2)" fontSize={9} />
                <Tooltip
                  contentStyle={{ background: "#0a0e17", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px" }}
                  labelStyle={{ fontSize: "10px", color: "rgba(255,255,255,0.5)", fontFamily: "monospace" }}
                  itemStyle={{ fontSize: "10px" }}
                />
                <Legend iconSize={8} wrapperStyle={{ fontSize: "8px", marginTop: "4px" }} />
                <Area type="monotone" dataKey="faithfulness" stackId="1" stroke="#10b981" fill="#10b981" fillOpacity={0.1} />
                <Area type="monotone" dataKey="relevancy" stackId="2" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.1} />
                <Area type="monotone" dataKey="precision" stackId="3" stroke="#6366f1" fill="#6366f1" fillOpacity={0.1} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Conflict Severity Bar Chart */}
        <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
            <span>Discovered Conflict Severity Distribution</span>
          </div>
          <div className="h-[120px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.2)" fontSize={9} />
                <YAxis allowDecimals={false} stroke="rgba(255,255,255,0.2)" fontSize={9} />
                <Tooltip
                  contentStyle={{ background: "#0a0e17", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px" }}
                  itemStyle={{ fontSize: "10px" }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Source stats list */}
        <div className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl space-y-3">
          <span className="text-xs font-semibold text-slate-300 block">Sources Trust Metrics (RL Signals)</span>
          {stats.sourceStats.length === 0 ? (
            <p className="text-[10px] text-slate-500 italic text-center py-2">No sources queried in this session yet.</p>
          ) : (
            <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
              {stats.sourceStats.map((src, i) => (
                <div key={i} className="p-2 bg-slate-950/60 border border-slate-800 rounded-lg flex items-center justify-between text-[10px]">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-slate-300 block truncate max-w-[140px]">{src.name}</span>
                    <span className="text-slate-500 font-mono">Hits: {src.appearances}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-slate-400 block font-mono">Trust: {Math.round(src.trust_weight * 100)}%</span>
                      <span className="text-emerald-400 block font-mono">Reward: {src.reward.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
