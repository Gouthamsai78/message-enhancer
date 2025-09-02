# 🐛 Debug Guide - Prompt Enhancer Extension

## Quick Debugging Steps

### 1. Check Extension Loading
1. Go to `chrome://extensions/`
2. Find "Prompt Enhancer"
3. Check if there are any errors in red text
4. If errors exist, click "Errors" to see details

### 2. Test Popup Functionality
1. **Open Popup**: Click the extension icon in toolbar
2. **Check Console**: Right-click popup → Inspect → Console tab
3. **Look for errors**: Any red error messages?
4. **Test basic functionality**:
   - Type "hello world" in text area
   - Check if prompt chips appear
   - Check if Rephrase button becomes enabled

### 3. Debug Background Script
1. Go to `chrome://extensions/`
2. Find "Prompt Enhancer" 
3. Click "Inspect views: background page"
4. Check Console for errors
5. Test API connection:
   ```javascript
   // Run in background console
   chrome.runtime.sendMessage({action: 'getPrompts'}, console.log);
   ```

### 4. Test Storage
1. In background console, run:
   ```javascript
   // Check if storage is working
   chrome.storage.local.get(null, (data) => {
     console.log('Storage data:', data);
   });
   ```

### 5. Common Issues & Fixes

#### Issue: "No prompts showing"
**Fix**: 
```javascript
// Run in background console to initialize storage
StorageManager.getPrompts().then(console.log);
```

#### Issue: "Settings page won't open"
**Fix**: Check if settings.html exists and try:
```javascript
chrome.tabs.create({url: chrome.runtime.getURL('settings/settings.html')});
```

#### Issue: "Rephrase not working"
**Fix**: Check API key and test connection:
```javascript
// In background console
OpenRouterAPI.testConnection().then(console.log);
```

### 6. Manual Testing Steps

#### Test Popup:
1. Open popup
2. Type: "hey whats up"
3. Select "Professional" prompt
4. Click "Rephrase"
5. Should see enhanced text

#### Test Settings:
1. Click settings icon in popup
2. Should open settings page
3. Try adding a new prompt
4. Check if it saves

#### Test Platform Integration:
1. Go to LinkedIn.com/messaging
2. Open a conversation
3. Look for ✨ button near message input
4. Type a message and click the button

### 7. Force Reload Extension
If nothing works:
1. Go to `chrome://extensions/`
2. Click reload button on Prompt Enhancer
3. Try again

### 8. Reset Extension Data
If still having issues:
```javascript
// Run in any page console
chrome.storage.local.clear(() => {
  console.log('Extension data cleared');
  location.reload();
});
```

## Error Messages & Solutions

### "Failed to load extension data"
- **Cause**: Background script not loading
- **Fix**: Check background script console for errors

### "Failed to rephrase text"
- **Cause**: API key issue or network problem
- **Fix**: Check API key in shared/api.js

### "Could not find message input"
- **Cause**: Platform selectors outdated
- **Fix**: Platform UI might have changed, selectors need updating

### "Extension not loading"
- **Cause**: Manifest or file issues
- **Fix**: Check all files exist, manifest.json is valid

## Quick Test Script

Run this in background console to test everything:

```javascript
async function testExtension() {
  console.log('🧪 Testing Prompt Enhancer Extension...');
  
  // Test storage
  try {
    const prompts = await StorageManager.getPrompts();
    console.log('✅ Storage working, prompts:', prompts.length);
  } catch (e) {
    console.error('❌ Storage failed:', e);
  }
  
  // Test API
  try {
    const connected = await OpenRouterAPI.testConnection();
    console.log('✅ API connection:', connected ? 'Working' : 'Failed');
  } catch (e) {
    console.error('❌ API test failed:', e);
  }
  
  // Test rephrase
  try {
    const result = await chrome.runtime.sendMessage({
      action: 'rephrase',
      text: 'hello world',
      platform: 'popup'
    });
    console.log('✅ Rephrase test:', result.success ? 'Working' : 'Failed');
  } catch (e) {
    console.error('❌ Rephrase failed:', e);
  }
  
  console.log('🏁 Test complete!');
}

testExtension();
```

## Still Having Issues?

1. **Check all files exist** in the extension folder
2. **Verify API key** is correct in shared/api.js
3. **Try incognito mode** to rule out conflicts
4. **Disable other extensions** temporarily
5. **Check Chrome version** (need 88+)

The extension should work after these fixes! 🎉