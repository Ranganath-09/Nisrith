import { useMemo, useState } from "react";

import { saveChapter } from "../api.js";
import StageHeading from "./StageHeading.jsx";

export const SAMPLE_CHAPTER = `An embedding is a way of placing meaning into a space that a computer can compare. A word, sentence, or passage becomes a list of numbers, and ideas with similar meanings tend to sit near one another.

Transformers build context by letting each token pay attention to other tokens around it. The word “bank” can point to a river or a place to keep money; the words nearby help the model decide which meaning fits.

In a retrieval system, a question can be embedded and compared with stored passages. The closest passages are brought back as useful context. This works best when the text is divided into thoughtful chunks: too small and an idea loses its shape, too large and the useful detail becomes harder to find.`;

function splitIntoLines(text) {
  return text
    .split(/\r?\n/)
    .flatMap((paragraph) => paragraph.split(/(?<=[.!?])\s+/))
    .map((line) => line.trim())
    .filter(Boolean);
}

export default function PathanaStage({
  initialText,
  onTextChange,
  onActivity,
  onSaved,
  onLoadSample,
}) {
  const [flaggedLines, setFlaggedLines] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const lines = useMemo(() => splitIntoLines(initialText), [initialText]);

  function updateText(value) {
    onTextChange(value);
    setFlaggedLines((previous) => previous.filter((line) => splitIntoLines(value).includes(line)));
    setError("");
    setMessage("");
  }

  function toggleFlag(line) {
    setFlaggedLines((previous) =>
      previous.includes(line)
        ? previous.filter((item) => item !== line)
        : [...previous, line],
    );
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    onActivity(true, "Saving your chapter…");
    try {
      const currentLines = new Set(lines);
      const validFlags = flaggedLines.filter((line) => currentLines.has(line));
      const result = await saveChapter({
        raw_text: initialText,
        flagged_lines: validFlags,
      });
      setMessage(`${result.message} ${result.saved_chars.toLocaleString()} characters saved.`);
      await onSaved();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
      onActivity(false, "");
    }
  }

  return (
    <section className="stage-view">
      <StageHeading stage="pathana" />
      <form className="stage-card pathana-card" onSubmit={handleSubmit}>
        <div className="card-topline">
          <div>
            <h2>Your reading</h2>
            <p>Paste a chapter excerpt. Select any line to flag it for your listening brief.</p>
          </div>
          <button className="text-button" onClick={onLoadSample} type="button">
            Load sample chapter <span aria-hidden="true">↗</span>
          </button>
        </div>
        <label className="visually-hidden" htmlFor="chapter-text">Chapter text</label>
        <textarea
          autoComplete="off"
          className="chapter-input"
          id="chapter-text"
          maxLength={6000}
          onChange={(event) => updateText(event.target.value)}
          placeholder="Paste up to 6,000 characters from a chapter you’re reading…"
          value={initialText}
        />
        <div className="input-meta">
          <span>{initialText.length.toLocaleString()} / 6,000 characters</span>
          <span>At least 20 characters</span>
        </div>

        {lines.length > 0 && (
          <div className="line-picker">
            <div className="line-picker-heading">
              <span className="eyebrow">A margin for questions</span>
              <span>{flaggedLines.length} flagged</span>
            </div>
            <div className="line-list">
              {lines.map((line, index) => {
                const isFlagged = flaggedLines.includes(line);
                return (
                  <button
                    aria-pressed={isFlagged}
                    className={`chapter-line${isFlagged ? " is-flagged" : ""}`}
                    key={`${line}-${index}`}
                    onClick={() => toggleFlag(line)}
                    type="button"
                  >
                    <span className="line-number">{String(index + 1).padStart(2, "0")}</span>
                    <span>{line}</span>
                    <span className="flag-mark">{isFlagged ? "✳" : "+"}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {error && <p className="inline-message inline-error" role="alert">{error}</p>}
        {message && <p className="inline-message inline-success" role="status">{message}</p>}
        <div className="card-footer">
          <span className="helper-note">Your chapter stays in this local session.</span>
          <button
            className="button button-dark"
            disabled={saving || initialText.trim().length < 20}
            type="submit"
          >
            {saving ? "Saving…" : "Save chapter"}
            {!saving && <span aria-hidden="true">↗</span>}
          </button>
        </div>
      </form>
    </section>
  );
}
