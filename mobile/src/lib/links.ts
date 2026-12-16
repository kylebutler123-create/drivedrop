const configuredOrigin = process.env.EXPO_PUBLIC_API_ORIGIN || 'https://moveamotor.co.uk';
const origin = new URL(configuredOrigin);
export const DEMO_ORIGIN = 'https://qa.moveamotor.co.uk';
export const IS_QA_ENVIRONMENT = origin.origin === DEMO_ORIGIN;
if (origin.protocol !== 'https:' || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash
    || !(origin.hostname === 'moveamotor.co.uk' || IS_QA_ENVIRONMENT || /^drivedrop-[a-z0-9-]+-future-9f39\.vercel\.app$/.test(origin.hostname))) {
  throw new Error('Use the canonical MoveAMotor HTTPS origin or a reviewed MoveAMotor preview.');
}
export const API_ORIGIN = origin.origin;
export const PUBLIC_ORIGIN = API_ORIGIN;
export const TOKEN_KEY = `moveamotor.native.session.${origin.hostname}`;

export function webPath(path: unknown): string | null {
  if (typeof path !== 'string' || !path.startsWith('/') || /[\\\r\n]/.test(path) || path.length > 1000) return null;
  const url = new URL(path, API_ORIGIN);
  if (url.origin !== API_ORIGIN || url.hash || url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin')) return null;
  return url.pathname + url.search;
}

export type WebsiteMode = 'marketplace' | 'demo';

const guidancePages = new Set([
  'https://www.gov.uk/scrapped-and-written-off-vehicles',
  'https://www.gov.uk/sold-bought-vehicle',
  'https://www.legislation.gov.uk/ukpga/1982/45/section/33A',
  'https://www.nidirect.gov.uk/articles/disposal-vehicle-end-its-life',
  'https://ico.org.uk/make-a-complaint/',
]);

function isMarketplaceMap(url: URL): boolean {
  if (url.hostname !== 'www.openstreetmap.org') return false;
  if (url.pathname === '/copyright') return true;
  if (url.pathname === '/') return !url.search && /^#map=12\/-?\d+\.\d{3}\/-?\d+\.\d{3}$/.test(url.hash);
  return url.pathname === '/directions' && !url.hash &&
    /^\?engine=fossgis_osrm_car&route=-?\d+\.\d{3},-?\d+\.\d{3};-?\d+\.\d{3},-?\d+\.\d{3}$/.test(url.search);
}

export function canEnterDemo(value: string, platform: string): boolean {
  if (platform !== 'ios' || API_ORIGIN !== 'https://moveamotor.co.uk') return false;
  try {
    const url = new URL(value);
    return url.origin === API_ORIGIN && !url.username && !url.password && url.pathname === '/login';
  } catch { return false; }
}

export function navigationKind(value: string, mode: WebsiteMode = 'marketplace'): 'internal' | 'external' | 'telephone' | 'email' | 'blocked' {
  try {
    const url = new URL(value);
    if (url.username || url.password) return 'blocked';
    if (mode === 'demo') return url.origin === DEMO_ORIGIN && url.protocol === 'https:' ? 'internal' : 'blocked';
    if (url.protocol === 'tel:' && /^tel:\+?[\d ()-]+$/.test(value)) return 'telephone';
    if (url.protocol === 'mailto:' && /^mailto:[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value)) return 'email';
    if (url.protocol !== 'https:') return 'blocked';
    if (url.origin === API_ORIGIN) return 'internal';
    if (url.port) return 'blocked';
    // Only destinations used by the marketplace may leave the WebView.
    if (guidancePages.has(url.href) || isMarketplaceMap(url)) return 'external';
    if (['checkout.stripe.com', 'connect.stripe.com', 'billing.stripe.com', 'support.stripe.com'].includes(url.hostname)) return 'external';
    if (url.hostname === 'maps.apple.com' || (url.hostname === 'www.google.com' && (url.pathname === '/maps' || url.pathname.startsWith('/maps/')))
      || (url.hostname === 'postcodes.io' && url.pathname === '/docs/licences/')) return 'external';
    return 'blocked';
  } catch { return 'blocked'; }
}

export function mapUrl(address: string, platform: string): string {
  return platform === 'ios'
    ? `https://maps.apple.com/?daddr=${encodeURIComponent(address)}&dirflg=d`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}&travelmode=driving`;
}

export function embeddedNavigationAllowed(value: string, mode: WebsiteMode = 'marketplace'): boolean {
  if (navigationKind(value, mode) === 'internal') return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port
      && ((url.hostname === 'www.google.com' && url.pathname.startsWith('/maps/embed'))
        || (url.hostname === 'www.openstreetmap.org' && url.pathname.startsWith('/export/embed')));
  } catch {return false;}
}
