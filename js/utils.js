/**
 * Googly Eyes Extension - Shared Utilities
 *
 * Common utility functions used across the extension
 * for performance optimization and DOM manipulation.
 */

// ============================================================================
// Function Utilities
// ============================================================================

/**
 * Creates a debounced version of a function that delays execution
 * until after `delay` milliseconds have elapsed since the last call.
 *
 * Useful for handling events that fire rapidly (resize, scroll, input)
 *
 * @param {Function} fn - Function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} Debounced function
 *
 * @example
 * const debouncedSave = debounce(() => saveData(), 300);
 * input.addEventListener('input', debouncedSave);
 */
function debounce(fn, delay) {
  let timeoutId = null;

  const debouncedFn = function (...args) {
    // Clear any existing timeout
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }

    // Set new timeout
    timeoutId = setTimeout(() => {
      fn.apply(this, args);
      timeoutId = null;
    }, delay);
  };

  // Add cancel method to allow manual cancellation
  debouncedFn.cancel = function () {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  return debouncedFn;
}

/**
 * Creates a throttled version of a function that only executes
 * at most once per `limit` milliseconds.
 *
 * Useful for rate-limiting continuous events (scroll, mousemove)
 *
 * @param {Function} fn - Function to throttle
 * @param {number} limit - Minimum time between executions in milliseconds
 * @returns {Function} Throttled function
 *
 * @example
 * const throttledUpdate = throttle(() => updatePosition(), 16);
 * window.addEventListener('mousemove', throttledUpdate);
 */
function throttle(fn, limit) {
  let lastCall = 0;
  let timeoutId = null;

  const throttledFn = function (...args) {
    const now = Date.now();
    const timeSinceLastCall = now - lastCall;

    // If enough time has passed, execute immediately
    if (timeSinceLastCall >= limit) {
      lastCall = now;
      fn.apply(this, args);
    } else {
      // Otherwise, schedule for the remaining time
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }

      timeoutId = setTimeout(() => {
        lastCall = Date.now();
        fn.apply(this, args);
        timeoutId = null;
      }, limit - timeSinceLastCall);
    }
  };

  // Add cancel method
  throttledFn.cancel = function () {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  return throttledFn;
}

// ============================================================================
// DOM / Visibility Utilities
// ============================================================================

/**
 * Check if an image element is currently visible in the viewport
 *
 * @param {HTMLImageElement} img - Image element to check
 * @param {number} threshold - Percentage of element that must be visible (0-1)
 * @returns {boolean} True if image is visible
 *
 * @example
 * if (isImageVisible(img, 0.5)) {
 *   // At least 50% of the image is visible
 * }
 */
function isImageVisible(img, threshold = 0) {
  if (!img || !(img instanceof HTMLElement)) {
    return false;
  }

  // Check if element is hidden via CSS
  const style = window.getComputedStyle(img);
  if (
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    style.opacity === '0'
  ) {
    return false;
  }

  // Check if element has zero dimensions
  const rect = img.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) {
    return false;
  }

  // Check viewport intersection
  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
  const viewportWidth = window.innerWidth || document.documentElement.clientWidth;

  // Calculate visible portion
  const visibleTop = Math.max(0, rect.top);
  const visibleBottom = Math.min(viewportHeight, rect.bottom);
  const visibleLeft = Math.max(0, rect.left);
  const visibleRight = Math.min(viewportWidth, rect.right);

  const visibleWidth = Math.max(0, visibleRight - visibleLeft);
  const visibleHeight = Math.max(0, visibleBottom - visibleTop);
  const visibleArea = visibleWidth * visibleHeight;

  const totalArea = rect.width * rect.height;

  // Check if visible area meets threshold
  return totalArea > 0 && visibleArea / totalArea >= threshold;
}

/**
 * Get the computed dimensions of an image element
 * Handles various edge cases like images that haven't loaded yet
 *
 * @param {HTMLImageElement} img - Image element
 * @returns {Object} Object with width, height, naturalWidth, naturalHeight
 *
 * @example
 * const dims = getImageDimensions(img);
 * console.log(dims.width, dims.height);
 */
function getImageDimensions(img) {
  if (!img || !(img instanceof HTMLImageElement)) {
    return {
      width: 0,
      height: 0,
      naturalWidth: 0,
      naturalHeight: 0,
      aspectRatio: 1,
      isLoaded: false
    };
  }

  const rect = img.getBoundingClientRect();
  const computedStyle = window.getComputedStyle(img);

  // Get natural (intrinsic) dimensions
  const naturalWidth = img.naturalWidth || 0;
  const naturalHeight = img.naturalHeight || 0;

  // Get displayed dimensions (what's actually rendered)
  const width = rect.width || parseFloat(computedStyle.width) || naturalWidth;
  const height = rect.height || parseFloat(computedStyle.height) || naturalHeight;

  // Calculate aspect ratio
  const aspectRatio = naturalWidth > 0 ? naturalWidth / naturalHeight : 1;

  // Check if image has loaded
  const isLoaded = img.complete && naturalWidth > 0;

  return {
    width,
    height,
    naturalWidth,
    naturalHeight,
    aspectRatio,
    isLoaded,
    // Bounding rect for positioning
    top: rect.top,
    left: rect.left,
    right: rect.right,
    bottom: rect.bottom
  };
}

// ============================================================================
// Image Utilities
// ============================================================================

/**
 * Check if an image is large enough to be worth adding eyes to
 *
 * @param {HTMLImageElement} img - Image element
 * @param {number} minWidth - Minimum width in pixels
 * @param {number} minHeight - Minimum height in pixels
 * @returns {boolean} True if image meets minimum size requirements
 */
function isImageLargeEnough(img, minWidth = 50, minHeight = 50) {
  const dims = getImageDimensions(img);
  return dims.width >= minWidth && dims.height >= minHeight;
}

/**
 * Check if an image is fully loaded
 *
 * @param {HTMLImageElement} img - Image element
 * @returns {boolean} True if image is fully loaded
 */
function isImageLoaded(img) {
  if (!img || !(img instanceof HTMLImageElement)) {
    return false;
  }

  return img.complete && img.naturalWidth > 0 && img.naturalHeight > 0;
}

/**
 * Wait for an image to load
 *
 * @param {HTMLImageElement} img - Image element
 * @param {number} timeout - Maximum time to wait in milliseconds
 * @returns {Promise<HTMLImageElement>} Resolves with the image when loaded
 */
function waitForImageLoad(img, timeout = 5000) {
  return new Promise((resolve, reject) => {
    if (isImageLoaded(img)) {
      resolve(img);
      return;
    }

    const timeoutId = setTimeout(() => {
      cleanup();
      reject(new Error('Image load timeout'));
    }, timeout);

    const onLoad = () => {
      cleanup();
      resolve(img);
    };

    const onError = () => {
      cleanup();
      reject(new Error('Image failed to load'));
    };

    const cleanup = () => {
      clearTimeout(timeoutId);
      img.removeEventListener('load', onLoad);
      img.removeEventListener('error', onError);
    };

    img.addEventListener('load', onLoad);
    img.addEventListener('error', onError);
  });
}

// ============================================================================
// Position Utilities
// ============================================================================

/**
 * Get the center point of an element relative to viewport
 *
 * @param {HTMLElement} element - DOM element
 * @returns {Object} Object with x and y coordinates
 */
function getElementCenter(element) {
  if (!element || !(element instanceof HTMLElement)) {
    return { x: 0, y: 0 };
  }

  const rect = element.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2
  };
}

/**
 * Calculate distance between two points
 *
 * @param {Object} point1 - First point with x and y
 * @param {Object} point2 - Second point with x and y
 * @returns {number} Distance between points
 */
function getDistance(point1, point2) {
  const dx = point2.x - point1.x;
  const dy = point2.y - point1.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Calculate angle between two points in radians
 *
 * @param {Object} from - Starting point with x and y
 * @param {Object} to - Target point with x and y
 * @returns {number} Angle in radians
 */
function getAngle(from, to) {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

// ============================================================================
// Unique ID Generator
// ============================================================================

/**
 * Generate a unique ID for tracking elements
 *
 * @param {string} prefix - Optional prefix for the ID
 * @returns {string} Unique identifier
 */
function generateUniqueId(prefix = 'googly') {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 9);
  return `${prefix}-${timestamp}-${random}`;
}

// ============================================================================
// Export Utilities
// ============================================================================

// Make utilities available globally for content scripts
if (typeof window !== 'undefined') {
  window.GooglyUtils = {
    debounce,
    throttle,
    isImageVisible,
    getImageDimensions,
    isImageLargeEnough,
    isImageLoaded,
    waitForImageLoad,
    getElementCenter,
    getDistance,
    getAngle,
    generateUniqueId
  };
}
