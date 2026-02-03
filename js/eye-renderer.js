/**
 * Eye Renderer - Creates googly eye DOM elements
 * Part of the Googly Eyes Browser Extension
 */

/**
 * Creates a single googly eye element
 * @param {number} size - Diameter of the eye in pixels
 * @returns {HTMLElement} The eye element
 */
function createSingleEye(size) {
  const eye = document.createElement('div');
  eye.className = 'googly-eye';
  eye.style.setProperty('--eye-size', `${size}px`);

  const pupil = document.createElement('div');
  pupil.className = 'googly-pupil';
  // Pupil is roughly 40% of eye size
  const pupilSize = Math.max(4, Math.round(size * 0.4));
  pupil.style.setProperty('--pupil-size', `${pupilSize}px`);

  eye.appendChild(pupil);
  return eye;
}

/**
 * Creates a pair of googly eyes for an image element
 * @param {HTMLImageElement} imageElement - The image to add eyes to
 * @returns {HTMLElement} Container element with both eyes
 */
function createEyePair(imageElement) {
  if (!imageElement || !(imageElement instanceof HTMLElement)) {
    console.warn('createEyePair: Invalid image element provided');
    return null;
  }

  // Get image dimensions
  const rect = imageElement.getBoundingClientRect();
  const imageWidth = rect.width || imageElement.naturalWidth || imageElement.width || 100;
  const imageHeight = rect.height || imageElement.naturalHeight || imageElement.height || 100;

  // Calculate appropriate eye size
  const eyeSize = window.GooglyScaler.calculateEyeSize(imageWidth, imageHeight);

  // Calculate eye positions
  const positions = window.GooglyScaler.calculateEyePosition(rect, eyeSize);

  // Create container
  const container = document.createElement('div');
  container.className = 'googly-eye-container';
  container.setAttribute('data-googly-eyes', 'true');

  // Create left eye
  const leftEye = createSingleEye(eyeSize);
  leftEye.classList.add('googly-eye--left');
  leftEye.style.setProperty('--eye-x', `${positions.leftEye.x}px`);
  leftEye.style.setProperty('--eye-y', `${positions.leftEye.y}px`);

  // Create right eye
  const rightEye = createSingleEye(eyeSize);
  rightEye.classList.add('googly-eye--right');
  rightEye.style.setProperty('--eye-x', `${positions.rightEye.x}px`);
  rightEye.style.setProperty('--eye-y', `${positions.rightEye.y}px`);

  container.appendChild(leftEye);
  container.appendChild(rightEye);

  // Store reference to source image
  container._sourceImage = imageElement;
  container._eyeSize = eyeSize;

  return container;
}

/**
 * Updates eye positions based on new image bounds
 * @param {HTMLElement} container - The eye container
 * @param {DOMRect} newBounds - New bounding rectangle
 */
function updateEyePositions(container, newBounds) {
  if (!container || !newBounds) return;

  const eyeSize = container._eyeSize || 20;
  const positions = window.GooglyScaler.calculateEyePosition(newBounds, eyeSize);

  const leftEye = container.querySelector('.googly-eye--left');
  const rightEye = container.querySelector('.googly-eye--right');

  if (leftEye) {
    leftEye.style.setProperty('--eye-x', `${positions.leftEye.x}px`);
    leftEye.style.setProperty('--eye-y', `${positions.leftEye.y}px`);
  }

  if (rightEye) {
    rightEye.style.setProperty('--eye-x', `${positions.rightEye.x}px`);
    rightEye.style.setProperty('--eye-y', `${positions.rightEye.y}px`);
  }
}

/**
 * Removes googly eyes from an element
 * @param {HTMLElement} container - The eye container to remove
 */
function removeEyePair(container) {
  if (container && container.parentNode) {
    container.parentNode.removeChild(container);
  }
}

// Export for content scripts
if (typeof window !== 'undefined') {
  window.GooglyRenderer = {
    createEyePair,
    updateEyePositions,
    removeEyePair
  };
}
