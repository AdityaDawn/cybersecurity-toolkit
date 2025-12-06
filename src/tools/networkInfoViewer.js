// Network Info Viewer Tool
import { getNetworkInfo, dnsLookup, measureLatency } from '../utils/api.js';
import { isValidUrl } from '../utils/validators.js';

export function init() {
  renderTool();
  loadNetworkInfo();
}

function renderTool() {
  const app = document.querySelector('#app');
  
  app.innerHTML = `
    <div class="min-h-screen bg-gray-900">
      <header class="bg-gray-800 border-b border-gray-700">
        <div class="container mx-auto px-4 py-6">
          <div class="flex items-center space-x-4">
            <button id="back-btn" class="btn-secondary">← Back</button>
            <h1 class="text-3xl font-bold text-white">Network Info Viewer</h1>
          </div>
        </div>
      </header>
      
      <main class="container mx-auto px-4 py-8 max-w-4xl">
        <div class="space-y-6">
          <!-- Public IP Info -->
          <div class="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <h2 class="text-xl font-semibold text-white mb-4">Public IP Information</h2>
            <div id="ip-info-container" class="space-y-2">
              <div class="flex items-center space-x-2">
                <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-500"></div>
                <span class="text-gray-400">Loading...</span>
              </div>
            </div>
          </div>
          
          <!-- DNS Lookup -->
          <div class="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <h2 class="text-xl font-semibold text-white mb-4">DNS Lookup</h2>
            <div class="space-y-4">
              <div>
                <label for="dns-input" class="block text-sm font-medium text-gray-300 mb-2">
                  Enter Domain
                </label>
                <div class="flex space-x-2">
                  <input 
                    type="text" 
                    id="dns-input" 
                    class="input-field flex-1" 
                    placeholder="example.com"
                  >
                  <button id="dns-lookup-btn" class="btn-primary">
                    Lookup
                  </button>
                </div>
              </div>
              
              <div id="dns-result-container" class="hidden"></div>
            </div>
          </div>
          
          <!-- Latency Test -->
          <div class="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <h2 class="text-xl font-semibold text-white mb-4">Latency Test</h2>
            <button id="latency-test-btn" class="btn-primary">
              Test Latency
            </button>
            <div id="latency-result-container" class="hidden mt-4"></div>
          </div>
        </div>
      </main>
    </div>
  `;

  // Event listeners
  document.getElementById('back-btn').addEventListener('click', () => {
    window.location.reload();
  });

  document.getElementById('dns-lookup-btn').addEventListener('click', handleDNSLookup);
  document.getElementById('dns-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleDNSLookup();
    }
  });

  document.getElementById('latency-test-btn').addEventListener('click', handleLatencyTest);
}

async function loadNetworkInfo() {
  const container = document.getElementById('ip-info-container');
  
  try {
    const info = await getNetworkInfo();
    
    container.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p class="text-gray-400 text-sm">IP Address</p>
          <p class="text-white font-mono text-lg">${info.ip || 'N/A'}</p>
        </div>
        <div>
          <p class="text-gray-400 text-sm">City</p>
          <p class="text-white">${info.city || 'N/A'}</p>
        </div>
        <div>
          <p class="text-gray-400 text-sm">Region</p>
          <p class="text-white">${info.region || 'N/A'}</p>
        </div>
        <div>
          <p class="text-gray-400 text-sm">Country</p>
          <p class="text-white">${info.country_name || 'N/A'} (${info.country_code || 'N/A'})</p>
        </div>
        <div>
          <p class="text-gray-400 text-sm">ISP</p>
          <p class="text-white">${info.org || 'N/A'}</p>
        </div>
        <div>
          <p class="text-gray-400 text-sm">Timezone</p>
          <p class="text-white">${info.timezone || 'N/A'}</p>
        </div>
        <div>
          <p class="text-gray-400 text-sm">Latitude</p>
          <p class="text-white">${info.latitude || 'N/A'}</p>
        </div>
        <div>
          <p class="text-gray-400 text-sm">Longitude</p>
          <p class="text-white">${info.longitude || 'N/A'}</p>
        </div>
      </div>
    `;
  } catch (error) {
    container.innerHTML = `
      <div class="text-danger-400">
        <p>Failed to load network information. Please try again later.</p>
      </div>
    `;
  }
}

async function handleDNSLookup() {
  const input = document.getElementById('dns-input');
  const button = document.getElementById('dns-lookup-btn');
  const resultContainer = document.getElementById('dns-result-container');
  
  const domain = input.value.trim();
  
  if (!domain) {
    alert('Please enter a domain');
    return;
  }
  
  button.disabled = true;
  button.textContent = 'Looking up...';
  resultContainer.classList.add('hidden');
  
  try {
    const result = await dnsLookup(domain);
    displayDNSResult(result, domain);
  } catch (error) {
    displayDNSError('Failed to perform DNS lookup. Please try again.');
  } finally {
    button.disabled = false;
    button.textContent = 'Lookup';
  }
}

function displayDNSResult(result, domain) {
  const container = document.getElementById('dns-result-container');
  container.classList.remove('hidden');
  
  if (result.Answer && result.Answer.length > 0) {
    const answers = result.Answer.map(answer => {
      return `
        <div class="bg-gray-700 rounded p-2">
          <p class="text-sm text-gray-400">Type: ${answer.type}</p>
          <p class="text-white font-mono">${answer.data}</p>
          <p class="text-xs text-gray-500">TTL: ${answer.TTL}s</p>
        </div>
      `;
    }).join('');
    
    container.innerHTML = `
      <div class="result-card">
        <h3 class="font-semibold text-white mb-2">DNS Records for ${domain}</h3>
        <div class="space-y-2">
          ${answers}
        </div>
      </div>
    `;
  } else {
    container.innerHTML = `
      <div class="result-card">
        <p class="text-gray-300">No DNS records found for ${domain}</p>
      </div>
    `;
  }
}

function displayDNSError(message) {
  const container = document.getElementById('dns-result-container');
  container.classList.remove('hidden');
  container.innerHTML = `
    <div class="result-card risk-medium">
      <p class="text-yellow-400">${message}</p>
    </div>
  `;
}

async function handleLatencyTest() {
  const button = document.getElementById('latency-test-btn');
  const resultContainer = document.getElementById('latency-result-container');
  
  button.disabled = true;
  button.textContent = 'Testing...';
  resultContainer.classList.remove('hidden');
  resultContainer.innerHTML = '<div class="text-gray-400">Testing latency to multiple servers...</div>';
  
  const servers = [
    { name: 'Google DNS', url: 'https://dns.google' },
    { name: 'Cloudflare DNS', url: 'https://cloudflare-dns.com' },
    { name: 'OpenDNS', url: 'https://dns.opendns.com' }
  ];
  
  const results = [];
  
  for (const server of servers) {
    try {
      const latency = await measureLatency(server.url);
      results.push({
        name: server.name,
        latency: latency !== null ? Math.round(latency) : null,
        success: latency !== null
      });
    } catch {
      results.push({
        name: server.name,
        latency: null,
        success: false
      });
    }
  }
  
  displayLatencyResults(results);
  button.disabled = false;
  button.textContent = 'Test Latency';
}

function displayLatencyResults(results) {
  const container = document.getElementById('latency-result-container');
  
  const resultsHTML = results.map(result => {
    if (result.success) {
      const color = result.latency < 50 ? 'text-success-400' : result.latency < 150 ? 'text-yellow-400' : 'text-danger-400';
      return `
        <div class="flex justify-between items-center p-2 bg-gray-700 rounded">
          <span class="text-white">${result.name}</span>
          <span class="${color} font-mono">${result.latency}ms</span>
        </div>
      `;
    } else {
      return `
        <div class="flex justify-between items-center p-2 bg-gray-700 rounded">
          <span class="text-white">${result.name}</span>
          <span class="text-gray-500">Failed</span>
        </div>
      `;
    }
  }).join('');
  
  container.innerHTML = `
    <div class="result-card">
      <h3 class="font-semibold text-white mb-2">Latency Results</h3>
      <div class="space-y-2">
        ${resultsHTML}
      </div>
    </div>
  `;
}

