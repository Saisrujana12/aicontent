import { useState, useCallback } from 'react';
import './App.css';
import Summarizer from './components/Summarizer';
import SummaryCard from './components/SummaryCard';
import HistoryPanel from './components/HistoryPanel';
import AnalysisPanel from './components/AnalysisPanel';
import Auth from './components/Auth';
import ThemeToggle from './components/ThemeToggle';
import { useAuth } from './context/AuthContext';
import { buildApiUrl, getRequestErrorMessage } from './lib/api';

function App() {
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [summary, setSummary] = useState('');
  const [tags, setTags] = useState([]);
  const [analysisData, setAnalysisData] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [mode, setMode] = useState('brief');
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
      setUrlInput(''); // clear url input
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
        body: JSON.stringify({ content: content.trim(), mode, targetLanguage }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server error (${res.status})`);
      }

      const data = await res.json();
      setSummary(data.summary);
      setTags(data.tags || []);

      handleAnalyze(content.trim());

      const entry = {
        id: Date.now(),
        original: content.trim().slice(0, 120) + '...',
        summary: data.summary,
        tags: data.tags || [],
        mode,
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
  }, [content, mode, targetLanguage, history]);

  return (
    <div className="app">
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
        <h1 className="header__title">AI Content Summarizer</h1>
        <p className="header__subtitle">Paste text or a URL, analyze, and generate voice summaries.</p>
      </header>

      <main className="main">
        <Auth />

        {user && (
          <>
            <div className="controls-row glass-panel" style={{ padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div>
                <label>Mode: </label>
                <select value={mode} onChange={e => setMode(e.target.value)} style={{ padding: '0.3rem', borderRadius: '4px' }}>
                  <option value="brief">Brief ⚡</option>
                  <option value="detailed">Detailed 📝</option>
                  <option value="bullets">Bullets 📋</option>
                  <option value="takeaways">Takeaways 💡</option>
                  <option value="tweet">Tweet 🐦</option>
                </select>
              </div>
              <div>
                <label>Language: </label>
                <select value={targetLanguage} onChange={e => setTargetLanguage(e.target.value)} style={{ padding: '0.3rem', borderRadius: '4px' }}>
                  <option value="English">English</option>
                  <option value="Spanish">Spanish</option>
                  <option value="French">French</option>
                  <option value="German">German</option>
                  <option value="Hindi">Hindi</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flex: 1, minWidth: '200px' }}>
                <input type="url" placeholder="Paste Article URL here..." value={urlInput} onChange={e => setUrlInput(e.target.value)} style={{ flex: 1, padding: '0.5rem', borderRadius: '4px', border: 'none' }} />
                <button onClick={handleScrape} disabled={loading} style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>Fetch URL</button>
              </div>
            </div>

            <Summarizer content={content} setContent={setContent} onSummarize={handleSummarize} loading={loading} />

            {error && <div className="error-toast">{error}</div>}

            {summary && <SummaryCard summary={summary} tags={tags} originalLength={content.trim().split(/\s+/).length} />}
            {analysisData && <AnalysisPanel data={analysisData} />}
          </>
        )}
      </main>
    </div>
  );
}

export default App;
