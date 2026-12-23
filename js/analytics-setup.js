// Google Analytics 4 setup with consent defaults. Runs in <head>, before gtag.js.
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }

// Analytics storage stays off in the EEA, UK and Switzerland until the visitor accepts.
gtag('consent', 'default', {
  ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', wait_for_update: 500,
  region: ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH']
});
gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
try {
  var savedConsent = localStorage.getItem('analytics_consent');
  if (savedConsent) gtag('consent', 'update', { analytics_storage: savedConsent });
} catch (e) {}

gtag('js', new Date());
// Read the full address before site.js removes the campaign tags, so GA4 still attributes the visit.
var gaConfig = { page_location: window.campaignUrl || window.location.href };
// ?debug_mode=1 sends the session to GA4 DebugView.
if (/[?&]debug_mode=1\b/.test(window.location.search)) gaConfig.debug_mode = true;
gtag('config', 'G-14NEJEX6SZ', gaConfig);
