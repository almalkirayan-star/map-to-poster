// Visual effects: glow arcs, star fields, atmosphere, backgrounds

/**
 * Draw a gradient background matching the theme.
 */
export function drawBackground(ctx, w, h, theme) {
	if (theme.bgGradient) {
		const grad = ctx.createLinearGradient(0, 0, 0, h);
		grad.addColorStop(0, theme.bgGradient[0]);
		grad.addColorStop(1, theme.bgGradient[1]);
		ctx.fillStyle = grad;
	} else {
		ctx.fillStyle = theme.bg;
	}
	ctx.fillRect(0, 0, w, h);
}

/**
 * Draw a seeded star field for dark themes.
 */
export function drawStars(ctx, w, h, theme, count = 700) {
	// Simple LCG seeded random for reproducible star positions
	let seed = 42;
	const rng = () => {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		return seed / 4294967296;
	};

	for (let i = 0; i < count; i++) {
		const x = rng() * w;
		const y = rng() * h;
		const r = rng() * 1.0 + 0.2;
		const alpha = rng() * 0.6 + 0.2;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fillStyle = hexWithAlpha(theme.starColor, alpha);
		ctx.fill();
	}

	// A few brighter larger stars
	seed = 99;
	for (let i = 0; i < 40; i++) {
		const x = rng() * w;
		const y = rng() * h;
		const r = rng() * 1.5 + 1.0;
		const alpha = rng() * 0.4 + 0.5;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fillStyle = hexWithAlpha(theme.starColor, alpha);
		ctx.fill();
		// Subtle cross-hair on bright stars
		ctx.strokeStyle = hexWithAlpha(theme.starColor, alpha * 0.4);
		ctx.lineWidth = 0.5;
		ctx.beginPath();
		ctx.moveTo(x - r * 3, y);
		ctx.lineTo(x + r * 3, y);
		ctx.moveTo(x, y - r * 3);
		ctx.lineTo(x, y + r * 3);
		ctx.stroke();
	}
}

/**
 * Draw the soft atmosphere glow around a globe.
 * cx, cy = globe center, r = globe radius
 */
export function drawAtmosphere(ctx, cx, cy, r, theme) {
	const outerR = r * 1.12;
	const grad = ctx.createRadialGradient(cx, cy, r * 0.92, cx, cy, outerR);
	grad.addColorStop(0, hexWithAlpha(theme.atmosphereColor, theme.atmosphereOpacity));
	grad.addColorStop(0.5, hexWithAlpha(theme.atmosphereColor, theme.atmosphereOpacity * 0.35));
	grad.addColorStop(1, hexWithAlpha(theme.atmosphereColor, 0));
	ctx.beginPath();
	ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
	ctx.fillStyle = grad;
	ctx.fill();
}

/**
 * Draw a glowing arc on the canvas.
 * `pathFn` is a function(ctx) that traces the arc path using ctx.moveTo / ctx.lineTo / ctx.bezierCurveTo etc.
 * We call ctx.stroke() multiple times with different lineWidth and alpha for the glow layers.
 */
export function drawGlowArc(ctx, pathFn, theme, arcStyle, arcWidth, glowIntensity, opacity) {
	const baseW = arcWidth;
	const glow = glowIntensity;

	ctx.save();
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';

	if (arcStyle === 'dashed') {
		ctx.setLineDash([6, 5]);
	} else {
		ctx.setLineDash([]);
	}

	// ── Layer 1: Outermost soft diffuse glow ──────────────────────────────────
	ctx.globalCompositeOperation = 'screen';
	ctx.shadowBlur = glow * 3;
	ctx.shadowColor = theme.glowColor;
	ctx.strokeStyle = hexWithAlpha(theme.glowColor, 0.06);
	ctx.lineWidth = baseW * 10;
	ctx.globalAlpha = 1;
	pathFn(ctx);
	ctx.stroke();

	// ── Layer 2: Medium glow ───────────────────────────────────────────────────
	ctx.shadowBlur = glow * 1.5;
	ctx.strokeStyle = hexWithAlpha(theme.glowColor, 0.15);
	ctx.lineWidth = baseW * 5;
	pathFn(ctx);
	ctx.stroke();

	// ── Layer 3: Inner glow ────────────────────────────────────────────────────
	ctx.shadowBlur = glow * 0.7;
	ctx.strokeStyle = hexWithAlpha(theme.glowColor, 0.35);
	ctx.lineWidth = baseW * 2.5;
	pathFn(ctx);
	ctx.stroke();

	// ── Layer 4: Core arc line (gradient or solid) ────────────────────────────
	ctx.globalCompositeOperation = 'source-over';
	ctx.shadowBlur = glow * 0.4;
	ctx.shadowColor = theme.glowColor;
	ctx.lineWidth = baseW;
	ctx.globalAlpha = opacity;
	pathFn(ctx);
	ctx.stroke();

	// ── Layer 5: Bright white core highlight ──────────────────────────────────
	ctx.shadowBlur = 0;
	ctx.strokeStyle = hexWithAlpha('#ffffff', 0.35);
	ctx.lineWidth = baseW * 0.35;
	ctx.globalAlpha = opacity * 0.6;
	pathFn(ctx);
	ctx.stroke();

	ctx.restore();
}

/**
 * Draw a glowing dot at a projected screen point.
 */
export function drawAirportDot(ctx, x, y, theme, radius = 3) {
	ctx.save();

	// Outer glow
	ctx.globalCompositeOperation = 'screen';
	const grad = ctx.createRadialGradient(x, y, 0, x, y, radius * 4);
	grad.addColorStop(0, hexWithAlpha(theme.dotGlow, 0.5));
	grad.addColorStop(1, hexWithAlpha(theme.dotGlow, 0));
	ctx.fillStyle = grad;
	ctx.beginPath();
	ctx.arc(x, y, radius * 4, 0, Math.PI * 2);
	ctx.fill();

	// Core dot
	ctx.globalCompositeOperation = 'source-over';
	ctx.beginPath();
	ctx.arc(x, y, radius, 0, Math.PI * 2);
	ctx.fillStyle = theme.dotColor;
	ctx.shadowColor = theme.dotGlow;
	ctx.shadowBlur = radius * 3;
	ctx.fill();

	// White center
	ctx.beginPath();
	ctx.arc(x, y, radius * 0.4, 0, Math.PI * 2);
	ctx.fillStyle = 'rgba(255,255,255,0.8)';
	ctx.shadowBlur = 0;
	ctx.fill();

	ctx.restore();
}

/**
 * Draw an airport IATA label.
 */
export function drawAirportLabel(ctx, x, y, iata, theme, canvasW, canvasH) {
	const fontSize = Math.max(9, Math.min(14, canvasW / 100));
	ctx.save();
	ctx.font = `600 ${fontSize}px "Outfit", sans-serif`;
	ctx.fillStyle = theme.labelColor;
	ctx.shadowColor = theme.bg;
	ctx.shadowBlur = 4;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'top';
	ctx.globalAlpha = 0.9;

	// Offset label so it doesn't overlap the dot
	const offsetY = fontSize * 0.3;
	ctx.fillText(iata, x, y + offsetY + 4);
	ctx.restore();
}

/**
 * Draw the typographic overlay with title, subtitle, and stats.
 */
export function drawOverlay(ctx, w, h, state, stats, theme) {
	if (state.overlayPosition === 'none') return;

	const scale = w / 1080;
	const atBottom = state.overlayPosition === 'bottom';
	const paddingY = 52 * scale;
	const paddingX = 64 * scale;

	// Overlay background pill
	const lines = [];
	if (state.showTitle && state.titleText) lines.push('title');
	if (state.showSubtitle && state.subtitleText) lines.push('subtitle');
	const hasStats = state.showFlightCount || state.showDistanceTotal || state.showCountriesCount;

	if (lines.length === 0 && !hasStats) return;

	const titleSize = 48 * scale;
	const subtitleSize = 22 * scale;
	const statsSize = 18 * scale;
	const statLabelSize = 10 * scale;

	// Calculate total height for bg pill
	let contentH = 0;
	if (state.showTitle && state.titleText) contentH += titleSize + 8 * scale;
	if (state.showSubtitle && state.subtitleText) contentH += subtitleSize + 12 * scale;
	if (hasStats) contentH += statsSize + statLabelSize + 24 * scale;

	const bgPadY = 20 * scale;
	const bgH = contentH + bgPadY * 2;
	const bgW = w - paddingX * 1.2;
	const bgX = (w - bgW) / 2;
	const bgY = atBottom ? h - bgH - paddingY : paddingY;

	// Draw frosted pill
	ctx.save();
	ctx.globalAlpha = 0.85;
	roundRect(ctx, bgX, bgY, bgW, bgH, 18 * scale);
	ctx.fillStyle = theme.overlayBg;
	ctx.fill();
	ctx.globalAlpha = 1;

	let curY = bgY + bgPadY;

	// Title
	if (state.showTitle && state.titleText) {
		ctx.font = `700 ${titleSize}px "${state.titleFont}", serif`;
		ctx.fillStyle = theme.textPrimary;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'top';
		ctx.shadowColor = 'rgba(0,0,0,0.5)';
		ctx.shadowBlur = 8;
		ctx.fillText(state.titleText, w / 2, curY);
		curY += titleSize + 8 * scale;
	}

	// Subtitle
	if (state.showSubtitle && state.subtitleText) {
		ctx.font = `400 ${subtitleSize}px "${state.statsFont}", sans-serif`;
		ctx.fillStyle = theme.textSecondary;
		ctx.shadowBlur = 4;
		ctx.fillText(state.subtitleText, w / 2, curY);
		curY += subtitleSize + 12 * scale;
	}

	// Stats row
	if (hasStats) {
		curY += 6 * scale;
		const statItems = [];
		if (state.showFlightCount) statItems.push({ value: stats.flightCount.toString(), label: 'FLIGHTS' });
		if (state.showDistanceTotal) statItems.push({ value: formatKm(stats.totalKm), label: 'KM FLOWN' });
		if (state.showCountriesCount) statItems.push({ value: stats.countryCount.toString(), label: 'COUNTRIES' });

		const colW = bgW / statItems.length;
		statItems.forEach((item, i) => {
			const cx = bgX + colW * i + colW / 2;

			// Divider
			if (i > 0) {
				ctx.beginPath();
				ctx.moveTo(bgX + colW * i, curY);
				ctx.lineTo(bgX + colW * i, curY + statsSize + statLabelSize + 8 * scale);
				ctx.strokeStyle = hexWithAlpha(theme.textSecondary, 0.2);
				ctx.lineWidth = 1;
				ctx.stroke();
			}

			ctx.font = `700 ${statsSize}px "${state.statsFont}", sans-serif`;
			ctx.fillStyle = theme.textPrimary;
			ctx.textAlign = 'center';
			ctx.shadowBlur = 4;
			ctx.fillText(item.value, cx, curY);

			ctx.font = `600 ${statLabelSize}px "${state.statsFont}", sans-serif`;
			ctx.fillStyle = hexWithAlpha(theme.textSecondary, 0.8);
			ctx.letterSpacing = '2px';
			ctx.shadowBlur = 0;
			ctx.fillText(item.label, cx, curY + statsSize + 4 * scale);
		});
	}

	ctx.restore();
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function hexWithAlpha(hex, alpha) {
	if (hex.startsWith('rgba') || hex.startsWith('rgb(')) {
		// Already rgb, just wrap
		return hex.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
	}
	const r = parseInt(hex.slice(1, 3), 16);
	const g = parseInt(hex.slice(3, 5), 16);
	const b = parseInt(hex.slice(5, 7), 16);
	return `rgba(${r},${g},${b},${alpha})`;
}

function roundRect(ctx, x, y, w, h, r) {
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.lineTo(x + w - r, y);
	ctx.quadraticCurveTo(x + w, y, x + w, y + r);
	ctx.lineTo(x + w, y + h - r);
	ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
	ctx.lineTo(x + r, y + h);
	ctx.quadraticCurveTo(x, y + h, x, y + h - r);
	ctx.lineTo(x, y + r);
	ctx.quadraticCurveTo(x, y, x + r, y);
	ctx.closePath();
}

function formatKm(km) {
	if (km >= 1000000) return (km / 1000000).toFixed(1) + 'M';
	if (km >= 1000) return Math.round(km / 1000).toLocaleString() + 'K';
	return km.toString();
}
