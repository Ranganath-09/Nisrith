import { useEffect, useRef, useState } from "react";

export default function VoiceRecorder({ onRecording, disabled = false, maxSeconds = 30, label = "Record voice recall" }) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  async function start() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError("Voice recording isn’t available here. You can still type your response.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        const mime = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mime });
        const extension = mime.includes("ogg") ? "ogg" : mime.includes("mp4") ? "m4a" : "webm";
        const audioFile = new File([blob], `nisrit-recording.${extension}`, { type: mime });
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setRecording(false);
        if (audioFile.size) await onRecording(audioFile);
      };
      recorder.start();
      setSeconds(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        setSeconds((current) => {
          if (current + 1 >= maxSeconds) {
            window.clearInterval(timerRef.current);
            recorderRef.current?.stop();
            return maxSeconds;
          }
          return current + 1;
        });
      }, 1000);
    } catch {
      setError("Microphone access wasn’t available. You can still type your response.");
    }
  }

  function stop() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }

  return (
    <div className="record-control">
      <button
        className={`button-record${recording ? " is-recording" : ""}`}
        disabled={disabled}
        onClick={recording ? stop : start}
        type="button"
      >
        <span className="record-indicator" />
        {recording ? `Finish recording · ${seconds}s` : label}
      </button>
      {error && <span className="record-error" role="status">{error}</span>}
    </div>
  );
}
