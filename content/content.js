// Content Script for Prompt Enhancer Extension
class ContentScriptManager {
  constructor() {
    this.platform = null;
    this.injectedButtons = new Set();
    this.mutationObserver = null;
    this.settings = {};
    this.isInitialized = false;
    this.isInitializing = false;
    this.isInjecting = false;
    this.injectionTimeout = null;
    this.initialInjectionTimeout = null;
    this.periodicCheckInterval = null;

    this.init();
  }

  async init() {
    // Prevent multiple initializations
    if (this.isInitializing || this.isInitialized) {
      console.log('Prompt Enhancer: Already initializing or initialized');
      return;
    }

    this.isInitializing = true;

    try {
      // Load settings
      await this.loadSettings();

      // Detect current platform
      this.platform = this.detectPlatform();

      if (this.platform) {
        console.log(`Prompt Enhancer: Detected platform - ${this.platform.name}`);

        // Wait for page to be ready
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', () => this.startInjection());
        } else {
          this.startInjection();
        }
      } else {
        console.log('Prompt Enhancer: Platform not supported');
      }
    } catch (error) {
      console.error('Prompt Enhancer: Failed to initialize content script:', error);
    } finally {
      this.isInitializing = false;
    }
  }

  async loadSettings() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
      if (response.success) {
        this.settings = response.settings;
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
      // Use default settings
      this.settings = { autoInject: true };
    }
  }

  detectPlatform() {
    const hostname = window.location.hostname;
    const pathname = window.location.pathname;

    // Use fallback platforms if CONSTANTS is not available
    const platforms = (typeof CONSTANTS !== 'undefined' && CONSTANTS.PLATFORMS) ? CONSTANTS.PLATFORMS : this.getFallbackPlatforms();

    for (const [key, platform] of Object.entries(platforms)) {
      if (hostname.includes(platform.hostname)) {
        // Check if path matches (if specified)
        if (platform.paths) {
          const pathMatches = platform.paths.some(path => pathname.includes(path));
          if (!pathMatches) continue;
        }
        
        return { key, ...platform };
      }
    }

    return null;
  }

  getFallbackPlatforms() {
    return {
      linkedin: {
        name: 'LinkedIn',
        hostname: 'linkedin.com',
        paths: ['/messaging'],
        selectors: {
          messageInput: [
            '[contenteditable="true"][data-placeholder*="message"]',
            '.msg-form__contenteditable'
          ],
          sendButton: [
            'button[data-control-name="send"]'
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
        paths: null,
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
        paths: null,
        selectors: {
          messageInput: [
            'div[contenteditable="true"][data-tab="10"]'
          ],
          sendButton: [
            'span[data-testid="send"]'
          ],
          container: [
            '._13NKt'
          ]
        },
        injection: {
          position: 'beforeend',
          offset: { right: 10, top: '50%' }
        }
      }
    };
  }

  startInjection() {
    if (!this.settings.autoInject) {
      console.log('Prompt Enhancer: Auto-injection disabled');
      return;
    }

    // Wait for DOM to be fully ready before initial injection
    if (document.readyState === 'complete') {
      this.performInitialInjection();
    } else {
      // Wait for DOM to be ready
      const domReadyHandler = () => {
        document.removeEventListener('DOMContentLoaded', domReadyHandler);
        this.performInitialInjection();
      };
      document.addEventListener('DOMContentLoaded', domReadyHandler);

      // Fallback timeout in case DOMContentLoaded doesn't fire
      setTimeout(() => {
        if (!this.isInitialized) {
          this.performInitialInjection();
        }
      }, 5000);
    }
  }

  performInitialInjection() {
    // Debounce initial injection to avoid conflicts
    clearTimeout(this.initialInjectionTimeout);
    this.initialInjectionTimeout = setTimeout(() => {
      // Initial injection
      this.injectButtons();

      // Set up mutation observer for dynamic content
      this.setupMutationObserver();

      // Periodic check for new elements (fallback) - less frequent to reduce overhead
      this.periodicCheckInterval = setInterval(() => {
        this.injectButtons();
      }, 3000);

      this.isInitialized = true;
      console.log('Prompt Enhancer: Initial injection completed');
    }, 1000);
  }

  setupMutationObserver() {
    // Disconnect existing observer if any
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
    }

    this.mutationObserver = new MutationObserver((mutations) => {
      let shouldInject = false;
      let relevantMutations = 0;

      mutations.forEach((mutation) => {
        // Check for added nodes
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              // Check if the added node or its children contain relevant elements
              if (this.containsRelevantElements(node)) {
                shouldInject = true;
                relevantMutations++;
              }
            }
          }
        }

        // Also check for attribute changes that might affect our selectors
        if (mutation.type === 'attributes' &&
            (mutation.attributeName === 'contenteditable' ||
             mutation.attributeName === 'aria-label' ||
             mutation.attributeName === 'data-testid')) {
          if (this.isRelevantElement(mutation.target)) {
            shouldInject = true;
            relevantMutations++;
          }
        }
      });

      if (shouldInject && relevantMutations > 0) {
        // Debounce injection to avoid excessive calls
        clearTimeout(this.injectionTimeout);
        this.injectionTimeout = setTimeout(() => {
          this.debouncedInjectButtons();
        }, 750); // Increased debounce time
      }
    });

    // Observe with more specific options to reduce noise
    this.mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['contenteditable', 'aria-label', 'data-testid', 'role']
    });
  }

  debouncedInjectButtons() {
    // Prevent multiple concurrent injections
    if (this.isInjecting) {
      return;
    }

    this.isInjecting = true;

    try {
      this.injectButtons();
    } finally {
      // Reset flag after a short delay
      setTimeout(() => {
        this.isInjecting = false;
      }, 100);
    }
  }

  isRelevantElement(element) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE) {
      return false;
    }

    const selectors = [
      ...this.platform.selectors.messageInput,
      ...this.platform.selectors.sendButton,
      ...this.platform.selectors.container
    ];

    return selectors.some(selector => {
      try {
        return element.matches && element.matches(selector);
      } catch (e) {
        return false;
      }
    });
  }

  containsRelevantElements(element) {
    const selectors = [
      ...this.platform.selectors.messageInput,
      ...this.platform.selectors.sendButton,
      ...this.platform.selectors.container
    ];

    return selectors.some(selector => {
      try {
        return element.matches && element.matches(selector) || 
               element.querySelector && element.querySelector(selector);
      } catch (e) {
        return false;
      }
    });
  }

  injectButtons() {
    try {
      const containers = this.findContainers();
      
      containers.forEach(container => {
        if (!this.hasInjectedButton(container)) {
          this.injectButton(container);
        }
      });
      
      // Also try to inject near message inputs directly if no containers found
      if (containers.length === 0) {
        this.injectNearInputs();
      }
    } catch (error) {
      console.error('Prompt Enhancer: Error during button injection:', error);
    }
  }

  injectNearInputs() {
    try {
      for (const selector of this.platform.selectors.messageInput) {
        const inputs = document.querySelectorAll(selector);
        inputs.forEach(input => {
          if (!this.hasInjectedButtonNearInput(input)) {
            this.injectButtonNearInput(input);
          }
        });
      }
    } catch (error) {
      console.error('Error injecting near inputs:', error);
    }
  }

  hasInjectedButtonNearInput(input) {
    const parent = input.parentElement;
    return parent && parent.querySelector('.prompt-enhancer-btn') !== null;
  }

  injectButtonNearInput(input) {
    try {
      const button = this.createButton();
      const buttonId = this.generateButtonId();
      button.setAttribute('data-pe-id', buttonId);
      
      // Find the best parent container
      let container = input.parentElement;
      while (container && container !== document.body) {
        const style = window.getComputedStyle(container);
        if (style.position === 'relative' || style.position === 'absolute') {
          break;
        }
        container = container.parentElement;
      }
      
      if (!container || container === document.body) {
        container = input.parentElement;
      }
      
      // Make container relative
      if (window.getComputedStyle(container).position === 'static') {
        container.style.position = 'relative';
      }
      
      // Position button
      button.style.position = 'absolute';
      button.style.right = '8px';
      button.style.top = '50%';
      button.style.transform = 'translateY(-50%)';
      button.style.zIndex = '10000';
      
      container.appendChild(button);
      this.injectedButtons.add(buttonId);
      
      console.log('Prompt Enhancer: Button injected near input');
    } catch (error) {
      console.error('Failed to inject button near input:', error);
    }
  }

  findContainers() {
    const containers = [];
    
    for (const selector of this.platform.selectors.container) {
      try {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
          // Check if this container has both input and send button nearby
          if (this.isValidContainer(element)) {
            containers.push(element);
          }
        });
      } catch (error) {
        console.warn(`Invalid selector: ${selector}`, error);
      }
    }

    return containers;
  }

  isValidContainer(container) {
    // Check if container has or is near a message input
    const hasInput = this.platform.selectors.messageInput.some(selector => {
      try {
        return container.querySelector(selector) || 
               container.matches(selector) ||
               container.closest(selector) ||
               document.querySelector(selector);
      } catch (e) {
        return false;
      }
    });

    return hasInput;
  }

  hasInjectedButton(container) {
    return container.querySelector('.prompt-enhancer-btn') !== null;
  }

  injectButton(container) {
    try {
      const button = this.createButton();
      const buttonId = this.generateButtonId();

      button.setAttribute('data-pe-id', buttonId);

      // Special handling for Gmail
      if (this.platform.key === 'gmail') {
        this.injectButtonForGmail(container, button);
      } else {
        // Position the button
        this.positionButton(container, button);

        // Add to container
        container.appendChild(button);
      }

      // Track injected button
      this.injectedButtons.add(buttonId);

      console.log('Prompt Enhancer: Button injected successfully');
    } catch (error) {
      console.error('Prompt Enhancer: Failed to inject button:', error);
    }
  }

  injectButtonForGmail(container, button) {
    try {
      // For Gmail, try to find the compose toolbar area
      let targetContainer = container;

      // Look for the compose toolbar
      const toolbar = container.querySelector('.btC, .aDh, .gU') ||
                     container.closest('.btC, .aDh, .gU');

      if (toolbar) {
        targetContainer = toolbar;
      }

      // Make container relative if it isn't already
      const containerStyle = window.getComputedStyle(targetContainer);
      if (containerStyle.position === 'static') {
        targetContainer.style.position = 'relative';
      }

      // Position button in the bottom right of the compose area
      button.style.position = 'absolute';
      button.style.right = '8px';
      button.style.bottom = '8px';
      button.style.zIndex = '10000';

      targetContainer.appendChild(button);
    } catch (error) {
      console.error('Failed to inject button for Gmail:', error);
      // Fallback to regular injection
      this.positionButton(container, button);
      container.appendChild(button);
    }
  }

  createButton() {
    const button = document.createElement('button');
    button.className = 'prompt-enhancer-btn';
    button.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2C13.1 2 14 2.9 14 4C14 5.1 13.1 6 12 6C10.9 6 10 5.1 10 4C10 2.9 10.9 2 12 2ZM21 9V7L15 1L13.5 2.5L16.17 5.17L10.59 10.75C10.21 11.13 10.21 11.75 10.59 12.13L11.87 13.41C12.25 13.79 12.87 13.79 13.25 13.41L18.83 7.83L21.5 10.5L23 9H21ZM1 18V16L7 10L8.5 11.5L5.83 14.17L11.41 19.75C11.79 20.13 11.79 20.75 11.41 21.13L10.13 22.41C9.75 22.79 9.13 22.79 8.75 22.41L3.17 16.83L0.5 19.5L2 21H0V18H1Z"/>
      </svg>
    `;
    button.title = 'Enhance with AI';
    button.setAttribute('aria-label', 'Enhance message with AI');
    
    // Add event listener
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.handleButtonClick(button);
    });

    return button;
  }

  positionButton(container, button) {
    // Make container relative if it isn't already
    const containerStyle = window.getComputedStyle(container);
    if (containerStyle.position === 'static') {
      container.style.position = 'relative';
    }

    // Apply platform-specific positioning
    const offset = this.platform.injection.offset;
    
    if (offset.right !== undefined) {
      button.style.right = typeof offset.right === 'number' ? `${offset.right}px` : offset.right;
    }
    if (offset.left !== undefined) {
      button.style.left = typeof offset.left === 'number' ? `${offset.left}px` : offset.left;
    }
    if (offset.top !== undefined) {
      button.style.top = typeof offset.top === 'number' ? `${offset.top}px` : offset.top;
    }
    if (offset.bottom !== undefined) {
      button.style.bottom = typeof offset.bottom === 'number' ? `${offset.bottom}px` : offset.bottom;
    }
  }

  async handleButtonClick(button) {
    try {
      // Find the associated message input
      const messageInput = this.findMessageInput(button);
      
      if (!messageInput) {
        this.showError('Could not find message input');
        return;
      }

      // Extract text from input
      const text = this.extractText(messageInput);
      
      if (!text || text.trim().length === 0) {
        this.showError('Please enter some text to enhance');
        return;
      }

      const maxLength = (typeof CONSTANTS !== 'undefined' && CONSTANTS.TEXT_LIMITS) ? CONSTANTS.TEXT_LIMITS.MAX_LENGTH : 500;
      if (text.length > maxLength) {
        this.showError('Message is too long');
        return;
      }

      // Show loading state
      this.setButtonLoading(button, true);

      // Send rephrase request
      const response = await chrome.runtime.sendMessage({
        action: 'rephrase',
        text: text.trim(),
        platform: this.platform.key
      });

      if (response.success) {
        this.showResult(response.text, messageInput, button);
      } else {
        this.showError(response.error || 'Failed to enhance message');
      }
    } catch (error) {
      console.error('Prompt Enhancer: Button click error:', error);
      this.showError('Failed to enhance message');
    } finally {
      this.setButtonLoading(button, false);
    }
  }

  findMessageInput(button) {
    const container = button.closest(this.platform.selectors.container.join(', '));
    
    if (container) {
      // Look for input within the container
      for (const selector of this.platform.selectors.messageInput) {
        try {
          const input = container.querySelector(selector);
          if (input) return input;
        } catch (e) {
          continue;
        }
      }
    }

    // Fallback: look for input in the entire document
    for (const selector of this.platform.selectors.messageInput) {
      try {
        const input = document.querySelector(selector);
        if (input) return input;
      } catch (e) {
        continue;
      }
    }

    return null;
  }

  extractText(element) {
    if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
      return element.value;
    } else if (element.contentEditable === 'true') {
      // For Gmail and other contenteditable elements
      let text = element.innerText || element.textContent || '';

      // Clean up Gmail-specific formatting
      if (this.platform.key === 'gmail') {
        // Remove Gmail's signature separator and other artifacts
        text = text.replace(/^-+$/gm, '').trim();
        // Remove extra whitespace
        text = text.replace(/\s+/g, ' ').trim();
      }

      return text;
    }
    return '';
  }

  showResult(newText, messageInput, button) {
    const originalText = this.extractText(messageInput);
    
    // Create and show overlay
    const overlay = this.createResultOverlay(newText, originalText, messageInput, button);
    document.body.appendChild(overlay);
    
    // Focus the overlay for accessibility
    overlay.focus();
  }

  createResultOverlay(newText, originalText, messageInput, button) {
    const overlay = document.createElement('div');
    overlay.className = 'prompt-enhancer-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'pe-overlay-title');
    overlay.tabIndex = -1;
    
    overlay.innerHTML = `
      <div class="pe-result-card">
        <div class="pe-result-header">
          <h3 id="pe-overlay-title">Enhanced Message</h3>
          <button class="pe-close-btn" aria-label="Close">×</button>
        </div>
        <div class="pe-result-text">${this.escapeHtml(newText)}</div>
        <div class="pe-actions">
          <button class="pe-btn pe-btn-accept">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
            </svg>
            Accept
          </button>
          <button class="pe-btn pe-btn-decline">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
            </svg>
            Decline
          </button>
        </div>
      </div>
    `;

    // Event listeners
    overlay.querySelector('.pe-close-btn').addEventListener('click', () => {
      this.removeOverlay(overlay);
    });

    overlay.querySelector('.pe-btn-accept').addEventListener('click', () => {
      this.acceptText(newText, messageInput);
      this.removeOverlay(overlay);
      this.updateStats(true);
    });

    overlay.querySelector('.pe-btn-decline').addEventListener('click', () => {
      this.removeOverlay(overlay);
      this.updateStats(false);
    });

    // Close on escape key
    overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.removeOverlay(overlay);
      }
    });

    // Close on backdrop click
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        this.removeOverlay(overlay);
      }
    });

    return overlay;
  }

  acceptText(newText, messageInput) {
    try {
      // Clear existing content first
      if (messageInput.tagName === 'TEXTAREA' || messageInput.tagName === 'INPUT') {
        messageInput.value = '';
        messageInput.value = newText;

        // Trigger multiple events for better compatibility
        messageInput.dispatchEvent(new Event('input', { bubbles: true }));
        messageInput.dispatchEvent(new Event('change', { bubbles: true }));
        messageInput.dispatchEvent(new Event('keyup', { bubbles: true }));

      } else if (messageInput.contentEditable === 'true') {
        // Special handling for Gmail
        if (this.platform.key === 'gmail') {
          this.acceptTextForGmail(newText, messageInput);
        } else {
          // For other contenteditable elements, use multiple methods
          messageInput.innerHTML = '';
          messageInput.innerText = newText;

          // Try different methods to ensure text is set
          if (messageInput.innerText !== newText) {
            messageInput.textContent = newText;
          }

          // Create and dispatch a more comprehensive input event
          const inputEvent = new InputEvent('input', {
            bubbles: true,
            cancelable: true,
            inputType: 'insertText',
            data: newText
          });
          messageInput.dispatchEvent(inputEvent);

          // Additional events for platform compatibility
          messageInput.dispatchEvent(new Event('keyup', { bubbles: true }));
          messageInput.dispatchEvent(new Event('paste', { bubbles: true }));
          messageInput.dispatchEvent(new Event('textInput', { bubbles: true }));

          // For React-based platforms, trigger React events
          const reactEvent = new Event('input', { bubbles: true });
          reactEvent.simulated = true;
          messageInput.dispatchEvent(reactEvent);
        }
      }

      // Focus and trigger focus events
      messageInput.focus();
      messageInput.dispatchEvent(new Event('focus', { bubbles: true }));

      // Set cursor to end of text
      if (messageInput.contentEditable === 'true') {
        const range = document.createRange();
        const selection = window.getSelection();
        range.selectNodeContents(messageInput);
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
      } else if (messageInput.setSelectionRange) {
        messageInput.setSelectionRange(newText.length, newText.length);
      }

      this.showToast('Message enhanced successfully!', 'success');
    } catch (error) {
      console.error('Failed to update message input:', error);
      this.showToast('Failed to update message', 'error');
    }
  }

  acceptTextForGmail(newText, messageInput) {
    try {
      // Clear the existing content
      messageInput.innerHTML = '';

      // Create a text node with the new content
      const textNode = document.createTextNode(newText);
      messageInput.appendChild(textNode);

      // Add a line break at the end to ensure proper formatting
      messageInput.appendChild(document.createElement('br'));

      // Trigger Gmail-specific events
      messageInput.dispatchEvent(new Event('input', { bubbles: true }));
      messageInput.dispatchEvent(new Event('change', { bubbles: true }));

      // Additional Gmail-specific events
      const keyupEvent = new KeyboardEvent('keyup', {
        bubbles: true,
        cancelable: true,
        key: 'Enter'
      });
      messageInput.dispatchEvent(keyupEvent);

      // Trigger paste event to notify Gmail of content change
      const pasteEvent = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true
      });
      messageInput.dispatchEvent(pasteEvent);

    } catch (error) {
      console.error('Failed to accept text for Gmail:', error);
      // Fallback to generic method
      messageInput.innerText = newText;
      messageInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  removeOverlay(overlay) {
    if (overlay && overlay.parentNode) {
      overlay.parentNode.removeChild(overlay);
    }
  }

  setButtonLoading(button, loading) {
    if (loading) {
      button.innerHTML = `
        <div class="pe-loading-spinner"></div>
      `;
      button.disabled = true;
      button.classList.add('loading');
    } else {
      button.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C13.1 2 14 2.9 14 4C14 5.1 13.1 6 12 6C10.9 6 10 5.1 10 4C10 2.9 10.9 2 12 2ZM21 9V7L15 1L13.5 2.5L16.17 5.17L10.59 10.75C10.21 11.13 10.21 11.75 10.59 12.13L11.87 13.41C12.25 13.79 12.87 13.79 13.25 13.41L18.83 7.83L21.5 10.5L23 9H21ZM1 18V16L7 10L8.5 11.5L5.83 14.17L11.41 19.75C11.79 20.13 11.79 20.75 11.41 21.13L10.13 22.41C9.75 22.79 9.13 22.79 8.75 22.41L3.17 16.83L0.5 19.5L2 21H0V18H1Z"/>
        </svg>
      `;
      button.disabled = false;
      button.classList.remove('loading');
    }
  }

  showError(message) {
    this.showToast(message, 'error');
  }

  showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `pe-toast pe-toast-${type}`;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.classList.add('pe-fade-out');
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, 3000);
  }

  async updateStats(accepted) {
    try {
      await chrome.runtime.sendMessage({
        action: 'updateStats',
        accepted: accepted,
        platform: this.platform.key
      });
    } catch (error) {
      console.error('Failed to update stats:', error);
    }
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  generateButtonId() {
    return 'pe-btn-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  }

  destroy() {
    // Clear all timeouts and intervals
    if (this.injectionTimeout) {
      clearTimeout(this.injectionTimeout);
    }
    if (this.initialInjectionTimeout) {
      clearTimeout(this.initialInjectionTimeout);
    }
    if (this.periodicCheckInterval) {
      clearInterval(this.periodicCheckInterval);
    }

    // Disconnect mutation observer
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = null;
    }

    // Remove all injected buttons
    document.querySelectorAll('.prompt-enhancer-btn').forEach(button => {
      button.remove();
    });

    // Remove any overlays
    document.querySelectorAll('.prompt-enhancer-overlay').forEach(overlay => {
      overlay.remove();
    });

    // Reset state
    this.injectedButtons.clear();
    this.isInitialized = false;
    this.isInjecting = false;

    console.log('Prompt Enhancer: Content script destroyed');
  }
}

// Initialize content script
let contentScriptManager;

// Initialize content script with fallback
function initializeContentScript() {
  try {
    contentScriptManager = new ContentScriptManager();
  } catch (error) {
    console.error('Failed to initialize content script:', error);
  }
}

// Try to load constants, but initialize anyway
try {
  if (typeof CONSTANTS === 'undefined') {
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('shared/constants.js');
    script.onload = initializeContentScript;
    script.onerror = () => {
      console.warn('Failed to load constants, using fallback');
      initializeContentScript();
    };
    document.head.appendChild(script);
  } else {
    initializeContentScript();
  }
} catch (error) {
  console.warn('Failed to load constants script, initializing with fallback');
  initializeContentScript();
}

// Handle page navigation
window.addEventListener('beforeunload', () => {
  if (contentScriptManager) {
    contentScriptManager.destroy();
  }
});