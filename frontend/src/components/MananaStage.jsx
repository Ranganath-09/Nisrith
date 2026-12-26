import { useEffect, useState } from "react";

import { evaluateQuiz, getQuiz } from "../api.js";

export default function MananaStage({ book, onActivity, onBookUpdate, onRefresh }) {
  const [questions, setQuestions] = useState(book.quiz_questions || []);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [confidence, setConfidence] = useState(3);
  const [grade, setGrade] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setQuestions(book.quiz_questions || []);
    setIndex(0);
    setAnswer("");
    setGrade(null);
    setError("");
  }, [book.book_id]);

  async function beginQuiz() {
    if (!book.book_id) {
      setError("Bring in a chapter before beginning a quiz.");
      return;
    }
    setLoading(true);
    setError("");
    onActivity(true, "Writing questions from your recall gaps…");
    try {
      const result = await getQuiz({ book_id: book.book_id });
      setQuestions(result.questions || []);
      setIndex(0);
      setAnswer("");
      setGrade(null);
      onBookUpdate({
        quiz_questions: result.questions || [],
        completed_stages: [...new Set([...(book.completed_stages || []), "manana"])],
      });
      await onRefresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      onActivity(false, "");
    }
  }

  async function gradeAnswer(event) {
    event.preventDefault();
    const question = questions[index];
    if (!question) return;
    setLoading(true);
    setError("");
    onActivity(true, "Giving your answer a thoughtful read…");
    try {
      const result = await evaluateQuiz({
        book_id: book.book_id,
        question_id: question.question_id,
        user_answer: answer,
        confidence,
      });
      setGrade(result);
      onBookUpdate({ shaky_pins: result.shaky_pins || book.shaky_pins || [] });
      await onRefresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      onActivity(false, "");
    }
  }

  function nextQuestion() {
    setIndex((current) => (current + 1) % questions.length);
    setAnswer("");
    setConfidence(3);
    setGrade(null);
  }

  const currentQuestion = questions[index];

  return (
    <section className="stage-card stage-panel">
      <div className="panel-heading">
        <div>
          <span className="stage-kicker">04 · Manana / Reflect</span>
          <h3>Turn a thought around.</h3>
          <p>A few kind, specific questions help the ideas take root. Answer first; then notice what you know.</p>
        </div>
        <span className="panel-number">04</span>
      </div>

      <div className="quiz-shell">
        {!currentQuestion ? (
          <div className="quiz-empty">
            <span className="quiz-glyph">?</span>
            <h4>A question, made for you.</h4>
            <p>We’ll begin with a few prompts drawn from the ideas you missed and the ones you flagged.</p>
            <button className="button-primary" disabled={loading || !book.book_id} onClick={beginQuiz} type="button">
              {loading ? <><span className="spinner" /> Finding a good question</> : "Begin reflection"}
            </button>
          </div>
        ) : (
          <>
            <div className="quiz-progress">
              <span className="stage-kicker">A question to consider</span>
              <span>{index + 1} <i>/</i> {questions.length}</span>
            </div>
            <h4 className="quiz-question">{currentQuestion.question}</h4>
            <span className="quiz-concept">{currentQuestion.concept}</span>
            {!grade ? (
              <form onSubmit={gradeAnswer}>
                <label className="field-label" htmlFor="quiz-answer">Your answer</label>
                <textarea
                  className="editor-textarea quiz-answer-input"
                  id="quiz-answer"
                  onChange={(event) => setAnswer(event.target.value)}
                  placeholder="Take a moment. What would you say to a curious friend?"
                  value={answer}
                />
                <div className="confidence-control">
                  <div><label htmlFor="confidence">How sure do you feel?</label><span className="confidence-value">{confidence} / 5</span></div>
                  <input
                    id="confidence"
                    max="5"
                    min="1"
                    onChange={(event) => setConfidence(Number(event.target.value))}
                    type="range"
                    value={confidence}
                  />
                  <div className="range-captions"><span>Still forming</span><span>Quite sure</span></div>
                </div>
                {error && <div className="inline-alert" role="alert">{error}</div>}
                <button className="button-primary quiz-submit" disabled={loading || answer.trim().length < 3} type="submit">
                  {loading ? <><span className="spinner" /> Reading your answer</> : "See what you found"}
                  {!loading && <span aria-hidden="true">↗</span>}
                </button>
              </form>
            ) : (
              <div className="quiz-feedback" aria-live="polite">
                <div className={`grade-score${grade.score >= 7 ? " is-strong" : ""}`}>
                  <strong>{grade.score}</strong><span>/ 10</span>
                </div>
                <div className="grade-copy">
                  <span className="stage-kicker">{grade.verdict}</span>
                  <p>{grade.feedback}</p>
                  <span className={`calibration${grade.calibrated ? " is-calibrated" : ""}`}>
                    {grade.calibrated ? "Confidence met your answer" : "Notice how confidence and recall travelled together"}
                  </span>
                </div>
                <button className="button-secondary" onClick={nextQuestion} type="button">
                  {index + 1 < questions.length ? "Next question" : "One more reflection"} <span aria-hidden="true">→</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <div className="shaky-strip">
        <div><span className="stage-kicker">Keep these ideas close</span><span className="shaky-caption">Your gentle reminders</span></div>
        <div className="topic-list">
          {(book.shaky_pins || []).length
            ? book.shaky_pins.map((pin) => <span className="topic-pill recall-pill--missed" key={pin}>{pin}</span>)
            : <span className="empty-copy">No shaky pins just yet.</span>}
        </div>
      </div>
    </section>
  );
}
