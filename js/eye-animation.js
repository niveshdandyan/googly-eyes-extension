/**
 * Eye Animation - Blinking and other eye animations
 * Part of the Googly Eyes Browser Extension
 */

(function() {
  'use strict';

  // Store blink intervals per eye pair
  const blinkIntervals = new WeakMap();

  // Constants
  const MIN_BLINK_INTERVAL = 2000; // 2 seconds
  const MAX_BLINK_INTERVAL = 8000; // 8 seconds
  const BLINK_DURATION = 150; // 150ms total blink
  const WINK_CHANCE = 0.05; // 5% chance of single-eye wink

  /**
   * Gets random interval between min and max
   * @returns {number} Random interval in milliseconds
   */
  function getRandomBlinkInterval() {
    return MIN_BLINK_INTERVAL + Math.random() * (MAX_BLINK_INTERVAL - MIN_BLINK_INTERVAL);
  }

  /**
   * Performs a single blink animation on an eye
   * @param {HTMLElement} eye - The eye element to blink
   * @returns {Promise} Resolves when blink is complete
   */
  function blinkEye(eye) {
    return new Promise(resolve => {
      eye.classList.add('googly-eye--blinking');

      // Remove class after animation completes
      setTimeout(() => {
        eye.classList.remove('googly-eye--blinking');
        resolve();
      }, BLINK_DURATION);
    });
  }

  /**
   * Performs a blink on an eye pair (synchronized)
   * @param {HTMLElement} eyePair - Container with both eyes
   */
  function performBlink(eyePair) {
    const leftEye = eyePair.querySelector('.googly-eye--left');
    const rightEye = eyePair.querySelector('.googly-eye--right');

    if (!leftEye || !rightEye) return;

    // 5% chance of wink (only one eye blinks)
    const isWink = Math.random() < WINK_CHANCE;

    if (isWink) {
      // Random eye winks
      const winkingEye = Math.random() < 0.5 ? leftEye : rightEye;
      blinkEye(winkingEye);
    } else {
      // Both eyes blink together
      blinkEye(leftEye);
      blinkEye(rightEye);
    }
  }

  /**
   * Schedules the next blink with random delay
   * @param {HTMLElement} eyePair - Container with both eyes
   */
  function scheduleNextBlink(eyePair) {
    const state = blinkIntervals.get(eyePair);
    if (!state || !state.active) return;

    const delay = getRandomBlinkInterval();

    state.timeoutId = setTimeout(() => {
      if (state.active) {
        performBlink(eyePair);
        scheduleNextBlink(eyePair);
      }
    }, delay);
  }

  /**
   * Starts random blinking for an eye pair
   * @param {HTMLElement} eyePair - Container with both eyes
   */
  function startBlinking(eyePair) {
    if (!eyePair) return;

    // Check if already blinking
    if (blinkIntervals.has(eyePair)) {
      const existing = blinkIntervals.get(eyePair);
      if (existing.active) return;
    }

    // Create state
    const state = {
      active: true,
      timeoutId: null
    };

    blinkIntervals.set(eyePair, state);

    // Start with initial random delay
    scheduleNextBlink(eyePair);
  }

  /**
   * Stops blinking for an eye pair
   * @param {HTMLElement} eyePair - Container with both eyes
   */
  function stopBlinking(eyePair) {
    if (!eyePair) return;

    const state = blinkIntervals.get(eyePair);
    if (!state) return;

    state.active = false;

    if (state.timeoutId) {
      clearTimeout(state.timeoutId);
      state.timeoutId = null;
    }

    blinkIntervals.delete(eyePair);

    // Remove any active blink classes
    const eyes = eyePair.querySelectorAll('.googly-eye');
    eyes.forEach(eye => {
      eye.classList.remove('googly-eye--blinking');
    });
  }

  /**
   * Triggers an immediate blink (useful for events)
   * @param {HTMLElement} eyePair - Container with both eyes
   */
  function triggerBlink(eyePair) {
    if (!eyePair) return;
    performBlink(eyePair);
  }

  /**
   * Sets the eye pair to "serious mode" (squinted look)
   * @param {HTMLElement} eyePair - Container with both eyes
   * @param {boolean} serious - Whether to enable serious mode
   */
  function setSeriousMode(eyePair, serious = true) {
    if (!eyePair) return;

    const eyes = eyePair.querySelectorAll('.googly-eye');
    eyes.forEach(eye => {
      if (serious) {
        eye.classList.add('googly-eye--serious');
      } else {
        eye.classList.remove('googly-eye--serious');
      }
    });
  }

  /**
   * Performs a surprised animation (eyes go wide)
   * @param {HTMLElement} eyePair - Container with both eyes
   * @param {number} duration - Duration in ms (default 500)
   */
  function triggerSurprise(eyePair, duration = 500) {
    if (!eyePair) return;

    const eyes = eyePair.querySelectorAll('.googly-eye');
    eyes.forEach(eye => {
      eye.classList.add('googly-eye--surprised');
    });

    setTimeout(() => {
      eyes.forEach(eye => {
        eye.classList.remove('googly-eye--surprised');
      });
    }, duration);
  }

  // Export for content scripts
  if (typeof window !== 'undefined') {
    window.GooglyAnimation = {
      startBlinking,
      stopBlinking,
      triggerBlink,
      setSeriousMode,
      triggerSurprise
    };
  }
})();
