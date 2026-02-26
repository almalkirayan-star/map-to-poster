import * as d3geo from 'd3-geo';
import * as d3interpolate from 'd3-interpolate';
import { feature } from 'topojson-client';
import { lookupAirport } from '../airports.js';
import {
	drawBackground,
	drawStars,
	drawGlowArc,
	drawAirportDot,
	drawAirportLabel,
	hexWithAlpha,
} from './effects.js';

/**
 * Render a flat (Natural Earth) world map projection.
 */
export function renderFlat(ctx, w, h, state, theme, worldTopo) {
	// ── 1. Background ────────────────────────────────────────────────────────
	drawBackground(ctx, w, h, theme);

	// ── 2. Stars (only for dark themes) ─────────────────────────────────────
	if (state.showStars) {
		drawStars(ctx, w, h, theme, Math.round(500 * (w / 1080)));
	}

	if (!worldTopo) return;

	const countries = feature(worldTopo, worldTopo.objects.countries);
	const land = feature(worldTopo, worldTopo.objects.land);

	// Padding around edges
	const padX = w * 0.04;
	const padY = h * 0.06;

	const projection = d3geo.geoNaturalEarth1()
		.fitExtent([[padX, padY], [w - padX, h - padY]], { type: 'Sphere' });

	const path = d3geo.geoPath(projection, ctx);

	// ── 3. Ocean ─────────────────────────────────────────────────────────────
	ctx.save();
	ctx.beginPath();
	path({ type: 'Sphere' });
	ctx.fillStyle = theme.water;
	ctx.fill();
	ctx.restore();

	// ── 4. Land ──────────────────────────────────────────────────────────────
	if (state.showCountries) {
		ctx.save();
		ctx.beginPath();
		path(land);
		ctx.fillStyle = theme.land;
		ctx.fill();
		ctx.restore();

		// Country borders
		ctx.save();
		ctx.beginPath();
		path(countries);
		ctx.strokeStyle = theme.landStroke;
		ctx.lineWidth = Math.max(0.3, w / 3500);
		ctx.stroke();
		ctx.restore();
	}

	// ── 5. Graticule ─────────────────────────────────────────────────────────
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

	// Map border
	ctx.save();
	ctx.beginPath();
	path({ type: 'Sphere' });
	ctx.strokeStyle = hexWithAlpha(theme.landStroke, 0.5);
	ctx.lineWidth = Math.max(0.5, w / 2000);
	ctx.stroke();
	ctx.restore();

	// ── 6. Flight arcs ───────────────────────────────────────────────────────
	drawFlightArcs(ctx, projection, state, theme);

	// ── 7. Airport dots + labels ─────────────────────────────────────────────
	if (state.showAirportDots || state.showAirportLabels) {
		drawAirports(ctx, projection, state, theme, w);
	}
}

// ─── Flight Arcs ─────────────────────────────────────────────────────────────

function drawFlightArcs(ctx, projection, state, theme) {
	const { flights, arcStyle, arcWidth, arcGlowIntensity, arcOpacity } = state;
	const scale = ctx.canvas.width / 1080;
	const scaledWidth = arcWidth * scale * 1.5;

	const routeCount = {};
	flights.forEach(f => {
		const key = [f.from, f.to].sort().join('-');
		routeCount[key] = (routeCount[key] || 0) + 1;
	});

	flights.forEach(flight => {
		const a = lookupAirport(flight.from);
		const b = lookupAirport(flight.to);
		if (!a || !b) return;

		const key = [flight.from, flight.to].sort().join('-');
		const freq = routeCount[key] || 1;
		const width = scaledWidth * (1 + (freq - 1) * 0.3);

		// Interpolate great circle
		const interp = geoInterpolate([a.o, a.a], [b.o, b.a]);
		const numSegments = 100;
		const points = [];
		for (let i = 0; i <= numSegments; i++) {
			points.push(interp(i / numSegments));
		}

		// Check if flight crosses antimeridian — if so, split into two arcs
		const segments = splitAtAntimeridian(points);

		segments.forEach(seg => {
			let arcStroke = theme.arcColor;
			if (arcStyle === 'gradient' && seg.length >= 2) {
				const pA = projection(seg[0]);
				const pB = projection(seg[seg.length - 1]);
				if (pA && pB) {
					try {
						const grad = ctx.createLinearGradient(pA[0], pA[1], pB[0], pB[1]);
						grad.addColorStop(0, theme.arcColor);
						grad.addColorStop(1, theme.arcColorEnd);
						arcStroke = grad;
					} catch {
						arcStroke = theme.arcColor;
					}
				}
			}

			const pathFn = (c) => {
				c.beginPath();
				let first = true;
				for (const pt of seg) {
					const px = projection(pt);
					if (!px) continue;
					if (first) { c.moveTo(px[0], px[1]); first = false; }
					else c.lineTo(px[0], px[1]);
				}
			};

			drawGlowArcCustom(ctx, pathFn, arcStroke, theme, arcStyle, width, arcGlowIntensity * scale, arcOpacity);
		});
	});
}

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
			if (!pt) continue;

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

function geoInterpolate(a, b) {
	const toRad = d => d * Math.PI / 180;
	const toDeg = d => d * 180 / Math.PI;
	const [lon1, lat1] = [toRad(a[0]), toRad(a[1])];
	const [lon2, lat2] = [toRad(b[0]), toRad(b[1])];

	return function(t) {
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
		return [toDeg(Math.atan2(y, x)), toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)))];
	};
}

function splitAtAntimeridian(points) {
	const segments = [];
	let current = [];

	for (let i = 0; i < points.length; i++) {
		if (i === 0) {
			current.push(points[i]);
			continue;
		}
		const lon1 = points[i - 1][0];
		const lon2 = points[i][0];
		if (Math.abs(lon2 - lon1) > 180) {
			// Antimeridian crossing
			if (current.length > 1) segments.push(current);
			current = [points[i]];
		} else {
			current.push(points[i]);
		}
	}
	if (current.length > 1) segments.push(current);
	return segments.length > 0 ? segments : [points];
}
