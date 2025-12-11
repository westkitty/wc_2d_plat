/**
 * Input.js — Input abstraction for keyboard and touch
 * Handles all player input, normalizing keyboard and touch to a unified interface.
 */

export const Keys = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,    // Alias for up (for clarity in player code)
    phone: false,   // Cellphone ability
    pause: false,
};

// Track which keys are freshly pressed this frame (for single-press detection)
export const KeysJustPressed = {
    up: false,
    phone: false,
    pause: false,
};

// Internal tracking for edge detection
const prevKeys = { up: false, phone: false, pause: false };

/**
 * Call once per frame to update "just pressed" state
 */
export function updateInputState() {
    KeysJustPressed.up = Keys.up && !prevKeys.up;
    KeysJustPressed.phone = Keys.phone && !prevKeys.phone;
    KeysJustPressed.pause = Keys.pause && !prevKeys.pause;

    prevKeys.up = Keys.up;
    prevKeys.phone = Keys.phone;
    prevKeys.pause = Keys.pause;
}

// ========================
// KEYBOARD INPUT
// ========================
window.addEventListener('keydown', (e) => {
    switch (e.key.toLowerCase()) {
        case 'arrowleft': case 'a': Keys.left = true; break;
        case 'arrowright': case 'd': Keys.right = true; break;
        case 'arrowup': case 'w': case ' ': Keys.up = true; Keys.jump = true; break;
        case 'arrowdown': case 's': Keys.down = true; break;
        case 'c': case 'p': case '1': Keys.phone = true; break;
        case 'escape': Keys.pause = true; break;
    }
});

window.addEventListener('keyup', (e) => {
    switch (e.key.toLowerCase()) {
        case 'arrowleft': case 'a': Keys.left = false; break;
        case 'arrowright': case 'd': Keys.right = false; break;
        case 'arrowup': case 'w': case ' ': Keys.up = false; Keys.jump = false; break;
        case 'arrowdown': case 's': Keys.down = false; break;
        case 'c': case 'p': case '1': Keys.phone = false; break;
        case 'escape': Keys.pause = false; break;
    }
});

// ========================
// TOUCH INPUT
// ========================
function setupTouchControls() {
    const touchLeft = document.getElementById('touch-left');
    const touchRight = document.getElementById('touch-right');
    const touchJump = document.getElementById('touch-jump');
    const touchPhone = document.getElementById('touch-phone');

    if (touchLeft) {
        touchLeft.addEventListener('touchstart', (e) => { e.preventDefault(); Keys.left = true; });
        touchLeft.addEventListener('touchend', (e) => { e.preventDefault(); Keys.left = false; });
    }

    if (touchRight) {
        touchRight.addEventListener('touchstart', (e) => { e.preventDefault(); Keys.right = true; });
        touchRight.addEventListener('touchend', (e) => { e.preventDefault(); Keys.right = false; });
    }

    if (touchJump) {
        touchJump.addEventListener('touchstart', (e) => { e.preventDefault(); Keys.up = true; Keys.jump = true; });
        touchJump.addEventListener('touchend', (e) => { e.preventDefault(); Keys.up = false; Keys.jump = false; });
    }

    if (touchPhone) {
        touchPhone.addEventListener('touchstart', (e) => { e.preventDefault(); Keys.phone = true; });
        touchPhone.addEventListener('touchend', (e) => { e.preventDefault(); Keys.phone = false; });
    }
}

// Initialize touch controls when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupTouchControls);
} else {
    setupTouchControls();
}
