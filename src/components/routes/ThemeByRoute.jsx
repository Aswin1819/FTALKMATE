import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

// The call stage and admin console are dark; everything else is light.
const DARK_PREFIXES = ['/room/', '/admin'];

export default function ThemeByRoute() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const dark = DARK_PREFIXES.some((p) => pathname.startsWith(p));
    document.documentElement.classList.toggle('dark', dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0B0C0F' : '#F8F6F3');
  }, [pathname]);
  return null;
}
