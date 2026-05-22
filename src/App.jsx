import { useState, useCallback } from 'react';
import './App.css';
import ParticleBackground from './components/ParticleBackground';
import Summarizer from './components/Summarizer';
import SummaryCard from './components/SummaryCard';
import HistoryPanel from './components/HistoryPanel';
import AnalysisPanel from './components/AnalysisPanel';
import StatsBar, { updateStats } from './components/StatsBar';
import ThemeToggle from './components/ThemeToggle';
import ShortcutHint from './components/ShortcutHint';
import useKeyboardShortcuts from './hooks/useKeyboardShortcuts';
import { buildApiUrl, getRequestErrorMessage } from './lib/api';

const TONES = [
  { value: 'professional', label: 'Professional 💼' },
  { value: 'casual', label: 'Casual 😎' },
  { value: 'academic', label: 'Academic 🎓' },
  { value: 'creative', label: 'Creative 🎨' },
  { value: 'eli5', label: 'ELI5 🧒' },
];

function App() {
  const [content, setContent] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [summary, setSummary] = useState('');
  const [tags, setTags] = useState([]);
  const [analysisData, setAnalysisData] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [mode, setMode] = useState('brief');
  const [tone, setTone] = useState('professional');
  const [targetLanguage, setTargetLanguage] = useState('English');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('summaryHistory') || '[]');
    } catch {
      return [];
    }
  });

  const handleScrape = async () => {
    if (!urlInput.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(buildApiUrl('/scrape'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlInput })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setContent(data.content);
      setUrlInput('');
    } catch (err) {
      setError(`Scraping error: ${getRequestErrorMessage(err, 'Failed to scrape URL')}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async (textToAnalyze) => {
    try {
      const res = await fetch(buildApiUrl('/analyze'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: textToAnalyze })
      });
      if (res.ok) {
        const data = await res.json();
        setAnalysisData(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSummarize = useCallback(async () => {
    if (!content.trim()) return;
    setLoading(true);
    setError('');
    setSummary('');
    setTags([]);
    setAnalysisData(null);

    try {
      const res = await fetch(buildApiUrl('/summarize'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: content.trim(), mode, tone, targetLanguage }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server error (${res.status})`);
      }

      const data = await res.json();
      setSummary(data.summary);
      setTags(data.tags || []);

      // Update stats
      const originalWords = content.trim().split(/\s+/).length;
      const summaryWords = data.summary.trim().split(/\s+/).length;
      updateStats(originalWords, summaryWords);

      handleAnalyze(content.trim());

      const entry = {
        id: Date.now(),
        original: content.trim().slice(0, 120) + '...',
        summary: data.summary,
        tags: data.tags || [],
        mode,
        tone,
        targetLanguage,
        date: new Date().toLocaleString(),
      };
      const updated = [entry, ...history].slice(0, 20);
      setHistory(updated);
      localStorage.setItem('summaryHistory', JSON.stringify(updated));
    } catch (err) {
      setError(getRequestErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [content, mode, tone, targetLanguage, history]);

  const handleClear = useCallback(() => {
    setContent('');
    setSummary('');
    setTags([]);
    setAnalysisData(null);
    setError('');
    setUrlInput('');
  }, []);

  // Keyboard shortcuts
  useKeyboardShortcuts({
    onSummarize: handleSummarize,
    onClear: handleClear,
    onToggleHistory: () => setHistoryOpen(prev => !prev),
  });

  return (
    <div className="app">
      <ParticleBackground />
      <ThemeToggle />
      <button className="history-toggle" onClick={() => setHistoryOpen(!historyOpen)} title="History">
        {historyOpen ? '✕' : '☰'}
      </button>

      <HistoryPanel
        open={historyOpen}
        history={history}
        onRestore={(e) => { setSummary(e.summary); setTags(e.tags || []); setHistoryOpen(false); }}
        onClear={() => { setHistory([]); localStorage.removeItem('summaryHistory'); }}
        onClose={() => setHistoryOpen(false)}
      />

      <header className="header">
        <div className="header__badge">✦ Powered by AI</div>
        <h1 className="header__title">AI Content Summarizer</h1>
        <p className="header__subtitle">
          Paste text or a URL, pick your tone & style, and get instant AI-powered summaries with analysis.
        </p>
      </header>

      <main className="main">
        <StatsBar />

        <div className="controls-row glass-panel">
          <div className="control-group">
            <label>Mode:</label>
            <select value={mode} onChange={e => setMode(e.target.value)}>
              <option value="brief">Brief ⚡</option>
              <option value="detailed">Detailed 📝</option>
              <option value="bullets">Bullets 📋</option>
              <option value="takeaways">Takeaways 💡</option>
              <option value="tweet">Tweet 🐦</option>
            </select>
          </div>
          <div className="control-group">
            <label>Tone:</label>
            <select value={tone} onChange={e => setTone(e.target.value)}>
              {TONES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
          <div className="control-group">
            <label>Language:</label>
            <select value={targetLanguage} onChange={e => setTargetLanguage(e.target.value)}>
              <option value="English">English</option>
              <option value="Spanish">Spanish</option>
              <option value="French">French</option>
              <option value="German">German</option>
              <option value="Hindi">Hindi</option>
              <option value="Japanese">Japanese</option>
              <option value="Chinese">Chinese</option>
              <option value="Arabic">Arabic</option>
              <option value="Portuguese">Portuguese</option>
              <option value="Telugu">Telugu</option>
            </select>
          </div>
          <div className="url-input-group">
            <input type="url" placeholder="Paste article URL..." value={urlInput} onChange={e => setUrlInput(e.target.value)} />
            <button className="url-fetch-btn" onClick={handleScrape} disabled={loading || !urlInput.trim()}>
              🔗 Fetch
            </button>
          </div>
        </div>

        <Summarizer content={content} setContent={setContent} onSummarize={handleSummarize} loading={loading} />

        {error && <div className="error-toast">{error}</div>}

        {summary && <SummaryCard summary={summary} tags={tags} originalLength={content.trim().split(/\s+/).length} />}
        {analysisData && <AnalysisPanel data={analysisData} />}
      </main>

      <footer className="app-footer">
        <p>Built with ✦ AI • Ctrl+Enter to summarize</p>
      </footer>

      <ShortcutHint />
    </div>
  );
}

export default App;
