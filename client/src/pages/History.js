import React, { useMemo, useState } from 'react';
import { TrashIcon } from '@heroicons/react/24/outline';

function loadHistory() {
  try {
    const raw = localStorage.getItem('scanHistory');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(items) {
  localStorage.setItem('scanHistory', JSON.stringify(items));
}

const History = () => {
  const [selectedId, setSelectedId] = useState(null);
  const [items, setItems] = useState(() => loadHistory());

  const selected = useMemo(() => items.find((x) => x.id === selectedId) || null, [items, selectedId]);

  const clearHistory = () => {
    saveHistory([]);
    setItems([]);
    setSelectedId(null);
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-8 rounded-lg shadow-md flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Scan History</h1>
          <p className="mt-2 text-gray-600">Your previous URL scans are stored locally in this browser.</p>
        </div>
        <button
          type="button"
          onClick={clearHistory}
          className="inline-flex items-center px-3 py-2 rounded-md bg-red-50 text-red-700 hover:bg-red-100 border border-red-200"
          disabled={items.length === 0}
        >
          <TrashIcon className="h-5 w-5 mr-2" />
          Clear
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold text-gray-900">Scans</h2>
          <div className="mt-4">
            {items.length === 0 ? (
              <p className="text-gray-600">No scans yet. Run an analysis on the Dashboard to populate history.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {items
                  .slice()
                  .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`w-full text-left py-3 px-2 rounded-md hover:bg-gray-50 ${selectedId === item.id ? 'bg-blue-50' : ''}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{item.url}</p>
                          <p className="text-xs text-gray-500">{item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}</p>
                        </div>
                        <div className="ml-4 flex-shrink-0">
                          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${item.isSafe ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {item.isSafe ? 'Safe' : 'Unsafe'}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold text-gray-900">Details</h2>
          <div className="mt-4">
            {!selected ? (
              <p className="text-gray-600">Select a scan to see details.</p>
            ) : (
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-gray-900">URL</p>
                  <p className="text-sm text-gray-700 break-all">{selected.url}</p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-gray-50 p-3 rounded-md">
                    <p className="text-xs text-gray-500">Phishing</p>
                    <p className="text-lg font-semibold text-gray-900">{selected.analysis?.phishingScore ?? '-'}</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-md">
                    <p className="text-xs text-gray-500">Malware</p>
                    <p className="text-lg font-semibold text-gray-900">{selected.analysis?.malwareScore ?? '-'}</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-md">
                    <p className="text-xs text-gray-500">Suspicious</p>
                    <p className="text-lg font-semibold text-gray-900">{selected.analysis?.suspiciousContent ?? '-'}</p>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Raw payload</p>
                  <pre className="text-xs bg-gray-50 p-3 rounded-md overflow-auto max-h-72">
{JSON.stringify(selected, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default History;
