import { useState } from "react";

import { compareRecall } from "../api.js";
import StageHeading from "./StageHeading.jsx";

export default function LekhanaStage({ chapterText, onActivity, onUpdated }) {
  const [summary, setSummary] = useState("");
  const [focused, setFocused] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    onActivity(true, "Comparing what you remember…");
    try {
      const recall = await compareRecall({ user_summary: summary });
      setResult(recall);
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
      <StageHeading stage="lekhana" />
      <form className="stage-card recall-card" onSubmit={handleSubmit}>
        <div className="card-topline">
          <div>
            <h2>Close the book, open a page</h2>
            <p>Write the ideas you can recall. It doesn’t need to be polished—just yours.</p>
          </div>
          <span className="stage-emblem">03</span>
        </div>

        {chapterText && (
          <div className={`source-veil${focused ? " is-hidden" : ""}`}>
            <span className="eyebrow">{focused ? "Source tucked away" : "Your chapter, for a moment"}</span>
            <p className="source-quote">{chapterText.slice(0, 360)}{chapterText.length > 360 ? "…" : ""}</p>
            {focused && <span className="veil-caption">Recall first. The text is resting.</span>}
          </div>
        )}

        <label className="field-label" htmlFor="recall-summary">What do you remember?</label>
        <textarea
          className="recall-input"
          id="recall-summary"
          maxLength={3000}
          onBlur={() => setFocused(false)}
          onChange={(event) => {
            setSummary(event.target.value);
            setError("");
          }}
          onFocus={() => setFocused(true)}
          placeholder="Write the ideas, examples, or connections that stayed with you…"
          value={summary}
        />
        <div className="input-meta">
          <span>Closed-book recall</span>
          <span>{summary.length.toLocaleString()} / 3,000</span>
        </div>
        {error && <p className="inline-message inline-error" role="alert">{error}</p>}
        <div className="card-footer">
          <span className="helper-note">At least 10 characters to begin.</span>
          <button
            className="button button-dark"
            disabled={loading || summary.trim().length < 10}
            type="submit"
          >
            {loading ? "Reflecting…" : "Compare my recall"}
            {!loading && <span aria-hidden="true">↗</span>}
          </button>
        </div>
        {result && (
          <div className="recall-results" aria-live="polite">
            <div className="concept-group">
              <span className="eyebrow">You remembered</span>
              <div className="concept-pills">
                {result.remembered.length ? result.remembered.map((item, index) => (
                  <span className="concept-pill concept-remembered" key={`${item}-${index}`}>{item}</span>
                )) : <span className="empty-result">A fresh place to begin recalling.</span>}
              </div>
            </div>
            <div className="concept-group">
              <span className="eyebrow">Worth another look</span>
              <div className="concept-pills">
                {result.missed.length ? result.missed.map((item, index) => (
                  <span className="concept-pill concept-missed" key={`${item}-${index}`}>{item}</span>
                )) : <span className="empty-result">You brought the key ideas with you.</span>}
              </div>
            </div>
            <div className="feedback-note">
              <span className="eyebrow">A note from your NIS Agent</span>
              <p>{result.summary_feedback}</p>
            </div>
          </div>
        )}
      </form>
    </section>
  );
}
