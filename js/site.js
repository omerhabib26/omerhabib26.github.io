// Analytics events and the consent banner, shared by every page.
(function () {
  'use strict';

  var arrival = { source: 'direct_or_web', variant: '' };

  function track(name, parameters) {
    if (typeof window.gtag !== 'function') return;
    var payload = parameters || {};
    payload.arrival_source = arrival.source;
    if (arrival.variant) payload.cv_variant_seen = arrival.variant;
    window.gtag('event', name, payload);
  }

  function clean(value) { return value.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 40); }

  // A PDF sends no referrer, so links in the CV carry utm tags. Keep the source for the
  // session, attach it to every event, then hide the tags from the address bar.
  function readArrival() {
    var url = new URL(window.location.href);
    var source = url.searchParams.get('utm_source') || '';
    var medium = (url.searchParams.get('utm_medium') || '').toLowerCase();

    if (source) {
      arrival.source = /^(cv|resume)$/i.test(source) || medium === 'pdf' ? 'cv' : clean(source);
      arrival.variant = clean(url.searchParams.get('utm_content') || '');
      try { sessionStorage.setItem('arrival_attribution', arrival.source + '|' + arrival.variant); } catch (e) {}
      track('arrival', {
        cv_variant: arrival.variant || 'unspecified',
        utm_campaign: url.searchParams.get('utm_campaign') || 'none',
        landing_section: (url.hash || '#intro').slice(1)
      });
      Array.from(url.searchParams.keys()).forEach(function (key) {
        if (/^utm_/i.test(key)) url.searchParams.delete(key);
      });
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
      return;
    }
    try {
      var stored = (sessionStorage.getItem('arrival_attribution') || '').split('|');
      arrival.source = stored[0] || 'direct_or_web';
      arrival.variant = stored[1] || '';
    } catch (e) {}
  }
  try { readArrival(); } catch (e) {}

  // Send fixed labels, never email addresses or query strings.
  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a[href]');
    if (!link) return;
    var href = link.getAttribute('href');
    var place = link.closest('footer') ? 'footer' : link.closest('header') ? 'header' : 'content';

    if (/^mailto:/i.test(href)) return track('contact_click', { contact_method: 'email', link_location: place });
    if (/\.pdf(?:[?#]|$)/i.test(href)) return track('cv_click', { link_location: place, cv_version: 'mobile' });
    if (link.dataset.project) return track('project_link_click', { project_name: link.dataset.project, link_location: place });
    if (link.dataset.social) return track('social_click', { platform: link.dataset.social, link_location: place });
    if (link.dataset.certificate) return track('certification_click', { certification_name: link.dataset.certificate, link_location: place });
    if (link.dataset.nav) return track('navigation_click', { section_name: link.dataset.nav, link_location: place });
    if (link.hostname && link.hostname !== window.location.hostname) {
      track('outbound_click', { link_domain: link.hostname, link_location: place });
    }
  });

  // Count a section or project once, after one second in view.
  if ('IntersectionObserver' in window) {
    var timers = new Map();
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var node = entry.target;
        if (!entry.isIntersecting) {
          clearTimeout(timers.get(node));
          timers.delete(node);
        } else if (!timers.has(node)) {
          timers.set(node, setTimeout(function () {
            timers.delete(node);
            if (document.visibilityState !== 'visible') return;
            observer.unobserve(node);
            if (node.dataset.projectView) track('project_view', { project_name: node.dataset.projectView });
            else track('section_view', { section_name: node.dataset.section });
          }, 1000));
        }
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('[data-section], [data-project-view]').forEach(function (node) { observer.observe(node); });
  }

  // Ask for consent in European time zones until the visitor has chosen.
  var banner = document.getElementById('consent');
  var zone = '';
  var choice = null;
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  try { choice = localStorage.getItem('analytics_consent'); } catch (e) {}
  if (banner) {
    if (!choice && /^(Europe\/|Atlantic\/(Reykjavik|Canary|Madeira|Azores)|Asia\/Nicosia)/.test(zone)) banner.hidden = false;
    banner.addEventListener('click', function (event) {
      var value = event.target.getAttribute('data-consent');
      if (!value) return;
      try { localStorage.setItem('analytics_consent', value); } catch (e) {}
      if (typeof window.gtag === 'function') window.gtag('consent', 'update', { analytics_storage: value });
      if (value === 'denied') deleteAnalyticsCookies();
      banner.hidden = true;
    });
  }

  // The privacy page lets visitors change their choice.
  var reset = document.querySelector('[data-consent-reset]');
  if (reset && banner) {
    reset.addEventListener('click', function () {
      banner.hidden = false;
      banner.querySelector('button').focus();
    });
  }

  function deleteAnalyticsCookies() {
    document.cookie.split(';').forEach(function (cookie) {
      var name = cookie.split('=')[0].trim();
      if (!/^_ga/.test(name)) return;
      ['', '; domain=' + location.hostname, '; domain=.' + location.hostname].forEach(function (domain) {
        document.cookie = name + '=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT' + domain;
      });
    });
  }
}());
