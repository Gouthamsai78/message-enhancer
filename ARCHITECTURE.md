# Prompt Enhancer Chrome Extension - Architecture Plan

## Technical Stack Decision

**Frontend**: Vanilla JavaScript + CSS
- **Rationale**: Better maintainability, smaller bundle size, faster load times
- **Trade-off**: More manual DOM manipulation vs framework convenience
- **Benefit**: No build complexity, easier debugging, Chrome extension friendly

**LLM Provider**: OpenRouter API
- **Approach**: Embedded API key for MVP, user-provided keys in future
- **Models**: Support multiple models through OpenRouter (GPT-4, Claude, etc.)

## Project Structure

```
prompt-enhancer/
├── manifest.json                 # Chrome extension manifest v3
├── popup/
│   ├── popup.html               # Main popup interface
│   ├── popup.js                 # Popup logic and UI interactions
│   └── popup.css                # Popup styling
├── content/
│   ├── content.js               # Content script for page injection
│   ├── platform-selectors.js   # Platform-specific DOM selectors
│   └── inline-ui.js             # Inline button and overlay components
├── background/
│   └── service-worker.js        # Background script for API calls
├── shared/
│   ├── storage.js               # Chrome storage utilities
│   ├── api.js                   # OpenRouter API integration
│   └── constants.js             # App constants and configurations
├── settings/
│   ├── settings.html            # Settings page
│   ├── settings.js              # Settings logic
│   └── settings.css             # Settings styling
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

## Core Components Architecture

### 1. Manifest V3 Configuration

```json
{
  "manifest_version": 3,
  "name": "Prompt Enhancer",
  "version": "1.0.0",
  "description": "Transform casual text into polished messages",
  "permissions": ["storage", "activeTab", "scripting"],
  "host_permissions": [
    "https://*.linkedin.com/*",
    "https://*.instagram.com/*",
    "https://mail.google.com/*",
    "https://web.whatsapp.com/*"
  ],
  "action": {
    "default_popup": "popup/popup.html"
  },
  "background": {
    "service_worker": "background/service-worker.js"
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content/content.js"]
    }
  ]
}
```

### 2. Storage Architecture

**Chrome Storage Local**:
```javascript
{
  prompts: [
    {
      id: "uuid",
      name: "Professional LinkedIn",
      instruction: "Make this message professional and concise...",
      isDefault: true,
      createdAt: timestamp,
      usageCount: 0
    }
  ],
  settings: {
    selectedPromptId: "uuid",
    apiKey: null, // For future user-provided keys
    maxTokens: 150,
    temperature: 0.7
  },
  usage: {
    totalRephrases: 0,
    acceptanceRate: 0.85
  }
}
```

### 3. Platform Detection System

**Platform Selectors Map**:
```javascript
const PLATFORM_SELECTORS = {
  linkedin: {
    messageInput: '[contenteditable="true"][data-placeholder*="message"]',
    sendButton: 'button[data-control-name="send"]',
    container: '.msg-form__contenteditable'
  },
  instagram: {
    messageInput: 'div[contenteditable="true"][data-testid="message-input"]',
    sendButton: 'button[type="submit"]',
    container: '.x1n2onr6'
  },
  gmail: {
    messageInput: 'div[contenteditable="true"][aria-label*="Message Body"]',
    sendButton: 'div[data-tooltip="Send"]',
    container: '.Am.Al.editable'
  },
  whatsapp: {
    messageInput: 'div[contenteditable="true"][data-tab="10"]',
    sendButton: 'span[data-testid="send"]',
    container: '._13NKt'
  }
};
```

## Data Flow Architecture

### 1. Popup Workflow
```mermaid
graph TD
    A[User Opens Popup] --> B[Load Saved Prompts]
    B --> C[Display Prompt Selector]
    C --> D[User Types Message]
    D --> E[User Clicks Rephrase]
    E --> F[Send to Background Script]
    F --> G[Call OpenRouter API]
    G --> H[Return Rephrased Text]
    H --> I[Display in Output Card]
    I --> J{User Action}
    J -->|Accept| K[Copy to Clipboard]
    J -->|Decline| L[Clear Output]
```

### 2. Inline Workflow
```mermaid
graph TD
    A[Page Load] --> B[Detect Platform]
    B --> C[Inject Inline Button]
    C --> D[User Types in Input]
    D --> E[User Clicks Inline Button]
    E --> F[Extract Text from Input]
    F --> G[Send to Background Script]
    G --> H[Call OpenRouter API]
    H --> I[Show Accept/Decline Overlay]
    I --> J{User Decision}
    J -->|Accept| K[Keep New Text]
    J -->|Decline| L[Restore Original]
```

## API Integration Architecture

### OpenRouter Integration
```javascript
const API_CONFIG = {
  baseURL: 'https://openrouter.ai/api/v1',
  model: 'anthropic/claude-3-haiku', // Fast and cost-effective
  maxTokens: 150,
  temperature: 0.7
};

// Request format
const rephraseRequest = {
  model: API_CONFIG.model,
  messages: [
    {
      role: 'system',
      content: 'You are a professional writing assistant...'
    },
    {
      role: 'user',
      content: `${promptInstruction}\n\nOriginal: "${userText}"`
    }
  ],
  max_tokens: API_CONFIG.maxTokens,
  temperature: API_CONFIG.temperature
};
```

## Security Considerations

### 1. API Key Management
- **MVP**: Embedded key with rate limiting
- **Future**: User-provided keys stored securely
- **Rotation**: Plan for key rotation without extension updates

### 2. Content Security Policy
```json
{
  "content_security_policy": {
    "extension_pages": "script-src 'self'; object-src 'self'"
  }
}
```

### 3. Data Privacy
- No PII logging
- Local storage only for prompts
- Optional telemetry with user consent

## Performance Optimizations

### 1. Bundle Size
- Vanilla JS (no framework overhead)
- Minimal CSS with utility classes
- Lazy loading for settings page

### 2. API Efficiency
- Request debouncing (500ms)
- Response caching for identical inputs
- Fallback to cached responses on network errors

### 3. DOM Injection
- MutationObserver for dynamic content
- Throttled re-injection checks
- Cleanup on navigation

## Error Handling Strategy

### 1. API Errors
```javascript
const ERROR_TYPES = {
  NETWORK_ERROR: 'Check your internet connection',
  API_LIMIT: 'Daily limit reached. Try again tomorrow',
  INVALID_RESPONSE: 'Unable to rephrase. Please try again',
  PLATFORM_UNSUPPORTED: 'This platform is not yet supported'
};
```

### 2. Graceful Degradation
- Offline detection with helpful messages
- Fallback UI when injection fails
- Original text preservation on errors

## Testing Strategy

### 1. Unit Tests
- Storage utilities
- API integration
- Prompt management logic

### 2. Integration Tests
- Background ↔ Content script messaging
- Platform detection accuracy
- Accept/Decline workflow

### 3. E2E Tests
- LinkedIn message flow
- Instagram DM flow
- Gmail compose flow
- WhatsApp web flow

## Deployment Architecture

### 1. Development
```bash
# Development server with hot reload
npm run dev

# Build for testing
npm run build:dev
```

### 2. Production
```bash
# Optimized build
npm run build:prod

# Package for Chrome Web Store
npm run package
```

### 3. Distribution
- Chrome Web Store (primary)
- Direct download (.crx file)
- Future: Firefox Add-ons, Edge Add-ons

## Scalability Considerations

### 1. Platform Expansion
- Modular selector system
- Plugin architecture for new platforms
- Automated selector testing

### 2. Feature Growth
- Settings page framework
- Plugin system for custom processors
- Team/sync features preparation

### 3. Performance Monitoring
- Usage analytics (opt-in)
- Error reporting
- Performance metrics

## Implementation Phases

### Phase 1: Core MVP (Weeks 1-2)
- Basic popup with single prompt
- LinkedIn inline injection
- OpenRouter integration
- Accept/Decline workflow

### Phase 2: Prompt Management (Week 3)
- Custom prompt creation/editing
- Prompt storage and selection
- Settings page foundation

### Phase 3: Platform Expansion (Week 4)
- Instagram, Gmail, WhatsApp support
- Error handling improvements
- Performance optimizations

### Phase 4: Polish & Deploy (Week 5)
- UI/UX refinements
- Comprehensive testing
- Chrome Web Store submission

## Success Metrics

### Technical Metrics
- Bundle size < 500KB
- API response time < 3s
- Platform detection accuracy > 95%
- Zero critical security vulnerabilities

### User Experience Metrics
- Acceptance rate > 70%
- Time to rephrase < 5s
- Platform compatibility > 90%
- User retention > 60% (week 1)

---

This architecture provides a solid foundation for building a maintainable, scalable Chrome extension that can grow with user needs while maintaining performance and security standards.