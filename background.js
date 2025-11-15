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
  browser.storage.local.get(['tidbits']).then(result => {
    const tidbits = result.tidbits || [];
    tidbits.unshift(tidbit); // Add to beginning

    browser.storage.local.set({ tidbits: tidbits }).then(() => {
      // Show notification
      browser.notifications.create({
        type: "basic",
        title: "Tidbit Saved!",
        message: tidbit.text.substring(0, 100) + (tidbit.text.length > 100 ? "..." : "")
      });
    });
  });
}

// Listen for messages from popup or content script
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "getTidbits") {
    browser.storage.local.get(['tidbits']).then(result => {
      sendResponse({ tidbits: result.tidbits || [] });
    });
    return true; // Keep channel open for async response
  }

  if (message.type === "updateTidbits") {
    browser.storage.local.set({ tidbits: message.tidbits }).then(() => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (message.type === "deleteTidbit") {
    browser.storage.local.get(['tidbits']).then(result => {
      const tidbits = result.tidbits || [];
      const filtered = tidbits.filter(t => t.id !== message.id);
      browser.storage.local.set({ tidbits: filtered }).then(() => {
        sendResponse({ success: true });
      });
    });
    return true;
  }
});
