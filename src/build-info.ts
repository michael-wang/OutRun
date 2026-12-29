import {version} from '../package.json';

// Vite stamps both values into each entry document. Baking the version into
// shared JS would change every importing chunk on every patch. Tests and
// dev tools without a production document still read the package directly.
export const GAME_VERSION=import.meta.env.PROD
 ? document.querySelector<HTMLMetaElement>('meta[name="outrun-version"]')!.content
 : version;
export const BUILD_COMMIT=globalThis.document?.querySelector?.<HTMLMetaElement>('meta[name="outrun-build"]')?.content||null;
