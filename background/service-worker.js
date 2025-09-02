// Background Service Worker for Prompt Enhancer Extension
importScripts('../shared/storage.js', '../shared/api.js', '../shared/constants.js');

class BackgroundService {
  constructor() {
    this.setupMessageHandlers();
    this.setupInstallHandler();
    this.initializeExtension();
  }

  setupMessageHandlers() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      this.handleMessage(request, sender, sendResponse);
      return true; // Keep message channel open for async response
    });
  }

  setupInstallHandler() {
    chrome.runtime.onInstalled.addListener((details) => {
      if (details.reason === 'install') {
        this.handleFirstInstall();
      } else if (details.reason === 'update') {
        this.handleUpdate(details.previousVersion);
      }
    });
  }

  async initializeExtension() {
    try {
      // Initialize default data if not exists
      const prompts = await StorageManager.getPrompts();
      const settings = await StorageManager.getSettings();
      const usage = await StorageManager.getUsageStats();
      
      console.log('Extension initialized with:', {
        promptCount: prompts.length,
        selectedPrompt: settings.selectedPromptId,
        totalUsage: usage.totalRephrases
      });
    } catch (error) {
      console.error('Failed to initialize extension:', error);
    }
  }

  async handleMessage(request, sender, sendResponse) {
    try {
      switch (request.action) {
        case 'rephrase':
          await this.handleRephrase(request, sendResponse);
          break;
        
        case 'updateStats':
          await this.handleUpdateStats(request, sendResponse);
          break;
        
        case 'getPrompts':
          await this.handleGetPrompts(sendResponse);
          break;
        
        case 'savePrompt':
          await this.handleSavePrompt(request, sendResponse);
          break;
        
        case 'updatePrompt':
          await this.handleUpdatePrompt(request, sendResponse);
          break;
        
        case 'deletePrompt':
          await this.handleDeletePrompt(request, sendResponse);
          break;
        
        case 'getSettings':
          await this.handleGetSettings(sendResponse);
          break;
        
        case 'updateSettings':
          await this.handleUpdateSettings(request, sendResponse);
          break;
        
        case 'getUsageStats':
          await this.handleGetUsageStats(sendResponse);
          break;
        
        case 'testConnection':
          await this.handleTestConnection(sendResponse);
          break;
        
        default:
          sendResponse({ success: false, error: 'Unknown action' });
      }
    } catch (error) {
      console.error('Background script error:', error);
      sendResponse({ 
        success: false, 
        error: 'Service temporarily unavailable',
        details: error.message 
      });
    }
  }

  async handleRephrase(request, sendResponse) {
    try {
      const { text, promptId, platform } = request;
      
      // Validate input
      if (!text || text.trim().length === 0) {
        sendResponse({
          success: false,
          error: CONSTANTS.ERRORS.TEXT_EMPTY.message,
          errorCode: CONSTANTS.ERRORS.TEXT_EMPTY.code
        });
        return;
      }

      if (text.length > CONSTANTS.TEXT_LIMITS.MAX_LENGTH) {
        sendResponse({
          success: false,
          error: CONSTANTS.ERRORS.TEXT_TOO_LONG.message,
          errorCode: CONSTANTS.ERRORS.TEXT_TOO_LONG.code
        });
        return;
      }

      // Get current settings and selected prompt
      const settings = await StorageManager.getSettings();
      const prompts = await StorageManager.getPrompts();
      const selectedPromptId = promptId || settings.selectedPromptId;
      const selectedPrompt = prompts.find(p => p.id === selectedPromptId) || prompts[0];

      if (!selectedPrompt) {
        sendResponse({
          success: false,
          error: 'No prompt available',
          errorCode: 'NO_PROMPT'
        });
        return;
      }

      // Check cache first
      const cachedResponse = ResponseCache.get(text, selectedPrompt.instruction);
      if (cachedResponse) {
        console.log('Using cached response');
        sendResponse({
          success: true,
          text: cachedResponse.text,
          promptUsed: selectedPrompt.name,
          cached: true
        });
        
        // Update usage stats
        await this.updateUsageStats(selectedPrompt.id, platform, true);
        return;
      }

      // Call OpenRouter API
      const result = await OpenRouterAPI.rephrase(
        text,
        selectedPrompt.instruction,
        {
          maxTokens: settings.maxTokens,
          temperature: settings.temperature,
          platform: platform
        }
      );

      if (result.success) {
        // Cache the response
        ResponseCache.set(text, selectedPrompt.instruction, result);
        
        // Update prompt usage
        await StorageManager.incrementPromptUsage(selectedPrompt.id);
        
        // Update usage stats
        await this.updateUsageStats(selectedPrompt.id, platform, false);

        sendResponse({
          success: true,
          text: result.text,
          promptUsed: selectedPrompt.name,
          usage: result.usage,
          model: result.model
        });
      } else {
        sendResponse({
          success: false,
          error: result.error,
          errorCode: result.errorCode,
          fallback: result.fallback
        });
      }
    } catch (error) {
      console.error('Rephrase error:', error);
      sendResponse({
        success: false,
        error: 'Failed to process request',
        errorCode: 'PROCESSING_ERROR'
      });
    }
  }

  async handleUpdateStats(request, sendResponse) {
    try {
      const { accepted, promptId, platform } = request;
      const usage = await StorageManager.getUsageStats();
      
      if (accepted) {
        usage.acceptedRephrases++;
      }
      
      // Update acceptance rate
      usage.acceptanceRate = usage.totalRephrases > 0 
        ? usage.acceptedRephrases / usage.totalRephrases 
        : 0;

      // Update platform usage
      if (platform) {
        usage.platformUsage[platform] = (usage.platformUsage[platform] || 0) + 1;
      }

      // Update prompt usage
      if (promptId) {
        usage.promptUsage[promptId] = (usage.promptUsage[promptId] || 0) + 1;
      }

      // Update daily usage
      const today = new Date().toISOString().split('T')[0];
      usage.dailyUsage[today] = (usage.dailyUsage[today] || 0) + 1;

      await StorageManager.updateUsageStats(usage);
      sendResponse({ success: true });
    } catch (error) {
      console.error('Update stats error:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async updateUsageStats(promptId, platform, fromCache) {
    try {
      const usage = await StorageManager.getUsageStats();
      
      if (!fromCache) {
        usage.totalRephrases++;
      }

      // Update platform usage
      if (platform) {
        usage.platformUsage[platform] = (usage.platformUsage[platform] || 0) + 1;
      }

      // Update prompt usage
      if (promptId) {
        usage.promptUsage[promptId] = (usage.promptUsage[promptId] || 0) + 1;
      }

      // Update daily usage
      const today = new Date().toISOString().split('T')[0];
      usage.dailyUsage[today] = (usage.dailyUsage[today] || 0) + 1;

      await StorageManager.updateUsageStats(usage);
    } catch (error) {
      console.error('Failed to update usage stats:', error);
    }
  }

  async handleGetPrompts(sendResponse) {
    try {
      const prompts = await StorageManager.getPrompts();
      sendResponse({ success: true, prompts });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleSavePrompt(request, sendResponse) {
    try {
      const { prompt } = request;
      const savedPrompt = await StorageManager.savePrompt(prompt);
      sendResponse({ success: true, prompt: savedPrompt });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleUpdatePrompt(request, sendResponse) {
    try {
      const { id, updates } = request;
      const updatedPrompt = await StorageManager.updatePrompt(id, updates);
      sendResponse({ success: true, prompt: updatedPrompt });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleDeletePrompt(request, sendResponse) {
    try {
      const { id } = request;
      await StorageManager.deletePrompt(id);
      sendResponse({ success: true });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleGetSettings(sendResponse) {
    try {
      const settings = await StorageManager.getSettings();
      sendResponse({ success: true, settings });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleUpdateSettings(request, sendResponse) {
    try {
      const { settings } = request;
      const updatedSettings = await StorageManager.updateSettings(settings);
      sendResponse({ success: true, settings: updatedSettings });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleGetUsageStats(sendResponse) {
    try {
      const usage = await StorageManager.getUsageStats();
      sendResponse({ success: true, usage });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleTestConnection(sendResponse) {
    try {
      const isConnected = await OpenRouterAPI.testConnection();
      sendResponse({ success: true, connected: isConnected });
    } catch (error) {
      sendResponse({ success: false, connected: false, error: error.message });
    }
  }

  async handleFirstInstall() {
    try {
      console.log('First install detected, initializing extension...');
      
      // Initialize default data
      await StorageManager.getPrompts(); // This will create defaults if none exist
      await StorageManager.getSettings(); // This will create defaults if none exist
      await StorageManager.getUsageStats(); // This will create defaults if none exist
      
      // Set onboarding flag
      await chrome.storage.local.set({
        onboarding: {
          completed: false,
          currentStep: 0,
          skipped: false
        }
      });

      console.log('Extension initialized successfully');
    } catch (error) {
      console.error('Failed to initialize extension on first install:', error);
    }
  }

  async handleUpdate(previousVersion) {
    try {
      console.log(`Extension updated from ${previousVersion} to ${CONSTANTS.VERSION}`);
      
      // Handle any migration logic here
      // For now, just log the update
      
    } catch (error) {
      console.error('Failed to handle extension update:', error);
    }
  }
}

// Initialize background service
const backgroundService = new BackgroundService();

// Handle extension lifecycle
chrome.runtime.onStartup.addListener(() => {
  console.log('Extension startup');
});

chrome.runtime.onSuspend.addListener(() => {
  console.log('Extension suspend');
});

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = BackgroundService;
}