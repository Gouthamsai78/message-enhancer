# Technical Specification - Prompt Enhancer Chrome Extension

## System Overview

The Prompt Enhancer is a Chrome extension that transforms casual text into polished, professional messages across various web platforms. It uses OpenRouter API for AI-powered text enhancement and provides both popup and inline interaction modes.

## Architecture Components

### 1. Chrome Extension Structure (Manifest V3)

```json
{
  "manifest_version": 3,
  "name": "Prompt Enhancer",
  "version": "1.0.0",
  "description": "Transform casual text into polished messages with AI",
  "permissions": [
    "storage",
    "activeTab",
    "scripting"
  ],
  "host_permissions": [
    "https://*.linkedin.com/*",
    "https://*.instagram.com/*",
    "https://mail.google.com/*",
    "https://web.whatsapp.com/*",
    "https://openrouter.ai/*"
  ],
  "action": {
    "default_popup": "popup/popup.html",
    "default_title": "Prompt Enhancer",
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  },
  "background": {
    "service_worker": "background/service-worker.js"
  },
  "content_scripts": [
    {
      "matches": [
        "https://*.linkedin.com/*",
        "https://*.instagram.com/*",
        "https://mail.google.com/*",
        "https://web.whatsapp.com/*"
      ],
      "js": ["content/content.js"],
      "css": ["content/content.css"],
      "run_at": "document_idle"
    }
  ],
  "web_accessible_resources": [
    {
      "resources": ["icons/*"],
      "matches": ["<all_urls>"]
    }
  ]
}
```

### 2. Data Models

#### Prompt Model
```typescript
interface Prompt {
  id: string;                    // Unique identifier
  name: string;                  // Display name (max 50 chars)
  instruction: string;           // AI instruction (max 500 chars)
  isDefault: boolean;            // System-provided prompt
  createdAt: number;             // Timestamp
  updatedAt: number;             // Last modified timestamp
  usageCount: number;            // Times used
  category?: string;             // Optional categorization
  tags?: string[];               // Optional tags
}
```

#### Settings Model
```typescript
interface Settings {
  selectedPromptId: string;      // Currently selected prompt
  apiKey?: string;               // User-provided OpenRouter key (future)
  maxTokens: number;             // API response limit (50-300)
  temperature: number;           // AI creativity (0.0-1.0)
  autoInject: boolean;           // Auto-inject inline buttons
  showTooltips: boolean;         // Show help tooltips
  theme: 'light' | 'dark';       // UI theme
}
```

#### Usage Statistics Model
```typescript
interface UsageStats {
  totalRephrases: number;        // Total rephrase attempts
  acceptedRephrases: number;     // Accepted rephrases
  acceptanceRate: number;        // Calculated acceptance rate
  platformUsage: {               // Usage by platform
    [platform: string]: number;
  };
  promptUsage: {                 // Usage by prompt
    [promptId: string]: number;
  };
  dailyUsage: {                  // Daily usage tracking
    [date: string]: number;
  };
}
```

### 3. API Specifications

#### OpenRouter API Integration

**Base Configuration**:
```javascript
const API_CONFIG = {
  baseURL: 'https://openrouter.ai/api/v1',
  defaultModel: 'anthropic/claude-3-haiku',
  fallbackModel: 'openai/gpt-3.5-turbo',
  maxTokens: 150,
  temperature: 0.7,
  timeout: 10000 // 10 seconds
};
```

**Request Format**:
```javascript
POST /chat/completions
Headers:
  Authorization: Bearer ${API_KEY}
  Content-Type: application/json
  HTTP-Referer: ${chrome.runtime.getURL('')}
  X-Title: Prompt Enhancer Extension

Body:
{
  "model": "anthropic/claude-3-haiku",
  "messages": [
    {
      "role": "system",
      "content": "You are a professional writing assistant. Rewrite messages according to instructions. Return only the rewritten text without quotes or explanations."
    },
    {
      "role": "user",
      "content": "Instructions: ${promptInstruction}\n\nOriginal: \"${userText}\"\n\nRewritten:"
    }
  ],
  "max_tokens": 150,
  "temperature": 0.7,
  "stream": false
}
```

**Response Format**:
```javascript
{
  "id": "chatcmpl-...",
  "object": "chat.completion",
  "created": 1677652288,
  "model": "anthropic/claude-3-haiku",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "Enhanced message text here"
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 56,
    "completion_tokens": 31,
    "total_tokens": 87
  }
}
```

### 4. Platform Integration Specifications

#### Platform Detection Matrix
```javascript
const PLATFORM_CONFIGS = {
  linkedin: {
    name: 'LinkedIn',
    detection: {
      hostname: 'linkedin.com',
      path: '/messaging',
      required: true
    },
    selectors: {
      messageInput: [
        '[contenteditable="true"][data-placeholder*="message"]',
        '.msg-form__contenteditable',
        '[data-control-name="message_input"]'
      ],
      sendButton: [
        'button[data-control-name="send"]',
        'button[type="submit"][data-control-name="send"]'
      ],
      container: [
        '.msg-form__send-button',
        '.msg-form__footer'
      ]
    },
    injection: {
      position: 'beforeend',
      offset: { right: 8, top: '50%' }
    }
  },
  
  instagram: {
    name: 'Instagram',
    detection: {
      hostname: 'instagram.com',
      path: '/direct',
      required: true
    },
    selectors: {
      messageInput: [
        'div[contenteditable="true"][data-testid="message-input"]',
        'textarea[placeholder*="Message"]'
      ],
      sendButton: [
        'button[type="submit"]',
        'div[role="button"][tabindex="0"]'
      ],
      container: [
        '._ac69',
        '._ab8w'
      ]
    },
    injection: {
      position: 'beforeend',
      offset: { right: 12, top: '50%' }
    }
  },
  
  gmail: {
    name: 'Gmail',
    detection: {
      hostname: 'mail.google.com',
      path: null,
      required: false
    },
    selectors: {
      messageInput: [
        'div[contenteditable="true"][aria-label*="Message Body"]',
        'div[contenteditable="true"][role="textbox"]'
      ],
      sendButton: [
        'div[data-tooltip="Send"]',
        'div[aria-label*="Send"]'
      ],
      container: [
        '.btA',
        '.dC'
      ]
    },
    injection: {
      position: 'beforeend',
      offset: { right: 16, bottom: 8 }
    }
  },
  
  whatsapp: {
    name: 'WhatsApp Web',
    detection: {
      hostname: 'web.whatsapp.com',
      path: null,
      required: false
    },
    selectors: {
      messageInput: [
        'div[contenteditable="true"][data-tab="10"]',
        'div[contenteditable="true"][role="textbox"]'
      ],
      sendButton: [
        'span[data-testid="send"]',
        'button[data-testid="compose-btn-send"]'
      ],
      container: [
        '._13NKt',
        '._2lSWV'
      ]
    },
    injection: {
      position: 'beforeend',
      offset: { right: 10, top: '50%' }
    }
  }
};
```

### 5. Storage Specifications

#### Chrome Storage Schema
```javascript
// chrome.storage.local structure
{
  // User prompts
  prompts: Prompt[],
  
  // Application settings
  settings: Settings,
  
  // Usage statistics
  usage: UsageStats,
  
  // Cache for recent rephrases (session only)
  cache: {
    [textHash: string]: {
      original: string,
      rephrased: string,
      timestamp: number,
      promptId: string
    }
  },
  
  // User onboarding state
  onboarding: {
    completed: boolean,
    currentStep: number,
    skipped: boolean
  }
}
```

#### Storage Limits & Management
- **Total Storage Limit**: 5MB (Chrome extension limit)
- **Prompt Limit**: 100 custom prompts per user
- **Cache Retention**: 24 hours for rephrase cache
- **Cleanup Strategy**: Auto-cleanup old cache entries and usage data

### 6. User Interface Specifications

#### Popup Interface (320x480px)
```html
<!-- popup/popup.html -->
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="popup.css">
</head>
<body>
  <div class="popup-container">
    <!-- Header -->
    <header class="popup-header">
      <h1>Prompt Enhancer</h1>
      <button id="settingsBtn" class="icon-btn" title="Settings">⚙️</button>
    </header>
    
    <!-- Prompt Selector -->
    <section class="prompt-section">
      <label for="promptSelector">Choose Style:</label>
      <div id="promptSelector" class="prompt-chips"></div>
    </section>
    
    <!-- Input Area -->
    <section class="input-section">
      <label for="userText">Your Message:</label>
      <textarea 
        id="userText" 
        placeholder="Type your message here..."
        maxlength="500"
        rows="4"
      ></textarea>
      <div class="char-counter">
        <span id="charCount">0</span>/500
      </div>
    </section>
    
    <!-- Action Button -->
    <section class="action-section">
      <button id="rephraseBtn" class="primary-btn" disabled>
        ✨ Rephrase
      </button>
    </section>
    
    <!-- Result Card -->
    <section id="resultCard" class="result-card hidden">
      <div class="result-header">
        <h3>Enhanced Message</h3>
        <button id="copyBtn" class="icon-btn" title="Copy">📋</button>
      </div>
      <div id="resultText" class="result-text"></div>
      <div class="result-actions">
        <button id="acceptBtn" class="success-btn">Accept</button>
        <button id="declineBtn" class="secondary-btn">Try Again</button>
      </div>
    </section>
    
    <!-- Footer -->
    <footer class="popup-footer">
      <button id="managePromptsBtn" class="text-btn">
        Manage Prompts
      </button>
    </footer>
  </div>
  
  <script src="popup.js"></script>
</body>
</html>
```

#### Inline Button Specifications
```css
.prompt-enhancer-btn {
  position: absolute;
  width: 28px;
  height: 28px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  border-radius: 6px;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  z-index: 10000;
  transition: all 0.2s ease;
  box-shadow: 0 2px 8px rgba(0,0,0,0.15);
}

.prompt-enhancer-btn:hover {
  transform: scale(1.05);
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
}

.prompt-enhancer-btn:active {
  transform: scale(0.95);
}

.prompt-enhancer-btn.loading {
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}
```

#### Accept/Decline Overlay
```css
.prompt-enhancer-overlay {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: white;
  border: 1px solid #e1e5e9;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.12);
  z-index: 10001;
  max-width: 400px;
  min-width: 300px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  animation: slideIn 0.2s ease-out;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translate(-50%, -60%);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%);
  }
}
```

### 7. Security Specifications

#### Content Security Policy
```json
{
  "content_security_policy": {
    "extension_pages": "script-src 'self'; object-src 'self'; connect-src https://openrouter.ai https://*.openrouter.ai"
  }
}
```

#### API Key Management
```javascript
// For MVP: Embedded key with obfuscation
const API_KEY = atob('c2stb3ItdjEtYWJjZGVmZ2hpams='); // Base64 encoded

// For production: User-provided keys
class APIKeyManager {
  static async getAPIKey() {
    const settings = await chrome.storage.local.get(['settings']);
    return settings.settings?.apiKey || this.getEmbeddedKey();
  }
  
  static getEmbeddedKey() {
    // Obfuscated embedded key for MVP
    return this.deobfuscate(EMBEDDED_KEY);
  }
  
  static async setUserAPIKey(key) {
    const settings = await chrome.storage.local.get(['settings']);
    const updatedSettings = { ...settings.settings, apiKey: key };
    await chrome.storage.local.set({ settings: updatedSettings });
  }
}
```

#### Data Privacy Measures
- No user text stored permanently
- API requests use HTTPS only
- No tracking or analytics without consent
- Local storage only (no cloud sync in MVP)
- Clear data deletion options

### 8. Performance Specifications

#### Bundle Size Targets
- **Total Extension Size**: < 500KB
- **Popup Bundle**: < 100KB
- **Content Script**: < 50KB
- **Background Script**: < 30KB
- **Assets (icons, CSS)**: < 20KB

#### Performance Metrics
- **Popup Load Time**: < 200ms
- **API Response Time**: < 3s (target < 2s)
- **Button Injection Time**: < 100ms
- **Memory Usage**: < 10MB total
- **CPU Usage**: < 5% during active use

#### Optimization Strategies
```javascript
// Request debouncing
const debouncedRephrase = debounce(async (text, promptId) => {
  return await rephraseText(text, promptId);
}, 500);

// Response caching
class ResponseCache {
  static cache = new Map();
  static maxSize = 50;
  static ttl = 24 * 60 * 60 * 1000; // 24 hours
  
  static get(key) {
    const item = this.cache.get(key);
    if (item && Date.now() - item.timestamp < this.ttl) {
      return item.data;
    }
    this.cache.delete(key);
    return null;
  }
  
  static set(key, data) {
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, { data, timestamp: Date.now() });
  }
}
```

### 9. Error Handling Specifications

#### Error Categories
```javascript
const ERROR_TYPES = {
  // Network errors
  NETWORK_ERROR: {
    code: 'NETWORK_ERROR',
    message: 'Check your internet connection and try again',
    retry: true
  },
  
  // API errors
  API_RATE_LIMIT: {
    code: 'API_RATE_LIMIT',
    message: 'Too many requests. Please wait a moment',
    retry: true,
    retryAfter: 60000
  },
  
  API_INVALID_KEY: {
    code: 'API_INVALID_KEY',
    message: 'API key is invalid. Please check settings',
    retry: false
  },
  
  API_QUOTA_EXCEEDED: {
    code: 'API_QUOTA_EXCEEDED',
    message: 'Daily quota exceeded. Try again tomorrow',
    retry: false
  },
  
  // Platform errors
  PLATFORM_UNSUPPORTED: {
    code: 'PLATFORM_UNSUPPORTED',
    message: 'This platform is not yet supported',
    retry: false
  },
  
  ELEMENT_NOT_FOUND: {
    code: 'ELEMENT_NOT_FOUND',
    message: 'Unable to find message input. Please refresh',
    retry: true
  },
  
  // Input errors
  TEXT_TOO_LONG: {
    code: 'TEXT_TOO_LONG',
    message: 'Message is too long. Please shorten it',
    retry: false
  },
  
  TEXT_EMPTY: {
    code: 'TEXT_EMPTY',
    message: 'Please enter some text to rephrase',
    retry: false
  }
};
```

#### Error Recovery Strategies
```javascript
class ErrorHandler {
  static async handleError(error, context) {
    const errorType = this.categorizeError(error);
    
    // Log error for debugging
    console.error(`[${context}] ${errorType.code}:`, error);
    
    // Show user-friendly message
    this.showUserMessage(errorType.message, errorType.retry);
    
    // Attempt recovery if possible
    if (errorType.retry) {
      return await this.attemptRecovery(error, context);
    }
    
    return false;
  }
  
  static async attemptRecovery(error, context) {
    switch (context) {
      case 'api_call':
        // Retry with exponential backoff
        return await this.retryWithBackoff(() => makeAPICall());
      
      case 'element_injection':
        // Re-scan DOM and retry injection
        return await this.retryElementInjection();
      
      default:
        return false;
    }
  }
}
```

### 10. Testing Specifications

#### Unit Test Coverage
- **Storage utilities**: 100% coverage
- **API integration**: 95% coverage
- **Platform detection**: 90% coverage
- **UI components**: 85% coverage
- **Error handling**: 95% coverage

#### Integration Test Scenarios
```javascript
describe('Rephrase Workflow', () => {
  test('should complete full rephrase cycle', async () => {
    // 1. Inject button on supported platform
    await injectButton('linkedin');
    expect(getInjectedButton()).toBeTruthy();
    
    // 2. Extract text from input
    await typeInInput('hey whats up');
    const extractedText = extractTextFromInput();
    expect(extractedText).toBe('hey whats up');
    
    // 3. Call API and get response
    const response = await rephraseText(extractedText, 'professional');
    expect(response.success).toBe(true);
    expect(response.text).toBeTruthy();
    
    // 4. Show accept/decline overlay
    showResultOverlay(response.text);
    expect(getResultOverlay()).toBeTruthy();
    
    // 5. Accept and replace text
    clickAcceptButton();
    const newText = extractTextFromInput();
    expect(newText).toBe(response.text);
  });
});
```

#### E2E Test Matrix
| Platform | Test Scenario | Expected Result |
|----------|---------------|-----------------|
| LinkedIn | Message composition | Button appears, rephrase works |
| Instagram | DM interface | Button appears, text replaces |
| Gmail | Email compose | Button appears, formatting preserved |
| WhatsApp | Message input | Button appears, emoji handling |

### 11. Deployment Specifications

#### Build Process
```json
{
  "scripts": {
    "dev": "webpack --mode development --watch",
    "build": "webpack --mode production",
    "test": "jest",
    "lint": "eslint src/",
    "package": "npm run build && zip -r prompt-enhancer.zip dist/",
    "analyze": "webpack-bundle-analyzer dist/stats.json"
  }
}
```

#### Chrome Web Store Requirements
- **Extension Size**: < 128MB (well under limit)
- **Icon Sizes**: 16x16, 48x48, 128x128 PNG
- **Screenshots**: 1280x800 or 640x400
- **Privacy Policy**: Required for data collection
- **Permissions Justification**: Document each permission use

#### Version Management
```javascript
// Semantic versioning: MAJOR.MINOR.PATCH
// 1.0.0 - Initial release
// 1.0.1 - Bug fixes
// 1.1.0 - New features
// 2.0.0 - Breaking changes

const VERSION_CONFIG = {
  current: '1.0.0',
  minSupportedVersion: '1.0.0',
  updateCheckInterval: 24 * 60 * 60 * 1000, // 24 hours
  autoUpdateEnabled: true
};
```

This technical specification provides the detailed blueprint for implementing the Prompt Enhancer Chrome extension with all necessary technical details, constraints, and requirements.