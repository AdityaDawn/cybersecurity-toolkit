// Main application controller
export function initApp() {
  const app = document.querySelector('#app');
  
  if (!app) {
    console.error('App element not found');
    return;
  }

  // Initialize dashboard
  renderDashboard();
}

function renderDashboard() {
  const app = document.querySelector('#app');
  
  app.innerHTML = `
    <div class="min-h-screen bg-gray-900">
      <header class="bg-gray-800 border-b border-gray-700">
        <div class="container mx-auto px-4 py-6">
          <h1 class="text-3xl font-bold text-white">Cybersecurity Toolkit</h1>
          <p class="text-gray-400 mt-2">Browser-based security analysis tools</p>
        </div>
      </header>
      
      <main class="container mx-auto px-4 py-8">
        <div id="tools-container" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <!-- Tools will be rendered here -->
        </div>
      </main>
    </div>
  `;

  // Register and render tools
  registerTools();
}

function registerTools() {
  // Tool registry - easy to expand
  const tools = [
    {
      id: 'password-breach',
      title: 'Password Breach Checker',
      description: 'Check if your password has been compromised in data breaches',
      icon: '🔒',
      component: () => import('./tools/passwordBreachChecker.js')
    },
    {
      id: 'url-phishing',
      title: 'URL Phishing Detector',
      description: 'Analyze URLs for phishing indicators and suspicious patterns',
      icon: '🌐',
      component: () => import('./tools/urlPhishingDetector.js')
    },
    {
      id: 'file-malware',
      title: 'File Malware Checker',
      description: 'Analyze files for potential malware indicators',
      icon: '📁',
      component: () => import('./tools/fileMalwareChecker.js')
    },
    {
      id: 'network-info',
      title: 'Network Info Viewer',
      description: 'View your public IP, geolocation, ISP, and DNS information',
      icon: '🌍',
      component: () => import('./tools/networkInfoViewer.js')
    },
    {
      id: 'email-phishing',
      title: 'Email Phishing Analyzer',
      description: 'Analyze emails for phishing attempts and suspicious content',
      icon: '📧',
      component: () => import('./tools/emailPhishingAnalyzer.js')
    }
  ];

  const container = document.querySelector('#tools-container');
  
  tools.forEach(tool => {
    const toolCard = createToolCard(tool);
    container.appendChild(toolCard);
  });
}

function createToolCard(tool) {
  const card = document.createElement('div');
  card.className = 'tool-card cursor-pointer';
  card.innerHTML = `
    <div class="flex items-start space-x-4">
      <div class="text-4xl">${tool.icon}</div>
      <div class="flex-1">
        <h3 class="text-xl font-semibold text-white mb-2">${tool.title}</h3>
        <p class="text-gray-400 text-sm">${tool.description}</p>
        <button class="btn-primary mt-4" data-tool-id="${tool.id}">
          Open Tool
        </button>
      </div>
    </div>
  `;

  // Add click handler
  const button = card.querySelector('button');
  button.addEventListener('click', async () => {
    const toolModule = await tool.component();
    if (toolModule && toolModule.init) {
      toolModule.init();
    }
  });

  return card;
}

