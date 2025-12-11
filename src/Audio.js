/**
 * Audio.js — Procedural SFX system
 * Generates retro-style sound effects using Web Audio API.
 * No external audio files required.
 */

let audioCtx = null;

function getAudioContext() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioCtx;
}

/**
 * Play a simple tone
 * @param {number} freq - Frequency in Hz
 * @param {number} duration - Duration in seconds
 * @param {string} type - Oscillator type: 'sine', 'square', 'sawtooth', 'triangle'
 * @param {number} volume - Volume 0-1
 */
function playTone(freq, duration, type = 'square', volume = 0.3) {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
}

/**
 * Jump sound - rising pitch
 */
export function playJump() {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(200, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.15);
}

/**
 * Coin collect sound - bright ding
 */
export function playCoin() {
    playTone(880, 0.08, 'square', 0.25);
    setTimeout(() => playTone(1320, 0.1, 'square', 0.2), 50);
}

/**
 * Hurt sound - descending buzz
 */
export function playHurt() {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(400, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.25);

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.25);
}

/**
 * Victory fanfare - ascending arpeggio
 */
export function playVictory() {
    const notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
        setTimeout(() => playTone(freq, 0.2, 'square', 0.25), i * 150);
    });
}

/**
 * Death sound - sad descending
 */
export function playDeath() {
    playTone(440, 0.15, 'sawtooth', 0.3);
    setTimeout(() => playTone(330, 0.15, 'sawtooth', 0.25), 100);
    setTimeout(() => playTone(220, 0.3, 'sawtooth', 0.2), 200);
}

/**
 * Stomp enemy sound
 */
export function playStomp() {
    playTone(200, 0.05, 'square', 0.3);
    setTimeout(() => playTone(400, 0.08, 'square', 0.25), 30);
}

/**
 * Phone use sound - tech beep
 */
export function playPhoneUse() {
    playTone(1200, 0.05, 'sine', 0.2);
    setTimeout(() => playTone(1500, 0.05, 'sine', 0.2), 60);
    setTimeout(() => playTone(1800, 0.08, 'sine', 0.15), 120);
}

/**
 * Checkpoint activation sound
 */
export function playCheckpoint() {
    playTone(660, 0.1, 'triangle', 0.3);
    setTimeout(() => playTone(880, 0.15, 'triangle', 0.25), 80);
}

/**
 * Hidden Dexter found - distinctive "snort" sound (per master prompt)
 */
export function playDexterSnort() {
    const ctx = getAudioContext();

    // Low rumble + snort effect
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(80, ctx.currentTime);
    osc1.frequency.linearRampToValueAtTime(60, ctx.currentTime + 0.2);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(120, ctx.currentTime);
    osc2.frequency.linearRampToValueAtTime(80, ctx.currentTime + 0.15);

    gain.gain.setValueAtTime(0.35, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(ctx.currentTime);
    osc2.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.3);
    osc2.stop(ctx.currentTime + 0.3);
}

/**
 * Powerup collect sound
 */
export function playPowerup() {
    const notes = [440, 554, 659, 880];
    notes.forEach((freq, i) => {
        setTimeout(() => playTone(freq, 0.1, 'triangle', 0.25), i * 60);
    });
}

/**
 * Stun effect sound (when player gets stunned)
 */
export function playStun() {
    playTone(150, 0.1, 'sawtooth', 0.25);
    setTimeout(() => playTone(180, 0.1, 'sawtooth', 0.2), 80);
}
