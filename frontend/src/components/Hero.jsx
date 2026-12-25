import ChakraSvg from "./ChakraSvg.jsx";
import NisAgentBot from "./NisAgentBot.jsx";

export default function Hero({ onBegin, onSample, mood = "idle", activity }) {
  return (
    <main className="hero">
      <div className="hero-sky" />
      <div className="hero-sun-glow" />
      <ChakraSvg className="hero-chakra chakra-spin" />
      <div className="hero-content">
        <div className="flourish" aria-hidden="true">
          <span />
          <svg viewBox="0 0 58 16" fill="none">
            <path d="M2 8c8-7 12-7 18 0s10 7 18 0 10-7 18 0M19 8h20" />
            <circle cx="29" cy="8" r="2.5" />
          </svg>
          <span />
        </div>
        <p className="eyebrow hero-eyebrow">A quieter way to learn</p>
        <h1>Read deeply.<br />Remember effortlessly.</h1>
        <p className="hero-copy">
          A thoughtful five-stage reading ritual, held together by the NIS Agent.
          Listen, recall, and make what you read your own.
        </p>
        <div className="hero-actions">
          <button className="button button-dark button-large" onClick={onBegin} type="button">
            Begin reading <span aria-hidden="true">↗</span>
          </button>
          <button className="button button-quiet button-large" onClick={onSample} type="button">
            Load a sample chapter
          </button>
        </div>
        <div className="hero-agent">
          <NisAgentBot className="hero-bot" mood={mood} />
          <div>
            <span className="agent-label">Your NIS Agent</span>
            <span className="agent-status">{activity || "Here for the ideas you want to keep."}</span>
          </div>
          <span className="agent-live-dot" />
        </div>
      </div>
      <div className="hero-horizon" aria-hidden="true">
        <div className="horizon-band horizon-band-one" />
        <div className="horizon-band horizon-band-two" />
        <div className="horizon-band horizon-band-three" />
        <div className="horizon-band horizon-band-four" />
      </div>
      <div className="hero-bottom-note">
        <span>Five stages</span>
        <span className="note-line" />
        <span>One lasting understanding</span>
      </div>
    </main>
  );
}
