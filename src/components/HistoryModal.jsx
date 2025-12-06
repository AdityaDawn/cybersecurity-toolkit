import { useState, useEffect } from 'react';
import { authAPI } from '../utils/api';

export function HistoryModal({ onClose }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await authAPI.getHistory();
      setHistory(data.history || []);
    } catch (err) {
      setError(err.message || 'Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Unknown';
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      return date.toLocaleString();
    } catch {
      return 'Unknown';
    }
  };

  const getToolName = (toolId) => {
    const toolNames = {
      'password-checker': 'Password Breach Checker',
      'url-phishing': 'URL Phishing Detector',
      'file-malware': 'File Malware Analyzer',
      'network-info': 'Network Info Viewer',
      'email-analyzer': 'Email Phishing Analyzer',
    };
    return toolNames[toolId] || toolId;
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-slate-50">Tool Usage History</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="text-center py-8 text-slate-400">Loading history...</div>
          ) : error ? (
            <div className="p-4 bg-red-500/10 border border-red-500/50 rounded-lg text-red-400">
              {error}
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              No tool usage history yet. Start using tools to see your history here.
            </div>
          ) : (
            <div className="space-y-2">
              {history.map((entry, index) => (
                <div
                  key={index}
                  className="p-4 bg-slate-800/50 border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-slate-200 font-medium">
                        {getToolName(entry.toolId)}
                      </h3>
                      {entry.input && (
                        <p className="text-sm text-slate-400 mt-1 break-words">
                          Input: {typeof entry.input === 'string' ? entry.input : JSON.stringify(entry.input)}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 mt-2">
                        {formatDate(entry.timestamp)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors text-slate-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

