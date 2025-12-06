# Cybersecurity Toolkit

A browser-based cybersecurity toolkit with 5 security analysis tools. All processing is done client-side for maximum privacy and security.

## Features

### 1. Password Breach Checker
- Check if passwords have been exposed in data breaches
- Uses HaveIBeenPwned's k-Anonymity API
- Only hash prefix is sent, never the full password

### 2. URL Phishing Detector
- Pattern-based heuristic analysis of URLs
- Detects suspicious TLDs, typosquatting, and other phishing indicators
- Fully client-side analysis

### 3. File Malware Checker
- Analyze files for potential malware indicators
- Checks file signatures, extensions, and entropy
- All analysis performed locally - files never uploaded

### 4. Network Info Viewer
- View public IP address and geolocation
- ISP and timezone information
- DNS lookup functionality
- Basic latency measurement

### 5. Email Phishing Analyzer
- Analyze emails for phishing attempts
- Detects urgency tactics, suspicious links, reply-to mismatches
- Grammar and pattern analysis

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start development server:
```bash
npm run dev
```

3. Build for production:
```bash
npm run build
```

4. Preview production build:
```bash
npm run preview
```

## Project Structure

```
cybersecurity-toolkit/
├── src/
│   ├── main.js              # Application entry point
│   ├── app.js               # Main app controller
│   ├── styles/
│   │   └── main.css         # Tailwind CSS styles
│   ├── tools/               # Individual tool implementations
│   │   ├── passwordBreachChecker.js
│   │   ├── urlPhishingDetector.js
│   │   ├── fileMalwareChecker.js
│   │   ├── networkInfoViewer.js
│   │   └── emailPhishingAnalyzer.js
│   └── utils/               # Shared utilities
│       ├── api.js           # API functions
│       └── validators.js    # Input validation
├── public/                  # Static assets
├── index.html
├── package.json
├── vite.config.js
└── tailwind.config.js
```

## Technologies

- **Vite** - Build tool and dev server
- **Vanilla JavaScript** - No framework dependencies
- **Tailwind CSS** - Utility-first CSS framework

## Security & Privacy

- All processing is done client-side
- No data is sent to our servers
- Password checking uses k-Anonymity (only hash prefix sent)
- File analysis is completely local
- CORS-compliant API usage

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)

## License

MIT

