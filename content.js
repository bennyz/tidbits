// Content script for Tidbits
// Currently, text selection is handled by the context menu in background.js
// This script can be extended in the future for additional features like:
// - Custom selection UI
// - Highlighting saved excerpts on pages
// - Quick save keyboard shortcuts

console.log('Tidbits content script loaded');

// Listen for messages from background script if needed
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Future functionality can be added here
  return true;
});
