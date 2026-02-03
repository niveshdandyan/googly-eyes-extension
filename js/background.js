/**
 * Googly Eyes Extension - Background Service Worker
 *
 * Handles:
 * - Extension lifecycle events
 * - Context menu creation and management
 * - Message passing between popup and content scripts
 * - Storage management for settings
 */

// ============================================================================
// Constants
// ============================================================================

const CONTEXT_MENU_IDS = {
  ADD_EYES: 'googly-eyes-add',
  REMOVE_EYES: 'googly-eyes-remove',
  TOGGLE_ALL: 'googly-eyes-toggle-all'
};

const DEFAULT_SETTINGS = {
  enabled: true,
  eyeStyle: 'classic',
  sizeMultiplier: 1.0,
  seriousMode: false,
  soundsEnabled: false,
  blinkSpeed: 1.0,
  movementSpeed: 1.0
};

// ============================================================================
// Extension Lifecycle
// ============================================================================

/**
 * Handle extension installation
 */
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('[Googly Eyes] Extension installed:', details.reason);

  // Initialize default settings on first install
  if (details.reason === 'install') {
    await initializeSettings();
  }

  // Create context menus
  await createContextMenus();
});

/**
 * Handle extension startup
 */
chrome.runtime.onStartup.addListener(async () => {
  console.log('[Googly Eyes] Extension started');

  // Recreate context menus on startup
  await createContextMenus();
});

// ============================================================================
// Settings Management
// ============================================================================

/**
 * Initialize default settings in storage
 */
async function initializeSettings() {
  try {
    const result = await chrome.storage.sync.get('settings');

    if (!result.settings) {
      await chrome.storage.sync.set({ settings: DEFAULT_SETTINGS });
      console.log('[Googly Eyes] Default settings initialized');
    }
  } catch (error) {
    console.error('[Googly Eyes] Error initializing settings:', error);
  }
}

/**
 * Get current settings from storage
 * @returns {Promise<Object>} Current settings object
 */
async function getSettings() {
  try {
    const result = await chrome.storage.sync.get('settings');
    return { ...DEFAULT_SETTINGS, ...result.settings };
  } catch (error) {
    console.error('[Googly Eyes] Error getting settings:', error);
    return DEFAULT_SETTINGS;
  }
}

/**
 * Save settings to storage
 * @param {Object} settings - Settings object to save
 */
async function saveSettings(settings) {
  try {
    await chrome.storage.sync.set({ settings });
    console.log('[Googly Eyes] Settings saved:', settings);
  } catch (error) {
    console.error('[Googly Eyes] Error saving settings:', error);
  }
}

// ============================================================================
// Context Menu Management
// ============================================================================

/**
 * Create all context menu items
 */
async function createContextMenus() {
  // Remove existing menus to avoid duplicates
  await chrome.contextMenus.removeAll();

  // Parent menu item
  chrome.contextMenus.create({
    id: 'googly-eyes-parent',
    title: 'Googly Eyes',
    contexts: ['image', 'page']
  });

  // Add eyes to specific image (shown when right-clicking an image)
  chrome.contextMenus.create({
    id: CONTEXT_MENU_IDS.ADD_EYES,
    parentId: 'googly-eyes-parent',
    title: 'Add Googly Eyes',
    contexts: ['image']
  });

  // Remove eyes from specific image
  chrome.contextMenus.create({
    id: CONTEXT_MENU_IDS.REMOVE_EYES,
    parentId: 'googly-eyes-parent',
    title: 'Remove Eyes',
    contexts: ['image']
  });

  // Toggle all eyes on page
  chrome.contextMenus.create({
    id: CONTEXT_MENU_IDS.TOGGLE_ALL,
    parentId: 'googly-eyes-parent',
    title: 'Toggle All Eyes on Page',
    contexts: ['page', 'image']
  });

  console.log('[Googly Eyes] Context menus created');
}

/**
 * Handle context menu clicks
 */
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  console.log('[Googly Eyes] Context menu clicked:', info.menuItemId);

  if (!tab?.id) {
    console.error('[Googly Eyes] No tab ID available');
    return;
  }

  switch (info.menuItemId) {
    case CONTEXT_MENU_IDS.ADD_EYES:
      // Send message to content script to add eyes to the clicked image
      await sendMessageToTab(tab.id, {
        action: 'addEyesToImage',
        imageUrl: info.srcUrl
      });
      break;

    case CONTEXT_MENU_IDS.REMOVE_EYES:
      // Send message to content script to remove eyes from the clicked image
      await sendMessageToTab(tab.id, {
        action: 'removeEyesFromImage',
        imageUrl: info.srcUrl
      });
      break;

    case CONTEXT_MENU_IDS.TOGGLE_ALL:
      // Toggle all eyes on the page
      const settings = await getSettings();
      const newEnabled = !settings.enabled;
      await saveSettings({ ...settings, enabled: newEnabled });

      // Notify content script of the change
      await sendMessageToTab(tab.id, {
        action: 'toggleAllEyes',
        enabled: newEnabled
      });
      break;
  }
});

// ============================================================================
// Message Passing
// ============================================================================

/**
 * Send a message to a specific tab's content script
 * @param {number} tabId - Tab ID to send message to
 * @param {Object} message - Message object
 * @returns {Promise<any>} Response from content script
 */
async function sendMessageToTab(tabId, message) {
  try {
    const response = await chrome.tabs.sendMessage(tabId, message);
    return response;
  } catch (error) {
    console.error('[Googly Eyes] Error sending message to tab:', error);
    return null;
  }
}

/**
 * Broadcast a message to all tabs
 * @param {Object} message - Message object
 */
async function broadcastMessage(message) {
  try {
    const tabs = await chrome.tabs.query({});

    for (const tab of tabs) {
      if (tab.id) {
        await sendMessageToTab(tab.id, message).catch(() => {
          // Ignore errors for tabs that don't have our content script
        });
      }
    }
  } catch (error) {
    console.error('[Googly Eyes] Error broadcasting message:', error);
  }
}

/**
 * Handle messages from content scripts and popup
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[Googly Eyes] Message received:', message, 'from:', sender);

  // Handle async responses
  const handleMessage = async () => {
    switch (message.action) {
      case 'getSettings':
        return await getSettings();

      case 'saveSettings':
        await saveSettings(message.settings);
        // Broadcast settings change to all tabs
        await broadcastMessage({
          action: 'settingsChanged',
          settings: message.settings
        });
        return { success: true };

      case 'getImageCount':
        // Request image count from the active tab
        if (sender.tab?.id) {
          return await sendMessageToTab(sender.tab.id, { action: 'countImages' });
        }
        return { count: 0 };

      case 'addEyesToAllImages':
        // Send request to active tab to add eyes to all images
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (activeTab?.id) {
          return await sendMessageToTab(activeTab.id, { action: 'addEyesToAll' });
        }
        return { success: false };

      case 'removeAllEyes':
        // Send request to active tab to remove all eyes
        const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (currentTab?.id) {
          return await sendMessageToTab(currentTab.id, { action: 'removeAllEyes' });
        }
        return { success: false };

      default:
        console.warn('[Googly Eyes] Unknown message action:', message.action);
        return null;
    }
  };

  // Execute async handler and send response
  handleMessage()
    .then(sendResponse)
    .catch((error) => {
      console.error('[Googly Eyes] Error handling message:', error);
      sendResponse({ error: error.message });
    });

  // Return true to indicate we'll send response asynchronously
  return true;
});

// ============================================================================
// Storage Change Listener
// ============================================================================

/**
 * Listen for storage changes and broadcast to all tabs
 */
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'sync' && changes.settings) {
    console.log('[Googly Eyes] Settings changed:', changes.settings.newValue);

    // Broadcast the change to all tabs
    broadcastMessage({
      action: 'settingsChanged',
      settings: changes.settings.newValue
    });
  }
});

console.log('[Googly Eyes] Background service worker loaded');
