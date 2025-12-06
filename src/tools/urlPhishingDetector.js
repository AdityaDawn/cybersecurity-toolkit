// URL Phishing Detector Tool
import { isValidUrl } from '../utils/validators.js';

export function init() {
  renderTool();
}

function renderTool() {
  const app = document.querySelector('#app');
  
  app.innerHTML = `
    <div class="min-h-screen bg-gray-900">
      <header class="bg-gray-800 border-b border-gray-700">
        <div class="container mx-auto px-4 py-6">
          <div class="flex items-center space-x-4">
            <button id="back-btn" class="btn-secondary">← Back</button>
            <h1 class="text-3xl font-bold text-white">URL Phishing Detector</h1>
          </div>
        </div>
      </header>
      
      <main class="container mx-auto px-4 py-8 max-w-2xl">
        <div class="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <p class="text-gray-400 mb-6">
            Analyze URLs for phishing indicators using pattern-based heuristic analysis.
            All analysis is performed client-side.
          </p>
          
          <div class="space-y-4">
            <div>
              <label for="url-input" class="block text-sm font-medium text-gray-300 mb-2">
                Enter URL
              </label>
              <input 
                type="text" 
                id="url-input" 
                class="input-field" 
                placeholder="https://example.com"
              >
            </div>
            
            <button id="analyze-btn" class="btn-primary w-full">
              Analyze URL
            </button>
            
            <div id="result-container" class="hidden"></div>
          </div>
        </div>
      </main>
    </div>
  `;

  // Event listeners
  document.getElementById('back-btn').addEventListener('click', () => {
    window.location.reload();
  });

  document.getElementById('analyze-btn').addEventListener('click', handleAnalyze);
  document.getElementById('url-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleAnalyze();
    }
  });
}

function handleAnalyze() {
  const input = document.getElementById('url-input');
  const button = document.getElementById('analyze-btn');
  const resultContainer = document.getElementById('result-container');
  
  const urlString = input.value.trim();
  
  if (!urlString) {
    alert('Please enter a URL');
    return;
  }
  
  // Normalize URL
  let url;
  try {
    url = new URL(urlString.startsWith('http') ? urlString : `https://${urlString}`);
  } catch {
    displayError('Invalid URL format');
    return;
  }
  
  button.disabled = true;
  button.textContent = 'Analyzing...';
  resultContainer.classList.add('hidden');
  
  // Perform analysis
  setTimeout(() => {
    const analysis = analyzeUrl(url);
    displayResult(analysis);
    button.disabled = false;
    button.textContent = 'Analyze URL';
  }, 500);
}

function analyzeUrl(url) {
  const issues = [];
  let riskScore = 0;
  
  const hostname = url.hostname.toLowerCase();
  const protocol = url.protocol;
  
  // Check for suspicious TLDs
  const suspiciousTLDs = ['.tk', '.ml', '.ga', '.cf', '.gq', '.top', '.xyz', '.click', '.download'];
  const hasSuspiciousTLD = suspiciousTLDs.some(tld => hostname.endsWith(tld));
  if (hasSuspiciousTLD) {
    issues.push({ type: 'warning', message: 'Suspicious top-level domain detected' });
    riskScore += 20;
  }
  
  // Check for URL shortening services
  const shorteners = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd'];
  const isShortener = shorteners.some(short => hostname.includes(short));
  if (isShortener) {
    issues.push({ type: 'warning', message: 'URL shortening service detected - destination unknown' });
    riskScore += 15;
  }
  
  // Check for HTTPS
  if (protocol !== 'https:') {
    issues.push({ type: 'error', message: 'Connection is not encrypted (HTTP instead of HTTPS)' });
    riskScore += 30;
  }
  
  // Check for IP address in domain
  const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
  if (ipRegex.test(hostname)) {
    issues.push({ type: 'warning', message: 'Domain is an IP address instead of a domain name' });
    riskScore += 25;
  }
  
  // Check for suspicious subdomain patterns
  if (hostname.split('.').length > 4) {
    issues.push({ type: 'warning', message: 'Unusually long subdomain chain' });
    riskScore += 10;
  }
  
  // Check for character encoding tricks (punycode/IDN)
  if (hostname.includes('xn--')) {
    issues.push({ type: 'warning', message: 'Internationalized domain name detected (possible spoofing)' });
    riskScore += 15;
  }
  
  // Check for typosquatting patterns
  const commonDomains = ['google', 'microsoft', 'apple', 'amazon', 'facebook', 'paypal', 'bank'];
  const hostnameLower = hostname.replace(/\.(com|org|net|co|io)$/, '');
  const suspiciousMatch = commonDomains.some(domain => {
    const regex = new RegExp(domain.replace(/./g, '[.\u200B]?'), 'i');
    return regex.test(hostnameLower) && !hostnameLower.includes(domain);
  });
  if (suspiciousMatch) {
    issues.push({ type: 'error', message: 'Possible typosquatting detected' });
    riskScore += 35;
  }
  
  // Determine risk level
  let riskLevel = 'low';
  if (riskScore >= 50) riskLevel = 'high';
  else if (riskScore >= 25) riskLevel = 'medium';
  
  return {
    url: url.href,
    hostname,
    protocol,
    riskScore,
    riskLevel,
    issues
  };
}

function displayResult(analysis) {
  const container = document.getElementById('result-container');
  container.classList.remove('hidden');
  
  const riskClass = `risk-${analysis.riskLevel}`;
  const riskEmoji = analysis.riskLevel === 'high' ? '🔴' : analysis.riskLevel === 'medium' ? '🟡' : '🟢';
  
  let issuesHTML = '';
  if (analysis.issues.length === 0) {
    issuesHTML = '<p class="text-gray-300">No suspicious indicators found.</p>';
  } else {
    issuesHTML = analysis.issues.map(issue => {
      const icon = issue.type === 'error' ? '❌' : '⚠️';
      const color = issue.type === 'error' ? 'text-danger-400' : 'text-yellow-400';
      return `<div class="flex items-start space-x-2 ${color}"><span>${icon}</span><span>${issue.message}</span></div>`;
    }).join('');
  }
  
  container.innerHTML = `
    <div class="result-card ${riskClass}">
      <div class="flex items-center space-x-2 mb-4">
        <span class="text-2xl">${riskEmoji}</span>
        <h3 class="text-xl font-semibold">Risk Level: ${analysis.riskLevel.toUpperCase()}</h3>
        <span class="ml-auto text-lg">Score: ${analysis.riskScore}/100</span>
      </div>
      
      <div class="space-y-2 mb-4">
        <p class="text-gray-300"><strong>URL:</strong> ${analysis.url}</p>
        <p class="text-gray-300"><strong>Hostname:</strong> ${analysis.hostname}</p>
        <p class="text-gray-300"><strong>Protocol:</strong> ${analysis.protocol}</p>
      </div>
      
      <div class="border-t border-gray-700 pt-4">
        <h4 class="font-semibold text-gray-300 mb-2">Analysis Results:</h4>
        <div class="space-y-2">
          ${issuesHTML}
        </div>
      </div>
    </div>
  `;
}

function displayError(message) {
  const container = document.getElementById('result-container');
  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="result-card risk-medium">
      <p class="text-yellow-400">${message}</p>
    </div>
  `;
}

