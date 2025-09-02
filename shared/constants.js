// Application Constants
const CONSTANTS = {
  // Extension Info
  EXTENSION_NAME: 'Prompt Enhancer',
  VERSION: '1.0.0',
  
  // API Configuration
  API: {
    TIMEOUT: 10000, // 10 seconds
    MAX_RETRIES: 2,
    RETRY_DELAY: 1000, // 1 second
    CACHE_TTL: 24 * 60 * 60 * 1000, // 24 hours
    MAX_CACHE_SIZE: 50
  },
  
  // Text Limits
  TEXT_LIMITS: {
    MIN_LENGTH: 1,
    MAX_LENGTH: 500,
    PROMPT_NAME_MAX: 50,
    PROMPT_INSTRUCTION_MAX: 500
  },
  
  // UI Configuration
  UI: {
    POPUP_WIDTH: 320,
    POPUP_HEIGHT: 480,
    DEBOUNCE_DELAY: 500,
    ANIMATION_DURATION: 200,
    TOAST_DURATION: 3000
  },
  
  // Platform Configurations
  PLATFORMS: {
    linkedin: {
      name: 'LinkedIn',
      hostname: 'linkedin.com',
      paths: ['/messaging'],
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
      hostname: 'instagram.com',
      paths: ['/direct'],
      selectors: {
        messageInput: [
          'div[contenteditable="true"][data-testid="message-input"]',
          'textarea[placeholder*="Message"]',
          'div[contenteditable="true"][role="textbox"]',
          'div[contenteditable="true"]'
        ],
        sendButton: [
          'button[type="submit"]',
          'div[role="button"][tabindex="0"]',
          'button[aria-label*="Send"]',
          'svg[aria-label*="Send"]'
        ],
        container: [
          'div[role="textbox"]',
          'div[data-testid="message-input"]',
          'form',
          'div[style*="flex"]'
        ]
      },
      injection: {
        position: 'beforeend',
        offset: { right: 12, top: '50%' }
      }
    },
    
    gmail: {
      name: 'Gmail',
      hostname: 'mail.google.com',
      paths: null, // Any path
      selectors: {
        messageInput: [
          'div[contenteditable="true"][aria-label*="Message Body"]',
          'div[contenteditable="true"][data-placeholder*="Message"]',
          'div[contenteditable="true"][role="textbox"]',
          'div[contenteditable="true"][g_editable="true"]',
          'div[contenteditable="true"]',
          'textarea[name="body"]',
          '.editable[contenteditable="true"]',
          '.Am[contenteditable="true"]'
        ],
        sendButton: [
          'div[data-tooltip="Send"]',
          'div[aria-label*="Send"]',
          'div[role="button"][aria-label*="Send"]',
          'button[aria-label*="Send"]',
          'div[data-tooltip*="Send"]',
          '.T-I.T-I-atl',
          '.T-I.T-I-KE'
        ],
        container: [
          '.btA',
          '.dC',
          '.Am.Al.editable',
          'div[role="textbox"]',
          'form[method="POST"]',
          'div[aria-label*="Message Body"]',
          '.editable',
          '.Am',
          '.AD',
          'div[data-block="true"]'
        ]
      },
      injection: {
        position: 'beforeend',
        offset: { right: 16, bottom: 8 }
      }
    },
    
    whatsapp: {
      name: 'WhatsApp Web',
      hostname: 'web.whatsapp.com',
      paths: null, // Any path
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
  },
  
  // Error Types
  ERRORS: {
    NETWORK_ERROR: {
      code: 'NETWORK_ERROR',
      message: 'Check your internet connection and try again',
      retry: true
    },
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
    API_KEY_MISSING: {
      code: 'API_KEY_MISSING',
      message: 'API key not configured. Please set your OpenRouter API key in settings',
      retry: false
    },
    API_QUOTA_EXCEEDED: {
      code: 'API_QUOTA_EXCEEDED',
      message: 'Daily quota exceeded. Try again tomorrow',
      retry: false
    },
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
  },
  
  // Storage Keys
  STORAGE_KEYS: {
    PROMPTS: 'prompts',
    SETTINGS: 'settings',
    USAGE: 'usage',
    CACHE: 'cache',
    ONBOARDING: 'onboarding'
  },
  
  // Default Models
  MODELS: [
    { id: 'anthropic/claude-3-haiku', name: 'Claude 3 Haiku (Fast)', cost: 'Low' },
    { id: 'anthropic/claude-3-sonnet', name: 'Claude 3 Sonnet (Balanced)', cost: 'Medium' },
    { id: 'openai/gpt-3.5-turbo', name: 'GPT-3.5 Turbo (Fast)', cost: 'Low' },
    { id: 'openai/gpt-4', name: 'GPT-4 (Best Quality)', cost: 'High' },
    { id: 'openai/gpt-4-turbo', name: 'GPT-4 Turbo (Balanced)', cost: 'Medium' }
  ],
  
  // CSS Classes
  CSS_CLASSES: {
    BUTTON: 'prompt-enhancer-btn',
    OVERLAY: 'prompt-enhancer-overlay',
    LOADING: 'pe-loading',
    ERROR: 'pe-error',
    SUCCESS: 'pe-success',
    HIDDEN: 'pe-hidden'
  },
  
  // Events
  EVENTS: {
    REPHRASE_REQUEST: 'rephrase_request',
    REPHRASE_COMPLETE: 'rephrase_complete',
    REPHRASE_ERROR: 'rephrase_error',
    BUTTON_INJECTED: 'button_injected',
    SETTINGS_UPDATED: 'settings_updated'
  },
  
  // Performance Thresholds
  PERFORMANCE: {
    MAX_BUNDLE_SIZE: 500 * 1024, // 500KB
    MAX_POPUP_LOAD_TIME: 200, // 200ms
    MAX_API_RESPONSE_TIME: 3000, // 3 seconds
    MAX_MEMORY_USAGE: 10 * 1024 * 1024, // 10MB
    TARGET_ACCEPTANCE_RATE: 0.7 // 70%
  }
};

// Utility functions
const UTILS = {
  // Generate unique ID
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  },
  
  // Debounce function
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },
  
  // Throttle function
  throttle(func, limit) {
    let inThrottle;
    return function() {
      const args = arguments;
      const context = this;
      if (!inThrottle) {
        func.apply(context, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  },
  
  // Escape HTML
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },
  
  // Format date
  formatDate(timestamp) {
    return new Date(timestamp).toLocaleDateString();
  },
  
  // Calculate acceptance rate
  calculateAcceptanceRate(accepted, total) {
    return total > 0 ? (accepted / total) : 0;
  },
  
  
  // Get platform from URL
  getPlatformFromUrl(url) {
    for (const [key, platform] of Object.entries(CONSTANTS.PLATFORMS)) {
      if (url.includes(platform.hostname)) {
        return key;
      }
    }
    return null;
  },

  // Validate text length
  validateTextLength(text, min = 1, max = 500) {
    return text && text.length >= min && text.length <= max;
  },

  // Validate prompt name
  validatePromptName(name) {
    if (!name || typeof name !== 'string') return false;
    const trimmed = name.trim();
    return trimmed.length >= 1 && trimmed.length <= 50 && /^[a-zA-Z0-9\s\-_]+$/.test(trimmed);
  },

  // Validate prompt instruction
  validatePromptInstruction(instruction) {
    if (!instruction || typeof instruction !== 'string') return false;
    const trimmed = instruction.trim();
    return trimmed.length >= 10 && trimmed.length <= 500;
  },

  // Validate API key format
  validateApiKey(apiKey) {
    if (!apiKey || typeof apiKey !== 'string') return false;
    return apiKey.startsWith('sk-or-v1-') && apiKey.length > 20 && apiKey.length < 200;
  },

  // Sanitize HTML input
  sanitizeHtmlInput(input) {
    if (!input || typeof input !== 'string') return '';
    return input.replace(/[<>]/g, '').trim();
  },

  // Validate numeric input
  validateNumericInput(value, min, max) {
    const num = parseFloat(value);
    return !isNaN(num) && num >= min && num <= max;
  },

  // Validate URL
  validateUrl(url) {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }
};

// Make available globally
if (typeof window !== 'undefined') {
  window.CONSTANTS = CONSTANTS;
  window.UTILS = UTILS;
}

// Export for Node.js environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CONSTANTS, UTILS };
}