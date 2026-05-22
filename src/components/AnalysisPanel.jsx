import './AnalysisPanel.css';

export default function AnalysisPanel({ data }) {
  if (!data) return null;

  const { sentiment, readability, topics, keyPhrases, wordFrequency } = data;

  return (
    <div className="analysis-panel glass-panel slide-up">
      <h3>Content Analysis</h3>
      
      <div className="analysis-grid">
        <div className="analysis-card">
          <h4>Sentiment</h4>
          <div className="sentiment-display">
            <span className="emoji">{sentiment?.emoji}</span>
            <span className="label">{sentiment?.label}</span>
          </div>
        </div>

        <div className="analysis-card">
          <h4>Readability</h4>
          <div className={`readability-badge level-${readability?.level?.toLowerCase()}`}>
            {readability?.level} (Grade {readability?.gradeLevel})
          </div>
        </div>

        <div className="analysis-card topics-card">
          <h4>Key Topics</h4>
          <div className="chips">
            {topics?.map((t, i) => <span key={i} className="chip">{t}</span>)}
          </div>
        </div>
      </div>

      {wordFrequency && Object.keys(wordFrequency).length > 0 && (
        <div className="word-freq-chart">
          <h4>Top Words</h4>
          {Object.entries(wordFrequency).map(([word, count]) => (
            <div key={word} className="freq-bar-container">
              <span className="word">{word}</span>
              <div className="bar-wrapper">
                <div className="bar" style={{ width: `${(count / Math.max(...Object.values(wordFrequency))) * 100}%` }}></div>
              </div>
              <span className="count">{count}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
