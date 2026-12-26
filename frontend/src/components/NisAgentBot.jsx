function Eye({ mood, side }) {
  if (mood === "reading" || mood === "listening") {
    return <path d="M-5 0 Q0 4 5 0" />;
  }
  if (mood === "thinking" || mood === "idle") {
    return <circle cx={side === "left" ? 1 : -1} cy="-1" r="3.3" />;
  }
  return <circle cx="0" cy="0" r={mood === "happy" || mood === "celebrating" ? 3.8 : 3.2} />;
}

export default function NisAgentBot({ mood = "idle", className = "" }) {
  return (
    <div className={`nis-bot nis-bot--${mood} ${className}`} aria-label={`NIS Agent ${mood}`}>
      <span className="bot-aura" />
      <svg
        aria-hidden="true"
        className="bot-face"
        fill="none"
        viewBox="0 0 120 120"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M60 10V4m0 0-5 5m5-5 5 5"
          className="bot-crown"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        />
        <circle className="bot-crown-dot" cx="60" cy="3" r="2.5" />
        <rect
          className="bot-head"
          height="80"
          rx="27"
          width="84"
          x="18"
          y="22"
        />
        <path className="bot-side" d="M18 53h-5a5 5 0 0 0-5 5v8a5 5 0 0 0 5 5h5m84-18h5a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5h-5" />
        <g className="bot-eyes" transform="translate(0 60)">
          <g transform="translate(43)">
            <Eye mood={mood} side="left" />
          </g>
          <g transform="translate(77)">
            <Eye mood={mood} side="right" />
          </g>
        </g>
        <path
          className="bot-smile"
          d={
            mood === "happy" || mood === "celebrating"
              ? "M48 77q12 13 24 0"
              : mood === "speaking"
                ? "M54 77q6 11 12 0"
                : "M53 78q7 5 14 0"
          }
          strokeLinecap="round"
          strokeWidth="2"
        />
        <circle className="bot-cheek" cx="34" cy="73" r="3" />
        <circle className="bot-cheek" cx="86" cy="73" r="3" />
      </svg>
    </div>
  );
}
