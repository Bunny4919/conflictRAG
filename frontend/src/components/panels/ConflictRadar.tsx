import React from "react";
import { Conflict } from "../../types/chat";
import { Shield, AlertTriangle, HelpCircle } from "lucide-react";

interface ConflictRadarProps {
  conflicts: Conflict[];
}

export const ConflictRadar: React.FC<ConflictRadarProps> = ({ conflicts }) => {
  if (!conflicts || conflicts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-center bg-green-500/5 border border-green-500/20 rounded-xl">
        <Shield className="w-10 h-10 text-green-400 mb-2" />
        <p className="text-sm font-semibold text-green-400">Zero Contradictions Detected</p>
        <p className="text-xs text-slate-400 mt-1">All retrieved knowledge sources agree on the core parameters.</p>
      </div>
    );
  }

  // Draw concentric radar circles representing severity zones: Low (r=30), Med (r=60), High (r=90)
  const size = 220;
  const center = size / 2;
  
  // Distribute conflicts angularly around the circle
  const conflictNodes = conflicts.map((c, idx) => {
    const angle = (idx * (2 * Math.PI)) / conflicts.length - Math.PI / 2;
    let radius = 40; // Low
    if (c.severity === "HIGH") radius = 95;
    else if (c.severity === "MEDIUM") radius = 70;

    const x = center + radius * Math.cos(angle);
    const y = center + radius * Math.sin(angle);
    
    return {
      x,
      y,
      color: c.severity === "HIGH" ? "#ef4444" : c.severity === "MEDIUM" ? "#f59e0b" : "#3b82f6",
      ...c
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-6 items-center bg-slate-900/60 p-4 border border-slate-800 rounded-xl">
        {/* SVG Radar Visualizer */}
        <div className="relative w-[220px] h-[220px] flex-shrink-0">
          <svg width={size} height={size} className="overflow-visible">
            {/* Concentric rings */}
            <circle cx={center} cy={center} r={95} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="2" />
            <circle cx={center} cy={center} r={70} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="2" />
            <circle cx={center} cy={center} r={40} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
            
            {/* Crosshairs */}
            <line x1={center} y1={10} x2={center} y2={size - 10} stroke="rgba(255,255,255,0.03)" strokeWidth="1.5" />
            <line x1={10} y1={center} x2={size - 10} y2={center} stroke="rgba(255,255,255,0.03)" strokeWidth="1.5" />

            {/* Connecting Lines for multiple conflicts */}
            {conflictNodes.length > 1 && (
              <polygon
                points={conflictNodes.map(n => `${n.x},${n.y}`).join(" ")}
                fill="rgba(239, 68, 68, 0.03)"
                stroke="rgba(239, 68, 68, 0.1)"
                strokeWidth="1"
              />
            )}

            {/* Labels on concentric rings */}
            <text x={center} y={center - 98} textAnchor="middle" fontSize="8" fill="rgba(255,255,255,0.3)" fontFamily="monospace">HIGH SEVERITY</text>
            <text x={center} y={center - 73} textAnchor="middle" fontSize="8" fill="rgba(255,255,255,0.3)" fontFamily="monospace">MEDIUM</text>
            <text x={center} y={center - 43} textAnchor="middle" fontSize="8" fill="rgba(255,255,255,0.3)" fontFamily="monospace">LOW</text>

            {/* Nodes */}
            {conflictNodes.map((node, i) => (
              <g key={i}>
                <line x1={center} y1={center} x2={node.x} y2={node.y} stroke={`${node.color}33`} strokeDasharray="3,3" />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="7"
                  fill={node.color}
                  className="cursor-pointer transition-all hover:scale-125"
                  style={{ filter: `drop-shadow(0 0 4px ${node.color})` }}
                />
                <circle cx={node.x} cy={node.y} r="12" fill="none" stroke={node.color} strokeWidth="1" className="animate-ping" opacity="0.3" />
              </g>
            ))}
          </svg>
        </div>

        {/* Conflict Explanations */}
        <div className="flex-1 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-rose-400">
            <AlertTriangle className="w-4 h-4" />
            <span>Discovered Contradictions</span>
          </div>

          <div className="space-y-3 max-h-[180px] overflow-y-auto pr-1">
            {conflicts.map((c, i) => (
              <div key={i} className="text-xs p-3 bg-rose-500/5 border border-rose-500/10 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200">{c.topic}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                    c.severity === "HIGH" ? "bg-red-500/20 text-red-400 border border-red-500/30" : "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"
                  }`}>
                    {c.severity}
                  </span>
                </div>
                <p className="text-slate-350"><strong className="text-rose-350">Conflict:</strong> {c.source_a.says} (vs) {c.source_b.says}</p>
                <div className="pt-1.5 border-t border-rose-500/10 text-slate-400">
                  <strong>Resolution:</strong> {c.recommended_trust}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
