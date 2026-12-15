'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Marks root <html> with `home` only on `/` so the custom Spotly scrollbar shows on
 * the main landing page while all subpages and inner panels hide visual scrollbars.
 */
export default function RouteScrollbarManager() {
  const pathname = usePathname();

  useEffect(() => {
    const scope = pathname === '/' ? 'home' : 'subpage';
    document.documentElement.dataset.routeScope = scope;
  }, [pathname]);

  return null;
}
