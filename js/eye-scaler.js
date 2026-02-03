/**
 * Eye Scaler - Size and position calculations
 * Part of the Googly Eyes Browser Extension
 */

/**
 * Size thresholds for eye scaling
 */
const SIZE_THRESHOLDS = {
  TINY: 50,      // <50px: 8px eyes
  SMALL: 150,    // 50-150px: 12px eyes
  MEDIUM: 500,   // 150-500px: 20px eyes
  LARGE: 1000,   // 500-1000px: 35px eyes
  // >1000px: 60px eyes (hero)
};

const EYE_SIZES = {
  TINY: 8,
  SMALL: 12,
  MEDIUM: 20,
  LARGE: 35,
  HERO: 60
};

/**
 * Calculates optimal eye size based on image dimensions
 * @param {number} imageWidth - Width of the image in pixels
 * @param {number} imageHeight - Height of the image in pixels
 * @returns {number} Optimal eye diameter in pixels
 */
function calculateEyeSize(imageWidth, imageHeight) {
  // Use the smaller dimension to ensure eyes fit
  const minDimension = Math.min(imageWidth, imageHeight);

  if (minDimension < SIZE_THRESHOLDS.TINY) {
    return EYE_SIZES.TINY;
  }

  if (minDimension < SIZE_THRESHOLDS.SMALL) {
    return EYE_SIZES.SMALL;
  }

  if (minDimension < SIZE_THRESHOLDS.MEDIUM) {
    return EYE_SIZES.MEDIUM;
  }

  if (minDimension < SIZE_THRESHOLDS.LARGE) {
    return EYE_SIZES.LARGE;
  }

  return EYE_SIZES.HERO;
}

/**
 * Calculates eye positions relative to image bounds
 * Eyes are positioned slightly above center, with spacing based on eye size
 * @param {DOMRect|Object} imageBounds - Bounding rectangle of the image
 * @param {number} eyeSize - Diameter of each eye in pixels
 * @returns {Object} Positions for left and right eyes {leftEye: {x,y}, rightEye: {x,y}}
 */
function calculateEyePosition(imageBounds, eyeSize) {
  const { left, top, width, height } = imageBounds;

  // Calculate center of image
  const centerX = left + width / 2;
  const centerY = top + height / 2;

  // Eyes are positioned slightly above center (20% up from center)
  const eyeY = centerY - (height * 0.2);

  // Eye spacing is based on eye size - roughly 1.5x eye diameter apart
  // But also proportional to image width
  const maxSpacing = width * 0.3; // Max 30% of image width between eye centers
  const minSpacing = eyeSize * 1.2; // At least 1.2x eye diameter
  const spacing = Math.max(minSpacing, Math.min(maxSpacing, eyeSize * 1.8));

  // Half spacing for each eye from center
  const halfSpacing = spacing / 2;

  return {
    leftEye: {
      x: centerX - halfSpacing - (eyeSize / 2),
      y: eyeY - (eyeSize / 2)
    },
    rightEye: {
      x: centerX + halfSpacing - (eyeSize / 2),
      y: eyeY - (eyeSize / 2)
    }
  };
}

/**
 * Checks if image is too small for googly eyes
 * @param {number} width - Image width
 * @param {number} height - Image height
 * @returns {boolean} True if image is too small
 */
function isImageTooSmall(width, height) {
  // Minimum 24px in both dimensions
  return width < 24 || height < 24;
}

// Export for content scripts
if (typeof window !== 'undefined') {
  window.GooglyScaler = {
    calculateEyeSize,
    calculateEyePosition,
    isImageTooSmall,
    SIZE_THRESHOLDS,
    EYE_SIZES
  };
}
