import { simulateCVD, CVD_TYPES } from "./cvdAlgorithm.js";
import { cssToRgb, rgbToCss } from "./colorUtils.js";

/**
 * Apply CVD simulation to DOM elements that match the selector
 */
export function applyCVDToDOM(selector, type) {
    const elements = document.querySelectorAll(selector);

    elements.forEach(el => {
        if (el.dataset.cvdApplied === "true") return;

        const computedStyle = getComputedStyle(el);
        const isSvg = el instanceof SVGElement;

        if (isSvg) {
            if (!el.dataset.originalFill) {
                const inline = el.getAttribute('fill');
                el.dataset.originalFill = inline || computedStyle.fill || '';
            }

            if (!el.dataset.originalStroke) {
                const inline = el.getAttribute('stroke');
                el.dataset.originalStroke = inline || computedStyle.stroke || '';
            }

        } else {
            if (!el.dataset.originalBg) {
                const inline = el.style.backgroundColor;
                el.dataset.originalBg = inline || computedStyle.backgroundColor || '';
            }

            if (!el.dataset.originalColor) {
                const inline = el.style.color;
                el.dataset.originalColor = inline || computedStyle.color || '';
            }
        }

        if (isSvg) {
            if (el.dataset.originalFill && el.dataset.originalFill !== 'none') {
                const fillRgb = cssToRgb(el.dataset.originalFill);
                if (fillRgb) {
                    el.setAttribute('fill', rgbToCss(simulateCVD(fillRgb, type)));
                }
            }

            if (el.dataset.originalStroke && el.dataset.originalStroke !== 'none') {
                const strokeRgb = cssToRgb(el.dataset.originalStroke);
                if (strokeRgb) {
                    el.setAttribute('stroke', rgbToCss(simulateCVD(strokeRgb, type)));
                }
            }

        } else {
            const bg = el.dataset.originalBg;

            if (bg && bg !== 'transparent') {
                const rgb = cssToRgb(bg);

                if (rgb) {
                    const simulated = simulateCVD(rgb, type);

                    if (bg.startsWith('rgba')) {
                        const alpha = bg.match(/[\d.]+\)$/)?.[0]?.replace(')', '') || '1';
                        el.style.backgroundColor = `rgba(${simulated[0]}, ${simulated[1]}, ${simulated[2]}, ${alpha})`;
                    } else {
                        el.style.backgroundColor = rgbToCss(simulated);
                    }
                }
            }

            const textRgb = cssToRgb(el.dataset.originalColor);
            if (textRgb) {
                el.style.color = rgbToCss(simulateCVD(textRgb, type));
            }
        }

        el.dataset.cvdApplied = "true";
    });
}

/**
 * Apply CVD simulation to each pixel of the canvas
 */
export function applyCVDToCanvas(canvas, type){
    if(!(canvas instanceof HTMLCanvasElement)) return;

    const ctx = canvas.getContext('2d');
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;

    for(let i = 0; i < data.length; i += 4){
        const rgb = [data[i], data[i+1], data[i+2]];
        const simulated = simulateCVD(rgb, type);

        data[i] = simulated[0];
        data[i+1] = simulated[1];
        data[i+2] = simulated[2];
    }

    ctx.putImageData(imgData, 0, 0);
}

/**
 * Apply CVD simulation to DOM, SVG and canvas elements
 */
export function applyCVD({svgSelector, htmlSelector, canvasSelector, type}){
    if(svgSelector) applyCVDToDOM(svgSelector, type);
    if(htmlSelector) applyCVDToDOM(htmlSelector, type);

    if(canvasSelector){
        const canvases = document.querySelectorAll(canvasSelector);
        canvases.forEach(c => applyCVDToCanvas(c, type));
    }
}

/**
 * Reset all elements back to their original colors
 */
export function resetCVD() {
    document.querySelectorAll('[data-cvd-applied]').forEach(el => {
        const isSvg = el instanceof SVGElement;

        el.style.backgroundColor = '';
        el.style.color = '';
        el.style.fill = '';
        el.style.stroke = '';

        if (isSvg) {
            if (el.dataset.originalFill !== undefined) {
                el.setAttribute('fill', el.dataset.originalFill);
                delete el.dataset.originalFill;
            }

            if (el.dataset.originalStroke !== undefined) {
                el.setAttribute('stroke', el.dataset.originalStroke);
                delete el.dataset.originalStroke;
            }

        } else {
            if (el.dataset.originalBg !== undefined) {
                el.style.backgroundColor = el.dataset.originalBg;
                delete el.dataset.originalBg;
            }

            if (el.dataset.originalColor !== undefined) {
                el.style.color = el.dataset.originalColor;
                delete el.dataset.originalColor;
            }
        }

        delete el.dataset.cvdApplied;
    });
}

export { CVD_TYPES };
