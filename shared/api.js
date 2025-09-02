// OpenRouter API Integration
class OpenRouterAPI {
  // API key will be loaded from settings
  static API_KEY = null;
  static BASE_URL = 'https://openrouter.ai/api/v1';
  static DEFAULT_MODEL = 'anthropic/claude-3-haiku';
  static FALLBACK_MODEL = 'openai/gpt-3.5-turbo';

  static async loadApiKey() {
    try {
      // Try to get API key from settings
      const settings = await chrome.storage.local.get(['settings']);
      if (settings.settings && settings.settings.apiKey) {
        this.API_KEY = settings.settings.apiKey;
        return true;
      }
    } catch (error) {
      console.warn('Failed to load API key from settings:', error);
    }
    return false;
  }

  static async rephrase(userText, promptInstruction, options = {}) {
    // Ensure API key is loaded
    if (!this.API_KEY) {
      const loaded = await this.loadApiKey();
      if (!loaded) {
        return {
          success: false,
          error: 'API key not configured. Please set your OpenRouter API key in settings.',
          errorCode: 'API_KEY_MISSING'
        };
      }
    }

    const payload = {
      model: options.model || this.DEFAULT_MODEL,
      messages: [
        {
          role: 'system',
          content: 'You are a professional writing assistant. Rewrite messages according to the given instructions. Return only the rewritten text without quotes, explanations, or additional commentary. Preserve any important details from the original message.'
        },
        {
          role: 'user',
          content: `Instructions: ${promptInstruction}\n\nOriginal message: "${userText}"\n\nRewritten message:`
        }
      ],
      max_tokens: options.maxTokens || 150,
      temperature: options.temperature || 0.7,
      stream: false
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
        // Handle specific error cases
        if (response.status === 401) {
          throw new Error('API_INVALID_KEY');
        } else if (response.status === 429) {
          throw new Error('API_RATE_LIMIT');
        } else if (response.status === 402) {
          throw new Error('API_QUOTA_EXCEEDED');
        } else {
          throw new Error(`API_ERROR_${response.status}`);
        }
      }

      const data = await response.json();
      
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('INVALID_RESPONSE');
      }

      const rephrased = data.choices[0].message.content.trim();
      
      // Remove quotes if the AI added them
      const cleanedText = rephrased.replace(/^["']|["']$/g, '');

      return {
        success: true,
        text: cleanedText,
        usage: data.usage,
        model: data.model
      };
    } catch (error) {
      console.error('OpenRouter API Error:', error);
      
      // Try fallback model if primary model fails
      if (options.model !== this.FALLBACK_MODEL && !options.isRetry) {
        console.log('Retrying with fallback model...');
        return await this.rephrase(userText, promptInstruction, {
          ...options,
          model: this.FALLBACK_MODEL,
          isRetry: true
        });
      }

      return {
        success: false,
        error: this.getErrorMessage(error.message),
        errorCode: error.message,
        fallback: userText
      };
    }
  }

  static getErrorMessage(errorCode) {
    const errorMessages = {
      'API_KEY_MISSING': 'API key not configured. Please set your OpenRouter API key in extension settings.',
      'API_INVALID_KEY': 'API key is invalid. Please check your API key in settings.',
      'API_RATE_LIMIT': 'Too many requests. Please wait a moment and try again.',
      'API_QUOTA_EXCEEDED': 'Daily quota exceeded. Please try again tomorrow.',
      'INVALID_RESPONSE': 'Received invalid response from AI service.',
      'NETWORK_ERROR': 'Network error. Please check your internet connection.',
      'API_ERROR_500': 'AI service is temporarily unavailable. Please try again later.',
      'API_ERROR_503': 'AI service is under maintenance. Please try again later.'
    };

    return errorMessages[errorCode] || 'An unexpected error occurred. Please try again.';
  }

  static async testConnection() {
    try {
      // Ensure API key is loaded
      if (!this.API_KEY) {
        const loaded = await this.loadApiKey();
        if (!loaded) {
          return false;
        }
      }

      const response = await this.rephrase(
        'Hello world',
        'Make this message more professional',
        { maxTokens: 50 }
      );
      return response.success;
    } catch (error) {
      console.error('API test connection failed:', error);
      return false;
    }
  }

  static validateApiKey(apiKey) {
    // Basic validation for OpenRouter API key format
    return apiKey && apiKey.startsWith('sk-or-v1-') && apiKey.length > 20;
  }

  static async getAvailableModels() {
    try {
      // Ensure API key is loaded
      if (!this.API_KEY) {
        const loaded = await this.loadApiKey();
        if (!loaded) {
          // Return default models if no API key
          return [
            { id: 'anthropic/claude-3-haiku', name: 'Claude 3 Haiku' },
            { id: 'openai/gpt-3.5-turbo', name: 'GPT-3.5 Turbo' },
            { id: 'openai/gpt-4', name: 'GPT-4' }
          ];
        }
      }

      const response = await fetch(`${this.BASE_URL}/models`, {
        headers: {
          'Authorization': `Bearer ${this.API_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        return data.data || [];
      }
    } catch (error) {
      console.error('Failed to fetch models:', error);
    }

    // Return default models if API call fails
    return [
      { id: 'anthropic/claude-3-haiku', name: 'Claude 3 Haiku' },
      { id: 'openai/gpt-3.5-turbo', name: 'GPT-3.5 Turbo' },
      { id: 'openai/gpt-4', name: 'GPT-4' }
    ];
  }
}

// Response cache for identical requests
class ResponseCache {
  static cache = new Map();
  static maxSize = 50;
  static ttl = 24 * 60 * 60 * 1000; // 24 hours

  static generateKey(text, instruction) {
    return btoa(text + '|' + instruction).replace(/[^a-zA-Z0-9]/g, '');
  }

  static get(text, instruction) {
    const key = this.generateKey(text, instruction);
    const item = this.cache.get(key);
    
    if (item && Date.now() - item.timestamp < this.ttl) {
      return item.data;
    }
    
    if (item) {
      this.cache.delete(key);
    }
    
    return null;
  }

  static set(text, instruction, data) {
    const key = this.generateKey(text, instruction);
    
    // Remove oldest item if cache is full
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  static clear() {
    this.cache.clear();
  }

  static size() {
    return this.cache.size;
  }
}

// Request debouncer to prevent rapid API calls
class RequestDebouncer {
  static pendingRequests = new Map();
  static delay = 500; // 500ms delay

  static async debounce(key, fn) {
    // Cancel existing request for this key
    if (this.pendingRequests.has(key)) {
      clearTimeout(this.pendingRequests.get(key).timeout);
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(async () => {
        this.pendingRequests.delete(key);
        try {
          const result = await fn();
          resolve(result);
        } catch (error) {
          reject(error);
        }
      }, this.delay);

      this.pendingRequests.set(key, { timeout, resolve, reject });
    });
  }
}

// Make available globally
if (typeof window !== 'undefined') {
  window.OpenRouterAPI = OpenRouterAPI;
  window.ResponseCache = ResponseCache;
  window.RequestDebouncer = RequestDebouncer;
}