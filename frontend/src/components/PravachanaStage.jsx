import { useEffect, useRef, useState } from "react";

import { teachBack } from "../api.js";
import VoiceRecorder from "./VoiceRecorder.jsx";

export default function PravachanaStage({ book, onActivity, onBookUpdate, onRefresh }) {
  const topicOptions = [...new Set([...(book.shaky_pins || []), ...(book.flagged_topics || [])])];
  const [topic, setTopic] = useState(topicOptions[0] || "");
  const [text, setText] = useState("");
  const [audioFile, setAudioFile] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    setTopic(topicOptions[0] || "");
    setText("");
    setAudioFile(null);
    setResult(null);
    setError("");
  }, [book.book_id]);

  useEffect(() => {
    if (!topic && topicOptions[0]) setTopic(topicOptions[0]);
  }, [topic, topicOptions]);

  useEffect(() => {
    if (result?.reply_audio_base64 && audioRef.current) {
      audioRef.current.play().catch(() => {});
    }
  }, [result]);

  async function sendTeachBack(file = audioFile, fallbackText = text) {
    if (!book.book_id) {
      setError("Choose a book before starting your teach-back.");
      return;
    }
    if (!topic.trim()) {
      setError("Choose a topic to teach back.");
      return;
    }
    if (!file && !fallbackText.trim()) {
      setError("Record or write a short explanation to continue.");
      return;
    }
    setLoading(true);
    setError("");
    onActivity(true, "Listening to how you teach it back…", file ? "listening" : "thinking");
    try {
      const form = new FormData();
      form.append("book_id", book.book_id);
      form.append("topic", topic);
      if (file) form.append("file", file);
      else form.append("user_text", fallbackText.trim());
      const response = await teachBack(form);
      setResult(response);
      setText("");
      setAudioFile(null);
      onBookUpdate({ shaky_pins: response.shaky_pins || [] });
      await onRefresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      onActivity(false, "");
    }
  }

  function chooseAudio(event) {
    const file = event.target.files?.[0] || null;
    setError("");
    setAudioFile(null);
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("Audio uploads need to be smaller than 5 MB.");
      return;
    }

    const audio = new Audio();
    const url = URL.createObjectURL(file);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      if (audio.duration > 30) {
        setError("Keep your teach-back recording under 30 seconds.");
        return;
      }
      setAudioFile(file);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      setError("We couldn’t read that audio file. Try another recording or write your response.");
    };
    audio.src = url;
  }

  return (
    <section className="stage-card stage-panel">
      <div className="panel-heading">
        <div>
          <span className="stage-kicker">05 · Pravachana / Teach-back</span>
          <h3>Give the idea your own voice.</h3>
          <p>Explain a key thought as if to a friend. The NIS Agent listens for what’s clear—and what might be missing.</p>
        </div>
        <span className="panel-number">05</span>
      </div>

      <div className="teachback-layout">
        <div className="teachback-compose">
          <label className="field-label" htmlFor="teach-topic">An idea to teach back</label>
          {topicOptions.length ? (
            <select id="teach-topic" onChange={(event) => setTopic(event.target.value)} value={topic}>
              {topicOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          ) : (
            <input id="teach-topic" onChange={(event) => setTopic(event.target.value)} placeholder="Name a chapter idea" value={topic} />
          )}

          <div className="recording-card">
            <div className="recording-card-icon">◖</div>
            <div><strong>Say it in your own words</strong><span>Up to 30 seconds · no need to get it perfect</span></div>
            <VoiceRecorder
              disabled={loading || !book.book_id}
              label="Start recording"
              maxSeconds={30}
              onRecording={(file) => sendTeachBack(file, "")}
            />
          </div>
          <p className="or-divider"><span /> or write it down <span /></p>
          <form onSubmit={(event) => { event.preventDefault(); sendTeachBack(null, text); }}>
            <label className="field-label" htmlFor="teach-text">Your explanation</label>
            <textarea
              className="editor-textarea teachback-input"
              id="teach-text"
              maxLength={3000}
              onChange={(event) => setText(event.target.value)}
              placeholder="If I were explaining this to a friend, I’d say…"
              value={text}
            />
            <div className="field-meta"><span>Speak simply, in your own words</span><span>{text.length} / 3,000</span></div>
            {error && <div className="inline-alert" role="alert">{error}</div>}
            <div className="form-bottom">
              <label className="file-pick">
                <span aria-hidden="true">↥</span>{audioFile ? audioFile.name : "Or add an audio file"}
                <input
                  accept="audio/*"
                  className="visually-hidden"
                  onChange={chooseAudio}
                  type="file"
                />
              </label>
              <button className="button-primary" disabled={loading || (!text.trim() && !audioFile)} type="submit">
                {loading ? <><span className="spinner" /> Listening</> : "Share my explanation"}
                {!loading && <span aria-hidden="true">↗</span>}
              </button>
            </div>
          </form>
        </div>

        <aside className="mentor-panel">
          <div className="mentor-heading">
            <span className="agent-avatar">N</span>
            <div><strong>NIS Agent</strong><span>Your patient listener</span></div>
            <span className="side-agent-dot" />
          </div>
          {!result ? (
            <div className="mentor-empty">
              <span className="mentor-quote-mark">“</span>
              <p>Start with the idea that stayed with you. I’ll help you find the edges of it.</p>
            </div>
          ) : (
            <div className="mentor-result" aria-live="polite">
              <span className="stage-kicker">I heard you say</span>
              <blockquote>{result.transcript}</blockquote>
              <div className="mentor-score"><strong>{result.score}</strong><span>/ 10</span><em>{result.verdict}</em></div>
              <p>{result.bot_reply_text}</p>
              {result.loop_again && (
                <div className="loop-prompt">
                  <span className="loop-arrow">↻</span>
                  <div><strong>Loop again</strong><span>{result.next_prompt}</span></div>
                </div>
              )}
              <audio
                autoPlay
                className="mentor-audio"
                controls
                ref={audioRef}
                src={`data:audio/mpeg;base64,${result.reply_audio_base64}`}
              />
            </div>
          )}
        </aside>
      </div>

      <div className="shaky-strip">
        <div><span className="stage-kicker">Ideas still taking shape</span><span className="shaky-caption">Your gentle reminders</span></div>
        <div className="topic-list">
          {(book.shaky_pins || []).length
            ? book.shaky_pins.map((pin) => <span className="topic-pill recall-pill--missed" key={pin}>{pin}</span>)
            : <span className="empty-copy">No shaky pins just yet.</span>}
        </div>
      </div>
    </section>
  );
}
