import React, { useMemo, useState } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';
import { Line } from 'react-chartjs-2';
import { evaluateDataset } from '../api';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

function parseLabel(raw) {
  if (raw === undefined || raw === null) return 0;
  const v = String(raw).trim().toLowerCase();
  if (v === '1' || v === 'true' || v === 'phishing' || v === 'malicious') return 1;
  return 0;
}

function parseDataset(text) {
  const trimmed = (text || '').trim();
  if (!trimmed) return [];

  // JSON mode: [{"url": "...", "label": 0/1}]
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      return arr
        .map((x) => ({ url: x?.url, label: parseLabel(x?.label) }))
        .filter((x) => typeof x.url === 'string' && x.url.trim().length > 0);
    } catch {
      // fall through to CSV
    }
  }

  // CSV mode: url,label (header optional)
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rows = [];
  for (const line of lines) {
    if (line.toLowerCase().startsWith('url,')) continue;
    const idx = line.lastIndexOf(',');
    if (idx === -1) continue;
    const url = line.slice(0, idx).trim();
    const label = line.slice(idx + 1).trim();
    if (!url) continue;
    rows.push({ url, label: parseLabel(label) });
  }
  return rows;
}

function formatPct(x) {
  if (typeof x !== 'number' || Number.isNaN(x)) return '-';
  return `${(x * 100).toFixed(2)}%`;
}

const Metrics = () => {
  const [threshold, setThreshold] = useState(60);
  const [input, setInput] = useState(
    'url,label\nhttps://example.com/login,1\nhttps://www.youtube.com/,0\nhttps://secure-account-update.xyz/verify,1'
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const items = useMemo(() => parseDataset(input), [input]);

  const onEvaluate = async (e) => {
    e.preventDefault();
    setError('');

    if (items.length === 0) {
      setError('Please provide at least 1 labeled row. Format: url,label');
      return;
    }

    setIsLoading(true);
    try {
      const data = await evaluateDataset(items, Number(threshold));
      setResult(data);
    } catch (err) {
      const message = err?.response?.data?.error || err?.message || 'Failed to evaluate dataset';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const rocData = useMemo(() => {
    const roc = Array.isArray(result?.roc) ? result.roc : [];
    const points = roc
      .slice()
      .sort((a, b) => (a.fpr ?? 0) - (b.fpr ?? 0))
      .map((p) => ({ x: Number(p.fpr ?? 0), y: Number(p.tpr ?? 0), threshold: p.threshold }));

    return {
      datasets: [
        {
          label: 'ROC curve (TPR vs FPR)',
          data: points,
          borderColor: 'rgba(37, 99, 235, 1)',
          backgroundColor: 'rgba(37, 99, 235, 0.15)',
          pointRadius: 2,
          tension: 0.15,
        },
      ],
    };
  }, [result]);

  const rocOptions = {
    responsive: true,
    maintainAspectRatio: false,
    parsing: false,
    scales: {
      x: { type: 'linear', min: 0, max: 1, title: { display: true, text: 'False Positive Rate (FPR)' } },
      y: { min: 0, max: 1, title: { display: true, text: 'True Positive Rate (TPR)' } },
    },
    plugins: {
      legend: { display: true },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const p = ctx.raw;
            return `FPR=${p.x.toFixed(2)}, TPR=${p.y.toFixed(2)} (thr=${p.threshold})`;
          },
        },
      },
    },
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-8 rounded-lg shadow-md">
        <h1 className="text-3xl font-bold text-gray-900">Model Metrics</h1>
        <p className="mt-2 text-gray-600">
          Evaluate the phishing detector using labeled URLs to compute Precision, Recall, F1, and ROC-AUC.
        </p>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <form onSubmit={onEvaluate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-900">Dataset (CSV or JSON)</label>
              <p className="text-xs text-gray-500 mt-1">CSV format: url,label where label is 1 (phishing) or 0 (benign).</p>
              <textarea
                className="mt-2 w-full h-44 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-xs"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                spellCheck={false}
              />
              <p className="mt-2 text-xs text-gray-500">Parsed rows: {items.length}</p>
              {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900">Threshold</label>
              <p className="text-xs text-gray-500 mt-1">If score is greater than or equal to the threshold, we predict phishing.</p>
              <input
                type="number"
                min={0}
                max={100}
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className="mt-2 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <button
                type="submit"
                disabled={isLoading}
                className={`mt-4 w-full px-4 py-2 rounded-md text-white font-medium ${isLoading ? 'bg-blue-400' : 'bg-blue-600 hover:bg-blue-700'} transition-colors`}
              >
                {isLoading ? 'Evaluating...' : 'Evaluate'}
              </button>

              <div className="mt-4 text-xs text-gray-600">
                <p className="font-semibold text-gray-900">Definitions</p>
                <p>Precision: flagged that are actually phishing</p>
                <p>Recall: phishing you caught</p>
                <p>F1: harmonic mean of precision & recall</p>
                <p>ROC-AUC: threshold-free ranking quality</p>
              </div>
            </div>
          </div>
        </form>
      </div>

      {result && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold text-gray-900">Scores</h2>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-500">Precision</p>
                  <p className="text-2xl font-bold text-gray-900">{formatPct(result.metrics?.precision)}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-500">Recall</p>
                  <p className="text-2xl font-bold text-gray-900">{formatPct(result.metrics?.recall)}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-500">F1</p>
                  <p className="text-2xl font-bold text-gray-900">{formatPct(result.metrics?.f1)}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-500">ROC-AUC</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {typeof result.metrics?.rocAuc === 'number' ? result.metrics.rocAuc.toFixed(4) : '-'}
                  </p>
                </div>
              </div>

              <h3 className="mt-6 text-lg font-semibold text-gray-900">Confusion Matrix</h3>
              <div className="mt-3 grid grid-cols-2 gap-4">
                <div className="bg-green-50 border border-green-100 p-4 rounded-lg">
                  <p className="text-xs text-green-700">TP (phishing caught)</p>
                  <p className="text-2xl font-bold text-green-900">{result.counts?.tp ?? 0}</p>
                </div>
                <div className="bg-red-50 border border-red-100 p-4 rounded-lg">
                  <p className="text-xs text-red-700">FP (false alarms)</p>
                  <p className="text-2xl font-bold text-red-900">{result.counts?.fp ?? 0}</p>
                </div>
                <div className="bg-green-50 border border-green-100 p-4 rounded-lg">
                  <p className="text-xs text-green-700">TN (benign ok)</p>
                  <p className="text-2xl font-bold text-green-900">{result.counts?.tn ?? 0}</p>
                </div>
                <div className="bg-red-50 border border-red-100 p-4 rounded-lg">
                  <p className="text-xs text-red-700">FN (missed phishing)</p>
                  <p className="text-2xl font-bold text-red-900">{result.counts?.fn ?? 0}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold text-gray-900">ROC Curve</h2>
              <div className="mt-4 h-80">
                <Line data={rocData} options={rocOptions} />
              </div>
              <p className="mt-3 text-xs text-gray-600">
                ROC curve is computed by sweeping thresholds over the phishing score.
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold text-gray-900">Per‑URL Results</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-sm text-left">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                  <tr>
                    <th className="px-4 py-2">URL</th>
                    <th className="px-4 py-2">Label</th>
                    <th className="px-4 py-2">Score</th>
                    <th className="px-4 py-2">Predicted</th>
                    <th className="px-4 py-2">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row, idx) => {
                    const score = result?.perUrl?.[idx]?.score ?? '-';
                    const predicted = typeof score === 'number' && score >= threshold ? 1 : 0;
                    const label = row.label;
                    let resultCell;
                    if (predicted === 1 && label === 1) resultCell = <span className="text-green-700 font-semibold">TP</span>;
                    else if (predicted === 1 && label === 0) resultCell = <span className="text-red-700 font-semibold">FP</span>;
                    else if (predicted === 0 && label === 0) resultCell = <span className="text-green-700 font-semibold">TN</span>;
                    else resultCell = <span className="text-red-700 font-semibold">FN</span>;
                    return (
                      <tr key={idx} className="border-b">
                        <td className="px-4 py-2 font-mono break-all">{row.url}</td>
                        <td className="px-4 py-2">{label === 1 ? 'Phishing' : 'Benign'}</td>
                        <td className="px-4 py-2">{typeof score === 'number' ? score.toFixed(2) : '-'}</td>
                        <td className="px-4 py-2">{predicted === 1 ? 'Phishing' : 'Benign'}</td>
                        <td className="px-4 py-2">{resultCell}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Metrics;
