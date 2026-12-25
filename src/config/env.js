// Single source of truth for where the backend lives.
// Dev: leave VITE_API_ORIGIN empty; Vite proxies /api, /ws and /media to Django.
// Prod: set VITE_API_ORIGIN=https://api.example.com (and optionally VITE_WS_ORIGIN).
const trim = (s) => (s || '').replace(/\/+$/, '');

const CONFIGURED_API = trim(import.meta.env.VITE_API_ORIGIN);

// Always absolute, so axios instances with their own baseURL don't prefix it.
export const API_ORIGIN = CONFIGURED_API || window.location.origin;

export const WS_ORIGIN = trim(import.meta.env.VITE_WS_ORIGIN) || (
  CONFIGURED_API
    ? CONFIGURED_API.replace(/^http/, 'ws')
    : `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}`
);

export const apiUrl = (path) => `${API_ORIGIN}${path}`;
export const wsUrl = (path) => `${WS_ORIGIN}${path}`;

export const APP_NAME = 'Parley';
