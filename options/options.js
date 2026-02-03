/**
 * Googly Eyes Extension - Options Page Script
 * Full settings management with import/export functionality
 */

(function() {
  'use strict';

  // Default settings
  const DEFAULT_SETTINGS = {
    enabled: true,
    eyeStyle: 'classic',
    eyeSize: 100,
    seriousMode: false,
    enableSounds: false,
    blinkSpeed: 3,
    movementSpeed: 3,
    physicsEnabled: true,
    whitelist: [],
    blacklist: [],
    stats: {
      imagesWithEyes: 0,
      totalBlinks: 0
    }
  };

  // Speed labels mapping
  const SPEED_LABELS = {
    1: 'Very Slow',
    2: 'Slow',
    3: 'Normal',
    4: 'Fast',
    5: 'Very Fast'
  };

  // DOM Elements
  const elements = {};

  // Current settings state
  let currentSettings = { ...DEFAULT_SETTINGS };

  /**
   * Initialize the options page
   */
  async function init() {
    cacheElements();
    await loadSettings();
    bindEvents();
    updateUI();
  }

  /**
   * Cache DOM element references
   */
  function cacheElements() {
    // Basic settings
    elements.mainToggle = document.getElementById('main-toggle');
    elements.eyeStyle = document.getElementById('eye-style');
    elements.eyeSize = document.getElementById('eye-size');
    elements.sizeValue = document.getElementById('size-value');
    elements.seriousMode = document.getElementById('serious-mode');
    elements.enableSounds = document.getElementById('enable-sounds');

    // Advanced settings
    elements.blinkSpeed = document.getElementById('blink-speed');
    elements.blinkValue = document.getElementById('blink-value');
    elements.movementSpeed = document.getElementById('movement-speed');
    elements.movementValue = document.getElementById('movement-value');
    elements.physicsEnabled = document.getElementById('physics-enabled');

    // Site management
    elements.whitelist = document.getElementById('whitelist');
    elements.blacklist = document.getElementById('blacklist');

    // Actions
    elements.resetBtn = document.getElementById('reset-btn');
    elements.exportBtn = document.getElementById('export-btn');
    elements.importInput = document.getElementById('import-input');

    // Footer links
    elements.privacyLink = document.getElementById('privacy-link');
    elements.supportLink = document.getElementById('support-link');
    elements.githubLink = document.getElementById('github-link');

    // Toast
    elements.toast = document.getElementById('toast');
    elements.toastMessage = elements.toast.querySelector('.toast-message');
  }

  /**
   * Load settings from storage
   */
  async function loadSettings() {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        const result = await chrome.storage.sync.get('googlyEyesSettings');
        if (result.googlyEyesSettings) {
          currentSettings = { ...DEFAULT_SETTINGS, ...result.googlyEyesSettings };
        }
      } else {
        const stored = localStorage.getItem('googlyEyesSettings');
        if (stored) {
          currentSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
        }
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      currentSettings = { ...DEFAULT_SETTINGS };
    }
  }

  /**
   * Save settings to storage
   */
  async function saveSettings() {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        await chrome.storage.sync.set({ googlyEyesSettings: currentSettings });
      } else {
        localStorage.setItem('googlyEyesSettings', JSON.stringify(currentSettings));
      }

      // Notify other parts of the extension
      sendMessage({ type: 'SETTINGS_UPDATED', settings: currentSettings });

      showToast('Settings saved', 'success');
    } catch (error) {
      console.error('Error saving settings:', error);
      showToast('Error saving settings', 'error');
    }
  }

  /**
   * Send message to extension runtime
   */
  function sendMessage(message) {
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage(message).catch(() => {});
    }
  }

  /**
   * Update UI to reflect current settings
   */
  function updateUI() {
    // Basic settings
    elements.mainToggle.checked = currentSettings.enabled;
    elements.eyeStyle.value = currentSettings.eyeStyle;
    elements.eyeSize.value = currentSettings.eyeSize;
    elements.sizeValue.textContent = `${currentSettings.eyeSize}%`;
    elements.seriousMode.checked = currentSettings.seriousMode;
    elements.enableSounds.checked = currentSettings.enableSounds;

    // Advanced settings
    elements.blinkSpeed.value = currentSettings.blinkSpeed;
    elements.blinkValue.textContent = SPEED_LABELS[currentSettings.blinkSpeed];
    elements.movementSpeed.value = currentSettings.movementSpeed;
    elements.movementValue.textContent = SPEED_LABELS[currentSettings.movementSpeed];
    elements.physicsEnabled.checked = currentSettings.physicsEnabled;

    // Site management
    elements.whitelist.value = currentSettings.whitelist.join(', ');
    elements.blacklist.value = currentSettings.blacklist.join(', ');
  }

  /**
   * Bind event listeners
   */
  function bindEvents() {
    // Basic settings
    elements.mainToggle.addEventListener('change', () => {
      currentSettings.enabled = elements.mainToggle.checked;
      saveSettings();
    });

    elements.eyeStyle.addEventListener('change', () => {
      currentSettings.eyeStyle = elements.eyeStyle.value;
      saveSettings();
    });

    elements.eyeSize.addEventListener('input', () => {
      elements.sizeValue.textContent = `${elements.eyeSize.value}%`;
    });

    elements.eyeSize.addEventListener('change', () => {
      currentSettings.eyeSize = parseInt(elements.eyeSize.value);
      saveSettings();
    });

    elements.seriousMode.addEventListener('change', () => {
      currentSettings.seriousMode = elements.seriousMode.checked;
      saveSettings();
    });

    elements.enableSounds.addEventListener('change', () => {
      currentSettings.enableSounds = elements.enableSounds.checked;
      saveSettings();
    });

    // Advanced settings
    elements.blinkSpeed.addEventListener('input', () => {
      elements.blinkValue.textContent = SPEED_LABELS[elements.blinkSpeed.value];
    });

    elements.blinkSpeed.addEventListener('change', () => {
      currentSettings.blinkSpeed = parseInt(elements.blinkSpeed.value);
      saveSettings();
    });

    elements.movementSpeed.addEventListener('input', () => {
      elements.movementValue.textContent = SPEED_LABELS[elements.movementSpeed.value];
    });

    elements.movementSpeed.addEventListener('change', () => {
      currentSettings.movementSpeed = parseInt(elements.movementSpeed.value);
      saveSettings();
    });

    elements.physicsEnabled.addEventListener('change', () => {
      currentSettings.physicsEnabled = elements.physicsEnabled.checked;
      saveSettings();
    });

    // Site management with debounce
    let whitelistTimeout;
    elements.whitelist.addEventListener('input', () => {
      clearTimeout(whitelistTimeout);
      whitelistTimeout = setTimeout(() => {
        currentSettings.whitelist = parseListInput(elements.whitelist.value);
        saveSettings();
      }, 500);
    });

    let blacklistTimeout;
    elements.blacklist.addEventListener('input', () => {
      clearTimeout(blacklistTimeout);
      blacklistTimeout = setTimeout(() => {
        currentSettings.blacklist = parseListInput(elements.blacklist.value);
        saveSettings();
      }, 500);
    });

    // Actions
    elements.resetBtn.addEventListener('click', handleReset);
    elements.exportBtn.addEventListener('click', handleExport);
    elements.importInput.addEventListener('change', handleImport);

    // Footer links
    elements.privacyLink.addEventListener('click', (e) => {
      e.preventDefault();
      openPage('privacy.html');
    });

    elements.supportLink.addEventListener('click', (e) => {
      e.preventDefault();
      openPage('https://github.com/googly-eyes/extension/issues');
    });

    elements.githubLink.addEventListener('click', (e) => {
      e.preventDefault();
      openPage('https://github.com/googly-eyes/extension');
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyDown);
  }

  /**
   * Parse comma-separated list input into array
   */
  function parseListInput(input) {
    if (!input.trim()) return [];
    return input
      .split(',')
      .map(item => item.trim().toLowerCase())
      .filter(item => item.length > 0)
      .filter(item => isValidDomain(item));
  }

  /**
   * Validate domain format
   */
  function isValidDomain(domain) {
    // Basic domain validation
    const domainRegex = /^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,}$/i;
    return domainRegex.test(domain);
  }

  /**
   * Handle reset to defaults
   */
  function handleReset() {
    if (confirm('Are you sure you want to reset all settings to defaults? This cannot be undone.')) {
      currentSettings = { ...DEFAULT_SETTINGS };
      updateUI();
      saveSettings();
      showToast('Settings reset to defaults', 'success');
    }
  }

  /**
   * Handle settings export
   */
  function handleExport() {
    const exportData = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      settings: {
        ...currentSettings,
        stats: undefined // Don't export stats
      }
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `googly-eyes-settings-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast('Settings exported successfully', 'success');
  }

  /**
   * Handle settings import
   */
  function handleImport(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const importData = JSON.parse(event.target.result);

        // Validate import data
        if (!importData.settings) {
          throw new Error('Invalid settings file');
        }

        // Merge with defaults to ensure all fields exist
        currentSettings = {
          ...DEFAULT_SETTINGS,
          ...importData.settings,
          stats: currentSettings.stats // Preserve current stats
        };

        updateUI();
        saveSettings();
        showToast('Settings imported successfully', 'success');
      } catch (error) {
        console.error('Import error:', error);
        showToast('Error importing settings: Invalid file format', 'error');
      }
    };

    reader.onerror = () => {
      showToast('Error reading file', 'error');
    };

    reader.readAsText(file);

    // Reset input so same file can be imported again
    e.target.value = '';
  }

  /**
   * Handle keyboard shortcuts
   */
  function handleKeyDown(e) {
    // Ctrl/Cmd + S to save (prevent default)
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      saveSettings();
    }

    // Ctrl/Cmd + R to reset
    if ((e.ctrlKey || e.metaKey) && e.key === 'r' && !e.shiftKey) {
      // Allow default browser refresh
    }
  }

  /**
   * Open a page in new tab
   */
  function openPage(url) {
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.create({ url });
    } else {
      window.open(url, '_blank');
    }
  }

  /**
   * Show toast notification
   */
  function showToast(message, type = 'success') {
    elements.toast.className = `toast ${type}`;
    elements.toastMessage.textContent = message;
    elements.toast.classList.add('show');

    setTimeout(() => {
      elements.toast.classList.remove('show');
    }, 3000);
  }

  /**
   * Listen for settings changes from other parts of extension
   */
  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.onChanged.addListener((changes, namespace) => {
      if (namespace === 'sync' && changes.googlyEyesSettings) {
        currentSettings = changes.googlyEyesSettings.newValue;
        updateUI();
      }
    });
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
