import { renderGlobe } from './globe.js';
import { renderFlat } from './flat.js';
import { drawOverlay } from './effects.js';
import { getTheme } from '../themes.js';
import { computeFlightStats, computeFlightCentroid } from '../airports.js';

let worldTopo = null;

/**
 * Load the world topology JSON (called once at startup).
 */
export async function loadWorldData() {
	if (worldTopo) return worldTopo;
	const res = await fetch('/world-110m.json');
	worldTopo = await res.json();
	return worldTopo;
}

/**
 * Main render function.
 * Renders onto `canvas` at its current width/height.
 * @param {HTMLCanvasElement} canvas
 * @param {object} state  app state snapshot
 */
export function render(canvas, state) {
	const ctx = canvas.getContext('2d');
	const { width: w, height: h } = canvas;
	const theme = getTheme(state.theme);
	const stats = computeFlightStats(state.flights);

	// Clear
	ctx.clearRect(0, 0, w, h);

	if (state.projection === 'globe') {
		renderGlobe(ctx, w, h, state, theme, worldTopo);
	} else {
		renderFlat(ctx, w, h, state, theme, worldTopo);
	}

	// Stats/title overlay
	drawOverlay(ctx, w, h, state, stats, theme);
}

/**
 * Compute auto-centered globe rotation based on flight centroids.
 * Returns [lambda, phi] for d3 orthographic rotation.
 */
export function computeAutoRotation(flights) {
	return computeFlightCentroid(flights);
}

/**
 * Scale canvas to fit inside a container while preserving aspect ratio.
 * Returns the display scale factor.
 */
export function fitCanvasToContainer(canvas, containerW, containerH, stateW, stateH) {
	const scaleX = containerW / stateW;
	const scaleY = containerH / stateH;
	const scale = Math.min(scaleX, scaleY, 1); // never upscale beyond native

	canvas.style.width = `${Math.round(stateW * scale)}px`;
	canvas.style.height = `${Math.round(stateH * scale)}px`;

	return scale;
}
