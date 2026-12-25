import { useState } from "react";

import { createBrief } from "../api.js";
import StageHeading from "./StageHeading.jsx";

export default function ShravanaStage({ onActivity, onUpdated }) {
  const [languageCode, setLanguageCode] = useState("en-IN");
  const [brief, setBrief] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCreateBrief() {
    setError("");
    setLoading(true);
    onActivity(true, "Listening closely to your chapter…");
    try {
      const result = await createBrief({ language_code: languageCode });
      setBrief(result);
      await onUpdated();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      onActivity(false, "");
    }
  }

  return (
    <section className="stage-view">
      <StageHeading stage="shravana" />
      <div className="stage-card">
        <div className="card-topline">
          <div>
            <h2>A brief, spoken back</h2>
            <p>Choose a voice language and let the NIS Agent gather the chapter’s central ideas.</p>
          </div>
          <span className="stage-emblem">02</span>
        </div>
        <div className="listen-controls">
          <label className="field-label" htmlFor="voice-language">Spoken language</label>
          <select
            id="voice-language"
            onChange={(event) => setLanguageCode(event.target.value)}
            value={languageCode}
          >
            <option value="en-IN">English · India</option>
            <option value="te-IN">Telugu</option>
            <option value="hi-IN">Hindi</option>
          </select>
          <button
            className="button button-dark"
            disabled={loading}
            onClick={handleCreateBrief}
            type="button"
          >
            {loading ? "Gathering the ideas…" : "Create spoken brief"}
            {!loading && <span aria-hidden="true">↗</span>}
          </button>
        </div>
        {error && <p className="inline-message inline-error" role="alert">{error}</p>}
        {brief && (
          <div className="brief-result" aria-live="polite">
            <div className="result-label"><span className="result-dot" /> Your 60-second brief</div>
            <p className="brief-copy">{brief.brief_script}</p>
            <audio
              aria-label="Listen to your chapter brief"
              controls
              src={`data:audio/wav;base64,${brief.audio_base64}`}
            >
              Your browser does not support audio playback.
            </audio>
          </div>
        )}
      </div>
      <p className="gentle-note">Listen once for the shape of the chapter. Listen again for what stays.</p>
    </section>
  );
}
