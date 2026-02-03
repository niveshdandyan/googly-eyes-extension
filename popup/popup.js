/**
 * Googly Eyes Extension - Popup Script
 * Handles all popup UI interactions and settings management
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
    stats: {
      imagesWithEyes: 0,
      totalBlinks: 0
    }
  };

  // DOM Elements
  const elements = {
    mainToggle: null,
    eyeStyle: null,
    eyeSize: null,
    sizeValue: null,
    sizeFill: null,
    seriousMode: null,
    enableSounds: null,
    imagesCount: null,
    blinksCount: null,
    helpLink: null,
    aboutLink: null,
    popupContainer: null
  };

  // Current settings state
  let currentSettings = { ...DEFAULT_SETTINGS };

  /**
   * Initialize the popup
   */
  async function init() {
    cacheElements();
    await loadSettings();
    bindEvents();
    updateUI();
    startStatsPolling();
  }

  /**
   * Cache DOM element references
   */
  function cacheElements() {
    elements.mainToggle = document.getElementById('main-toggle');
    elements.eyeStyle = document.getElementById('eye-style');
    elements.eyeSize = document.getElementById('eye-size');
    elements.sizeValue = document.getElementById('size-value');
    elements.sizeFill = document.getElementById('size-fill');
    elements.seriousMode = document.getElementById('serious-mode');
    elements.enableSounds = document.getElementById('enable-sounds');
    elements.imagesCount = document.getElementById('images-count');
    elements.blinksCount = document.getElementById('blinks-count');
    elements.helpLink = document.getElementById('help-link');
    elements.aboutLink = document.getElementById('about-link');
    elements.popupContainer = document.querySelector('.popup-container');
  }

  /**
   * Load settings from storage
   */
  async function loadSettings() {
    try {
      // Check if chrome.storage is available (running as extension)
      if (typeof chrome !== 'undefined' && chrome.storage) {
        const result = await chrome.storage.sync.get('googlyEyesSettings');
        if (result.googlyEyesSettings) {
          currentSettings = { ...DEFAULT_SETTINGS, ...result.googlyEyesSettings };
        }
      } else {
        // Fallback to localStorage for development/testing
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

      // Notify content scripts of settings change
      sendMessageToContentScript({ type: 'SETTINGS_UPDATED', settings: currentSettings });
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  }

  /**
   * Send message to content script
   */
  function sendMessageToContentScript(message) {
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          chrome.tabs.sendMessage(tabs[0].id, message).catch(() => {
            // Content script might not be loaded on this page
          });
        }
      });
    }
  }

  /**
   * Update UI to reflect current settings
   */
  function updateUI() {
    // Main toggle
    elements.mainToggle.checked = currentSettings.enabled;
    updateDisabledState();

    // Eye style
    elements.eyeStyle.value = currentSettings.eyeStyle;

    // Eye size
    elements.eyeSize.value = currentSettings.eyeSize;
    updateSizeDisplay();

    // Checkboxes
    elements.seriousMode.checked = currentSettings.seriousMode;
    elements.enableSounds.checked = currentSettings.enableSounds;

    // Stats
    updateStats();
  }

  /**
   * Update the size display and slider fill
   */
  function updateSizeDisplay() {
    const value = elements.eyeSize.value;
    elements.sizeValue.textContent = `${value}%`;

    // Calculate fill percentage (50-200 range mapped to 0-100%)
    const fillPercent = ((value - 50) / 150) * 100;
    elements.sizeFill.style.width = `${fillPercent}%`;
  }

  /**
   * Update stats display
   */
  function updateStats() {
    // Animate number changes
    animateNumber(elements.imagesCount, currentSettings.stats.imagesWithEyes);
    animateNumber(elements.blinksCount, currentSettings.stats.totalBlinks);
  }

  /**
   * Animate a number change
   */
  function animateNumber(element, targetValue) {
    const currentValue = parseInt(element.textContent) || 0;
    if (currentValue === targetValue) return;

    const duration = 300;
    const startTime = performance.now();

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Easing function
      const easeOutQuad = 1 - (1 - progress) * (1 - progress);
      const value = Math.round(currentValue + (targetValue - currentValue) * easeOutQuad);

      element.textContent = value.toLocaleString();

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  }

  /**
   * Update disabled state of settings
   */
  function updateDisabledState() {
    if (currentSettings.enabled) {
      elements.popupContainer.classList.remove('disabled');
    } else {
      elements.popupContainer.classList.add('disabled');
    }
  }

  /**
   * Bind event listeners
   */
  function bindEvents() {
    // Main toggle
    elements.mainToggle.addEventListener('change', handleToggleChange);

    // Eye style
    elements.eyeStyle.addEventListener('change', handleStyleChange);

    // Eye size
    elements.eyeSize.addEventListener('input', handleSizeInput);
    elements.eyeSize.addEventListener('change', handleSizeChange);

    // Checkboxes
    elements.seriousMode.addEventListener('change', handleSeriousModeChange);
    elements.enableSounds.addEventListener('change', handleSoundsChange);

    // Footer links
    elements.helpLink.addEventListener('click', handleHelpClick);
    elements.aboutLink.addEventListener('click', handleAboutClick);

    // Keyboard accessibility
    document.addEventListener('keydown', handleKeyDown);
  }

  /**
   * Handle main toggle change
   */
  function handleToggleChange(e) {
    currentSettings.enabled = e.target.checked;
    updateDisabledState();
    saveSettings();

    // Send toggle message to content script
    sendMessageToContentScript({
      type: currentSettings.enabled ? 'ENABLE' : 'DISABLE'
    });
  }

  /**
   * Handle eye style change
   */
  function handleStyleChange(e) {
    currentSettings.eyeStyle = e.target.value;
    saveSettings();
  }

  /**
   * Handle size slider input (real-time update)
   */
  function handleSizeInput(e) {
    updateSizeDisplay();
  }

  /**
   * Handle size slider change (save on release)
   */
  function handleSizeChange(e) {
    currentSettings.eyeSize = parseInt(e.target.value);
    saveSettings();
  }

  /**
   * Handle serious mode change
   */
  function handleSeriousModeChange(e) {
    currentSettings.seriousMode = e.target.checked;
    saveSettings();
  }

  /**
   * Handle sounds toggle change
   */
  function handleSoundsChange(e) {
    currentSettings.enableSounds = e.target.checked;
    saveSettings();
  }

  /**
   * Handle help link click
   */
  function handleHelpClick(e) {
    e.preventDefault();
    // Open help page or show tooltip
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.create({ url: 'help.html' });
    } else {
      alert('Help: Move your mouse over images to make the eyes follow!');
    }
  }

  /**
   * Handle about link click
   */
  function handleAboutClick(e) {
    e.preventDefault();
    // Open about page or show info
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.create({ url: 'about.html' });
    } else {
      alert('Googly Eyes v1.0\nMade with fun by the Googly Eyes Team');
    }
  }

  /**
   * Handle keyboard navigation
   */
  function handleKeyDown(e) {
    // Escape to close popup
    if (e.key === 'Escape') {
      window.close();
    }

    // Quick toggle with spacebar when focus is on toggle
    if (e.key === ' ' && document.activeElement === elements.mainToggle) {
      e.preventDefault();
      elements.mainToggle.checked = !elements.mainToggle.checked;
      handleToggleChange({ target: elements.mainToggle });
    }
  }

  /**
   * Poll for stats updates from content script
   */
  function startStatsPolling() {
    // Request stats from content script
    function requestStats() {
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        chrome.runtime.sendMessage({ type: 'GET_STATS' }, (response) => {
          if (response && response.stats) {
            currentSettings.stats = response.stats;
            updateStats();
          }
        });
      }
    }

    // Poll every 2 seconds while popup is open
    requestStats();
    setInterval(requestStats, 2000);
  }

  /**
   * Listen for messages from background/content scripts
   */
  if (typeof chrome !== 'undefined' && chrome.runtime) {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.type === 'STATS_UPDATED') {
        currentSettings.stats = message.stats;
        updateStats();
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
