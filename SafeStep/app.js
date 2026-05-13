/* =============================================
   SafeStep — Application Logic
   ============================================= */

'use strict';

// ─── Constants ────────────────────────────────
const STORAGE_KEY = 'safestep_reports';
const STORAGE_ALERTS_KEY = 'safestep_alert_reports';
const STORAGE_A11Y_KEY = 'safestep_a11y';
const STORAGE_RATE_LIMIT_KEY = 'safestep_last_report_ts';
const STORAGE_LANG_KEY = 'safestep_lang';
const STORAGE_ONBOARDING_KEY = 'safestep_hide_onboarding';
const REPORT_RATE_LIMIT_MS = 45_000;
const MODERATION_FLAG_THRESHOLD = 3;
const RISK_RADIUS_METERS = 250;
const ALERT_REVIEW_DAYS = 21;
const ALERT_CONFIDENCE_MIN = 60;
const ROUTE_ALERT_RADIUS_METERS = 300;

const TYPE_META = {
  lit:    { labelKey: 'type.lit',    lucideIcon: 'sun',            markerClass: 'marker-lit',    badgeClass: 'lit'    },
  refuge: { labelKey: 'type.refuge', lucideIcon: 'store',          markerClass: 'marker-refuge', badgeClass: 'refuge' },
  alert:  { labelKey: 'type.alert',  lucideIcon: 'triangle-alert', markerClass: 'marker-alert',  badgeClass: 'alert'  },
};

const I18N = {
  fr: {
    app: {
      title: 'SafeStep — Rentrer sereinement',
      skipToMap: 'Aller a la carte',
      tagline: 'Cartographie communautaire de la securite',
    },
    onboarding: {
      close: 'Fermer',
      kicker: 'SafeStep',
      title: 'Bienvenue',
      intro: 'Voici comment fonctionne l\'application pour contribuer rapidement et en securite.',
      step1: 'Cliquez sur la carte pour signaler un lieu.',
      step2: 'Choisissez le type: zone eclairee, refuge, ou zone a eviter.',
      step3: 'Ajoutez des details utiles puis publiez.',
      step4: 'Utilisez filtres, trajet sur et alertes zone pour vous orienter.',
      start: 'Commencer',
      dontShow: 'Ne plus afficher',
    },
    nav: {
      safeRoute: 'Trajet sur',
      zoneAlerts: 'Alertes zone',
      accessibility: 'Accessibilite',
      statistics: 'Statistiques',
      reportPlace: 'Signaler un lieu',
      language: 'Langue',
    },
    type: {
      lit: 'Zone eclairee',
      refuge: 'Commerce refuge',
      alert: 'Zone a eviter',
    },
    route: {
      title: 'Trajet le plus sur',
      hintIdle: 'Activez le mode puis cliquez sur la carte pour choisir une destination.',
      hintCalculated: 'Trajet calcule. Cliquez ailleurs pour recalculer.',
      hintChooseNew: 'Cliquez sur la carte pour choisir une nouvelle destination.',
      hintActive: 'Mode actif: cliquez sur la carte pour choisir la destination.',
      modeOn: 'Mode trajet sur actif.',
      modeOff: 'Mode trajet sur desactive.',
      clear: 'Effacer',
      distance: 'Distance',
      risk: 'Risque',
      riskLow: 'Faible',
      riskMedium: 'Moyen',
      riskHigh: 'Eleve',
    },
    a11y: {
      title: 'Accessibilite',
      highContrast: 'Contraste eleve',
      largeText: 'Texte agrandi',
      colorMode: 'Mode daltonien',
      normal: 'Normal',
      deuteranopia: 'Deuteranopie',
      protanopia: 'Protanopie',
      tritanopia: 'Tritanopie',
      applied: 'Reglage accessibilite applique.',
      modeToast: 'Mode daltonien: {mode}',
    },
    sidebar: {
      searchPlaceholder: 'Rechercher une rue, un quartier…',
      filterByType: 'Filtrer par type',
      all: 'Tout',
      recentReports: 'Signalements recents',
      legend: 'Legende',
      emptyNoQuery: 'Aucun signalement encore.<br/>Soyez la premiere a contribuer&nbsp;!',
      emptyQuery: 'Aucun resultat pour « {query} »',
      trust: 'Confiance {trust}%{stale}{pending}',
      staleTag: ' · a verifier',
      pendingTag: ' · moderation',
      centerTitle: 'Centrer sur ce lieu',
      ariaView: 'Voir {name}',
    },
    legend: {
      lit: 'Zone bien eclairee',
      refuge: 'Commerce refuge',
      alert: 'Zone a eviter',
    },
    map: {
      clickHint: 'Cliquez sur la carte pour signaler un lieu',
      centerLabel: 'Centre de la carte actuelle',
      statsLit: 'Zones eclairees',
      statsRefuge: 'Refuges',
      statsAlert: 'Alertes',
    },
    modal: {
      close: 'Fermer',
      reportTitle: 'Signaler ce lieu',
      type: 'Type de signalement *',
      name: 'Nom du lieu *',
      namePlaceholder: 'ex: Boulangerie du Coin, Rue de la Paix…',
      description: 'Description (optionnelle)',
      descriptionPlaceholder: 'Precisions utiles : horaires, ambiance, contact…',
      hours: 'Disponibilite / Horaires',
      hoursPlaceholder: 'ex: Lun–Sam 20h–2h, 24h/24…',
      anonymousPublish: 'Publier anonymement',
      captcha: 'Verification anti-spam *',
      captchaPlaceholder: 'Votre reponse',
      cancel: 'Annuler',
      publish: 'Publier le signalement',
      waitBeforeReport: 'Veuillez patienter {seconds} s avant un nouveau signalement.',
      antiSpamError: 'Verification anti-spam incorrecte.',
      published: 'Signalement publie. Merci pour votre contribution.',
      invalidCoords: 'Coordonnees invalides. Reessayez.',
      anonymousName: 'Anonyme',
      captchaQuestion: 'Combien font {a} + {b} ?'
    },
    popup: {
      trust: 'Confiance: {score}% ({votes} vote{plural})',
      stale: 'A verifier: signalement potentiellement obsolete',
      voteUp: 'Toujours valable',
      voteDown: 'A contester',
      flagAbuse: 'Signaler un abus',
      pending: 'En moderation communautaire',
      reportedOn: 'Signale le {date}',
      delete: 'Supprimer ce signalement',
    },
    stats: {
      dashboard: 'Tableau de bord communautaire',
      noReport: 'Aucun signalement pour l\'instant.<br/><strong style="color:var(--ocean-600);">Cliquez sur la carte</strong> pour ajouter le premier lieu !',
      totalReports: 'Signalements totaux',
      reassuringPlaces: 'Lieux securisants',
      litAreas: 'Zones eclairees',
      refugePlaces: 'Commerces refuges',
      avoidAreas: 'Zones a eviter : <strong>{count}</strong>',
      together: 'Ensemble, nous rendons la ville plus sure !',
    },
    notif: {
      riskNearby: 'Zone a risque proche: {name} ({meters} m)',
      notifTitle: 'SafeStep - Alerte de zone',
      geoUnavailable: 'Geolocalisation indisponible sur cet appareil.',
      geoTrackFail: 'Impossible de suivre votre position.',
      geoDenied: 'Autorisation de geolocalisation refusee.',
      zoneOn: 'Alertes de zone activees.',
      zoneOff: 'Alertes de zone desactivees.',
      moderationThanks: 'Signalement envoye en moderation. Merci pour votre vigilance.',
    }
  },
  en: {
    app: {
      title: 'SafeStep — Get Home Safely',
      skipToMap: 'Skip to map',
      tagline: 'Community safety mapping',
    },
    onboarding: {
      close: 'Close',
      kicker: 'SafeStep',
      title: 'Welcome',
      intro: 'Here is how the app works so you can contribute quickly and safely.',
      step1: 'Click on the map to report a place.',
      step2: 'Choose a type: lit area, safe business, or area to avoid.',
      step3: 'Add useful details, then publish.',
      step4: 'Use filters, safe route, and zone alerts to navigate.',
      start: 'Get started',
      dontShow: 'Do not show again',
    },
    nav: {
      safeRoute: 'Safe route',
      zoneAlerts: 'Zone alerts',
      accessibility: 'Accessibility',
      statistics: 'Statistics',
      reportPlace: 'Report a place',
      language: 'Language',
    },
    type: {
      lit: 'Lit area',
      refuge: 'Safe business',
      alert: 'Area to avoid',
    },
    route: {
      title: 'Safest route',
      hintIdle: 'Enable the mode, then click the map to pick a destination.',
      hintCalculated: 'Route calculated. Click elsewhere to recalculate.',
      hintChooseNew: 'Click on the map to pick a new destination.',
      hintActive: 'Mode enabled: click on the map to choose a destination.',
      modeOn: 'Safe route mode enabled.',
      modeOff: 'Safe route mode disabled.',
      clear: 'Clear',
      distance: 'Distance',
      risk: 'Risk',
      riskLow: 'Low',
      riskMedium: 'Medium',
      riskHigh: 'High',
    },
    a11y: {
      title: 'Accessibility',
      highContrast: 'High contrast',
      largeText: 'Large text',
      colorMode: 'Color-blind mode',
      normal: 'Normal',
      deuteranopia: 'Deuteranopia',
      protanopia: 'Protanopia',
      tritanopia: 'Tritanopia',
      applied: 'Accessibility setting applied.',
      modeToast: 'Color-blind mode: {mode}',
    },
    sidebar: {
      searchPlaceholder: 'Search a street, area…',
      filterByType: 'Filter by type',
      all: 'All',
      recentReports: 'Recent reports',
      legend: 'Legend',
      emptyNoQuery: 'No reports yet.<br/>Be the first to contribute!',
      emptyQuery: 'No results for "{query}"',
      trust: 'Trust {trust}%{stale}{pending}',
      staleTag: ' · review needed',
      pendingTag: ' · moderation',
      centerTitle: 'Center on this place',
      ariaView: 'View {name}',
    },
    legend: {
      lit: 'Well-lit area',
      refuge: 'Safe business',
      alert: 'Area to avoid',
    },
    map: {
      clickHint: 'Click on the map to report a place',
      centerLabel: 'Current map center',
      statsLit: 'Lit areas',
      statsRefuge: 'Refuges',
      statsAlert: 'Alerts',
    },
    modal: {
      close: 'Close',
      reportTitle: 'Report this place',
      type: 'Report type *',
      name: 'Place name *',
      namePlaceholder: 'e.g. Main Street Bakery, City Center…',
      description: 'Description (optional)',
      descriptionPlaceholder: 'Useful details: opening times, atmosphere, contacts…',
      hours: 'Availability / Hours',
      hoursPlaceholder: 'e.g. Mon–Sat 8pm–2am, 24/7…',
      anonymousPublish: 'Publish anonymously',
      captcha: 'Anti-spam verification *',
      captchaPlaceholder: 'Your answer',
      cancel: 'Cancel',
      publish: 'Publish report',
      waitBeforeReport: 'Please wait {seconds}s before sending another report.',
      antiSpamError: 'Incorrect anti-spam verification.',
      published: 'Report published. Thanks for your contribution.',
      invalidCoords: 'Invalid coordinates. Please try again.',
      anonymousName: 'Anonymous',
      captchaQuestion: 'What is {a} + {b}?'
    },
    popup: {
      trust: 'Trust: {score}% ({votes} vote{plural})',
      stale: 'Review needed: report may be outdated',
      voteUp: 'Still valid',
      voteDown: 'Dispute',
      flagAbuse: 'Report abuse',
      pending: 'Under community moderation',
      reportedOn: 'Reported on {date}',
      delete: 'Delete this report',
    },
    stats: {
      dashboard: 'Community dashboard',
      noReport: 'No reports yet.<br/><strong style="color:var(--ocean-600);">Click on the map</strong> to add the first one!',
      totalReports: 'Total reports',
      reassuringPlaces: 'Reassuring places',
      litAreas: 'Lit areas',
      refugePlaces: 'Safe businesses',
      avoidAreas: 'Areas to avoid: <strong>{count}</strong>',
      together: 'Together, we make the city safer!',
    },
    notif: {
      riskNearby: 'Nearby risk area: {name} ({meters} m)',
      notifTitle: 'SafeStep - Zone alert',
      geoUnavailable: 'Geolocation is not available on this device.',
      geoTrackFail: 'Unable to track your position.',
      geoDenied: 'Geolocation permission denied.',
      zoneOn: 'Zone alerts enabled.',
      zoneOff: 'Zone alerts disabled.',
      moderationThanks: 'Report sent to moderation. Thanks for your vigilance.',
    }
  }
};

function loadLanguage() {
  const stored = localStorage.getItem(STORAGE_LANG_KEY);
  if (stored === 'fr' || stored === 'en') return stored;
  return navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

function saveLanguage(lang) {
  localStorage.setItem(STORAGE_LANG_KEY, lang);
}

let currentLang = loadLanguage();

function t(key, vars = {}) {
  const parts = key.split('.');
  let value = I18N[currentLang];
  for (const part of parts) {
    if (value && Object.hasOwn(value, part)) {
      value = value[part];
    } else {
      value = key;
      break;
    }
  }

  if (typeof value !== 'string') return String(value);
  return value.replace(/\{(\w+)\}/g, (_, varName) => String(vars[varName] ?? `{${varName}}`));
}

function currentLocale() {
  return currentLang === 'fr' ? 'fr-FR' : 'en-US';
}

function typeLabel(type) {
  return t(TYPE_META[type].labelKey);
}

// Helper: Lucide icon tag
function ic(name, cls = '') {
  return `<i data-lucide="${name}"${cls ? ` class="${cls}"` : ''}></i>`;
}

// ─── State ────────────────────────────────────
let reports  = loadReports();
let markers  = {};          // id → Leaflet marker
let activeFilter = 'all';
let pendingLatLng = null;   // coords of next report
let captchaExpected = null;
let zoneWatchId = null;
const notifiedRiskMap = new Map();
let routeModeActive = false;
let safeRouteLayer = null;
let routeStartMarker = null;
let routeEndMarker = null;

// ─── Map setup ────────────────────────────────
const map = L.map('map', {
  center: [48.8566, 2.3522],   // Paris by default
  zoom: 14,
  zoomControl: false,
  minZoom: 3,
  maxBoundsViscosity: 1.0,
  worldCopyJump: false,
});

const MAP_BOUNDS = L.latLngBounds(
  L.latLng(-85, -180),
  L.latLng(85, 180)
);

map.setMaxBounds(MAP_BOUNDS);

L.control.zoom({ position: 'bottomright' }).addTo(map);

L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
  attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  subdomains: 'abcd',
  maxZoom: 19,
  noWrap: true,
}).addTo(map);

// ─── DOM refs ─────────────────────────────────
const reportList    = document.getElementById('reportList');
const countBadge    = document.getElementById('countBadge');
const statLit       = document.getElementById('statLit');
const statRefuge    = document.getElementById('statRefuge');
const statAlert     = document.getElementById('statAlert');
const mapHint       = document.getElementById('mapHint');
const hintClose     = document.getElementById('hintClose');

// Report modal
const modalBackdrop = document.getElementById('modalBackdrop');
const modalClose    = document.getElementById('modalClose');
const modalCoords   = document.getElementById('modalCoords');
const reportForm    = document.getElementById('reportForm');
const reportName    = document.getElementById('reportName');
const reportDesc    = document.getElementById('reportDesc');
const reportHours   = document.getElementById('reportHours');
const reportAnonymous = document.getElementById('reportAnonymous');
const captchaQuestion = document.getElementById('captchaQuestion');
const captchaAnswer = document.getElementById('captchaAnswer');
const reportRateLimitMsg = document.getElementById('reportRateLimitMsg');
const cancelReport  = document.getElementById('cancelReport');

// Stats modal
const statsBackdrop = document.getElementById('statsBackdrop');
const statsClose    = document.getElementById('statsClose');
const statsGrid     = document.getElementById('statsGrid');
const btnStats      = document.getElementById('btnStats');
const btnZoneNotif  = document.getElementById('btnZoneNotif');
const btnSafeRoute  = document.getElementById('btnSafeRoute');
const btnA11y       = document.getElementById('btnA11y');
const langSelect    = document.getElementById('langSelect');
const a11yPanel     = document.getElementById('a11yPanel');
const toggleContrast = document.getElementById('toggleContrast');
const toggleLargeText = document.getElementById('toggleLargeText');
const colorMode     = document.getElementById('colorMode');
const toastStack    = document.getElementById('toastStack');
const routePanel    = document.getElementById('routePanel');
const routeHintText = document.getElementById('routeHintText');
const routeMetrics  = document.getElementById('routeMetrics');
const btnClearRoute = document.getElementById('btnClearRoute');
const onboardingBackdrop = document.getElementById('onboardingBackdrop');
const onboardingClose = document.getElementById('onboardingClose');
const onboardingStart = document.getElementById('onboardingStart');
const onboardingDontShow = document.getElementById('onboardingDontShow');

// Header button
const btnReport     = document.getElementById('btnReport');

// Filter chips
const chips = document.querySelectorAll('.chip');

// Search
const searchInput   = document.getElementById('searchInput');

function applyStaticTranslations() {
  document.documentElement.lang = currentLang;
  document.title = t('app.title');

  const skipLink = document.querySelector('.skip-link');
  if (skipLink) skipLink.textContent = t('app.skipToMap');

  const brandTagline = document.querySelector('.brand-tagline');
  if (brandTagline) brandTagline.textContent = t('app.tagline');

  const onboardingKicker = document.querySelector('.onboarding-kicker');
  if (onboardingKicker) onboardingKicker.textContent = t('onboarding.kicker');
  const onboardingTitle = document.getElementById('onboardingTitle');
  if (onboardingTitle) onboardingTitle.textContent = t('onboarding.title');
  const onboardingIntro = document.getElementById('onboardingIntro');
  if (onboardingIntro) onboardingIntro.textContent = t('onboarding.intro');
  const onboardingStep1 = document.getElementById('onboardingStep1');
  if (onboardingStep1) onboardingStep1.innerHTML = `<strong>1.</strong> ${t('onboarding.step1')}`;
  const onboardingStep2 = document.getElementById('onboardingStep2');
  if (onboardingStep2) onboardingStep2.innerHTML = `<strong>2.</strong> ${t('onboarding.step2')}`;
  const onboardingStep3 = document.getElementById('onboardingStep3');
  if (onboardingStep3) onboardingStep3.innerHTML = `<strong>3.</strong> ${t('onboarding.step3')}`;
  const onboardingStep4 = document.getElementById('onboardingStep4');
  if (onboardingStep4) onboardingStep4.innerHTML = `<strong>4.</strong> ${t('onboarding.step4')}`;
  if (onboardingStart) onboardingStart.innerHTML = `${ic('compass')} ${t('onboarding.start')}`;
  if (onboardingClose) onboardingClose.setAttribute('aria-label', t('onboarding.close'));
  const onboardingDontShowLabel = document.getElementById('onboardingDontShowLabel');
  if (onboardingDontShowLabel) onboardingDontShowLabel.textContent = t('onboarding.dontShow');

  const langLabel = document.querySelector('.lang-switch');
  if (langLabel) langLabel.textContent = t('nav.language');
  if (langSelect) langSelect.setAttribute('aria-label', t('nav.language'));

  btnSafeRoute.innerHTML = `${ic('route')} ${t('nav.safeRoute')}`;
  btnZoneNotif.innerHTML = `${ic('bell')} ${t('nav.zoneAlerts')}`;
  btnA11y.innerHTML = `${ic('accessibility')} ${t('nav.accessibility')}`;
  btnStats.innerHTML = `${ic('bar-chart-2')} ${t('nav.statistics')}`;
  btnReport.innerHTML = `${ic('plus')} ${t('nav.reportPlace')}`;
  btnClearRoute.innerHTML = `${ic('x')} ${t('route.clear')}`;

  const routeTitle = routePanel.querySelector('h3');
  if (routeTitle) routeTitle.textContent = t('route.title');
  if (!routeModeActive) routeHintText.textContent = t('route.hintIdle');

  const a11yTitle = a11yPanel.querySelector('h3');
  if (a11yTitle) a11yTitle.textContent = t('a11y.title');
  const a11yRows = a11yPanel.querySelectorAll('.a11y-row');
  if (a11yRows[0]) {
    const node = a11yRows[0].lastChild;
    if (node && node.nodeType === Node.TEXT_NODE) node.textContent = ` ${t('a11y.highContrast')}`;
  }
  if (a11yRows[1]) {
    const node = a11yRows[1].lastChild;
    if (node && node.nodeType === Node.TEXT_NODE) node.textContent = ` ${t('a11y.largeText')}`;
  }
  if (a11yRows[2]) {
    const firstNode = a11yRows[2].firstChild;
    if (firstNode && firstNode.nodeType === Node.TEXT_NODE) firstNode.textContent = `${t('a11y.colorMode')} `;
  }
  const modeOptions = colorMode?.querySelectorAll('option');
  if (modeOptions?.length === 4) {
    modeOptions[0].textContent = t('a11y.normal');
    modeOptions[1].textContent = t('a11y.deuteranopia');
    modeOptions[2].textContent = t('a11y.protanopia');
    modeOptions[3].textContent = t('a11y.tritanopia');
  }

  searchInput.placeholder = t('sidebar.searchPlaceholder');
  const sectionLabels = document.querySelectorAll('.section-label');
  if (sectionLabels[0]) sectionLabels[0].textContent = t('sidebar.filterByType');
  if (chips[0]) chips[0].textContent = t('sidebar.all');
  if (chips[1]) chips[1].innerHTML = `${ic('sun')} ${t('type.lit')}`;
  if (chips[2]) chips[2].innerHTML = `${ic('store')} ${t('type.refuge')}`;
  if (chips[3]) chips[3].innerHTML = `${ic('triangle-alert')} ${t('type.alert')}`;

  const recentTitle = document.querySelector('.report-list-section .section-label');
  if (recentTitle && recentTitle.childNodes[0]) {
    recentTitle.childNodes[0].nodeValue = `${t('sidebar.recentReports')} `;
  }

  if (sectionLabels[2]) sectionLabels[2].textContent = t('sidebar.legend');
  const legendItems = document.querySelectorAll('.legend-item');
  if (legendItems[0] && legendItems[0].lastChild) legendItems[0].lastChild.textContent = ` ${t('legend.lit')}`;
  if (legendItems[1] && legendItems[1].lastChild) legendItems[1].lastChild.textContent = ` ${t('legend.refuge')}`;
  if (legendItems[2] && legendItems[2].lastChild) legendItems[2].lastChild.textContent = ` ${t('legend.alert')}`;

  const mapHintTextNode = mapHint.querySelector('span');
  if (mapHintTextNode) mapHintTextNode.innerHTML = `${ic('mouse-pointer')} ${t('map.clickHint')}`;

  statLit.nextElementSibling.textContent = t('map.statsLit');
  statRefuge.nextElementSibling.textContent = t('map.statsRefuge');
  statAlert.nextElementSibling.textContent = t('map.statsAlert');

  modalClose.setAttribute('aria-label', t('modal.close'));
  statsClose.setAttribute('aria-label', t('modal.close'));
  document.getElementById('modalTitle').textContent = t('modal.reportTitle');

  const reportLabels = reportForm.querySelectorAll('label[for]');
  reportLabels.forEach(label => {
    const target = label.getAttribute('for');
    if (target === 'reportTypeLit') label.textContent = t('modal.type');
    if (target === 'reportName') label.textContent = t('modal.name');
    if (target === 'reportDesc') label.textContent = t('modal.description');
    if (target === 'reportHours') label.textContent = t('modal.hours');
    if (target === 'captchaAnswer') label.textContent = t('modal.captcha');
  });

  reportName.placeholder = t('modal.namePlaceholder');
  reportDesc.placeholder = t('modal.descriptionPlaceholder');
  reportHours.placeholder = t('modal.hoursPlaceholder');
  captchaAnswer.placeholder = t('modal.captchaPlaceholder');

  const typeCards = reportForm.querySelectorAll('.type-card-text');
  if (typeCards[0]) typeCards[0].textContent = t('legend.lit');
  if (typeCards[1]) typeCards[1].textContent = t('legend.refuge');
  if (typeCards[2]) typeCards[2].textContent = t('legend.alert');

  const anonymousLabel = reportForm.querySelector('.inline-check');
  if (anonymousLabel) {
    const anonText = Array.from(anonymousLabel.childNodes).find(node => node.nodeType === Node.TEXT_NODE);
    if (anonText) anonText.textContent = ` ${t('modal.anonymousPublish')}`;
  }

  cancelReport.textContent = t('modal.cancel');
  reportForm.querySelector('button[type="submit"]').textContent = t('modal.publish');

  const statsTitle = document.getElementById('statsTitle');
  if (statsTitle) statsTitle.innerHTML = `${ic('bar-chart-2')} ${t('stats.dashboard')}`;

  if (reportAnonymous.checked) {
    reportName.value = t('modal.anonymousName');
  }

  lucide.createIcons();
}

function setLanguage(lang) {
  if (lang !== 'fr' && lang !== 'en') return;
  currentLang = lang;
  saveLanguage(lang);
  applyStaticTranslations();
  prepareCaptcha();
  renderSidebar(searchInput.value);
  updateStats();
  if (!statsBackdrop.hidden) renderStatsModal();
}

function shouldHideOnboarding() {
  return localStorage.getItem(STORAGE_ONBOARDING_KEY) === '1';
}

function saveOnboardingPreference() {
  if (!onboardingDontShow) return;
  localStorage.setItem(STORAGE_ONBOARDING_KEY, onboardingDontShow.checked ? '1' : '0');
}

// ─── Persistence ──────────────────────────────
function parseStorageArray(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normalizeReport(report) {
  const upVotes = Number.isFinite(report?.upVotes) ? report.upVotes : 0;
  const downVotes = Number.isFinite(report?.downVotes) ? report.downVotes : 0;
  const flags = Number.isFinite(report?.flags) ? report.flags : 0;
  const status = flags >= MODERATION_FLAG_THRESHOLD ? 'pending' : 'active';
  return {
    ...report,
    upVotes,
    downVotes,
    flags,
    status,
  };
}

function confidenceScore(report) {
  const totalVotes = report.upVotes + report.downVotes;
  if (totalVotes === 0) return 50;
  return Math.round((report.upVotes / totalVotes) * 100);
}

function isReportVisible(report) {
  return report.status !== 'pending';
}

function reportAgeDays(report) {
  return (Date.now() - report.timestamp) / 86400000;
}

function isObsoleteAlert(report) {
  if (report.type !== 'alert') return false;
  const score = confidenceScore(report);
  const ageDays = reportAgeDays(report);
  const totalVotes = report.upVotes + report.downVotes;
  return ageDays >= ALERT_REVIEW_DAYS && (score < ALERT_CONFIDENCE_MIN || totalVotes < 3);
}

function activeRiskAlerts() {
  return reports.filter(r => r.type === 'alert' && isReportVisible(r) && !isObsoleteAlert(r));
}

function isValidReport(report) {
  return report
    && typeof report.id === 'string'
    && typeof report.timestamp === 'number'
    && Object.hasOwn(TYPE_META, report.type)
    && typeof report.name === 'string'
    && Number.isFinite(report.lat)
    && Number.isFinite(report.lng)
    && report.lat >= -90
    && report.lat <= 90
    && report.lng >= -180
    && report.lng <= 180
    && (report.status === undefined || report.status === 'active' || report.status === 'pending');
}

function loadReports() {
  // Main storage + dedicated alert storage are merged defensively.
  const main = parseStorageArray(STORAGE_KEY);
  const alertOnly = parseStorageArray(STORAGE_ALERTS_KEY);

  const merged = [...main, ...alertOnly]
    .filter(isValidReport)
    .map(normalizeReport)
    .reduce((acc, report) => {
      if (!acc.some(r => r.id === report.id)) acc.push(report);
      return acc;
    }, []);

  return merged.sort((a, b) => b.timestamp - a.timestamp);
}

function saveReports() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    const alerts = reports.filter(r => r.type === 'alert');
    localStorage.setItem(STORAGE_ALERTS_KEY, JSON.stringify(alerts));
  } catch {
    // If storage is unavailable/quota exceeded, app keeps working in-memory.
  }
}

function showToast(message, variant = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast${variant === 'danger' ? ' danger' : ''}`;
  toast.textContent = message;
  toastStack.appendChild(toast);
  setTimeout(() => toast.remove(), 4500);
}

function prepareCaptcha() {
  const a = Math.floor(Math.random() * 8) + 1;
  const b = Math.floor(Math.random() * 8) + 1;
  captchaExpected = a + b;
  captchaQuestion.textContent = t('modal.captchaQuestion', { a, b });
  captchaAnswer.value = '';
}

function remainingRateLimitMs() {
  const lastTs = Number(localStorage.getItem(STORAGE_RATE_LIMIT_KEY) || '0');
  const remaining = REPORT_RATE_LIMIT_MS - (Date.now() - lastTs);
  return Math.max(0, remaining);
}

function markReportSentNow() {
  localStorage.setItem(STORAGE_RATE_LIMIT_KEY, String(Date.now()));
}

function voteReport(id, voteType) {
  reports = reports.map(r => {
    if (r.id !== id || r.status === 'pending') return r;
    if (voteType === 'up') return { ...r, upVotes: r.upVotes + 1 };
    return { ...r, downVotes: r.downVotes + 1 };
  }).map(normalizeReport);
  saveReports();
  renderSidebar(searchInput.value);
  updateStats();
}

function flagReport(id) {
  reports = reports.map(r => {
    if (r.id !== id) return r;
    return normalizeReport({ ...r, flags: r.flags + 1 });
  });
  saveReports();
  renderSidebar(searchInput.value);
  updateStats();
  showToast(t('notif.moderationThanks'));
}

function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = deg => deg * (Math.PI / 180);
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function projectMeters(lat, lng, refLat) {
  const mLat = 111320;
  const mLng = 111320 * Math.cos(refLat * Math.PI / 180);
  return { x: lng * mLng, y: lat * mLat };
}

function pointToSegmentMeters(point, segA, segB) {
  const refLat = (point.lat + segA.lat + segB.lat) / 3;
  const p = projectMeters(point.lat, point.lng, refLat);
  const a = projectMeters(segA.lat, segA.lng, refLat);
  const b = projectMeters(segB.lat, segB.lng, refLat);

  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const apx = p.x - a.x;
  const apy = p.y - a.y;
  const ab2 = abx * abx + aby * aby;
  const t = ab2 === 0 ? 0 : Math.max(0, Math.min(1, (apx * abx + apy * aby) / ab2));
  const cx = a.x + abx * t;
  const cy = a.y + aby * t;
  return Math.hypot(p.x - cx, p.y - cy);
}

function routeDistanceMeters(points) {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += haversineMeters(points[i - 1].lat, points[i - 1].lng, points[i].lat, points[i].lng);
  }
  return total;
}

function routeRiskScore(points) {
  const alerts = activeRiskAlerts();
  let risk = 0;
  for (const alert of alerts) {
    let minDist = Number.POSITIVE_INFINITY;
    for (let i = 1; i < points.length; i += 1) {
      const d = pointToSegmentMeters(
        { lat: alert.lat, lng: alert.lng },
        points[i - 1],
        points[i]
      );
      if (d < minDist) minDist = d;
    }
    if (minDist < ROUTE_ALERT_RADIUS_METERS) {
      const weight = 1 - (minDist / ROUTE_ALERT_RADIUS_METERS);
      risk += weight;
    }
  }
  return risk;
}

function buildCandidateRoutes(start, end) {
  const mid = {
    lat: (start.lat + end.lat) / 2,
    lng: (start.lng + end.lng) / 2,
  };
  const latDiff = end.lat - start.lat;
  const lngDiff = end.lng - start.lng;
  const len = Math.hypot(latDiff, lngDiff) || 1;
  const offsetLat = -(lngDiff / len) * 0.02;
  const offsetLng = (latDiff / len) * 0.02;

  const candidates = [
    [start, end],
    [start, { lat: mid.lat + offsetLat, lng: mid.lng + offsetLng }, end],
    [start, { lat: mid.lat - offsetLat, lng: mid.lng - offsetLng }, end],
  ];

  return candidates;
}

function chooseSafestRoute(start, end) {
  const candidates = buildCandidateRoutes(start, end);
  const ranked = candidates.map(points => {
    const distance = routeDistanceMeters(points);
    const risk = routeRiskScore(points);
    const score = risk * 1500 + distance;
    return { points, distance, risk, score };
  });

  ranked.sort((a, b) => a.score - b.score);
  return ranked[0];
}

function clearSafeRoute() {
  if (safeRouteLayer) {
    map.removeLayer(safeRouteLayer);
    safeRouteLayer = null;
  }
  if (routeStartMarker) {
    map.removeLayer(routeStartMarker);
    routeStartMarker = null;
  }
  if (routeEndMarker) {
    map.removeLayer(routeEndMarker);
    routeEndMarker = null;
  }
  routeMetrics.innerHTML = '';
}

function renderSafeRoute(start, end) {
  clearSafeRoute();
  const route = chooseSafestRoute(start, end);

  safeRouteLayer = L.polyline(
    route.points.map(p => [p.lat, p.lng]),
    { color: 'var(--ocean-500)', weight: 5, opacity: 0.9, lineCap: 'round' }
  ).addTo(map);

  routeStartMarker = L.circleMarker([start.lat, start.lng], {
    radius: 6,
    color: 'var(--safe-500)',
    fillColor: 'var(--safe-500)',
    fillOpacity: 1,
    weight: 2,
  }).addTo(map);

  routeEndMarker = L.circleMarker([end.lat, end.lng], {
    radius: 6,
    color: 'var(--ocean-600)',
    fillColor: 'var(--ocean-600)',
    fillOpacity: 1,
    weight: 2,
  }).addTo(map);

  map.fitBounds(safeRouteLayer.getBounds(), { padding: [40, 40] });

  const km = (route.distance / 1000).toFixed(2);
  const riskLabel = route.risk < 0.8 ? t('route.riskLow') : route.risk < 1.8 ? t('route.riskMedium') : t('route.riskHigh');
  routeMetrics.innerHTML = `
    <div class="route-chip">${t('route.distance')}: <strong>${km} km</strong></div>
    <div class="route-chip">${t('route.risk')}: <strong>${riskLabel}</strong></div>
  `;
  routeHintText.textContent = t('route.hintCalculated');
}

function maybeNotifyRisk(lat, lng) {
  const now = Date.now();
  reports
    .filter(r => r.type === 'alert' && isReportVisible(r))
    .forEach(r => {
      const d = haversineMeters(lat, lng, r.lat, r.lng);
      if (d > RISK_RADIUS_METERS) return;

      const key = r.id;
      const last = notifiedRiskMap.get(key) || 0;
      if (now - last < 10 * 60 * 1000) return;

      const msg = t('notif.riskNearby', { name: r.name, meters: Math.round(d) });
      showToast(msg, 'danger');
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(t('notif.notifTitle'), { body: msg });
      }
      notifiedRiskMap.set(key, now);
    });
}

function stopZoneNotifications() {
  if (zoneWatchId !== null) {
    navigator.geolocation.clearWatch(zoneWatchId);
    zoneWatchId = null;
  }
  btnZoneNotif.setAttribute('aria-pressed', 'false');
  btnZoneNotif.classList.remove('active');
}

function startZoneNotifications() {
  if (!navigator.geolocation) {
    showToast(t('notif.geoUnavailable'), 'danger');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    () => {
      zoneWatchId = navigator.geolocation.watchPosition(
        ({ coords }) => maybeNotifyRisk(coords.latitude, coords.longitude),
        () => showToast(t('notif.geoTrackFail'), 'danger'),
        { enableHighAccuracy: true, maximumAge: 15000, timeout: 15000 }
      );
      btnZoneNotif.setAttribute('aria-pressed', 'true');
      btnZoneNotif.classList.add('active');
      showToast(t('notif.zoneOn'));
    },
    () => showToast(t('notif.geoDenied'), 'danger')
  );
}

function toggleZoneNotifications() {
  if (zoneWatchId !== null) {
    stopZoneNotifications();
    showToast(t('notif.zoneOff'));
    return;
  }

  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().finally(startZoneNotifications);
    return;
  }
  startZoneNotifications();
}

function loadA11ySettings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_A11Y_KEY)) || {
      highContrast: false,
      largeText: false,
      colorMode: 'normal',
    };
  } catch {
    return { highContrast: false, largeText: false, colorMode: 'normal' };
  }
}

function saveA11ySettings(settings) {
  localStorage.setItem(STORAGE_A11Y_KEY, JSON.stringify(settings));
}

function refreshMapLayout() {
  requestAnimationFrame(() => {
    map.invalidateSize(false);
    if (map.getZoom() < 3) {
      map.setView([48.8566, 2.3522], 14, { animate: false });
    }
  });
}

function applyA11ySettings(settings) {
  if (!toggleContrast || !toggleLargeText || !colorMode) return;

  const mode = settings.colorMode || 'normal';
  document.body.classList.toggle('a11y-high-contrast', !!settings.highContrast);
  document.body.classList.toggle('a11y-large-text', !!settings.largeText);
  document.body.classList.remove('colorblind-deuteranopia', 'colorblind-protanopia', 'colorblind-tritanopia');
  if (mode !== 'normal') {
    document.body.classList.add(`colorblind-${mode}`);
  }
  document.body.setAttribute('data-color-mode', mode);

  toggleContrast.checked = !!settings.highContrast;
  toggleLargeText.checked = !!settings.largeText;
  colorMode.value = mode;
  refreshMapLayout();
}

function currentA11ySettings() {
  if (!toggleContrast || !toggleLargeText || !colorMode) {
    return { highContrast: false, largeText: false, colorMode: 'normal' };
  }

  return {
    highContrast: toggleContrast.checked,
    largeText: toggleLargeText.checked,
    colorMode: colorMode.value,
  };
}

// ─── Marker helpers ───────────────────────────
function createMarkerIcon(type) {
  const { lucideIcon, markerClass } = TYPE_META[type];
  return L.divIcon({
    className: '',
    html: `<div class="custom-marker ${markerClass}"><i data-lucide="${lucideIcon}"></i></div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -38],
  });
}

function buildPopupHTML(r) {
  const { lucideIcon, badgeClass } = TYPE_META[r.type];
  const label = typeLabel(r.type);
  const date = new Date(r.timestamp).toLocaleDateString(currentLocale(), {
    day: 'numeric', month: 'long', year: 'numeric',
  });
  const score = confidenceScore(r);
  const totalVotes = r.upVotes + r.downVotes;
  const stale = isObsoleteAlert(r);
  return `
    <div class="popup-card">
      <div class="popup-header">
        <span class="popup-icon">${ic(lucideIcon)}</span>
        <span class="popup-name">${escapeHTML(r.name)}</span>
      </div>
      <span class="popup-badge ${badgeClass}">${label}</span>
      ${r.desc  ? `<p class="popup-desc">${escapeHTML(r.desc)}</p>` : ''}
      ${r.hours ? `<p class="popup-hours">${ic('clock')} ${escapeHTML(r.hours)}</p>` : ''}
      <p class="popup-trust">${t('popup.trust', { score, votes: totalVotes, plural: totalVotes > 1 ? 's' : '' })}</p>
      ${stale ? `<p class="popup-status">${t('popup.stale')}</p>` : ''}
      <div class="popup-vote-row">
        <button class="popup-vote-btn" data-vote="up" data-id="${r.id}">${ic('thumbs-up')} ${t('popup.voteUp')}</button>
        <button class="popup-vote-btn" data-vote="down" data-id="${r.id}">${ic('thumbs-down')} ${t('popup.voteDown')}</button>
      </div>
      <button class="popup-vote-btn" data-flag="1" data-id="${r.id}">${ic('shield-alert')} ${t('popup.flagAbuse')}</button>
      ${r.status === 'pending' ? `<p class="popup-status">${t('popup.pending')}</p>` : ''}
      <p class="popup-date">${ic('calendar')} ${t('popup.reportedOn', { date })}</p>
      <button class="popup-delete" data-id="${r.id}">${ic('trash-2')} ${t('popup.delete')}</button>
    </div>
  `;
}

function addMarker(r) {
  const marker = L.marker([r.lat, r.lng], { icon: createMarkerIcon(r.type) })
    .addTo(map)
    .bindPopup(buildPopupHTML(r), { maxWidth: 250 });

  marker.on('popupopen', () => {
    lucide.createIcons();
    // Attach delete handler after popup DOM is ready
    const btn = document.querySelector(`.popup-delete[data-id="${r.id}"]`);
    if (btn) btn.addEventListener('click', () => deleteReport(r.id));

    document.querySelectorAll(`.popup-vote-btn[data-id="${r.id}"][data-vote]`).forEach(btnVote => {
      btnVote.addEventListener('click', () => {
        voteReport(r.id, btnVote.dataset.vote);
        markers[r.id]?.setPopupContent(buildPopupHTML(reports.find(x => x.id === r.id) || r));
        markers[r.id]?.openPopup();
      });
    });

    const flagBtn = document.querySelector(`.popup-vote-btn[data-id="${r.id}"][data-flag]`);
    if (flagBtn) {
      flagBtn.addEventListener('click', () => {
        flagReport(r.id);
        markers[r.id]?.setPopupContent(buildPopupHTML(reports.find(x => x.id === r.id) || r));
        markers[r.id]?.openPopup();
      });
    }
  });

  markers[r.id] = marker;
  lucide.createIcons();
}

function removeMarker(id) {
  if (markers[id]) {
    map.removeLayer(markers[id]);
    delete markers[id];
  }
}

// ─── Core CRUD ────────────────────────────────
function addReport(data) {
  if (!Number.isFinite(data.lat) || !Number.isFinite(data.lng) || data.lat < -90 || data.lat > 90 || data.lng < -180 || data.lng > 180) {
    showToast(t('modal.invalidCoords'), 'danger');
    return;
  }

  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const r = normalizeReport({ id, timestamp: Date.now(), upVotes: 0, downVotes: 0, flags: 0, ...data });
  reports.unshift(r);
  saveReports();
  addMarker(r);
  renderSidebar();
  updateStats();
}

function deleteReport(id) {
  reports = reports.filter(r => r.id !== id);
  saveReports();
  removeMarker(id);
  renderSidebar();
  updateStats();
}

// ─── Sidebar render ───────────────────────────
function renderSidebar(query = '') {
  const q = query.toLowerCase().trim();
  const filtered = reports.filter(r => {
    const matchType  = activeFilter === 'all' || r.type === activeFilter;
    const matchQuery = !q || r.name.toLowerCase().includes(q) || (r.desc || '').toLowerCase().includes(q);
    return isReportVisible(r) && matchType && matchQuery;
  });

  countBadge.textContent = filtered.length;

  // Toggle marker visibility
  reports.forEach(r => {
    const m = markers[r.id];
    if (!m) return;
    const show = isReportVisible(r)
      && (activeFilter === 'all' || r.type === activeFilter)
      && (!q || r.name.toLowerCase().includes(q));
    if (show) { map.addLayer(m); } else { map.removeLayer(m); }
  });

  if (filtered.length === 0) {
    reportList.innerHTML = `
      <li class="empty-state">
        ${ic('map', 'empty-icon')}
        <p>${query ? escapeHTML(t('sidebar.emptyQuery', { query })) : t('sidebar.emptyNoQuery')}</p>
      </li>`;
    lucide.createIcons();
    return;
  }

  reportList.innerHTML = filtered.map(r => {
    const { lucideIcon, badgeClass } = TYPE_META[r.type];
    const label = typeLabel(r.type);
    const date = new Date(r.timestamp).toLocaleDateString(currentLocale(), { day: '2-digit', month: 'short' });
    const trust = confidenceScore(r);
    const stale = isObsoleteAlert(r);
    const staleTag = stale ? t('sidebar.staleTag') : '';
    const pendingTag = r.status === 'pending' ? t('sidebar.pendingTag') : '';
    return `
      <li class="report-item${r.status === 'pending' ? ' pending' : ''}${stale ? ' stale' : ''}" data-id="${r.id}" title="${t('sidebar.centerTitle')}" tabindex="0" role="button" aria-label="${escapeHTML(t('sidebar.ariaView', { name: r.name }))}">
        <span class="report-item-icon">${ic(lucideIcon)}</span>
        <div class="report-item-body">
          <div class="report-item-name">${escapeHTML(r.name)}</div>
          <div class="report-item-meta">${date}${r.hours ? ' · ' + escapeHTML(r.hours) : ''}</div>
          <div class="report-item-meta trust">${t('sidebar.trust', { trust, stale: staleTag, pending: pendingTag })}</div>
        </div>
        <span class="report-item-badge ${badgeClass}">${label}</span>
      </li>`;
  }).join('');

  lucide.createIcons();

  // Click list item → pan map
  reportList.querySelectorAll('.report-item').forEach(li => {
    const openFromList = () => {
      const r = reports.find(x => x.id === li.dataset.id);
      if (r) {
        map.flyTo([r.lat, r.lng], 17, { duration: .8 });
        markers[r.id]?.openPopup();
      }
    };

    li.addEventListener('click', openFromList);
    li.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openFromList();
      }
    });
  });
}

// ─── Stats ────────────────────────────────────
function updateStats() {
  const lit    = reports.filter(r => r.type === 'lit').length;
  const refuge = reports.filter(r => r.type === 'refuge').length;
  const alert  = reports.filter(r => r.type === 'alert').length;
  statLit.textContent    = lit;
  statRefuge.textContent = refuge;
  statAlert.textContent  = alert;
}

function renderStatsModal() {
  const total  = reports.length;
  const lit    = reports.filter(r => r.type === 'lit').length;
  const refuge = reports.filter(r => r.type === 'refuge').length;
  const alert  = reports.filter(r => r.type === 'alert').length;
  const safe   = total ? Math.round(((lit + refuge) / total) * 100) : 0;

  if (total === 0) {
    statsGrid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:32px 16px;color:var(--gray-500);">
        <div style="margin-bottom:12px;">${ic('map')}</div>
        <p style="font-size:14px;line-height:1.6;">${t('stats.noReport')}</p>
      </div>`;
    lucide.createIcons({ nodes: [statsGrid] });
    return;
  }

  statsGrid.innerHTML = `
    <div class="stats-card">
      <div class="s-num">${total}</div>
      <div class="s-label">${t('stats.totalReports')}</div>
    </div>
    <div class="stats-card">
      <div class="s-num">${safe}%</div>
      <div class="s-label">${t('stats.reassuringPlaces')}</div>
    </div>
    <div class="stats-card">
      <div class="s-num" style="color:var(--color-safe)">${lit}</div>
      <div class="s-label">${ic('sun')} ${t('stats.litAreas')}</div>
    </div>
    <div class="stats-card">
      <div class="s-num" style="color:var(--color-safe)">${refuge}</div>
      <div class="s-label">${ic('store')} ${t('stats.refugePlaces')}</div>
    </div>
    <div class="stats-card wide">
      <div class="s-label" style="margin-bottom:6px">${ic('triangle-alert')} ${t('stats.avoidAreas', { count: alert })}</div>
      <div class="progress-bar-wrap">
        <div class="progress-bar" style="width:${Math.round((alert/total)*100)}%; background: linear-gradient(90deg,var(--gold),var(--carmine));"></div>
      </div>
    </div>
    <div class="stats-card wide" style="background:var(--ocean-100);border-color:rgba(69,78,158,.3);">
      <div class="s-label" style="margin-bottom:6px;color:var(--ocean-700);font-weight:600;">
        ${ic('heart')} ${t('stats.together')}
      </div>
      <div class="progress-bar-wrap">
        <div class="progress-bar" style="width:${safe}%"></div>
      </div>
    </div>
  `;
  lucide.createIcons({ nodes: [statsGrid] });
}

// ─── Modal helpers ────────────────────────────
function openModal() {
  modalBackdrop.hidden = false;
  prepareCaptcha();
  reportRateLimitMsg.hidden = true;
  reportName.focus();
}

function closeModal() {
  modalBackdrop.hidden = true;
  reportForm.reset();
  reportName.disabled = false;
  pendingLatLng = null;
  modalCoords.textContent = '';
}

function openStatsModal() {
  renderStatsModal();
  statsBackdrop.hidden = false;
}

function closeStatsModal() {
  statsBackdrop.hidden = true;
}

function openOnboarding() {
  if (!onboardingBackdrop) return;
  if (onboardingDontShow) onboardingDontShow.checked = shouldHideOnboarding();
  onboardingBackdrop.hidden = false;
}

function closeOnboarding() {
  if (!onboardingBackdrop) return;
  saveOnboardingPreference();
  onboardingBackdrop.hidden = true;
}

// ─── Map click ────────────────────────────────
map.on('click', ({ latlng }) => {
  if (routeModeActive) {
    const start = map.getCenter();
    renderSafeRoute({ lat: start.lat, lng: start.lng }, { lat: latlng.lat, lng: latlng.lng });
    return;
  }

  pendingLatLng = latlng;
  modalCoords.textContent = `📍 ${latlng.lat.toFixed(5)}, ${latlng.lng.toFixed(5)}`;
  openModal();
});

// ─── Header "Signaler" button ─────────────────
btnReport.addEventListener('click', () => {
  // Use map center if no point clicked
  pendingLatLng = map.getCenter();
  modalCoords.textContent = `📍 ${t('map.centerLabel')}`;
  openModal();
});

// ─── Form submit ──────────────────────────────
reportForm.addEventListener('submit', e => {
  e.preventDefault();

  const typeEl = reportForm.querySelector('input[name="type"]:checked');
  const isAnonymous = reportAnonymous.checked;
  const nameVal = isAnonymous ? t('modal.anonymousName') : reportName.value.trim();
  const captchaVal = Number(captchaAnswer.value.trim());
  const remainingMs = remainingRateLimitMs();

  // Validation
  let valid = true;
  if (!typeEl) {
    valid = false;
    document.querySelectorAll('.type-card').forEach(c => c.style.borderColor = 'var(--danger-500)');
    setTimeout(() => document.querySelectorAll('.type-card').forEach(c => c.style.borderColor = ''), 1500);
  }
  if (!nameVal) {
    valid = false;
    reportName.classList.add('error');
    reportName.focus();
    setTimeout(() => reportName.classList.remove('error'), 1500);
  }

  if (!Number.isFinite(captchaVal) || captchaVal !== captchaExpected) {
    valid = false;
    captchaAnswer.classList.add('error');
    setTimeout(() => captchaAnswer.classList.remove('error'), 1500);
    showToast(t('modal.antiSpamError'), 'danger');
    prepareCaptcha();
  }

  if (remainingMs > 0) {
    valid = false;
    reportRateLimitMsg.hidden = false;
    reportRateLimitMsg.textContent = t('modal.waitBeforeReport', { seconds: Math.ceil(remainingMs / 1000) });
  }

  if (!valid || !pendingLatLng) return;

  addReport({
    type:  typeEl.value,
    name:  nameVal,
    desc:  reportDesc.value.trim(),
    hours: reportHours.value.trim(),
    lat:   pendingLatLng.lat,
    lng:   pendingLatLng.lng,
  });

  markReportSentNow();
  showToast(t('modal.published'));

  closeModal();

  // Pan to new marker
  map.flyTo([pendingLatLng?.lat ?? map.getCenter().lat, pendingLatLng?.lng ?? map.getCenter().lng], 16, { duration: .6 });
});

// ─── Modal close events ───────────────────────
modalClose.addEventListener('click', closeModal);
cancelReport.addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', e => { if (e.target === modalBackdrop) closeModal(); });

statsClose.addEventListener('click', closeStatsModal);
statsBackdrop.addEventListener('click', e => { if (e.target === statsBackdrop) closeStatsModal(); });

if (onboardingClose) onboardingClose.addEventListener('click', closeOnboarding);
if (onboardingStart) onboardingStart.addEventListener('click', closeOnboarding);
if (onboardingBackdrop) onboardingBackdrop.addEventListener('click', e => { if (e.target === onboardingBackdrop) closeOnboarding(); });

btnStats.addEventListener('click', openStatsModal);
btnZoneNotif.addEventListener('click', toggleZoneNotifications);

btnSafeRoute.addEventListener('click', () => {
  routeModeActive = !routeModeActive;
  btnSafeRoute.classList.toggle('active', routeModeActive);
  btnSafeRoute.setAttribute('aria-pressed', routeModeActive ? 'true' : 'false');
  routePanel.hidden = !routeModeActive;
  if (routeModeActive) {
    routeHintText.textContent = t('route.hintActive');
    showToast(t('route.modeOn'));
  } else {
    clearSafeRoute();
    showToast(t('route.modeOff'));
  }
});

btnClearRoute.addEventListener('click', () => {
  clearSafeRoute();
  routeHintText.textContent = t('route.hintChooseNew');
});

btnA11y.addEventListener('click', () => {
  const next = a11yPanel.hidden;
  a11yPanel.hidden = !next;
  btnA11y.setAttribute('aria-expanded', String(next));
});

reportAnonymous.addEventListener('change', () => {
  if (reportAnonymous.checked) {
    reportName.value = t('modal.anonymousName');
    reportName.disabled = true;
  } else {
    reportName.value = '';
    reportName.disabled = false;
  }
});

[toggleContrast, toggleLargeText].forEach(ctrl => {
  if (!ctrl) return;
  ctrl.addEventListener('change', () => {
    const settings = currentA11ySettings();
    applyA11ySettings(settings);
    saveA11ySettings(settings);
    showToast(t('a11y.applied'));
  });
});

if (colorMode) {
  colorMode.addEventListener('change', () => {
    const settings = currentA11ySettings();
    applyA11ySettings(settings);
    saveA11ySettings(settings);
    showToast(t('a11y.modeToast', { mode: t(`a11y.${settings.colorMode}`) }));
  });
}

// Keyboard: Escape closes modals
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeModal();
    closeStatsModal();
    closeOnboarding();
    a11yPanel.hidden = true;
    btnA11y.setAttribute('aria-expanded', 'false');
  }
});

// ─── Filters ──────────────────────────────────
chips.forEach(chip => {
  chip.addEventListener('click', () => {
    chips.forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    activeFilter = chip.dataset.filter;
    renderSidebar(searchInput.value);
  });
});

// ─── Search ───────────────────────────────────
searchInput.addEventListener('input', () => renderSidebar(searchInput.value));

if (langSelect) {
  langSelect.addEventListener('change', () => setLanguage(langSelect.value));
}

document.addEventListener('click', e => {
  if (a11yPanel.hidden) return;
  const insidePanel = a11yPanel.contains(e.target);
  const onTrigger = btnA11y.contains(e.target);
  if (!insidePanel && !onTrigger) {
    a11yPanel.hidden = true;
    btnA11y.setAttribute('aria-expanded', 'false');
  }
});

// ─── Hint dismiss ─────────────────────────────
hintClose.addEventListener('click', () => mapHint.classList.add('hidden'));
// Auto-hide after 6 s
setTimeout(() => mapHint.classList.add('hidden'), 6000);

// ─── Utility ──────────────────────────────────
function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ─── Bootstrap ────────────────────────────────
(function init() {
  if (langSelect) langSelect.value = currentLang;
  applyStaticTranslations();

  const a11y = loadA11ySettings();
  applyA11ySettings(a11y);

  // Re-save once on startup to migrate older data into dedicated alert storage.
  saveReports();
  reports.forEach(r => addMarker(r));
  renderSidebar();
  updateStats();
  if (!shouldHideOnboarding()) openOnboarding();
  lucide.createIcons();
  refreshMapLayout();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();

// Extra safety for mobile browsers that pause/kill tabs aggressively.
window.addEventListener('pagehide', saveReports);
window.addEventListener('beforeunload', saveReports);
window.addEventListener('resize', refreshMapLayout);
