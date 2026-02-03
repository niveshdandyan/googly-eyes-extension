/**
 * Googly Eyes Extension - Content Script
 * Main content script that integrates all modules and manages eyes on web pages
 */

(function() {
  'use strict';

  // ============================================================================
  // Constants
  // ============================================================================
  const MIN_IMAGE_WIDTH = 50;
  const MIN_IMAGE_HEIGHT = 50;

  // ============================================================================
  // State
  // ============================================================================
  const imageRegistry = new Map();
  let extensionEnabled = true;
  let currentSettings = null;

  // ============================================================================
  // Initialization
  // ============================================================================

  async function init() {
    console.log('[Googly Eyes] Content script initializing...');

    // Load initial settings
    try {
      currentSettings = await window.GooglySettings.getSettings();
      extensionEnabled = currentSettings.enabled;
      console.log('[Googly Eyes] Initial settings loaded:', currentSettings);
    } catch (error) {
      console.error('[Googly Eyes] Error loading settings:', error);
      currentSettings = window.DEFAULT_SETTINGS;
    }

    // Set up settings change listener
    window.GooglySettings.onSettingsChange((newSettings) => {
      console.log('[Googly Eyes] Settings changed:', newSettings);
      currentSettings = newSettings;

      if (extensionEnabled !== newSettings.enabled) {
        extensionEnabled = newSettings.enabled;
        handleEnableToggle(extensionEnabled);
      }

      // Handle serious mode changes
      if (newSettings.seriousMode !== undefined) {
        document.querySelectorAll('.googly-eye-container').forEach(container => {
          window.GooglyAnimation.setSeriousMode(container, newSettings.seriousMode);
        });
      }
    });

    // Initialize physics
    window.GooglyPhysics.initCursorTracking();

    // Initial image scan
    scanForImages();

    // Set up mutation observer for dynamic content
    setupMutationObserver();

    // Set up message listener
    setupMessageListener();

    // Set up scroll/resize handler to update eye positions
    setupPositionUpdater();

    console.log('[Googly Eyes] Content script initialized');
  }

  // ============================================================================
  // Image Detection
  // ============================================================================

  function scanForImages() {
    const images = document.querySelectorAll('img');
    console.log(`[Googly Eyes] Found ${images.length} images on page`);

    images.forEach(img => {
      registerImage(img);
    });
  }

  function registerImage(img) {
    if (imageRegistry.has(img)) return;
    if (!meetsMinimumSize(img)) return;

    const entry = {
      id: window.GooglyUtils.generateUniqueId('img'),
      element: img,
      src: img.src,
      hasEyes: false,
      eyesContainer: null,
      addedAt: Date.now()
    };

    imageRegistry.set(img, entry);

    if (!window.GooglyUtils.isImageLoaded(img)) {
      img.addEventListener('load', () => handleImageLoad(img), { once: true });
    } else {
      handleImageLoad(img);
    }
  }

  function handleImageLoad(img) {
    const entry = imageRegistry.get(img);
    if (!entry) return;

    if (!meetsMinimumSize(img)) {
      imageRegistry.delete(img);
      return;
    }

    const dims = window.GooglyUtils.getImageDimensions(img);
    entry.width = dims.width;
    entry.height = dims.height;

    if (extensionEnabled && !entry.hasEyes) {
      addEyesToImage(img);
    }
  }

  function meetsMinimumSize(img) {
    const dims = window.GooglyUtils.getImageDimensions(img);
    if (dims.isLoaded) {
      return dims.width >= MIN_IMAGE_WIDTH && dims.height >= MIN_IMAGE_HEIGHT;
    }
    return true;
  }

  // ============================================================================
  // Eye Management
  // ============================================================================

  function addEyesToImage(img) {
    if (!extensionEnabled) return false;

    const entry = imageRegistry.get(img);
    if (!entry || entry.hasEyes) return false;

    // Check if image is still visible and large enough
    if (!window.GooglyUtils.isImageVisible(img)) return false;
    if (window.GooglyScaler.isImageTooSmall(img.offsetWidth, img.offsetHeight)) return false;

    // Create eyes
    const eyeContainer = window.GooglyRenderer.createEyePair(img);
    if (!eyeContainer) return false;

    // Add to DOM
    document.body.appendChild(eyeContainer);

    // Start blinking
    window.GooglyAnimation.startBlinking(eyeContainer);

    // Apply serious mode if enabled
    if (currentSettings && currentSettings.seriousMode) {
      window.GooglyAnimation.setSeriousMode(eyeContainer, true);
    }

    // Update registry
    entry.hasEyes = true;
    entry.eyesContainer = eyeContainer;

    console.log(`[Googly Eyes] Added eyes to image: ${img.src.substring(0, 50)}...`);
    return true;
  }

  function removeEyesFromImage(img) {
    const entry = imageRegistry.get(img);
    if (!entry || !entry.hasEyes) return false;

    if (entry.eyesContainer) {
      window.GooglyAnimation.stopBlinking(entry.eyesContainer);
      window.GooglyRenderer.removeEyePair(entry.eyesContainer);
      entry.eyesContainer = null;
    }

    entry.hasEyes = false;
    return true;
  }

  function addEyesToAllImages() {
    let count = 0;
    imageRegistry.forEach((entry, img) => {
      if (!entry.hasEyes && window.GooglyUtils.isImageLoaded(img)) {
        if (addEyesToImage(img)) count++;
      }
    });
    return count;
  }

  function removeAllEyes() {
    let count = 0;
    imageRegistry.forEach((entry, img) => {
      if (entry.hasEyes) {
        if (removeEyesFromImage(img)) count++;
      }
    });
    return count;
  }

  function handleEnableToggle(enabled) {
    if (enabled) {
      console.log('[Googly Eyes] Extension enabled');
      window.GooglyPhysics.initCursorTracking();
      addEyesToAllImages();
      document.querySelectorAll('.googly-eye-container').forEach(c => c.style.display = '');
    } else {
      console.log('[Googly Eyes] Extension disabled');
      document.querySelectorAll('.googly-eye-container').forEach(c => c.style.display = 'none');
    }
  }

  // ============================================================================
  // Position Updates
  // ============================================================================

  function setupPositionUpdater() {
    const updatePositions = window.GooglyUtils.throttle(() => {
      imageRegistry.forEach((entry, img) => {
        if (entry.hasEyes && entry.eyesContainer) {
          const rect = img.getBoundingClientRect();
          window.GooglyRenderer.updateEyePositions(entry.eyesContainer, rect);
        }
      });
    }, 100);

    window.addEventListener('scroll', updatePositions, { passive: true });
    window.addEventListener('resize', updatePositions, { passive: true });
  }

  // ============================================================================
  // MutationObserver
  // ============================================================================

  function setupMutationObserver() {
    const observer = new MutationObserver(
      window.GooglyUtils.debounce((mutations) => {
        handleMutations(mutations);
      }, 100)
    );

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src', 'srcset', 'data-src']
    });
  }

  function handleMutations(mutations) {
    const newImages = new Set();

    mutations.forEach(mutation => {
      if (mutation.type === 'childList') {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.tagName === 'IMG') newImages.add(node);
            if (node.querySelectorAll) {
              node.querySelectorAll('img').forEach(img => newImages.add(img));
            }
          }
        });

        // Handle removed images
        mutation.removedNodes.forEach(node => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.tagName === 'IMG') {
              removeEyesFromImage(node);
              imageRegistry.delete(node);
            }
            if (node.querySelectorAll) {
              node.querySelectorAll('img').forEach(img => {
                removeEyesFromImage(img);
                imageRegistry.delete(img);
              });
            }
          }
        });
      }

      if (mutation.type === 'attributes' && mutation.target.tagName === 'IMG') {
        const img = mutation.target;
        const entry = imageRegistry.get(img);
        if (entry && img.src !== entry.src) {
          entry.src = img.src;
          removeEyesFromImage(img);
          handleImageLoad(img);
        } else if (!entry) {
          newImages.add(img);
        }
      }
    });

    newImages.forEach(img => registerImage(img));
  }

  // ============================================================================
  // Message Handling
  // ============================================================================

  function setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      console.log('[Googly Eyes] Message received:', message);

      switch (message.action) {
        case 'addEyesToImage':
          const imgToAdd = findImageByUrl(message.imageUrl);
          sendResponse({ success: imgToAdd ? addEyesToImage(imgToAdd) : false });
          break;

        case 'removeEyesFromImage':
          const imgToRemove = findImageByUrl(message.imageUrl);
          sendResponse({ success: imgToRemove ? removeEyesFromImage(imgToRemove) : false });
          break;

        case 'toggleAllEyes':
          extensionEnabled = message.enabled;
          handleEnableToggle(message.enabled);
          sendResponse({ success: true });
          break;

        case 'addEyesToAll':
          sendResponse({ success: true, count: addEyesToAllImages() });
          break;

        case 'removeAllEyes':
          sendResponse({ success: true, count: removeAllEyes() });
          break;

        case 'countImages':
          sendResponse({ count: imageRegistry.size });
          break;

        case 'settingsChanged':
          currentSettings = message.settings;
          if (extensionEnabled !== message.settings.enabled) {
            extensionEnabled = message.settings.enabled;
            handleEnableToggle(extensionEnabled);
          }
          sendResponse({ success: true });
          break;

        default:
          sendResponse({ error: 'Unknown action' });
      }

      return true;
    });
  }

  function findImageByUrl(url) {
    for (const [img, entry] of imageRegistry) {
      if (img.src === url || entry.src === url) return img;
    }
    return null;
  }

  // ============================================================================
  // Initialize
  // ============================================================================

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
