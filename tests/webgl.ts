// Playwright's Windows Chromium can use the same D3D11 path as a desktop player.
export const angle = process.platform === 'win32' && process.env.OUTRUN_GPU !== '0' ? 'd3d11' : 'swiftshader';

// Only change wall time for renderer-bound checks. The game's simulation step
// is capped, so one slow software frame cannot advance the whole elapsed time.
export const renderTimeout = (gpuMs: number, softwareMs: number) => angle === 'swiftshader' ? softwareMs : gpuMs;
