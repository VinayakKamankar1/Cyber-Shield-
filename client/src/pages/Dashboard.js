import React, { useMemo, useState } from 'react';
import { ShieldCheckIcon, ExclamationTriangleIcon, LockClosedIcon, GlobeAltIcon } from '@heroicons/react/24/outline';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { analyzeUrl as analyzeUrlApi } from '../api';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const Dashboard = () => {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState('');

  const safeAnalysis = analysis?.analysis || analysis?.result?.analysis || null;

  const saveToHistory = (payload) => {
    try {
      const raw = localStorage.getItem('scanHistory');
      const existing = raw ? JSON.parse(raw) : [];
      const list = Array.isArray(existing) ? existing : [];
      const item = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        createdAt: new Date().toISOString(),
        url: payload?.url,
        isSafe: Boolean(payload?.isSafe),
        analysis: payload?.analysis || null,
      };
      const next = [item, ...list].slice(0, 50);
      localStorage.setItem('scanHistory', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const onAnalyzeSubmit = async (e) => {
    e.preventDefault();
    if (!url) {
      setError('Please enter a URL to analyze');
      return;
    }

    setIsLoading(true);
    setError('');
    
    try {
      // Simulate 3-4 second processing delay for better UX visibility
      await new Promise(resolve => setTimeout(resolve, 3500));
      const data = await analyzeUrlApi(url);
      setAnalysis(data);
      saveToHistory(data);
    } catch (err) {
      const message = err?.response?.data?.error || err?.message || 'Failed to analyze URL. Please try again.';
      setError(message);
      console.error('Error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const getSafetyColor = (score) => {
    if (score >= 70) return 'text-green-600';
    if (score >= 40) return 'text-yellow-500';
    return 'text-red-600';
  };

  const getSafetyText = (score) => {
    if (score >= 70) return 'Safe';
    if (score >= 40) return 'Suspicious';
    return 'Dangerous';
  };

  const chartData = useMemo(() => {
    const phishing = Number(safeAnalysis?.phishingScore ?? 0);
    const malware = Number(safeAnalysis?.malwareScore ?? 0);
    const suspicious = Number(safeAnalysis?.suspiciousContent ?? 0);

    return {
      labels: ['Phishing', 'Malware', 'Suspicious Content'],
      datasets: [
        {
          label: 'Threat Level (%)',
          data: [phishing, malware, suspicious],
          backgroundColor: [
            'rgba(255, 99, 132, 0.7)',
            'rgba(54, 162, 235, 0.7)',
            'rgba(255, 206, 86, 0.7)'
          ],
          borderColor: [
            'rgba(255, 99, 132, 1)',
            'rgba(54, 162, 235, 1)',
            'rgba(255, 206, 86, 1)'
          ],
          borderWidth: 1,
        },
      ],
    };
  }, [safeAnalysis?.phishingScore, safeAnalysis?.malwareScore, safeAnalysis?.suspiciousContent]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        title: {
          display: true,
          text: 'Threat Level (%)'
        }
      },
      x: {
        title: {
          display: true,
          text: 'Threat Type'
        }
      }
    },
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">URL Security Analyzer</h1>
        <p className="text-gray-600 mb-6">
          Enter a URL to check for security threats, phishing attempts, and malicious content.
        </p>
        
        <form onSubmit={onAnalyzeSubmit} className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-grow sm:flex-grow-0 sm:w-3/5">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Enter URL (e.g., https://example.com)"
              className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isLoading}
            />
            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          </div>
          <button
            type="submit"
            disabled={!url || isLoading}
            className={`w-full sm:w-2/5 px-6 py-3 rounded-lg text-white font-medium text-base transition-colors ${
              isLoading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {isLoading ? (
              <div className="flex items-center justify-center">
                <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                </svg>
                Analyzing...
              </div>
            ) : (
              'Analyze'
            )}
          </button>
        </form>
      </div>

      {analysis && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Analysis Results</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-center mb-2">
                  <GlobeAltIcon className="h-6 w-6 text-blue-500 mr-2" />
                  <h3 className="font-medium">URL</h3>
                </div>
                <p className="text-sm text-gray-600 break-all">{analysis?.url || url}</p>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-center mb-2">
                  <ShieldCheckIcon className="h-6 w-6 text-green-500 mr-2" />
                  <h3 className="font-medium">Safety Status</h3>
                </div>
                <p className={`text-lg font-semibold ${getSafetyColor(100 - Number(safeAnalysis?.phishingScore ?? 0))}`}>
                  {getSafetyText(100 - Number(safeAnalysis?.phishingScore ?? 0))}
                </p>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-center mb-2">
                  <ExclamationTriangleIcon className="h-6 w-6 text-yellow-500 mr-2" />
                  <h3 className="font-medium">Threat Level</h3>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div 
                    className={`h-2.5 rounded-full ${Number(safeAnalysis?.phishingScore ?? 0) > 70 ? 'bg-red-600' : Number(safeAnalysis?.phishingScore ?? 0) > 40 ? 'bg-yellow-500' : 'bg-green-500'}`}
                    style={{ width: `${Number(safeAnalysis?.phishingScore ?? 0)}%` }}
                  ></div>
                </div>
                <p className="text-sm text-gray-600 mt-1">{Number(safeAnalysis?.phishingScore ?? 0)}%</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Threat Analysis</h2>
            <div className="h-64 mb-6">
              {analysis && (
                <Bar 
                  data={chartData} 
                  options={chartOptions} 
                  key={safeAnalysis?.lastAnalyzed || 'chart'} // Force re-render with new key
                />
              )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="border p-4 rounded-lg">
                <h3 className="font-medium mb-2">Security Checks</h3>
                <ul className="space-y-2">
                  <li className="flex items-center">
                    {safeAnalysis?.securityChecks?.hasMalware ? (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mr-2" />
                    ) : (
                      <ShieldCheckIcon className="h-5 w-5 text-green-500 mr-2" />
                    )}
                    <span>Malware Detected: {safeAnalysis?.securityChecks?.hasMalware ? 'Yes' : 'No'}</span>
                  </li>
                  <li className="flex items-center">
                    {safeAnalysis?.securityChecks?.isPhishing ? (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mr-2" />
                    ) : (
                      <ShieldCheckIcon className="h-5 w-5 text-green-500 mr-2" />
                    )}
                    <span>Phishing Attempt: {safeAnalysis?.securityChecks?.isPhishing ? 'Detected' : 'Not Detected'}</span>
                  </li>
                  <li className="flex items-center">
                    {safeAnalysis?.securityChecks?.isBlacklisted ? (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mr-2" />
                    ) : (
                      <ShieldCheckIcon className="h-5 w-5 text-green-500 mr-2" />
                    )}
                    <span>Blacklisted: {safeAnalysis?.securityChecks?.isBlacklisted ? 'Yes' : 'No'}</span>
                  </li>
                </ul>
              </div>
              
              <div className="border p-4 rounded-lg">
                <h3 className="font-medium mb-2">URL Details</h3>
                <ul className="space-y-2">
                  <li className="flex items-center">
                    <LockClosedIcon className={`h-5 w-5 ${safeAnalysis?.details?.sslValid ? 'text-green-500' : 'text-red-500'} mr-2`} />
                    <span>SSL Certificate: {safeAnalysis?.details?.sslValid ? 'Valid' : 'Invalid'}</span>
                  </li>
                  <li>Domain Age: {safeAnalysis?.details?.domainAge ?? '-'} years</li>
                  <li>Redirects: {safeAnalysis?.details?.redirects ?? '-'}</li>
                </ul>
              </div>
              
              <div className="border p-4 rounded-lg">
                <h3 className="font-medium mb-2">Reasons for Risk</h3>
                <ul className="space-y-1 text-sm text-gray-700">
                  {safeAnalysis?.safeBrowsing?.threats?.length > 0 && (
                    <li className="text-red-600">
                      • Flagged by Google Safe Browsing: {safeAnalysis.safeBrowsing.threats.map(t => t.type).join(', ')}
                    </li>
                  )}
                  {Number(safeAnalysis?.phishingScore ?? 0) > 60 && (
                    <li className="text-orange-600">• High phishing likelihood based on URL patterns</li>
                  )}
                  {Number(safeAnalysis?.malwareScore ?? 0) > 60 && (
                    <li className="text-orange-600">• Malware indicators detected</li>
                  )}
                  {Number(safeAnalysis?.suspiciousContent ?? 0) > 60 && (
                    <li className="text-orange-600">• Suspicious content characteristics</li>
                  )}
                  {!safeAnalysis?.details?.sslValid && (
                    <li className="text-yellow-600">• SSL certificate is invalid or missing</li>
                  )}
                  {(Number(safeAnalysis?.details?.domainAge ?? 999) < 1) && (
                    <li className="text-yellow-600">• Domain is very new (less than 1 year)</li>
                  )}
                  {(Number(safeAnalysis?.details?.redirects ?? 0) > 2) && (
                    <li className="text-yellow-600">• Multiple redirects detected</li>
                  )}
                  {safeAnalysis?.safeBrowsing?.error && (
                    <li className="text-gray-500">• Safe Browsing lookup failed: {safeAnalysis.safeBrowsing.error}</li>
                  )}
                </ul>
              </div>
              
              <div className="border p-4 rounded-lg">
                <h3 className="font-medium mb-2">Recommendation</h3>
                {Boolean(analysis?.isSafe) ? (
                  <div className="text-green-600">
                    <p className="flex items-center">
                      <ShieldCheckIcon className="h-5 w-5 mr-2" />
                      This URL appears to be safe to visit.
                    </p>
                  </div>
                ) : (
                  <div className="text-red-600">
                    <p className="flex items-center">
                      <ExclamationTriangleIcon className="h-5 w-5 mr-2" />
                      Warning: This URL may be unsafe. Proceed with caution.
                    </p>
                  </div>
                )}
                {safeAnalysis?.securityChecks?.hasMalware && (
                  <p className="mt-2 text-sm text-red-600">
                    Malware detected! Do not download any files from this site.
                  </p>
                )}
                {safeAnalysis?.securityChecks?.isPhishing && (
                  <p className="mt-2 text-sm text-red-600">
                    Phishing attempt detected! Do not enter any personal information.
                  </p>
                )}
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Security Tips</h2>
            <ul className="list-disc pl-5 space-y-2 text-gray-700">
              <li>Always check the URL carefully before entering sensitive information.</li>
              <li>Look for the padlock icon in the address bar to verify the SSL certificate.</li>
              <li>Be cautious with shortened URLs, as they can hide the true destination.</li>
              <li>Keep your browser and security software up to date.</li>
              <li>Use two-factor authentication when available.</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
