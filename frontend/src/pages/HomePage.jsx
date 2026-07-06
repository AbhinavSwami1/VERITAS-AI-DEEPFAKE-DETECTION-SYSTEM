import { Link } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import "./HomePage.css";

const GLOSSARY = [
  {
    term: "Verdict",
    plain: "The final answer: is the image likely real or likely manipulated? The model's overall conclusion after weighing all evidence.",
  },
  {
    term: "Confidence",
    plain: "How sure the system is about its verdict, from 0-100%. A 99% confidence means the model is very certain; 55% means it's a close call.",
  },
  {
    term: "Fake Probability",
    plain: "The raw percentage chance, according to the AI model, that the image is manipulated. Confidence just reframes this around whichever side won.",
  },
  {
    term: "Error Level Analysis",
    plain: "Checks if parts of the image were compressed differently than others — a fingerprint often left behind when a face or object is pasted in.",
  },
  {
    term: "Frequency Domain Analysis",
    plain: "Looks at the image's underlying mathematical pattern. AI-generated images often leave faint, unnatural patterns that real photos don't have.",
  },
  {
    term: "Facial Region Consistency",
    plain: "Compares the sharpness of a detected face against its surroundings. Face-swapped images often mismatch subtly at the blend boundary.",
  },
];

export default function HomePage() {
  return (
    <div className="home">
      <section className="hero">
        <p className="hero-eyebrow">Media Authenticity Verification</p>
        <h1 className="hero-title">
          See through what's <span className="accent-real">real</span> and
          what's <span className="accent-fake">manipulated</span>.
        </h1>
        <p className="hero-sub">
          Veritas AI combines a fine-tuned deep learning model with classical
          forensic analysis to detect AI-generated and manipulated images —
          and explains exactly why, in plain language.
        </p>
        <Link to="/tool" className="btn btn-primary btn-lg">
          Try the tool →
        </Link>

        <div className="stat-strip">
          <div className="stat">
            <span className="stat-value">97.94%</span>
            <span className="stat-label">validation accuracy</span>
          </div>
          <div className="stat-divider" />
          <div className="stat">
            <span className="stat-value">120K</span>
            <span className="stat-label">training images</span>
          </div>
          <div className="stat-divider" />
          <div className="stat">
            <span className="stat-value">3</span>
            <span className="stat-label">forensic techniques</span>
          </div>
        </div>
      </section>

      <Reveal>
        <section className="steps">
          <p className="section-eyebrow">How it works</p>
          <div className="steps-grid">
            <div className="step-card">
              <span className="step-num">01</span>
              <h3>Upload</h3>
              <p>Drop in any JPG or PNG — a photo, a screenshot, an AI-generated face, anything.</p>
            </div>
            <div className="step-connector" aria-hidden="true" />
            <div className="step-card">
              <span className="step-num">02</span>
              <h3>Analyze</h3>
              <p>A fine-tuned ResNet18 model runs its verdict while three forensic checks gather supporting evidence.</p>
            </div>
            <div className="step-connector" aria-hidden="true" />
            <div className="step-card">
              <span className="step-num">03</span>
              <h3>Understand</h3>
              <p>Get a verdict with a confidence score, plus a plain-language breakdown of every signal behind it.</p>
            </div>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="examples">
          <p className="section-eyebrow">What a result looks like</p>
          <div className="examples-grid">
            <ExampleCard
              verdict="Likely Real"
              isFake={false}
              confidence={99.13}
              rows={[
                { name: "Error Level Analysis", score: 8.2, level: "low" },
                { name: "Frequency Domain Analysis", score: 21.4, level: "low" },
                { name: "Facial Region Consistency", score: 4.1, level: "low" },
              ]}
            />
            <ExampleCard
              verdict="Likely Manipulated"
              isFake={true}
              confidence={99.11}
              rows={[
                { name: "Error Level Analysis", score: 12.1, level: "low" },
                { name: "Frequency Domain Analysis", score: 79.3, level: "high" },
                { name: "Facial Region Consistency", score: 5.7, level: "low" },
              ]}
            />
          </div>
          <p className="examples-note">
            Both examples are real outputs from Veritas AI — a genuine photo, and an
            AI-generated face from <span className="mono">thispersondoesnotexist.com</span>.
          </p>
        </section>
      </Reveal>

      <Reveal>
        <section className="glossary">
          <p className="section-eyebrow">Understanding every term</p>
          <h2 className="glossary-title">No black boxes — every number, explained.</h2>
          <div className="glossary-grid">
            {GLOSSARY.map((item) => (
              <div className="glossary-card" key={item.term}>
                <h4>{item.term}</h4>
                <p>{item.plain}</p>
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="final-cta">
          <h2>Ready to check an image?</h2>
          <Link to="/tool" className="btn btn-primary btn-lg">
            Try the tool →
          </Link>
        </section>
      </Reveal>

      <footer className="footer">
        Forensic-signal based detection · not a substitute for verified provenance
      </footer>
    </div>
  );
}

function ExampleCard({ verdict, isFake, confidence, rows }) {
  return (
    <div className={`ex-report ${isFake ? "ex-report--fake" : "ex-report--real"}`}>
      <div className="ex-report-header">
        <div>
          <p className="ex-eyebrow">Verdict</p>
          <h3 className="ex-verdict">{isFake ? "⚠ " + verdict : "✓ " + verdict}</h3>
        </div>
        <div className="ex-confidence">
          <span className="ex-confidence-value">{confidence}%</span>
          <span className="ex-confidence-label">confidence</span>
        </div>
      </div>
      <div className="ex-rows">
        {rows.map((r) => (
          <div className="ex-row" key={r.name}>
            <div className="ex-row-top">
              <span className="ex-row-name">{r.name}</span>
              <span className={`ex-row-score ex-row-score--${r.level}`}>{r.score}</span>
            </div>
            <div className="ex-bar-track">
              <div
                className={`ex-bar-fill ex-bar-fill--${r.level}`}
                style={{ width: `${Math.min(r.score, 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}