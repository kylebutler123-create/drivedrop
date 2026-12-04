// Stripe opens in a separate browser on installed phones. The website returns
// to the initiating tab, whose sessionStorage survives cross-origin navigation.
export function openBookingCheckout(url: string, onAppOpen?: () => void) {
  if (/(?:^|\s)MoveAMotor\/\d+(?:\.\d+)*(?:\s|$)/.test(window.navigator.userAgent)) {
    onAppOpen?.();
  } else {
    try {
      window.sessionStorage.setItem('moveamotor.web-checkout-start', String(Date.now()));
    } catch {
      // The return page also has a website link when storage is unavailable.
    }
  }
  window.location.assign(url);
}
