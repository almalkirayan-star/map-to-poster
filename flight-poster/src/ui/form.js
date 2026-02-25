import { getState, updateState } from '../state.js';
import { themeList, getTheme } from '../themes.js';

const FONTS = [
	'Playfair Display',
	'Outfit',
	'Montserrat',
	'Bebas Neue',
	'Raleway',
	'Lora',
	'Merriweather',
	'Cormorant Garamond',
	'Dancing Script',
];

const PRESETS = [
	{ label: 'Square 1:1', w: 1080, h: 1080 },
	{ label: 'Portrait 2:3', w: 1080, h: 1620 },
	{ label: 'Landscape 3:2', w: 1620, h: 1080 },
	{ label: 'A4 Portrait', w: 2480, h: 3508 },
	{ label: 'A3 Portrait', w: 3508, h: 4961 },
	{ label: '4K UHD', w: 3840, h: 2160 },
	{ label: 'Poster 24×36"', w: 7200, h: 10800 },
];

/**
 * Setup all sidebar form controls.
 * Call once on DOM ready.
 */
export function setupControls(onChangeCallback) {
	setupProjectionButtons(onChangeCallback);
	setupThemeGrid(onChangeCallback);
	setupVisualToggles(onChangeCallback);
	setupArcControls(onChangeCallback);
	setupOverlayControls(onChangeCallback);
	setupTypographyControls(onChangeCallback);
	setupSizeControls(onChangeCallback);
	setupModals();
}

/**
 * Sync all controls to match current state (called on state change).
 */
export function syncControls(state) {
	// Projection buttons
	document.getElementById('proj-globe')?.classList.toggle('active', state.projection === 'globe');
	document.getElementById('proj-flat')?.classList.toggle('active', state.projection === 'flat');

	// Theme cards
	document.querySelectorAll('.theme-card').forEach(card => {
		card.classList.toggle('active', card.dataset.theme === state.theme);
	});

	// Visual toggles
	syncToggle('toggle-airport-dots', state.showAirportDots);
	syncToggle('toggle-airport-labels', state.showAirportLabels);
	syncToggle('toggle-countries', state.showCountries);
	syncToggle('toggle-graticules', state.showGraticules);
	syncToggle('toggle-stars', state.showStars);
	syncToggle('toggle-atmosphere', state.showAtmosphere);

	// Arc controls
	syncSlider('arc-width-slider', 'arc-width-value', state.arcWidth, v => v + 'px');
	syncSlider('arc-glow-slider', 'arc-glow-value', state.arcGlowIntensity, v => v);
	syncSlider('arc-opacity-slider', 'arc-opacity-value', state.arcOpacity, v => Math.round(v * 100) + '%');
	document.querySelectorAll('[data-arc-style]').forEach(btn => {
		btn.classList.toggle('active', btn.dataset.arcStyle === state.arcStyle);
	});

	// Overlay
	document.getElementById('title-input')?.value !== undefined &&
		(document.getElementById('title-input').value = state.titleText || '');
	document.getElementById('subtitle-input')?.value !== undefined &&
		(document.getElementById('subtitle-input').value = state.subtitleText || '');
	syncToggle('toggle-title', state.showTitle);
	syncToggle('toggle-subtitle', state.showSubtitle);
	syncToggle('toggle-flight-count', state.showFlightCount);
	syncToggle('toggle-distance', state.showDistanceTotal);
	syncToggle('toggle-countries-count', state.showCountriesCount);
	document.querySelectorAll('[data-overlay-pos]').forEach(btn => {
		btn.classList.toggle('active', btn.dataset.overlayPos === state.overlayPosition);
	});

	// Typography
	setSelectValue('title-font-select', state.titleFont);
	setSelectValue('stats-font-select', state.statsFont);

	// Size
	const wInput = document.getElementById('custom-w');
	const hInput = document.getElementById('custom-h');
	if (wInput && wInput !== document.activeElement) wInput.value = state.width;
	if (hInput && hInput !== document.activeElement) hInput.value = state.height;

	// Update accent CSS variable based on theme
	const theme = getTheme(state.theme);
	document.documentElement.style.setProperty('--accent-color-rgb', theme.accentRgb);
}

// ─── Projection ───────────────────────────────────────────────────────────────

function setupProjectionButtons(cb) {
	document.getElementById('proj-globe')?.addEventListener('click', () => {
		updateState({ projection: 'globe' });
		document.getElementById('poster-canvas')?.classList.remove('flat-projection');
		cb?.();
	});
	document.getElementById('proj-flat')?.addEventListener('click', () => {
		updateState({ projection: 'flat' });
		document.getElementById('poster-canvas')?.classList.add('flat-projection');
		cb?.();
	});
}

// ─── Theme Grid ───────────────────────────────────────────────────────────────

function setupThemeGrid(cb) {
	const grid = document.getElementById('theme-grid');
	if (!grid) return;

	grid.innerHTML = themeList.map(t => `
		<div class="theme-card cursor-pointer" data-theme="${t.id}" title="${t.name}">
			<div class="h-16 rounded-xl overflow-hidden relative flex items-center justify-center"
				 style="background: linear-gradient(135deg, ${t.bgGradient[0]}, ${t.bgGradient[1]});">
				<!-- Mini arc preview -->
				<svg viewBox="0 0 80 60" class="w-full h-full absolute inset-0 opacity-90" preserveAspectRatio="none">
					<defs>
						<filter id="glow-${t.id}">
							<feGaussianBlur stdDeviation="2" result="blur"/>
							<feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
						</filter>
					</defs>
					<path d="M 5 50 Q 20 5 40 25 Q 60 45 75 10"
						fill="none" stroke="${t.arcColor}" stroke-width="2.5" stroke-linecap="round"
						filter="url(#glow-${t.id})" opacity="0.9"/>
					<path d="M 5 50 Q 20 5 40 25 Q 60 45 75 10"
						fill="none" stroke="${t.arcColor}" stroke-width="0.8" stroke-linecap="round" opacity="0.5"/>
					<!-- Dots -->
					<circle cx="5" cy="50" r="2.5" fill="${t.dotColor}" opacity="0.9"/>
					<circle cx="75" cy="10" r="2.5" fill="${t.dotColor}" opacity="0.9"/>
				</svg>
				<div class="absolute bottom-1.5 left-0 right-0 text-center">
					<span class="text-[10px] font-bold tracking-wide" style="color:${t.textSecondary}; text-shadow: 0 1px 3px rgba(0,0,0,0.5)">
						${t.emoji} ${t.name}
					</span>
				</div>
			</div>
		</div>`).join('');

	grid.querySelectorAll('.theme-card').forEach(card => {
		card.addEventListener('click', () => {
			updateState({ theme: card.dataset.theme });
			cb?.();
		});
	});
}

// ─── Visual Toggles ───────────────────────────────────────────────────────────

function setupVisualToggles(cb) {
	const toggleMap = {
		'toggle-airport-dots': 'showAirportDots',
		'toggle-airport-labels': 'showAirportLabels',
		'toggle-countries': 'showCountries',
		'toggle-graticules': 'showGraticules',
		'toggle-stars': 'showStars',
		'toggle-atmosphere': 'showAtmosphere',
	};
	Object.entries(toggleMap).forEach(([id, key]) => {
		document.getElementById(id)?.addEventListener('change', e => {
			updateState({ [key]: e.target.checked });
			cb?.();
		});
	});
}

// ─── Arc Controls ─────────────────────────────────────────────────────────────

function setupArcControls(cb) {
	setupSlider('arc-width-slider', 'arc-width-value', v => {
		updateState({ arcWidth: parseFloat(v) });
		cb?.();
	}, v => v + 'px');

	setupSlider('arc-glow-slider', 'arc-glow-value', v => {
		updateState({ arcGlowIntensity: parseFloat(v) });
		cb?.();
	});

	setupSlider('arc-opacity-slider', 'arc-opacity-value', v => {
		updateState({ arcOpacity: parseFloat(v) });
		cb?.();
	}, v => Math.round(v * 100) + '%');

	document.querySelectorAll('[data-arc-style]').forEach(btn => {
		btn.addEventListener('click', () => {
			updateState({ arcStyle: btn.dataset.arcStyle });
			document.querySelectorAll('[data-arc-style]').forEach(b =>
				b.classList.toggle('active', b.dataset.arcStyle === btn.dataset.arcStyle));
			cb?.();
		});
	});
}

// ─── Overlay / Stats ─────────────────────────────────────────────────────────

function setupOverlayControls(cb) {
	const titleInput = document.getElementById('title-input');
	const subtitleInput = document.getElementById('subtitle-input');

	titleInput?.addEventListener('input', () => {
		updateState({ titleText: titleInput.value });
		cb?.();
	});
	subtitleInput?.addEventListener('input', () => {
		updateState({ subtitleText: subtitleInput.value });
		cb?.();
	});

	const toggleMap = {
		'toggle-title': 'showTitle',
		'toggle-subtitle': 'showSubtitle',
		'toggle-flight-count': 'showFlightCount',
		'toggle-distance': 'showDistanceTotal',
		'toggle-countries-count': 'showCountriesCount',
	};
	Object.entries(toggleMap).forEach(([id, key]) => {
		document.getElementById(id)?.addEventListener('change', e => {
			updateState({ [key]: e.target.checked });
			cb?.();
		});
	});

	document.querySelectorAll('[data-overlay-pos]').forEach(btn => {
		btn.addEventListener('click', () => {
			updateState({ overlayPosition: btn.dataset.overlayPos });
			document.querySelectorAll('[data-overlay-pos]').forEach(b =>
				b.classList.toggle('active', b.dataset.overlayPos === btn.dataset.overlayPos));
			cb?.();
		});
	});
}

// ─── Typography ───────────────────────────────────────────────────────────────

function setupTypographyControls(cb) {
	populateFontSelect('title-font-select', FONTS, getState().titleFont, v => {
		updateState({ titleFont: v });
		cb?.();
	});
	populateFontSelect('stats-font-select', FONTS, getState().statsFont, v => {
		updateState({ statsFont: v });
		cb?.();
	});
}

// ─── Size / Presets ───────────────────────────────────────────────────────────

function setupSizeControls(cb) {
	const wInput = document.getElementById('custom-w');
	const hInput = document.getElementById('custom-h');

	const applySize = () => {
		const w = Math.min(Math.max(parseInt(wInput?.value) || 1080, 400), 8000);
		const h = Math.min(Math.max(parseInt(hInput?.value) || 1080, 400), 8000);
		updateState({ width: w, height: h });
		cb?.();
	};

	wInput?.addEventListener('change', applySize);
	hInput?.addEventListener('change', applySize);

	// Preset buttons inside modal
	document.querySelectorAll('.preset-size-btn').forEach(btn => {
		btn.addEventListener('click', () => {
			const w = parseInt(btn.dataset.w);
			const h = parseInt(btn.dataset.h);
			if (wInput) wInput.value = w;
			if (hInput) hInput.value = h;
			updateState({ width: w, height: h });
			closeModal('presets-modal');
			cb?.();
		});
	});
}

// ─── Modals ───────────────────────────────────────────────────────────────────

function setupModals() {
	// Presets modal
	document.getElementById('open-presets-btn')?.addEventListener('click', () => openModal('presets-modal'));
	document.getElementById('close-presets')?.addEventListener('click', () => closeModal('presets-modal'));
	document.getElementById('presets-overlay')?.addEventListener('click', () => closeModal('presets-modal'));

	// Populate presets
	const presetsGrid = document.getElementById('presets-list');
	if (presetsGrid) {
		presetsGrid.innerHTML = PRESETS.map(p => `
			<button class="preset-size-btn text-left px-4 py-3 bg-slate-800/60 border border-slate-700 hover:border-accent hover:bg-slate-700 rounded-xl transition-all"
					data-w="${p.w}" data-h="${p.h}">
				<div class="text-sm font-semibold text-slate-100">${p.label}</div>
				<div class="text-xs text-slate-400 mt-0.5">${p.w} × ${p.h}px</div>
			</button>`).join('');

		presetsGrid.querySelectorAll('.preset-size-btn').forEach(btn => {
			btn.addEventListener('click', () => {
				const w = parseInt(btn.dataset.w);
				const h = parseInt(btn.dataset.h);
				const wInput = document.getElementById('custom-w');
				const hInput = document.getElementById('custom-h');
				if (wInput) wInput.value = w;
				if (hInput) hInput.value = h;
				updateState({ width: w, height: h });
				closeModal('presets-modal');
			});
		});
	}
}

function openModal(id) {
	document.getElementById(id)?.classList.add('show');
}

function closeModal(id) {
	document.getElementById(id)?.classList.remove('show');
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function syncToggle(id, checked) {
	const el = document.getElementById(id);
	if (el) el.checked = checked;
}

function syncSlider(sliderId, valueId, value, format) {
	const slider = document.getElementById(sliderId);
	const display = document.getElementById(valueId);
	if (slider) slider.value = value;
	if (display) display.textContent = format ? format(value) : value;
}

function setupSlider(sliderId, valueId, onChange, format) {
	const slider = document.getElementById(sliderId);
	const display = document.getElementById(valueId);
	if (!slider) return;
	slider.addEventListener('input', () => {
		if (display) display.textContent = format ? format(slider.value) : slider.value;
		onChange(slider.value);
	});
}

function populateFontSelect(id, fonts, selected, onChange) {
	const select = document.getElementById(id);
	if (!select) return;
	select.innerHTML = fonts.map(f =>
		`<option value="${f}" ${f === selected ? 'selected' : ''} style="font-family:'${f}'">${f}</option>`
	).join('');
	select.addEventListener('change', () => onChange(select.value));
}

function setSelectValue(id, value) {
	const el = document.getElementById(id);
	if (el) el.value = value;
}
