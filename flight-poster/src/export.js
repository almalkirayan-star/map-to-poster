import { render } from './render/canvas.js';

/**
 * Export the current poster as a PNG file.
 * Creates an offscreen canvas at the target resolution, re-renders, and triggers download.
 *
 * @param {object} state  current app state
 * @param {function} onStart   called when export starts (show spinner)
 * @param {function} onEnd     called when export finishes (hide spinner)
 */
export async function exportToPNG(state, onStart, onEnd) {
	onStart?.();

	// Small delay to let spinner render
	await new Promise(r => setTimeout(r, 50));

	try {
		const exportCanvas = document.createElement('canvas');
		exportCanvas.width = state.width;
		exportCanvas.height = state.height;

		render(exportCanvas, state);

		await new Promise((resolve, reject) => {
			exportCanvas.toBlob(blob => {
				if (!blob) { reject(new Error('Canvas export failed')); return; }
				const url = URL.createObjectURL(blob);
				const a = document.createElement('a');
				a.href = url;
				const title = (state.titleText || 'flight-poster')
					.replace(/[^a-z0-9]/gi, '-')
					.toLowerCase()
					.slice(0, 30);
				a.download = `${title}-${state.width}x${state.height}.png`;
				document.body.appendChild(a);
				a.click();
				document.body.removeChild(a);
				URL.revokeObjectURL(url);
				resolve();
			}, 'image/png');
		});
	} catch (err) {
		console.error('Export failed:', err);
		alert('Export failed. Please try again.');
	} finally {
		onEnd?.();
	}
}
