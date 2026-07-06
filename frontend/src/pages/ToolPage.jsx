import { useState, useRef, useCallback } from "react";
import "./ToolPage.css";

const API_URL = "http://127.0.0.1:8000/api/detect-image";

export default function ToolPage() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [status, setStatus] = useState("idle");
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  const handleFile = useCallback((selected) => {
    if (!selected) return;
    const validTypes = ["image/jpeg", "image/png", "image/jpg"];
    if (!validTypes.includes(selected.type)) {
      setErrorMsg("Only JPG or PNG images are supported.");
      setStatus("error");
      return;
    }
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setResult(null);
    setStatus("idle");
    setErrorMsg("");
  }, []);

  const runAnalysis = async () => {
    if (!file) return;
    setStatus("scanning");
    setErrorMsg("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(API_URL, { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Analysis failed.");
      }

      setTimeout(() => {
        setResult(data.result);
        setStatus("done");
      }, 1400);
    } catch (err) {
      setErrorMsg(
        err.message === "Failed to fetch"
          ? "Can't reach the backend. Make sure the server is running on port 8000."
          : err.message
      );
      setStatus("error");
    }
  };

  const reset = () => {
    setFile(null);
    setPreviewUrl(null);
    setResult(null);
    setStatus("idle");
    setErrorMsg("");
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  return (
    <div className="page">
      <main className="main">
        <section className="intro">
          <p className="eyebrow">Media Authenticity Verification</p>
          <h1>Upload an image. We'll tell you what's real.</h1>
          <p className="sub">
            Veritas AI runs three independent forensic checks — compression
            analysis, frequency signature detection, and facial region
            consistency — to flag signs of digital manipulation.
          </p>
        </section>

        <section
          className={`dropzone ${isDragging ? "dropzone--active" : ""} ${file ? "dropzone--filled" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          onClick={() => !file && inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png"
            hidden
            onChange={(e) => handleFile(e.target.files[0])}
          />

          {!file && (
            <div className="dropzone-empty">
              <div className="upload-icon">⇪</div>
              <p className="dz-title">Drop an image here</p>
              <p className="dz-sub">or click to browse · JPG, PNG</p>
            </div>
          )}

          {file && (
            <div className="preview-wrap">
              <div className={`scan-frame ${status === "scanning" ? "is-scanning" : ""}`}>
                <img src={previewUrl} alt="Upload preview" className="preview-img" />
                {status === "scanning" && <div className="scan-line" />}
                {status === "scanning" && (
                  <div className="scan-grid" aria-hidden="true" />
                )}
              </div>

              <div className="preview-meta">
                <div>
                  <p className="file-name">{file.name}</p>
                  <p className="file-size">{(file.size / 1024).toFixed(0)} KB</p>
                </div>
                <div className="preview-actions">
                  {status !== "scanning" && (
                    <button className="btn btn-ghost" onClick={reset}>
                      Remove
                    </button>
                  )}
                  {status === "idle" && (
                    <button className="btn btn-primary" onClick={runAnalysis}>
                      Analyze image
                    </button>
                  )}
                  {status === "scanning" && (
                    <button className="btn btn-primary btn-disabled" disabled>
                      <span className="spinner" /> Scanning…
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {status === "error" && (
          <div className="error-banner">
            <strong>Analysis couldn't complete.</strong> {errorMsg}
          </div>
        )}

        {status === "done" && result && <ResultReport result={result} onReset={reset} />}
      </main>

      <footer className="footer">
        Forensic-signal based detection · not a substitute for verified provenance
      </footer>
    </div>
  );
}

function ResultReport({ result, onReset }) {
  const isFake = result.verdict === "Likely Fake";

  return (
    <section className={`report ${isFake ? "report--fake" : "report--real"}`}>
      <div className="report-header">
        <div>
          <p className="report-eyebrow">Verdict</p>
          <h2 className="report-verdict">
            {isFake ? "⚠ Likely Manipulated" : "✓ Likely Authentic"}
          </h2>
        </div>
        <div className="confidence-ring">
          <svg viewBox="0 0 100 100" className="ring-svg">
            <circle cx="50" cy="50" r="42" className="ring-track" />
            <circle
              cx="50" cy="50" r="42"
              className="ring-fill"
              style={{
                strokeDasharray: 264,
                strokeDashoffset: 264 - (264 * result.confidence) / 100,
              }}
            />
          </svg>
          <div className="ring-label">
            <span className="ring-value">{result.confidence}%</span>
            <span className="ring-caption">confidence</span>
          </div>
        </div>
      </div>

      <div className="report-body">
        <p className="report-label">Forensic breakdown</p>
        <div className="signal-list">
          {result.breakdown.map((item, i) => (
            <SignalRow key={i} item={item} />
          ))}
        </div>
      </div>

      <button className="btn btn-ghost report-reset" onClick={onReset}>
        Analyze another image
      </button>
    </section>
  );
}

function SignalRow({ item }) {
  const level = item.score >= 60 ? "high" : item.score >= 30 ? "mid" : "low";
  return (
    <div className="signal-row">
      <div className="signal-row-top">
        <span className="signal-name">{item.technique}</span>
        <span className={`signal-score signal-score--${level}`}>
          {item.score.toFixed(1)}
        </span>
      </div>
      <div className="signal-bar-track">
        <div
          className={`signal-bar-fill signal-bar-fill--${level}`}
          style={{ width: `${Math.min(item.score, 100)}%` }}
        />
      </div>
      <p className="signal-detail">{item.detail}</p>
    </div>
  );
}