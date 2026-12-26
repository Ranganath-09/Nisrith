import { useState } from "react";

import NisAgentBot from "./NisAgentBot.jsx";

const STAGES = [
  { id: "pathana", label: "Pathana", subtitle: "Read", angle: 0, symbol: "01" },
  { id: "shravana", label: "Shravana", subtitle: "Listen", angle: 72, symbol: "02" },
  { id: "lekhana", label: "Lekhana", subtitle: "Recall", angle: 144, symbol: "03" },
  { id: "manana", label: "Manana", subtitle: "Quiz", angle: 216, symbol: "04" },
  { id: "pravachana", label: "Pravachana", subtitle: "Teach-back", angle: 288, symbol: "05" },
];

export default function OrbitalAgent({ activeStage, completedStages, mood, onSelect, status }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div className={`orbital${hovered ? " orbital--paused" : ""}`}>
      <div className="orbit-guide orbit-guide--outer" />
      <div className="orbit-guide orbit-guide--inner" />
      <div className="orbit-center">
        <span className="orbit-core-glow" />
        <NisAgentBot className="orbit-bot" mood={mood} />
        <span className="orbit-center-label">NIS Agent</span>
        <span className="orbit-live-status">{status}</span>
      </div>
      {STAGES.map((stage) => {
        const completed = completedStages.includes(stage.id);
        const active = activeStage === stage.id;
        return (
          <button
            aria-current={active ? "step" : undefined}
            className={`orbit-stage${active ? " is-active" : ""}${completed ? " is-complete" : ""}`}
            key={stage.id}
            onClick={() => onSelect(stage.id)}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{ "--orbit-angle": `${stage.angle}deg` }}
            type="button"
          >
            <span className="orbit-stage-number">{completed ? "✓" : stage.symbol}</span>
            <span className="orbit-stage-copy">
              <span className="orbit-stage-name">{stage.label}</span>
              <span className="orbit-stage-subtitle">{stage.subtitle}</span>
            </span>
          </button>
        );
      })}
      <span className="orbit-caption">A five-part practice</span>
    </div>
  );
}
