/**
 * Fired on a step's container when it becomes visible or hidden, so heavy features
 * (like the 3D preview) can start, pause or free memory. Lives in app/ so features can
 * listen without importing the steps feature.
 */
export const STEP_ENTER = "step:enter";
export const STEP_LEAVE = "step:leave";
