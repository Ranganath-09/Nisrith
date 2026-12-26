import { useEffect, useRef, useState } from "react";

import { saveChapter, uploadChapter } from "../api.js";

export const SAMPLE_CHAPTER = `An embedding is a way of placing meaning into a space that a computer can compare. A word, sentence, or passage becomes a list of numbers, and ideas with similar meanings tend to sit near one another.

Transformers build context by letting each token pay attention to other tokens around it. The word “bank” can point to a river or a place to keep money; the words nearby help the model decide which meaning fits.

In a retrieval system, a question can be embedded and compared with stored passages. The closest passages are brought back as useful context. This works best when the text is divided into thoughtful chunks: too small and an idea loses its shape, too large and the useful detail becomes harder to find.`;

const splitLines = (text) =>
  text.split(/\r?\n/).flatMap((paragraph) => paragraph.split(/(?<=[.!?])\s+/)).map((line) => line.trim()).filter(Boolean);

export default function PathanaStage({
  book,
  languageCode,
  onActivity,
  onBookCreated,
  onBookUpdate,
  onRefresh,
  setActiveStage,
}) {
  const [mode, setMode] = useState("paste");
  const [title, setTitle] = useState(book.title || "");
  const [text, setText] = useState(book.raw_text || "");
  const [flaggedLines, setFlaggedLines] = useState([]);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef(null);
  const lines = splitLines(text);

  useEffect(() => {
    setTitle(book.title || "");
    setText(book.raw_text || "");
    setFlaggedLines([]);
    setSaved(false);
  }, [book.book_id]);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSaved(false);
    onActivity(true, mode === "upload" ? "Reading the page…" : "Finding the ideas worth keeping…");
    try {
      let result;
      if (mode === "upload") {
        if (!file) throw new Error("Choose a PDF or page photo to continue.");
        const form = new FormData();
        form.append("file", file);
        form.append("title", title.trim() || file.name.replace(/\.[^.]+$/, ""));
        form.append("language_code", languageCode);
        if (book.book_id) form.append("book_id", book.book_id);
        result = await uploadChapter(form);
      } else {
        if (text.trim().length < 20) throw new Error("Add at least 20 characters of chapter text.");
        result = await saveChapter({
          title: title.trim() || "Untitled book",
          raw_text: text,
          flagged_lines: flaggedLines,
          language_code: languageCode,
          ...(book.book_id ? { book_id: book.book_id } : {}),
        });
      }
      const next = {
        ...result,
        raw_text: mode === "paste" ? text : "",
        language_code: languageCode,
        recall_map: null,
        quiz_questions: [],
        shaky_pins: [],
        completed_stages: ["pathana"],
      };
      onBookUpdate(next);
      await onBookCreated(next);
      setSaved(true);
      await onRefresh();
      setActiveStage("shravana");
    } catch (requestError) {
      setError(requestError.message || "The chapter could not be saved.");
    } finally {
      setLoading(false);
      onActivity(false, "");
    }
  }

  function setSample() {
    setText(SAMPLE_CHAPTER);
    setTitle((current) => current || "A short guide to embeddings");
    setMode("paste");
    setError("");
  }

  return (
    <section className="stage-card stage-panel">
      <div className="panel-heading">
        <div>
          <span className="stage-kicker">01 · Pathana / Read</span>
          <h3>Bring a chapter to the desk.</h3>
          <p>Paste a passage or let Nisrit read a page. We’ll gather its key ideas into small, searchable notes.</p>
        </div>
        <span className="panel-number">01</span>
      </div>

      <form onSubmit={submit}>
        <label className="field-label" htmlFor="book-title">Book or chapter title</label>
        <input
          id="book-title"
          maxLength={160}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="A title to find your way back"
          value={title}
        />

        <div className="intake-tabs" role="tablist" aria-label="Chapter input method">
          <button aria-selected={mode === "paste"} className={mode === "paste" ? "is-selected" : ""} onClick={() => setMode("paste")} role="tab" type="button">
            <span aria-hidden="true">¶</span> Paste chapter
          </button>
          <button aria-selected={mode === "upload"} className={mode === "upload" ? "is-selected" : ""} onClick={() => setMode("upload")} role="tab" type="button">
            <span aria-hidden="true">↥</span> Upload PDF / page photo
          </button>
        </div>

        {mode === "paste" ? (
          <>
            <div className="textarea-toolbar">
              <span className="field-label">Chapter excerpt</span>
              <button className="subtle-link" onClick={setSample} type="button">Use a sample</button>
            </div>
            <textarea
              className="editor-textarea"
              maxLength={15000}
              onChange={(event) => {
                setText(event.target.value);
                setFlaggedLines((current) => current.filter((line) => event.target.value.includes(line)));
                setSaved(false);
              }}
              placeholder="Paste a section you want to remember…"
              value={text}
            />
            <div className="field-meta">
              <span>{text.length.toLocaleString()} / 15,000 characters</span>
              <span>Select a sentence to flag it</span>
            </div>
            {lines.length > 0 && (
              <div className="sentence-picker">
                {lines.map((line, index) => {
                  const selected = flaggedLines.includes(line);
                  return (
                    <button
                      aria-pressed={selected}
                      className={`sentence-chip${selected ? " is-flagged" : ""}`}
                      key={`${index}-${line}`}
                      onClick={() => setFlaggedLines((current) => selected ? current.filter((item) => item !== line) : [...current, line])}
                      title={selected ? "Remove flag" : "Flag this sentence"}
                      type="button"
                    >
                      <span>{selected ? "✳" : "+"}</span>{line}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <div
            className={`upload-drop${file ? " has-file" : ""}`}
            onClick={() => fileRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") fileRef.current?.click();
            }}
            role="button"
            tabIndex={0}
          >
            <input
              accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              className="visually-hidden"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
              ref={fileRef}
              type="file"
            />
            <span className="upload-symbol">{file ? "✓" : "↥"}</span>
            <strong>{file ? file.name : "Choose a page or document"}</strong>
            <span>{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB · ready to read` : "PDF, PNG or JPG · up to 20 MB"}</span>
            {file && <button className="subtle-link" onClick={(event) => { event.stopPropagation(); setFile(null); }} type="button">Choose another</button>}
          </div>
        )}

        {error && <div className="inline-alert" role="alert">{error}</div>}
        {saved && <div className="inline-success" role="status">Your chapter is ready. Move on to Shravana.</div>}
        <div className="form-bottom">
          <span className="privacy-note"><span className="tiny-lock">⌑</span> Saved to your local Nisrit shelf</span>
          <button
            className="button-primary"
            disabled={loading || (mode === "paste" ? text.trim().length < 20 : !file)}
            type="submit"
          >
            {loading ? <><span className="spinner" /> Reading your chapter</> : "Find the key ideas"}
            {!loading && <span aria-hidden="true">↗</span>}
          </button>
        </div>
      </form>

      {book.flagged_topics?.length > 0 && (
        <div className="topic-section">
          <div className="topic-heading">
            <span className="stage-kicker">Key ideas in this chapter</span>
            <span>{book.flagged_topics.length} topics</span>
          </div>
          <div className="topic-list">
            {book.flagged_topics.map((topic) => <span className="topic-pill" key={topic}>{topic}</span>)}
          </div>
        </div>
      )}
    </section>
  );
}
