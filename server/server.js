require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { URL } = require('url');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Mock API key (in production, use environment variables)
const VIRUS_TOTAL_API_KEY = process.env.VIRUS_TOTAL_API_KEY || 'YOUR_VIRUS_TOTAL_API_KEY';
const GOOGLE_SAFE_BROWSING_API_KEY = process.env.GOOGLE_SAFE_BROWSING_API_KEY || 'YOUR_GOOGLE_SAFE_BROWSING_API_KEY';

function clamp(num, min, max) {
    return Math.min(Math.max(num, min), max);
}

function safeDivide(n, d) {
    return d === 0 ? 0 : n / d;
}

function isIpHost(hostname) {
    if (!hostname) return false;
    const ipv4 = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (!ipv4.test(hostname)) return false;
    const parts = hostname.split('.').map((p) => Number(p));
    return parts.every((p) => Number.isInteger(p) && p >= 0 && p <= 255);
}

const SUSPICIOUS_TLDS = new Set([
    'zip', 'mov', 'top', 'xyz', 'click', 'country', 'stream', 'gq', 'tk', 'ml', 'ga', 'cf', 'work', 'support', 'live'
]);

const PHISHING_KEYWORDS = [
    'login', 'signin', 'sign-in', 'verify', 'verification', 'secure', 'account', 'update', 'password', 'bank', 'billing', 'confirm'
];

const MALWARE_EXTENSIONS = ['.apk', '.exe', '.msi', '.scr', '.jar', '.bat', '.cmd', '.ps1', '.vbs', '.zip', '.rar', '.7z', '.iso'];

async function safeBrowsingLookup(url) {
  const apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY;
  if (!apiKey) {
    console.warn('GOOGLE_SAFE_BROWSING_API_KEY not set; skipping Safe Browsing lookup');
    return { threats: [], error: null };
  }
  try {
    const payload = {
      client: {
        clientId: 'cybershield',
        clientVersion: '1.0.0'
      },
      threatInfo: {
        threatTypes: [
          'MALWARE_DISTRIBUTION',
          'SOCIAL_ENGINEERING',
          'UNWANTED_SOFTWARE',
          'POTENTIALLY_HARMFUL_APPLICATION'
        ],
        platformTypes: ['ANY_PLATFORM'],
        threatEntryTypes: ['URL'],
        threatEntries: [{ url }]
      }
    };
    const response = await axios.post(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${apiKey}`,
      payload,
      { headers: { 'Content-Type': 'application/json' }, timeout: 8000 }
    );
    const matches = response.data?.matches || [];
    const threats = matches.map((m) => ({
      type: m.threatType,
      platform: m.platformType,
      entryType: m.threatEntryType
    }));
    return { threats, error: null };
  } catch (err) {
    const msg = err?.response?.data?.error?.message || err?.message || 'Safe Browsing lookup failed';
    console.error('Safe Browsing lookup error:', msg);
    return { threats: [], error: msg };
  }
}

function blendScores(heuristic, safeBrowsing) {
  const { phishingScore: hPhish, malwareScore: hMalware, suspiciousContent: hSusp } = heuristic;
  const { threats } = safeBrowsing;
  const hasPhishing = threats.some((t) => t.type === 'SOCIAL_ENGINEERING');
  const hasMalware = threats.some((t) => t.type === 'MALWARE_DISTRIBUTION' || t.type === 'POTENTIALLY_HARMFUL_APPLICATION');
  const hasUnwanted = threats.some((t) => t.type === 'UNWANTED_SOFTWARE');

  let phishingScore = hPhish;
  let malwareScore = hMalware;
  let suspiciousContent = hSusp;

  if (hasPhishing) phishingScore = Math.min(100, phishingScore + 40);
  if (hasMalware) malwareScore = Math.min(100, malwareScore + 50);
  if (hasUnwanted) suspiciousContent = Math.min(100, suspiciousContent + 30);

  phishingScore = clamp(phishingScore, 0, 100);
  malwareScore = clamp(malwareScore, 0, 100);
  suspiciousContent = clamp(suspiciousContent, 0, 100);

  return { phishingScore, malwareScore, suspiciousContent };
}

function scoreUrl(inputUrl) {
    let parsed;
    try {
        parsed = new URL(inputUrl);
    } catch {
        return {
            phishingScore: 100,
            malwareScore: 0,
            suspiciousContent: 100,
            securityChecks: {
                hasMalware: false,
                isPhishing: true,
                isSuspicious: true,
                hasExploits: false,
                isBlacklisted: false
            },
            details: {
                domainAge: null,
                sslValid: false,
                redirects: null
            }
        };
    }

    const protocol = (parsed.protocol || '').toLowerCase();
    const hostname = (parsed.hostname || '').toLowerCase();
    const pathname = (parsed.pathname || '').toLowerCase();
    const search = (parsed.search || '').toLowerCase();
    const href = (parsed.href || '').toLowerCase();

    const tld = hostname.includes('.') ? hostname.split('.').slice(-1)[0] : '';
    const dotCount = (hostname.match(/\./g) || []).length;
    const hyphenCount = (hostname.match(/-/g) || []).length;

    let phishingScore = 0;

    if (protocol !== 'https:') phishingScore += 10;
    if (isIpHost(hostname)) phishingScore += 25;
    if (href.includes('@')) phishingScore += 25;
    if (href.includes('xn--')) phishingScore += 20;
    if (SUSPICIOUS_TLDS.has(tld)) phishingScore += 15;
    if (dotCount >= 3) phishingScore += 10;
    if (hyphenCount >= 2) phishingScore += 10;

    const urlLen = href.length;
    if (urlLen > 100) phishingScore += 20;
    else if (urlLen > 75) phishingScore += 10;

    const keywordHits = PHISHING_KEYWORDS.reduce((acc, k) => {
        if (pathname.includes(k) || search.includes(k)) return acc + 1;
        return acc;
    }, 0);
    phishingScore += clamp(keywordHits * 8, 0, 24);

    if (search.includes('redirect') || search.includes('url=') || search.includes('next=') || search.includes('return=')) {
        phishingScore += 10;
    }

    phishingScore = clamp(phishingScore, 0, 100);

    let malwareScore = 0;
    if (MALWARE_EXTENSIONS.some((ext) => pathname.endsWith(ext))) malwareScore += 80;
    if (pathname.includes('/download') || pathname.includes('setup') || pathname.includes('installer')) malwareScore += 20;
    malwareScore = clamp(malwareScore, 0, 100);

    const suspiciousContent = clamp(Math.round((phishingScore * 0.7) + (malwareScore * 0.3)), 0, 100);

    return {
        phishingScore,
        malwareScore,
        suspiciousContent,
        securityChecks: {
            hasMalware: malwareScore >= 60,
            isPhishing: phishingScore >= 60,
            isSuspicious: phishingScore >= 40 || malwareScore >= 40,
            hasExploits: false,
            isBlacklisted: false
        },
        details: {
            domainAge: null,
            sslValid: protocol === 'https:',
            redirects: null
        }
    };
}

function rocCurve(points) {
    const thresholds = [];
    for (let t = 0; t <= 100; t += 5) thresholds.push(t);
    const curve = thresholds.map((threshold) => {
        let tp = 0;
        let fp = 0;
        let tn = 0;
        let fn = 0;

        for (const p of points) {
            const pred = p.score >= threshold ? 1 : 0;
            const y = p.label;
            if (pred === 1 && y === 1) tp += 1;
            else if (pred === 1 && y === 0) fp += 1;
            else if (pred === 0 && y === 0) tn += 1;
            else fn += 1;
        }

        const tpr = safeDivide(tp, tp + fn);
        const fpr = safeDivide(fp, fp + tn);
        return { threshold, tpr, fpr, tp, fp, tn, fn };
    });

    curve.sort((a, b) => a.fpr - b.fpr || a.tpr - b.tpr);

    let auc = 0;
    for (let i = 1; i < curve.length; i += 1) {
        const x1 = curve[i - 1].fpr;
        const y1 = curve[i - 1].tpr;
        const x2 = curve[i].fpr;
        const y2 = curve[i].tpr;
        auc += (x2 - x1) * (y1 + y2) / 2;
    }

    return { curve, auc: clamp(auc, 0, 1) };
}

// Check URL safety using multiple services
app.post('/api/analyze', async (req, res) => {
    try {
        const { url } = req.body;
        
        if (!url) {
            return res.status(400).json({ error: 'URL is required' });
        }

        // Validate URL format
        try {
            new URL(url);
        } catch (err) {
            return res.status(400).json({ error: 'Invalid URL format' });
        }

        const analysis = scoreUrl(url);
        const safeBrowsingResult = await safeBrowsingLookup(url);
        const blended = blendScores(analysis, safeBrowsingResult);

        const analysisResult = {
            url,
            isSafe: blended.phishingScore < 40 && blended.malwareScore < 40,
            analysis: {
                phishingScore: blended.phishingScore,
                malwareScore: blended.malwareScore,
                suspiciousContent: blended.suspiciousContent,
                lastAnalyzed: new Date().toISOString(),
                securityChecks: {
                    hasMalware: blended.malwareScore >= 60,
                    isPhishing: blended.phishingScore >= 60,
                    isSuspicious: blended.phishingScore >= 40 || blended.malwareScore >= 40,
                    hasExploits: false,
                    isBlacklisted: false
                },
                details: analysis.details,
                safeBrowsing: {
                    threats: safeBrowsingResult.threats,
                    error: safeBrowsingResult.error
                }
            }
        };

        res.json(analysisResult);
    } catch (error) {
        console.error('Error analyzing URL:', error);
        res.status(500).json({ error: 'Failed to analyze URL' });
    }
});

app.post('/api/evaluate', async (req, res) => {
    try {
        const { items, threshold } = req.body;
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: 'items must be a non-empty array of { url, label }' });
        }

        const thr = clamp(Number(threshold ?? 60), 0, 100);

        const scored = items.map(async (it) => {
            const u = it?.url;
            const labelRaw = it?.label;
            const label = labelRaw === true || labelRaw === 1 || labelRaw === '1' || labelRaw === 'phishing' ? 1 : 0;
            const heuristic = scoreUrl(u);
            const safeBrowsingResult = await safeBrowsingLookup(u);
            const blended = blendScores(heuristic, safeBrowsingResult);
            return {
                url: u,
                label,
                score: Number(blended.phishingScore ?? 0)
            };
        });
        const resolved = await Promise.all(scored);

        let tp = 0;
        let fp = 0;
        let tn = 0;
        let fn = 0;

        for (const row of resolved) {
            const pred = row.score >= thr ? 1 : 0;
            const y = row.label;
            if (pred === 1 && y === 1) tp += 1;
            else if (pred === 1 && y === 0) fp += 1;
            else if (pred === 0 && y === 0) tn += 1;
            else fn += 1;
        }

        const precision = safeDivide(tp, tp + fp);
        const recall = safeDivide(tp, tp + fn);
        const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
        const accuracy = safeDivide(tp + tn, tp + tn + fp + fn);

        const { curve, auc } = rocCurve(resolved);

        res.json({
            threshold: thr,
            counts: { tp, fp, tn, fn },
            metrics: { precision, recall, f1, accuracy, rocAuc: auc },
            roc: curve,
            perUrl: resolved.map(r => ({ score: r.score }))
        });
    } catch (error) {
        console.error('Error evaluating dataset:', error);
        res.status(500).json({ error: 'Failed to evaluate dataset' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
