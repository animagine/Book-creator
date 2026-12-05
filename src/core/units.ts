export const POINTS_PER_INCH = 72;
export const MM_PER_INCH = 25.4;

export const inchesToPoints = (inches: number): number => inches * POINTS_PER_INCH;
export const pointsToInches = (points: number): number => points / POINTS_PER_INCH;
export const mmToInches = (mm: number): number => mm / MM_PER_INCH;
