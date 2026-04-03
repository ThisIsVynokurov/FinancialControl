/**
 * Supported types of CVD
 */
export const CVD_TYPES = {
    PROTANOPIA: "protanopia",
    DEUTERANOPIA: "deuteranopia",
    TRITANOPIA: "tritanopia"
};

/**
 * Machado et al. transformation matrices
 */
const MACHADO_MATRICES = {
    protanopia: [
        0.152286, 1.052583, -0.204868,
        0.114503, 0.786281, 0.099216,
        -0.003882, -0.048116, 1.051998
    ],
    deuteranopia: [
        0.367322, 0.860646, -0.227968,
        0.280085, 0.672501, 0.047413,
        -0.011820, 0.042940, 0.968881
    ],
    tritanopia: [
        1.255528, -0.076749, -0.178779,
        -0.078411, 0.930809, 0.147602,
        0.004733, 0.691367, 0.303900
    ]
};

/**
 * Convert sRGB to linear RGB by removing gamma correction
 */
const srgbToLinear = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
};

/**
 * Convert linear RGB back to sRGB 
 */
const linearToSrgb = (c) => {
    const v = Math.max(0, Math.min(1, c)); 
    const s = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
    return Math.round(s * 255);
};

/**
 * Simulate CVD by transforming RGB color using matrix in linear color space
 */
export function simulateCVD(rgb, type) {
    const m = MACHADO_MATRICES[type];
    if (!m) return rgb;

    const rL = srgbToLinear(rgb[0]);
    const gL = srgbToLinear(rgb[1]);
    const bL = srgbToLinear(rgb[2]);

    const rSim = m[0] * rL + m[1] * gL + m[2] * bL;
    const gSim = m[3] * rL + m[4] * gL + m[5] * bL;
    const bSim = m[6] * rL + m[7] * gL + m[8] * bL;

    return [
        linearToSrgb(rSim),
        linearToSrgb(gSim),
        linearToSrgb(bSim)
    ];
}


