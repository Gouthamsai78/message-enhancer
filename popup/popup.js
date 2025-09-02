// Popup UI Controller for Prompt Enhancer Extension
class PopupUI {
  constructor() {
    this.selectedPromptId = null;
    this.prompts = [];
    this.settings = {};
    this.currentText = '';
    this.isProcessing = false;
    this.eventListeners = [];
    this.timeouts = [];

    this.init();
  }

  async init() {
    try {
      await this.loadData();
      this.setupEventListeners();
      this.render();
      this.updateUsageStats();
    } catch (error) {
      console.error('Failed to initialize popup:', error);
      this.showToast('Failed to load extension data', 'error');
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
        this.selectedPromptId = this.settings.selectedPromptId;
      }

      // Ensure we have a selected prompt
      if (!this.selectedPromptId && this.prompts.length > 0) {
        this.selectedPromptId = this.prompts[0].id;
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      throw error;
    }
  }

  setupEventListeners() {
    // Helper function to add tracked event listeners
    const addListener = (element, event, handler, options = {}) => {
      element.addEventListener(event, handler, options);
      this.eventListeners.push({ element, event, handler, options });
    };

    // Settings button
    addListener(document.getElementById('settingsBtn'), 'click', () => {
      this.openSettings();
    });

    // Add prompt button
    addListener(document.getElementById('addPromptBtn'), 'click', () => {
      this.showAddPromptDialog();
    });

    // Text input
    const userTextArea = document.getElementById('userText');
    addListener(userTextArea, 'input', (e) => {
      this.handleTextInput(e);
    });

    addListener(userTextArea, 'paste', (e) => {
      // Handle paste with slight delay to get the pasted content
      const timeout = setTimeout(() => this.handleTextInput(e), 10);
      this.timeouts.push(timeout);
    });

    // Rephrase button
    addListener(document.getElementById('rephraseBtn'), 'click', () => {
      this.handleRephrase();
    });

    // Result actions
    addListener(document.getElementById('copyBtn'), 'click', () => {
      this.copyResult();
    });

    addListener(document.getElementById('acceptBtn'), 'click', () => {
      this.acceptResult();
    });

    addListener(document.getElementById('declineBtn'), 'click', () => {
      this.declineResult();
    });

    // Manage prompts button
    addListener(document.getElementById('managePromptsBtn'), 'click', () => {
      this.openSettings();
    });

    // Keyboard shortcuts
    addListener(document, 'keydown', (e) => {
      this.handleKeyboardShortcuts(e);
    });
  }

  render() {
    this.renderPromptSelector();
    this.updateRephraseButton();
    this.updateCharCounter();
  }

  renderPromptSelector() {
    const container = document.getElementById('promptSelector');
    container.innerHTML = '';

    this.prompts.forEach(prompt => {
      const chip = document.createElement('button');
      chip.className = `prompt-chip ${prompt.id === this.selectedPromptId ? 'selected' : ''}`;
      chip.textContent = prompt.name;
      chip.title = prompt.instruction;
      chip.setAttribute('data-prompt-id', prompt.id);

      const clickHandler = () => {
        this.selectPrompt(prompt.id);
      };

      chip.addEventListener('click', clickHandler);
      this.eventListeners.push({ element: chip, event: 'click', handler: clickHandler });

      container.appendChild(chip);
    });
  }

  async selectPrompt(promptId) {
    this.selectedPromptId = promptId;
    
    // Update settings
    try {
      await chrome.runtime.sendMessage({
        action: 'updateSettings',
        settings: { selectedPromptId: promptId }
      });
    } catch (error) {
      console.error('Failed to update selected prompt:', error);
    }

    this.renderPromptSelector();
  }

  handleTextInput(e) {
    const text = e.target.value;
    this.currentText = text;
    this.updateCharCounter();
    this.updateRephraseButton();
    this.hideResult();
  }

  updateCharCounter() {
    const charCount = document.getElementById('charCount');
    const counter = document.querySelector('.char-counter');
    const length = this.currentText.length;
    const maxLength = (typeof CONSTANTS !== 'undefined' && CONSTANTS.TEXT_LIMITS) ? CONSTANTS.TEXT_LIMITS.MAX_LENGTH : 500;

    charCount.textContent = length;

    // Update counter styling based on length
    counter.classList.remove('warning', 'error');
    if (length > maxLength * 0.9) {
      counter.classList.add('warning');
    }
    if (length > maxLength) {
      counter.classList.add('error');
    }
  }

  updateRephraseButton() {
    const button = document.getElementById('rephraseBtn');
    const statusText = document.getElementById('rephraseStatus');
    const text = this.currentText.trim();

    if (this.isProcessing) {
      button.disabled = true;
      button.querySelector('.btn-text').textContent = 'Processing...';
      statusText.textContent = 'Enhancing your message...';
      return;
    }

    if (!text) {
      button.disabled = true;
      button.querySelector('.btn-text').textContent = 'Rephrase';
      statusText.textContent = 'Enter some text to get started';
    } else if (text.length > ((typeof CONSTANTS !== 'undefined' && CONSTANTS.TEXT_LIMITS) ? CONSTANTS.TEXT_LIMITS.MAX_LENGTH : 500)) {
      button.disabled = true;
      button.querySelector('.btn-text').textContent = 'Rephrase';
      statusText.textContent = 'Message is too long';
    } else if (text.length < ((typeof CONSTANTS !== 'undefined' && CONSTANTS.TEXT_LIMITS) ? CONSTANTS.TEXT_LIMITS.MIN_LENGTH : 1)) {
      button.disabled = true;
      button.querySelector('.btn-text').textContent = 'Rephrase';
      statusText.textContent = 'Message is too short';
    } else {
      button.disabled = false;
      button.querySelector('.btn-text').textContent = 'Rephrase';
      statusText.textContent = `Ready to enhance with ${this.getSelectedPromptName()}`;
    }
  }

  getSelectedPromptName() {
    const prompt = this.prompts.find(p => p.id === this.selectedPromptId);
    return prompt ? prompt.name : 'Default';
  }

  async handleRephrase() {
    if (this.isProcessing || !this.currentText.trim()) {
      return;
    }

    this.isProcessing = true;
    this.showLoading();
    this.hideResult();

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'rephrase',
        text: this.currentText.trim(),
        promptId: this.selectedPromptId,
        platform: 'popup'
      });

      if (response.success) {
        this.showResult(response);
      } else {
        this.showError(response.error || 'Failed to rephrase text');
      }
    } catch (error) {
      console.error('Rephrase error:', error);
      this.showError('Failed to connect to AI service');
    } finally {
      this.isProcessing = false;
      this.hideLoading();
      this.updateRephraseButton();
    }
  }

  showResult(response) {
    const resultCard = document.getElementById('resultCard');
    const resultText = document.getElementById('resultText');
    const promptUsed = document.getElementById('promptUsed');
    const resultStats = document.getElementById('resultStats');

    resultText.textContent = response.text;
    promptUsed.textContent = `Enhanced with ${response.promptUsed}`;
    
    if (response.usage) {
      resultStats.textContent = `${response.usage.total_tokens} tokens used`;
    } else if (response.cached) {
      resultStats.textContent = 'Cached result';
    }

    resultCard.classList.remove('hidden');
    resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  showError(message) {
    this.showToast(message, 'error');
    document.getElementById('rephraseStatus').textContent = message;
  }

  hideResult() {
    document.getElementById('resultCard').classList.add('hidden');
  }

  showLoading() {
    document.getElementById('loadingOverlay').classList.remove('hidden');
  }

  hideLoading() {
    document.getElementById('loadingOverlay').classList.add('hidden');
  }

  async copyResult() {
    const resultText = document.getElementById('resultText').textContent;
    
    try {
      await navigator.clipboard.writeText(resultText);
      this.showToast('Copied to clipboard!', 'success');
      
      // Update stats
      await chrome.runtime.sendMessage({
        action: 'updateStats',
        accepted: true,
        promptId: this.selectedPromptId,
        platform: 'popup'
      });
      
      this.updateUsageStats();
    } catch (error) {
      console.error('Failed to copy text:', error);
      this.showToast('Failed to copy text', 'error');
    }
  }

  async acceptResult() {
    const resultText = document.getElementById('resultText').textContent;
    
    // Replace the original text with the enhanced version
    document.getElementById('userText').value = resultText;
    this.currentText = resultText;
    
    this.showToast('Message accepted!', 'success');
    this.hideResult();
    this.updateCharCounter();
    
    // Update stats
    try {
      await chrome.runtime.sendMessage({
        action: 'updateStats',
        accepted: true,
        promptId: this.selectedPromptId,
        platform: 'popup'
      });
      
      this.updateUsageStats();
    } catch (error) {
      console.error('Failed to update stats:', error);
    }
  }

  async declineResult() {
    this.hideResult();
    this.showToast('Try a different prompt or edit your message', 'warning');
    
    // Update stats
    try {
      await chrome.runtime.sendMessage({
        action: 'updateStats',
        accepted: false,
        promptId: this.selectedPromptId,
        platform: 'popup'
      });
      
      this.updateUsageStats();
    } catch (error) {
      console.error('Failed to update stats:', error);
    }
  }

  async updateUsageStats() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getUsageStats' });
      if (response.success) {
        const stats = response.usage;
        const usageStatsElement = document.getElementById('usageStats');
        
        if (stats.totalRephrases > 0) {
          const acceptanceRate = Math.round(stats.acceptanceRate * 100);
          usageStatsElement.textContent = `${stats.totalRephrases} rephrases • ${acceptanceRate}% accepted`;
        } else {
          usageStatsElement.textContent = 'No usage yet';
        }
      }
    } catch (error) {
      console.error('Failed to update usage stats:', error);
    }
  }

  openSettings() {
    chrome.tabs.create({ 
      url: chrome.runtime.getURL('settings/settings.html') 
    });
  }

  showAddPromptDialog() {
    // For now, just open settings page
    // In a full implementation, this could be an inline dialog
    this.openSettings();
  }

  handleKeyboardShortcuts(e) {
    // Ctrl/Cmd + Enter to rephrase
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!this.isProcessing && this.currentText.trim()) {
        this.handleRephrase();
      }
    }

    // Escape to hide result
    if (e.key === 'Escape') {
      this.hideResult();
    }

    // Ctrl/Cmd + C when result is visible to copy
    if ((e.ctrlKey || e.metaKey) && e.key === 'c' && !document.getElementById('resultCard').classList.contains('hidden')) {
      const selection = window.getSelection().toString();
      if (!selection) { // Only if nothing else is selected
        e.preventDefault();
        this.copyResult();
      }
    }
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');

    toast.className = `toast ${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    // Auto remove after 3 seconds
    const timeout = setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, (typeof CONSTANTS !== 'undefined' && CONSTANTS.UI) ? CONSTANTS.UI.TOAST_DURATION : 3000);

    this.timeouts.push(timeout);
  }

  destroy() {
    // Clear all timeouts
    this.timeouts.forEach(timeout => clearTimeout(timeout));
    this.timeouts = [];

    // Remove all tracked event listeners
    this.eventListeners.forEach(({ element, event, handler, options }) => {
      if (element && element.removeEventListener) {
        element.removeEventListener(event, handler, options);
      }
    });
    this.eventListeners = [];

    // Clear any remaining timeouts in the global scope that might be related to this instance
    // Note: This is a best-effort cleanup since we can't track all possible timeouts

    console.log('PopupUI destroyed and cleaned up');
  }
}

// Global reference to popup instance for cleanup
let popupInstance = null;

// Initialize popup when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  popupInstance = new PopupUI();
});

// Handle popup visibility changes
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    // Popup became visible, refresh data if needed
    // This helps keep the UI in sync if settings were changed
  }
});

// Clean up when popup is closed
window.addEventListener('pagehide', () => {
  if (popupInstance && typeof popupInstance.destroy === 'function') {
    popupInstance.destroy();
    popupInstance = null;
  }
});

// Additional cleanup on unload
window.addEventListener('beforeunload', () => {
  if (popupInstance && typeof popupInstance.destroy === 'function') {
    popupInstance.destroy();
    popupInstance = null;
  }
});