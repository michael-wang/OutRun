import profile from './wr-local-profile.json';

/** Shipped Wild Ridge profile. Production ignores experimental URL switches. */
export function wildRidgeLocalQuery(search = typeof location === 'undefined' ? '' : location.search): URLSearchParams {
 const params = new URLSearchParams(import.meta.env.DEV ? search : "");
 for (const [key, value] of Object.entries(profile)) params.set(key, value);
 return params;
}
