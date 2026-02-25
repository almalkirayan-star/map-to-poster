const STORAGE_KEY = 'flight-poster:settings';

const SAVED_KEYS = [
	'flights',
	'projection',
	'globeRotation',
	'theme',
	'showAirportDots',
	'showAirportLabels',
	'showCountries',
	'showGraticules',
	'showStars',
	'showAtmosphere',
	'arcWidth',
	'arcOpacity',
	'arcGlowIntensity',
	'arcStyle',
	'showTitle',
	'titleText',
	'showSubtitle',
	'subtitleText',
	'showFlightCount',
	'showDistanceTotal',
	'showCountriesCount',
	'overlayPosition',
	'titleFont',
	'statsFont',
	'width',
	'height',
];

const defaultState = {
	// Flights
	flights: [
		{ id: 'demo1', from: 'JFK', to: 'LHR' },
		{ id: 'demo2', from: 'LHR', to: 'DXB' },
		{ id: 'demo3', from: 'DXB', to: 'SIN' },
		{ id: 'demo4', from: 'SIN', to: 'SYD' },
		{ id: 'demo5', from: 'LAX', to: 'NRT' },
		{ id: 'demo6', from: 'CDG', to: 'GRU' },
	],

	// Projection
	projection: 'globe',         // 'globe' | 'flat'
	globeRotation: [-15, -20],   // [lambda, phi]

	// Theme
	theme: 'deep_space',

	// Visual toggles
	showAirportDots: true,
	showAirportLabels: true,
	showCountries: true,
	showGraticules: false,
	showStars: true,
	showAtmosphere: true,

	// Arc style
	arcWidth: 1.5,
	arcOpacity: 0.9,
	arcGlowIntensity: 18,
	arcStyle: 'gradient',       // 'gradient' | 'solid' | 'dashed'

	// Stats overlay
	showTitle: true,
	titleText: 'My Journeys',
	showSubtitle: false,
	subtitleText: '2024',
	showFlightCount: true,
	showDistanceTotal: true,
	showCountriesCount: true,
	overlayPosition: 'bottom',  // 'top' | 'bottom' | 'none'

	// Typography
	titleFont: 'Playfair Display',
	statsFont: 'Outfit',

	// Canvas dimensions
	width: 1080,
	height: 1080,

	// Internal
	isExporting: false,
};

let state = { ...defaultState };
const subscribers = [];

function loadSaved() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return;
		const saved = JSON.parse(raw);
		SAVED_KEYS.forEach(k => {
			if (saved[k] !== undefined) state[k] = saved[k];
		});
	} catch {
		// ignore corrupt storage
	}
}

function persist() {
	try {
		const toSave = {};
		SAVED_KEYS.forEach(k => { toSave[k] = state[k]; });
		localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
	} catch {
		// ignore
	}
}

export function getState() {
	return state;
}

export function updateState(partial) {
	state = { ...state, ...partial };
	persist();
	subscribers.forEach(fn => fn(state));
}

export function subscribe(fn) {
	subscribers.push(fn);
}

export function addFlight(flight) {
	const id = Math.random().toString(36).slice(2, 9);
	updateState({ flights: [...state.flights, { id, ...flight }] });
}

export function removeFlight(id) {
	updateState({ flights: state.flights.filter(f => f.id !== id) });
}

export function clearFlights() {
	updateState({ flights: [] });
}

loadSaved();
export { state };
