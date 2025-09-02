// Settings Page Controller for Prompt Enhancer Extension
class SettingsUI {
  constructor() {
    this.prompts = [];
    this.settings = {};
    this.usage = {};
    this.currentEditingPrompt = null;
    
    this.init();
  }

  async init() {
    try {
      await this.loadData();
      this.setupEventListeners();
      this.render();
    } catch (error) {
      console.error('Failed to initialize settings:', error);
      this.showToast('Failed to load settings data', 'error');
    }
  }

  async loadData() {
    try {
      // Load prompts
      const promptsResponse = await chrome.runtime.sendMessage({ action: 'getPrompts' });
      if (promptsResponse.success) {
        this.prompts = promptsResponse.prompts;
      }

      // Load settings
      const settingsResponse = await chrome.runtime.sendMessage({ action: 'getSettings' });
      if (settingsResponse.success) {
        this.settings = settingsResponse.settings;
      }

      // Load usage stats
      const usageResponse = await chrome.runtime.sendMessage({ action: 'getUsageStats' });
      if (usageResponse.success) {
        this.usage = usageResponse.usage;
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      throw error;
    }
  }

  setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.switchTab(e.target.dataset.tab);
      });
    });

    // Close button
    document.getElementById('closeBtn').addEventListener('click', () => {
      window.close();
    });

    // Prompts tab
    document.getElementById('addPromptBtn').addEventListener('click', () => {
      this.showPromptModal();
    });

    // Modal
    document.getElementById('modalCloseBtn').addEventListener('click', () => {
      this.hidePromptModal();
    });

    document.getElementById('cancelBtn').addEventListener('click', () => {
      this.hidePromptModal();
    });

    document.getElementById('promptForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.savePrompt();
    });

    // Form inputs
    document.getElementById('promptName').addEventListener('input', (e) => {
      this.updateCharCounter('nameCharCount', e.target.value.length, 50);
    });

    document.getElementById('promptInstruction').addEventListener('input', (e) => {
      this.updateCharCounter('instructionCharCount', e.target.value.length, 500);
    });

    // General settings
    document.getElementById('autoInjectToggle').addEventListener('change', (e) => {
      this.updateSetting('autoInject', e.target.checked);
    });

    document.getElementById('showTooltipsToggle').addEventListener('change', (e) => {
      this.updateSetting('showTooltips', e.target.checked);
    });

    document.getElementById('maxTokensSlider').addEventListener('input', (e) => {
      const value = parseInt(e.target.value);
      document.getElementById('maxTokensValue').textContent = value;
      this.updateSetting('maxTokens', value);
    });

    document.getElementById('temperatureSlider').addEventListener('input', (e) => {
      const value = parseFloat(e.target.value);
      document.getElementById('temperatureValue').textContent = value;
      this.updateSetting('temperature', value);
    });

    document.getElementById('apiKeyInput').addEventListener('change', (e) => {
      const apiKey = e.target.value.trim();
      if (apiKey && !UTILS.validateApiKey(apiKey)) {
        this.showToast('Invalid API key format. Must start with "sk-or-v1-"', 'error');
        return;
      }
      this.updateSetting('apiKey', apiKey);
    });

    document.getElementById('testApiBtn').addEventListener('click', () => {
      this.testApiConnection();
    });

    // Data management
    document.getElementById('exportDataBtn').addEventListener('click', () => {
      this.exportData();
    });

    document.getElementById('importDataBtn').addEventListener('click', () => {
      document.getElementById('importFileInput').click();
    });

    document.getElementById('importFileInput').addEventListener('change', (e) => {
      this.importData(e.target.files[0]);
    });

    document.getElementById('clearDataBtn').addEventListener('click', () => {
      this.clearAllData();
    });

    // Modal backdrop click
    document.getElementById('promptModal').addEventListener('click', (e) => {
      if (e.target.id === 'promptModal') {
        this.hidePromptModal();
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.hidePromptModal();
      }
    });
  }

  render() {
    this.renderPrompts();
    this.renderSettings();
    this.renderUsageStats();
  }

  switchTab(tabName) {
    // Update navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update content
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');
  }

  renderPrompts() {
    const container = document.getElementById('promptsList');
    container.innerHTML = '';

    this.prompts.forEach(prompt => {
      const promptElement = this.createPromptElement(prompt);
      container.appendChild(promptElement);
    });
  }

  createPromptElement(prompt) {
    const div = document.createElement('div');
    div.className = `prompt-item ${prompt.isDefault ? 'default' : ''}`;
    
    div.innerHTML = `
      <div class="prompt-header">
        <div>
          <div class="prompt-name">${this.escapeHtml(prompt.name)}</div>
          <div class="prompt-meta">
            <span>Used ${prompt.usageCount} times</span>
            <span>Created ${this.formatDate(prompt.createdAt)}</span>
            ${prompt.isDefault ? '<span class="text-success">Default</span>' : ''}
          </div>
        </div>
        <div class="prompt-actions">
          <button class="icon-btn edit-prompt-btn" title="Edit" data-prompt-id="${prompt.id}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
            </svg>
          </button>
          ${!prompt.isDefault ? `
            <button class="icon-btn delete-prompt-btn" title="Delete" data-prompt-id="${prompt.id}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
              </svg>
            </button>
          ` : ''}
        </div>
      </div>
      <div class="prompt-instruction">${this.escapeHtml(prompt.instruction)}</div>
    `;

    // Add event listeners for the buttons
    const editBtn = div.querySelector('.edit-prompt-btn');
    if (editBtn) {
      editBtn.addEventListener('click', () => this.editPrompt(prompt.id));
    }

    const deleteBtn = div.querySelector('.delete-prompt-btn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => this.deletePrompt(prompt.id));
    }

    return div;
  }

  renderSettings() {
    // Update toggle states
    document.getElementById('autoInjectToggle').checked = this.settings.autoInject !== false;
    document.getElementById('showTooltipsToggle').checked = this.settings.showTooltips !== false;
    
    // Update sliders
    document.getElementById('maxTokensSlider').value = this.settings.maxTokens || 150;
    document.getElementById('maxTokensValue').textContent = this.settings.maxTokens || 150;
    
    document.getElementById('temperatureSlider').value = this.settings.temperature || 0.7;
    document.getElementById('temperatureValue').textContent = this.settings.temperature || 0.7;
    
    // Update API key
    if (this.settings.apiKey) {
      document.getElementById('apiKeyInput').value = this.settings.apiKey;
    }
  }

  renderUsageStats() {
    // Update stat cards
    document.getElementById('totalRephrases').textContent = this.usage.totalRephrases || 0;
    document.getElementById('acceptanceRate').textContent = 
      Math.round((this.usage.acceptanceRate || 0) * 100) + '%';
    
    // Find most used prompt
    const mostUsedPrompt = this.findMostUsedPrompt();
    document.getElementById('favoritePrompt').textContent = mostUsedPrompt || '-';
    
    // Find most used platform
    const mostUsedPlatform = this.findMostUsedPlatform();
    document.getElementById('favoritePlatform').textContent = mostUsedPlatform || '-';
  }

  findMostUsedPrompt() {
    if (!this.usage.promptUsage) return null;
    
    let maxUsage = 0;
    let mostUsedId = null;
    
    for (const [promptId, usage] of Object.entries(this.usage.promptUsage)) {
      if (usage > maxUsage) {
        maxUsage = usage;
        mostUsedId = promptId;
      }
    }
    
    if (mostUsedId) {
      const prompt = this.prompts.find(p => p.id === mostUsedId);
      return prompt ? prompt.name : 'Unknown';
    }
    
    return null;
  }

  findMostUsedPlatform() {
    if (!this.usage.platformUsage) return null;
    
    let maxUsage = 0;
    let mostUsedPlatform = null;
    
    for (const [platform, usage] of Object.entries(this.usage.platformUsage)) {
      if (usage > maxUsage) {
        maxUsage = usage;
        mostUsedPlatform = platform;
      }
    }
    
    if (mostUsedPlatform) {
      const platformNames = {
        linkedin: 'LinkedIn',
        instagram: 'Instagram',
        gmail: 'Gmail',
        whatsapp: 'WhatsApp',
        popup: 'Popup'
      };
      return platformNames[mostUsedPlatform] || mostUsedPlatform;
    }
    
    return null;
  }

  showPromptModal(prompt = null) {
    this.currentEditingPrompt = prompt;
    const modal = document.getElementById('promptModal');
    const title = document.getElementById('modalTitle');
    const nameInput = document.getElementById('promptName');
    const instructionInput = document.getElementById('promptInstruction');
    
    if (prompt) {
      title.textContent = 'Edit Prompt';
      nameInput.value = prompt.name;
      instructionInput.value = prompt.instruction;
    } else {
      title.textContent = 'Add New Prompt';
      nameInput.value = '';
      instructionInput.value = '';
    }
    
    this.updateCharCounter('nameCharCount', nameInput.value.length, 50);
    this.updateCharCounter('instructionCharCount', instructionInput.value.length, 500);
    
    modal.classList.remove('hidden');
    nameInput.focus();
  }

  hidePromptModal() {
    document.getElementById('promptModal').classList.add('hidden');
    this.currentEditingPrompt = null;
  }

  async savePrompt() {
    const name = document.getElementById('promptName').value.trim();
    const instruction = document.getElementById('promptInstruction').value.trim();

    if (!name || !instruction) {
      this.showToast('Please fill in all fields', 'error');
      return;
    }

    // Validate prompt name
    if (!UTILS.validatePromptName(name)) {
      this.showToast('Prompt name must be 1-50 characters and contain only letters, numbers, spaces, hyphens, and underscores', 'error');
      return;
    }

    // Validate prompt instruction
    if (!UTILS.validatePromptInstruction(instruction)) {
      this.showToast('Instruction must be 10-500 characters long', 'error');
      return;
    }
    
    try {
      if (this.currentEditingPrompt) {
        // Update existing prompt
        const response = await chrome.runtime.sendMessage({
          action: 'updatePrompt',
          id: this.currentEditingPrompt.id,
          updates: { name, instruction }
        });
        
        if (response.success) {
          this.showToast('Prompt updated successfully', 'success');
        } else {
          throw new Error(response.error);
        }
      } else {
        // Create new prompt
        const response = await chrome.runtime.sendMessage({
          action: 'savePrompt',
          prompt: { name, instruction, isDefault: false }
        });
        
        if (response.success) {
          this.showToast('Prompt created successfully', 'success');
        } else {
          throw new Error(response.error);
        }
      }
      
      await this.loadData();
      this.renderPrompts();
      this.hidePromptModal();
    } catch (error) {
      console.error('Failed to save prompt:', error);
      this.showToast('Failed to save prompt', 'error');
    }
  }

  async editPrompt(promptId) {
    const prompt = this.prompts.find(p => p.id === promptId);
    if (prompt) {
      this.showPromptModal(prompt);
    }
  }

  async deletePrompt(promptId) {
    const prompt = this.prompts.find(p => p.id === promptId);
    if (!prompt) return;
    
    if (!confirm(`Are you sure you want to delete "${prompt.name}"?`)) {
      return;
    }
    
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'deletePrompt',
        id: promptId
      });
      
      if (response.success) {
        this.showToast('Prompt deleted successfully', 'success');
        await this.loadData();
        this.renderPrompts();
      } else {
        throw new Error(response.error);
      }
    } catch (error) {
      console.error('Failed to delete prompt:', error);
      this.showToast('Failed to delete prompt', 'error');
    }
  }

  async updateSetting(key, value) {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'updateSettings',
        settings: { [key]: value }
      });
      
      if (response.success) {
        this.settings[key] = value;
        // Don't show toast for every setting change to avoid spam
      } else {
        throw new Error(response.error);
      }
    } catch (error) {
      console.error('Failed to update setting:', error);
      this.showToast('Failed to update setting', 'error');
    }
  }

  async testApiConnection() {
    const button = document.getElementById('testApiBtn');
    const originalText = button.textContent;
    
    button.textContent = 'Testing...';
    button.disabled = true;
    
    try {
      const response = await chrome.runtime.sendMessage({ action: 'testConnection' });
      
      if (response.success && response.connected) {
        this.showToast('API connection successful!', 'success');
      } else {
        this.showToast('API connection failed', 'error');
      }
    } catch (error) {
      console.error('API test failed:', error);
      this.showToast('Failed to test API connection', 'error');
    } finally {
      button.textContent = originalText;
      button.disabled = false;
    }
  }

  async exportData() {
    try {
      const data = await StorageManager.exportData();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `prompt-enhancer-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      this.showToast('Data exported successfully', 'success');
    } catch (error) {
      console.error('Failed to export data:', error);
      this.showToast('Failed to export data', 'error');
    }
  }

  async importData(file) {
    if (!file) return;
    
    try {
      const text = await file.text();
      const success = await StorageManager.importData(text);
      
      if (success) {
        this.showToast('Data imported successfully', 'success');
        await this.loadData();
        this.render();
      } else {
        this.showToast('Invalid data format', 'error');
      }
    } catch (error) {
      console.error('Failed to import data:', error);
      this.showToast('Failed to import data', 'error');
    }
  }

  async clearAllData() {
    if (!confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
      return;
    }
    
    if (!confirm('This will delete all your custom prompts and settings. Are you absolutely sure?')) {
      return;
    }
    
    try {
      await StorageManager.clearAllData();
      this.showToast('All data cleared successfully', 'success');
      
      // Reload the page to reset everything
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error) {
      console.error('Failed to clear data:', error);
      this.showToast('Failed to clear data', 'error');
    }
  }

  updateCharCounter(elementId, current, max) {
    const element = document.getElementById(elementId);
    element.textContent = current;
    
    const counter = element.parentElement;
    counter.classList.remove('text-warning', 'text-error');
    
    if (current > max * 0.9) {
      counter.classList.add('text-warning');
    }
    if (current > max) {
      counter.classList.add('text-error');
    }
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    container.appendChild(toast);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, 3000);
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  formatDate(timestamp) {
    return new Date(timestamp).toLocaleDateString();
  }
}

// Initialize settings UI when DOM is ready
let settingsUI;
document.addEventListener('DOMContentLoaded', () => {
  try {
    settingsUI = new SettingsUI();
  } catch (error) {
    console.error('Failed to initialize settings UI:', error);
  }
});
