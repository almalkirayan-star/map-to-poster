import './style.css';
import { getState, updateState, subscribe } from './src/state.js';
import { loadWorldData, render, fitCanvasToContainer, computeAutoRotation } from './src/render/canvas.js';
import { setupControls, syncControls } from './src/ui/form.js';
import { setupFlightList, renderFlightList } from './src/ui/flight-list.js';
import { exportToPNG } from './src/export.js';
import { airportData } from './src/airports.js';

// Expose airport data for autocomplete (synchronous access)
window._airportData = { airportData };

const canvas = document.getElementById('poster-canvas');
const canvasPanel = document.getElementById('canvas-panel');

// ─── Render loop ──────────────────────────────────────────────────────────────

let renderPending = false;

function scheduleRender() {
	if (renderPending) return;
	renderPending = true;
	requestAnimationFrame(() => {
		renderPending = false;
		const state = getState();
		canvas.width = state.width;
		canvas.height = state.height;
		render(canvas, state);
		fitCanvas();
	});
}

function fitCanvas() {
	const state = getState();
	const rect = canvasPanel.getBoundingClientRect();
	const padding = 40;
	fitCanvasToContainer(
		canvas,
		rect.width - padding,
		rect.height - padding,
		state.width,
		state.height,
	);
}

// ─── Globe drag-to-rotate ─────────────────────────────────────────────────────

let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let rotationOnDragStart = [0, 0];
const DRAG_SENSITIVITY = 0.4;

function getCanvasScale() {
	// Current CSS display size vs intrinsic canvas size
	const displayW = canvas.offsetWidth;
	const intrinsicW = canvas.width;
	return intrinsicW / displayW;
}

canvas.addEventListener('mousedown', e => {
	if (getState().projection !== 'globe') return;
	isDragging = true;
	dragStartX = e.clientX;
	dragStartY = e.clientY;
	rotationOnDragStart = [...getState().globeRotation];
	canvas.style.cursor = 'grabbing';
});

canvas.addEventListener('touchstart', e => {
	if (getState().projection !== 'globe') return;
	if (e.touches.length !== 1) return;
	isDragging = true;
	dragStartX = e.touches[0].clientX;
	dragStartY = e.touches[0].clientY;
	rotationOnDragStart = [...getState().globeRotation];
}, { passive: true });

window.addEventListener('mousemove', e => {
	if (!isDragging) return;
	const dx = (e.clientX - dragStartX) * DRAG_SENSITIVITY;
	const dy = (e.clientY - dragStartY) * DRAG_SENSITIVITY;
	updateState({
		globeRotation: [
			rotationOnDragStart[0] + dx,
			Math.max(-90, Math.min(90, rotationOnDragStart[1] - dy)),
		],
	});
});

window.addEventListener('touchmove', e => {
	if (!isDragging || e.touches.length !== 1) return;
	const dx = (e.touches[0].clientX - dragStartX) * DRAG_SENSITIVITY;
	const dy = (e.touches[0].clientY - dragStartY) * DRAG_SENSITIVITY;
	updateState({
		globeRotation: [
			rotationOnDragStart[0] + dx,
			Math.max(-90, Math.min(90, rotationOnDragStart[1] - dy)),
		],
	});
}, { passive: true });

window.addEventListener('mouseup', () => {
	if (!isDragging) return;
	isDragging = false;
	canvas.style.cursor = getState().projection === 'globe' ? 'grab' : 'default';
});

window.addEventListener('touchend', () => {
	isDragging = false;
});

// ─── Mobile sidebar toggle ────────────────────────────────────────────────────

const mobileToggle = document.getElementById('mobile-toggle');
const sidebar = document.querySelector('aside');
const sidebarOverlay = document.getElementById('sidebar-overlay');

mobileToggle?.addEventListener('click', () => {
	document.body.classList.toggle('sidebar-open');
});

sidebarOverlay?.addEventListener('click', () => {
	document.body.classList.remove('sidebar-open');
});

// ─── Export button ────────────────────────────────────────────────────────────

document.getElementById('export-btn')?.addEventListener('click', async () => {
	const state = getState();
	const label = document.getElementById('export-label');
	const spinner = document.getElementById('export-spinner');

	await exportToPNG(
		state,
		() => {
			if (label) label.textContent = 'Exporting…';
			spinner?.classList.remove('hidden');
		},
		() => {
			if (label) label.textContent = 'Download PNG';
			spinner?.classList.add('hidden');
		},
	);
});

// ─── Globe tip ────────────────────────────────────────────────────────────────

function showGlobeTip() {
	const tip = document.getElementById('globe-tip');
	if (!tip) return;
	tip.style.opacity = '1';
	setTimeout(() => { tip.style.opacity = '0'; }, 3000);
}

// ─── Resize observer ─────────────────────────────────────────────────────────

const resizeObserver = new ResizeObserver(() => fitCanvas());
resizeObserver.observe(canvasPanel);

// ─── State subscription ───────────────────────────────────────────────────────

subscribe(state => {
	scheduleRender();
	syncControls(state);
	renderFlightList(state);
});

// ─── Init ─────────────────────────────────────────────────────────────────────

async function init() {
	// Load world geometry
	await loadWorldData();

	// Setup UI
	setupControls(scheduleRender);
	setupFlightList();

	// Sync controls to initial state
	const state = getState();
	syncControls(state);
	renderFlightList(state);

	// Auto-center globe on demo flights
	if (state.flights.length > 0 && JSON.stringify(state.globeRotation) === JSON.stringify([-15, -20])) {
		const autoRot = computeAutoRotation(state.flights);
		updateState({ globeRotation: autoRot });
	}

	// Initial render
	canvas.width = state.width;
	canvas.height = state.height;
	render(canvas, state);
	fitCanvas();

	// Set cursor
	canvas.style.cursor = state.projection === 'globe' ? 'grab' : 'default';

	// Fade in
	document.body.classList.add('loaded');

	// Show globe tip briefly
	setTimeout(showGlobeTip, 800);
}

init().catch(err => {
	console.error('Init failed:', err);
	document.body.classList.add('loaded');
});
