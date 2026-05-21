import { useState } from 'react';
import './SummaryCard.css';
import VoicePlayer from './VoicePlayer';

function SummaryCard({ summary, tags, originalLength }) {
  const [copied, setCopied] = useState(false);
  const summaryWordCount = summary.trim().split(/\s+/).length;
  const compressionRatio = originalLength > 0
    ? Math.round((1 - summaryWordCount / originalLength) * 100)
    : 0;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* fallback */ }
  };

  const handleDownload = (format) => {
    const blob = new Blob([summary], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `summary.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="summary-card">
      <div className="summary-card__border-glow" />

      <div className="summary-card__header">
        <div className="summary-card__label">
          <span className="summary-card__icon">✦</span>
          AI Summary
        </div>
        <div className="summary-card__stats">
          <span className="summary-card__stat">{summaryWordCount} words</span>
          <span className="summary-card__stat summary-card__stat--accent">
            {compressionRatio}% shorter
          </span>
        </div>
      </div>

      <p className="summary-card__text">{summary}</p>

      {tags.length > 0 && (
        <div className="summary-card__tags">
          {tags.map((tag, i) => (
            <span key={i} className="summary-card__tag">
              {typeof tag === 'string' ? tag : String(tag)}
            </span>
          ))}
        </div>
      )}

      <div className="summary-card__footer">
        <VoicePlayer text={summary} />
        <div className="export-options">
          <button className="summary-card__btn" onClick={handleCopy}>
            {copied ? '✓ Copied' : '📋 Copy'}
          </button>
          <button className="summary-card__btn" onClick={() => handleDownload('txt')}>⬇️ .txt</button>
          <button className="summary-card__btn" onClick={() => handleDownload('md')}>⬇️ .md</button>
        </div>
      </div>
    </div>
  );
}

export default SummaryCard;
