// Initialize context menu when extension is installed
browser.runtime.onInstalled.addListener(() => {
  browser.contextMenus.create({
    id: "save-tidbit",
    title: "Save as Tidbit",
    contexts: ["selection"]
  });
});

// Handle context menu clicks
browser.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "save-tidbit") {
    const selectedText = info.selectionText;

    // Get the page URL and title
    const url = tab.url;
    const pageTitle = tab.title;

    // Create tidbit object
    const tidbit = {
      id: Date.now(),
      text: selectedText,
      source: pageTitle,
      url: url,
      tags: [],
      timestamp: new Date().toISOString(),
      favorite: false
    };

    // Save to storage
    saveTidbit(tidbit);
  }
});

// Save tidbit to storage
function saveTidbit(tidbit) {
  browser.storage.sync.get(['tidbits']).then(result => {
    const tidbits = result.tidbits || [];
    tidbits.unshift(tidbit); // Add to beginning

    browser.storage.sync.set({ tidbits: tidbits }).then(() => {
      // Show notification
      browser.notifications.create({
        type: "basic",
        title: "Tidbit Saved!",
        message: tidbit.text.substring(0, 100) + (tidbit.text.length > 100 ? "..." : "")
      });
    }).catch(error => {
      // Handle quota exceeded error
      if (error.message.includes('QuotaExceededError') || error.message.includes('QUOTA_BYTES')) {
        browser.notifications.create({
          type: "basic",
          title: "Storage Quota Exceeded!",
          message: "Your tidbits collection is too large for Firefox Sync. Consider exporting and deleting old tidbits."
        });
      } else {
        console.error('Error saving tidbit:', error);
      }
    });
  });
}

// Listen for messages from popup or content script
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "getTidbits") {
    browser.storage.sync.get(['tidbits']).then(result => {
      sendResponse({ tidbits: result.tidbits || [] });
    });
    return true; // Keep channel open for async response
  }

  if (message.type === "updateTidbits") {
    browser.storage.sync.set({ tidbits: message.tidbits }).then(() => {
      sendResponse({ success: true });
    }).catch(error => {
      console.error('Error updating tidbits:', error);
      sendResponse({ success: false, error: error.message });
    });
    return true;
  }

  if (message.type === "deleteTidbit") {
    browser.storage.sync.get(['tidbits']).then(result => {
      const tidbits = result.tidbits || [];
      const filtered = tidbits.filter(t => t.id !== message.id);
      browser.storage.sync.set({ tidbits: filtered }).then(() => {
        sendResponse({ success: true });
      });
    });
    return true;
  }

  if (message.type === "getStorageInfo") {
    browser.storage.sync.getBytesInUse(['tidbits']).then(bytesInUse => {
      // Firefox Sync quota is approximately 100KB (102400 bytes)
      const quota = 102400;
      const percentUsed = Math.round((bytesInUse / quota) * 100);
      sendResponse({
        bytesInUse: bytesInUse,
        quota: quota,
        percentUsed: percentUsed
      });
    }).catch(() => {
      // If getBytesInUse is not supported, estimate size
      browser.storage.sync.get(['tidbits']).then(result => {
        const tidbits = result.tidbits || [];
        const estimatedBytes = JSON.stringify(tidbits).length;
        const quota = 102400;
        const percentUsed = Math.round((estimatedBytes / quota) * 100);
        sendResponse({
          bytesInUse: estimatedBytes,
          quota: quota,
          percentUsed: percentUsed,
          estimated: true
        });
      });
    });
    return true;
  }
});
