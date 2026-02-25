import { getState, updateState, addFlight, removeFlight, clearFlights } from '../state.js';
import { lookupAirport, parseFlightInput, computeFlightStats } from '../airports.js';

/**
 * Setup all flight input UI interactions.
 * Should be called once after the DOM is loaded.
 */
export function setupFlightList() {
	const fromInput = document.getElementById('flight-from');
	const toInput = document.getElementById('flight-to');
	const addBtn = document.getElementById('add-flight-btn');
	const pasteArea = document.getElementById('flight-paste');
	const parsePasteBtn = document.getElementById('parse-paste-btn');
	const clearBtn = document.getElementById('clear-flights-btn');
	const fromError = document.getElementById('from-error');
	const toError = document.getElementById('to-error');
	const pasteError = document.getElementById('paste-error');

	// Add single flight
	const tryAddFlight = () => {
		const from = fromInput.value.trim().toUpperCase().slice(0, 3);
		const to = toInput.value.trim().toUpperCase().slice(0, 3);
		let valid = true;

		if (!from || !lookupAirport(from)) {
			showError(fromError, from ? `"${from}" not found` : 'Enter IATA code');
			valid = false;
		} else {
			hideError(fromError);
		}
		if (!to || !lookupAirport(to)) {
			showError(toError, to ? `"${to}" not found` : 'Enter IATA code');
			valid = false;
		} else {
			hideError(toError);
		}
		if (from === to) {
			showError(toError, 'Same as origin');
			valid = false;
		}
		if (!valid) return;

		addFlight({ from, to });
		fromInput.value = '';
		toInput.value = '';
		fromInput.focus();
		hideError(fromError);
		hideError(toError);
	};

	addBtn?.addEventListener('click', tryAddFlight);

	// Enter key support for inputs
	[fromInput, toInput].forEach(input => {
		input?.addEventListener('keydown', e => {
			if (e.key === 'Enter') tryAddFlight();
			// Auto-uppercase as you type
			if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
				setTimeout(() => { input.value = input.value.toUpperCase(); }, 0);
			}
		});
		input?.addEventListener('input', () => {
			input.value = input.value.toUpperCase();
		});
	});

	// Tab from "from" to "to"
	fromInput?.addEventListener('keydown', e => {
		if (e.key === 'Tab' && !e.shiftKey && fromInput.value.length >= 3) {
			e.preventDefault();
			toInput.focus();
		}
	});

	// Paste multiple flights
	parsePasteBtn?.addEventListener('click', () => {
		const lines = (pasteArea.value || '').split('\n').filter(l => l.trim());
		let added = 0;
		const errors = [];

		lines.forEach((line, i) => {
			const parsed = parseFlightInput(line);
			if (!parsed) {
				errors.push(`Line ${i + 1}: "${line.trim()}" – invalid format`);
				return;
			}
			const a = lookupAirport(parsed.from);
			const b = lookupAirport(parsed.to);
			if (!a) { errors.push(`Line ${i + 1}: "${parsed.from}" not found`); return; }
			if (!b) { errors.push(`Line ${i + 1}: "${parsed.to}" not found`); return; }
			addFlight(parsed);
			added++;
		});

		if (errors.length) {
			pasteError.textContent = errors.slice(0, 3).join(' | ') + (errors.length > 3 ? ` (+${errors.length - 3} more)` : '');
			pasteError.classList.remove('hidden');
		} else {
			pasteError.classList.add('hidden');
		}

		if (added > 0) {
			pasteArea.value = '';
		}
	});

	clearBtn?.addEventListener('click', () => {
		if (confirm('Remove all flights?')) clearFlights();
	});

	// Auto-complete for from/to inputs (show matching airports)
	setupAutocomplete(fromInput, document.getElementById('from-suggestions'));
	setupAutocomplete(toInput, document.getElementById('to-suggestions'));
}

/**
 * Re-render the flight list in the DOM from current state.
 */
export function renderFlightList(state) {
	const listEl = document.getElementById('flight-list');
	const countEl = document.getElementById('flight-count');
	const statsEl = document.getElementById('flight-stats');

	if (!listEl) return;

	const { flights } = state;
	const stats = computeFlightStats(flights);

	// Update count badge
	if (countEl) {
		countEl.textContent = flights.length;
		countEl.classList.toggle('hidden', flights.length === 0);
	}

	// Update stats bar
	if (statsEl && flights.length > 0) {
		statsEl.classList.remove('hidden');
		const distEl = document.getElementById('stat-distance');
		const countryEl = document.getElementById('stat-countries');
		if (distEl) distEl.textContent = formatKm(stats.totalKm) + ' km';
		if (countryEl) countryEl.textContent = stats.countryCount + ' countries';
	} else {
		statsEl?.classList.add('hidden');
	}

	// Render flight items
	listEl.innerHTML = '';
	if (flights.length === 0) {
		listEl.innerHTML = `
			<div class="text-center text-slate-500 text-sm py-6">
				No flights yet.<br>
				<span class="text-xs">Add flights below or paste a list.</span>
			</div>`;
		return;
	}

	flights.forEach(f => {
		const aInfo = lookupAirport(f.from);
		const bInfo = lookupAirport(f.to);
		const aName = aInfo ? aInfo.c || aInfo.n : f.from;
		const bName = bInfo ? bInfo.c || bInfo.n : f.to;

		const item = document.createElement('div');
		item.className = 'flight-item';
		item.dataset.id = f.id;
		item.innerHTML = `
			<div class="flex-1 min-w-0">
				<div class="flex items-center gap-1.5 font-mono text-xs font-bold">
					<span class="text-accent">${f.from}</span>
					<svg class="w-3.5 h-3.5 text-slate-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3"/>
					</svg>
					<span class="text-accent">${f.to}</span>
				</div>
				<div class="text-[10px] text-slate-500 truncate mt-0.5">${aName} → ${bName}</div>
			</div>
			<button class="remove-flight-btn flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-lg hover:bg-red-500/20 hover:text-red-400 text-slate-600 transition-all opacity-0 group-hover:opacity-100" data-id="${f.id}" title="Remove">
				<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"/>
				</svg>
			</button>`;
		listEl.appendChild(item);
	});

	// Remove button handlers
	listEl.querySelectorAll('.remove-flight-btn').forEach(btn => {
		btn.addEventListener('click', e => {
			e.stopPropagation();
			removeFlight(btn.dataset.id);
		});
	});
}

// ─── Autocomplete ─────────────────────────────────────────────────────────────

function setupAutocomplete(input, dropdown) {
	if (!input || !dropdown) return;

	let debounce = null;

	input.addEventListener('input', () => {
		clearTimeout(debounce);
		const val = input.value.trim().toUpperCase();
		if (val.length < 2) {
			dropdown.classList.add('hidden');
			return;
		}
		debounce = setTimeout(() => {
			const matches = searchAirports(val, 6);
			if (matches.length === 0) {
				dropdown.classList.add('hidden');
				return;
			}
			dropdown.innerHTML = matches.map(([iata, ap]) => `
				<button class="suggest-item w-full text-left px-3 py-2 hover:bg-slate-700 rounded-lg transition-colors" data-iata="${iata}">
					<span class="font-mono font-bold text-accent text-xs">${iata}</span>
					<span class="text-slate-300 text-xs ml-2">${ap.c || ap.n}</span>
					<span class="text-slate-500 text-[10px] ml-1">${ap.C}</span>
				</button>`).join('');
			dropdown.classList.remove('hidden');

			dropdown.querySelectorAll('.suggest-item').forEach(btn => {
				btn.addEventListener('mousedown', e => {
					e.preventDefault();
					input.value = btn.dataset.iata;
					dropdown.classList.add('hidden');
				});
			});
		}, 200);
	});

	input.addEventListener('blur', () => {
		setTimeout(() => dropdown.classList.add('hidden'), 200);
	});
}

// ─── Airport Search ───────────────────────────────────────────────────────────

function searchAirports(query, limit = 6) {
	try {
		const { airportData } = window._airportData || {};
		if (!airportData) return [];
		const q = query.toUpperCase();
		const results = [];
		for (const [iata, ap] of Object.entries(airportData)) {
			if (iata.startsWith(q) || ap.c.toUpperCase().startsWith(q) || ap.n.toUpperCase().includes(q)) {
				results.push([iata, ap]);
				if (results.length >= limit) break;
			}
		}
		return results;
	} catch {
		return [];
	}
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function showError(el, msg) {
	if (!el) return;
	el.textContent = msg;
	el.classList.remove('hidden');
}

function hideError(el) {
	if (!el) return;
	el.classList.add('hidden');
}

function formatKm(km) {
	if (km >= 1000000) return (km / 1000000).toFixed(1) + 'M';
	if (km >= 1000) return (km / 1000).toFixed(0) + 'K';
	return km.toString();
}
