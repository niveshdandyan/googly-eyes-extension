/**
 * Eye Physics - Cursor tracking with smooth physics
 * Part of the Googly Eyes Browser Extension
 */

(function() {
  'use strict';

  // State management
  let isTracking = false;
  let animationFrameId = null;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let throttleTimeout = null;
  const THROTTLE_MS = 16; // ~60fps

  // Store eye states for inertia calculations
  const eyeStates = new WeakMap();

  /**
   * Gets or creates state for an eye element
   * @param {HTMLElement} eye - The eye element
   * @returns {Object} The eye state
   */
  function getEyeState(eye) {
    if (!eyeStates.has(eye)) {
      eyeStates.set(eye, {
        currentX: 0,
        currentY: 0,
        targetX: 0,
        targetY: 0,
        velocityX: 0,
        velocityY: 0
      });
    }
    return eyeStates.get(eye);
  }

  /**
   * Calculates pupil position with circular constraint
   * @param {HTMLElement} eye - The eye element
   * @param {number} mouseX - Global mouse X position
   * @param {number} mouseY - Global mouse Y position
   * @returns {Object} Target x, y offsets for pupil
   */
  function calculateTargetPosition(eye, mouseX, mouseY) {
    const rect = eye.getBoundingClientRect();
    const eyeCenterX = rect.left + rect.width / 2;
    const eyeCenterY = rect.top + rect.height / 2;

    // Calculate direction to mouse
    const deltaX = mouseX - eyeCenterX;
    const deltaY = mouseY - eyeCenterY;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    // Get eye and pupil sizes from CSS variables
    const eyeSize = parseFloat(getComputedStyle(eye).getPropertyValue('--eye-size')) || 20;
    const pupil = eye.querySelector('.googly-pupil');
    const pupilSize = pupil ? (parseFloat(getComputedStyle(pupil).getPropertyValue('--pupil-size')) || 8) : 8;

    // Maximum offset is eye radius minus pupil radius (with padding)
    const maxOffset = (eyeSize / 2) - (pupilSize / 2) - 2;

    // Normalize and scale
    if (distance === 0) {
      return { x: 0, y: 0 };
    }

    // Calculate how far to move based on distance (with falloff for far targets)
    const normalizedDistance = Math.min(distance / 100, 1);
    const offset = maxOffset * normalizedDistance;

    return {
      x: (deltaX / distance) * offset,
      y: (deltaY / distance) * offset
    };
  }

  /**
   * Updates pupil position with physics-based movement
   * @param {HTMLElement} eye - The eye element
   * @param {number} mouseX - Global mouse X position
   * @param {number} mouseY - Global mouse Y position
   */
  function updatePupilPosition(eye, mouseX, mouseY) {
    const pupil = eye.querySelector('.googly-pupil');
    if (!pupil) return;

    const state = getEyeState(eye);
    const target = calculateTargetPosition(eye, mouseX, mouseY);

    state.targetX = target.x;
    state.targetY = target.y;
  }

  /**
   * Physics update loop - applies inertia and smoothing
   */
  function physicsUpdate() {
    if (!isTracking) return;

    const eyes = document.querySelectorAll('.googly-eye');
    const SMOOTHING = 0.15; // Lower = smoother, slower
    const DAMPING = 0.85; // Velocity damping

    eyes.forEach(eye => {
      const pupil = eye.querySelector('.googly-pupil');
      if (!pupil) return;

      const state = getEyeState(eye);

      // Calculate spring force toward target
      const forceX = (state.targetX - state.currentX) * SMOOTHING;
      const forceY = (state.targetY - state.currentY) * SMOOTHING;

      // Apply force to velocity
      state.velocityX = (state.velocityX + forceX) * DAMPING;
      state.velocityY = (state.velocityY + forceY) * DAMPING;

      // Update position
      state.currentX += state.velocityX;
      state.currentY += state.velocityY;

      // Apply transform (GPU accelerated)
      pupil.style.transform = `translate(${state.currentX}px, ${state.currentY}px)`;
    });

    animationFrameId = requestAnimationFrame(physicsUpdate);
  }

  /**
   * Mouse move handler (throttled)
   * @param {MouseEvent} event - The mouse event
   */
  function handleMouseMove(event) {
    lastMouseX = event.clientX;
    lastMouseY = event.clientY;

    if (throttleTimeout) return;

    throttleTimeout = setTimeout(() => {
      throttleTimeout = null;

      const eyes = document.querySelectorAll('.googly-eye');
      eyes.forEach(eye => {
        updatePupilPosition(eye, lastMouseX, lastMouseY);
      });
    }, THROTTLE_MS);
  }

  /**
   * Initializes global cursor tracking
   */
  function initCursorTracking() {
    if (isTracking) return;

    isTracking = true;
    document.addEventListener('mousemove', handleMouseMove, { passive: true });

    // Start physics loop
    animationFrameId = requestAnimationFrame(physicsUpdate);
  }

  /**
   * Stops cursor tracking and cleans up
   */
  function stopTracking() {
    isTracking = false;

    document.removeEventListener('mousemove', handleMouseMove);

    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }

    if (throttleTimeout) {
      clearTimeout(throttleTimeout);
      throttleTimeout = null;
    }
  }

  /**
   * Manually triggers pupil update for specific eyes
   * Useful when eyes are added dynamically
   * @param {HTMLElement[]} eyes - Array of eye elements to update
   */
  function updateEyes(eyes) {
    eyes.forEach(eye => {
      updatePupilPosition(eye, lastMouseX, lastMouseY);
    });
  }

  // Export for content scripts
  if (typeof window !== 'undefined') {
    window.GooglyPhysics = {
      initCursorTracking,
      stopTracking,
      updatePupilPosition,
      updateEyes
    };
  }
})();
