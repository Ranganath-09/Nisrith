import { useCallback, useEffect, useState } from "react";

import { getStatus } from "./api.js";
import Hero from "./components/Hero.jsx";
import LekhanaStage from "./components/LekhanaStage.jsx";
import MananaStage from "./components/MananaStage.jsx";
import Navbar from "./components/Navbar.jsx";
import NisAgentBot from "./components/NisAgentBot.jsx";
import PathanaStage, { SAMPLE_CHAPTER } from "./components/PathanaStage.jsx";
import PravachanaStage from "./components/PravachanaStage.jsx";
import ShravanaStage from "./components/ShravanaStage.jsx";

const stages = ["shravana", "pathana", "lekhana", "manana", "pravachana"];

export default function App() {
  const [sessionStatus, setSessionStatus] = useState({
    completed_stages: [],
    next_recommended_stage: "pathana",
    current_stage: "pathana",
  });
  const [statusError, setStatusError] = useState("");
  const [activeStage, setActiveStage] = useState("pathana");
  const [inWorkspace, setInWorkspace] = useState(false);
  const [chapterText, setChapterText] = useState("");
  const [activity, setActivity] = useState({ busy: false, message: "" });

  const refreshStatus = useCallback(async () => {
    try {
      setSessionStatus(await getStatus());
      setStatusError("");
    } catch (error) {
      setStatusError(error.message);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  function setAgentActivity(busy, message) {
    setActivity({ busy, message });
  }

  function openStage(stage) {
    setActiveStage(stages.includes(stage) ? stage : "pathana");
    setInWorkspace(true);
    setStatusError("");
  }

  function startOrResume() {
    const recommended = sessionStatus.next_recommended_stage;
    openStage(stages.includes(recommended) ? recommended : "pathana");
  }

  function loadSample() {
    setChapterText(SAMPLE_CHAPTER);
    setActiveStage("pathana");
    setInWorkspace(true);
    setStatusError("");
  }

  function renderActiveStage() {
    switch (activeStage) {
      case "shravana":
        return (
          <ShravanaStage
            onActivity={setAgentActivity}
            onUpdated={refreshStatus}
          />
        );
      case "lekhana":
        return (
          <LekhanaStage
            chapterText={chapterText}
            onActivity={setAgentActivity}
            onUpdated={refreshStatus}
          />
        );
      case "manana":
        return <MananaStage onActivity={setAgentActivity} />;
      case "pravachana":
        return <PravachanaStage onActivity={setAgentActivity} />;
      case "pathana":
      default:
        return (
          <PathanaStage
            initialText={chapterText}
            onActivity={setAgentActivity}
            onLoadSample={() => setChapterText(SAMPLE_CHAPTER)}
            onSaved={refreshStatus}
            onTextChange={setChapterText}
          />
        );
    }
  }

  return (
    <div className="app-shell">
      <Navbar
        activeStage={inWorkspace ? activeStage : ""}
        completedStages={sessionStatus.completed_stages || []}
        hasStarted={Boolean(sessionStatus.completed_stages?.length)}
        onHome={() => setInWorkspace(false)}
        onStageSelect={openStage}
        onStart={startOrResume}
      />
      {statusError && (
        <div className="connection-note" role="status">
          <span className="connection-note-dot" />
          {statusError}
        </div>
      )}

      {inWorkspace ? (
        <main className="workspace">
          <div className="workspace-topline">
            <button className="back-link" onClick={() => setInWorkspace(false)} type="button">
              <span aria-hidden="true">←</span> Back to the beginning
            </button>
            <div className="workspace-agent">
              <NisAgentBot className="workspace-bot" mood={activity.busy ? "thinking" : "idle"} />
              <div>
                <span className="agent-label">NIS Agent</span>
                <span className="agent-status">
                  {activity.busy ? activity.message : "Your reading companion"}
                </span>
              </div>
              <span className={`agent-live-dot${activity.busy ? " is-busy" : ""}`} />
            </div>
          </div>
          <div className="workspace-tabs" aria-label="Current stage">
            {stages.map((stage, index) => (
              <button
                aria-current={activeStage === stage ? "step" : undefined}
                className={`workspace-tab${activeStage === stage ? " is-active" : ""}`}
                key={stage}
                onClick={() => setActiveStage(stage)}
                type="button"
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                {stage}
                {sessionStatus.completed_stages?.includes(stage) && (
                  <span className="tab-check" aria-label="completed">✓</span>
                )}
              </button>
            ))}
          </div>
          {renderActiveStage()}
        </main>
      ) : (
        <Hero
          activity={activity.busy ? activity.message : ""}
          mood={activity.busy ? "thinking" : "idle"}
          onBegin={() => openStage("pathana")}
          onSample={loadSample}
        />
      )}
      <footer className="site-footer">
        <span><span className="footer-mark">n</span> nisrit</span>
        <span>Read with care. Carry it with you.</span>
        <span className="footer-small">A companion for considered reading</span>
      </footer>
    </div>
  );
}
