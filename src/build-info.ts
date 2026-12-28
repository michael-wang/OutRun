/** Package build version; an untagged dev version is not a public release. */
export {version as GAME_VERSION} from '../package.json';

// Each document carries its own revision. A new commit alone should not
// invalidate every JS chunk that imports the diagnostics or readout.
export const BUILD_COMMIT=globalThis.document?.querySelector?.<HTMLMetaElement>('meta[name="outrun-build"]')?.content||null;
