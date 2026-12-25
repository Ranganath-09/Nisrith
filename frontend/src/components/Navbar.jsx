import ChakraSvg from "./ChakraSvg.jsx";

const stages = [
  { id: "shravana", label: "Shravana" },
  { id: "pathana", label: "Pathana" },
  { id: "lekhana", label: "Lekhana" },
  { id: "manana", label: "Manana" },
  { id: "pravachana", label: "Pravachana" },
];

export default function Navbar({
  activeStage,
  completedStages = [],
  onStageSelect,
  onHome,
  onStart,
  hasStarted,
}) {
  return (
    <header className="site-header">
      <button className="wordmark" onClick={onHome} type="button" aria-label="Nisrit home">
        <ChakraSvg className="wordmark-chakra" />
        <span>nisrit</span>
      </button>

      <nav className="stage-nav" aria-label="Learning stages">
        {stages.map((stage, index) => {
          const isComplete = completedStages.includes(stage.id);
          const isActive = activeStage === stage.id;
          return (
            <button
              aria-current={isActive ? "step" : undefined}
              className={`nav-stage${isActive ? " is-active" : ""}${isComplete ? " is-complete" : ""}`}
              key={stage.id}
              onClick={() => onStageSelect(stage.id)}
              type="button"
            >
              <span className="nav-stage-index">
                {isComplete ? "✓" : String(index + 1).padStart(2, "0")}
              </span>
              <span>{stage.label}</span>
            </button>
          );
        })}
      </nav>

      <button className="button button-dark nav-cta" onClick={onStart} type="button">
        {hasStarted ? "Resume" : "Start session"}
        <span aria-hidden="true">↗</span>
      </button>
    </header>
  );
}
