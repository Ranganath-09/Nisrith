import { useEffect, useRef, useState } from "react";

import { createBrief } from "../api.js";

export default function ShravanaStage({
  book,
  languageCode,
  onActivity,
  onBookUpdate,
  onRefresh,
}) {
  const [brief, setBrief] = useState(null);
  const [playingTopic, setPlayingTopic] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const audioRef = useRef(null);
  const topicAudioRef = useRef(null);
  const pendingRef = useRef(new Set());

  useEffect(() => {
    setBrief(null);
    setPlayingTopic("");
    setError("");
  }, [book.book_id]);

  async function listen(topic = null) {
    if (!book.book_id) {
      setError("Choose or create a book in Pathana before listening.");
      return;
    }
    const cachedChunk = topic && book.chunks?.find((chunk) =>
      chunk.audio_b64 && (
        chunk.topic === topic ||
        chunk.text?.toLowerCase().includes(topic.toLowerCase())
      ),
    );
    if (cachedChunk?.audio_b64) {
      topicAudioRef.current.src = `data:audio/mpeg;base64,${cachedChunk.audio_b64}`;
      topicAudioRef.current.play().catch(() => {});
      setPlayingTopic(topic);
      return;
    }
    if (topic && pendingRef.current.has(topic)) return;
    if (topic) pendingRef.current.add(topic);
    setLoading(true);
    setError("");
    onActivity(true, topic ? `Gathering a note on ${topic}…` : "Listening closely to your chapter…", topic ? "speaking" : "listening");
    try {
      const result = await createBrief({
        book_id: book.book_id,
        ...(topic ? { topic } : {}),
        language_code: languageCode,
      });
      if (topic) {
        setPlayingTopic(topic);
        topicAudioRef.current.src = `data:audio/mpeg;base64,${result.audio_base64}`;
        topicAudioRef.current.play().catch(() => {});
        const chunks = (book.chunks || []).map((chunk) =>
          chunk.topic === topic || chunk.text?.toLowerCase().includes(topic.toLowerCase())
            ? { ...chunk, audio_b64: result.audio_base64 }
            : chunk,
        );
        onBookUpdate({ chunks });
      } else {
        setBrief(result);
        onBookUpdate({ brief_script: result.script });
      }
      await onRefresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      if (topic) pendingRef.current.delete(topic);
      setLoading(false);
      onActivity(false, "");
    }
  }

  const topics = book.flagged_topics || [];
  const script = brief?.script || book.brief_script;
  const audio = brief?.audio_base64;

  return (
    <section className="stage-card stage-panel">
      <div className="panel-heading">
        <div>
          <span className="stage-kicker">02 · Shravana / Listen</span>
          <h3>Hear the shape of it.</h3>
          <p>Listen to a short spoken overview, or ask the NIS Agent to linger on one key idea.</p>
        </div>
        <span className="panel-number">02</span>
      </div>

      <div className="listen-banner">
        <div className="listen-banner-art" aria-hidden="true"><span>♪</span></div>
        <div className="listen-banner-copy">
          <strong>A chapter in a minute</strong>
          <span>A calm, focused brief made from your reading.</span>
        </div>
        <button
          className="button-primary"
          disabled={loading || !book.book_id}
          onClick={() => listen()}
          type="button"
        >
          {loading && !playingTopic ? <><span className="spinner" /> Preparing</> : "Create my brief"}
          {!(loading && !playingTopic) && <span aria-hidden="true">↗</span>}
        </button>
      </div>

      {error && <div className="inline-alert" role="alert">{error}</div>}

      {script && (
        <div className="brief-sheet" aria-live="polite">
          <div className="brief-sheet-heading">
            <span className="stage-kicker">The chapter, gathered</span>
            <span className="brief-time">~ 1 min</span>
          </div>
          <p className="brief-script">{script}</p>
          {audio && (
            <audio
              aria-label="Listen to the chapter summary"
              controls
              ref={audioRef}
              src={`data:audio/mpeg;base64,${audio}`}
            />
          )}
        </div>
      )}

      {topics.length > 0 && (
        <div className="topic-section">
          <div className="topic-heading">
            <span className="stage-kicker">Stay with one idea</span>
            <span>Click to hear a closer explanation</span>
          </div>
          <div className="topic-list">
            {topics.map((topic) => (
              <button
                className={`topic-pill topic-pill--button${playingTopic === topic ? " is-playing" : ""}`}
                key={topic}
                onClick={() => listen(topic)}
                onMouseEnter={() => {
                  if (window.matchMedia("(hover: hover)").matches && !playingTopic) listen(topic);
                }}
                type="button"
              >
                <span aria-hidden="true">{playingTopic === topic ? "♫" : "◦"}</span>
                {topic}
              </button>
            ))}
          </div>
          <audio
            aria-label={`${playingTopic || "Topic"} explanation`}
            className="visually-hidden"
            controls
            ref={topicAudioRef}
          />
        </div>
      )}
      {!book.book_id && (
        <div className="empty-stage">
          <span className="empty-stage-icon">◌</span>
          <p>Your listening room is ready. Bring in a chapter in Pathana to begin.</p>
        </div>
      )}
    </section>
  );
}
