// Password Breach Checker Tool
import { checkPasswordBreach } from '../utils/api.js';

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
            <h1 class="text-3xl font-bold text-white">Password Breach Checker</h1>
          </div>
        </div>
      </header>
      
      <main class="container mx-auto px-4 py-8 max-w-2xl">
        <div class="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <p class="text-gray-400 mb-6">
            Check if your password has been exposed in data breaches using HaveIBeenPwned's 
            k-Anonymity API. Your password is never sent in full - only a hash prefix is used.
          </p>
          
          <div class="space-y-4">
            <div>
              <label for="password-input" class="block text-sm font-medium text-gray-300 mb-2">
                Enter Password
              </label>
              <input 
                type="password" 
                id="password-input" 
                class="input-field" 
                placeholder="Enter password to check"
              >
            </div>
            
            <button id="check-btn" class="btn-primary w-full">
              Check Password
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

  document.getElementById('check-btn').addEventListener('click', handleCheck);
  document.getElementById('password-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleCheck();
    }
  });
}

async function handleCheck() {
  const input = document.getElementById('password-input');
  const button = document.getElementById('check-btn');
  const resultContainer = document.getElementById('result-container');
  
  const password = input.value.trim();
  
  if (!password) {
    alert('Please enter a password');
    return;
  }
  
  // Disable button and show loading
  button.disabled = true;
  button.textContent = 'Checking...';
  resultContainer.classList.add('hidden');
  
  try {
    const result = await checkPasswordBreach(password);
    displayResult(result);
  } catch (error) {
    displayError('Failed to check password. Please try again.');
  } finally {
    button.disabled = false;
    button.textContent = 'Check Password';
  }
}

function displayResult(result) {
  const container = document.getElementById('result-container');
  container.classList.remove('hidden');
  
  if (result.breached) {
    container.innerHTML = `
      <div class="result-card risk-high">
        <div class="flex items-center space-x-2 mb-2">
          <span class="text-2xl">⚠️</span>
          <h3 class="text-xl font-semibold">Password Found in Breaches</h3>
        </div>
        <p class="text-gray-300">
          This password has been found in <strong>${result.count.toLocaleString()}</strong> data breaches.
        </p>
        <p class="text-gray-400 mt-2 text-sm">
          <strong>Recommendation:</strong> Change this password immediately and use a unique, strong password.
        </p>
      </div>
    `;
  } else {
    container.innerHTML = `
      <div class="result-card risk-low">
        <div class="flex items-center space-x-2 mb-2">
          <span class="text-2xl">✅</span>
          <h3 class="text-xl font-semibold">Password Not Found</h3>
        </div>
        <p class="text-gray-300">
          This password has not been found in any known data breaches.
        </p>
        <p class="text-gray-400 mt-2 text-sm">
          However, make sure you're using a strong, unique password for each account.
        </p>
      </div>
    `;
  }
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

