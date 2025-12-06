// Email Phishing Analyzer Tool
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
            <h1 class="text-3xl font-bold text-white">Email Phishing Analyzer</h1>
          </div>
        </div>
      </header>
      
      <main class="container mx-auto px-4 py-8 max-w-4xl">
        <div class="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <p class="text-gray-400 mb-6">
            Paste an email (headers and body) to analyze it for phishing indicators. 
            The analysis checks for urgency tactics, suspicious links, reply-to mismatches, 
            and other common phishing patterns.
          </p>
          
          <div class="space-y-4">
            <div>
              <label for="email-input" class="block text-sm font-medium text-gray-300 mb-2">
                Paste Email Content
              </label>
              <textarea 
                id="email-input" 
                class="input-field min-h-[300px] font-mono text-sm" 
                placeholder="From: sender@example.com&#10;Reply-To: reply@example.com&#10;Subject: Important Message&#10;&#10;Email body text here..."
              ></textarea>
            </div>
            
            <button id="analyze-btn" class="btn-primary w-full">
              Analyze Email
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
}

function handleAnalyze() {
  const input = document.getElementById('email-input');
  const button = document.getElementById('analyze-btn');
  const resultContainer = document.getElementById('result-container');
  
  const emailText = input.value.trim();
  
  if (!emailText) {
    alert('Please paste email content');
    return;
  }
  
  button.disabled = true;
  button.textContent = 'Analyzing...';
  resultContainer.classList.add('hidden');
  
  // Perform analysis
  setTimeout(() => {
    const analysis = analyzeEmail(emailText);
    displayResult(analysis);
    button.disabled = false;
    button.textContent = 'Analyze Email';
  }, 500);
}

function analyzeEmail(emailText) {
  const issues = [];
  let riskScore = 0;
  
  const emailLower = emailText.toLowerCase();
  
  // Extract headers
  const fromMatch = emailText.match(/^from:\s*(.+)$/mi);
  const replyToMatch = emailText.match(/^reply-to:\s*(.+)$/mi);
  const subjectMatch = emailText.match(/^subject:\s*(.+)$/mi);
  
  const fromEmail = fromMatch ? fromMatch[1].trim() : null;
  const replyToEmail = replyToMatch ? replyToMatch[1].trim() : null;
  const subject = subjectMatch ? subjectMatch[1] : '';
  
  // Check for urgency keywords
  const urgencyKeywords = [
    'urgent', 'immediately', 'act now', 'expires', 'limited time', 
    'verify now', 'suspended', 'closed', 'action required', 
    'confirm immediately', 'click here now', 'your account will be'
  ];
  
  const foundUrgency = urgencyKeywords.filter(keyword => 
    emailLower.includes(keyword)
  );
  
  if (foundUrgency.length > 0) {
    issues.push({ 
      type: 'warning', 
      message: `Urgency tactics detected: ${foundUrgency.join(', ')}` 
    });
    riskScore += foundUrgency.length * 5;
  }
  
  // Check for reply-to mismatch
  if (fromEmail && replyToEmail) {
    const fromDomain = extractDomain(fromEmail);
    const replyToDomain = extractDomain(replyToEmail);
    
    if (fromDomain && replyToDomain && fromDomain !== replyToDomain) {
      issues.push({ 
        type: 'error', 
        message: `Reply-To mismatch: From domain (${fromDomain}) differs from Reply-To domain (${replyToDomain})` 
      });
      riskScore += 25;
    }
  }
  
  // Extract and analyze links
  const urlRegex = /https?:\/\/[^\s<>"{}|\\^`\[\]]+/gi;
  const links = emailText.match(urlRegex) || [];
  
  if (links.length > 0) {
    const suspiciousLinks = [];
    
    links.forEach(link => {
      try {
        const url = new URL(link);
        const hostname = url.hostname.toLowerCase();
        
        // Check for suspicious TLDs
        const suspiciousTLDs = ['.tk', '.ml', '.ga', '.cf', '.gq'];
        if (suspiciousTLDs.some(tld => hostname.endsWith(tld))) {
          suspiciousLinks.push(link);
        }
        
        // Check for IP addresses
        const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
        if (ipRegex.test(hostname)) {
          suspiciousLinks.push(link);
        }
        
        // Check for URL shortening
        const shorteners = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl'];
        if (shorteners.some(short => hostname.includes(short))) {
          suspiciousLinks.push(link);
        }
      } catch (e) {
        // Invalid URL
      }
    });
    
    if (suspiciousLinks.length > 0) {
      issues.push({ 
        type: 'error', 
        message: `Suspicious links detected: ${suspiciousLinks.slice(0, 3).join(', ')}` 
      });
      riskScore += suspiciousLinks.length * 10;
    }
    
    if (links.length > 5) {
      issues.push({ 
        type: 'warning', 
        message: `Unusually high number of links (${links.length})` 
      });
      riskScore += 5;
    }
  }
  
  // Check for poor grammar indicators (basic)
  const grammarIssues = [
    { pattern: /\b(youre|ur|thru|thx|pls|plz)\b/gi, message: 'Informal abbreviations detected' },
    { pattern: /\b(!!!|???)\b/g, message: 'Excessive punctuation' },
    { pattern: /\b(free money|congratulations|winner|prize|claim now)\b/gi, message: 'Common scam phrases detected' }
  ];
  
  grammarIssues.forEach(check => {
    if (check.pattern.test(emailText)) {
      issues.push({ type: 'warning', message: check.message });
      riskScore += 5;
    }
  });
  
  // Check for suspicious attachment mentions
  const attachmentKeywords = ['attachment', 'download', 'open file', 'see document'];
  const hasAttachmentMention = attachmentKeywords.some(keyword => 
    emailLower.includes(keyword)
  );
  
  if (hasAttachmentMention && !emailText.match(/^content-type:.*multipart/i)) {
    issues.push({ 
      type: 'warning', 
      message: 'Mentions attachments but email structure may not support them' 
    });
    riskScore += 10;
  }
  
  // Check sender domain reputation (basic TLD check)
  if (fromEmail) {
    const domain = extractDomain(fromEmail);
    if (domain) {
      const suspiciousTLDs = ['.tk', '.ml', '.ga', '.cf', '.gq', '.top', '.xyz'];
      if (suspiciousTLDs.some(tld => domain.endsWith(tld))) {
        issues.push({ 
          type: 'error', 
          message: `Suspicious sender domain TLD: ${domain}` 
        });
        riskScore += 20;
      }
    }
  }
  
  // Determine risk level
  let riskLevel = 'low';
  if (riskScore >= 50) riskLevel = 'high';
  else if (riskScore >= 25) riskLevel = 'medium';
  
  return {
    riskScore,
    riskLevel,
    issues,
    fromEmail,
    replyToEmail,
    subject,
    linkCount: links.length
  };
}

function extractDomain(email) {
  const match = email.match(/@([^\s<>]+)/i);
  return match ? match[1].toLowerCase() : null;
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
  
  let emailInfoHTML = '';
  if (analysis.fromEmail || analysis.replyToEmail || analysis.subject) {
    emailInfoHTML = `
      <div class="space-y-2 mb-4">
        ${analysis.fromEmail ? `<p class="text-gray-300"><strong>From:</strong> ${analysis.fromEmail}</p>` : ''}
        ${analysis.replyToEmail ? `<p class="text-gray-300"><strong>Reply-To:</strong> ${analysis.replyToEmail}</p>` : ''}
        ${analysis.subject ? `<p class="text-gray-300"><strong>Subject:</strong> ${analysis.subject}</p>` : ''}
        <p class="text-gray-300"><strong>Links Found:</strong> ${analysis.linkCount}</p>
      </div>
    `;
  }
  
  container.innerHTML = `
    <div class="result-card ${riskClass}">
      <div class="flex items-center space-x-2 mb-4">
        <span class="text-2xl">${riskEmoji}</span>
        <h3 class="text-xl font-semibold">Risk Level: ${analysis.riskLevel.toUpperCase()}</h3>
        <span class="ml-auto text-lg">Score: ${analysis.riskScore}/100</span>
      </div>
      
      ${emailInfoHTML}
      
      <div class="border-t border-gray-700 pt-4">
        <h4 class="font-semibold text-gray-300 mb-2">Analysis Results:</h4>
        <div class="space-y-2">
          ${issuesHTML}
        </div>
      </div>
      
      <div class="border-t border-gray-700 pt-4 mt-4">
        <p class="text-gray-400 text-sm">
          <strong>Note:</strong> This is a heuristic analysis. Always verify suspicious emails 
          through official channels and never click links or download attachments from untrusted sources.
        </p>
      </div>
    </div>
  `;
}

