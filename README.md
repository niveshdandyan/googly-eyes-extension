# Googly Eyes - Chrome Extension

Make the internet stare back at you! This browser extension adds hilarious googly eyes to every image on the web.

## Features

- Googly eyes appear on all images (50px+ minimum)
- Eyes follow your cursor in real-time
- Natural blinking animation (2-8 second intervals)
- 5% chance of playful winks
- Serious Mode for work environments
- Multiple eye styles (Classic, Cartoon, Anime, Pixel, Realistic)
- Adjustable eye size (50-200%)
- Right-click context menu integration
- Performance optimized (60fps animations)

## Installation

### From Chrome Web Store
(Coming soon)

### Manual Installation (Developer Mode)

1. Download/clone this extension
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the `final-build` folder
6. The extension is now installed!

## Usage

- The extension activates automatically on all websites
- Move your mouse to see the eyes follow your cursor
- Click the extension icon to access settings:
  - Toggle extension on/off
  - Change eye style
  - Adjust eye size
  - Enable Serious Mode
  - Enable sound effects

## Right-Click Menu

Right-click on any image to:
- Add googly eyes to specific image
- Remove eyes from specific image
- Toggle all eyes on page

## Keyboard Shortcuts

- Ctrl+Shift+S: Toggle Serious Mode

## File Structure

```
final-build/
├── manifest.json        # Extension manifest
├── js/
│   ├── background.js    # Service worker
│   ├── utils.js         # Shared utilities
│   ├── settings.js      # Settings management
│   ├── eye-scaler.js    # Size calculations
│   ├── eye-renderer.js  # Eye creation
│   ├── eye-physics.js   # Cursor tracking
│   ├── eye-animation.js # Blinking system
│   └── content-script.js # Main integration
├── css/
│   └── googly-eyes.css  # Eye styles
├── popup/
│   ├── popup.html       # Popup UI
│   ├── popup.css        # Popup styles
│   └── popup.js         # Popup logic
├── options/
│   ├── options.html     # Full settings page
│   ├── options.css      # Settings styles
│   └── options.js       # Settings logic
└── icons/
    ├── icon16.svg       # Toolbar icon
    ├── icon32.svg       # Menu icon
    ├── icon48.svg       # Extensions page
    └── icon128.svg      # Store listing
```

## Technical Details

- **Manifest Version**: 3 (latest Chrome standard)
- **Minimum Chrome Version**: 88+
- **Performance**: 60fps animations using requestAnimationFrame
- **Memory**: Efficient WeakMap-based state management
- **GPU Acceleration**: CSS transforms and will-change

## Privacy

This extension:
- Does NOT collect any user data
- Does NOT make network requests
- Stores settings locally using chrome.storage.sync
- Runs entirely in your browser

## Credits

Built with parallel agent architecture using:
- Agent 1: Core Extension Architecture
- Agent 2: Eye Rendering & Animation Engine
- Agent 3: UI/UX Interface Design
- Agent 4: Features & Customization
- Agent 5: Integration & Quality Assurance

## License

MIT License - Free to use, modify, and distribute.

---

Made with fun - because everything is better with googly eyes!
