import * as d3geo from 'd3-geo';
import { feature } from 'topojson-client';
import { lookupAirport } from '../airports.js';
import {
	drawBackground,
	drawStars,
	drawAtmosphere,
	drawGlowArc,
	drawAirportDot,
	drawAirportLabel,
	hexWithAlpha,
} from './effects.js';

/**
 * Render the globe projection onto an offscreen or visible canvas context.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w  canvas width
 * @param {number} h  canvas height
 * @param {object} state  app state
 * @param {object} theme  resolved theme object
 * @param {object} worldTopo  parsed topojson world-110m.json
 */
export function renderGlobe(ctx, w, h, state, theme, worldTopo) {
	const { canvas } = ctx;
	const cx = w / 2;
	const cy = h / 2;

	// Globe radius — slightly smaller to give room for atmosphere
	const r = Math.min(w, h) * 0.42;

	// D3 orthographic projection
	const projection = d3geo.geoOrthographic()
		.scale(r)
		.translate([cx, cy])
		.rotate(state.globeRotation)
		.clipAngle(90);

	const path = d3geo.geoPath(projection, ctx);

	// ── 1. Background ────────────────────────────────────────────────────────
	drawBackground(ctx, w, h, theme);

	// ── 2. Stars ─────────────────────────────────────────────────────────────
	if (state.showStars) {
		drawStars(ctx, w, h, theme, Math.round(600 * (w / 1080)));
	}

	// ── 3. Atmosphere halo ───────────────────────────────────────────────────
	if (state.showAtmosphere) {
		drawAtmosphere(ctx, cx, cy, r, theme);
	}

	// ── 4. Ocean (globe background sphere) ──────────────────────────────────
	ctx.save();
	ctx.beginPath();
	ctx.arc(cx, cy, r, 0, Math.PI * 2);
	const oceanGrad = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, 0, cx, cy, r);
	oceanGrad.addColorStop(0, lighten(theme.water, 0.08));
	oceanGrad.addColorStop(1, theme.water);
	ctx.fillStyle = oceanGrad;
	ctx.fill();
	ctx.restore();

	if (!worldTopo) return;

	const countries = feature(worldTopo, worldTopo.objects.countries);
	const land = feature(worldTopo, worldTopo.objects.land);

	// ── 5. Land masses ───────────────────────────────────────────────────────
	if (state.showCountries) {
		ctx.save();
		ctx.beginPath();
		path(land);
		const landGrad = ctx.createRadialGradient(cx - r * 0.15, cy - r * 0.15, 0, cx, cy, r);
		landGrad.addColorStop(0, lighten(theme.land, 0.06));
		landGrad.addColorStop(1, theme.land);
		ctx.fillStyle = landGrad;
		ctx.fill();
		ctx.restore();

		// Country borders
		ctx.save();
		ctx.beginPath();
		path(countries);
		ctx.strokeStyle = theme.landStroke;
		ctx.lineWidth = Math.max(0.3, w / 3000);
		ctx.stroke();
		ctx.restore();
	}

	// ── 6. Graticule ─────────────────────────────────────────────────────────
	if (state.showGraticules) {
		const graticule = d3geo.geoGraticule()();
		ctx.save();
		ctx.beginPath();
		path(graticule);
		ctx.strokeStyle = theme.graticule;
		ctx.lineWidth = Math.max(0.3, w / 4000);
		ctx.stroke();
		ctx.restore();
	}

	// ── 7. Globe outline rim ─────────────────────────────────────────────────
	ctx.save();
	ctx.beginPath();
	ctx.arc(cx, cy, r, 0, Math.PI * 2);
	ctx.strokeStyle = hexWithAlpha(theme.landStroke, 0.4);
	ctx.lineWidth = Math.max(0.5, w / 1500);
	ctx.stroke();
	ctx.restore();

	// ── 8. Flight arcs ───────────────────────────────────────────────────────
	drawFlightArcs(ctx, projection, state, theme);

	// ── 9. Airport dots + labels ─────────────────────────────────────────────
	if (state.showAirportDots || state.showAirportLabels) {
		drawAirports(ctx, projection, state, theme, w);
	}
}

// ─── Flight Arcs ─────────────────────────────────────────────────────────────

function drawFlightArcs(ctx, projection, state, theme) {
	const { flights, arcStyle, arcWidth, arcGlowIntensity, arcOpacity } = state;
	const scale = ctx.canvas.width / 1080;
	const scaledWidth = arcWidth * scale * 1.5;

	// Count route frequency (same pair = thicker arc)
	const routeCount = {};
	flights.forEach(f => {
		const key = [f.from, f.to].sort().join('-');
		routeCount[key] = (routeCount[key] || 0) + 1;
	});

	flights.forEach((flight, idx) => {
		const a = lookupAirport(flight.from);
		const b = lookupAirport(flight.to);
		if (!a || !b) return;

		const key = [flight.from, flight.to].sort().join('-');
		const freq = routeCount[key] || 1;
		const width = scaledWidth * (1 + (freq - 1) * 0.3);

		// Great circle interpolation
		const interp = geoInterpolate([a.o, a.a], [b.o, b.a]);

		const numSegments = 120;
		const points = [];
		for (let i = 0; i <= numSegments; i++) {
			points.push(interp(i / numSegments));
		}

		// Build a gradient stroke for 'gradient' style
		let arcStroke;
		if (arcStyle === 'gradient') {
			const pA = projection([a.o, a.a]);
			const pB = projection([b.o, b.a]);
			if (pA && pB) {
				try {
					const grad = ctx.createLinearGradient(pA[0], pA[1], pB[0], pB[1]);
					grad.addColorStop(0, theme.arcColor);
					grad.addColorStop(0.5, blendColors(theme.arcColor, theme.arcColorEnd, 0.5));
					grad.addColorStop(1, theme.arcColorEnd);
					arcStroke = grad;
				} catch {
					arcStroke = theme.arcColor;
				}
			}
		}

		// Path function for glow layering
		const pathFn = (c) => {
			c.beginPath();
			let started = false;
			let lastVisible = false;

			for (let i = 0; i < points.length; i++) {
				const pt = projection(points[i]);
				if (!pt) {
					lastVisible = false;
					continue;
				}
				if (!started || !lastVisible) {
					c.moveTo(pt[0], pt[1]);
					started = true;
				} else {
					c.lineTo(pt[0], pt[1]);
				}
				lastVisible = true;
			}
		};

		// Override stroke color for gradient arcs
		const savedArc = theme.arcColor;
		const savedGlow = theme.glowColor;
		if (arcStyle === 'gradient' && arcStroke) {
			// We draw the glow with glowColor, then override core stroke with gradient
			drawGlowArcCustom(ctx, pathFn, arcStroke, theme, arcStyle, width, arcGlowIntensity * scale, arcOpacity);
		} else {
			drawGlowArc(ctx, pathFn, theme, arcStyle, width, arcGlowIntensity * scale, arcOpacity);
		}
	});
}

/**
 * Like drawGlowArc but allows a custom strokeStyle for the core line.
 */
function drawGlowArcCustom(ctx, pathFn, coreStroke, theme, arcStyle, arcWidth, glowIntensity, opacity) {
	const baseW = arcWidth;
	const glow = glowIntensity;

	ctx.save();
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	if (arcStyle === 'dashed') ctx.setLineDash([6, 5]);
	else ctx.setLineDash([]);

	ctx.globalCompositeOperation = 'screen';
	ctx.shadowBlur = glow * 3;
	ctx.shadowColor = theme.glowColor;
	ctx.strokeStyle = hexWithAlpha(theme.glowColor, 0.06);
	ctx.lineWidth = baseW * 10;
	ctx.globalAlpha = 1;
	pathFn(ctx);
	ctx.stroke();

	ctx.shadowBlur = glow * 1.5;
	ctx.strokeStyle = hexWithAlpha(theme.glowColor, 0.15);
	ctx.lineWidth = baseW * 5;
	pathFn(ctx);
	ctx.stroke();

	ctx.shadowBlur = glow * 0.7;
	ctx.strokeStyle = hexWithAlpha(theme.glowColor, 0.35);
	ctx.lineWidth = baseW * 2.5;
	pathFn(ctx);
	ctx.stroke();

	ctx.globalCompositeOperation = 'source-over';
	ctx.shadowBlur = glow * 0.4;
	ctx.shadowColor = theme.glowColor;
	ctx.strokeStyle = coreStroke;
	ctx.lineWidth = baseW;
	ctx.globalAlpha = opacity;
	pathFn(ctx);
	ctx.stroke();

	ctx.shadowBlur = 0;
	ctx.strokeStyle = hexWithAlpha('#ffffff', 0.3);
	ctx.lineWidth = baseW * 0.3;
	ctx.globalAlpha = opacity * 0.5;
	pathFn(ctx);
	ctx.stroke();

	ctx.restore();
}

// ─── Airport Dots + Labels ───────────────────────────────────────────────────

function drawAirports(ctx, projection, state, theme, canvasW) {
	const seen = new Set();
	const scale = canvasW / 1080;
	const dotR = 3 * scale;

	state.flights.forEach(f => {
		for (const code of [f.from, f.to]) {
			if (seen.has(code)) continue;
			seen.add(code);
			const ap = lookupAirport(code);
			if (!ap) continue;
			const pt = projection([ap.o, ap.a]);
			if (!pt) continue; // behind globe

			if (state.showAirportDots) {
				drawAirportDot(ctx, pt[0], pt[1], theme, dotR);
			}
			if (state.showAirportLabels) {
				drawAirportLabel(ctx, pt[0], pt[1], code, theme, canvasW, ctx.canvas.height);
			}
		}
	});
}

// ─── Utility ─────────────────────────────────────────────────────────────────

function lighten(hex, amount) {
	const r = Math.min(255, parseInt(hex.slice(1, 3), 16) + Math.round(255 * amount));
	const g = Math.min(255, parseInt(hex.slice(3, 5), 16) + Math.round(255 * amount));
	const b = Math.min(255, parseInt(hex.slice(5, 7), 16) + Math.round(255 * amount));
	return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function blendColors(hex1, hex2, t) {
	const r1 = parseInt(hex1.slice(1, 3), 16);
	const g1 = parseInt(hex1.slice(3, 5), 16);
	const b1 = parseInt(hex1.slice(5, 7), 16);
	const r2 = parseInt(hex2.slice(1, 3), 16);
	const g2 = parseInt(hex2.slice(3, 5), 16);
	const b2 = parseInt(hex2.slice(5, 7), 16);
	const r = Math.round(r1 + (r2 - r1) * t);
	const g = Math.round(g1 + (g2 - g1) * t);
	const b = Math.round(b1 + (b2 - b1) * t);
	return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

// Fallback great circle interpolator if d3-interpolate doesn't export geoInterpolate
function geoInterpolate(a, b) {
	const [lon1, lat1] = a.map(d => d * Math.PI / 180);
	const [lon2, lat2] = b.map(d => d * Math.PI / 180);
	return function(t) {
		// Slerp
		const d = 2 * Math.asin(Math.sqrt(
			Math.sin((lat2 - lat1) / 2) ** 2 +
			Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2
		));
		if (d === 0) return a;
		const sinD = Math.sin(d);
		const A = Math.sin((1 - t) * d) / sinD;
		const B = Math.sin(t * d) / sinD;
		const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2);
		const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2);
		const z = A * Math.sin(lat1) + B * Math.sin(lat2);
		return [
			Math.atan2(y, x) * 180 / Math.PI,
			Math.atan2(z, Math.sqrt(x * x + y * y)) * 180 / Math.PI,
		];
	};
}
