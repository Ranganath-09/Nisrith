import { useState } from "react";

import StageHeading from "./StageHeading.jsx";

export default function PlannedStage({ stage, requestStatus, onActivity }) {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function checkStatus() {
    setError("");
    setMessage("");
    setLoading(true);
    onActivity(true, `Preparing ${stage}…`);
    try {
      const result = await requestStatus();
      setMessage(`${result.stage} is planned for Checkpoint 2.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
      onActivity(false, "");
    }
  }

  return (
    <section className="stage-view">
      <StageHeading stage={stage} />
      <div className="stage-card planned-card">
        <div className="planned-mark"><span>✳</span></div>
        <p className="eyebrow">A little further along</p>
        <h2>Coming in Checkpoint 2</h2>
        <p>
          This part of the reading ritual is taking shape. For now, keep your notes
          close—the next chapter of Nisrit will bring this stage to life.
        </p>
        <button className="button button-dark" disabled={loading} onClick={checkStatus} type="button">
          {loading ? "Checking…" : `Check ${stage} status`}
          {!loading && <span aria-hidden="true">↗</span>}
        </button>
        {error && <p className="inline-message inline-error" role="alert">{error}</p>}
        {message && <p className="inline-message inline-success" role="status">{message}</p>}
      </div>
    </section>
  );
}
