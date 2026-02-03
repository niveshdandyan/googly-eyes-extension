/**
 * Googly Eyes Extension - Settings API
 *
 * Provides a clean API for managing extension settings across
 * the popup, content scripts, and background service worker.
 */

// ============================================================================
// Default Settings
// ============================================================================

/**
 * Default settings object with all configurable options
 * @type {Object}
 */
const DEFAULT_SETTINGS = {
  // Master enable/disable toggle
  enabled: true,

  // Eye appearance style: 'classic', 'cartoon', 'realistic', 'crazy'
  eyeStyle: 'classic',

  // Multiplier for eye size relative to detected face/image size
  sizeMultiplier: 1.0,

  // When true, disables all fun features (for "professional" use)
  seriousMode: false,

  // Enable/disable sound effects on eye interactions
  soundsEnabled: false,

  // Speed of eye blinking animation (0.5 = half speed, 2.0 = double speed)
  blinkSpeed: 1.0,

  // Speed of eye movement following cursor (0.5 = slower, 2.0 = faster)
  movementSpeed: 1.0
};

// ============================================================================
// Settings API
// ============================================================================

/**
 * Settings manager for the Googly Eyes extension
 * @namespace GooglySettings
 */
const GooglySettings = {
  /**
   * Cache for current settings to reduce storage reads
   * @private
   */
  _cache: null,

  /**
   * Array of callbacks to notify on settings changes
   * @private
   */
  _changeListeners: [],

  /**
   * Get current settings from chrome.storage.sync
   * Returns cached settings if available, otherwise fetches from storage
   *
   * @returns {Promise<Object>} Current settings merged with defaults
   */
  async getSettings() {
    try {
      // Return cached settings if available
      if (this._cache !== null) {
        return { ...this._cache };
      }

      // Fetch from storage
      const result = await chrome.storage.sync.get('settings');

      // Merge with defaults to ensure all keys exist
      const settings = { ...DEFAULT_SETTINGS, ...result.settings };

      // Cache the result
      this._cache = settings;

      return { ...settings };
    } catch (error) {
      console.error('[Googly Settings] Error getting settings:', error);
      return { ...DEFAULT_SETTINGS };
    }
  },

  /**
   * Save settings to chrome.storage.sync
   * Automatically merges with existing settings
   *
   * @param {Object} newSettings - Partial or complete settings object to save
   * @returns {Promise<boolean>} True if save was successful
   */
  async saveSettings(newSettings) {
    try {
      // Get current settings to merge
      const currentSettings = await this.getSettings();

      // Merge new settings with current
      const mergedSettings = { ...currentSettings, ...newSettings };

      // Save to storage
      await chrome.storage.sync.set({ settings: mergedSettings });

      // Update cache
      this._cache = mergedSettings;

      console.log('[Googly Settings] Settings saved:', mergedSettings);
      return true;
    } catch (error) {
      console.error('[Googly Settings] Error saving settings:', error);
      return false;
    }
  },

  /**
   * Register a callback to be notified when settings change
   * Callback receives the new settings object
   *
   * @param {Function} callback - Function to call on settings change
   * @returns {Function} Unsubscribe function to remove the listener
   */
  onSettingsChange(callback) {
    if (typeof callback !== 'function') {
      console.error('[Googly Settings] onSettingsChange requires a function');
      return () => {};
    }

    this._changeListeners.push(callback);

    // Return unsubscribe function
    return () => {
      const index = this._changeListeners.indexOf(callback);
      if (index > -1) {
        this._changeListeners.splice(index, 1);
      }
    };
  },

  /**
   * Notify all registered listeners of a settings change
   * @private
   * @param {Object} settings - New settings object
   */
  _notifyListeners(settings) {
    for (const callback of this._changeListeners) {
      try {
        callback(settings);
      } catch (error) {
        console.error('[Googly Settings] Error in settings change listener:', error);
      }
    }
  },

  /**
   * Reset all settings to defaults
   * @returns {Promise<boolean>} True if reset was successful
   */
  async resetToDefaults() {
    try {
      await chrome.storage.sync.set({ settings: DEFAULT_SETTINGS });
      this._cache = { ...DEFAULT_SETTINGS };
      this._notifyListeners(this._cache);
      console.log('[Googly Settings] Settings reset to defaults');
      return true;
    } catch (error) {
      console.error('[Googly Settings] Error resetting settings:', error);
      return false;
    }
  },

  /**
   * Get a single setting value
   *
   * @param {string} key - Setting key to retrieve
   * @returns {Promise<any>} The setting value or undefined
   */
  async getSetting(key) {
    const settings = await this.getSettings();
    return settings[key];
  },

  /**
   * Set a single setting value
   *
   * @param {string} key - Setting key to update
   * @param {any} value - New value for the setting
   * @returns {Promise<boolean>} True if save was successful
   */
  async setSetting(key, value) {
    return await this.saveSettings({ [key]: value });
  },

  /**
   * Check if extension is currently enabled
   * Convenience method for the most common check
   *
   * @returns {Promise<boolean>} True if extension is enabled
   */
  async isEnabled() {
    return await this.getSetting('enabled');
  },

  /**
   * Toggle the enabled state
   * @returns {Promise<boolean>} New enabled state
   */
  async toggleEnabled() {
    const currentEnabled = await this.isEnabled();
    await this.setSetting('enabled', !currentEnabled);
    return !currentEnabled;
  },

  /**
   * Initialize the settings module
   * Sets up storage change listener
   */
  init() {
    // Listen for storage changes (from other contexts like popup or other tabs)
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'sync' && changes.settings) {
        const newSettings = changes.settings.newValue;

        // Update cache
        this._cache = { ...DEFAULT_SETTINGS, ...newSettings };

        // Notify listeners
        this._notifyListeners(this._cache);

        console.log('[Googly Settings] Settings updated from storage:', this._cache);
      }
    });

    console.log('[Googly Settings] Settings module initialized');
  }
};

// Initialize the settings module when this script loads
GooglySettings.init();

// Export for use in other modules
// In content scripts, this will be available as a global
if (typeof window !== 'undefined') {
  window.GooglySettings = GooglySettings;
  window.DEFAULT_SETTINGS = DEFAULT_SETTINGS;
}
