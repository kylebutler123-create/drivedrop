// Parse a closed set of fields. Payloads never control a URL or supply script.
export const productionOrigin = 'https://moveamotor.co.uk';
export const threadPattern = /^[a-z0-9-]{8,70}$/i;
export function conversationId(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const {type, quoteId} = data as Record<string, unknown>;
  return type === 'conversation' && typeof quoteId === 'string' && threadPattern.test(quoteId) ? quoteId : null;
}
export function trustedPage(url: string) {
  try {
    const u = new URL(url);
    return u.origin === productionOrigin && !u.username && !u.password;
  } catch { return false; }
}
export function inMarketplace(body: string) {
  return '(function(){if(window===window.top&&location.origin===' + JSON.stringify(productionOrigin) + '){' + body + '}})();true;';
}
export function openThread(id: string) {
  if (!threadPattern.test(id)) return '';
  return inMarketplace("window.dispatchEvent(new CustomEvent('mam-chat',{detail:" + JSON.stringify(id) + '}));');
}
export function linkDevice(binding: string, platform: string, token: string | null) {
  const body = JSON.stringify({action: 'pushDevice', binding, platform, token});
  // Use the existing first-party session in the WebView. Never read its cookie.
  return inMarketplace(`
    const report = ok => window.ReactNativeWebView.postMessage('mam-linked:' + ${JSON.stringify(binding)} + ':' + (ok ? 'yes' : 'no'));
    fetch('/api/market',{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',
      headers:{'content-type':'application/json','x-moveamotor':'web'},body:${JSON.stringify(body)}})
      .then(r=>r.json()).then(data=>report(data.ok===true)).catch(()=>report(false));
  `);
}
