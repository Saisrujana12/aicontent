import './HistoryPanel.css';

function HistoryPanel({ open, history, onRestore, onClear, onClose }) {
  return (
    <>
      {/* Backdrop */}
      {open && <div className="history-backdrop" onClick={onClose} />}

      <aside className={`history-panel ${open ? 'history-panel--open' : ''}`}>
        <div className="history-panel__header">
          <h2 className="history-panel__title">History</h2>
          {history.length > 0 && (
            <button className="history-panel__clear" onClick={onClear}>
              Clear all
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="history-panel__empty">No summaries yet</p>
        ) : (
          <ul className="history-panel__list">
            {history.map((entry) => (
              <li
                key={entry.id}
                className="history-panel__item"
                onClick={() => onRestore(entry)}
              >
                <span className="history-panel__item-date">{entry.date}</span>
                <p className="history-panel__item-text">{entry.original}</p>
                {entry.tags?.length > 0 && (
                  <div className="history-panel__item-tags">
                    {entry.tags.slice(0, 3).map((t, i) => (
                      <span key={i} className="history-panel__item-tag">{t}</span>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </aside>
    </>
  );
}

export default HistoryPanel;
