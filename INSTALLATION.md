# Prompt Enhancer Chrome Extension - Installation & Testing Guide

## 🚀 Quick Start

### Prerequisites
- Google Chrome browser (version 88 or higher)
- OpenRouter API key (already configured in the code)
- Basic understanding of Chrome extensions

### Installation Steps

#### Method 1: Load Unpacked Extension (Development)

1. **Download/Clone the Extension**
   ```bash
   # If you have the files locally, navigate to the extension directory
   cd prompt-enhancer
   ```

2. **Open Chrome Extensions Page**
   - Open Google Chrome
   - Navigate to `chrome://extensions/`
   - Or go to Menu → More Tools → Extensions

3. **Enable Developer Mode**
   - Toggle the "Developer mode" switch in the top-right corner

4. **Load the Extension**
   - Click "Load unpacked" button
   - Select the extension folder (the one containing `manifest.json`)
   - The extension should now appear in your extensions list

5. **Pin the Extension**
   - Click the puzzle piece icon in Chrome toolbar
   - Find "Prompt Enhancer" and click the pin icon
   - The extension icon should now appear in your toolbar

#### Method 2: Package and Install (Production-like)

1. **Package the Extension**
   ```bash
   # Create a zip file of the extension
   zip -r prompt-enhancer-v1.0.0.zip . -x '*.git*' 'node_modules/*' '*.DS_Store'
   ```

2. **Install from Package**
   - Go to `chrome://extensions/`
   - Enable Developer mode
   - Click "Load unpacked" and select the unzipped folder

## 🧪 Testing Guide

### 1. Basic Functionality Test

#### Test the Popup Interface
1. **Open the Popup**
   - Click the Prompt Enhancer icon in the toolbar
   - Verify the popup opens with the correct UI

2. **Test Text Input**
   - Type a casual message: "hey whats up"
   - Verify character counter updates
   - Verify the Rephrase button becomes enabled

3. **Test Prompt Selection**
   - Click different prompt chips (Professional, Friendly, etc.)
   - Verify the selected prompt is highlighted
   - Verify the status text updates

4. **Test Rephrasing**
   - Enter text and click "Rephrase"
   - Verify loading state appears
   - Verify enhanced text appears in result card
   - Test Accept and Decline buttons

### 2. Platform Integration Tests

#### LinkedIn Testing
1. **Navigate to LinkedIn**
   - Go to [LinkedIn Messages](https://www.linkedin.com/messaging/)
   - Log in if necessary

2. **Test Button Injection**
   - Open a conversation or start a new message
   - Look for the Prompt Enhancer button (✨ icon) near the Send button
   - If button doesn't appear, refresh the page and wait a few seconds

3. **Test Inline Functionality**
   - Type a message: "hey can we connect"
   - Click the Prompt Enhancer button
   - Verify the overlay appears with enhanced text
   - Test Accept/Decline functionality

#### Instagram Testing
1. **Navigate to Instagram**
   - Go to [Instagram Direct](https://www.instagram.com/direct/inbox/)
   - Log in if necessary

2. **Test Button Injection**
   - Open a conversation
   - Look for the enhancement button in the message input area

3. **Test Functionality**
   - Type a casual message
   - Click the enhancement button
   - Verify the workflow works correctly

#### Gmail Testing
1. **Navigate to Gmail**
   - Go to [Gmail](https://mail.google.com/)
   - Log in if necessary

2. **Test in Compose**
   - Click "Compose" to start a new email
   - Look for the enhancement button in the message body area
   - Test the enhancement workflow

#### WhatsApp Web Testing
1. **Navigate to WhatsApp Web**
   - Go to [WhatsApp Web](https://web.whatsapp.com/)
   - Scan QR code to log in

2. **Test Button Injection**
   - Open a conversation
   - Look for the enhancement button in the message input
   - Test the enhancement functionality

### 3. Settings Page Testing

1. **Open Settings**
   - Click the settings icon in the popup
   - Or right-click the extension icon → Options

2. **Test Prompt Management**
   - Navigate to the "Prompts" tab
   - Click "Add Prompt" to create a new prompt
   - Test editing existing prompts
   - Test deleting custom prompts (note: default prompts can't be deleted)

3. **Test General Settings**
   - Navigate to the "General" tab
   - Toggle auto-inject setting
   - Adjust max tokens and temperature sliders
   - Test API key input (optional)

4. **Test Usage Statistics**
   - Navigate to the "Usage" tab
   - Verify stats are displayed (will be 0 initially)
   - Use the extension and return to see updated stats

### 4. Error Handling Tests

#### Network Error Testing
1. **Disconnect Internet**
   - Disable your internet connection
   - Try to rephrase text
   - Verify appropriate error message appears

2. **Invalid API Response**
   - The extension should handle API errors gracefully
   - Check browser console for any JavaScript errors

#### Platform Compatibility Testing
1. **Unsupported Sites**
   - Visit sites not in the supported list (e.g., Twitter, Facebook)
   - Verify no buttons are injected
   - Verify no console errors

2. **Dynamic Content**
   - On supported platforms, navigate between different sections
   - Verify buttons re-appear when new message inputs load

### 5. Performance Testing

#### Memory Usage
1. **Check Extension Memory**
   - Go to `chrome://extensions/`
   - Click "Details" on Prompt Enhancer
   - Click "Inspect views: background page"
   - Monitor memory usage in DevTools

#### Response Time
1. **Test API Response Speed**
   - Time how long rephrasing takes
   - Should typically be under 3 seconds
   - Check for any timeout errors

## 🐛 Troubleshooting

### Common Issues

#### Extension Not Loading
- **Problem**: Extension doesn't appear after loading
- **Solution**: 
  - Check for errors in `chrome://extensions/`
  - Verify all files are present
  - Check browser console for errors

#### Buttons Not Appearing
- **Problem**: Enhancement buttons don't show on platforms
- **Solution**:
  - Refresh the page and wait 5-10 seconds
  - Check if auto-inject is enabled in settings
  - Verify you're on a supported platform
  - Check browser console for errors

#### API Errors
- **Problem**: "Failed to rephrase text" errors
- **Solution**:
  - Check internet connection
  - Verify OpenRouter API key is valid
  - Check if you've exceeded API limits
  - Try again after a few minutes

#### Settings Not Saving
- **Problem**: Settings reset after browser restart
- **Solution**:
  - Check Chrome storage permissions
  - Try clearing extension data and reconfiguring
  - Check for browser storage quota issues

### Debug Mode

#### Enable Console Logging
1. **Open Developer Tools**
   - Right-click on any page → Inspect
   - Go to Console tab

2. **Check Extension Logs**
   - Look for messages starting with "Prompt Enhancer:"
   - Check for any error messages in red

3. **Background Script Debugging**
   - Go to `chrome://extensions/`
   - Click "Inspect views: background page"
   - Check console for background script logs

#### Check Storage Data
1. **View Stored Data**
   ```javascript
   // Run in browser console on any page
   chrome.storage.local.get(null, (data) => console.log(data));
   ```

2. **Clear Storage Data**
   ```javascript
   // Run in browser console to reset extension
   chrome.storage.local.clear(() => console.log('Storage cleared'));
   ```

## 📊 Testing Checklist

### Basic Functionality ✅
- [ ] Extension loads without errors
- [ ] Popup opens and displays correctly
- [ ] Text input and character counter work
- [ ] Prompt selection works
- [ ] Rephrase functionality works
- [ ] Accept/Decline buttons work
- [ ] Settings page opens and functions

### Platform Integration ✅
- [ ] LinkedIn: Button appears and works
- [ ] Instagram: Button appears and works  
- [ ] Gmail: Button appears and works
- [ ] WhatsApp Web: Button appears and works
- [ ] Buttons re-appear after navigation
- [ ] No buttons on unsupported sites

### Settings & Data ✅
- [ ] Custom prompts can be created
- [ ] Custom prompts can be edited
- [ ] Custom prompts can be deleted
- [ ] Settings persist after browser restart
- [ ] Usage statistics update correctly
- [ ] Data export/import works

### Error Handling ✅
- [ ] Network errors handled gracefully
- [ ] API errors show user-friendly messages
- [ ] Invalid input handled properly
- [ ] No console errors during normal use

### Performance ✅
- [ ] Extension loads quickly
- [ ] API responses under 3 seconds
- [ ] Memory usage reasonable (<10MB)
- [ ] No memory leaks after extended use

## 🚀 Ready for Production

Once all tests pass:

1. **Final Package**
   ```bash
   npm run package
   ```

2. **Chrome Web Store Submission**
   - Create developer account
   - Upload the packaged extension
   - Fill out store listing details
   - Submit for review

3. **User Documentation**
   - Create user guide
   - Record demo videos
   - Prepare support documentation

## 📞 Support

If you encounter issues during testing:

1. **Check Console Logs**: Look for error messages in browser console
2. **Verify Setup**: Ensure all files are present and API key is configured
3. **Test Environment**: Try in incognito mode to rule out conflicts
4. **Platform Updates**: Some platforms change their UI frequently

---

**Happy Testing! 🎉**

The extension should work seamlessly across all supported platforms once properly installed and configured.