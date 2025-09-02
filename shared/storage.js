// Storage Manager for Chrome Extension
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
      updatedAt: Date.now(),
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
      prompts[index] = { 
        ...prompts[index], 
        ...updates, 
        updatedAt: Date.now() 
      };
      await chrome.storage.local.set({ prompts });
      return prompts[index];
    }
    return null;
  }

  static async deletePrompt(id) {
    const prompts = await this.getPrompts();
    const filtered = prompts.filter(p => p.id !== id);
    await chrome.storage.local.set({ prompts: filtered });
    return true;
  }

  static async getSettings() {
    const result = await chrome.storage.local.get(['settings']);
    return result.settings || this.getDefaultSettings();
  }

  static async updateSettings(updates) {
    const settings = await this.getSettings();
    const newSettings = { ...settings, ...updates };
    await chrome.storage.local.set({ settings: newSettings });
    return newSettings;
  }

  static async getUsageStats() {
    const result = await chrome.storage.local.get(['usage']);
    return result.usage || this.getDefaultUsageStats();
  }

  static async updateUsageStats(updates) {
    const usage = await this.getUsageStats();
    const newUsage = { ...usage, ...updates };
    await chrome.storage.local.set({ usage: newUsage });
    return newUsage;
  }

  static async incrementPromptUsage(promptId) {
    const prompts = await this.getPrompts();
    const prompt = prompts.find(p => p.id === promptId);
    if (prompt) {
      await this.updatePrompt(promptId, { 
        usageCount: prompt.usageCount + 1 
      });
    }
  }

  static getDefaultPrompts() {
    return [
      {
        id: 'professional',
        name: 'Professional',
        instruction: 'Rewrite this message to be professional and concise, suitable for business communication. Keep the core message but make it polished and appropriate for workplace interactions.',
        isDefault: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        usageCount: 0
      },
      {
        id: 'friendly',
        name: 'Friendly',
        instruction: 'Make this message warm and friendly while keeping it professional. Add a welcoming tone that builds rapport without being overly casual.',
        isDefault: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        usageCount: 0
      },
      {
        id: 'formal',
        name: 'Formal',
        instruction: 'Transform this into a formal, polished message appropriate for official correspondence. Use proper grammar, formal language, and respectful tone.',
        isDefault: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        usageCount: 0
      },
      {
        id: 'concise',
        name: 'Concise',
        instruction: 'Make this message brief and to the point while preserving all important information. Remove unnecessary words and make it clear and direct.',
        isDefault: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        usageCount: 0
      }
    ];
  }

  static getDefaultSettings() {
    return {
      selectedPromptId: 'professional',
      apiKey: null,
      maxTokens: 150,
      temperature: 0.7,
      autoInject: true,
      showTooltips: true,
      theme: 'light'
    };
  }

  static getDefaultUsageStats() {
    return {
      totalRephrases: 0,
      acceptedRephrases: 0,
      acceptanceRate: 0,
      platformUsage: {},
      promptUsage: {},
      dailyUsage: {}
    };
  }

  static generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  static async clearAllData() {
    await chrome.storage.local.clear();
  }

  static async exportData() {
    const data = await chrome.storage.local.get(null);
    return JSON.stringify(data, null, 2);
  }

  static async importData(jsonData) {
    try {
      const data = JSON.parse(jsonData);
      await chrome.storage.local.set(data);
      return true;
    } catch (error) {
      console.error('Failed to import data:', error);
      return false;
    }
  }
}

// Make available globally
if (typeof window !== 'undefined') {
  window.StorageManager = StorageManager;
}