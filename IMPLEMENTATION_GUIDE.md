# Implementation Guide - Prompt Enhancer Chrome Extension

## Development Setup & Build Process

### Project Initialization
```bash
# Initialize project
npm init -y

# Development dependencies
npm install --save-dev webpack webpack-cli copy-webpack-plugin
npm install --save-dev eslint prettier

# No runtime dependencies needed (vanilla JS approach)
```

### Build Configuration (webpack.config.js)
```javascript
const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');

module.exports = {
  mode: 'production',
  entry: {
    'background/service-worker': './src/background/service-worker.js',
    'content/content': './src/content/content.js',
    'popup/popup': './src/popup/popup.js',
    'settings/settings': './src/settings/settings.js'
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].js',
    clean: true
  },
  plugins: [
    new CopyPlugin({
      patterns: [
        { from: 'src/manifest.json', to: 'manifest.json' },
        { from: 'src/popup/popup.html', to: 'popup/popup.html' },
        { from: 'src/popup/popup.css', to: 'popup/popup.css' },
        { from: 'src/settings/settings.html', to: 'settings/settings.html' },
        { from: 'src/settings/settings.css', to: 'settings/settings.css' },
        { from: 'src/icons', to: 'icons' }
      ]
    })
  ]
};
```

## Core Implementation Patterns

### 1. Chrome Storage Wrapper
```javascript
// shared/storage.js
class StorageManager {
  static async getPrompts() {
    const result = await chrome.storage.local.get(['prompts']);
    return result.prompts || this.getDefaultPrompts();
  }

  static async savePrompt(prompt) {
    const prompts = await this.getPrompts();
    const newPrompt = {
      id: this.generateId(),
      ...prompt,
      createdAt: Date.now(),
      usageCount: 0
    };
    prompts.push(newPrompt);
    await chrome.storage.local.set({ prompts });
    return newPrompt;
  }

  static async updatePrompt(id, updates) {
    const prompts = await this.getPrompts();
    const index = prompts.findIndex(p => p.id === id);
    if (index !== -1) {
      prompts[index] = { ...prompts[index], ...updates };
      await chrome.storage.local.set({ prompts });
    }
  }

  static async deletePrompt(id) {
    const prompts = await this.getPrompts();
    const filtered = prompts.filter(p => p.id !== id);
    await chrome.storage.local.set({ prompts: filtered });
  }

  static getDefaultPrompts() {
    return [
      {
        id: 'professional',
        name: 'Professional',
        instruction: 'Rewrite this message to be professional and concise, suitable for business communication.',
        isDefault: true
      },
      {
        id: 'friendly',
        name: 'Friendly',
        instruction: 'Make this message warm and friendly while keeping it professional.',
        isDefault: true
      },
      {
        id: 'formal',
        name: 'Formal',
        instruction: 'Transform this into a formal, polished message appropriate for official correspondence.',
        isDefault: true
      }
    ];
  }

  static generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}
```

### 2. OpenRouter API Integration
```javascript
// shared/api.js
class OpenRouterAPI {
  static API_KEY = 'YOUR_OPENROUTER_API_KEY'; // Will be embedded for MVP
  static BASE_URL = 'https://openrouter.ai/api/v1';
  static DEFAULT_MODEL = 'anthropic/claude-3-haiku';

  static async rephrase(userText, promptInstruction, options = {}) {
    const payload = {
      model: options.model || this.DEFAULT_MODEL,
      messages: [
        {
          role: 'system',
          content: 'You are a professional writing assistant. Rewrite the user\'s message according to their instructions. Return only the rewritten text, no explanations or quotes.'
        },
        {
          role: 'user',
          content: `Instructions: ${promptInstruction}\n\nOriginal message: "${userText}"\n\nRewritten message:`
        }
      ],
      max_tokens: options.maxTokens || 150,
      temperature: options.temperature || 0.7
    };

    try {
      const response = await fetch(`${this.BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': chrome.runtime.getURL(''),
          'X-Title': 'Prompt Enhancer Extension'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return {
        success: true,
        text: data.choices[0].message.content.trim(),
        usage: data.usage
      };
    } catch (error) {
      console.error('OpenRouter API Error:', error);
      return {
        success: false,
        error: error.message,
        fallback: userText
      };
    }
  }
}
```

### 3. Platform Detection System
```javascript
// content/platform-selectors.js
class PlatformDetector {
  static PLATFORMS = {
    linkedin: {
      name: 'LinkedIn',
      selectors: {
        messageInput: '[contenteditable="true"][data-placeholder*="message"], .msg-form__contenteditable',
        sendButton: 'button[data-control-name="send"], button[type="submit"][data-control-name="send"]',
        container: '.msg-form__send-button, .msg-form__footer'
      },
      detectUrl: () => window.location.hostname.includes('linkedin.com')
    },
    
    instagram: {
      name: 'Instagram',
      selectors: {
        messageInput: 'div[contenteditable="true"][data-testid="message-input"]',
        sendButton: 'button[type="submit"]',
        container: '._ac69'
      },
      detectUrl: () => window.location.hostname.includes('instagram.com')
    },
    
    gmail: {
      name: 'Gmail',
      selectors: {
        messageInput: 'div[contenteditable="true"][aria-label*="Message Body"]',
        sendButton: 'div[data-tooltip="Send"], div[aria-label*="Send"]',
        container: '.btA'
      },
      detectUrl: () => window.location.hostname.includes('mail.google.com')
    },
    
    whatsapp: {
      name: 'WhatsApp Web',
      selectors: {
        messageInput: 'div[contenteditable="true"][data-tab="10"]',
        sendButton: 'span[data-testid="send"], button[data-testid="compose-btn-send"]',
        container: '._13NKt'
      },
      detectUrl: () => window.location.hostname.includes('web.whatsapp.com')
    }
  };

  static detectCurrentPlatform() {
    for (const [key, platform] of Object.entries(this.PLATFORMS)) {
      if (platform.detectUrl()) {
        return { key, ...platform };
      }
    }
    return null;
  }

  static findElements(platform) {
    const elements = {};
    for (const [key, selector] of Object.entries(platform.selectors)) {
      elements[key] = document.querySelector(selector);
    }
    return elements;
  }
}
```

### 4. Inline Button Injection
```javascript
// content/inline-ui.js
class InlineUI {
  constructor(platform) {
    this.platform = platform;
    this.button = null;
    this.overlay = null;
    this.originalText = '';
  }

  createButton() {
    const button = document.createElement('button');
    button.className = 'prompt-enhancer-btn';
    button.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        <path d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
      </svg>
    `;
    button.title = 'Enhance with AI';
    button.style.cssText = `
      position: absolute;
      right: 8px;
      top: 50%;
      transform: translateY(-50%);
      background: #0066cc;
      color: white;
      border: none;
      border-radius: 4px;
      padding: 6px;
      cursor: pointer;
      z-index: 10000;
      font-size: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
    `;

    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.handleRephrase();
    });

    return button;
  }

  inject() {
    const elements = PlatformDetector.findElements(this.platform);
    if (!elements.container || !elements.messageInput) return false;

    // Remove existing button
    this.remove();

    // Create and inject new button
    this.button = this.createButton();
    elements.container.style.position = 'relative';
    elements.container.appendChild(this.button);

    return true;
  }

  remove() {
    if (this.button) {
      this.button.remove();
      this.button = null;
    }
    this.removeOverlay();
  }

  async handleRephrase() {
    const elements = PlatformDetector.findElements(this.platform);
    const messageInput = elements.messageInput;
    
    if (!messageInput) return;

    const text = this.extractText(messageInput);
    if (!text.trim()) return;

    this.originalText = text;
    this.showLoading();

    try {
      // Send message to background script
      const response = await chrome.runtime.sendMessage({
        action: 'rephrase',
        text: text,
        platform: this.platform.key
      });

      if (response.success) {
        this.showResult(response.text, messageInput);
      } else {
        this.showError(response.error);
      }
    } catch (error) {
      this.showError('Failed to rephrase text');
    }
  }

  extractText(element) {
    return element.innerText || element.textContent || '';
  }

  showResult(newText, inputElement) {
    this.removeOverlay();
    
    const overlay = document.createElement('div');
    overlay.className = 'prompt-enhancer-overlay';
    overlay.innerHTML = `
      <div class="pe-result-card">
        <div class="pe-result-text">${this.escapeHtml(newText)}</div>
        <div class="pe-actions">
          <button class="pe-btn pe-btn-accept">Accept</button>
          <button class="pe-btn pe-btn-decline">Decline</button>
        </div>
      </div>
    `;

    // Add styles
    overlay.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      border: 1px solid #ddd;
      border-radius: 8px;
      padding: 16px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 10001;
      max-width: 400px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;

    // Event listeners
    overlay.querySelector('.pe-btn-accept').addEventListener('click', () => {
      this.acceptText(newText, inputElement);
    });

    overlay.querySelector('.pe-btn-decline').addEventListener('click', () => {
      this.declineText();
    });

    document.body.appendChild(overlay);
    this.overlay = overlay;
  }

  acceptText(newText, inputElement) {
    // Set new text in input
    if (inputElement.contentEditable === 'true') {
      inputElement.innerText = newText;
      // Trigger input event
      inputElement.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      inputElement.value = newText;
      inputElement.dispatchEvent(new Event('input', { bubbles: true }));
    }
    
    this.removeOverlay();
    
    // Update usage statistics
    chrome.runtime.sendMessage({
      action: 'updateStats',
      accepted: true
    });
  }

  declineText() {
    this.removeOverlay();
    
    // Update usage statistics
    chrome.runtime.sendMessage({
      action: 'updateStats',
      accepted: false
    });
  }

  showLoading() {
    // Add loading state to button
    if (this.button) {
      this.button.innerHTML = '⏳';
      this.button.disabled = true;
    }
  }

  showError(message) {
    this.removeOverlay();
    
    // Reset button
    if (this.button) {
      this.button.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <path d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
      `;
      this.button.disabled = false;
    }

    // Show error toast
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #ff4444;
      color: white;
      padding: 12px 16px;
      border-radius: 4px;
      z-index: 10002;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;
    
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  removeOverlay() {
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}
```

### 5. Background Script (Service Worker)
```javascript
// background/service-worker.js
class BackgroundService {
  constructor() {
    this.setupMessageHandlers();
  }

  setupMessageHandlers() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      this.handleMessage(request, sender, sendResponse);
      return true; // Keep message channel open for async response
    });
  }

  async handleMessage(request, sender, sendResponse) {
    try {
      switch (request.action) {
        case 'rephrase':
          await this.handleRephrase(request, sendResponse);
          break;
        case 'updateStats':
          await this.updateStats(request.accepted);
          sendResponse({ success: true });
          break;
        default:
          sendResponse({ success: false, error: 'Unknown action' });
      }
    } catch (error) {
      console.error('Background script error:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleRephrase(request, sendResponse) {
    try {
      // Get current selected prompt
      const settings = await chrome.storage.local.get(['settings']);
      const selectedPromptId = settings.settings?.selectedPromptId || 'professional';
      
      const prompts = await StorageManager.getPrompts();
      const selectedPrompt = prompts.find(p => p.id === selectedPromptId) || prompts[0];

      // Call OpenRouter API
      const result = await OpenRouterAPI.rephrase(
        request.text,
        selectedPrompt.instruction,
        {
          platform: request.platform
        }
      );

      if (result.success) {
        // Update prompt usage
        await StorageManager.updatePrompt(selectedPrompt.id, {
          usageCount: selectedPrompt.usageCount + 1
        });

        sendResponse({
          success: true,
          text: result.text,
          promptUsed: selectedPrompt.name
        });
      } else {
        sendResponse({
          success: false,
          error: result.error || 'Failed to rephrase text'
        });
      }
    } catch (error) {
      sendResponse({
        success: false,
        error: 'Service temporarily unavailable'
      });
    }
  }

  async updateStats(accepted) {
    const result = await chrome.storage.local.get(['usage']);
    const usage = result.usage || { totalRephrases: 0, acceptedRephrases: 0 };
    
    usage.totalRephrases++;
    if (accepted) {
      usage.acceptedRephrases++;
    }
    
    usage.acceptanceRate = usage.totalRephrases > 0 
      ? usage.acceptedRephrases / usage.totalRephrases 
      : 0;

    await chrome.storage.local.set({ usage });
  }
}

// Initialize background service
new BackgroundService();
```

### 6. Popup Implementation
```javascript
// popup/popup.js
class PopupUI {
  constructor() {
    this.selectedPromptId = null;
    this.prompts = [];
    this.init();
  }

  async init() {
    await this.loadData();
    this.setupEventListeners();
    this.render();
  }

  async loadData() {
    this.prompts = await StorageManager.getPrompts();
    const settings = await chrome.storage.local.get(['settings']);
    this.selectedPromptId = settings.settings?.selectedPromptId || this.prompts[0]?.id;
  }

  setupEventListeners() {
    document.getElementById('rephraseBtn').addEventListener('click', () => {
      this.handleRephrase();
    });

    document.getElementById('managePromptsBtn').addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('settings/settings.html') });
    });

    document.getElementById('userText').addEventListener('input', (e) => {
      this.updateRephraseButton();
    });
  }

  render() {
    this.renderPromptSelector();
    this.updateRephraseButton();
  }

  renderPromptSelector() {
    const container = document.getElementById('promptSelector');
    container.innerHTML = '';

    this.prompts.forEach(prompt => {
      const chip = document.createElement('button');
      chip.className = `prompt-chip ${prompt.id === this.selectedPromptId ? 'selected' : ''}`;
      chip.textContent = prompt.name;
      chip.addEventListener('click', () => {
        this.selectPrompt(prompt.id);
      });
      container.appendChild(chip);
    });
  }

  selectPrompt(promptId) {
    this.selectedPromptId = promptId;
    chrome.storage.local.set({
      settings: { selectedPromptId: promptId }
    });
    this.renderPromptSelector();
  }

  async handleRephrase() {
    const userText = document.getElementById('userText').value.trim();
    if (!userText) return;

    this.showLoading();

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'rephrase',
        text: userText,
        platform: 'popup'
      });

      if (response.success) {
        this.showResult(response.text);
      } else {
        this.showError(response.error);
      }
    } catch (error) {
      this.showError('Failed to rephrase text');
    }
  }

  showResult(text) {
    const resultCard = document.getElementById('resultCard');
    const resultText = document.getElementById('resultText');
    
    resultText.textContent = text;
    resultCard.style.display = 'block';
    
    document.getElementById('acceptBtn').onclick = () => {
      this.copyToClipboard(text);
    };
    
    document.getElementById('declineBtn').onclick = () => {
      this.hideResult();
    };

    this.hideLoading();
  }

  async copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      this.showToast('Copied to clipboard!');
      this.hideResult();
    } catch (error) {
      this.showToast('Failed to copy text');
    }
  }

  showLoading() {
    document.getElementById('rephraseBtn').disabled = true;
    document.getElementById('rephraseBtn').textContent = 'Rephrasing...';
  }

  hideLoading() {
    document.getElementById('rephraseBtn').disabled = false;
    document.getElementById('rephraseBtn').textContent = 'Rephrase';
  }

  showError(message) {
    this.showToast(message, 'error');
    this.hideLoading();
  }

  hideResult() {
    document.getElementById('resultCard').style.display = 'none';
  }

  updateRephraseButton() {
    const userText = document.getElementById('userText').value.trim();
    document.getElementById('rephraseBtn').disabled = !userText;
  }

  showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => toast.remove(), 3000);
  }
}

// Initialize popup when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new PopupUI();
});
```

## Testing Strategy Implementation

### Unit Test Example
```javascript
// tests/storage.test.js
describe('StorageManager', () => {
  beforeEach(() => {
    // Mock chrome.storage.local
    global.chrome = {
      storage: {
        local: {
          get: jest.fn(),
          set: jest.fn()
        }
      }
    };
  });

  test('should save new prompt', async () => {
    chrome.storage.local.get.mockResolvedValue({ prompts: [] });
    chrome.storage.local.set.mockResolvedValue();

    const prompt = {
      name: 'Test Prompt',
      instruction: 'Test instruction'
    };

    const result = await StorageManager.savePrompt(prompt);
    
    expect(result.id).toBeDefined();
    expect(result.name).toBe('Test Prompt');
    expect(chrome.storage.local.set).toHaveBeenCalled();
  });
});
```

### E2E Test Example
```javascript
// tests/e2e/linkedin.test.js
describe('LinkedIn Integration', () => {
  test('should inject button and rephrase message', async () => {
    await page.goto('https://linkedin.com/messaging');
    
    // Wait for message input
    await page.waitForSelector('[contenteditable="true"]');
    
    // Type message
    await page.type('[contenteditable="true"]', 'hey whats up');
    
    // Wait for our button to appear
    await page.waitForSelector('.prompt-enhancer-btn');
    
    // Click rephrase button
    await page.click('.prompt-enhancer-btn');
    
    // Wait for result overlay
    await page.waitForSelector('.prompt-enhancer-overlay');
    
    // Click accept
    await page.click('.pe-btn-accept');
    
    // Verify text was replaced
    const newText = await page.$eval('[contenteditable="true"]', el => el.innerText);
    expect(newText).not.toBe('hey whats up');
    expect(newText.length).toBeGreaterThan(0);
  });
});
```

This implementation guide provides the concrete code patterns and structures needed to build the extension efficiently while maintaining code quality and testability.