import { useState, useEffect, useRef } from 'react';
import './SummaryCard.css';
import VoicePlayer from './VoicePlayer';

function SummaryCard({ summary, tags, originalLength }) {
  const [copied, setCopied] = useState(false);
  const [displayText, setDisplayText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const indexRef = useRef(0);
  const summaryRef = useRef(summary);

  const summaryWordCount = summary.trim().split(/\s+/).length;
  const compressionRatio = originalLength > 0
    ? Math.round((1 - summaryWordCount / originalLength) * 100)
    : 0;

  // Typewriter effect
  useEffect(() => {
    summaryRef.current = summary;
    indexRef.current = 0;
    setDisplayText('');
    setIsTyping(true);

    const interval = setInterval(() => {
      indexRef.current += 1;
      if (indexRef.current >= summaryRef.current.length) {
        setDisplayText(summaryRef.current);
        setIsTyping(false);
        clearInterval(interval);
      } else {
        setDisplayText(summaryRef.current.slice(0, indexRef.current));
      }
    }, 12);

    return () => clearInterval(interval);
  }, [summary]);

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

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'AI Summary',
          text: summary,
        });
      } catch { /* user cancelled */ }
    } else {
      handleCopy();
    }
  };

  const handleTwitterShare = () => {
    const text = summary.length > 240 ? summary.slice(0, 237) + '...' : summary;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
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

      <p className="summary-card__text">
        {displayText}
        {isTyping && <span className="summary-card__cursor">|</span>}
      </p>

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
          <button className="summary-card__btn summary-card__btn--share" onClick={handleShare}>🔗 Share</button>
          <button className="summary-card__btn summary-card__btn--twitter" onClick={handleTwitterShare}>𝕏 Tweet</button>
        </div>
      </div>
    </div>
  );
}

export default SummaryCard;
