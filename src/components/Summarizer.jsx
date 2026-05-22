import { useRef, useState } from 'react';
import './Summarizer.css';

function Summarizer({ content, setContent, onSummarize, loading }) {
  const fileRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setContent(text);
    } catch {
      /* clipboard permission denied */
    }
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setContent(ev.target.result);
    reader.readAsText(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('text/') || /\.(txt|md|csv|json)$/i.test(file.name))) {
      const reader = new FileReader();
      reader.onload = (ev) => setContent(ev.target.result);
      reader.readAsText(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  return (
    <div className="summarizer">
      <div
        className={`summarizer__textarea-wrap ${dragOver ? 'summarizer__textarea-wrap--dragover' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <textarea
          className="summarizer__textarea"
          placeholder="Paste your text, article, or document here... or drag & drop a file ✦"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={8}
          disabled={loading}
        />
        {dragOver && (
          <div className="summarizer__drop-overlay">
            <div className="summarizer__drop-icon">📄</div>
            <div className="summarizer__drop-text">Drop your file here</div>
          </div>
        )}
        <span className="summarizer__count">
          {wordCount} word{wordCount !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="summarizer__actions">
        <div className="summarizer__secondary-actions">
          <button className="summarizer__btn-icon" onClick={handlePaste} title="Paste from clipboard" disabled={loading}>
            📋
          </button>
          <button className="summarizer__btn-icon" onClick={() => fileRef.current?.click()} title="Upload .txt file" disabled={loading}>
            📁
          </button>
          <input ref={fileRef} type="file" accept=".txt,.md,.csv,.json" onChange={handleFile} hidden />
          {content && (
            <button className="summarizer__btn-icon" onClick={() => setContent('')} title="Clear" disabled={loading}>
              ✕
            </button>
          )}
        </div>

        <button
          className="summarizer__btn-primary"
          onClick={onSummarize}
          disabled={loading || !content.trim()}
        >
          {loading ? (
            <span className="summarizer__spinner" />
          ) : (
            <>✦ Summarize</>
          )}
        </button>
      </div>
    </div>
  );
}

export default Summarizer;
