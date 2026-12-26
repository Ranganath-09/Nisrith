import { useEffect, useState } from "react";

import { compareRecall, dictateRecall, discussTopic } from "../api.js";
import VoiceRecorder from "./VoiceRecorder.jsx";

export default function LekhanaStage({ book, onActivity, onBookUpdate, onRefresh }) {
  const [summary, setSummary] = useState("");
  const [focused, setFocused] = useState(false);
  const [result, setResult] = useState(book.recall_map || null);
  const [thread, setThread] = useState([]);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    setSummary("");
    setFocused(false);
    setResult(book.recall_map || null);
    setThread([]);
    setQuestion("");
    setError("");
  }, [book.book_id]);

  async function applyRecall(recall) {
    setResult(recall);
    onBookUpdate({ recall_map: recall, completed_stages: [...new Set([...(book.completed_stages || []), "lekhana"])] });
    await onRefresh();
  }

  async function submitText(event) {
    event.preventDefault();
    if (!book.book_id) {
      setError("Choose a book before starting recall.");
      return;
    }
    setLoading(true);
    setError("");
    onActivity(true, "Checking recall gaps…", "thinking");
    try {
      const recall = await compareRecall({ book_id: book.book_id, user_summary: summary });
      await applyRecall(recall);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      onActivity(false, "");
    }
  }

  async function submitAudio(audioFile) {
    if (!book.book_id) {
      setError("Choose a book before starting recall.");
      return;
    }
    setLoading(true);
    setError("");
    onActivity(true, "Listening to your recall…", "listening");
    try {
      const form = new FormData();
      form.append("book_id", book.book_id);
      form.append("file", audioFile);
      await applyRecall(await dictateRecall(form));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      onActivity(false, "");
    }
  }

  async function askAbout(topic) {
    if (!book.book_id) return;
    setChatLoading(true);
    setError("");
    onActivity(true, `Finding the source for ${topic}…`, "thinking");
    try {
      const reply = await discussTopic({ book_id: book.book_id, question: `Explain ${topic} from the chapter.` });
      setThread((current) => [...current, { topic, ...reply }]);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setChatLoading(false);
      onActivity(false, "");
    }
  }

  async function sendQuestion(event) {
    event.preventDefault();
    if (!question.trim() || !book.book_id) return;
    const asked = question.trim();
    setQuestion("");
    setChatLoading(true);
    setError("");
    onActivity(true, "Finding a grounded answer…", "thinking");
    try {
      const reply = await discussTopic({ book_id: book.book_id, question: asked });
      setThread((current) => [...current, { topic: asked, ...reply }]);
    } catch (requestError) {
      setQuestion(asked);
      setError(requestError.message);
    } finally {
      setChatLoading(false);
      onActivity(false, "");
    }
  }

  const missed = result?.missed || result?.missed_topics || [];
  const remembered = result?.remembered || result?.covered_topics || [];

  return (
    <section className="stage-card stage-panel">
      <div className="panel-heading">
        <div>
          <span className="stage-kicker">03 · Lekhana / Recall</span>
          <h3>What can you bring back?</h3>
          <p>Set the chapter aside. A few honest notes are more useful than a perfect summary.</p>
        </div>
        <span className="panel-number">03</span>
      </div>

      <div className="recall-layout">
        <div className="recall-main">
          <div className={`source-reminder${focused ? " is-veiled" : ""}`}>
            <span className="source-reminder-label">{focused ? "The chapter is tucked away" : "A little reminder of your chapter"}</span>
            {book.raw_text ? (
              <p>{book.raw_text.slice(0, 190)}{book.raw_text.length > 190 ? "…" : ""}</p>
            ) : (
              <p>Your source stays out of view while you remember. Trust what comes to mind.</p>
            )}
          </div>
          <form onSubmit={submitText}>
            <label className="field-label" htmlFor="recall-text">Write what stayed with you</label>
            <textarea
              className="editor-textarea recall-editor"
              id="recall-text"
              maxLength={3000}
              onBlur={() => setFocused(false)}
              onChange={(event) => setSummary(event.target.value)}
              onFocus={() => setFocused(true)}
              placeholder="Concepts, a detail, a connection to something you already know…"
              value={summary}
            />
            <div className="field-meta"><span>Closed-book recall</span><span>{summary.length} / 3,000</span></div>
            <div className="recall-actions">
              <VoiceRecorder disabled={loading || !book.book_id} onRecording={submitAudio} />
              <button className="button-primary" disabled={loading || summary.trim().length < 10} type="submit">
                {loading ? <><span className="spinner" /> Comparing</> : "Check my recall"}
                {!loading && <span aria-hidden="true">↗</span>}
              </button>
            </div>
          </form>
          {error && <div className="inline-alert" role="alert">{error}</div>}

          {result && (
            <div className="recall-map" aria-live="polite">
              <div className="coverage-heading">
                <div><span className="stage-kicker">Your recall map</span><strong>{result.coverage_score ?? 0}% coverage</strong></div>
                <div className="coverage-meter"><span style={{ width: `${Math.max(0, Math.min(100, result.coverage_score || 0))}%` }} /></div>
              </div>
              <div className="recall-columns">
                <div>
                  <span className="recall-label recall-label--remembered">Remembered</span>
                  <div className="topic-list">
                    {remembered.length ? remembered.map((item, index) => <span className="topic-pill recall-pill--remembered" key={`${item}-${index}`}>{item}</span>) : <span className="empty-copy">Your next recall begins here.</span>}
                  </div>
                </div>
                <div>
                  <span className="recall-label recall-label--missed">Worth another look</span>
                  <div className="topic-list">
                    {missed.length ? missed.map((item, index) => (
                      <button className="topic-pill topic-pill--button recall-pill--missed" key={`${item}-${index}`} onClick={() => askAbout(item)} type="button">{item}<span aria-hidden="true">↗</span></button>
                    )) : <span className="empty-copy">You brought the key ideas with you.</span>}
                  </div>
                </div>
              </div>
              {result.summary_feedback && <p className="recall-feedback">{result.summary_feedback}</p>}
            </div>
          )}
        </div>

        <aside className="side-session">
          <div className="side-session-heading">
            <span className="agent-avatar">N</span>
            <div><strong>Ask NIS Agent</strong><span>Grounded in this chapter</span></div>
            <span className="side-agent-dot" />
          </div>
          <p className="side-session-intro">Tap a missed idea above, or ask a question about something that felt unclear.</p>
          <div className="chat-thread" aria-live="polite">
            {thread.length === 0 ? (
              <div className="chat-empty"><span>✳</span><p>Your chapter is close at hand. We’ll find the passage together.</p></div>
            ) : thread.map((entry, index) => (
              <div className="chat-entry" key={`${entry.question}-${index}`}>
                <div className="chat-user">{entry.question}</div>
                <div className="chat-answer">{entry.answer}</div>
              </div>
            ))}
            {chatLoading && <div className="chat-thinking"><span className="typing-dots">···</span> Looking through the chapter</div>}
          </div>
          <form className="chat-composer" onSubmit={sendQuestion}>
            <input
              aria-label="Ask about the chapter"
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask about an idea…"
              value={question}
            />
            <button aria-label="Send question" disabled={!question.trim() || chatLoading} type="submit">↑</button>
          </form>
        </aside>
      </div>
    </section>
  );
}
