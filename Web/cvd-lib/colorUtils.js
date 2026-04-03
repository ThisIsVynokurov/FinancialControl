/**
 * Convert HEX color string to RGB array
 */
export function hexToRgb(hex){
    hex = hex.replace(/^#/, '');

    const bigint = parseInt(hex, 16);

    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;

    return [r, g, b];
}

/**
 * Convert RGB array to HEX color string
 */
export function rgbToHex(rgb){
    const r = Math.round(rgb[0]).toString(16).padStart(2, '0');
    const g = Math.round(rgb[1]).toString(16).padStart(2, '0');
    const b = Math.round(rgb[2]).toString(16).padStart(2, '0');

    return `#${r}${g}${b}`;
}

/**
 * Parse CSS color string into RGB array
 */
export function cssToRgb(color) {
    if (!color) return null;

    if (color.startsWith("#")) {
        return hexToRgb(color);
    }

    if (color.startsWith("rgb")) {
        const values = color.match(/[\d.]+/g);
        if (!values || values.length < 3) return null;
        return [
            parseInt(values[0], 10),
            parseInt(values[1], 10),
            parseInt(values[2], 10)
        ];
    }

    return null;
}

/**
 * Convert RGB array to CSS rgb() string
 */
export function rgbToCss(rgb){
    const r = Math.round(rgb[0]);
    const g = Math.round(rgb[1]);
    const b = Math.round(rgb[2]);

    return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Limit a number to a given range
 */
export function clamp(value, min, max){
    return Math.min(Math.max(value, min), max);
}

/**
 * Normalize RGB values to the range 0-1
 */
export function normalizeRgb(rgb){
    return rgb.map(v => v / 255);
}

/**
 * Convert 0-1 values to 0-255 
 */
export function denormalizeRgb(rgb){
    return rgb.map(v => clamp(Math.round(v*255), 0, 255));
}
