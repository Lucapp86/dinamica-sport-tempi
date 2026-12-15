(() => {
  'use strict';

  const DATA_URL = './data/team-data.enc.json';
  const STORAGE_KEY = 'dinamica_swim_pw_v1';
  const COACH_STORAGE_KEY = 'dinamica_coach_auth_v1';
  const COACH_PROFILE_STORAGE_KEY = 'dinamica_coach_profile_v1';
  const COACHES_CACHE_STORAGE_KEY = 'dinamica_coaches_cache_v1';
  const COACH_PIN_HASH_PREFIX = 'dinamica_coach_pin_v1:';
  const COMMENTS_STORAGE_KEY = 'dinamica_coach_comments_v1';
  const COACH_AUTHOR_KEY = 'dinamica_coach_author_v1';
  const ATTENDANCE_STORAGE_KEY = 'dinamica_attendance_local_v1';
  const ATTENDANCE_PENDING_OPS_KEY = 'dinamica_attendance_pending_ops_v1';
  const ATTENDANCE_API_URL = '/api/local/attendance';
  const GOALS_STORAGE_KEY = 'dinamica_athlete_goals_v1';
  const GOALS_LOCAL_API_URL = '/api/local/goals';
  const GOALS_EFFECTIVE_FROM = '2026-12-15';
  const TROPHIES_STORAGE_KEY = 'dinamica_athlete_trophies_v1';
  const TROPHIES_LOCAL_API_URL = '/api/local/trophies';
  const TROPHIES_EFFECTIVE_FROM = '2027-01-01';
  const TROPHIES_TRAINING_START = '2027-01-07'; // Pausa 01/01–06/01/2027 esclusa dagli allenamenti
  const DEFAULT_COMMENTS_API_URL =
    'https://script.google.com/macros/s/AKfycbx0kT52raw_Y1jRcYSnlWW9wGjI_TC71QRAcnWcKy-NdXE_77IJOagUSjPZcLxC7ixPNg/exec';

  const STANDARD_GOAL_EVENTS = [
    '25 m Stile libero',
    '25 m Dorso',
    '25 m Rana',
    '25 m Farfalla',
    '50 m Stile libero',
    '50 m Dorso',
    '50 m Rana',
    '50 m Farfalla',
    '100 m Stile libero',
    '100 m Dorso',
    '100 m Rana',
    '100 m Farfalla',
    '100 m Misti',
    '200 m Stile libero',
    '200 m Dorso',
    '200 m Rana',
    '200 m Farfalla',
    '200 m Misti',
    '400 m Stile libero',
    '400 m Misti',
    '800 m Stile libero',
    '1500 m Stile libero'
  ];

  const GREEN_FLAG_SVG =
    '<svg class="green-flag-svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2.5 1.5a.75.75 0 0 1 .75.75v12a.75.75 0 0 1-1.5 0v-12a.75.75 0 0 1 .75-.75Zm1.75 1h8.85a.5.5 0 0 1 .41.78L11.7 6l1.81 2.72a.5.5 0 0 1-.41.78H4.25v-7Z"/></svg>';

  const COACH_TROPHY_PRESETS = {
    impegno: { title: 'Impegno Esemplare', desc: 'Costanza, attenzione e grinta in allenamento', icon: 'flame' },
    atleta_mese: { title: 'Atleta del Mese', desc: 'Riconoscimento speciale dello staff tecnico', icon: 'star' },
    spirito_squadra: { title: 'Spirito di Squadra', desc: 'Energia positiva e sostegno ai compagni', icon: 'team' },
    fair_play: { title: 'Fair Play', desc: 'Correttezza e rispetto dentro e fuori vasca', icon: 'medal' },
    tecnica: { title: 'Miglior Tecnica / Virata', desc: 'Cura esemplare di stile, partenza o virata', icon: 'trophy' },
    superamento: { title: 'Superamento Limiti', desc: 'Grande crescita mentale e sportiva', icon: 'crown' }
  };

  const TROPHY_ICONS_SVG = {
    trophy: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4V2h10v2h4v4c0 2.76-2.05 5.04-4.72 5.42A6.01 6.01 0 0 1 13 16.92V19h4v2H7v-2h4v-2.08a6.01 6.01 0 0 1-3.28-3.5C5.05 13.04 3 10.76 3 8V4h4Zm0 2H5v2c0 1.48.96 2.74 2.29 3.19A6.1 6.1 0 0 1 7 9.5V6Zm10 0v3.5c0 .59-.1 1.15-.29 1.69C18.04 10.74 19 9.48 19 8V6h-2Z"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 2.2c.3 2.5-1.1 4.4-2.4 5.9-1.2 1.4-2.1 2.5-2.1 4.1 0 1.6 1.2 2.9 2.8 3-.9-.9-1.1-2.2-.3-3.3.5-.7 1.3-1.2 1.7-2.1.6 1.2 1.8 2.1 2.2 3.6.5 1.8-.3 3.7-1.9 4.7 3.2-.6 5.5-3.4 5.5-6.8 0-3.9-2.7-6.9-5.5-9.1ZM12 22c-4.1 0-7.5-3.2-7.5-7.4 0-3.2 2-5.9 4.3-8.2-.2 1.7.5 3.1 1.5 4.1-.5-2.3.9-4.7 3.2-6.5-1.7 3.2 1.1 5.1 2.3 7.4.9 1.7.7 4-.4 5.5-.9 1.3-2.1 2.1-3.4 2.1-1.6 0-2.9-1.2-3-2.8-.8 1.2-.6 3 .5 4.1.7.8 1.6 1.7 2.5 1.7Z"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10h-2a8 8 0 1 1-8-8V2Zm0 4a6 6 0 1 0 6 6h-2a4 4 0 1 1-4-4V6Zm0 4a2 2 0 1 0 2 2 2 2 0 0 0-2-2Zm8.3-6.3 1.4 1.4-6.9 6.9-1.4-1.4 6.9-6.9Z"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5-4.8-4.6 6.6-.9L12 2.5Z"/></svg>',
    medal: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 2h4l1 4 1-4h4l-2.5 7h-5L7 2Zm5 8a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm0 2.5-1.1 2.2-2.4.3 1.8 1.7-.4 2.4 2.1-1.1 2.1 1.1-.4-2.4 1.8-1.7-2.4-.3L12 12.5Z"/></svg>',
    wave: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 15.5c1.7 0 2.4-1.2 4-1.2s2.3 1.2 4 1.2 2.4-1.2 4-1.2 2.3 1.2 4 1.2 2.4-1.2 4-1.2v2.4c-1.7 0-2.4 1.2-4 1.2s-2.3-1.2-4-1.2-2.4 1.2-4 1.2-2.3-1.2-4-1.2-2.4 1.2-4 1.2v-2.4Zm0-5.2c1.7 0 2.4-1.2 4-1.2s2.3 1.2 4 1.2 2.4-1.2 4-1.2 2.3 1.2 4 1.2 2.4-1.2 4-1.2v2.4c-1.7 0-2.4 1.2-4 1.2s-2.3-1.2-4-1.2-2.4 1.2-4 1.2-2.3-1.2-4-1.2-2.4 1.2-4 1.2v-2.4Z"/></svg>',
    team: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3Zm-8 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3Zm0 2c-2.67 0-8 1.34-8 4v2h10v-2c0-1.5.75-2.75 1.94-3.62A10.9 10.9 0 0 0 8 13Zm8 0c-.36 0-.73.03-1.1.07 1.3.94 2.1 2.26 2.1 3.93v2h7v-2c0-2.66-5.33-4-8-4Z"/></svg>',
    crown: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 18h18v2H3v-2Zm0-2L5 7l4.5 4L12 5l2.5 6L19 7l2 9H3Z"/></svg>'
  };

  const DEFAULT_COACHES = [
    {
      id: 'luca',
      name: 'Luca',
      displayName: 'Coach Luca',
      role: 'admin',
      pinHash: '72da9755c51e9c00d24e25d838b9a4bed42da1d5a1af14a0d1b21abf9c7d76a2'
    },
    {
      id: 'riccardo',
      name: 'Riccardo',
      displayName: 'Coach Riccardo',
      role: 'coach',
      pinHash: '74e854d74642d9cb609d995551ddd7e27c2629cc6d2c997af471c06b9aba2747'
    }
  ];

  const STROKE_ORDER = ['stile libero', 'dorso', 'rana', 'farfalla', 'misti', 'mista'];

  function todayIsoDate() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const state = {
    envelope: null,
    realDataset: null,
    activeDataset: null,
    currentView: 'athletes',
    selectedCategory: 'ALL',
    selectedGender: 'ALL',
    searchQuery: '',
    selectedAthleteId: null,
    selectedChartEvent: '',
    selectedChartPool: 'ALL',
    selectedSubtab: 'history',
    isCoach: false,
    coachProfile: null,
    coaches: DEFAULT_COACHES.map((c) => ({ ...c })),
    coachesCloudLoaded: false,
    authRole: 'swimmer',
    comments: [],
    editingCommentContext: null,
    goals: [],
    goalsCloudReady: false,
    goalsLocalApiAvailable: false,
    goalsLastFetchAt: 0,
    goalsLastMutationAt: 0,
    editingGoalContext: null,
    simulatedRaces: [],
    trophies: [],
    trophiesCloudReady: false,
    trophiesLocalApiAvailable: false,
    trophiesLastFetchAt: 0,
    trophiesLastMutationAt: 0,
    trophyFilter: 'all',
    trophiesPreview2027: false,
    editingCoachTrophyContext: null,
    attendanceAvailable: false,
    attendanceCloudReady: false,
    attendance: null,
    attendanceDate: todayIsoDate(),
    attendanceLastToday: todayIsoDate(),
    attendanceLastFetchAt: 0,
    attendanceLastMutationAt: 0,
    attendanceCategory: 'ALL',
    attendanceGender: 'ALL',
    attendanceSearch: '',
    attendancePeriod: 'season',
    attendanceSettingsOpen: false,
    attendanceSaveInFlight: false,
    attendanceSavePending: false
  };

  const els = {
    authScreen: document.getElementById('auth-screen'),
    appShell: document.getElementById('app-shell'),
    authForm: document.getElementById('auth-form'),
    passwordInput: document.getElementById('team-password'),
    togglePwBtn: document.getElementById('toggle-pw-btn'),
    rememberPw: document.getElementById('remember-pw'),
    authError: document.getElementById('auth-error'),
    unlockBtn: document.getElementById('unlock-btn'),
    localFallback: document.getElementById('local-file-fallback'),
    roleSwimmerBtn: document.getElementById('role-swimmer-btn'),
    roleCoachBtn: document.getElementById('role-coach-btn'),
    coachPinField: document.getElementById('coach-pin-field'),
    coachPinInput: document.getElementById('coach-pin'),
    coachModeBtn: document.getElementById('coach-mode-btn'),
    coachPinModal: document.getElementById('coach-pin-modal'),
    modalCoachPin: document.getElementById('modal-coach-pin'),
    coachPinError: document.getElementById('coach-pin-error'),
    confirmCoachPinBtn: document.getElementById('confirm-coach-pin-btn'),
    commentModal: document.getElementById('comment-modal'),
    commentRaceSummary: document.getElementById('comment-race-summary'),
    commentAuthor: document.getElementById('comment-author'),
    commentTextarea: document.getElementById('comment-textarea'),
    commentModalStatus: document.getElementById('comment-modal-status'),
    saveCommentBtn: document.getElementById('save-comment-btn'),
    deleteCommentBtn: document.getElementById('delete-comment-btn'),
    quickTags: document.getElementById('quick-tags'),
    clubTitle: document.getElementById('club-title'),
    lastUpdatedText: document.getElementById('last-updated-text'),
    logoutBtn: document.getElementById('logout-btn'),
    statusBanner: document.getElementById('status-banner'),
    navTabs: document.querySelectorAll('.nav-tab'),
    viewAthletes: document.getElementById('view-athletes'),
    viewDetail: document.getElementById('view-detail'),
    viewRelays: document.getElementById('view-relays'),
    viewRanking: document.getElementById('view-ranking'),
    athleteSearch: document.getElementById('athlete-search'),
    genderFilter: document.getElementById('gender-filter'),
    categoryPills: document.getElementById('category-pills'),
    athletesContainer: document.getElementById('athletes-container'),
    backToAthletes: document.getElementById('back-to-athletes'),
    athleteHeaderCard: document.getElementById('athlete-header-card'),
    athleteGoalsCard: document.getElementById('athlete-goals-card'),
    athleteGoalsCounter: document.getElementById('athlete-goals-counter'),
    athleteGoalsSubtitle: document.getElementById('athlete-goals-subtitle'),
    athleteGoalsActions: document.getElementById('athlete-goals-actions'),
    athleteGoalsList: document.getElementById('athlete-goals-list'),
    addGoalBtn: document.getElementById('add-goal-btn'),
    simRaceBtn: document.getElementById('sim-race-btn'),
    clearSimRacesBtn: document.getElementById('clear-sim-races-btn'),
    goalModal: document.getElementById('goal-modal'),
    goalModalTitle: document.getElementById('goal-modal-title'),
    goalAthleteSummary: document.getElementById('goal-athlete-summary'),
    goalEventSelect: document.getElementById('goal-event-select'),
    goalPoolSelect: document.getElementById('goal-pool-select'),
    goalCustomEventWrap: document.getElementById('goal-custom-event-wrap'),
    goalCustomEventInput: document.getElementById('goal-custom-event-input'),
    goalPbReference: document.getElementById('goal-pb-reference'),
    goalTimeInput: document.getElementById('goal-time-input'),
    goalTimePreview: document.getElementById('goal-time-preview'),
    goalNoteInput: document.getElementById('goal-note-input'),
    goalValidFromInfo: document.getElementById('goal-valid-from-info'),
    goalModalStatus: document.getElementById('goal-modal-status'),
    saveGoalBtn: document.getElementById('save-goal-btn'),
    deleteGoalBtn: document.getElementById('delete-goal-btn'),
    simRaceModal: document.getElementById('sim-race-modal'),
    simRaceEvent: document.getElementById('sim-race-event'),
    simRacePool: document.getElementById('sim-race-pool'),
    simRaceTime: document.getElementById('sim-race-time'),
    simRaceDate: document.getElementById('sim-race-date'),
    simRaceStatus: document.getElementById('sim-race-status'),
    confirmSimRaceBtn: document.getElementById('confirm-sim-race-btn'),
    athleteTrophiesCard: document.getElementById('athlete-trophies-card'),
    athleteTrophiesCounter: document.getElementById('athlete-trophies-counter'),
    athleteTrophiesSubtitle: document.getElementById('athlete-trophies-subtitle'),
    athleteTrophiesActions: document.getElementById('athlete-trophies-actions'),
    previewTrophiesBtn: document.getElementById('preview-trophies-btn'),
    addCoachTrophyBtn: document.getElementById('add-coach-trophy-btn'),
    athleteTrophiesPreviewBanner: document.getElementById('athlete-trophies-preview-banner'),
    athleteTrophiesFilters: document.getElementById('athlete-trophies-filters'),
    athleteTrophiesGrid: document.getElementById('athlete-trophies-grid'),
    coachTrophyModal: document.getElementById('coach-trophy-modal'),
    coachTrophyModalTitle: document.getElementById('coach-trophy-modal-title'),
    coachTrophyAthleteSummary: document.getElementById('coach-trophy-athlete-summary'),
    coachTrophyPreset: document.getElementById('coach-trophy-preset'),
    coachTrophyTitle: document.getElementById('coach-trophy-title'),
    coachTrophyDate: document.getElementById('coach-trophy-date'),
    coachTrophyDesc: document.getElementById('coach-trophy-desc'),
    coachTrophyIcon: document.getElementById('coach-trophy-icon'),
    coachTrophyDedication: document.getElementById('coach-trophy-dedication'),
    coachTrophyModalStatus: document.getElementById('coach-trophy-modal-status'),
    saveCoachTrophyBtn: document.getElementById('save-coach-trophy-btn'),
    deleteCoachTrophyBtn: document.getElementById('delete-coach-trophy-btn'),
    athletePbList: document.getElementById('athlete-pb-list'),
    chartEventSelect: document.getElementById('chart-event-select'),
    chartPoolSelect: document.getElementById('chart-pool-select'),
    chartStatsRow: document.getElementById('chart-stats-row'),
    chartContainer: document.getElementById('chart-container'),
    chartPointDetail: document.getElementById('chart-point-detail'),
    subtabs: document.querySelectorAll('.subtab'),
    athleteHistoryPanel: document.getElementById('athlete-history-panel'),
    athleteRelaysPanel: document.getElementById('athlete-relays-panel'),
    athleteEntriesPanel: document.getElementById('athlete-entries-panel'),
    relayCategorySelect: document.getElementById('relay-category-select'),
    relayGenderSelect: document.getElementById('relay-gender-select'),
    relayPoolSelect: document.getElementById('relay-pool-select'),
    relayChartSelect: document.getElementById('relay-chart-select'),
    relayChartCard: document.getElementById('relay-chart-card'),
    relayChartStatsRow: document.getElementById('relay-chart-stats-row'),
    relayChartContainer: document.getElementById('relay-chart-container'),
    relayChartPointDetail: document.getElementById('relay-chart-point-detail'),
    relaysCategoriesContainer: document.getElementById('relays-categories-container'),
    rankEventSelect: document.getElementById('rank-event-select'),
    rankCategorySelect: document.getElementById('rank-category-select'),
    rankGenderSelect: document.getElementById('rank-gender-select'),
    rankPoolSelect: document.getElementById('rank-pool-select'),
    rankCountLabel: document.getElementById('rank-count-label'),
    rankingTableWrap: document.getElementById('ranking-table-wrap'),
    viewClubRankings: document.getElementById('view-club-rankings'),
    clubRankingMeetSelect: document.getElementById('club-ranking-meet-select'),
    clubRankingTypeSelect: document.getElementById('club-ranking-type-select'),
    clubRankingHighlight: document.getElementById('club-ranking-highlight'),
    clubRankingTableTitle: document.getElementById('club-ranking-table-title'),
    clubRankingMetaLabel: document.getElementById('club-ranking-meta-label'),
    clubRankingTableWrap: document.getElementById('club-ranking-table-wrap'),
    navTabAttendance: document.getElementById('nav-tab-attendance'),
    viewAttendance: document.getElementById('view-attendance'),
    attPrevDay: document.getElementById('att-prev-day'),
    attDateInput: document.getElementById('att-date-input'),
    attNextDay: document.getElementById('att-next-day'),
    attTodayBtn: document.getElementById('att-today-btn'),
    attDateLabel: document.getElementById('att-date-label'),
    attSaveStatus: document.getElementById('att-save-status'),
    attRefreshBtn: document.getElementById('att-refresh-btn'),
    attCoachInput: document.getElementById('att-coach-input'),
    attPeriodSelect: document.getElementById('att-period-select'),
    attGenderFilter: document.getElementById('att-gender-filter'),
    attSearch: document.getElementById('att-search'),
    attCategoryPills: document.getElementById('att-category-pills'),
    attMarkAllBtn: document.getElementById('att-mark-all-btn'),
    attClearDayBtn: document.getElementById('att-clear-day-btn'),
    attToggleSettingsBtn: document.getElementById('att-toggle-settings-btn'),
    attExportCsvBtn: document.getElementById('att-export-csv-btn'),
    attSettingsPanel: document.getElementById('att-settings-panel'),
    attResetSettingsBtn: document.getElementById('att-reset-settings-btn'),
    attSettingsGrid: document.getElementById('att-settings-grid'),
    attSummaryStrip: document.getElementById('att-summary-strip'),
    attAthletesContainer: document.getElementById('att-athletes-container'),
    attHistoryModal: document.getElementById('att-history-modal'),
    attHistoryTitle: document.getElementById('att-history-title'),
    attHistoryBody: document.getElementById('att-history-body'),
    coachProfileModal: document.getElementById('coach-profile-modal'),
    coachProfileSummary: document.getElementById('coach-profile-summary'),
    coachOldPin: document.getElementById('coach-old-pin'),
    coachNewPin: document.getElementById('coach-new-pin'),
    coachConfirmPin: document.getElementById('coach-confirm-pin'),
    coachPinChangeStatus: document.getElementById('coach-pin-change-status'),
    saveNewPinBtn: document.getElementById('save-new-pin-btn'),
    coachExportCommentsBtn: document.getElementById('coach-export-comments-btn'),
    coachDeactivateBtn: document.getElementById('coach-deactivate-btn')
  };

  /* ==================== UTILITY FORMATTING ==================== */

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCentis(cs) {
    if (!Number.isFinite(cs) || cs <= 0) return '—';
    const totalCs = Math.round(cs);
    const min = Math.floor(totalCs / 6000);
    const rem = totalCs % 6000;
    const sec = Math.floor(rem / 100);
    const c = rem % 100;
    return `${String(min).padStart(2, '0')}'${String(sec).padStart(2, '0')}.${String(c).padStart(2, '0')}`;
  }

  function formatDelta(diffCs) {
    if (!Number.isFinite(diffCs)) return '';
    if (diffCs === 0) return '= PB';
    const sign = diffCs > 0 ? '+' : '-';
    return `${sign}${(Math.abs(diffCs) / 100).toFixed(2)}s`;
  }

  function formatDateIt(isoDate) {
    if (!isoDate) return '—';
    const m = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return isoDate;
    return `${m[3]}/${m[2]}/${m[1]}`;
  }

  function formatDateShort(isoDate) {
    if (!isoDate) return '';
    const m = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return isoDate;
    return `${m[3]}/${m[2]}/${m[1].slice(2)}`;
  }

  function formatDateTimeIt(isoString) {
    if (!isoString) return '—';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;
    return d.toLocaleString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function compareEvents(a, b) {
    const da = parseInt((a.match(/\d+/) || ['9999'])[0], 10);
    const db = parseInt((b.match(/\d+/) || ['9999'])[0], 10);
    if (da !== db) return da - db;
    const la = a.toLowerCase();
    const lb = b.toLowerCase();
    const sa = STROKE_ORDER.findIndex((s) => la.includes(s));
    const sb = STROKE_ORDER.findIndex((s) => lb.includes(s));
    if (sa !== sb) return (sa === -1 ? 99 : sa) - (sb === -1 ? 99 : sb);
    return a.localeCompare(b, 'it');
  }

  function initialsOf(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  /* ==================== CRYPTO (AES-256-CBC + HMAC-SHA256) ==================== */

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function decryptEnvelope(envelope, password) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('WebCrypto non disponibile: apri la pagina tramite HTTPS o localhost (avvia-app.bat).');
    }
    const enc = new TextEncoder();
    const salt = base64ToBytes(envelope.salt);
    const iv = base64ToBytes(envelope.iv);
    const mac = base64ToBytes(envelope.mac);
    const ciphertext = base64ToBytes(envelope.ciphertext);

    const baseKey = await crypto.subtle.importKey(
      'raw',
      enc.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );

    const bits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt,
        iterations: envelope.iterations || 150000,
        hash: 'SHA-256'
      },
      baseKey,
      512
    );

    const derived = new Uint8Array(bits);
    const encKeyBytes = derived.slice(0, 32);
    const macKeyBytes = derived.slice(32, 64);

    const macKey = await crypto.subtle.importKey(
      'raw',
      macKeyBytes,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const macInput = new Uint8Array(iv.length + ciphertext.length);
    macInput.set(iv, 0);
    macInput.set(ciphertext, iv.length);

    const valid = await crypto.subtle.verify('HMAC', macKey, mac, macInput);
    if (!valid) {
      throw new Error('Password di squadra non corretta.');
    }

    const encKey = await crypto.subtle.importKey(
      'raw',
      encKeyBytes,
      { name: 'AES-CBC' },
      false,
      ['decrypt']
    );

    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-CBC', iv },
      encKey,
      ciphertext
    );

    const jsonText = new TextDecoder('utf-8').decode(plainBuf);
    return JSON.parse(jsonText);
  }

  /* ==================== PB & STATS ENGINE ==================== */

  function computeAthletePBs(results, poolFilter = 'ALL') {
    const filtered = results.filter(
      (r) => Number.isFinite(r.timeCs) && r.timeCs > 0 && (poolFilter === 'ALL' || r.pool === poolFilter)
    );
    const byEvent = new Map();
    for (const r of filtered) {
      if (!byEvent.has(r.event)) byEvent.set(r.event, []);
      byEvent.get(r.event).push(r);
    }

    const pbs = [];
    for (const [event, list] of byEvent.entries()) {
      const sortedByDate = [...list].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
      let best = sortedByDate[0];
      let prevBestBeforePb = null;
      for (const item of sortedByDate) {
        if (item.timeCs < best.timeCs) {
          prevBestBeforePb = best.timeCs;
          best = item;
        }
      }
      const latest = sortedByDate[sortedByDate.length - 1];
      pbs.push({
        event,
        pbResult: best,
        pbCs: best.timeCs,
        pbFormatted: formatCentis(best.timeCs),
        improvementCs: prevBestBeforePb ? best.timeCs - prevBestBeforePb : null,
        latestResult: latest,
        count: sortedByDate.length,
        series: sortedByDate
      });
    }

    pbs.sort((a, b) => compareEvents(a.event, b.event));
    return pbs;
  }

  /* ==================== COMMENTI & MODALITÀ COACH ==================== */

  function loadLocalComments() {
    try {
      const raw = localStorage.getItem(COMMENTS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveLocalComments(comments) {
    try {
      localStorage.setItem(COMMENTS_STORAGE_KEY, JSON.stringify(comments));
    } catch (_) { }
  }

  function normalizeTextKey(txt) {
    return String(txt || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/['’"`.,\-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function mergeComments(datasetComments = [], localComments = []) {
    const map = new Map();

    for (const c of datasetComments) {
      if (!c || !c.text) continue;
      const key = c.id || `${c.athleteId || normalizeTextKey(c.athleteName)}|${c.date}|${normalizeTextKey(c.event)}`;
      map.set(key, { ...c });
    }

    for (const c of localComments) {
      if (!c) continue;
      const key = c.id || `${c.athleteId || normalizeTextKey(c.athleteName)}|${c.date}|${normalizeTextKey(c.event)}`;
      if (c._deleted) {
        map.delete(key);
      } else {
        map.set(key, { ...c });
      }
    }

    return Array.from(map.values()).filter((c) => !c._deleted);
  }

  function findComment(athleteId, athleteName, date, event) {
    if (!state.comments || state.comments.length === 0) return null;
    const normEv = normalizeTextKey(event);
    const normName = normalizeTextKey(athleteName);

    return (
      state.comments.find((c) => {
        const evMatches = normalizeTextKey(c.event) === normEv;
        const dtMatches = !date || !c.date || c.date === date;
        const athleteMatches =
          (athleteId && c.athleteId === athleteId) ||
          (normName && normalizeTextKey(c.athleteName) === normName);
        return evMatches && dtMatches && athleteMatches;
      }) || null
    );
  }

  function loadCachedCoaches() {
    const map = new Map(DEFAULT_COACHES.map((c) => [c.id, { ...c }]));
    try {
      const raw = localStorage.getItem(COACHES_CACHE_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        for (const c of parsed) {
          if (!c || !c.id || !c.pinHash) continue;
          const id = String(c.id).toLowerCase();
          const base = map.get(id) || { id, name: c.name || id, displayName: c.displayName || `Coach ${c.name || id}`, role: c.role || 'coach' };
          map.set(id, {
            ...base,
            name: c.name || base.name,
            displayName: c.displayName || base.displayName,
            role: c.role || base.role,
            pinHash: String(c.pinHash).toLowerCase()
          });
        }
      }
    } catch (_) { }
    state.coaches = Array.from(map.values());
    return state.coaches;
  }

  function saveCachedCoaches() {
    try {
      localStorage.setItem(COACHES_CACHE_STORAGE_KEY, JSON.stringify(state.coaches));
    } catch (_) { }
  }

  async function hashCoachPin(coachId, pin) {
    const raw = `${COACH_PIN_HASH_PREFIX}${String(coachId).toLowerCase()}:${String(pin || '').trim()}`;
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  async function fetchRemoteCoaches(force = false) {
    if (state.coachesCloudLoaded && !force) return true;
    const apiUrl = getAttendanceCloudUrl();
    if (!apiUrl) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;

    try {
      const sep = apiUrl.includes('?') ? '&' : '?';
      const resp = await fetch(`${apiUrl}${sep}type=coaches&ts=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store'
      });
      if (!resp.ok) return false;
      const payload = await resp.json();
      if (payload && Array.isArray(payload.coaches)) {
        const map = new Map(loadCachedCoaches().map((c) => [c.id, { ...c }]));
        for (const c of payload.coaches) {
          if (!c || !c.id || !c.pinHash) continue;
          const id = String(c.id).toLowerCase();
          const base = map.get(id) || {
            id,
            name: c.name || id,
            displayName: c.displayName || `Coach ${c.name || id}`,
            role: c.role || 'coach'
          };
          map.set(id, {
            ...base,
            name: c.name || base.name,
            displayName: c.displayName || base.displayName,
            role: c.role || base.role,
            pinHash: String(c.pinHash).toLowerCase()
          });
        }
        state.coaches = Array.from(map.values());
        state.coachesCloudLoaded = true;
        saveCachedCoaches();
        return true;
      }
      return false;
    } catch (err) {
      console.warn('Impossibile caricare PIN coach dal cloud (uso cache/default):', err);
      return false;
    }
  }

  async function resolveCoachByPin(enteredPin) {
    const pin = String(enteredPin || '').trim();
    if (!pin) return null;

    loadCachedCoaches();
    await fetchRemoteCoaches(false);

    for (const c of state.coaches) {
      const h = await hashCoachPin(c.id, pin);
      if (h === c.pinHash) {
        return { id: c.id, name: c.name, displayName: c.displayName, role: c.role };
      }
    }

    // Compatibilità retroattiva se era stato personalizzato coachPin in config.local.json
    const legacyPin = String(state.activeDataset?.coachPin || '').trim();
    if (legacyPin && pin === legacyPin) {
      const luca = state.coaches.find((c) => c.id === 'luca') || DEFAULT_COACHES[0];
      if (luca.pinHash === DEFAULT_COACHES[0].pinHash) {
        return { id: luca.id, name: luca.name, displayName: luca.displayName, role: luca.role };
      }
    }

    return null;
  }

  function loadSavedCoachProfile() {
    try {
      const raw = localStorage.getItem(COACH_PROFILE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.id) return parsed;
      }
    } catch (_) { }
    return null;
  }

  function isCoachAdmin() {
    return Boolean(state.isCoach && state.coachProfile && state.coachProfile.role === 'admin');
  }

  function getCoachAssignedCategories(profile = state.coachProfile) {
    if (!profile) return [];
    const map = state.attendance?.settings?.coachByCategory || {};
    const pName = String(profile.name || '').trim().toLowerCase();
    const pDisp = String(profile.displayName || '').trim().toLowerCase();
    const result = [];
    for (const [cat, coachName] of Object.entries(map)) {
      const cn = String(coachName || '').trim().toLowerCase();
      if (!cn) continue;
      if (cn === pName || cn === pDisp || cn === `coach ${pName}` || (pName && cn.includes(pName))) {
        result.push(cat);
      }
    }
    return result;
  }

  function setCoachMode(enabled, profile = null) {
    state.isCoach = !!enabled;
    if (state.isCoach) {
      const resolved = profile || state.coachProfile || loadSavedCoachProfile() || {
        id: 'luca',
        name: 'Luca',
        displayName: 'Coach Luca',
        role: 'admin'
      };
      state.coachProfile = {
        id: resolved.id,
        name: resolved.name,
        displayName: resolved.displayName || `Coach ${resolved.name}`,
        role: resolved.role || (resolved.id === 'luca' ? 'admin' : 'coach')
      };
      try {
        localStorage.setItem(COACH_STORAGE_KEY, 'true');
        localStorage.setItem(COACH_PROFILE_STORAGE_KEY, JSON.stringify(state.coachProfile));
        localStorage.setItem(COACH_AUTHOR_KEY, state.coachProfile.displayName);
      } catch (_) { }

      if (els.attCoachInput) {
        els.attCoachInput.value = state.coachProfile.name;
      }
      if (getCoachAssignedCategories(state.coachProfile).length > 0) {
        state.attendanceCategory = 'MINE';
      }
    } else {
      state.coachProfile = null;
      state.attendanceSettingsOpen = false;
      if (els.attSettingsPanel) els.attSettingsPanel.classList.add('hidden');
      try {
        localStorage.removeItem(COACH_STORAGE_KEY);
        localStorage.removeItem(COACH_PROFILE_STORAGE_KEY);
      } catch (_) { }
    }

    if (els.coachModeBtn) {
      els.coachModeBtn.classList.toggle('coach-active', state.isCoach);
      els.coachModeBtn.textContent = state.isCoach
        ? `⏱️ ${state.coachProfile.displayName} ✓`
        : '⏱️ Accesso Coach';
      els.coachModeBtn.title = state.isCoach
        ? `${state.coachProfile.displayName} attivo (clicca per cambiare PIN, esportare o uscire)`
        : 'Passa alla modalità Allenatore';
    }

    if (els.attToggleSettingsBtn) {
      els.attToggleSettingsBtn.classList.toggle('hidden', !isCoachAdmin());
    }
    if (!isCoachAdmin() && els.attSettingsPanel) {
      state.attendanceSettingsOpen = false;
      els.attSettingsPanel.classList.add('hidden');
    }

    updateAttendanceTabVisibility();
    if (!canShowAttendanceTab() && state.currentView === 'attendance') {
      switchView('athletes');
    }

    if (state.activeDataset) {
      renderAthletesView();
      if (state.currentView === 'detail' && state.selectedAthleteId) {
        renderAthleteDetail(state.selectedAthleteId);
      } else if (state.currentView === 'attendance' && canShowAttendanceTab()) {
        renderAttendanceView();
      }
    }
  }

  function openCoachProfileModal() {
    if (!state.isCoach || !state.coachProfile || !els.coachProfileModal) return;
    const p = state.coachProfile;
    const roleLabel = p.role === 'admin' ? 'Capo Allenatore' : 'Allenatore';
    const roleCls = p.role === 'admin' ? 'admin' : '';
    const myCats = getCoachAssignedCategories(p);
    const groupsTxt = myCats.length > 0
      ? `Gruppi assegnati: <strong>${escapeHtml(myCats.join(', '))}</strong>`
      : 'Nessun gruppo specifico assegnato';

    els.coachProfileSummary.innerHTML = `
      <div class="coach-profile-name">
        <span>⏱️ ${escapeHtml(p.displayName)}</span>
        <span class="coach-role-badge ${roleCls}">${escapeHtml(roleLabel)}</span>
      </div>
      <div class="coach-profile-groups">${groupsTxt}</div>
    `;

    els.coachOldPin.value = '';
    els.coachNewPin.value = '';
    els.coachConfirmPin.value = '';
    els.coachPinChangeStatus.className = 'alert hidden';
    els.coachProfileModal.classList.remove('hidden');
  }

  async function handleSaveNewCoachPin() {
    if (!state.isCoach || !state.coachProfile) return;
    const oldPin = String(els.coachOldPin.value || '').trim();
    const newPin = String(els.coachNewPin.value || '').trim();
    const confirmPin = String(els.coachConfirmPin.value || '').trim();

    const showPinStatus = (kind, msg) => {
      els.coachPinChangeStatus.className = `alert ${kind}`;
      els.coachPinChangeStatus.textContent = msg;
    };

    if (!oldPin) {
      showPinStatus('alert-error', 'Inserisci il tuo PIN attuale.');
      return;
    }
    if (!/^\d{4,8}$/.test(newPin)) {
      showPinStatus('alert-error', 'Il nuovo PIN deve essere composto da 4 a 8 cifre numeriche.');
      return;
    }
    if (newPin !== confirmPin) {
      showPinStatus('alert-error', 'La conferma del nuovo PIN non coincide.');
      return;
    }
    if (newPin === oldPin) {
      showPinStatus('alert-error', 'Il nuovo PIN deve essere diverso da quello attuale.');
      return;
    }

    els.saveNewPinBtn.disabled = true;
    els.saveNewPinBtn.textContent = 'Salvataggio...';

    try {
      await fetchRemoteCoaches(true);
      const me = state.coaches.find((c) => c.id === state.coachProfile.id);
      if (!me) {
        showPinStatus('alert-error', 'Profilo allenatore non trovato.');
        return;
      }

      const oldHash = await hashCoachPin(me.id, oldPin);
      if (oldHash !== me.pinHash) {
        showPinStatus('alert-error', 'Il PIN attuale non è corretto.');
        return;
      }

      // Verifica che il nuovo PIN non coincida con quello di un altro allenatore
      for (const other of state.coaches) {
        if (other.id === me.id) continue;
        const otherHashAttempt = await hashCoachPin(other.id, newPin);
        if (otherHashAttempt === other.pinHash) {
          showPinStatus('alert-error', 'Scegli un altro PIN (non disponibile).');
          return;
        }
      }

      const newHash = await hashCoachPin(me.id, newPin);
      me.pinHash = newHash;
      saveCachedCoaches();

      const updatedAt = new Date().toISOString();
      const synced = await postAttendancePayloadToCloud({
        type: 'coaches',
        action: 'save_pin',
        coach: {
          id: me.id,
          name: me.name,
          displayName: me.displayName,
          role: me.role,
          pinHash: newHash,
          updatedAt
        },
        timestamp: updatedAt
      });

      els.coachOldPin.value = '';
      els.coachNewPin.value = '';
      els.coachConfirmPin.value = '';

      if (synced) {
        showPinStatus('alert-success', '✓ PIN modificato e salvato nel cloud! Vale subito su PC e smartphone.');
      } else {
        showPinStatus('alert-success', '✓ PIN aggiornato su questo dispositivo (controlla la connessione per il sync cloud).');
      }
    } catch (err) {
      showPinStatus('alert-error', `Errore durante il salvataggio del PIN: ${err.message || err}`);
    } finally {
      els.saveNewPinBtn.disabled = false;
      els.saveNewPinBtn.textContent = 'Salva nuovo PIN';
    }
  }

  function isSavedCoachAuth() {
    try {
      return localStorage.getItem(COACH_STORAGE_KEY) === 'true';
    } catch (_) {
      return false;
    }
  }

  function exportCommentsCsv() {
    const comments = state.comments || [];
    if (comments.length === 0) {
      alert('Nessun commento tecnico salvato da esportare.');
      return;
    }
    const headers = ['Atleta', 'Data', 'Gara', 'Commento', 'Allenatore', 'DataAggiornamento', 'Id'];
    const rows = comments.map((c) => [
      `"${String(c.athleteName || '').replace(/"/g, '""')}"`,
      `"${String(c.date || '').replace(/"/g, '""')}"`,
      `"${String(c.event || '').replace(/"/g, '""')}"`,
      `"${String(c.text || '').replace(/"/g, '""')}"`,
      `"${String(c.author || 'Coach').replace(/"/g, '""')}"`,
      `"${String(c.updatedAt || '').replace(/"/g, '""')}"`,
      `"${String(c.id || '').replace(/"/g, '""')}"`
    ]);
    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `commenti_dinamica_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function syncCommentToApi(commentObj, action = 'save') {
    const apiUrl = state.activeDataset?.commentsApiUrl || DEFAULT_COMMENTS_API_URL;
    if (!apiUrl) return;

    try {
      await fetch(apiUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, comment: commentObj, timestamp: new Date().toISOString() })
      });
    } catch (err) {
      console.warn('Sync remoto commento non riuscito (dati comunque salvati in locale):', err);
    }
  }

  async function fetchRemoteComments() {
    const apiUrl = state.activeDataset?.commentsApiUrl || DEFAULT_COMMENTS_API_URL;
    if (!apiUrl) return;

    try {
      const resp = await fetch(apiUrl, { method: 'GET', cache: 'no-store' });
      if (!resp.ok) return;
      const data = await resp.json();
      const remote = Array.isArray(data) ? data : data.comments || [];
      if (remote.length > 0) {
        state.comments = mergeComments(state.comments, remote);
        if (state.currentView === 'detail' && state.selectedAthleteId) {
          renderAthleteDetail(state.selectedAthleteId);
        }
      }
    } catch (err) {
      console.warn('Impossibile scaricare commenti remoti dal cloud:', err);
    }
  }

  function openCommentModal(context) {
    state.editingCommentContext = context;
    const existing = context.existingComment;

    const savedAuthor = state.coachProfile?.displayName || localStorage.getItem(COACH_AUTHOR_KEY) || 'Coach Luca';
    els.commentAuthor.value = existing ? existing.author || savedAuthor : savedAuthor;
    els.commentTextarea.value = existing ? existing.text : '';
    els.commentModalStatus.className = 'alert hidden';

    const athlete = (state.activeDataset?.athletes || []).find((a) => a.id === context.athleteId);
    const athleteName = athlete ? athlete.name : context.athleteName || 'Atleta';

    els.commentRaceSummary.innerHTML = `
      <div class="summary-title">${escapeHtml(athleteName)}</div>
      <div class="summary-sub">
        <span>🏁 <strong>${escapeHtml(context.event)}</strong></span>
        <span>⏱️ <strong>${escapeHtml(context.time || '—')}</strong></span>
        <span>📅 ${escapeHtml(formatDateIt(context.date))}</span>
        <span>📍 ${escapeHtml(context.meet || 'Gara')}</span>
      </div>
    `;

    if (existing) {
      els.deleteCommentBtn.classList.remove('hidden');
      els.saveCommentBtn.textContent = 'Aggiorna Commento';
    } else {
      els.deleteCommentBtn.classList.add('hidden');
      els.saveCommentBtn.textContent = 'Salva Commento';
    }

    els.commentModal.classList.remove('hidden');
    setTimeout(() => els.commentTextarea.focus(), 50);
  }

  function closeCommentModal() {
    els.commentModal.classList.add('hidden');
    state.editingCommentContext = null;
  }

  function saveCurrentComment() {
    const ctx = state.editingCommentContext;
    if (!ctx) return;

    const text = els.commentTextarea.value.trim();
    if (!text) {
      els.commentModalStatus.textContent = 'Inserisci il testo del commento prima di salvare.';
      els.commentModalStatus.className = 'alert alert-error';
      return;
    }

    const author = els.commentAuthor.value.trim() || 'Coach';
    try {
      localStorage.setItem(COACH_AUTHOR_KEY, author);
    } catch (_) { }

    const athlete = (state.activeDataset?.athletes || []).find((a) => a.id === ctx.athleteId);
    const athleteName = athlete ? athlete.name : ctx.athleteName || '';

    const id = ctx.existingComment?.id || 'c_' + Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
    const nowIso = new Date().toISOString();

    const newComment = {
      id,
      athleteId: ctx.athleteId,
      athleteName,
      date: ctx.date || '',
      event: ctx.event || '',
      text,
      author,
      updatedAt: nowIso
    };

    const locals = loadLocalComments().filter(
      (c) =>
        c.id !== id &&
        !(c.athleteId === ctx.athleteId && c.date === ctx.date && normalizeTextKey(c.event) === normalizeTextKey(ctx.event))
    );
    locals.push(newComment);
    saveLocalComments(locals);

    state.comments = mergeComments(state.activeDataset?.comments || [], locals);

    syncCommentToApi(newComment, 'save');

    closeCommentModal();

    if (state.selectedAthleteId) {
      renderAthleteDetail(state.selectedAthleteId);
    }
  }

  function deleteCurrentComment() {
    const ctx = state.editingCommentContext;
    if (!ctx || !ctx.existingComment) return;

    if (!confirm('Sei sicuro di voler eliminare questo commento tecnico?')) return;

    const id = ctx.existingComment.id;
    const locals = loadLocalComments().filter((c) => c.id !== id);
    locals.push({ ...ctx.existingComment, _deleted: true });
    saveLocalComments(locals);

    state.comments = mergeComments(state.activeDataset?.comments || [], locals);

    syncCommentToApi(ctx.existingComment, 'delete');

    closeCommentModal();

    if (state.selectedAthleteId) {
      renderAthleteDetail(state.selectedAthleteId);
    }
  }

  /* ==================== OBIETTIVI TEMPI & FLAG VERDE ==================== */

  function normalizeGoalPool(pool) {
    return /50/.test(String(pool || '')) ? '50m' : '25m';
  }

  function normalizeGoalEventName(rawEvent) {
    let clean = String(rawEvent || '').trim();
    if (!clean) return '';
    clean = clean.replace(/^gara\s*\d+\s*[\u2014\u2013\-:]\s*/i, '').trim();
    clean = clean.replace(/\s+/g, ' ');
    clean = clean.replace(/(?<![xX\d])(\d+)(?!\s*[xX\d])\s*(?:m\b\s*)?/i, '$1 m ');
    clean = clean.replace(/\s+/g, ' ').trim();
    clean = clean.replace(/\bstile\s+libero\b/i, 'Stile libero');
    clean = clean.replace(/\bstile\b(?!\s+libero)/i, 'Stile libero');
    clean = clean.replace(/\bdorso\b/i, 'Dorso');
    clean = clean.replace(/\brana\b/i, 'Rana');
    clean = clean.replace(/\bfarfalla\b|\bdelfino\b/i, 'Farfalla');
    clean = clean.replace(/\bmisti\b/i, 'Misti');
    clean = clean.replace(/\bmista\b/i, 'Mista');
    return clean;
  }

  function parseSwimTimeInput(rawTime) {
    if (rawTime === null || rawTime === undefined) return null;
    let s = String(rawTime).trim();
    if (!s) return null;
    s = s.replace(/[\u2019\u2032]/g, "'").replace(/\u2033/g, '"').replace(/,/g, '.').replace(/\s+/g, '');

    // mm'ss.cc | mm:ss.cc | mm'ss"cc | mm.ss.cc
    let m = s.match(/^(\d{1,2})[:'](\d{1,2})(?:[."'](\d{1,2}))?$/) || s.match(/^(\d{1,2})\.(\d{2})\.(\d{1,2})$/);
    if (m) {
      const min = parseInt(m[1], 10);
      const sec = parseInt(m[2], 10);
      const cs = m[3] !== undefined ? parseInt(m[3].padEnd(2, '0'), 10) : 0;
      if (Number.isFinite(min) && Number.isFinite(sec) && Number.isFinite(cs) && sec < 60 && cs < 100) {
        const totalCs = min * 6000 + sec * 100 + cs;
        if (totalCs > 0) {
          return { timeCs: totalCs, formatted: formatCentis(totalCs) };
        }
      }
      return null;
    }

    // ss.cc oppure ss (es. 43.5, 43.50, 43)
    m = s.match(/^(\d{1,3})(?:\.(\d{1,2}))?$/);
    if (m) {
      const totalSec = parseInt(m[1], 10);
      const cs = m[2] !== undefined ? parseInt(m[2].padEnd(2, '0'), 10) : 0;
      if (Number.isFinite(totalSec) && Number.isFinite(cs) && cs < 100) {
        const totalCs = totalSec * 100 + cs;
        if (totalCs > 0) {
          return { timeCs: totalCs, formatted: formatCentis(totalCs) };
        }
      }
    }

    return null;
  }

  function getEffectiveGoalDate(goal) {
    const vf = String(goal?.validFrom || '').slice(0, 10);
    if (vf && /^\d{4}-\d{2}-\d{2}$/.test(vf) && vf > GOALS_EFFECTIVE_FROM) {
      return vf;
    }
    return GOALS_EFFECTIVE_FROM;
  }

  function sanitizeGoalRecord(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const event = normalizeGoalEventName(raw.event);
    const pool = normalizeGoalPool(raw.pool);
    const parsedCs = Number.isFinite(Number(raw.targetCs)) ? Math.round(Number(raw.targetCs)) : null;
    const targetCs = parsedCs && parsedCs > 0 ? parsedCs : parseSwimTimeInput(raw.targetFormatted)?.timeCs || null;
    if (!event || !targetCs) return null;

    const validFromRaw = String(raw.validFrom || '').slice(0, 10);
    const validFrom = /^\d{4}-\d{2}-\d{2}$/.test(validFromRaw) && validFromRaw >= GOALS_EFFECTIVE_FROM
      ? validFromRaw
      : GOALS_EFFECTIVE_FROM;

    return {
      id: String(raw.id || '').trim() || `g_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`,
      athleteId: String(raw.athleteId || '').trim(),
      athleteName: String(raw.athleteName || '').trim(),
      event,
      pool,
      targetCs,
      targetFormatted: formatCentis(targetCs),
      validFrom,
      note: String(raw.note || '').trim(),
      author: String(raw.author || 'Coach').trim(),
      updatedAt: String(raw.updatedAt || new Date().toISOString()),
      _deleted: Boolean(raw._deleted)
    };
  }

  function goalIdentityKey(g) {
    const athKey = g.athleteId || normalizeTextKey(g.athleteName);
    return `${athKey}|${normalizeTextKey(g.event)}|${normalizeGoalPool(g.pool)}`;
  }

  function loadLocalGoalsStorage() {
    try {
      const raw = localStorage.getItem(GOALS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.map(sanitizeGoalRecord).filter(Boolean);
    } catch (_) {
      return [];
    }
  }

  function saveLocalGoalsStorage(goals) {
    try {
      localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(goals));
    } catch (_) { }
  }

  function mergeGoalsLists(baseList = [], overrideList = []) {
    const map = new Map();
    const put = (item) => {
      const clean = sanitizeGoalRecord(item);
      if (!clean) return;
      const key = goalIdentityKey(clean);
      const prev = map.get(key);
      if (!prev) {
        map.set(key, clean);
        return;
      }
      const prevTs = String(prev.updatedAt || '');
      const nextTs = String(clean.updatedAt || '');
      if (nextTs >= prevTs) {
        map.set(key, clean);
      }
    };
    for (const g of baseList) put(g);
    for (const g of overrideList) put(g);
    return Array.from(map.values());
  }

  function getActiveGoalsList() {
    return (state.goals || []).filter((g) => g && !g._deleted);
  }

  async function persistGoalsToLocalServer(allGoals) {
    if (!state.goalsLocalApiAvailable) return;
    try {
      await fetch(GOALS_LOCAL_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(allGoals)
      });
    } catch (err) {
      console.warn('Salvataggio obiettivi su server locale PC non riuscito:', err);
    }
  }

  async function syncGoalToCloud(goalObj, action = 'save') {
    if (isLocalPcEnvironment() && !state.goalsCloudReady) return;
    const apiUrl = getAttendanceCloudUrl();
    if (!apiUrl) return;
    try {
      await fetch(apiUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'goals',
          action,
          goal: goalObj,
          timestamp: new Date().toISOString()
        })
      });
    } catch (err) {
      console.warn('Sync remoto obiettivo non riuscito (salvato comunque in locale):', err);
    }
  }

  async function fetchRemoteGoals(force = false) {
    const apiUrl = getAttendanceCloudUrl();
    if (!apiUrl) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    const now = Date.now();
    if (!force && state.goalsLastMutationAt && now - state.goalsLastMutationAt < 4000) return false;
    if (!force && state.goalsLastFetchAt && now - state.goalsLastFetchAt < 15000) return false;

    try {
      const sep = apiUrl.includes('?') ? '&' : '?';
      const resp = await fetch(`${apiUrl}${sep}type=goals&ts=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store'
      });
      if (!resp.ok) return false;
      const data = await resp.json();
      if (data && Array.isArray(data.goals)) {
        state.goalsCloudReady = true;
        state.goalsLastFetchAt = Date.now();
        // Il Foglio Google "Obiettivi" è la sorgente autorevole: propaga aggiunte, modifiche ed eliminazioni tra dispositivi
        const remoteGoals = data.goals.map(sanitizeGoalRecord).filter(Boolean);
        state.goals = remoteGoals;
        saveLocalGoalsStorage(remoteGoals);
        if (state.goalsLocalApiAvailable) {
          persistGoalsToLocalServer(remoteGoals);
        }
        if (state.activeDataset) {
          renderAthletesView();
          if (state.currentView === 'detail' && state.selectedAthleteId) {
            renderAthleteDetail(state.selectedAthleteId);
          }
        }
        return true;
      }
      return false;
    } catch (err) {
      console.warn('Obiettivi cloud non ancora disponibili (uso archivio locale):', err);
      return false;
    }
  }

  async function loadGoalsData() {
    let combined = mergeGoalsLists(state.activeDataset?.goals || [], loadLocalGoalsStorage());

    if (isLocalPcEnvironment()) {
      try {
        const resp = await fetch(GOALS_LOCAL_API_URL, { method: 'GET', cache: 'no-store' });
        if (resp.ok) {
          const payload = await resp.json();
          if (payload && payload.available) {
            state.goalsLocalApiAvailable = true;
            if (Array.isArray(payload.goals)) {
              combined = mergeGoalsLists(payload.goals, combined);
            }
          }
        }
      } catch (_) {
        state.goalsLocalApiAvailable = false;
      }
    }

    state.goals = combined;
    saveLocalGoalsStorage(combined);
    if (state.goalsLocalApiAvailable) {
      persistGoalsToLocalServer(combined);
    }
    fetchRemoteGoals();
  }

  function getAthleteResultsWithSimulated(athleteId) {
    const real = (state.activeDataset?.results || []).filter((r) => r.athleteId === athleteId);
    if (!isLocalPcEnvironment() || !state.simulatedRaces || state.simulatedRaces.length === 0) {
      return real;
    }
    const sims = state.simulatedRaces.filter((r) => r.athleteId === athleteId);
    return sims.length > 0 ? [...real, ...sims] : real;
  }

  function getGoalsForAthlete(athleteId, athleteName = '') {
    const normName = normalizeTextKey(athleteName);
    return getActiveGoalsList()
      .filter((g) => {
        if (athleteId && g.athleteId === athleteId) return true;
        if (normName && g.athleteName && normalizeTextKey(g.athleteName) === normName) return true;
        return false;
      })
      .sort((a, b) => compareEvents(a.event, b.event) || normalizeGoalPool(a.pool).localeCompare(normalizeGoalPool(b.pool)));
  }

  function evaluateGoalStatus(goal, athleteResults) {
    const normEv = normalizeTextKey(goal.event);
    const targetPool = normalizeGoalPool(goal.pool);
    const effectiveFrom = getEffectiveGoalDate(goal);

    const sameEventPool = (athleteResults || []).filter(
      (r) =>
        normalizeTextKey(r.event) === normEv &&
        normalizeGoalPool(r.pool) === targetPool &&
        Number.isFinite(r.timeCs) &&
        r.timeCs > 0
    );

    const currentPoolPb = sameEventPool.length > 0
      ? sameEventPool.reduce((best, cur) => (cur.timeCs < best.timeCs ? cur : best), sameEventPool[0])
      : null;

    // Non retroattivo: valgono solo le gare dalla data di attivazione/creazione in poi
    const eligibleHits = sameEventPool
      .filter((r) => String(r.date || '') >= effectiveFrom && r.timeCs <= goal.targetCs)
      .sort((a, b) => a.timeCs - b.timeCs || String(a.date || '').localeCompare(String(b.date || '')));

    const achieved = eligibleHits.length > 0;
    const bestHit = achieved ? eligibleHits[0] : null;
    const firstHit = achieved
      ? [...eligibleHits].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')))[0]
      : null;

    return {
      achieved,
      bestHit,
      firstHit,
      currentPoolPb,
      effectiveFrom
    };
  }

  function findAchievedGoalForResult(result, athleteName = '') {
    if (!result || !Number.isFinite(result.timeCs) || result.timeCs <= 0) return null;
    const rDate = String(result.date || '').slice(0, 10);
    if (!rDate || rDate < GOALS_EFFECTIVE_FROM) return null;

    const athGoals = getGoalsForAthlete(result.athleteId || state.selectedAthleteId, athleteName);
    if (athGoals.length === 0) return null;

    const normEv = normalizeTextKey(result.event);
    const rPool = normalizeGoalPool(result.pool);

    return (
      athGoals.find((g) => {
        if (normalizeTextKey(g.event) !== normEv) return false;
        if (normalizeGoalPool(g.pool) !== rPool) return false;
        if (rDate < getEffectiveGoalDate(g)) return false;
        return result.timeCs <= g.targetCs;
      }) || null
    );
  }

  function getSelectableGoalEvents(athleteResults = []) {
    const set = new Set(STANDARD_GOAL_EVENTS);
    for (const r of state.activeDataset?.results || []) {
      if (r && r.event && !/staffetta/i.test(r.event)) {
        set.add(normalizeGoalEventName(r.event));
      }
    }
    for (const r of athleteResults || []) {
      if (r && r.event && !/staffetta/i.test(r.event)) {
        set.add(normalizeGoalEventName(r.event));
      }
    }
    return Array.from(set).filter(Boolean).sort(compareEvents);
  }

  function renderAthleteGoalsBox(athlete, aRes) {
    if (!els.athleteGoalsCard || !els.athleteGoalsList) return;
    const athGoals = getGoalsForAthlete(athlete.id, athlete.name);
    const evaluations = athGoals.map((g) => ({ goal: g, status: evaluateGoalStatus(g, aRes) }));
    const achievedCount = evaluations.filter((e) => e.status.achieved).length;

    if (els.athleteGoalsCounter) {
      if (athGoals.length > 0) {
        els.athleteGoalsCounter.classList.remove('hidden');
        els.athleteGoalsCounter.classList.toggle('has-achieved', achievedCount > 0);
        els.athleteGoalsCounter.innerHTML = achievedCount > 0
          ? `${GREEN_FLAG_SVG} ${achievedCount}/${athGoals.length} centrat${achievedCount === 1 ? 'o' : 'i'}`
          : `${athGoals.length} obiettiv${athGoals.length === 1 ? 'o' : 'i'} attiv${athGoals.length === 1 ? 'o' : 'i'}`;
      } else {
        els.athleteGoalsCounter.classList.add('hidden');
      }
    }

    if (els.athleteGoalsSubtitle) {
      const storageLabel = state.isCoach
        ? (state.goalsCloudReady ? ' · Sync Cloud attivo' : (state.goalsLocalApiAvailable ? ' · Archivio locale PC' : ' · Salvati in locale'))
        : ' · Impostati dallo staff tecnico (sola lettura)';
      els.athleteGoalsSubtitle.textContent = `Flag verde valido solo per gare dal ${formatDateIt(GOALS_EFFECTIVE_FROM)} in poi (non retroattivo)${storageLabel}`;
    }

    if (els.athleteGoalsActions) {
      els.athleteGoalsActions.classList.toggle('hidden', !state.isCoach);
    }
    if (els.simRaceBtn) {
      els.simRaceBtn.classList.toggle('hidden', !(state.isCoach && isLocalPcEnvironment()));
    }
    if (els.clearSimRacesBtn) {
      const hasSimsForAth = (state.simulatedRaces || []).some((r) => r.athleteId === athlete.id);
      els.clearSimRacesBtn.classList.toggle('hidden', !(state.isCoach && isLocalPcEnvironment() && hasSimsForAth));
    }

    if (evaluations.length === 0) {
      els.athleteGoalsList.innerHTML = state.isCoach
        ? '<div class="goals-empty">Nessun obiettivo impostato per questo atleta. Clicca <strong>+ Aggiungi obiettivo</strong> per definire i tempi target (vasca 25m o 50m).</div>'
        : '<div class="goals-empty">Nessun tempo obiettivo ancora impostato dal Coach per questo atleta.</div>';
      return;
    }

    els.athleteGoalsList.innerHTML = evaluations
      .map(({ goal, status }) => {
        const poolCls = goal.pool === '50m' ? 'pool-50' : 'pool-25';
        let statusBadgeHtml = '';
        let detailLineHtml = '';

        if (status.achieved && status.bestHit) {
          const deltaCs = status.bestHit.timeCs - goal.targetCs;
          const deltaLabel = deltaCs === 0 ? 'tempo esatto' : `${formatDelta(deltaCs)} sotto target`;
          statusBadgeHtml = `<span class="green-flag-badge" title="Obiettivo raggiunto!">${GREEN_FLAG_SVG} Obiettivo centrato</span>`;
          detailLineHtml = `
            <div class="goal-detail-line achieved">
              Centrato con <strong class="mono-time">${escapeHtml(status.bestHit.time)}</strong> (${escapeHtml(deltaLabel)})
              il ${escapeHtml(formatDateIt(status.bestHit.date))} · ${escapeHtml(status.bestHit.meet || 'Gara')}
              ${status.bestHit._simulated ? '<span class="tag-sim-test">TEST PC</span>' : ''}
            </div>
          `;
        } else {
          statusBadgeHtml = `<span class="goal-pending-badge">⏳ In corso · dal ${escapeHtml(formatDateIt(status.effectiveFrom))}</span>`;
          if (status.currentPoolPb) {
            const gapCs = status.currentPoolPb.timeCs - goal.targetCs;
            if (gapCs > 0) {
              detailLineHtml = `
                <div class="goal-detail-line">
                  PB attuale (${escapeHtml(goal.pool)}): <strong class="mono-time">${escapeHtml(status.currentPoolPb.time)}</strong>
                  · mancano <strong>${(gapCs / 100).toFixed(2)}s</strong>
                </div>
              `;
            } else {
              detailLineHtml = `
                <div class="goal-detail-line">
                  PB storico (${escapeHtml(goal.pool)}): <strong class="mono-time">${escapeHtml(status.currentPoolPb.time)}</strong>
                  (${escapeHtml(formatDateIt(status.currentPoolPb.date))}) · da riconfermare in gara
                </div>
              `;
            }
          } else {
            detailLineHtml = `<div class="goal-detail-line">Nessun tempo ufficiale ancora registrato in vasca ${escapeHtml(goal.pool)}.</div>`;
          }
        }

        const noteHtml = goal.note
          ? `<div class="goal-note-line">📝 ${escapeHtml(goal.note)}</div>`
          : '';

        const coachActionsHtml = state.isCoach
          ? `
            <div class="goal-coach-actions">
              <button type="button" class="btn btn-xs btn-outline edit-goal-btn" data-goal-id="${escapeHtml(goal.id)}">✏️ Modifica</button>
              <button type="button" class="btn btn-xs btn-ghost delete-goal-inline-btn" data-goal-id="${escapeHtml(goal.id)}" title="Elimina obiettivo">🗑️</button>
            </div>
          `
          : '';

        return `
          <div class="goal-item ${status.achieved ? 'goal-achieved' : ''}" data-goal-event="${escapeHtml(goal.event)}" data-goal-pool="${escapeHtml(goal.pool)}">
            <div class="goal-item-top">
              <div class="goal-event-block">
                <div class="goal-event-title">
                  <span>${escapeHtml(goal.event)}</span>
                  <span class="goal-pool-pill ${poolCls}">Vasca ${escapeHtml(goal.pool)}</span>
                </div>
              </div>
              <span class="goal-target-badge" title="Tempo obiettivo">${escapeHtml(goal.targetFormatted)}</span>
            </div>
            <div class="goal-status-row">
              ${statusBadgeHtml}
            </div>
            ${detailLineHtml}
            ${noteHtml}
            <div class="goal-footer-row">
              <span>Coach: ${escapeHtml(goal.author || 'Coach')}</span>
              ${coachActionsHtml}
            </div>
          </div>
        `;
      })
      .join('');
  }

  function updateGoalModalPbReference() {
    if (!els.goalPbReference || !state.editingGoalContext) return;
    const { athlete } = state.editingGoalContext;
    const selVal = els.goalEventSelect.value;
    const eventName = selVal === '__CUSTOM__'
      ? normalizeGoalEventName(els.goalCustomEventInput.value)
      : selVal;
    const pool = normalizeGoalPool(els.goalPoolSelect.value);

    if (!eventName) {
      els.goalPbReference.classList.add('hidden');
      return;
    }

    const aRes = getAthleteResultsWithSimulated(athlete.id);
    const matching = aRes.filter(
      (r) =>
        normalizeTextKey(r.event) === normalizeTextKey(eventName) &&
        normalizeGoalPool(r.pool) === pool &&
        Number.isFinite(r.timeCs) &&
        r.timeCs > 0
    );

    if (matching.length > 0) {
      const pb = matching.reduce((best, cur) => (cur.timeCs < best.timeCs ? cur : best), matching[0]);
      els.goalPbReference.innerHTML = `📊 PB attuale di <strong>${escapeHtml(athlete.name)}</strong> nei <strong>${escapeHtml(eventName)} (${escapeHtml(pool)})</strong>: <strong class="mono-time">${escapeHtml(pb.time)}</strong> (${escapeHtml(formatDateIt(pb.date))})`;
      els.goalPbReference.classList.remove('hidden');
    } else {
      els.goalPbReference.innerHTML = `ℹ️ Nessun tempo ufficiale ancora registrato per <strong>${escapeHtml(eventName)}</strong> in vasca <strong>${escapeHtml(pool)}</strong>.`;
      els.goalPbReference.classList.remove('hidden');
    }
  }

  function updateGoalTimePreview() {
    if (!els.goalTimePreview) return;
    const raw = els.goalTimeInput.value.trim();
    if (!raw) {
      els.goalTimePreview.textContent = "Accetta formati come 43.5, 43.50, 1'35.5, 1:35.50";
      els.goalTimePreview.className = 'goal-time-preview muted-small';
      return;
    }
    const parsed = parseSwimTimeInput(raw);
    if (parsed) {
      els.goalTimePreview.textContent = `✓ Tempo interpretato: ${parsed.formatted}`;
      els.goalTimePreview.className = 'goal-time-preview valid';
    } else {
      els.goalTimePreview.textContent = "Formato tempo non riconosciuto (es. usa 43.5 oppure 1'35.5)";
      els.goalTimePreview.className = 'goal-time-preview invalid';
    }
  }

  function openGoalModal(athlete, existingGoal = null) {
    if (!state.isCoach || !athlete || !els.goalModal) return;
    state.editingGoalContext = { athlete, existingGoal };

    const aRes = getAthleteResultsWithSimulated(athlete.id);
    const events = getSelectableGoalEvents(aRes);

    els.goalModalTitle.textContent = existingGoal ? '✏️ Modifica Tempo Obiettivo' : '🎯 Nuovo Tempo Obiettivo';
    els.goalAthleteSummary.innerHTML = `
      <div class="summary-title">${escapeHtml(athlete.name)}</div>
      <div class="summary-sub">
        <span>🏊 ${escapeHtml(athlete.category || 'Atleta')}</span>
        ${athlete.birthYear ? `<span>Anno ${escapeHtml(athlete.birthYear)}</span>` : ''}
      </div>
    `;

    const optsHtml = [
      ...events.map((ev) => `<option value="${escapeHtml(ev)}">${escapeHtml(ev)}</option>`),
      '<option value="__CUSTOM__">+ Altra gara personalizzata...</option>'
    ].join('');
    els.goalEventSelect.innerHTML = optsHtml;

    if (existingGoal) {
      if (events.includes(existingGoal.event)) {
        els.goalEventSelect.value = existingGoal.event;
        els.goalCustomEventWrap.classList.add('hidden');
        els.goalCustomEventInput.value = '';
      } else {
        els.goalEventSelect.value = '__CUSTOM__';
        els.goalCustomEventWrap.classList.remove('hidden');
        els.goalCustomEventInput.value = existingGoal.event;
      }
      els.goalPoolSelect.value = normalizeGoalPool(existingGoal.pool);
      els.goalTimeInput.value = existingGoal.targetFormatted;
      els.goalNoteInput.value = existingGoal.note || '';
      els.deleteGoalBtn.classList.remove('hidden');
      els.saveGoalBtn.textContent = 'Aggiorna Obiettivo';
      els.goalValidFromInfo.textContent = `Valido per gare dal ${formatDateIt(getEffectiveGoalDate(existingGoal))} in poi (non retroattivo).`;
    } else {
      const defaultEv = state.selectedChartEvent && events.includes(state.selectedChartEvent)
        ? state.selectedChartEvent
        : (events.includes('50 m Stile libero') ? '50 m Stile libero' : events[0] || '__CUSTOM__');
      els.goalEventSelect.value = defaultEv;
      els.goalCustomEventWrap.classList.toggle('hidden', defaultEv !== '__CUSTOM__');
      els.goalCustomEventInput.value = '';
      els.goalPoolSelect.value = state.selectedChartPool === '50m' ? '50m' : '25m';
      els.goalTimeInput.value = '';
      els.goalNoteInput.value = '';
      els.deleteGoalBtn.classList.add('hidden');
      els.saveGoalBtn.textContent = 'Salva Obiettivo';
      const todayEff = todayIsoDate() >= GOALS_EFFECTIVE_FROM ? todayIsoDate() : GOALS_EFFECTIVE_FROM;
      els.goalValidFromInfo.textContent = `Il flag verde si attiverà solo per gare dal ${formatDateIt(todayEff)} in poi (non retroattivo).`;
    }

    els.goalModalStatus.className = 'alert hidden';
    updateGoalModalPbReference();
    updateGoalTimePreview();

    els.goalModal.classList.remove('hidden');
    setTimeout(() => els.goalTimeInput.focus(), 50);
  }

  function closeGoalModal() {
    els.goalModal?.classList.add('hidden');
    state.editingGoalContext = null;
  }

  function saveCurrentGoal() {
    if (!state.isCoach || !state.editingGoalContext) return;
    const { athlete, existingGoal } = state.editingGoalContext;

    const selEv = els.goalEventSelect.value;
    const eventName = selEv === '__CUSTOM__'
      ? normalizeGoalEventName(els.goalCustomEventInput.value)
      : normalizeGoalEventName(selEv);

    if (!eventName) {
      els.goalModalStatus.textContent = 'Seleziona o inserisci il nome della gara.';
      els.goalModalStatus.className = 'alert alert-error';
      return;
    }

    const parsedTime = parseSwimTimeInput(els.goalTimeInput.value);
    if (!parsedTime) {
      els.goalModalStatus.textContent = "Inserisci un tempo obiettivo valido (es. 43.5 oppure 1'35.5).";
      els.goalModalStatus.className = 'alert alert-error';
      els.goalTimeInput.focus();
      return;
    }

    const pool = normalizeGoalPool(els.goalPoolSelect.value);
    const note = els.goalNoteInput.value.trim();
    const author = state.coachProfile?.displayName || localStorage.getItem(COACH_AUTHOR_KEY) || 'Coach';
    const nowIso = new Date().toISOString();
    const todayEff = todayIsoDate() >= GOALS_EFFECTIVE_FROM ? todayIsoDate() : GOALS_EFFECTIVE_FROM;

    const newKey = `${athlete.id}|${normalizeTextKey(eventName)}|${pool}`;
    const existingSameSlot = getActiveGoalsList().find(
      (g) => goalIdentityKey(g) === newKey && (!existingGoal || g.id !== existingGoal.id)
    );

    const goalId = existingGoal?.id || existingSameSlot?.id || `g_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    const validFrom = existingGoal
      ? getEffectiveGoalDate(existingGoal)
      : (existingSameSlot ? getEffectiveGoalDate(existingSameSlot) : todayEff);

    // Storico permanente: se l'obiettivo precedente era già stato centrato dal 01/01/2027, archivialo prima di aggiornarlo
    const prevToCheck = existingGoal || existingSameSlot;
    if (prevToCheck && prevToCheck.targetCs !== parsedTime.timeCs) {
      archiveGoalIfAchieved(athlete, prevToCheck);
    }

    const savedGoal = {
      id: goalId,
      athleteId: athlete.id,
      athleteName: athlete.name,
      event: eventName,
      pool,
      targetCs: parsedTime.timeCs,
      targetFormatted: parsedTime.formatted,
      validFrom,
      note,
      author,
      updatedAt: nowIso,
      _deleted: false
    };

    const nextList = (state.goals || []).filter(
      (g) =>
        g.id !== goalId &&
        !(existingGoal && g.id === existingGoal.id) &&
        goalIdentityKey(g) !== newKey
    );
    nextList.push(savedGoal);
    state.goals = nextList;
    state.goalsLastMutationAt = Date.now();

    saveLocalGoalsStorage(nextList);
    persistGoalsToLocalServer(nextList);
    syncGoalToCloud(savedGoal, 'save');

    closeGoalModal();
    renderAthletesView();
    if (state.selectedAthleteId) {
      renderAthleteDetail(state.selectedAthleteId);
    }
  }

  function deleteGoalById(goalId) {
    if (!state.isCoach || !goalId) return;
    const target = getActiveGoalsList().find((g) => g.id === goalId);
    if (!target) return;
    if (!confirm(`Eliminare l'obiettivo ${target.event} (${target.pool}) · ${target.targetFormatted}?`)) return;

    // Storico permanente: se l'obiettivo era già stato centrato dal 01/01/2027, resta salvato nei trofei
    const athleteObj = (state.activeDataset?.athletes || []).find((a) => a.id === target.athleteId);
    if (athleteObj) {
      archiveGoalIfAchieved(athleteObj, target);
    }

    const tombstone = {
      ...target,
      _deleted: true,
      updatedAt: new Date().toISOString()
    };

    const nextList = (state.goals || []).filter((g) => g.id !== goalId && goalIdentityKey(g) !== goalIdentityKey(target));
    nextList.push(tombstone);
    state.goals = nextList;
    state.goalsLastMutationAt = Date.now();

    saveLocalGoalsStorage(nextList);
    persistGoalsToLocalServer(nextList);
    syncGoalToCloud(target, 'delete');

    closeGoalModal();
    renderAthletesView();
    if (state.selectedAthleteId) {
      renderAthleteDetail(state.selectedAthleteId);
    }
  }

  function openSimRaceModal(athlete) {
    if (!state.isCoach || !isLocalPcEnvironment() || !athlete || !els.simRaceModal) return;
    const athGoals = getGoalsForAthlete(athlete.id, athlete.name);
    const events = getSelectableGoalEvents(getAthleteResultsWithSimulated(athlete.id));
    els.simRaceEvent.innerHTML = events
      .map((ev) => `<option value="${escapeHtml(ev)}">${escapeHtml(ev)}</option>`)
      .join('');

    if (athGoals.length > 0) {
      els.simRaceEvent.value = athGoals[0].event;
      els.simRacePool.value = athGoals[0].pool;
      const sampleCs = Math.max(100, athGoals[0].targetCs - 25);
      els.simRaceTime.value = formatCentis(sampleCs);
    } else {
      els.simRaceEvent.value = state.selectedChartEvent && events.includes(state.selectedChartEvent)
        ? state.selectedChartEvent
        : (events[0] || '50 m Rana');
      els.simRacePool.value = '25m';
      els.simRaceTime.value = '';
    }

    const todayEff = todayIsoDate() >= GOALS_EFFECTIVE_FROM ? todayIsoDate() : GOALS_EFFECTIVE_FROM;
    els.simRaceDate.value = todayEff;
    els.simRaceStatus.className = 'alert hidden';
    els.simRaceModal.classList.remove('hidden');
    setTimeout(() => els.simRaceTime.focus(), 50);
  }

  function confirmSimRace() {
    if (!state.isCoach || !isLocalPcEnvironment() || !state.selectedAthleteId) return;
    const athlete = (state.activeDataset?.athletes || []).find((a) => a.id === state.selectedAthleteId);
    if (!athlete) return;

    const eventName = normalizeGoalEventName(els.simRaceEvent.value);
    const pool = normalizeGoalPool(els.simRacePool.value);
    const parsedTime = parseSwimTimeInput(els.simRaceTime.value);
    const dateIso = String(els.simRaceDate.value || '').trim();

    if (!eventName || !parsedTime || !/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
      els.simRaceStatus.textContent = 'Compila gara, tempo valido (es. 43.20) e data.';
      els.simRaceStatus.className = 'alert alert-error';
      return;
    }

    state.simulatedRaces.push({
      athleteId: athlete.id,
      date: dateIso,
      meet: 'Gara di Test (Simulazione PC)',
      event: eventName,
      pool,
      time: parsedTime.formatted,
      timeCs: parsedTime.timeCs,
      position: '—',
      _simulated: true
    });

    els.simRaceModal.classList.add('hidden');
    state.selectedChartEvent = eventName;
    state.selectedChartPool = pool;
    renderAthletesView();
    renderAthleteDetail(athlete.id);
  }

  function clearSimulatedRacesForAthlete(athleteId) {
    state.simulatedRaces = (state.simulatedRaces || []).filter((r) => r.athleteId !== athleteId);
    renderAthletesView();
    if (state.selectedAthleteId) {
      renderAthleteDetail(state.selectedAthleteId);
    }
  }

  /* ==================== BACHECA TROFEI (AUTOMATICI + COACH + STORICO) ==================== */

  function extractStrokeFromEvent(eventName) {
    const s = String(eventName || '').toLowerCase();
    if (/misti|mista/.test(s)) return 'Misti';
    if (/stile/.test(s)) return 'Stile libero';
    if (/dorso/.test(s)) return 'Dorso';
    if (/rana/.test(s)) return 'Rana';
    if (/farfalla|delfino/.test(s)) return 'Farfalla';
    return null;
  }

  function sanitizeTrophyRecord(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const athleteId = String(raw.athleteId || '').trim();
    const kind = String(raw.kind || 'coach').trim();
    const title = String(raw.title || '').trim();
    if (!athleteId) return null;
    if (kind === 'coach' && !title) return null;

    const unlockedRaw = String(raw.unlockedAt || '').slice(0, 10);
    const unlockedAt = /^\d{4}-\d{2}-\d{2}$/.test(unlockedRaw) ? unlockedRaw : todayIsoDate();

    return {
      id: String(raw.id || '').trim() || `tr_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`,
      athleteId,
      athleteName: String(raw.athleteName || '').trim(),
      kind, // 'coach' | 'goal_archive' | 'auto_history'
      trophyKey: String(raw.trophyKey || '').trim(),
      category: String(raw.category || (kind === 'coach' ? 'coach' : 'obiettivi')).trim(),
      tier: String(raw.tier || (kind === 'coach' ? 'special' : 'gold')).trim(),
      icon: String(raw.icon || (kind === 'coach' ? 'star' : 'trophy')).trim(),
      title,
      description: String(raw.description || '').trim(),
      dedication: String(raw.dedication || '').trim(),
      unlockedAt,
      meta: raw.meta && typeof raw.meta === 'object' ? raw.meta : null,
      author: String(raw.author || 'Coach').trim(),
      updatedAt: String(raw.updatedAt || new Date().toISOString()),
      _deleted: Boolean(raw._deleted)
    };
  }

  function trophyIdentityKey(t) {
    if (t.trophyKey) return `${t.athleteId}|${t.kind}|${t.trophyKey}`;
    return `${t.athleteId}|${t.id}`;
  }

  function loadLocalTrophiesStorage() {
    try {
      const raw = localStorage.getItem(TROPHIES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.map(sanitizeTrophyRecord).filter(Boolean);
    } catch (_) {
      return [];
    }
  }

  function saveLocalTrophiesStorage(list) {
    try {
      localStorage.setItem(TROPHIES_STORAGE_KEY, JSON.stringify(list));
    } catch (_) { }
  }

  function mergeTrophiesLists(baseList = [], overrideList = []) {
    const map = new Map();
    const put = (item) => {
      const clean = sanitizeTrophyRecord(item);
      if (!clean) return;
      const key = trophyIdentityKey(clean);
      const prev = map.get(key);
      if (!prev || String(clean.updatedAt || '') >= String(prev.updatedAt || '')) {
        map.set(key, clean);
      }
    };
    for (const t of baseList) put(t);
    for (const t of overrideList) put(t);
    return Array.from(map.values());
  }

  function getActiveTrophiesList() {
    return (state.trophies || []).filter((t) => t && !t._deleted);
  }

  async function persistTrophiesToLocalServer(allTrophies) {
    if (!state.trophiesLocalApiAvailable) return;
    try {
      await fetch(TROPHIES_LOCAL_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(allTrophies)
      });
    } catch (err) {
      console.warn('Salvataggio trofei su server locale PC non riuscito:', err);
    }
  }

  async function syncTrophyToCloud(trophyObj, action = 'save') {
    if (isLocalPcEnvironment() && !state.trophiesCloudReady) return;
    const apiUrl = getAttendanceCloudUrl();
    if (!apiUrl) return;
    try {
      await fetch(apiUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'trophies',
          action,
          trophy: trophyObj,
          timestamp: new Date().toISOString()
        })
      });
    } catch (err) {
      console.warn('Sync remoto trofeo non riuscito (salvato comunque in locale):', err);
    }
  }

  async function fetchRemoteTrophies(force = false) {
    const apiUrl = getAttendanceCloudUrl();
    if (!apiUrl) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    const now = Date.now();
    if (!force && state.trophiesLastMutationAt && now - state.trophiesLastMutationAt < 4000) return false;
    if (!force && state.trophiesLastFetchAt && now - state.trophiesLastFetchAt < 15000) return false;

    try {
      const sep = apiUrl.includes('?') ? '&' : '?';
      const resp = await fetch(`${apiUrl}${sep}type=trophies&ts=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store'
      });
      if (!resp.ok) return false;
      const data = await resp.json();
      if (data && Array.isArray(data.trophies)) {
        state.trophiesCloudReady = true;
        state.trophiesLastFetchAt = Date.now();
        const remote = data.trophies.map(sanitizeTrophyRecord).filter(Boolean);
        state.trophies = remote;
        saveLocalTrophiesStorage(remote);
        if (state.trophiesLocalApiAvailable) {
          persistTrophiesToLocalServer(remote);
        }
        if (state.activeDataset) {
          renderAthletesView();
          if (state.currentView === 'detail' && state.selectedAthleteId) {
            renderAthleteDetail(state.selectedAthleteId);
          }
        }
        return true;
      }
      return false;
    } catch (err) {
      console.warn('Trofei cloud non ancora disponibili (uso archivio locale PC):', err);
      return false;
    }
  }

  async function loadTrophiesData() {
    let combined = mergeTrophiesLists(state.activeDataset?.trophies || [], loadLocalTrophiesStorage());

    if (isLocalPcEnvironment()) {
      try {
        const resp = await fetch(TROPHIES_LOCAL_API_URL, { method: 'GET', cache: 'no-store' });
        if (resp.ok) {
          const payload = await resp.json();
          if (payload && payload.available) {
            state.trophiesLocalApiAvailable = true;
            if (Array.isArray(payload.trophies)) {
              combined = mergeTrophiesLists(payload.trophies, combined);
            }
          }
        }
      } catch (_) {
        state.trophiesLocalApiAvailable = false;
      }
    }

    state.trophies = combined;
    saveLocalTrophiesStorage(combined);
    if (state.trophiesLocalApiAvailable) {
      persistTrophiesToLocalServer(combined);
    }
    fetchRemoteTrophies(false);
  }

  function upsertPersistedTrophy(trophyObj, syncCloud = true) {
    const clean = sanitizeTrophyRecord(trophyObj);
    if (!clean) return null;
    const key = trophyIdentityKey(clean);
    const next = (state.trophies || []).filter((t) => trophyIdentityKey(t) !== key && t.id !== clean.id);
    next.push(clean);
    state.trophies = next;
    state.trophiesLastMutationAt = Date.now();
    saveLocalTrophiesStorage(next);
    persistTrophiesToLocalServer(next);
    if (syncCloud) {
      syncTrophyToCloud(clean, 'save');
    }
    return clean;
  }

  function archiveGoalIfAchieved(athlete, goal) {
    if (!athlete || !goal) return;
    // Usa solo risultati reali (non simulati) dal 01/01/2027 in poi
    const realRes = (state.activeDataset?.results || []).filter((r) => r.athleteId === athlete.id);
    const st = evaluateGoalStatus(goal, realRes);
    if (!st.achieved || !st.firstHit || String(st.firstHit.date || '') < TROPHIES_EFFECTIVE_FROM) return;

    const stroke = extractStrokeFromEvent(goal.event);
    const tKey = `goal_hit:${normalizeTextKey(goal.event)}|${normalizeGoalPool(goal.pool)}|${goal.targetCs}`;
    const already = getActiveTrophiesList().some(
      (t) => t.athleteId === athlete.id && t.kind === 'goal_archive' && t.trophyKey === tKey
    );
    if (already) return;

    upsertPersistedTrophy({
      athleteId: athlete.id,
      athleteName: athlete.name,
      kind: 'goal_archive',
      trophyKey: tKey,
      category: 'obiettivi',
      tier: 'emerald',
      icon: 'target',
      title: `${goal.event} (${goal.pool}) · ${goal.targetFormatted}`,
      description: `Obiettivo centrato con ${st.firstHit.time}`,
      unlockedAt: st.firstHit.date,
      meta: {
        event: goal.event,
        pool: normalizeGoalPool(goal.pool),
        targetCs: goal.targetCs,
        targetFormatted: goal.targetFormatted,
        stroke,
        achievedTime: st.firstHit.time,
        achievedMeet: st.firstHit.meet || ''
      },
      author: goal.author || 'Coach'
    });
  }

  function computeAthleteTrophyAttendance(athlete, attendanceDataOverride = null) {
    const ds = state.activeDataset;
    const att = attendanceDataOverride || state.attendance;
    const records = att?.records || {};
    const cat = athlete.category || 'Altro';
    const maxPerWeek = getWeeklyMaxForCategory(cat);

    const catById = new Map((ds?.athletes || []).map((a) => [a.id, a.category || 'Altro']));
    catById.set(athlete.id, cat);

    const catWeekDates = new Map(); // weekKey -> Set(isoDate)
    const athWeekDates = new Map(); // weekKey -> Set(isoDate)
    const catMonthWeeks = new Map(); // YYYY-MM -> Map(weekKey -> Set(isoDate))
    const athMonthDates = new Map(); // YYYY-MM -> Set(isoDate)
    const athAllDates = [];

    const allDates = Object.keys(records).sort();
    for (const d of allDates) {
      // Dal 01/01 al 06/01/2027 non ci sono allenamenti: il conteggio allenamenti parte dal 07/01/2027
      if (!d || d < TROPHIES_TRAINING_START) continue;
      const dayMap = records[d] || {};
      const wk = getIsoWeekKey(d);
      const mk = d.slice(0, 7);
      if (!wk) continue;

      let catHadSession = false;
      for (const aId of Object.keys(dayMap)) {
        if (catById.get(aId) === cat) {
          catHadSession = true;
          break;
        }
      }

      if (catHadSession) {
        if (!catWeekDates.has(wk)) catWeekDates.set(wk, new Set());
        catWeekDates.get(wk).add(d);

        if (!catMonthWeeks.has(mk)) catMonthWeeks.set(mk, new Map());
        const mMap = catMonthWeeks.get(mk);
        if (!mMap.has(wk)) mMap.set(wk, new Set());
        mMap.get(wk).add(d);
      }

      if (dayMap[athlete.id]) {
        athAllDates.push(d);
        if (!athWeekDates.has(wk)) athWeekDates.set(wk, new Set());
        athWeekDates.get(wk).add(d);
        if (!athMonthDates.has(mk)) athMonthDates.set(mk, new Set());
        athMonthDates.get(mk).add(d);
      }
    }

    // Calcolo Serie Continua (settimane consecutive a target di gruppo)
    const sortedWeeks = Array.from(catWeekDates.keys()).sort();
    let curStreak = 0;
    let maxStreak = 0;
    const streakMilestoneDates = {}; // 2 -> isoDate, 4 -> isoDate, 8 -> isoDate

    for (const wk of sortedWeeks) {
      const catDates = catWeekDates.get(wk);
      const expected = Math.min(catDates.size, maxPerWeek);
      if (expected <= 0) continue;
      const athDates = athWeekDates.get(wk);
      const present = athDates ? athDates.size : 0;

      if (present >= expected) {
        curStreak += 1;
        if (curStreak > maxStreak) maxStreak = curStreak;
        const lastDateInWeek = Array.from(athDates).sort().pop();
        for (const mTarget of [2, 4, 8]) {
          if (curStreak >= mTarget && !streakMilestoneDates[mTarget]) {
            streakMilestoneDates[mTarget] = lastDateInWeek;
          }
        }
      } else {
        curStreak = 0;
      }
    }

    // Calcolo Mese Perfetto (100% presenze attese nel mese, almeno 3 settimane attive)
    const perfectMonths = [];
    let bestMonthPct = 0;
    let bestMonthLabel = '';
    const sortedMonths = Array.from(catMonthWeeks.keys()).sort();
    for (const mk of sortedMonths) {
      const mWeeks = catMonthWeeks.get(mk);
      let monthExpected = 0;
      let latestMonthDate = '';
      for (const datesSet of mWeeks.values()) {
        monthExpected += Math.min(datesSet.size, maxPerWeek);
        for (const dt of datesSet) {
          if (dt > latestMonthDate) latestMonthDate = dt;
        }
      }
      const monthPresent = (athMonthDates.get(mk) || new Set()).size;
      const pct = monthExpected > 0 ? Math.min(100, Math.round((monthPresent / monthExpected) * 100)) : 0;
      if (pct > bestMonthPct) {
        bestMonthPct = pct;
        bestMonthLabel = mk;
      }
      if (mWeeks.size >= 3 && monthExpected > 0 && monthPresent >= monthExpected) {
        perfectMonths.push({ month: mk, date: latestMonthDate, present: monthPresent, expected: monthExpected });
      }
    }

    return {
      totalSessions: athAllDates.length,
      sessionDates: athAllDates,
      maxWeeklyStreak: maxStreak,
      currentWeeklyStreak: curStreak,
      streakMilestoneDates,
      perfectMonths,
      bestMonthPct,
      bestMonthLabel,
      maxPerWeek
    };
  }

  function buildPreview2027Overrides(athlete) {
    const cat = athlete.category || 'Altro';
    const maxW = getWeeklyMaxForCategory(cat);
    const records = {};
    // 4 settimane di gennaio (partendo dal 07/01/2027, saltando 01/01–06/01!) + 3 settimane di febbraio
    const weekTemplates = [
      ['2027-01-07', '2027-01-08', '2027-01-09'], // settimana Epifania: solo dal 07/01!
      ['2027-01-11', '2027-01-13', '2027-01-14', '2027-01-15'],
      ['2027-01-18', '2027-01-20', '2027-01-21', '2027-01-22'],
      ['2027-01-25', '2027-01-27', '2027-01-28', '2027-01-29'],
      ['2027-02-01', '2027-02-03', '2027-02-04', '2027-02-05'],
      ['2027-02-08', '2027-02-10', '2027-02-11', '2027-02-12'],
      ['2027-02-15', '2027-02-17', '2027-02-18', '2027-02-19']
    ];
    weekTemplates.forEach((days, idx) => {
      const usedDays = days.slice(0, Math.min(days.length, Math.max(2, maxW)));
      usedDays.forEach((d, dIdx) => {
        if (!records[d]) records[d] = {};
        // Prime 4 settimane tutte al 100% (sblocca Serie 2, Serie 4 e Mese Perfetto Gennaio!)
        // Settimana 5 una assenza per mostrare serie in ripartenza
        const present = idx < 4 || idx > 4 || dIdx === 0;
        if (present) {
          records[d][athlete.id] = { coach: 'Coach Luca', updatedAt: '2027-02-20T10:00:00Z' };
        }
      });
    });

    const previewGoals = [
      { id: 'prev_g1', athleteId: athlete.id, athleteName: athlete.name, event: '50 m Rana', pool: '25m', targetCs: 4350, targetFormatted: "00'43.50", validFrom: '2027-01-01', author: 'Coach Luca' },
      { id: 'prev_g2', athleteId: athlete.id, athleteName: athlete.name, event: '100 m Rana', pool: '25m', targetCs: 9500, targetFormatted: "01'35.00", validFrom: '2027-01-01', author: 'Coach Luca' },
      { id: 'prev_g3', athleteId: athlete.id, athleteName: athlete.name, event: '100 m Misti', pool: '25m', targetCs: 9200, targetFormatted: "01'32.00", validFrom: '2027-01-01', author: 'Coach Luca' },
      { id: 'prev_g4', athleteId: athlete.id, athleteName: athlete.name, event: '50 m Dorso', pool: '25m', targetCs: 3900, targetFormatted: "00'39.00", validFrom: '2027-01-01', author: 'Coach Luca' }
    ];

    const previewResults = [
      { athleteId: athlete.id, date: '2027-01-17', meet: 'Trofeo Inverno 2027 (Anteprima)', event: '50 m Rana', pool: '25m', time: "00'43.10", timeCs: 4310, position: '2' },
      { athleteId: athlete.id, date: '2027-01-17', meet: 'Trofeo Inverno 2027 (Anteprima)', event: '100 m Rana', pool: '25m', time: "01'34.40", timeCs: 9440, position: '4' },
      { athleteId: athlete.id, date: '2027-02-14', meet: 'II Tappa UISP 2027 (Anteprima)', event: '100 m Misti', pool: '25m', time: "01'31.20", timeCs: 9120, position: '5' },
      { athleteId: athlete.id, date: '2027-02-14', meet: 'II Tappa UISP 2027 (Anteprima)', event: '50 m Stile libero', pool: '25m', time: "00'34.10", timeCs: 3410, position: '6' },
      { athleteId: athlete.id, date: '2027-02-14', meet: 'II Tappa UISP 2027 (Anteprima)', event: '50 m Dorso', pool: '25m', time: "00'39.80", timeCs: 3980, position: '7' }
    ];

    const previewRelays = [
      { date: '2027-02-14', meet: 'II Tappa UISP 2027 (Anteprima)', event: 'Staffetta 4x50 m Stile libero', swimmerIds: [athlete.id], swimmers: [athlete.name] }
    ];

    return {
      attendance: { version: 1, settings: state.attendance?.settings || {}, records },
      goals: previewGoals,
      results: previewResults,
      relays: previewRelays
    };
  }

  function evaluateAthleteTrophies(athlete, aRes, aRelays = [], previewMode = false) {
    const usePreview = Boolean(previewMode && isLocalPcEnvironment());
    const overrides = usePreview ? buildPreview2027Overrides(athlete) : null;

    const effResults = usePreview ? [...aRes, ...overrides.results] : aRes;
    const effRelays = usePreview ? [...aRelays, ...overrides.relays] : aRelays;
    const activeGoals = usePreview ? overrides.goals : getGoalsForAthlete(athlete.id, athlete.name);

    const persistedAll = getActiveTrophiesList().filter((t) => t.athleteId === athlete.id);
    const persistedAutoMap = new Map(
      persistedAll.filter((t) => t.kind === 'auto_history' && t.trophyKey).map((t) => [t.trophyKey, t])
    );
    const archivedGoals = persistedAll.filter(
      (t) => t.kind === 'goal_archive' && String(t.unlockedAt || '') >= TROPHIES_EFFECTIVE_FROM
    );
    const coachAwards = persistedAll
      .filter((t) => t.kind === 'coach')
      .sort((a, b) => String(b.unlockedAt || '').localeCompare(String(a.unlockedAt || '')));

    // 1) Presenze & Costanza (dal 07/01/2027, esclusa pausa 01/01–06/01)
    const attMetrics = computeAthleteTrophyAttendance(athlete, usePreview ? overrides.attendance : null);

    // 2) Obiettivi tempo raggiunti (dal 01/01/2027 + storico permanente)
    const achievedGoalsMap = new Map(); // event|pool|targetCs -> { event, pool, targetCs, stroke, date }
    for (const ag of archivedGoals) {
      const m = ag.meta || {};
      const ev = m.event || ag.title;
      const pool = normalizeGoalPool(m.pool);
      const tCs = Number(m.targetCs) || 0;
      const stroke = m.stroke || extractStrokeFromEvent(ev);
      const key = `${normalizeTextKey(ev)}|${pool}|${tCs || ag.trophyKey}`;
      achievedGoalsMap.set(key, { event: ev, pool, targetCs: tCs, stroke, date: ag.unlockedAt });
    }

    let activeGoalsAchieved2027 = 0;
    const activeByStroke = new Map(); // stroke -> { totalActive, achievedActive }
    for (const g of activeGoals) {
      const stroke = extractStrokeFromEvent(g.event);
      const st = evaluateGoalStatus(g, effResults);
      const hitIn2027 = Boolean(st.achieved && st.firstHit && String(st.firstHit.date || '') >= TROPHIES_EFFECTIVE_FROM);
      if (hitIn2027) {
        activeGoalsAchieved2027 += 1;
        const key = `${normalizeTextKey(g.event)}|${normalizeGoalPool(g.pool)}|${g.targetCs}`;
        if (!achievedGoalsMap.has(key)) {
          achievedGoalsMap.set(key, {
            event: g.event,
            pool: normalizeGoalPool(g.pool),
            targetCs: g.targetCs,
            stroke,
            date: st.firstHit.date
          });
        }
      }
      if (stroke) {
        if (!activeByStroke.has(stroke)) activeByStroke.set(stroke, { totalActive: 0, achievedActive: 0 });
        const entry = activeByStroke.get(stroke);
        entry.totalActive += 1;
        if (hitIn2027) entry.achievedActive += 1;
      }
    }

    const achievedGoalsList = Array.from(achievedGoalsMap.values()).sort((a, b) =>
      String(a.date || '').localeCompare(String(b.date || ''))
    );
    const achievedByStroke = new Map();
    for (const ag of achievedGoalsList) {
      if (!ag.stroke) continue;
      if (!achievedByStroke.has(ag.stroke)) achievedByStroke.set(ag.stroke, []);
      achievedByStroke.get(ag.stroke).push(ag);
    }

    // Maestro di Stile: almeno 2 obiettivi conseguiti in quello stile E tutti quelli attivi nello stile centrati
    const masteredStrokes = [];
    let bestStrokeProgress = { stroke: '', current: 0, target: 2 };
    const allStrokesChecked = new Set([...achievedByStroke.keys(), ...activeByStroke.keys()]);
    for (const stroke of allStrokesChecked) {
      const hitList = achievedByStroke.get(stroke) || [];
      const act = activeByStroke.get(stroke) || { totalActive: 0, achievedActive: 0 };
      const allActiveHit = act.totalActive === 0 || act.achievedActive >= act.totalActive;
      const needed = Math.max(2, act.totalActive);
      if (hitList.length >= 2 && allActiveHit) {
        const latestDate = hitList.map((x) => x.date).sort().pop() || TROPHIES_EFFECTIVE_FROM;
        masteredStrokes.push({ stroke, count: hitList.length, date: latestDate });
      } else if (hitList.length > bestStrokeProgress.current) {
        bestStrokeProgress = { stroke, current: hitList.length, target: needed };
      }
    }

    // 3) Gare, PB, Stili & Staffette dal 01/01/2027
    const sortedValidRes = (effResults || [])
      .filter((r) => Number.isFinite(r.timeCs) && r.timeCs > 0 && r.date)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));

    const bestBeforeByEvPool = new Map();
    const races2027 = [];
    const pbDates2027 = [];
    const pbCountByDay2027 = new Map();
    const baseStrokes2027 = new Set();
    const podiumDates2027 = [];

    for (const r of sortedValidRes) {
      const evPoolKey = `${normalizeTextKey(r.event)}|${normalizeGoalPool(r.pool)}`;
      const prevBest = bestBeforeByEvPool.has(evPoolKey) ? bestBeforeByEvPool.get(evPoolKey) : null;
      const isNewPb = prevBest === null || r.timeCs < prevBest;
      if (isNewPb) {
        bestBeforeByEvPool.set(evPoolKey, r.timeCs);
      }

      if (String(r.date) >= TROPHIES_EFFECTIVE_FROM) {
        races2027.push(r);
        if (isNewPb) {
          pbDates2027.push(r.date);
          pbCountByDay2027.set(r.date, (pbCountByDay2027.get(r.date) || 0) + 1);
        }
        const st = extractStrokeFromEvent(r.event);
        if (st && st !== 'Misti') {
          baseStrokes2027.add(st);
        }
        const posNum = parseInt(String(r.position || '').replace(/[^\d]/g, ''), 10);
        if (Number.isFinite(posNum) && posNum >= 1 && posNum <= 3) {
          podiumDates2027.push(r.date);
        }
      }
    }

    let maxPbsSameDay = 0;
    let doublePbDate = '';
    for (const [dt, cnt] of pbCountByDay2027.entries()) {
      if (cnt > maxPbsSameDay) maxPbsSameDay = cnt;
      if (cnt >= 2 && !doublePbDate) doublePbDate = dt;
    }

    const relays2027 = (effRelays || [])
      .filter((rel) => String(rel.date || '') >= TROPHIES_EFFECTIVE_FROM)
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

    const makeAuto = ({ key, category, tier, icon, title, description, current, target, unitLabel, unlockedNow, unlockedDate, extraStrokes = null }) => {
      const savedHist = !usePreview ? persistedAutoMap.get(key) : null;
      const unlocked = Boolean(unlockedNow || savedHist);
      const finalDate = savedHist?.unlockedAt || unlockedDate || '';
      const pct = unlocked ? 100 : (target > 0 ? Math.min(99, Math.round((Math.min(current, target) / target) * 100)) : 0);
      return {
        id: savedHist?.id || key,
        trophyKey: key,
        kind: 'auto',
        category,
        tier,
        icon,
        title,
        description,
        unlocked,
        unlockedAt: finalDate,
        current: Math.min(current, target),
        target,
        pct,
        progressLabel: unitLabel || `${Math.min(current, target)} / ${target}`,
        extraStrokes,
        newlyUnlocked: Boolean(unlockedNow && !savedHist && !usePreview)
      };
    };

    const autoTrophies = [
      // PRESENZE
      makeAuto({
        key: 'auto:att_10',
        category: 'presenze',
        tier: 'bronze',
        icon: 'wave',
        title: 'Prima Decina',
        description: '10 allenamenti completati dal 07/01/2027',
        current: attMetrics.totalSessions,
        target: 10,
        unitLabel: `${Math.min(attMetrics.totalSessions, 10)} / 10 all.`,
        unlockedNow: attMetrics.totalSessions >= 10,
        unlockedDate: attMetrics.sessionDates[9] || ''
      }),
      makeAuto({
        key: 'auto:att_25',
        category: 'presenze',
        tier: 'silver',
        icon: 'wave',
        title: 'Presenza Fissa',
        description: '25 allenamenti completati dal 07/01/2027',
        current: attMetrics.totalSessions,
        target: 25,
        unitLabel: `${Math.min(attMetrics.totalSessions, 25)} / 25 all.`,
        unlockedNow: attMetrics.totalSessions >= 25,
        unlockedDate: attMetrics.sessionDates[24] || ''
      }),
      makeAuto({
        key: 'auto:att_50',
        category: 'presenze',
        tier: 'gold',
        icon: 'wave',
        title: 'Instancabile',
        description: '50 allenamenti completati dal 07/01/2027',
        current: attMetrics.totalSessions,
        target: 50,
        unitLabel: `${Math.min(attMetrics.totalSessions, 50)} / 50 all.`,
        unlockedNow: attMetrics.totalSessions >= 50,
        unlockedDate: attMetrics.sessionDates[49] || ''
      }),
      makeAuto({
        key: 'auto:att_100',
        category: 'presenze',
        tier: 'emerald',
        icon: 'crown',
        title: 'Centurione della Vasca',
        description: '100 allenamenti completati dal 07/01/2027',
        current: attMetrics.totalSessions,
        target: 100,
        unitLabel: `${Math.min(attMetrics.totalSessions, 100)} / 100 all.`,
        unlockedNow: attMetrics.totalSessions >= 100,
        unlockedDate: attMetrics.sessionDates[99] || ''
      }),

      // COSTANZA
      makeAuto({
        key: 'auto:streak_2',
        category: 'costanza',
        tier: 'bronze',
        icon: 'flame',
        title: 'Serie Continua · 2 Sett.',
        description: `2 settimane di fila a target gruppo (${attMetrics.maxPerWeek}/sett)`,
        current: attMetrics.maxWeeklyStreak,
        target: 2,
        unitLabel: `${Math.min(attMetrics.maxWeeklyStreak, 2)} / 2 sett.`,
        unlockedNow: attMetrics.maxWeeklyStreak >= 2,
        unlockedDate: attMetrics.streakMilestoneDates[2] || ''
      }),
      makeAuto({
        key: 'auto:streak_4',
        category: 'costanza',
        tier: 'silver',
        icon: 'flame',
        title: 'Serie Continua · 4 Sett.',
        description: `4 settimane di fila a target gruppo (${attMetrics.maxPerWeek}/sett)`,
        current: attMetrics.maxWeeklyStreak,
        target: 4,
        unitLabel: `${Math.min(attMetrics.maxWeeklyStreak, 4)} / 4 sett.`,
        unlockedNow: attMetrics.maxWeeklyStreak >= 4,
        unlockedDate: attMetrics.streakMilestoneDates[4] || ''
      }),
      makeAuto({
        key: 'auto:streak_8',
        category: 'costanza',
        tier: 'gold',
        icon: 'flame',
        title: 'Serie Continua · 8 Sett.',
        description: `8 settimane di fila a target gruppo (${attMetrics.maxPerWeek}/sett)`,
        current: attMetrics.maxWeeklyStreak,
        target: 8,
        unitLabel: `${Math.min(attMetrics.maxWeeklyStreak, 8)} / 8 sett.`,
        unlockedNow: attMetrics.maxWeeklyStreak >= 8,
        unlockedDate: attMetrics.streakMilestoneDates[8] || ''
      }),
      makeAuto({
        key: 'auto:perfect_month',
        category: 'costanza',
        tier: 'emerald',
        icon: 'crown',
        title: 'Mese Perfetto',
        description: '100% presenze attese in un mese (pausa 01–06/01 esclusa)',
        current: attMetrics.perfectMonths.length > 0 ? 100 : attMetrics.bestMonthPct,
        target: 100,
        unitLabel: attMetrics.perfectMonths.length > 0 ? '100% raggiunto' : `Migliore: ${attMetrics.bestMonthPct}%`,
        unlockedNow: attMetrics.perfectMonths.length > 0,
        unlockedDate: attMetrics.perfectMonths[0]?.date || ''
      }),

      // OBIETTIVI TEMPO
      makeAuto({
        key: 'auto:goals_1',
        category: 'obiettivi',
        tier: 'bronze',
        icon: 'target',
        title: 'Primo Bersaglio',
        description: '1° obiettivo tempo centrato dal 01/01/2027',
        current: achievedGoalsList.length,
        target: 1,
        unitLabel: `${Math.min(achievedGoalsList.length, 1)} / 1 ob.`,
        unlockedNow: achievedGoalsList.length >= 1,
        unlockedDate: achievedGoalsList[0]?.date || ''
      }),
      makeAuto({
        key: 'auto:goals_3',
        category: 'obiettivi',
        tier: 'silver',
        icon: 'target',
        title: 'Sotto Crono',
        description: '3 obiettivi tempo centrati (storico permanente)',
        current: achievedGoalsList.length,
        target: 3,
        unitLabel: `${Math.min(achievedGoalsList.length, 3)} / 3 ob.`,
        unlockedNow: achievedGoalsList.length >= 3,
        unlockedDate: achievedGoalsList[2]?.date || ''
      }),
      makeAuto({
        key: 'auto:goals_5',
        category: 'obiettivi',
        tier: 'gold',
        icon: 'target',
        title: 'Cecchino del Crono',
        description: '5 obiettivi tempo centrati (storico permanente)',
        current: achievedGoalsList.length,
        target: 5,
        unitLabel: `${Math.min(achievedGoalsList.length, 5)} / 5 ob.`,
        unlockedNow: achievedGoalsList.length >= 5,
        unlockedDate: achievedGoalsList[4]?.date || ''
      }),
      makeAuto({
        key: 'auto:goals_10',
        category: 'obiettivi',
        tier: 'emerald',
        icon: 'crown',
        title: 'Fuoriclasse degli Obiettivi',
        description: '10 obiettivi tempo centrati (storico permanente)',
        current: achievedGoalsList.length,
        target: 10,
        unitLabel: `${Math.min(achievedGoalsList.length, 10)} / 10 ob.`,
        unlockedNow: achievedGoalsList.length >= 10,
        unlockedDate: achievedGoalsList[9]?.date || ''
      }),
      makeAuto({
        key: 'auto:style_master',
        category: 'obiettivi',
        tier: 'gold',
        icon: 'medal',
        title: 'Maestro di Stile',
        description: 'Tutti gli obiettivi di uno stile centrati (min. 2 nello stile)',
        current: masteredStrokes.length > 0 ? 2 : bestStrokeProgress.current,
        target: masteredStrokes.length > 0 ? 2 : bestStrokeProgress.target,
        unitLabel: masteredStrokes.length > 0
          ? `${masteredStrokes.length} stil${masteredStrokes.length === 1 ? 'e' : 'i'}`
          : (bestStrokeProgress.stroke ? `${bestStrokeProgress.current}/${bestStrokeProgress.target} ${bestStrokeProgress.stroke}` : '0 / 2 stesso stile'),
        unlockedNow: masteredStrokes.length > 0,
        unlockedDate: masteredStrokes[0]?.date || '',
        extraStrokes: masteredStrokes.map((m) => m.stroke)
      }),
      makeAuto({
        key: 'auto:goals_en_plein',
        category: 'obiettivi',
        tier: 'emerald',
        icon: 'trophy',
        title: 'En Plein Obiettivi',
        description: 'Tutti gli obiettivi attivi centrati (almeno 2 fissati)',
        current: activeGoalsAchieved2027,
        target: Math.max(2, activeGoals.length),
        unitLabel: `${activeGoalsAchieved2027} / ${Math.max(2, activeGoals.length)} ob.`,
        unlockedNow: activeGoals.length >= 2 && activeGoalsAchieved2027 >= activeGoals.length,
        unlockedDate: achievedGoalsList[achievedGoalsList.length - 1]?.date || ''
      }),

      // GARE & PB
      makeAuto({
        key: 'auto:race_1',
        category: 'gare',
        tier: 'bronze',
        icon: 'trophy',
        title: 'In Gara 2027',
        description: 'Prima gara ufficiale disputata dal 01/01/2027',
        current: races2027.length,
        target: 1,
        unitLabel: `${Math.min(races2027.length, 1)} / 1 gara`,
        unlockedNow: races2027.length >= 1,
        unlockedDate: races2027[0]?.date || ''
      }),
      makeAuto({
        key: 'auto:pb_3',
        category: 'gare',
        tier: 'silver',
        icon: 'medal',
        title: 'Cacciatore di PB',
        description: '3 Personal Best stabiliti dal 01/01/2027',
        current: pbDates2027.length,
        target: 3,
        unitLabel: `${Math.min(pbDates2027.length, 3)} / 3 PB`,
        unlockedNow: pbDates2027.length >= 3,
        unlockedDate: pbDates2027[2] || ''
      }),
      makeAuto({
        key: 'auto:pb_double',
        category: 'gare',
        tier: 'gold',
        icon: 'star',
        title: 'Doppietta PB',
        description: '2 Personal Best nella stessa giornata di gara',
        current: maxPbsSameDay,
        target: 2,
        unitLabel: `${Math.min(maxPbsSameDay, 2)} / 2 PB in 1 giorno`,
        unlockedNow: maxPbsSameDay >= 2,
        unlockedDate: doublePbDate
      }),
      makeAuto({
        key: 'auto:all_4_strokes',
        category: 'gare',
        tier: 'gold',
        icon: 'wave',
        title: 'Nuotatore Completo',
        description: 'Gareggiato in tutti e 4 gli stili dal 01/01/2027',
        current: baseStrokes2027.size,
        target: 4,
        unitLabel: `${baseStrokes2027.size} / 4 stili`,
        unlockedNow: baseStrokes2027.size >= 4,
        unlockedDate: races2027[races2027.length - 1]?.date || ''
      }),
      makeAuto({
        key: 'auto:podium_1',
        category: 'gare',
        tier: 'gold',
        icon: 'trophy',
        title: 'Sul Podio',
        description: 'Piazzamento tra i primi 3 in una gara dal 01/01/2027',
        current: podiumDates2027.length,
        target: 1,
        unitLabel: `${Math.min(podiumDates2027.length, 1)} / 1 podio`,
        unlockedNow: podiumDates2027.length >= 1,
        unlockedDate: podiumDates2027[0] || ''
      }),

      // SQUADRA
      makeAuto({
        key: 'auto:relay_1',
        category: 'squadra',
        tier: 'bronze',
        icon: 'team',
        title: 'Spirito Staffetta',
        description: 'Prima staffetta di squadra dal 01/01/2027',
        current: relays2027.length,
        target: 1,
        unitLabel: `${Math.min(relays2027.length, 1)} / 1 staff.`,
        unlockedNow: relays2027.length >= 1,
        unlockedDate: relays2027[0]?.date || ''
      }),
      makeAuto({
        key: 'auto:relay_3',
        category: 'squadra',
        tier: 'silver',
        icon: 'team',
        title: 'Pilastro Staffetta',
        description: '3 staffette disputate con la squadra dal 01/01/2027',
        current: relays2027.length,
        target: 3,
        unitLabel: `${Math.min(relays2027.length, 3)} / 3 staff.`,
        unlockedNow: relays2027.length >= 3,
        unlockedDate: relays2027[2]?.date || ''
      })
    ];

    // Salvataggio automatico nello storico permanente (solo dati reali e solo quando il Coach è attivo)
    const hasSimulatedForAthlete = (state.simulatedRaces || []).some((r) => r.athleteId === athlete.id);
    if (!usePreview && !hasSimulatedForAthlete && state.isCoach) {
      for (const tr of autoTrophies) {
        if (tr.newlyUnlocked) {
          upsertPersistedTrophy({
            athleteId: athlete.id,
            athleteName: athlete.name,
            kind: 'auto_history',
            trophyKey: tr.trophyKey,
            category: tr.category,
            tier: tr.tier,
            icon: tr.icon,
            title: tr.title,
            description: tr.description,
            unlockedAt: tr.unlockedAt || todayIsoDate(),
            author: 'Sistema'
          });
        }
      }
      for (const g of activeGoals) {
        archiveGoalIfAchieved(athlete, g);
      }
    }

    const coachCards = coachAwards.map((c) => ({
      id: c.id,
      trophyKey: c.trophyKey,
      kind: 'coach',
      category: 'coach',
      tier: 'special',
      icon: c.icon || 'star',
      title: c.title,
      description: c.description || 'Riconoscimento speciale dello staff tecnico',
      dedication: c.dedication || '',
      author: c.author || 'Coach',
      unlocked: true,
      unlockedAt: c.unlockedAt,
      current: 1,
      target: 1,
      pct: 100
    }));

    return {
      autoTrophies,
      coachCards,
      allCards: [...coachCards, ...autoTrophies],
      unlockedCount: coachCards.length + autoTrophies.filter((t) => t.unlocked).length,
      totalAutoCount: autoTrophies.length
    };
  }

  function tierLabelIt(tier) {
    if (tier === 'bronze') return 'Bronzo';
    if (tier === 'silver') return 'Argento';
    if (tier === 'gold') return 'Oro';
    if (tier === 'emerald') return 'Smeraldo';
    if (tier === 'special') return 'Premio Coach';
    return 'Trofeo';
  }

  function renderAthleteTrophiesBox(athlete, aRes, aRelays = []) {
    if (!els.athleteTrophiesCard || !els.athleteTrophiesGrid) return;
    const isPreview = Boolean(state.trophiesPreview2027 && isLocalPcEnvironment());
    const data = evaluateAthleteTrophies(athlete, aRes, aRelays, isPreview);

    if (els.athleteTrophiesCounter) {
      const totalShown = data.totalAutoCount + data.coachCards.length;
      els.athleteTrophiesCounter.textContent = `${data.unlockedCount} / ${totalShown} sbloccati`;
      els.athleteTrophiesCounter.classList.toggle('has-unlocked', data.unlockedCount > 0);
    }

    if (els.athleteTrophiesSubtitle) {
      const storageLabel = state.isCoach
        ? (state.trophiesCloudReady ? ' · Sync Cloud attivo' : (state.trophiesLocalApiAvailable ? ' · Archivio locale PC' : ' · Salvati in locale'))
        : ' · Sola lettura';
      els.athleteTrophiesSubtitle.textContent = `Attiva dal 01/01/2027 (allenamenti dal 07/01/2027, pausa 01–06/01 esclusa)${storageLabel}`;
    }

    if (els.athleteTrophiesActions) {
      els.athleteTrophiesActions.classList.toggle('hidden', !state.isCoach);
    }
    if (els.previewTrophiesBtn) {
      const showPrevBtn = Boolean(state.isCoach && isLocalPcEnvironment());
      els.previewTrophiesBtn.classList.toggle('hidden', !showPrevBtn);
      els.previewTrophiesBtn.textContent = isPreview ? '✕ Chiudi anteprima 2027' : '🧪 Anteprima dati 2027';
    }
    if (els.athleteTrophiesPreviewBanner) {
      if (isPreview) {
        els.athleteTrophiesPreviewBanner.classList.remove('hidden');
        els.athleteTrophiesPreviewBanner.innerHTML = `
          <span>🧪 <strong>Anteprima Test 2027 attiva (solo PC):</strong> stai vedendo trofei sbloccati e barre di avanzamento simulati in memoria per ${escapeHtml(athlete.name)}. Nessun dato reale viene modificato.</span>
          <button type="button" id="disable-trophies-preview-inline" class="btn btn-xs btn-outline">Disattiva anteprima</button>
        `;
        els.athleteTrophiesPreviewBanner.querySelector('#disable-trophies-preview-inline')?.addEventListener('click', () => {
          state.trophiesPreview2027 = false;
          renderAthleteDetail(athlete.id);
        });
      } else {
        els.athleteTrophiesPreviewBanner.classList.add('hidden');
        els.athleteTrophiesPreviewBanner.innerHTML = '';
      }
    }

    if (els.athleteTrophiesFilters) {
      els.athleteTrophiesFilters.querySelectorAll('.trophy-filter-pill').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.trophyFilter === state.trophyFilter);
      });
    }

    const categoryDefs = [
      { key: 'presenze', label: '🏊 Presenze Allenamenti' },
      { key: 'costanza', label: '🔥 Costanza & Serie Continua' },
      { key: 'obiettivi', label: '🎯 Obiettivi Tempo' },
      { key: 'gare', label: '⚡ Gare & Personal Best' },
      { key: 'squadra', label: '🤝 Squadra & Staffette' },
      { key: 'coach', label: '⭐ Premi Speciali del Coach' }
    ];

    const renderSingleTrophyCard = (t) => {
      const iconSvg = TROPHY_ICONS_SVG[t.icon] || TROPHY_ICONS_SVG.trophy;
      const statusCls = t.unlocked ? 'unlocked' : 'locked';
      const strokesHtml = t.extraStrokes && t.extraStrokes.length > 0
        ? `<div class="trophy-strokes-chips">${t.extraStrokes.map((st) => `<span class="trophy-stroke-chip">✓ ${escapeHtml(st)}</span>`).join('')}</div>`
        : '';
      const dedicationHtml = t.dedication
        ? `<div class="trophy-dedication">“${escapeHtml(t.dedication)}”</div>`
        : '';

      let footerHtml = '';
      if (t.unlocked) {
        const coachActions = t.kind === 'coach' && state.isCoach
          ? `
            <div class="trophy-coach-actions">
              <button type="button" class="btn btn-xs btn-outline edit-coach-trophy-btn" data-trophy-id="${escapeHtml(t.id)}" title="Modifica trofeo">✏️</button>
              <button type="button" class="btn btn-xs btn-ghost delete-coach-trophy-btn" data-trophy-id="${escapeHtml(t.id)}" title="Elimina trofeo">🗑️</button>
            </div>
          `
          : '';
        const dateLabel = t.unlockedAt ? `il ${formatDateIt(t.unlockedAt)}` : 'Conquistato';
        const authorNote = t.kind === 'coach' ? ` · ${t.author || 'Coach'}` : '';
        footerHtml = `
          <div class="trophy-unlocked-footer">
            <span class="trophy-unlocked-badge">✓ ${escapeHtml(dateLabel)}${escapeHtml(authorNote)}</span>
            ${coachActions}
          </div>
        `;
      } else {
        footerHtml = `
          <div class="trophy-progress-wrap">
            <div class="trophy-progress-top">
              <span>${escapeHtml(t.progressLabel || `${t.current} / ${t.target}`)}</span>
              <span>${t.pct}%</span>
            </div>
            <div class="trophy-progress-track">
              <div class="trophy-progress-fill" style="width: ${t.pct}%;"></div>
            </div>
          </div>
        `;
      }

      return `
        <div class="trophy-card ${statusCls} tier-${escapeHtml(t.tier)}">
          ${!t.unlocked ? '<span class="trophy-lock-overlay" title="Trofeo da sbloccare">🔒</span>' : ''}
          <div class="trophy-card-top">
            <div class="trophy-emblem">${iconSvg}</div>
            <div class="trophy-head-text">
              <span class="trophy-tier-tag">${escapeHtml(tierLabelIt(t.tier))}</span>
              <div class="trophy-title">${escapeHtml(t.title)}</div>
              <div class="trophy-desc">${escapeHtml(t.description)}</div>
            </div>
          </div>
          ${strokesHtml}
          ${dedicationHtml}
          ${footerHtml}
        </div>
      `;
    };

    // Mantieni ogni categoria rigorosamente separata e nell'ordine naturale di progressione (senza mischiare i trofei sbloccati)
    const sectionsHtml = [];
    for (const def of categoryDefs) {
      if (
        state.trophyFilter !== 'all' &&
        state.trophyFilter !== 'unlocked' &&
        state.trophyFilter !== 'locked' &&
        state.trophyFilter !== def.key
      ) {
        continue;
      }

      const fullCatCards = data.allCards.filter((c) => c.category === def.key);
      let visibleCards = fullCatCards;
      if (state.trophyFilter === 'unlocked') {
        visibleCards = fullCatCards.filter((c) => c.unlocked);
      } else if (state.trophyFilter === 'locked') {
        visibleCards = fullCatCards.filter((c) => !c.unlocked);
      }

      // Sezione Premi Coach: in vista "Tutti" mostrala solo se esistono premi (o se il filtro è proprio "coach")
      if (def.key === 'coach' && visibleCards.length === 0 && state.trophyFilter !== 'coach') {
        continue;
      }
      if (visibleCards.length === 0 && state.trophyFilter !== def.key) {
        continue;
      }

      const unlockedInCat = fullCatCards.filter((c) => c.unlocked).length;
      const totalInCat = fullCatCards.length;
      const countCls = totalInCat > 0 && unlockedInCat === totalInCat
        ? 'all-unlocked'
        : (unlockedInCat > 0 ? 'has-unlocked' : '');
      const countTxt = def.key === 'coach'
        ? `${unlockedInCat} assegnat${unlockedInCat === 1 ? 'o' : 'i'}`
        : `${unlockedInCat} / ${totalInCat}`;

      const bodyHtml = visibleCards.length > 0
        ? `<div class="trophies-grid">${visibleCards.map(renderSingleTrophyCard).join('')}</div>`
        : `<div class="goals-empty">${
            def.key === 'coach'
              ? (state.isCoach
                ? 'Nessun trofeo speciale del Coach ancora assegnato. Clicca <strong>⭐ + Assegna Trofeo Coach</strong> per crearne uno!'
                : 'Nessun premio speciale del Coach ancora assegnato.')
              : 'Nessun trofeo in questa categoria.'
          }</div>`;

      sectionsHtml.push(`
        <section class="trophy-category-group">
          <div class="trophy-category-heading">
            <div class="trophy-category-title">${escapeHtml(def.label)}</div>
            <span class="trophy-category-count ${countCls}">${escapeHtml(countTxt)}</span>
          </div>
          ${bodyHtml}
        </section>
      `);
    }

    if (sectionsHtml.length === 0) {
      const emptyMsg = state.trophyFilter === 'unlocked'
        ? 'Nessun trofeo ancora sbloccato (i conteggi automatici partono dal 01/01/2027).'
        : 'Nessun trofeo da mostrare per questo filtro.';
      els.athleteTrophiesGrid.innerHTML = `<div class="goals-empty">${emptyMsg}</div>`;
      return;
    }

    els.athleteTrophiesGrid.innerHTML = sectionsHtml.join('');
  }

  function applyCoachTrophyPreset(presetKey) {
    const preset = COACH_TROPHY_PRESETS[presetKey];
    if (!preset) return;
    if (els.coachTrophyTitle) els.coachTrophyTitle.value = preset.title;
    if (els.coachTrophyDesc) els.coachTrophyDesc.value = preset.desc;
    if (els.coachTrophyIcon) els.coachTrophyIcon.value = preset.icon;
  }

  function openCoachTrophyModal(athlete, existingTrophy = null) {
    if (!state.isCoach || !athlete || !els.coachTrophyModal) return;
    state.editingCoachTrophyContext = { athlete, existingTrophy };

    els.coachTrophyModalTitle.textContent = existingTrophy
      ? '✏️ Modifica Trofeo Speciale Coach'
      : '⭐ Assegna Trofeo Speciale Coach';

    els.coachTrophyAthleteSummary.innerHTML = `
      <div class="summary-title">${escapeHtml(athlete.name)}</div>
      <div class="summary-sub">
        <span>🏊 ${escapeHtml(athlete.category || 'Atleta')}</span>
        ${athlete.birthYear ? `<span>Anno ${escapeHtml(athlete.birthYear)}</span>` : ''}
      </div>
    `;

    if (existingTrophy) {
      els.coachTrophyPreset.value = 'custom';
      els.coachTrophyTitle.value = existingTrophy.title || '';
      els.coachTrophyDesc.value = existingTrophy.description || '';
      els.coachTrophyIcon.value = existingTrophy.icon || 'star';
      els.coachTrophyDate.value = existingTrophy.unlockedAt || todayIsoDate();
      els.coachTrophyDedication.value = existingTrophy.dedication || '';
      els.deleteCoachTrophyBtn.classList.remove('hidden');
      els.saveCoachTrophyBtn.textContent = 'Aggiorna Trofeo';
    } else {
      els.coachTrophyPreset.value = 'impegno';
      applyCoachTrophyPreset('impegno');
      els.coachTrophyDate.value = todayIsoDate();
      els.coachTrophyDedication.value = '';
      els.deleteCoachTrophyBtn.classList.add('hidden');
      els.saveCoachTrophyBtn.textContent = 'Assegna Trofeo';
    }

    els.coachTrophyModalStatus.className = 'alert hidden';
    els.coachTrophyModal.classList.remove('hidden');
    setTimeout(() => els.coachTrophyTitle.focus(), 50);
  }

  function closeCoachTrophyModal() {
    els.coachTrophyModal?.classList.add('hidden');
    state.editingCoachTrophyContext = null;
  }

  function saveCurrentCoachTrophy() {
    if (!state.isCoach || !state.editingCoachTrophyContext) return;
    const { athlete, existingTrophy } = state.editingCoachTrophyContext;

    const title = els.coachTrophyTitle.value.trim();
    const description = els.coachTrophyDesc.value.trim() || 'Riconoscimento speciale dello staff tecnico';
    const icon = els.coachTrophyIcon.value || 'star';
    const unlockedAt = String(els.coachTrophyDate.value || todayIsoDate()).slice(0, 10);
    const dedication = els.coachTrophyDedication.value.trim();
    const author = state.coachProfile?.displayName || localStorage.getItem(COACH_AUTHOR_KEY) || 'Coach';

    if (!title) {
      els.coachTrophyModalStatus.textContent = 'Inserisci un titolo per il trofeo.';
      els.coachTrophyModalStatus.className = 'alert alert-error';
      els.coachTrophyTitle.focus();
      return;
    }

    const id = existingTrophy?.id || `tr_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    upsertPersistedTrophy({
      id,
      athleteId: athlete.id,
      athleteName: athlete.name,
      kind: 'coach',
      trophyKey: existingTrophy?.trophyKey || `coach:${id}`,
      category: 'coach',
      tier: 'special',
      icon,
      title,
      description,
      dedication,
      unlockedAt,
      author,
      updatedAt: new Date().toISOString()
    });

    closeCoachTrophyModal();
    renderAthletesView();
    if (state.selectedAthleteId) {
      renderAthleteDetail(state.selectedAthleteId);
    }
  }

  function deleteCoachTrophyById(trophyId) {
    if (!state.isCoach || !trophyId) return;
    const target = getActiveTrophiesList().find((t) => t.id === trophyId && t.kind === 'coach');
    if (!target) return;
    if (!confirm(`Eliminare il trofeo "${target.title}"?`)) return;

    const tombstone = { ...target, _deleted: true, updatedAt: new Date().toISOString() };
    const next = (state.trophies || []).filter((t) => t.id !== trophyId);
    next.push(tombstone);
    state.trophies = next;
    state.trophiesLastMutationAt = Date.now();
    saveLocalTrophiesStorage(next);
    persistTrophiesToLocalServer(next);
    syncTrophyToCloud(target, 'delete');

    closeCoachTrophyModal();
    renderAthletesView();
    if (state.selectedAthleteId) {
      renderAthleteDetail(state.selectedAthleteId);
    }
  }

  /* ==================== PRESENZE ALLENAMENTI (CLOUD + LOCALE) ==================== */

  function isLocalPcEnvironment() {
    const h = window.location.hostname;
    return h === '127.0.0.1' || h === 'localhost';
  }

  function getAttendanceCloudUrl() {
    return (
      state.activeDataset?.attendanceApiUrl ||
      state.activeDataset?.commentsApiUrl ||
      DEFAULT_COMMENTS_API_URL ||
      ''
    );
  }

  function canShowAttendanceTab() {
    return Boolean(state.isCoach);
  }

  function canShowAthleteAttendanceKpi() {
    const hasRecords = Object.keys(state.attendance?.records || {}).length > 0;
    return Boolean(state.attendanceCloudReady || state.attendanceAvailable || hasRecords);
  }

  function updateAttendanceTabVisibility() {
    if (!els.navTabAttendance) return;
    els.navTabAttendance.classList.toggle('hidden', !canShowAttendanceTab());
  }

  function refreshTodayDateIfRolledOver() {
    const nowToday = todayIsoDate();
    if (nowToday !== state.attendanceLastToday) {
      if (state.attendanceDate === state.attendanceLastToday) {
        state.attendanceDate = nowToday;
      }
      state.attendanceLastToday = nowToday;
    }
  }

  function getDefaultWeeklyMax(category) {
    const c = String(category || '').toLowerCase();
    if (/esordienti\s*c|propaganda|reclutamento/.test(c)) {
      return 2;
    }
    return 4;
  }

  function createDefaultAttendanceData() {
    return {
      version: 1,
      updatedAt: null,
      settings: {
        weeklyMaxByCategory: {
          'Esordienti C/Propaganda': 2,
          'Esordienti C': 2,
          'Reclutamento': 2,
          'Esordienti B': 4,
          'Esordienti A': 4,
          'Ragazzi': 4,
          'Juniores': 4,
          'Cadetti': 4,
          'Seniores': 4,
          'Assoluti': 4,
          'Altro': 4
        },
        coachByCategory: {}
      },
      records: {}
    };
  }

  function normalizeAttendanceData(raw) {
    const base = createDefaultAttendanceData();
    if (!raw || typeof raw !== 'object') return base;
    const settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    const mergedMax = { ...base.settings.weeklyMaxByCategory };
    if (settings.weeklyMaxByCategory && typeof settings.weeklyMaxByCategory === 'object') {
      for (const [k, v] of Object.entries(settings.weeklyMaxByCategory)) {
        const n = Number(v);
        if (Number.isInteger(n) && n >= 1 && n <= 7) {
          mergedMax[k] = n;
        }
      }
    }
    const coachByCategory = {};
    if (settings.coachByCategory && typeof settings.coachByCategory === 'object') {
      for (const [k, v] of Object.entries(settings.coachByCategory)) {
        const s = String(v || '').trim();
        if (s) coachByCategory[k] = s;
      }
    }
    const records = {};
    if (raw.records && typeof raw.records === 'object') {
      for (const [isoDate, dayMap] of Object.entries(raw.records)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate) || !dayMap || typeof dayMap !== 'object') continue;
        const cleanDay = {};
        for (const [aid, entry] of Object.entries(dayMap)) {
          if (!entry) continue;
          if (typeof entry === 'object') {
            cleanDay[aid] = {
              coach: String(entry.coach || '').trim(),
              updatedAt: String(entry.updatedAt || '')
            };
          } else {
            cleanDay[aid] = { coach: '', updatedAt: '' };
          }
        }
        if (Object.keys(cleanDay).length > 0) {
          records[isoDate] = cleanDay;
        }
      }
    }
    return {
      version: 1,
      updatedAt: raw.updatedAt || null,
      settings: {
        weeklyMaxByCategory: mergedMax,
        coachByCategory
      },
      records
    };
  }

  function getWeeklyMaxForCategory(category) {
    const cat = category || 'Altro';
    const configured = state.attendance?.settings?.weeklyMaxByCategory?.[cat];
    if (Number.isInteger(configured) && configured >= 1 && configured <= 7) {
      return configured;
    }
    return getDefaultWeeklyMax(cat);
  }

  function getGroupCoachForCategory(category) {
    if (!category || category === 'ALL') return '';
    return state.attendance?.settings?.coachByCategory?.[category] || '';
  }

  function setAttendanceSaveStatus(kind, text) {
    if (!els.attSaveStatus) return;
    els.attSaveStatus.className = `att-save-pill ${kind || ''}`.trim();
    els.attSaveStatus.textContent = text;
  }

  function loadAttendanceFromStorage() {
    try {
      const raw = localStorage.getItem(ATTENDANCE_STORAGE_KEY);
      return raw ? normalizeAttendanceData(JSON.parse(raw)) : null;
    } catch (_) {
      return null;
    }
  }

  function saveAttendanceToStorage(data) {
    try {
      localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(data));
    } catch (_) { }
  }

  function loadPendingAttendanceOps() {
    try {
      const raw = localStorage.getItem(ATTENDANCE_PENDING_OPS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function savePendingAttendanceOps(ops) {
    try {
      localStorage.setItem(ATTENDANCE_PENDING_OPS_KEY, JSON.stringify(ops || []));
    } catch (_) { }
  }

  function enqueuePendingAttendanceOp(op) {
    const ops = loadPendingAttendanceOps();
    if (op.action === 'toggle' && op.item) {
      const key = `${op.item.date}|${op.item.athleteId}`;
      const filtered = ops.filter((x) => !(x.action === 'toggle' && x.item && `${x.item.date}|${x.item.athleteId}` === key));
      filtered.push(op);
      savePendingAttendanceOps(filtered);
      return;
    }
    if (op.action === 'save_settings') {
      const filtered = ops.filter((x) => x.action !== 'save_settings');
      filtered.push(op);
      savePendingAttendanceOps(filtered);
      return;
    }
    ops.push(op);
    savePendingAttendanceOps(ops);
  }

  function applyPendingOpsToAttendance(attData, ops) {
    if (!ops || ops.length === 0) return attData;
    const merged = normalizeAttendanceData(attData);
    for (const op of ops) {
      if (op.action === 'toggle' && op.item) {
        const it = op.item;
        if (it.present) {
          if (!merged.records[it.date]) merged.records[it.date] = {};
          merged.records[it.date][it.athleteId] = {
            coach: it.coach || '',
            updatedAt: it.updatedAt || ''
          };
        } else if (merged.records[it.date]) {
          delete merged.records[it.date][it.athleteId];
          if (Object.keys(merged.records[it.date]).length === 0) {
            delete merged.records[it.date];
          }
        }
      } else if (op.action === 'batch' && Array.isArray(op.items)) {
        for (const it of op.items) {
          if (it.present) {
            if (!merged.records[it.date]) merged.records[it.date] = {};
            merged.records[it.date][it.athleteId] = {
              coach: it.coach || '',
              updatedAt: it.updatedAt || ''
            };
          } else if (merged.records[it.date]) {
            delete merged.records[it.date][it.athleteId];
            if (Object.keys(merged.records[it.date]).length === 0) {
              delete merged.records[it.date];
            }
          }
        }
        if (op.settings) {
          merged.settings = normalizeAttendanceData({ settings: op.settings }).settings;
        }
      } else if (op.action === 'save_settings' && op.settings) {
        merged.settings = normalizeAttendanceData({ settings: op.settings }).settings;
      }
    }
    return merged;
  }

  async function postAttendancePayloadToCloud(payload) {
    const apiUrl = getAttendanceCloudUrl();
    if (!apiUrl) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return false;
    }
    try {
      await fetch(apiUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      return true;
    } catch (err) {
      console.warn('Sync cloud presenze non riuscito (salvato in coda offline):', err);
      return false;
    }
  }

  async function flushPendingAttendanceOps() {
    const pending = loadPendingAttendanceOps();
    if (pending.length === 0) return true;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;

    const itemByKey = new Map();
    let latestSettings = null;
    for (const op of pending) {
      if (op.action === 'toggle' && op.item) {
        itemByKey.set(`${op.item.date}|${op.item.athleteId}`, op.item);
      } else if (op.action === 'batch' && Array.isArray(op.items)) {
        for (const it of op.items) {
          itemByKey.set(`${it.date}|${it.athleteId}`, it);
        }
        if (op.settings) latestSettings = op.settings;
      } else if (op.action === 'save_settings' && op.settings) {
        latestSettings = op.settings;
      }
    }

    const items = Array.from(itemByKey.values());
    const payload = items.length > 0
      ? { type: 'attendance', action: 'batch', items, settings: latestSettings, timestamp: new Date().toISOString() }
      : { type: 'attendance', action: 'save_settings', settings: latestSettings, timestamp: new Date().toISOString() };

    const ok = await postAttendancePayloadToCloud(payload);
    if (ok) {
      savePendingAttendanceOps([]);
      const nowStr = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setAttendanceSaveStatus('saved', `✓ Sincronizzato cloud (${nowStr})`);
      return true;
    }
    return false;
  }

  async function pushLocalRecordsToEmptyCloud() {
    if (!state.isCoach || !state.attendance) return;
    const athletesById = new Map((state.activeDataset?.athletes || []).map((a) => [a.id, a]));
    const items = [];
    for (const [isoDate, dayMap] of Object.entries(state.attendance.records || {})) {
      for (const [aid, entry] of Object.entries(dayMap || {})) {
        const ath = athletesById.get(aid);
        items.push({
          date: isoDate,
          athleteId: aid,
          athleteName: ath ? ath.name : '',
          category: ath ? ath.category : '',
          present: true,
          coach: entry?.coach || '',
          updatedAt: entry?.updatedAt || new Date().toISOString()
        });
      }
    }
    if (items.length === 0) return;
    await postAttendancePayloadToCloud({
      type: 'attendance',
      action: 'batch',
      items,
      settings: state.attendance.settings,
      timestamp: new Date().toISOString()
    });
  }

  async function persistAttendanceToLocalFile() {
    if (!isLocalPcEnvironment() || !state.attendance) return;
    if (state.attendanceSaveInFlight) {
      state.attendanceSavePending = true;
      return;
    }
    state.attendanceSaveInFlight = true;
    state.attendanceSavePending = false;

    try {
      const resp = await fetch(ATTENDANCE_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state.attendance, null, 2)
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      if (!state.attendanceCloudReady) {
        const nowStr = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setAttendanceSaveStatus('saved', `✓ Salvato su PC (${nowStr})`);
      }
    } catch (err) {
      console.warn('Salvataggio file locale presenze non riuscito:', err);
    } finally {
      state.attendanceSaveInFlight = false;
      if (state.attendanceSavePending) {
        state.attendanceSavePending = false;
        persistAttendanceToLocalFile();
      }
    }
  }

  async function saveAttendanceData(cloudOp = null) {
    if (!state.attendance) state.attendance = createDefaultAttendanceData();
    state.attendance.updatedAt = new Date().toISOString();
    state.attendanceLastMutationAt = Date.now();
    saveAttendanceToStorage(state.attendance);

    if (isLocalPcEnvironment()) {
      persistAttendanceToLocalFile();
    }

    if (cloudOp) {
      const apiUrl = getAttendanceCloudUrl();
      if (apiUrl) {
        setAttendanceSaveStatus('saving', '⏳ Sincronizzazione cloud...');
        const payload = { type: 'attendance', ...cloudOp, timestamp: state.attendance.updatedAt };
        const sent = await postAttendancePayloadToCloud(payload);
        if (sent) {
          await flushPendingAttendanceOps();
          const nowStr = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          if (state.attendanceCloudReady) {
            setAttendanceSaveStatus('saved', `✓ Salvato e sincronizzato (${nowStr})`);
          } else {
            setAttendanceSaveStatus('saved', `✓ Salvato (${nowStr}) · Aggiorna Apps Script per sync multi-device`);
          }
        } else {
          enqueuePendingAttendanceOp(cloudOp);
          setAttendanceSaveStatus('error', '⏳ Offline · salvato sul dispositivo (invierà al ritorno rete)');
        }
      }
    }
  }

  async function fetchRemoteAttendance(force = false) {
    const apiUrl = getAttendanceCloudUrl();
    if (!apiUrl) return false;
    const now = Date.now();
    if (!force && now - state.attendanceLastFetchAt < 8000) return state.attendanceCloudReady;
    if (!force && now - state.attendanceLastMutationAt < 3500) return state.attendanceCloudReady;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;

    state.attendanceLastFetchAt = now;

    // Prima prova a inviare eventuali modifiche fatte offline
    if (state.isCoach) {
      await flushPendingAttendanceOps();
    }

    try {
      const sep = apiUrl.includes('?') ? '&' : '?';
      const resp = await fetch(`${apiUrl}${sep}type=attendance&ts=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store'
      });
      if (!resp.ok) return false;
      const payload = await resp.json();

      if (payload && payload.attendance) {
        state.attendanceCloudReady = true;
        state.attendanceAvailable = true;
        const remoteNorm = normalizeAttendanceData(payload.attendance);
        const remoteCount = Object.keys(remoteNorm.records || {}).length;
        const localCount = Object.keys(state.attendance?.records || {}).length;

        // Se il foglio cloud è appena stato creato ed è vuoto ma il coach ha già presenze locali sul PC, caricale in automatico
        if (remoteCount === 0 && localCount > 0 && state.isCoach) {
          await pushLocalRecordsToEmptyCloud();
          const nowStr = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
          setAttendanceSaveStatus('saved', `✓ Presenze locali sincronizzate sul cloud (${nowStr})`);
        } else {
          const pending = loadPendingAttendanceOps();
          state.attendance = applyPendingOpsToAttendance(remoteNorm, pending);
          saveAttendanceToStorage(state.attendance);
          if (isLocalPcEnvironment()) {
            persistAttendanceToLocalFile();
          }
          const nowStr = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
          setAttendanceSaveStatus('saved', `✓ Sincronizzato cloud (${nowStr})`);
        }

        if (state.activeDataset) {
          if (state.currentView === 'attendance' && canShowAttendanceTab()) {
            renderAttendanceView();
          } else if (state.currentView === 'detail' && state.selectedAthleteId) {
            renderAthleteDetail(state.selectedAthleteId);
          } else if (state.currentView === 'athletes' && canShowAttendanceTab()) {
            renderAthletesView();
          }
        }
        return true;
      }

      // Lo script Google risponde ma è ancora la versione vecchia (solo commenti)
      state.attendanceCloudReady = false;
      if (state.isCoach) {
        setAttendanceSaveStatus('error', '⚠ Aggiorna lo script Google Sheets per attivare il sync cloud');
      }
      return false;
    } catch (err) {
      console.warn('Impossibile scaricare presenze dal cloud:', err);
      return false;
    }
  }

  async function loadAttendanceData() {
    refreshTodayDateIfRolledOver();
    const cached = loadAttendanceFromStorage();
    const embedded = state.activeDataset?.attendance ? normalizeAttendanceData(state.activeDataset.attendance) : null;
    state.attendance = cached || embedded || createDefaultAttendanceData();
    state.attendanceAvailable = Boolean(embedded || (cached && Object.keys(cached.records || {}).length > 0));
    state.attendanceCloudReady = false;

    // 1) Se su PC locale, carica subito anche eventuale file data/presenze.local.json
    if (isLocalPcEnvironment()) {
      try {
        const resp = await fetch(`${ATTENDANCE_API_URL}?ts=${Date.now()}`, { cache: 'no-store' });
        if (resp.ok) {
          const payload = await resp.json();
          if (payload && payload.available) {
            state.attendanceAvailable = true;
            if (payload.data) {
              state.attendance = normalizeAttendanceData(payload.data);
              saveAttendanceToStorage(state.attendance);
              setAttendanceSaveStatus('saved', '✓ Caricato da file locale PC');
            }
          }
        }
      } catch (err) {
        console.warn('API locale presenze non disponibile:', err);
      }
    }

    if (els.attCoachInput) {
      if (state.coachProfile?.name) {
        els.attCoachInput.value = state.coachProfile.name;
      } else if (!els.attCoachInput.value) {
        els.attCoachInput.value = localStorage.getItem(COACH_AUTHOR_KEY) || 'Coach Luca';
      }
    }
    updateAttendanceTabVisibility();

    // 2) Sincronizzazione cloud automatica dal Foglio Google (in tempo reale)
    await fetchRemoteAttendance(true);
    if (state.isCoach && state.attendanceCategory === 'ALL' && getCoachAssignedCategories().length > 0) {
      state.attendanceCategory = 'MINE';
    }
    updateAttendanceTabVisibility();
  }

  function shiftIsoDate(isoDate, deltaDays) {
    const m = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return todayIsoDate();
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    d.setUTCDate(d.getUTCDate() + deltaDays);
    const y = d.getUTCFullYear();
    const mo = String(d.getUTCMonth() + 1).padStart(2, '0');
    const da = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${mo}-${da}`;
  }

  function formatWeekdayDateIt(isoDate) {
    const m = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return isoDate || '—';
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const weekday = d.toLocaleDateString('it-IT', { weekday: 'long' });
    return `${weekday} ${m[3]}/${m[2]}/${m[1]}`;
  }

  function getIsoWeekKey(isoDate) {
    const m = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return '';
    const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  function isDateInPeriod(isoDate, period, refIsoDate) {
    if (period === 'season') return true;
    const ref = refIsoDate || todayIsoDate();
    if (period === 'week') {
      return getIsoWeekKey(isoDate) === getIsoWeekKey(ref);
    }
    if (period === 'month') {
      return isoDate.slice(0, 7) === ref.slice(0, 7);
    }
    if (period === '30d') {
      const minDate = shiftIsoDate(ref, -29);
      return isoDate >= minDate && isoDate <= ref;
    }
    return true;
  }

  function computeAttendanceStats(period = 'season', refIsoDate = todayIsoDate()) {
    const athletes = state.activeDataset?.athletes || [];
    const records = state.attendance?.records || {};
    const athleteById = new Map();
    for (const a of athletes) {
      athleteById.set(a.id, a);
    }

    const refWeekKey = getIsoWeekKey(refIsoDate || todayIsoDate());
    const catWeekDates = new Map();
    const athletePresences = new Map();
    const athleteDates = new Map();
    const athleteThisWeek = new Map();
    const distinctDates = new Set();

    const allDates = Object.keys(records).sort();
    for (const d of allDates) {
      if (!isDateInPeriod(d, period, refIsoDate)) continue;
      const dayMap = records[d];
      if (!dayMap || typeof dayMap !== 'object') continue;
      const presentIds = Object.keys(dayMap);
      if (presentIds.length === 0) continue;

      distinctDates.add(d);
      const wk = getIsoWeekKey(d);

      for (const aid of presentIds) {
        const ath = athleteById.get(aid);
        if (!ath) continue;
        const cat = ath.category || 'Altro';
        if (!catWeekDates.has(cat)) catWeekDates.set(cat, new Map());
        const wkMap = catWeekDates.get(cat);
        if (!wkMap.has(wk)) wkMap.set(wk, new Set());
        wkMap.get(wk).add(d);

        athletePresences.set(aid, (athletePresences.get(aid) || 0) + 1);
        if (!athleteDates.has(aid)) athleteDates.set(aid, []);
        athleteDates.get(aid).push({
          date: d,
          weekKey: wk,
          coach: dayMap[aid]?.coach || ''
        });
        if (wk === refWeekKey) {
          athleteThisWeek.set(aid, (athleteThisWeek.get(aid) || 0) + 1);
        }
      }
    }

    const byCategory = new Map();
    for (const cat of getOrderedCategories(athletes)) {
      const maxPerWeek = getWeeklyMaxForCategory(cat);
      const wkMap = catWeekDates.get(cat) || new Map();
      let totalExpected = 0;
      let totalSessionsRecorded = 0;
      for (const datesSet of wkMap.values()) {
        totalSessionsRecorded += datesSet.size;
        totalExpected += Math.min(datesSet.size, maxPerWeek);
      }
      byCategory.set(cat, {
        maxPerWeek,
        activeWeeks: wkMap.size,
        totalExpected,
        totalSessionsRecorded
      });
    }

    const byAthlete = new Map();
    for (const a of athletes) {
      const cat = a.category || 'Altro';
      const catStat = byCategory.get(cat) || {
        maxPerWeek: getWeeklyMaxForCategory(cat),
        activeWeeks: 0,
        totalExpected: 0,
        totalSessionsRecorded: 0
      };
      const presentCount = athletePresences.get(a.id) || 0;
      const expectedCount = catStat.totalExpected;
      const pct = expectedCount > 0 ? Math.min(100, Math.round((presentCount / expectedCount) * 100)) : null;
      byAthlete.set(a.id, {
        presentCount,
        expectedCount,
        pct,
        maxPerWeek: catStat.maxPerWeek,
        activeWeeks: catStat.activeWeeks,
        sessionsRecorded: catStat.totalSessionsRecorded,
        thisWeekCount: athleteThisWeek.get(a.id) || 0,
        dates: (athleteDates.get(a.id) || []).slice().sort((x, y) => y.date.localeCompare(x.date))
      });
    }

    return {
      byAthlete,
      byCategory,
      totalDistinctDays: distinctDates.size
    };
  }

  function attendancePctTone(pct) {
    if (pct === null || pct === undefined) return 'att-pct-empty';
    if (pct >= 75) return 'att-pct-high';
    if (pct >= 50) return 'att-pct-mid';
    return 'att-pct-low';
  }

  function getActiveCoachNameForCategory(category) {
    const typed = String(els.attCoachInput?.value || '').trim();
    if (typed) return typed;
    const catCoach = getGroupCoachForCategory(category);
    if (catCoach) return catCoach;
    return localStorage.getItem(COACH_AUTHOR_KEY) || 'Coach';
  }

  function toggleAthleteAttendance(athleteId) {
    if (!canShowAttendanceTab()) return;
    if (!state.attendance) state.attendance = createDefaultAttendanceData();
    const isoDate = state.attendanceDate || todayIsoDate();
    if (!state.attendance.records[isoDate]) {
      state.attendance.records[isoDate] = {};
    }
    const dayMap = state.attendance.records[isoDate];
    const ath = (state.activeDataset?.athletes || []).find((a) => a.id === athleteId);
    const nowIso = new Date().toISOString();
    let isNowPresent = false;
    let coachUsed = '';

    if (dayMap[athleteId]) {
      delete dayMap[athleteId];
      if (Object.keys(dayMap).length === 0) {
        delete state.attendance.records[isoDate];
      }
      isNowPresent = false;
    } else {
      coachUsed = getActiveCoachNameForCategory(ath?.category);
      dayMap[athleteId] = {
        coach: coachUsed,
        updatedAt: nowIso
      };
      isNowPresent = true;
    }

    saveAttendanceData({
      action: 'toggle',
      item: {
        date: isoDate,
        athleteId,
        athleteName: ath ? ath.name : '',
        category: ath ? ath.category : '',
        present: isNowPresent,
        coach: coachUsed,
        updatedAt: nowIso
      }
    });
    renderAttendanceView();
    renderAthletesView();
  }

  function getFilteredAttendanceAthletes() {
    const ds = state.activeDataset;
    if (!ds) return [];
    const q = state.attendanceSearch.trim().toLowerCase();
    const myCats = state.attendanceCategory === 'MINE' ? getCoachAssignedCategories() : [];
    return (ds.athletes || []).filter((a) => {
      if (state.attendanceCategory === 'MINE') {
        if (myCats.length > 0 && !myCats.includes(a.category)) return false;
      } else if (state.attendanceCategory !== 'ALL' && a.category !== state.attendanceCategory) {
        return false;
      }
      if (state.attendanceGender !== 'ALL' && a.gender !== state.attendanceGender) return false;
      if (q) {
        const hay = `${a.name} ${a.birthYear || ''} ${a.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function markVisibleAttendance(markPresent) {
    if (!canShowAttendanceTab()) return;
    const filtered = getFilteredAttendanceAthletes();
    if (filtered.length === 0) return;

    const isoDate = state.attendanceDate || todayIsoDate();
    if (!state.attendance) state.attendance = createDefaultAttendanceData();
    const nowIso = new Date().toISOString();
    const batchItems = [];

    if (!markPresent) {
      const existingCount = filtered.filter((a) => Boolean(state.attendance.records[isoDate]?.[a.id])).length;
      if (existingCount === 0) return;
      if (existingCount > 3 && !confirm(`Rimuovere la presenza di ${existingCount} atleti per il ${formatDateIt(isoDate)}?`)) {
        return;
      }
      const dayMap = state.attendance.records[isoDate];
      if (dayMap) {
        for (const a of filtered) {
          if (dayMap[a.id]) {
            delete dayMap[a.id];
            batchItems.push({
              date: isoDate,
              athleteId: a.id,
              athleteName: a.name,
              category: a.category,
              present: false,
              coach: '',
              updatedAt: nowIso
            });
          }
        }
        if (Object.keys(dayMap).length === 0) {
          delete state.attendance.records[isoDate];
        }
      }
    } else {
      if (!state.attendance.records[isoDate]) {
        state.attendance.records[isoDate] = {};
      }
      const dayMap = state.attendance.records[isoDate];
      for (const a of filtered) {
        if (!dayMap[a.id]) {
          const coach = getActiveCoachNameForCategory(a.category);
          dayMap[a.id] = {
            coach,
            updatedAt: nowIso
          };
          batchItems.push({
            date: isoDate,
            athleteId: a.id,
            athleteName: a.name,
            category: a.category,
            present: true,
            coach,
            updatedAt: nowIso
          });
        }
      }
    }

    if (batchItems.length === 0) return;

    saveAttendanceData({
      action: 'batch',
      items: batchItems
    });
    renderAttendanceView();
    renderAthletesView();
  }

  function renderAttendanceSettingsGrid() {
    if (!els.attSettingsGrid || !state.activeDataset) return;
    const cats = getOrderedCategories(state.activeDataset.athletes || []);
    els.attSettingsGrid.innerHTML = cats
      .map((cat) => {
        const maxVal = getWeeklyMaxForCategory(cat);
        const coachVal = getGroupCoachForCategory(cat);
        return `
          <div class="att-setting-row">
            <div class="att-setting-cat">${escapeHtml(cat)}</div>
            <div class="att-setting-inputs">
              <div>
                <label>Max / sett.</label>
                <input type="number" min="1" max="7" step="1" class="att-max-input" data-cat="${escapeHtml(cat)}" value="${maxVal}">
              </div>
              <div>
                <label>Allenatore gruppo</label>
                <input type="text" maxlength="40" class="att-group-coach-input" data-cat="${escapeHtml(cat)}" value="${escapeHtml(coachVal)}" placeholder="Es. Coach Luca">
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    els.attSettingsGrid.querySelectorAll('.att-max-input').forEach((inp) => {
      inp.addEventListener('change', () => {
        const cat = inp.dataset.cat;
        let val = parseInt(inp.value, 10);
        if (!Number.isInteger(val) || val < 1) val = 1;
        if (val > 7) val = 7;
        inp.value = String(val);
        if (!state.attendance) state.attendance = createDefaultAttendanceData();
        state.attendance.settings.weeklyMaxByCategory[cat] = val;
        saveAttendanceData({
          action: 'save_settings',
          settings: state.attendance.settings
        });
        renderAttendanceView();
        renderAthletesView();
      });
    });

    els.attSettingsGrid.querySelectorAll('.att-group-coach-input').forEach((inp) => {
      inp.addEventListener('change', () => {
        const cat = inp.dataset.cat;
        const val = inp.value.trim();
        if (!state.attendance) state.attendance = createDefaultAttendanceData();
        if (val) {
          state.attendance.settings.coachByCategory[cat] = val;
        } else {
          delete state.attendance.settings.coachByCategory[cat];
        }
        saveAttendanceData({
          action: 'save_settings',
          settings: state.attendance.settings
        });
        renderAttendanceView();
      });
    });
  }

  function renderAttendanceCategoryPills() {
    if (!els.attCategoryPills || !state.activeDataset) return;
    const athletes = state.activeDataset.athletes || [];
    const cats = getOrderedCategories(athletes);
    const counts = new Map();
    for (const a of athletes) {
      counts.set(a.category, (counts.get(a.category) || 0) + 1);
    }

    const myCats = getCoachAssignedCategories();
    const myCount = myCats.length > 0
      ? athletes.filter((a) => myCats.includes(a.category)).length
      : 0;

    if (state.attendanceCategory === 'MINE' && myCats.length === 0) {
      state.attendanceCategory = 'ALL';
    }

    const pills = [];
    if (myCats.length > 0) {
      pills.push(
        `<button type="button" class="cat-pill cat-pill-mine ${state.attendanceCategory === 'MINE' ? 'active' : ''}" data-att-cat="MINE">⭐ I miei gruppi (${myCount})</button>`
      );
    }
    pills.push(
      `<button type="button" class="cat-pill ${state.attendanceCategory === 'ALL' ? 'active' : ''}" data-att-cat="ALL">Tutti i gruppi (${athletes.length})</button>`,
      ...cats.map((c) => {
        const maxW = getWeeklyMaxForCategory(c);
        return `<button type="button" class="cat-pill ${state.attendanceCategory === c ? 'active' : ''}" data-att-cat="${escapeHtml(c)}">${escapeHtml(c)} · ${maxW}/sett (${counts.get(c) || 0})</button>`;
      })
    );

    els.attCategoryPills.innerHTML = pills.join('');
    els.attCategoryPills.querySelectorAll('[data-att-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.attendanceCategory = btn.dataset.attCat;
        if (state.attendanceCategory === 'MINE' && state.coachProfile?.name && els.attCoachInput) {
          els.attCoachInput.value = state.coachProfile.name;
        } else if (state.attendanceCategory !== 'ALL' && state.attendanceCategory !== 'MINE') {
          const defaultCoach = getGroupCoachForCategory(state.attendanceCategory);
          if (defaultCoach && els.attCoachInput && !state.coachProfile?.name) {
            els.attCoachInput.value = defaultCoach;
          }
        }
        renderAttendanceView();
      });
    });
  }

  function renderAttendanceView() {
    if (!canShowAttendanceTab() || !state.activeDataset) return;

    const adminAllowed = isCoachAdmin();
    if (els.attToggleSettingsBtn) {
      els.attToggleSettingsBtn.classList.toggle('hidden', !adminAllowed);
    }
    if (!adminAllowed && els.attSettingsPanel) {
      state.attendanceSettingsOpen = false;
      els.attSettingsPanel.classList.add('hidden');
    }

    const isoDate = state.attendanceDate || todayIsoDate();
    if (els.attDateInput) els.attDateInput.value = isoDate;
    if (els.attDateLabel) els.attDateLabel.textContent = formatWeekdayDateIt(isoDate);
    if (els.attPeriodSelect) els.attPeriodSelect.value = state.attendancePeriod;
    if (els.attGenderFilter) els.attGenderFilter.value = state.attendanceGender;

    renderAttendanceCategoryPills();
    if (state.attendanceSettingsOpen && adminAllowed) {
      renderAttendanceSettingsGrid();
    }

    const filtered = getFilteredAttendanceAthletes();
    const stats = computeAttendanceStats(state.attendancePeriod, isoDate);
    const dayMap = state.attendance?.records?.[isoDate] || {};

    const presentTodayFiltered = filtered.filter((a) => Boolean(dayMap[a.id])).length;
    const pctValues = filtered
      .map((a) => stats.byAthlete.get(a.id)?.pct)
      .filter((v) => v !== null && v !== undefined);
    const avgPct = pctValues.length > 0
      ? Math.round(pctValues.reduce((sum, v) => sum + v, 0) / pctValues.length)
      : null;

    const activeGroupLabel = state.attendanceCategory === 'MINE'
      ? `I miei gruppi (${state.coachProfile?.name || 'Coach'})`
      : state.attendanceCategory === 'ALL'
        ? 'Tutte le categorie'
        : `${state.attendanceCategory} · max ${getWeeklyMaxForCategory(state.attendanceCategory)}/sett`;

    els.attSummaryStrip.innerHTML = `
      <div class="att-stat-card">
        <div class="att-stat-val">${presentTodayFiltered} / ${filtered.length}</div>
        <div class="att-stat-lbl">Presenti il ${escapeHtml(formatDateShort(isoDate))}</div>
      </div>
      <div class="att-stat-card">
        <div class="att-stat-val">${avgPct !== null ? `${avgPct}%` : '—'}</div>
        <div class="att-stat-lbl">Media presenze visibili</div>
      </div>
      <div class="att-stat-card">
        <div class="att-stat-val">${stats.totalDistinctDays}</div>
        <div class="att-stat-lbl">Giorni registrati nel periodo</div>
      </div>
      <div class="att-stat-card">
        <div class="att-stat-val" style="font-size:15px;">${escapeHtml(activeGroupLabel)}</div>
        <div class="att-stat-lbl">Gruppo selezionato</div>
      </div>
    `;

    if (filtered.length === 0) {
      els.attAthletesContainer.innerHTML = '<div class="card empty-state">Nessun atleta trovato con i filtri selezionati.</div>';
      return;
    }

    const grouped = new Map();
    for (const cat of getOrderedCategories(filtered)) {
      grouped.set(cat, []);
    }
    for (const a of filtered) {
      grouped.get(a.category || 'Altro').push(a);
    }

    const htmlParts = [];
    for (const [cat, list] of grouped.entries()) {
      if (list.length === 0) continue;
      const maxW = getWeeklyMaxForCategory(cat);
      const groupCoach = getGroupCoachForCategory(cat);
      const catPresentToday = list.filter((a) => Boolean(dayMap[a.id])).length;

      const cardsHtml = list
        .map((a) => {
          const recToday = dayMap[a.id];
          const isPresent = Boolean(recToday);
          const st = stats.byAthlete.get(a.id) || { presentCount: 0, expectedCount: 0, pct: null, maxPerWeek: maxW };
          const pctText = st.pct !== null ? `${st.pct}%` : '—';
          const pctCls = attendancePctTone(st.pct);
          const ratioText = st.expectedCount > 0 ? `${st.presentCount}/${st.expectedCount} all.` : '0 sessioni';
          const metaTxt = [a.birthYear ? String(a.birthYear) : '', a.gender || ''].filter(Boolean).join(' · ');
          const presentTag = isPresent
            ? `<div class="att-card-present-tag">✓ Presente${recToday.coach ? ` · ${escapeHtml(recToday.coach)}` : ''}</div>`
            : '';

          return `
            <div class="att-card ${isPresent ? 'att-present' : ''}" role="button" tabindex="0"
              aria-pressed="${isPresent ? 'true' : 'false'}" data-att-athlete-id="${escapeHtml(a.id)}">
              <div class="att-card-left">
                <div class="att-check-circle" aria-hidden="true">✓</div>
                <div class="att-card-info">
                  <div class="att-card-name">${escapeHtml(a.name)}</div>
                  <div class="att-card-sub">${escapeHtml(metaTxt || cat)}</div>
                  ${presentTag}
                </div>
              </div>
              <div class="att-card-right">
                <span class="att-pct-badge ${pctCls}" title="Presenze su massimo ${st.maxPerWeek} allenamenti/settimana">${pctText}</span>
                <div class="att-card-ratio-row">
                  <span class="att-card-ratio">${escapeHtml(ratioText)}</span>
                  <button type="button" class="att-history-btn" data-att-history-id="${escapeHtml(a.id)}"
                    title="Vedi storico date presenze">📅</button>
                </div>
              </div>
            </div>
          `;
        })
        .join('');

      htmlParts.push(`
        <section class="category-section">
          <div class="category-heading">
            <div class="att-cat-meta">
              <h2>${escapeHtml(cat)}</h2>
              <span class="att-max-pill">Max ${maxW}/sett</span>
              ${groupCoach ? `<span class="att-coach-pill">⏱️ ${escapeHtml(groupCoach)}</span>` : ''}
            </div>
            <span class="count-pill">Presenti oggi: ${catPresentToday} / ${list.length}</span>
          </div>
          <div class="att-grid">${cardsHtml}</div>
        </section>
      `);
    }

    els.attAthletesContainer.innerHTML = htmlParts.join('');

    els.attAthletesContainer.querySelectorAll('.att-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.att-history-btn')) return;
        toggleAthleteAttendance(card.dataset.attAthleteId);
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleAthleteAttendance(card.dataset.attAthleteId);
        }
      });
    });

    els.attAthletesContainer.querySelectorAll('.att-history-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openAthleteAttendanceHistory(btn.dataset.attHistoryId);
      });
    });
  }

  function openAthleteAttendanceHistory(athleteId) {
    const athlete = (state.activeDataset?.athletes || []).find((a) => a.id === athleteId);
    if (!athlete || !els.attHistoryModal) return;

    const seasonStats = computeAttendanceStats('season', todayIsoDate());
    const st = seasonStats.byAthlete.get(athleteId) || {
      presentCount: 0,
      expectedCount: 0,
      pct: null,
      maxPerWeek: getWeeklyMaxForCategory(athlete.category),
      activeWeeks: 0,
      dates: []
    };

    els.attHistoryTitle.textContent = `📅 Storico Presenze · ${athlete.name}`;

    const listHtml = st.dates.length === 0
      ? '<div class="empty-state">Nessuna presenza ancora registrata per questo atleta.</div>'
      : `<div class="att-history-list">${st.dates
          .map((item) => `
            <div class="att-history-item">
              <span><strong>${escapeHtml(formatWeekdayDateIt(item.date))}</strong></span>
              <span class="muted-small">${item.coach ? `⏱️ ${escapeHtml(item.coach)}` : 'Presente'}</span>
            </div>
          `)
          .join('')}</div>`;

    els.attHistoryBody.innerHTML = `
      <div class="att-history-summary">
        <div class="att-history-stat">
          <strong>${st.pct !== null ? `${st.pct}%` : '—'}</strong>
          <span>Presenze stagione</span>
        </div>
        <div class="att-history-stat">
          <strong>${st.presentCount} / ${st.expectedCount}</strong>
          <span>Allenamenti (${st.activeWeeks} sett.)</span>
        </div>
        <div class="att-history-stat">
          <strong>${st.maxPerWeek} / sett.</strong>
          <span>Target ${escapeHtml(athlete.category)}</span>
        </div>
      </div>
      ${listHtml}
    `;

    els.attHistoryModal.classList.remove('hidden');
  }

  function exportAttendanceCsv() {
    if (!state.activeDataset) return;
    const athletes = state.activeDataset.athletes || [];
    const stats = computeAttendanceStats(state.attendancePeriod, state.attendanceDate || todayIsoDate());
    const headers = [
      'Atleta',
      'Categoria',
      'Anno',
      'Sesso',
      'Max/Settimana',
      'Presenze',
      'Allenamenti Attesi',
      'Percentuale',
      'Settimane Attive',
      'Ultima Presenza',
      'Date Presenze'
    ];
    const rows = athletes.map((a) => {
      const st = stats.byAthlete.get(a.id) || {
        presentCount: 0,
        expectedCount: 0,
        pct: null,
        maxPerWeek: getWeeklyMaxForCategory(a.category),
        activeWeeks: 0,
        dates: []
      };
      const lastDate = st.dates.length > 0 ? formatDateIt(st.dates[0].date) : '';
      const allDatesStr = st.dates.map((d) => formatDateIt(d.date)).join(', ');
      return [
        `"${String(a.name || '').replace(/"/g, '""')}"`,
        `"${String(a.category || '').replace(/"/g, '""')}"`,
        `"${String(a.birthYear || '')}"`,
        `"${String(a.gender || '')}"`,
        `"${st.maxPerWeek}"`,
        `"${st.presentCount}"`,
        `"${st.expectedCount}"`,
        `"${st.pct !== null ? st.pct + '%' : ''}"`,
        `"${st.activeWeeks}"`,
        `"${lastDate}"`,
        `"${allDatesStr}"`
      ];
    });
    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `presenze_dinamica_${todayIsoDate()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /* ==================== RENDERING ==================== */

  function computeRelayPbKeys(relays) {
    const bestByGroup = new Map();
    for (const rel of relays || []) {
      if (!Number.isFinite(rel.timeCs) || rel.timeCs <= 0) continue;
      const gk = `${rel.category}|${rel.gender}|${rel.event}`;
      const cur = bestByGroup.get(gk);
      if (!cur || rel.timeCs < cur.timeCs) {
        bestByGroup.set(gk, rel);
      }
    }
    const keys = new Set();
    for (const best of bestByGroup.values()) {
      keys.add(`${best.category}|${best.gender}|${best.event}|${best.date}|${best.timeCs}|${best.teamLabel}`);
    }
    return keys;
  }

  function relayRecordKey(rel) {
    return `${rel.category}|${rel.gender}|${rel.event}|${rel.date}|${rel.timeCs}|${rel.teamLabel}`;
  }

  function genderLabel(g) {
    if (g === 'F') return 'Femmine';
    if (g === 'M') return 'Maschi';
    if (g === 'Mista') return 'Mista';
    return g || '—';
  }

  function renderRelayCardHtml(rel, pbKeys, isStartlist = false) {
    const isPb = !isStartlist && Number.isFinite(rel.timeCs) && pbKeys.has(relayRecordKey(rel));
    const gCls = rel.gender === 'F' ? 'relay-gender-F' : rel.gender === 'M' ? 'relay-gender-M' : rel.gender === 'Mista' ? 'relay-gender-Mista' : '';
    const swimmers = Array.isArray(rel.swimmers) && rel.swimmers.length > 0 ? rel.swimmers : [];
    const legsHtml = swimmers.length > 0
      ? `<div class="relay-legs">${swimmers.map((s, idx) => `${idx + 1}. ${escapeHtml(s)}`).join(' · ')}</div>`
      : (rel.teamLabel && rel.teamLabel !== 'Dinamica Sport' ? `<div class="relay-legs">${escapeHtml(rel.teamLabel)}</div>` : '');
    const posTxt = !isStartlist && rel.position ? ` · ${rel.position}° posto` : '';
    const rightBadge = isStartlist
      ? `<span class="tag-startlist">Startlist</span>`
      : `<span class="time-badge">${escapeHtml(rel.time || '—')}</span>${isPb ? '<span class="tag-pb">PB</span>' : ''}${rel.isLive ? '<span class="tag-live">LIVE</span>' : ''}`;

    return `
      <div class="relay-card">
        <div class="relay-card-top">
          <div>
            <div class="relay-event-name">${escapeHtml(rel.event)}</div>
            <div class="relay-meta">
              <span class="relay-gender-pill ${gCls}">${escapeHtml(genderLabel(rel.gender))}</span>
              ${escapeHtml(formatDateIt(rel.date))} · ${escapeHtml(rel.meet)} (${escapeHtml(rel.pool || '25m')})${escapeHtml(posTxt)}
            </div>
          </div>
          <div class="pb-right">${rightBadge}</div>
        </div>
        ${legsHtml}
      </div>
    `;
  }

  function renderApp() {
    const ds = state.activeDataset;
    if (!ds) return;

    els.clubTitle.textContent = ds.clubName || 'Dinamica Sport s.s.d. a r.l.';
    els.lastUpdatedText.textContent = `Aggiornato: ${formatDateTimeIt(ds.generatedAt)}`;

    const resCount = (ds.results || []).length;
    const entCount = (ds.entries || []).length;
    const relCount = (ds.relays || []).length;
    if (resCount === 0 && relCount === 0) {
      els.statusBanner.innerHTML =
        `Ancora nessun risultato ufficiale pubblicato su <strong>nuotopiemonte-uisp.it</strong>. Sono già caricati <strong>${(ds.athletes || []).length} atleti</strong> per categoria e <strong>${entCount} iscrizioni</strong> in startlist.`;
      els.statusBanner.className = 'banner';
    } else {
      els.statusBanner.className = 'banner hidden';
    }

    renderCategoryPills();
    renderAthletesView();
    renderRelayFilters();
    renderRelaysView();
    renderRankingFilters();
    renderRankingView();
    renderClubRankingsFilters();
    renderClubRankingsView();
    updateAttendanceTabVisibility();
    if (canShowAttendanceTab()) {
      renderAttendanceView();
    }

    if (state.currentView === 'detail' && state.selectedAthleteId) {
      renderAthleteDetail(state.selectedAthleteId);
    }
    switchView(state.currentView);
  }

  function switchView(viewName) {
    if (viewName === 'attendance' && !canShowAttendanceTab()) {
      viewName = 'athletes';
    }
    state.currentView = viewName;
    els.viewAthletes.classList.toggle('hidden', viewName !== 'athletes');
    els.viewDetail.classList.toggle('hidden', viewName !== 'detail');
    els.viewRelays.classList.toggle('hidden', viewName !== 'relays');
    els.viewRanking.classList.toggle('hidden', viewName !== 'ranking');
    els.viewClubRankings.classList.toggle('hidden', viewName !== 'club-rankings');
    if (els.viewAttendance) {
      els.viewAttendance.classList.toggle('hidden', viewName !== 'attendance');
    }

    if (viewName === 'attendance' && canShowAttendanceTab()) {
      refreshTodayDateIfRolledOver();
      renderAttendanceView();
      fetchRemoteAttendance(false);
    }

    els.navTabs.forEach((tab) => {
      const target = tab.dataset.view;
      const isActive = target === viewName || (viewName === 'detail' && target === 'athletes');
      tab.classList.toggle('active', isActive);
    });
  }

  function getOrderedCategories(items) {
    const order = state.activeDataset?.categoryOrder || [];
    const cats = Array.from(new Set((items || []).map((a) => a.category || 'Altro')));
    cats.sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia !== -1 || ib !== -1) {
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      }
      return a.localeCompare(b, 'it');
    });
    return cats;
  }

  function renderCategoryPills() {
    const athletes = state.activeDataset.athletes || [];
    const cats = getOrderedCategories(athletes);
    const counts = new Map();
    for (const a of athletes) {
      counts.set(a.category, (counts.get(a.category) || 0) + 1);
    }

    const pills = [
      `<button type="button" class="cat-pill ${state.selectedCategory === 'ALL' ? 'active' : ''}" data-cat="ALL">Tutte (${athletes.length})</button>`,
      ...cats.map(
        (c) =>
          `<button type="button" class="cat-pill ${state.selectedCategory === c ? 'active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)} (${counts.get(c) || 0})</button>`
      )
    ];

    els.categoryPills.innerHTML = pills.join('');
    els.categoryPills.querySelectorAll('.cat-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedCategory = btn.dataset.cat;
        renderCategoryPills();
        renderAthletesView();
      });
    });
  }

  function renderAthletesView() {
    const ds = state.activeDataset;
    const q = state.searchQuery.trim().toLowerCase();
    const filtered = (ds.athletes || []).filter((a) => {
      if (state.selectedCategory !== 'ALL' && a.category !== state.selectedCategory) return false;
      if (state.selectedGender !== 'ALL' && a.gender !== state.selectedGender) return false;
      if (q) {
        const hay = `${a.name} ${a.birthYear || ''} ${a.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      els.athletesContainer.innerHTML = '<div class="card empty-state">Nessun atleta trovato con i filtri selezionati.</div>';
      return;
    }

    const resByAthlete = new Map();
    for (const r of ds.results || []) {
      if (!resByAthlete.has(r.athleteId)) resByAthlete.set(r.athleteId, []);
      resByAthlete.get(r.athleteId).push(r);
    }

    const entByAthlete = new Map();
    for (const e of ds.entries || []) {
      if (!entByAthlete.has(e.athleteId)) entByAthlete.set(e.athleteId, []);
      entByAthlete.get(e.athleteId).push(e);
    }

    const allRelays = ds.relays || [];
    const relayPbKeys = computeRelayPbKeys(allRelays);
    const matchesRelayFilter = (rel) => {
      if (state.selectedGender !== 'ALL' && rel.gender !== state.selectedGender && rel.gender !== 'Mista') return false;
      if (q) {
        const hay = `${rel.event} ${rel.category} ${rel.teamLabel || ''} ${(rel.swimmers || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    };

    const grouped = new Map();
    for (const cat of getOrderedCategories(filtered)) {
      grouped.set(cat, []);
    }
    for (const a of filtered) {
      grouped.get(a.category || 'Altro').push(a);
    }

    const attendanceStats = canShowAttendanceTab()
      ? computeAttendanceStats('season', todayIsoDate())
      : null;

    const htmlParts = [];
    for (const [cat, list] of grouped.entries()) {
      if (list.length === 0) continue;
      const cardsHtml = list
        .map((a) => {
          const aRes = getAthleteResultsWithSimulated(a.id);
          const aEnt = entByAthlete.get(a.id) || [];
          const pbs = computeAthletePBs(aRes);
          const avatarCls = a.gender === 'F' ? 'avatar-F' : a.gender === 'M' ? 'avatar-M' : 'avatar-X';
          let summaryText = '';
          if (pbs.length > 0) {
            const topPb = pbs[0];
            summaryText = `${pbs.length} PB · ${topPb.event}: ${topPb.pbFormatted}`;
          } else if (aEnt.length > 0) {
            summaryText = `${aEnt.length} gar${aEnt.length === 1 ? 'a' : 'e'} in startlist`;
          } else {
            summaryText = 'Nessuna gara registrata';
          }
          let attBadgeHtml = '';
          if (attendanceStats) {
            const st = attendanceStats.byAthlete.get(a.id);
            if (st && st.pct !== null) {
              attBadgeHtml = `<span class="athlete-att-inline ${attendancePctTone(st.pct)}" title="Presenze allenamenti (${st.presentCount}/${st.expectedCount})">${st.pct}% pres.</span>`;
            }
          }
          let goalsBadgeHtml = '';
          const athGoals = getGoalsForAthlete(a.id, a.name);
          if (athGoals.length > 0) {
            const hitCount = athGoals.filter((g) => evaluateGoalStatus(g, aRes).achieved).length;
            if (hitCount > 0) {
              goalsBadgeHtml = `<span class="athlete-goals-inline achieved" title="Obiettivi centrati: ${hitCount} su ${athGoals.length}">${GREEN_FLAG_SVG} ${hitCount}/${athGoals.length}</span>`;
            } else {
              goalsBadgeHtml = `<span class="athlete-goals-inline" title="Obiettivi impostati: ${athGoals.length}">🎯 ${athGoals.length}</span>`;
            }
          }
          let trophiesBadgeHtml = '';
          const persistedAthTrophies = getActiveTrophiesList().filter(
            (t) => t.athleteId === a.id && (t.kind === 'coach' || t.kind === 'auto_history')
          );
          if (persistedAthTrophies.length > 0) {
            trophiesBadgeHtml = `<span class="athlete-trophies-inline" title="Trofei sbloccati: ${persistedAthTrophies.length}">🏆 ${persistedAthTrophies.length}</span>`;
          }
          const yearTxt = a.birthYear ? ` · ${a.birthYear}` : '';
          const sexTxt = a.gender ? ` · ${a.gender}` : '';
          return `
            <button type="button" class="athlete-card" data-athlete-id="${escapeHtml(a.id)}">
              <div class="avatar ${avatarCls}">${escapeHtml(initialsOf(a.name))}</div>
              <div class="athlete-info">
                <div class="athlete-name">${escapeHtml(a.name)}</div>
                <div class="athlete-meta">${escapeHtml(a.category)}${escapeHtml(yearTxt)}${escapeHtml(sexTxt)}${attBadgeHtml}${goalsBadgeHtml}${trophiesBadgeHtml}</div>
                <div class="athlete-summary">${escapeHtml(summaryText)}</div>
              </div>
            </button>
          `;
        })
        .join('');

      const catRelays = allRelays.filter((rel) => rel.category === cat && matchesRelayFilter(rel));
      const catRelayEntries = (ds.relayEntries || []).filter((rel) => rel.category === cat && matchesRelayFilter(rel));
      let relaysHtml = '';
      if (catRelays.length > 0 || catRelayEntries.length > 0) {
        const sortedCatRelays = [...catRelays].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        const sortedCatEntries = [...catRelayEntries].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
        const cards = [
          ...sortedCatRelays.map((rel) => renderRelayCardHtml(rel, relayPbKeys, false)),
          ...sortedCatEntries.map((rel) => renderRelayCardHtml(rel, relayPbKeys, true))
        ].join('');
        relaysHtml = `
          <div class="category-relays-wrap">
            <div class="category-relays-header">
              <div class="category-relays-title">Staffette · ${escapeHtml(cat)} (${catRelays.length + catRelayEntries.length})</div>
              <button type="button" class="link-btn" data-open-relay-cat="${escapeHtml(cat)}">Vedi tutte &rarr;</button>
            </div>
            <div class="relay-grid">${cards}</div>
          </div>
        `;
      }

      htmlParts.push(`
        <section class="category-section">
          <div class="category-heading">
            <h2>${escapeHtml(cat)}</h2>
            <span class="count-pill">${list.length} atlet${list.length === 1 ? 'a' : 'i'}</span>
          </div>
          <div class="athletes-grid">${cardsHtml}</div>
          ${relaysHtml}
        </section>
      `);
    }

    els.athletesContainer.innerHTML = htmlParts.join('');
    els.athletesContainer.querySelectorAll('.athlete-card').forEach((card) => {
      card.addEventListener('click', () => {
        openAthleteDetail(card.dataset.athleteId);
      });
    });
    els.athletesContainer.querySelectorAll('[data-open-relay-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        els.relayCategorySelect.value = btn.dataset.openRelayCat;
        renderRelaysView();
        switchView('relays');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  function openAthleteDetail(athleteId) {
    state.selectedAthleteId = athleteId;
    state.selectedChartEvent = '';
    state.selectedChartPool = 'ALL';
    state.selectedSubtab = 'history';
    state.trophyFilter = 'all';
    renderAthleteDetail(athleteId);
    switchView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderAthleteDetail(athleteId) {
    const ds = state.activeDataset;
    const athlete = (ds.athletes || []).find((a) => a.id === athleteId);
    if (!athlete) {
      switchView('athletes');
      return;
    }

    const aRes = getAthleteResultsWithSimulated(athleteId);
    const aEnt = (ds.entries || []).filter((e) => e.athleteId === athleteId);
    const pbs = computeAthletePBs(aRes);

    const normAthleteName = athlete.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const matchRelayMember = (rel) => {
      if (Array.isArray(rel.swimmerIds) && rel.swimmerIds.includes(athleteId)) return true;
      return Array.isArray(rel.swimmers) && rel.swimmers.some((s) => s.toLowerCase().replace(/[^a-z0-9]/g, '') === normAthleteName);
    };
    const aRelays = (ds.relays || []).filter(matchRelayMember);
    const aRelayEntries = (ds.relayEntries || []).filter(matchRelayMember);

    const subMeta = [
      athlete.category,
      athlete.birthYear ? `Anno ${athlete.birthYear}` : '',
      athlete.gender === 'F' ? 'Femmine' : athlete.gender === 'M' ? 'Maschi' : athlete.gender,
      athlete.tessera ? `Tessera ${athlete.tessera}` : ''
    ]
      .filter(Boolean)
      .join(' · ');

    let attendanceKpiHtml = '';
    let attendanceBarHtml = '';
    let kpiStripCls = 'kpi-strip';
    if (canShowAthleteAttendanceKpi()) {
      const seasonStats = computeAttendanceStats('season', todayIsoDate());
      const st = seasonStats.byAthlete.get(athleteId) || {
        presentCount: 0,
        expectedCount: 0,
        pct: null,
        maxPerWeek: getWeeklyMaxForCategory(athlete.category),
        thisWeekCount: 0
      };
      kpiStripCls = 'kpi-strip kpi-strip-4';
      const pctDisplay = st.pct !== null ? `${st.pct}%` : '—';
      const subDisplay = st.expectedCount > 0
        ? `${st.presentCount}/${st.expectedCount} · max ${st.maxPerWeek}/sett`
        : `Max ${st.maxPerWeek}/sett`;
      attendanceKpiHtml = `
        <div class="kpi-box kpi-box-attendance">
          <div class="kpi-val">${escapeHtml(pctDisplay)}</div>
          <div class="kpi-lbl">Presenze allenamenti</div>
          <div class="kpi-sub">${escapeHtml(subDisplay)}</div>
        </div>
      `;
      if (st.expectedCount > 0 && st.pct !== null) {
        const fillCls = st.pct >= 75 ? '' : st.pct >= 50 ? 'mid' : 'low';
        attendanceBarHtml = `
          <div class="hero-attendance-bar-wrap">
            <div class="hero-attendance-bar-top">
              <span>🏊 Costanza allenamenti: <strong>${st.pct}%</strong> (${st.presentCount} su ${st.expectedCount} attesi · max ${st.maxPerWeek}/sett)</span>
              <span>Questa settimana: <strong>${st.thisWeekCount}/${st.maxPerWeek}</strong></span>
            </div>
            <div class="hero-attendance-track">
              <div class="hero-attendance-fill ${fillCls}" style="width: ${st.pct}%;"></div>
            </div>
          </div>
        `;
      }
    }

    els.athleteHeaderCard.innerHTML = `
      <div class="hero-main">
        <div>
          <h2>${escapeHtml(athlete.name)}</h2>
          <div class="hero-sub">${escapeHtml(subMeta)}</div>
        </div>
      </div>
      <div class="${kpiStripCls}">
        <div class="kpi-box">
          <div class="kpi-val">${aRes.length}</div>
          <div class="kpi-lbl">Gare ufficiali</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-val">${pbs.length}</div>
          <div class="kpi-lbl">Personal Best</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-val">${aEnt.length}</div>
          <div class="kpi-lbl">Iscrizioni startlist</div>
        </div>
        ${attendanceKpiHtml}
      </div>
      ${attendanceBarHtml}
    `;

    renderAthleteGoalsBox(athlete, aRes);

    // Selettore gara per grafico
    const availableEvents = pbs.map((p) => p.event);
    if (availableEvents.length === 0) {
      els.athletePbList.innerHTML = '<div class="empty-state">Nessun risultato ufficiale ancora registrato per questo atleta.</div>';
      els.chartEventSelect.innerHTML = '<option value="">Nessuna gara</option>';
      els.chartPoolSelect.innerHTML = '<option value="ALL">Tutte</option>';
      els.chartStatsRow.innerHTML = '';
      els.chartContainer.innerHTML = '<div class="empty-state">Il grafico apparirà non appena verrà registrato almeno un tempo ufficiale.</div>';
      els.chartPointDetail.classList.add('hidden');
    } else {
      if (!state.selectedChartEvent || !availableEvents.includes(state.selectedChartEvent)) {
        state.selectedChartEvent = availableEvents[0];
      }

      els.athletePbList.innerHTML = pbs
        .map((pb) => {
          const isSelected = pb.event === state.selectedChartEvent;
          const impTxt = pb.improvementCs !== null ? `<div class="delta-good">${escapeHtml(formatDelta(pb.improvementCs))} sul prec. PB</div>` : '';
          return `
            <button type="button" class="pb-row ${isSelected ? 'selected' : ''}" data-pb-event="${escapeHtml(pb.event)}">
              <div>
                <div class="pb-event">${escapeHtml(pb.event)}</div>
                <div class="pb-meta">${escapeHtml(formatDateIt(pb.pbResult.date))} · ${escapeHtml(pb.pbResult.meet)} (${escapeHtml(pb.pbResult.pool)})</div>
              </div>
              <div class="pb-right">
                <span class="time-badge">${escapeHtml(pb.pbFormatted)}</span>
                ${impTxt}
              </div>
            </button>
          `;
        })
        .join('');

      els.athletePbList.querySelectorAll('.pb-row').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.selectedChartEvent = btn.dataset.pbEvent;
          renderAthleteDetail(athleteId);
        });
      });

      els.chartEventSelect.innerHTML = availableEvents
        .map((ev) => `<option value="${escapeHtml(ev)}" ${ev === state.selectedChartEvent ? 'selected' : ''}>${escapeHtml(ev)}</option>`)
        .join('');

      const poolsForEvent = Array.from(
        new Set(aRes.filter((r) => r.event === state.selectedChartEvent && r.timeCs).map((r) => r.pool || '25m'))
      );
      const poolOpts = ['ALL', ...poolsForEvent];
      if (!poolOpts.includes(state.selectedChartPool)) state.selectedChartPool = 'ALL';
      els.chartPoolSelect.innerHTML = poolOpts
        .map((p) => `<option value="${escapeHtml(p)}" ${p === state.selectedChartPool ? 'selected' : ''}>${p === 'ALL' ? 'Tutte le vasche' : 'Vasca ' + p}</option>`)
        .join('');

      renderProgressionChart(aRes, state.selectedChartEvent, state.selectedChartPool, athlete);
    }

    renderAthleteTrophiesBox(athlete, aRes, aRelays);
    renderAthleteSubtabs(aRes, aEnt, pbs, aRelays, aRelayEntries);
  }

  function renderTimeSeriesSvg({ series, ariaLabel, statsEl, chartEl, detailEl, pbText = 'Record Personale (PB)!', getExtraLine = null, targetGoal = null }) {
    if (!series || series.length === 0) {
      statsEl.innerHTML = '';
      chartEl.innerHTML = '<div class="empty-state">Nessun tempo valido per questa selezione.</div>';
      detailEl.classList.add('hidden');
      return;
    }

    const pbItem = series.reduce((best, cur) => (cur.timeCs < best.timeCs ? cur : best), series[0]);
    const latest = series[series.length - 1];
    const first = series[0];
    const avgCs = Math.round(series.reduce((acc, s) => acc + s.timeCs, 0) / series.length);
    const totalProg = series.length > 1 ? latest.timeCs - first.timeCs : null;

    statsEl.innerHTML = `
      <span class="stat-chip">PB: <strong>${escapeHtml(formatCentis(pbItem.timeCs))}</strong></span>
      <span class="stat-chip">Ultimo: <strong>${escapeHtml(formatCentis(latest.timeCs))}</strong></span>
      <span class="stat-chip">Media: <strong>${escapeHtml(formatCentis(avgCs))}</strong></span>
      ${totalProg !== null ? `<span class="stat-chip">Variazione 1ª→Ultima: <strong>${escapeHtml(formatDelta(totalProg))}</strong></span>` : ''}
      ${targetGoal ? `<span class="stat-chip stat-chip-goal">🎯 Obiettivo (${escapeHtml(targetGoal.pool)}): <strong>${escapeHtml(targetGoal.targetFormatted)}</strong></span>` : ''}
    `;

    const W = 620;
    const H = 270;
    const padL = 68;
    const padR = 24;
    const padT = 22;
    const padB = 42;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const times = series.map((s) => s.timeCs);
    if (targetGoal && Number.isFinite(targetGoal.targetCs)) {
      times.push(targetGoal.targetCs);
    }
    let minCs = Math.min(...times);
    let maxCs = Math.max(...times);
    const span = maxCs - minCs;
    const margin = span < 120 ? 100 : Math.round(span * 0.18);
    minCs = Math.max(0, minCs - margin);
    maxCs = maxCs + margin;
    const yRange = Math.max(100, maxCs - minCs);

    const xFor = (idx) => {
      if (series.length === 1) return padL + plotW / 2;
      return padL + (idx / (series.length - 1)) * plotW;
    };
    const yFor = (cs) => padT + ((maxCs - cs) / yRange) * plotH;

    const yTicks = 4;
    const gridLines = [];
    for (let i = 0; i <= yTicks; i++) {
      const ratio = i / yTicks;
      const valCs = Math.round(minCs + ratio * yRange);
      const y = yFor(valCs);
      gridLines.push(`
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-width="1" />
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#64748b" font-family="ui-monospace, monospace">${escapeHtml(formatCentis(valCs))}</text>
      `);
    }

    const pbY = yFor(pbItem.timeCs);
    const pbLineHtml = `
      <line x1="${padL}" y1="${pbY.toFixed(1)}" x2="${W - padR}" y2="${pbY.toFixed(1)}" stroke="#16a34a" stroke-width="1.5" stroke-dasharray="5 4" />
      <text x="${W - padR}" y="${Math.max(14, pbY - 5).toFixed(1)}" text-anchor="end" font-size="11" font-weight="700" fill="#15803d">PB ${escapeHtml(formatCentis(pbItem.timeCs))}</text>
    `;

    let goalLineHtml = '';
    if (targetGoal && Number.isFinite(targetGoal.targetCs)) {
      const goalY = yFor(targetGoal.targetCs);
      const labelY = Math.abs(goalY - pbY) < 16 ? Math.min(H - padB - 4, goalY + 13) : Math.max(14, goalY - 5);
      goalLineHtml = `
        <line x1="${padL}" y1="${goalY.toFixed(1)}" x2="${W - padR}" y2="${goalY.toFixed(1)}" stroke="#059669" stroke-width="2" stroke-dasharray="7 4" />
        <text x="${padL + 6}" y="${labelY.toFixed(1)}" text-anchor="start" font-size="11" font-weight="700" fill="#047857">🎯 Obiettivo ${escapeHtml(targetGoal.targetFormatted)} (${escapeHtml(targetGoal.pool)})</text>
      `;
    }

    const coords = series.map((item, idx) => ({ x: xFor(idx), y: yFor(item.timeCs), item, idx }));
    const pathD = coords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

    const step = series.length > 7 ? Math.ceil(series.length / 6) : 1;
    const xLabels = coords
      .filter((_, i) => i === 0 || i === coords.length - 1 || i % step === 0)
      .map(
        (p) => `<text x="${p.x.toFixed(1)}" y="${H - 14}" text-anchor="middle" font-size="11" fill="#64748b">${escapeHtml(formatDateShort(p.item.date))}</text>`
      )
      .join('');

    const pointsHtml = coords
      .map((p) => {
        const isPb = p.item === pbItem;
        const fill = isPb ? '#16a34a' : '#0284c7';
        const r = isPb ? 6.5 : 5;
        return `
          <g class="chart-pt" data-pt-idx="${p.idx}" style="cursor:pointer;">
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="14" fill="transparent" />
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" fill="${fill}" stroke="#ffffff" stroke-width="2" />
          </g>
        `;
      })
      .join('');

    chartEl.innerHTML = `
      <svg class="swim-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(ariaLabel)}">
        ${gridLines.join('')}
        ${pbLineHtml}
        ${goalLineHtml}
        ${series.length > 1 ? `<path d="${pathD}" fill="none" stroke="#0284c7" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />` : ''}
        ${xLabels}
        ${pointsHtml}
      </svg>
    `;

    const showPointDetail = (idx) => {
      const pt = series[idx];
      if (!pt) return;
      const diff = pt.timeCs - pbItem.timeCs;
      const diffLabel = diff === 0 ? pbText : `${formatDelta(diff)} dal PB`;
      const posTxt = pt.position ? ` · ${pt.position}° posto` : '';
      const extra = getExtraLine ? getExtraLine(pt) : '';
      detailEl.innerHTML = `
        <strong>${escapeHtml(formatDateIt(pt.date))}</strong> · ${escapeHtml(pt.meet)} (${escapeHtml(pt.pool || '25m')})<br>
        Tempo: <strong class="mono-time">${escapeHtml(pt.time)}</strong> (${escapeHtml(diffLabel)})${escapeHtml(posTxt)}${extra ? `<br><span class="muted-small">${escapeHtml(extra)}</span>` : ''}
      `;
      detailEl.classList.remove('hidden');
    };

    showPointDetail(series.length - 1);
    chartEl.querySelectorAll('.chart-pt').forEach((node) => {
      node.addEventListener('click', () => showPointDetail(parseInt(node.dataset.ptIdx, 10)));
      node.addEventListener('mouseenter', () => showPointDetail(parseInt(node.dataset.ptIdx, 10)));
    });
  }

  function renderProgressionChart(athleteResults, eventName, poolFilter, athlete = null) {
    const series = athleteResults
      .filter(
        (r) =>
          r.event === eventName &&
          Number.isFinite(r.timeCs) &&
          r.timeCs > 0 &&
          (poolFilter === 'ALL' || r.pool === poolFilter)
      )
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    let targetGoal = null;
    if (athlete) {
      const athGoals = getGoalsForAthlete(athlete.id, athlete.name).filter(
        (g) => normalizeTextKey(g.event) === normalizeTextKey(eventName)
      );
      if (poolFilter !== 'ALL') {
        targetGoal = athGoals.find((g) => normalizeGoalPool(g.pool) === normalizeGoalPool(poolFilter)) || null;
      } else if (athGoals.length === 1) {
        targetGoal = athGoals[0];
      } else if (athGoals.length > 1 && series.length > 0) {
        const distinctPools = Array.from(new Set(series.map((s) => normalizeGoalPool(s.pool))));
        if (distinctPools.length === 1) {
          targetGoal = athGoals.find((g) => normalizeGoalPool(g.pool) === distinctPools[0]) || null;
        }
      }
    }

    renderTimeSeriesSvg({
      series,
      ariaLabel: `Grafico andamento ${eventName}`,
      statsEl: els.chartStatsRow,
      chartEl: els.chartContainer,
      detailEl: els.chartPointDetail,
      targetGoal
    });
  }

  function renderAthleteSubtabs(aRes, aEnt, pbs, aRelays = [], aRelayEntries = []) {
    const pbKeys = new Set(pbs.map((p) => `${p.event}|${p.pbResult.date}|${p.pbResult.timeCs}`));

    els.subtabs.forEach((b) => b.classList.toggle('active', b.dataset.subtab === state.selectedSubtab));
    els.athleteHistoryPanel.classList.toggle('hidden', state.selectedSubtab !== 'history');
    els.athleteRelaysPanel.classList.toggle('hidden', state.selectedSubtab !== 'relays');
    els.athleteEntriesPanel.classList.toggle('hidden', state.selectedSubtab !== 'entries');

    const sortedRes = [...aRes].sort((a, b) => (b.date || '').localeCompare(a.date || '') || compareEvents(a.event, b.event));
    if (sortedRes.length === 0) {
      els.athleteHistoryPanel.innerHTML = '<div class="empty-state">Nessun risultato ufficiale registrato.</div>';
    } else {
      const rows = sortedRes
        .map((r) => {
          const isPb = r.timeCs && pbKeys.has(`${r.event}|${r.date}|${r.timeCs}`);
          const athlete = (state.activeDataset?.athletes || []).find((a) => a.id === (r.athleteId || state.selectedAthleteId));
          const athleteName = athlete ? athlete.name : '';
          const comment = findComment(r.athleteId || state.selectedAthleteId, athleteName, r.date, r.event);
          const achievedGoal = findAchievedGoalForResult(r, athleteName);
          const goalFlagHtml = achievedGoal
            ? `<span class="tag-goal-hit" title="Obiettivo ${escapeHtml(achievedGoal.targetFormatted)} (${escapeHtml(achievedGoal.pool)}) raggiunto!">${GREEN_FLAG_SVG} Obiettivo</span>`
            : '';
          const simTagHtml = r._simulated ? '<span class="tag-sim-test">TEST PC</span>' : '';

          let commentRowHtml = '';
          if (comment) {
            commentRowHtml = `
              <tr class="comment-tr">
                <td colspan="6">
                  <div class="coach-comment-box">
                    <div class="coach-comment-top">
                      <span class="coach-comment-author">💬 <strong>Feedback Tecnico</strong> (${escapeHtml(comment.author || 'Coach')})</span>
                      <div class="coach-comment-actions">
                        <span class="coach-comment-meta">${escapeHtml(formatDateTimeIt(comment.updatedAt))}</span>
                        ${state.isCoach ? `
                          <button
                            type="button"
                            class="btn btn-xs btn-outline edit-comment-btn"
                            data-athlete-id="${escapeHtml(r.athleteId || state.selectedAthleteId)}"
                            data-date="${escapeHtml(r.date || '')}"
                            data-event="${escapeHtml(r.event || '')}"
                            data-time="${escapeHtml(r.time || '')}"
                            data-meet="${escapeHtml(r.meet || '')}"
                            data-comment-id="${escapeHtml(comment.id)}"
                          >✏️ Modifica</button>
                        ` : ''}
                      </div>
                    </div>
                    <div class="coach-comment-text">${escapeHtml(comment.text)}</div>
                  </div>
                </td>
              </tr>
            `;
          } else if (state.isCoach) {
            commentRowHtml = `
              <tr class="comment-tr">
                <td colspan="6">
                  <button
                    type="button"
                    class="add-comment-btn"
                    data-athlete-id="${escapeHtml(r.athleteId || state.selectedAthleteId)}"
                    data-date="${escapeHtml(r.date || '')}"
                    data-event="${escapeHtml(r.event || '')}"
                    data-time="${escapeHtml(r.time || '')}"
                    data-meet="${escapeHtml(r.meet || '')}"
                  >
                    💬 + Aggiungi commento tecnico Coach
                  </button>
                </td>
              </tr>
            `;
          }

          return `
            <tr class="${achievedGoal ? 'goal-hit-row' : ''}">
              <td>${escapeHtml(formatDateIt(r.date))}</td>
              <td>${escapeHtml(r.meet)}</td>
              <td>${escapeHtml(r.event)}</td>
              <td>${escapeHtml(r.pool || '25m')}</td>
              <td class="mono-time">
                ${escapeHtml(r.time || '—')}
                ${isPb ? '<span class="tag-pb">PB</span>' : ''}
                ${goalFlagHtml}
                ${simTagHtml}
                ${r.isLive ? '<span class="tag-live">LIVE</span>' : ''}
              </td>
              <td>${escapeHtml(r.position || '—')}</td>
            </tr>
            ${commentRowHtml}
          `;
        })
        .join('');
      els.athleteHistoryPanel.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Data</th><th>Manifestazione</th><th>Gara</th><th>Vasca</th><th>Tempo</th><th>Pos</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `;
    }

    const sortedEnt = [...aEnt].sort((a, b) => (a.date || '').localeCompare(b.date || '') || compareEvents(a.event, b.event));
    if (sortedEnt.length === 0) {
      els.athleteEntriesPanel.innerHTML = '<div class="empty-state">Nessuna iscrizione attiva nelle startlist pubbliche.</div>';
    } else {
      const rows = sortedEnt
        .map(
          (e) => `
          <tr>
            <td>${escapeHtml(formatDateIt(e.date))}</td>
            <td>${escapeHtml(e.meet)}</td>
            <td>${escapeHtml(e.event)}</td>
            <td>${escapeHtml(e.category)}</td>
            <td class="mono-time">${escapeHtml(e.entryTime || 'S.T.')}</td>
          </tr>
        `
        )
        .join('');
      els.athleteEntriesPanel.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Data</th><th>Manifestazione</th><th>Gara</th><th>Categoria</th><th>Tempo Iscrizione</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `;
    }

    const combinedAthleteRelays = [
      ...aRelays.map((r) => ({ ...r, _isEntry: false })),
      ...aRelayEntries.map((r) => ({ ...r, _isEntry: true }))
    ];
    if (combinedAthleteRelays.length === 0) {
      els.athleteRelaysPanel.innerHTML = '<div class="empty-state">Nessuna staffetta associata a questo atleta (con formazione nominativa).</div>';
    } else {
      const pbKeysAll = computeRelayPbKeys(state.activeDataset?.relays || []);
      const cards = combinedAthleteRelays
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
        .map((rel) => renderRelayCardHtml(rel, pbKeysAll, rel._isEntry))
        .join('');
      els.athleteRelaysPanel.innerHTML = `<div class="relay-grid">${cards}</div>`;
    }
  }

  /* ==================== RELAYS VIEW ==================== */

  function renderRelayFilters() {
    const ds = state.activeDataset;
    const allRelays = [...(ds.relays || []), ...(ds.relayEntries || [])];
    const cats = getOrderedCategories(allRelays);
    const prevCat = els.relayCategorySelect.value || 'ALL';
    els.relayCategorySelect.innerHTML = [
      `<option value="ALL" ${prevCat === 'ALL' ? 'selected' : ''}>Tutte le categorie</option>`,
      ...cats.map((c) => `<option value="${escapeHtml(c)}" ${c === prevCat ? 'selected' : ''}>${escapeHtml(c)}</option>`)
    ].join('');

    const timedKeys = Array.from(
      new Set((ds.relays || []).filter((r) => Number.isFinite(r.timeCs) && r.timeCs > 0).map((r) => `${r.category}|${r.gender}|${r.event}`))
    ).sort();
    const prevChart = els.relayChartSelect.value;
    if (timedKeys.length === 0) {
      els.relayChartSelect.innerHTML = '<option value="">Nessun tempo staffetta</option>';
    } else {
      els.relayChartSelect.innerHTML = timedKeys
        .map((k) => {
          const [cat, gen, ev] = k.split('|');
          const lbl = `${cat} · ${genderLabel(gen)} · ${ev}`;
          return `<option value="${escapeHtml(k)}" ${k === prevChart ? 'selected' : ''}>${escapeHtml(lbl)}</option>`;
        })
        .join('');
    }
  }

  function renderRelaysView() {
    const ds = state.activeDataset;
    const selCat = els.relayCategorySelect.value || 'ALL';
    const selGender = els.relayGenderSelect.value || 'ALL';
    const selPool = els.relayPoolSelect.value || 'ALL';

    const matchRelay = (r) => {
      if (selCat !== 'ALL' && r.category !== selCat) return false;
      if (selGender !== 'ALL' && r.gender !== selGender) return false;
      if (selPool !== 'ALL' && r.pool !== selPool) return false;
      return true;
    };

    const relays = (ds.relays || []).filter(matchRelay);
    const relayEntries = (ds.relayEntries || []).filter(matchRelay);
    const pbKeys = computeRelayPbKeys(ds.relays || []);

    const chartKey = els.relayChartSelect.value;
    if (!chartKey) {
      els.relayChartCard.classList.add('hidden');
    } else {
      const [cCat, cGen, cEv] = chartKey.split('|');
      const chartSeries = (ds.relays || [])
        .filter(
          (r) =>
            r.category === cCat &&
            r.gender === cGen &&
            r.event === cEv &&
            Number.isFinite(r.timeCs) &&
            r.timeCs > 0 &&
            (selPool === 'ALL' || r.pool === selPool)
        )
        .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

      if (chartSeries.length === 0) {
        els.relayChartCard.classList.add('hidden');
      } else {
        els.relayChartCard.classList.remove('hidden');
        renderTimeSeriesSvg({
          series: chartSeries,
          ariaLabel: `Andamento staffetta ${cCat} ${cEv}`,
          statsEl: els.relayChartStatsRow,
          chartEl: els.relayChartContainer,
          detailEl: els.relayChartPointDetail,
          pbText: 'Record Squadra (PB)!',
          getExtraLine: (pt) => (pt.swimmers?.length ? `Formazione: ${pt.swimmers.join(', ')}` : '')
        });
      }
    }

    const combined = [
      ...relays.map((r) => ({ ...r, _isEntry: false })),
      ...relayEntries.map((r) => ({ ...r, _isEntry: true }))
    ];
    if (combined.length === 0) {
      els.relaysCategoriesContainer.innerHTML = '<div class="card empty-state">Nessuna staffetta trovata con i filtri selezionati.</div>';
      return;
    }

    const cats = getOrderedCategories(combined);
    const sections = cats
      .map((cat) => {
        const list = combined
          .filter((r) => r.category === cat)
          .sort((a, b) => (b.date || '').localeCompare(a.date || '') || compareEvents(a.event, b.event));
        const cards = list.map((rel) => renderRelayCardHtml(rel, pbKeys, rel._isEntry)).join('');
        return `
          <section class="category-section">
            <div class="category-heading">
              <h2>${escapeHtml(cat)}</h2>
              <span class="count-pill">${list.length} staffett${list.length === 1 ? 'a' : 'e'}</span>
            </div>
            <div class="relay-grid">${cards}</div>
          </section>
        `;
      })
      .join('');

    els.relaysCategoriesContainer.innerHTML = sections;
  }

  /* ==================== RANKING VIEW ==================== */

  function renderRankingFilters() {
    const ds = state.activeDataset;
    const events = Array.from(new Set((ds.results || []).filter((r) => r.timeCs).map((r) => r.event))).sort(compareEvents);
    const prevEvent = els.rankEventSelect.value;
    if (events.length === 0) {
      els.rankEventSelect.innerHTML = '<option value="">Nessuna gara con tempi</option>';
    } else {
      els.rankEventSelect.innerHTML = events
        .map((ev) => `<option value="${escapeHtml(ev)}" ${ev === prevEvent ? 'selected' : ''}>${escapeHtml(ev)}</option>`)
        .join('');
    }

    const cats = getOrderedCategories(ds.athletes || []);
    const prevCat = els.rankCategorySelect.value || 'ALL';
    els.rankCategorySelect.innerHTML = [
      `<option value="ALL" ${prevCat === 'ALL' ? 'selected' : ''}>Tutte le categorie</option>`,
      ...cats.map((c) => `<option value="${escapeHtml(c)}" ${c === prevCat ? 'selected' : ''}>${escapeHtml(c)}</option>`)
    ].join('');
  }

  function renderRankingView() {
    const ds = state.activeDataset;
    const selectedEvent = els.rankEventSelect.value;
    const selectedCat = els.rankCategorySelect.value || 'ALL';
    const selectedGender = els.rankGenderSelect.value || 'ALL';
    const selectedPool = els.rankPoolSelect.value || 'ALL';

    if (!selectedEvent) {
      els.rankCountLabel.textContent = '0 atleti';
      els.rankingTableWrap.innerHTML = '<div class="empty-state">Nessun risultato ufficiale disponibile per la classifica PB.</div>';
      return;
    }

    const athleteMap = new Map((ds.athletes || []).map((a) => [a.id, a]));
    const bestByAthlete = new Map();

    for (const r of ds.results || []) {
      if (r.event !== selectedEvent || !Number.isFinite(r.timeCs) || r.timeCs <= 0) continue;
      if (selectedPool !== 'ALL' && r.pool !== selectedPool) continue;
      const athlete = athleteMap.get(r.athleteId);
      if (!athlete) continue;
      if (selectedCat !== 'ALL' && athlete.category !== selectedCat) continue;
      if (selectedGender !== 'ALL' && athlete.gender !== selectedGender) continue;

      const cur = bestByAthlete.get(athlete.id);
      if (!cur || r.timeCs < cur.result.timeCs) {
        bestByAthlete.set(athlete.id, { athlete, result: r });
      }
    }

    const ranked = Array.from(bestByAthlete.values()).sort((a, b) => a.result.timeCs - b.result.timeCs);
    els.rankCountLabel.textContent = `${ranked.length} atlet${ranked.length === 1 ? 'a' : 'i'}`;

    if (ranked.length === 0) {
      els.rankingTableWrap.innerHTML = '<div class="empty-state">Nessun tempo registrato per questa combinazione di filtri.</div>';
      return;
    }

    const rows = ranked
      .map(
        (item, idx) => `
        <tr>
          <td><strong>#${idx + 1}</strong></td>
          <td><button type="button" class="link-btn" data-rank-athlete="${escapeHtml(item.athlete.id)}">${escapeHtml(item.athlete.name)}</button></td>
          <td>${escapeHtml(item.athlete.category)}</td>
          <td>${escapeHtml(item.athlete.birthYear || '—')}</td>
          <td class="mono-time"><span class="time-badge">${escapeHtml(formatCentis(item.result.timeCs))}</span></td>
          <td>${escapeHtml(item.result.pool || '25m')}</td>
          <td>${escapeHtml(formatDateIt(item.result.date))} · ${escapeHtml(item.result.meet)}</td>
        </tr>
      `
      )
      .join('');

    els.rankingTableWrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr><th>#</th><th>Atleta</th><th>Categoria</th><th>Anno</th><th>Personal Best</th><th>Vasca</th><th>Gara</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;

    els.rankingTableWrap.querySelectorAll('[data-rank-athlete]').forEach((btn) => {
      btn.addEventListener('click', () => openAthleteDetail(btn.dataset.rankAthlete));
    });
  }

  /* ==================== CLASSIFICHE SOCIETÀ ==================== */

  function isOurClub(clubName) {
    if (!clubName) return false;
    const s = clubName.toLowerCase();
    return s.includes('dinamica') || s.includes('dinamica sport');
  }

  function getFilteredClubRankings() {
    const ds = state.activeDataset;
    return (ds?.clubRankings || []).filter(
      (r) => !String(r.type || '').toLowerCase().includes('master') && !String(r.title || '').toLowerCase().includes('master')
    );
  }

  function renderClubRankingsFilters() {
    const rankings = getFilteredClubRankings();
    if (rankings.length === 0) {
      els.clubRankingMeetSelect.innerHTML = '<option value="">Nessuna manifestazione</option>';
      els.clubRankingTypeSelect.innerHTML = '<option value="ALL">Tutti i settori</option>';
      return;
    }

    const meetMap = new Map();
    for (const r of rankings) {
      const mid = String(r.meetId ?? '');
      if (!meetMap.has(mid)) {
        meetMap.set(mid, { meetId: mid, meet: r.meet || 'Manifestazione', date: r.date || '' });
      }
    }
    const meets = Array.from(meetMap.values()).sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const prevMeet = String(els.clubRankingMeetSelect.value || '');
    const hasPrev = meets.some((m) => m.meetId === prevMeet);
    const selectedMeetId = hasPrev ? prevMeet : meets[0].meetId;

    els.clubRankingMeetSelect.innerHTML = meets
      .map((m) => `<option value="${escapeHtml(m.meetId)}" ${m.meetId === selectedMeetId ? 'selected' : ''}>${escapeHtml(m.meet)}</option>`)
      .join('');
    els.clubRankingMeetSelect.value = selectedMeetId;

    renderClubRankingsTypeFilter();
  }

  function renderClubRankingsTypeFilter() {
    const rankings = getFilteredClubRankings();
    const currentMeetId = String(els.clubRankingMeetSelect.value || '');
    const meetRankings = rankings.filter((r) => !currentMeetId || String(r.meetId) === currentMeetId);
    const types = Array.from(new Set(meetRankings.map((r) => r.type || 'Generale')));

    const prevType = els.clubRankingTypeSelect.value || 'ALL';
    if (types.length > 1) {
      els.clubRankingTypeSelect.innerHTML = [
        `<option value="ALL" ${prevType === 'ALL' ? 'selected' : ''}>Tutti i settori (${types.join(', ')})</option>`,
        ...types.map((t) => `<option value="${escapeHtml(t)}" ${t === prevType ? 'selected' : ''}>${escapeHtml(t)}</option>`)
      ].join('');
    } else if (types.length === 1) {
      els.clubRankingTypeSelect.innerHTML = `<option value="${escapeHtml(types[0])}">${escapeHtml(types[0])}</option>`;
    } else {
      els.clubRankingTypeSelect.innerHTML = '<option value="ALL">Tutti i settori</option>';
    }
  }

  function renderClubRankingsView() {
    const rankings = getFilteredClubRankings();
    const currentMeetId = String(els.clubRankingMeetSelect.value || '');
    const currentType = els.clubRankingTypeSelect.value || 'ALL';

    let matches = rankings.filter((r) => !currentMeetId || String(r.meetId) === currentMeetId);
    if (matches.length === 0 && rankings.length > 0) {
      matches = rankings;
    }
    if (currentType !== 'ALL') {
      const typeMatches = matches.filter((r) => r.type === currentType);
      if (typeMatches.length > 0) {
        matches = typeMatches;
      }
    }

    if (matches.length === 0) {
      els.clubRankingHighlight.classList.add('hidden');
      els.clubRankingTableTitle.textContent = 'Classifica Società';
      els.clubRankingMetaLabel.textContent = '0 società';
      els.clubRankingTableWrap.innerHTML = '<div class="empty-state">Nessuna classifica societaria disponibile al momento per questa manifestazione.</div>';
      return;
    }

    let ourHighlight = null;
    for (const rk of matches) {
      for (const row of (rk.rows || [])) {
        if (isOurClub(row.club)) {
          ourHighlight = { ranking: rk, row };
          break;
        }
      }
      if (ourHighlight) break;
    }

    if (ourHighlight) {
      const pos = String(ourHighlight.row.position);
      let badgeText = `${pos}° Posto`;
      let valText = `${pos}°`;
      if (pos === '1') { badgeText = '🥇 1° Posto'; valText = '🥇 1°'; }
      else if (pos === '2') { badgeText = '🥈 2° Posto'; valText = '🥈 2°'; }
      else if (pos === '3') { badgeText = '🥉 3° Posto'; valText = '🥉 3°'; }

      els.clubRankingHighlight.innerHTML = `
        <div class="club-hero-top">
          <div>
            <div class="club-hero-title">Dinamica Sport · ${escapeHtml(ourHighlight.ranking.meet)}</div>
            <div class="club-hero-sub">${escapeHtml(ourHighlight.ranking.title)} · Fonte ufficiale UISP</div>
          </div>
          <div class="club-hero-badge">${badgeText}</div>
        </div>
        <div class="club-kpi-strip">
          <div class="club-kpi-box">
            <div class="club-kpi-val">${valText}</div>
            <div class="club-kpi-lbl">Posizione Dinamica</div>
          </div>
          <div class="club-kpi-box">
            <div class="club-kpi-val">${escapeHtml(ourHighlight.row.trophyPoints || '0')}</div>
            <div class="club-kpi-lbl">Punti Trofeo</div>
          </div>
          <div class="club-kpi-box">
            <div class="club-kpi-val">${escapeHtml(ourHighlight.row.cupPoints || '0')}</div>
            <div class="club-kpi-lbl">Punti Coppa</div>
          </div>
        </div>
      `;
      els.clubRankingHighlight.classList.remove('hidden');
    } else {
      els.clubRankingHighlight.classList.add('hidden');
    }

    const primaryTitle = matches.length === 1 ? matches[0].title : 'Classifiche Società per Settore';
    els.clubRankingTableTitle.textContent = primaryTitle;

    const totalClubs = matches.reduce((acc, m) => acc + (m.rows || []).length, 0);
    els.clubRankingMetaLabel.textContent = `${totalClubs} societ${totalClubs === 1 ? 'à' : 'à'} in classifica`;

    const tablesHtml = matches.map((rk) => {
      const sectionHeader = matches.length > 1
        ? `<div style="padding: 12px 14px 6px; font-weight: 700; font-size: 15px; color: var(--primary-dark);">${escapeHtml(rk.title)}</div>`
        : '';

      const rows = (rk.rows || []).map((row) => {
        const isOur = isOurClub(row.club);
        const pos = String(row.position);
        let posBadge = `<strong>#${escapeHtml(pos)}</strong>`;
        if (pos === '1') {
          posBadge = '<span class="podium-pill podium-1">🥇 1</span>';
        } else if (pos === '2') {
          posBadge = '<span class="podium-pill podium-2">🥈 2</span>';
        } else if (pos === '3') {
          posBadge = '<span class="podium-pill podium-3">🥉 3</span>';
        }

        const clubHtml = isOur
          ? `<strong>${escapeHtml(row.club)}</strong>`
          : escapeHtml(row.club);

        const trophyBadge = row.trophyPoints
          ? `<span class="points-pill ${isOur ? 'points-pill-highlight' : ''}">${escapeHtml(row.trophyPoints)}</span>`
          : '—';

        const cupBadge = row.cupPoints
          ? `<span class="points-pill ${isOur ? 'points-pill-highlight' : ''}">${escapeHtml(row.cupPoints)}</span>`
          : '—';

        return `
          <tr class="${isOur ? 'row-our-club' : ''}">
            <td>${posBadge}</td>
            <td>${clubHtml}</td>
            <td>${trophyBadge}</td>
            <td>${cupBadge}</td>
          </tr>
        `;
      }).join('');

      return `
        ${sectionHeader}
        <table class="data-table" style="margin-bottom: 16px;">
          <thead>
            <tr>
              <th style="width: 70px;">Pos.</th>
              <th>Società</th>
              <th style="width: 120px;">Punti Trofeo</th>
              <th style="width: 120px;">Punti Coppa</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      `;
    }).join('');

    els.clubRankingTableWrap.innerHTML = tablesHtml;
  }

  /* ==================== AUTH & INIT ==================== */

  function savePassword(pw) {
    try {
      if (els.rememberPw.checked) {
        localStorage.setItem(STORAGE_KEY, pw);
      } else {
        sessionStorage.setItem(STORAGE_KEY, pw);
      }
    } catch (_) { }
  }

  function loadSavedPassword() {
    try {
      return localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  function clearSavedPassword() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(STORAGE_KEY);
    } catch (_) { }
  }

  async function tryUnlock(password, coachPinAttempt = '') {
    els.authError.classList.add('hidden');
    if (!state.envelope) {
      const resp = await fetch(`${DATA_URL}?ts=${Date.now()}`, { cache: 'no-store' });
      if (!resp.ok) throw new Error(`Impossibile caricare il file dati (${resp.status}).`);
      state.envelope = await resp.json();
    }

    const decrypted = await decryptEnvelope(state.envelope, password);
    state.realDataset = decrypted;
    state.activeDataset = decrypted;

    // Inizializza i commenti unendo quelli integrati nel dataset con le modifiche locali
    const localComments = loadLocalComments();
    state.comments = mergeComments(decrypted.comments || [], localComments);

    // Gestione ruolo coach (multi-coach con PIN personale)
    loadCachedCoaches();
    if (state.authRole === 'coach') {
      const enteredPin = String(coachPinAttempt || els.coachPinInput.value || '').trim();
      const matchedCoach = await resolveCoachByPin(enteredPin);
      if (matchedCoach) {
        setCoachMode(true, matchedCoach);
      } else {
        throw new Error('Password di squadra corretta, ma PIN Allenatore errato.');
      }
    } else {
      if (isSavedCoachAuth()) {
        setCoachMode(true, loadSavedCoachProfile());
      } else {
        setCoachMode(false);
      }
      fetchRemoteCoaches(false);
    }

    savePassword(password);

    await loadAttendanceData();
    await loadGoalsData();
    await loadTrophiesData();

    els.authScreen.classList.add('hidden');
    els.appShell.classList.remove('hidden');
    renderApp();
    fetchRemoteComments();
  }

  function showAuthError(msg) {
    els.authError.textContent = msg;
    els.authError.classList.remove('hidden');
  }

  function bindEvents() {
    els.togglePwBtn.addEventListener('click', () => {
      const isPw = els.passwordInput.type === 'password';
      els.passwordInput.type = isPw ? 'text' : 'password';
      els.togglePwBtn.textContent = isPw ? 'Nascondi' : 'Mostra';
    });

    els.roleSwimmerBtn.addEventListener('click', () => {
      state.authRole = 'swimmer';
      els.roleSwimmerBtn.classList.add('active');
      els.roleCoachBtn.classList.remove('active');
      els.coachPinField.classList.add('hidden');
      els.coachPinInput.value = '';
      els.unlockBtn.textContent = 'Accedi ai risultati';
    });

    els.roleCoachBtn.addEventListener('click', () => {
      state.authRole = 'coach';
      els.roleCoachBtn.classList.add('active');
      els.roleSwimmerBtn.classList.remove('active');
      els.coachPinField.classList.remove('hidden');
      els.unlockBtn.textContent = 'Accedi come Allenatore';
      setTimeout(() => els.coachPinInput.focus(), 50);
    });

    els.authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pw = els.passwordInput.value;
      if (!pw) return;
      els.unlockBtn.disabled = true;
      els.unlockBtn.textContent = 'Verifica in corso...';
      try {
        await tryUnlock(pw, els.coachPinInput.value);
      } catch (err) {
        showAuthError(err.message || 'Errore durante la verifica della password.');
        if (window.location.protocol === 'file:') {
          els.localFallback.classList.remove('hidden');
        }
      } finally {
        els.unlockBtn.disabled = false;
        els.unlockBtn.textContent = state.authRole === 'coach' ? 'Accedi come Allenatore' : 'Accedi ai risultati';
      }
    });

    els.coachModeBtn.addEventListener('click', () => {
      if (state.isCoach) {
        openCoachProfileModal();
      } else {
        els.coachPinError.classList.add('hidden');
        els.modalCoachPin.value = '';
        els.coachPinModal.classList.remove('hidden');
        setTimeout(() => els.modalCoachPin.focus(), 50);
      }
    });

    els.confirmCoachPinBtn.addEventListener('click', async () => {
      const entered = (els.modalCoachPin.value || '').trim();
      els.confirmCoachPinBtn.disabled = true;
      els.confirmCoachPinBtn.textContent = 'Verifica...';
      try {
        const matchedCoach = await resolveCoachByPin(entered);
        if (matchedCoach) {
          els.coachPinModal.classList.add('hidden');
          setCoachMode(true, matchedCoach);
          fetchRemoteComments();
          fetchRemoteAttendance(true);
          fetchRemoteGoals(true);
          fetchRemoteTrophies(true);
        } else {
          els.coachPinError.textContent = 'PIN non corretto. Riprova.';
          els.coachPinError.classList.remove('hidden');
        }
      } finally {
        els.confirmCoachPinBtn.disabled = false;
        els.confirmCoachPinBtn.textContent = 'Attiva Modalità Coach';
      }
    });

    if (els.saveNewPinBtn) {
      els.saveNewPinBtn.addEventListener('click', handleSaveNewCoachPin);
    }
    if (els.coachConfirmPin) {
      els.coachConfirmPin.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSaveNewCoachPin();
        }
      });
    }
    if (els.coachExportCommentsBtn) {
      els.coachExportCommentsBtn.addEventListener('click', () => {
        exportCommentsCsv();
      });
    }
    if (els.coachDeactivateBtn) {
      els.coachDeactivateBtn.addEventListener('click', () => {
        els.coachProfileModal?.classList.add('hidden');
        setCoachMode(false);
      });
    }

    els.modalCoachPin.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        els.confirmCoachPinBtn.click();
      }
    });

    document.querySelectorAll('.close-modal-btn, [data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.close;
        if (targetId) {
          document.getElementById(targetId)?.classList.add('hidden');
        }
      });
    });

    if (els.quickTags) {
      els.quickTags.addEventListener('click', (e) => {
        const btn = e.target.closest('.quick-tag');
        if (!btn) return;
        const tag = btn.dataset.tag;
        const current = els.commentTextarea.value;
        const insert = `[${tag}]: `;
        els.commentTextarea.value = current ? `${current.trim()}\n${insert}` : insert;
        els.commentTextarea.focus();
      });
    }

    els.saveCommentBtn.addEventListener('click', saveCurrentComment);
    els.deleteCommentBtn.addEventListener('click', deleteCurrentComment);

    // Eventi box Obiettivi & modali
    if (els.addGoalBtn) {
      els.addGoalBtn.addEventListener('click', () => {
        if (!state.isCoach || !state.selectedAthleteId) return;
        const athlete = (state.activeDataset?.athletes || []).find((a) => a.id === state.selectedAthleteId);
        if (athlete) openGoalModal(athlete, null);
      });
    }

    if (els.simRaceBtn) {
      els.simRaceBtn.addEventListener('click', () => {
        if (!state.isCoach || !isLocalPcEnvironment() || !state.selectedAthleteId) return;
        const athlete = (state.activeDataset?.athletes || []).find((a) => a.id === state.selectedAthleteId);
        if (athlete) openSimRaceModal(athlete);
      });
    }

    if (els.clearSimRacesBtn) {
      els.clearSimRacesBtn.addEventListener('click', () => {
        if (!state.selectedAthleteId) return;
        clearSimulatedRacesForAthlete(state.selectedAthleteId);
      });
    }

    if (els.athleteGoalsList) {
      els.athleteGoalsList.addEventListener('click', (e) => {
        const editBtn = e.target.closest('.edit-goal-btn');
        if (editBtn) {
          e.stopPropagation();
          if (!state.isCoach || !state.selectedAthleteId) return;
          const athlete = (state.activeDataset?.athletes || []).find((a) => a.id === state.selectedAthleteId);
          const goal = getActiveGoalsList().find((g) => g.id === editBtn.dataset.goalId);
          if (athlete && goal) openGoalModal(athlete, goal);
          return;
        }

        const delBtn = e.target.closest('.delete-goal-inline-btn');
        if (delBtn) {
          e.stopPropagation();
          if (!state.isCoach) return;
          deleteGoalById(delBtn.dataset.goalId);
          return;
        }

        const card = e.target.closest('.goal-item');
        if (card && state.selectedAthleteId) {
          const ev = card.dataset.goalEvent;
          const pool = card.dataset.goalPool;
          if (ev) {
            state.selectedChartEvent = ev;
            if (pool) state.selectedChartPool = pool;
            renderAthleteDetail(state.selectedAthleteId);
          }
        }
      });
    }

    if (els.goalEventSelect) {
      els.goalEventSelect.addEventListener('change', () => {
        const isCustom = els.goalEventSelect.value === '__CUSTOM__';
        els.goalCustomEventWrap?.classList.toggle('hidden', !isCustom);
        if (isCustom) {
          setTimeout(() => els.goalCustomEventInput?.focus(), 30);
        }
        updateGoalModalPbReference();
      });
    }
    if (els.goalCustomEventInput) {
      els.goalCustomEventInput.addEventListener('input', updateGoalModalPbReference);
    }
    if (els.goalPoolSelect) {
      els.goalPoolSelect.addEventListener('change', updateGoalModalPbReference);
    }
    if (els.goalTimeInput) {
      els.goalTimeInput.addEventListener('input', updateGoalTimePreview);
      els.goalTimeInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          saveCurrentGoal();
        }
      });
    }
    if (els.saveGoalBtn) {
      els.saveGoalBtn.addEventListener('click', saveCurrentGoal);
    }
    if (els.deleteGoalBtn) {
      els.deleteGoalBtn.addEventListener('click', () => {
        if (state.editingGoalContext?.existingGoal) {
          deleteGoalById(state.editingGoalContext.existingGoal.id);
        }
      });
    }
    if (els.confirmSimRaceBtn) {
      els.confirmSimRaceBtn.addEventListener('click', confirmSimRace);
    }
    if (els.simRaceTime) {
      els.simRaceTime.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          confirmSimRace();
        }
      });
    }

    // Eventi Bacheca Trofei & Modale Premi Coach
    if (els.athleteTrophiesFilters) {
      els.athleteTrophiesFilters.addEventListener('click', (e) => {
        const btn = e.target.closest('.trophy-filter-pill');
        if (!btn || !state.selectedAthleteId) return;
        state.trophyFilter = btn.dataset.trophyFilter || 'all';
        renderAthleteDetail(state.selectedAthleteId);
      });
    }

    if (els.previewTrophiesBtn) {
      els.previewTrophiesBtn.addEventListener('click', () => {
        if (!state.isCoach || !isLocalPcEnvironment() || !state.selectedAthleteId) return;
        state.trophiesPreview2027 = !state.trophiesPreview2027;
        renderAthleteDetail(state.selectedAthleteId);
      });
    }

    if (els.addCoachTrophyBtn) {
      els.addCoachTrophyBtn.addEventListener('click', () => {
        if (!state.isCoach || !state.selectedAthleteId) return;
        const athlete = (state.activeDataset?.athletes || []).find((a) => a.id === state.selectedAthleteId);
        if (athlete) openCoachTrophyModal(athlete, null);
      });
    }

    if (els.athleteTrophiesGrid) {
      els.athleteTrophiesGrid.addEventListener('click', (e) => {
        const editBtn = e.target.closest('.edit-coach-trophy-btn');
        if (editBtn) {
          e.stopPropagation();
          if (!state.isCoach || !state.selectedAthleteId) return;
          const athlete = (state.activeDataset?.athletes || []).find((a) => a.id === state.selectedAthleteId);
          const trophy = getActiveTrophiesList().find((t) => t.id === editBtn.dataset.trophyId && t.kind === 'coach');
          if (athlete && trophy) openCoachTrophyModal(athlete, trophy);
          return;
        }
        const delBtn = e.target.closest('.delete-coach-trophy-btn');
        if (delBtn) {
          e.stopPropagation();
          if (!state.isCoach) return;
          deleteCoachTrophyById(delBtn.dataset.trophyId);
        }
      });
    }

    if (els.coachTrophyPreset) {
      els.coachTrophyPreset.addEventListener('change', () => {
        const val = els.coachTrophyPreset.value;
        if (val !== 'custom') {
          applyCoachTrophyPreset(val);
        } else {
          els.coachTrophyTitle?.focus();
        }
      });
    }

    if (els.saveCoachTrophyBtn) {
      els.saveCoachTrophyBtn.addEventListener('click', saveCurrentCoachTrophy);
    }

    if (els.deleteCoachTrophyBtn) {
      els.deleteCoachTrophyBtn.addEventListener('click', () => {
        if (state.editingCoachTrophyContext?.existingTrophy) {
          deleteCoachTrophyById(state.editingCoachTrophyContext.existingTrophy.id);
        }
      });
    }

    els.athleteHistoryPanel.addEventListener('click', (e) => {
      const editBtn = e.target.closest('.edit-comment-btn');
      const addBtn = e.target.closest('.add-comment-btn');
      const btn = editBtn || addBtn;
      if (!btn) return;

      const athleteId = btn.dataset.athleteId;
      const date = btn.dataset.date;
      const event = btn.dataset.event;
      const time = btn.dataset.time;
      const meet = btn.dataset.meet;
      const commentId = btn.dataset.commentId;

      const athlete = (state.activeDataset?.athletes || []).find((a) => a.id === athleteId);
      const athleteName = athlete ? athlete.name : '';

      const existingComment = commentId
        ? state.comments.find((c) => c.id === commentId)
        : findComment(athleteId, athleteName, date, event);

      openCommentModal({
        athleteId,
        athleteName,
        date,
        event,
        time,
        meet,
        existingComment
      });
    });

    els.logoutBtn.addEventListener('click', () => {
      clearSavedPassword();
      setCoachMode(false);
      state.realDataset = null;
      state.activeDataset = null;
      els.passwordInput.value = '';
      els.coachPinInput.value = '';
      els.appShell.classList.add('hidden');
      els.authScreen.classList.remove('hidden');
    });

    els.navTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        switchView(tab.dataset.view);
      });
    });

    [els.relayCategorySelect, els.relayGenderSelect, els.relayPoolSelect, els.relayChartSelect].forEach((sel) => {
      sel.addEventListener('change', renderRelaysView);
    });

    els.athleteSearch.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderAthletesView();
    });

    els.genderFilter.addEventListener('change', (e) => {
      state.selectedGender = e.target.value;
      renderAthletesView();
    });

    els.backToAthletes.addEventListener('click', () => switchView('athletes'));

    els.chartEventSelect.addEventListener('change', (e) => {
      state.selectedChartEvent = e.target.value;
      renderAthleteDetail(state.selectedAthleteId);
    });

    els.chartPoolSelect.addEventListener('change', (e) => {
      state.selectedChartPool = e.target.value;
      renderAthleteDetail(state.selectedAthleteId);
    });

    els.subtabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedSubtab = btn.dataset.subtab;
        renderAthleteDetail(state.selectedAthleteId);
      });
    });

    [els.rankEventSelect, els.rankCategorySelect, els.rankGenderSelect, els.rankPoolSelect].forEach((sel) => {
      sel.addEventListener('change', renderRankingView);
    });

    els.clubRankingMeetSelect.addEventListener('change', () => {
      renderClubRankingsTypeFilter();
      renderClubRankingsView();
    });

    els.clubRankingTypeSelect.addEventListener('change', renderClubRankingsView);

    // Eventi sezione Presenze (Coach locale PC)
    if (els.attDateInput) {
      els.attDateInput.addEventListener('change', (e) => {
        if (e.target.value) {
          state.attendanceDate = e.target.value;
          renderAttendanceView();
        }
      });
    }
    if (els.attPrevDay) {
      els.attPrevDay.addEventListener('click', () => {
        state.attendanceDate = shiftIsoDate(state.attendanceDate, -1);
        renderAttendanceView();
      });
    }
    if (els.attNextDay) {
      els.attNextDay.addEventListener('click', () => {
        state.attendanceDate = shiftIsoDate(state.attendanceDate, 1);
        renderAttendanceView();
      });
    }
    if (els.attTodayBtn) {
      els.attTodayBtn.addEventListener('click', () => {
        state.attendanceDate = todayIsoDate();
        renderAttendanceView();
      });
    }
    if (els.attCoachInput) {
      els.attCoachInput.addEventListener('change', (e) => {
        const val = e.target.value.trim();
        if (val) {
          try {
            localStorage.setItem(COACH_AUTHOR_KEY, val);
          } catch (_) { }
        }
      });
    }
    if (els.attPeriodSelect) {
      els.attPeriodSelect.addEventListener('change', (e) => {
        state.attendancePeriod = e.target.value;
        renderAttendanceView();
      });
    }
    if (els.attGenderFilter) {
      els.attGenderFilter.addEventListener('change', (e) => {
        state.attendanceGender = e.target.value;
        renderAttendanceView();
      });
    }
    if (els.attSearch) {
      els.attSearch.addEventListener('input', (e) => {
        state.attendanceSearch = e.target.value;
        renderAttendanceView();
      });
    }
    if (els.attMarkAllBtn) {
      els.attMarkAllBtn.addEventListener('click', () => markVisibleAttendance(true));
    }
    if (els.attClearDayBtn) {
      els.attClearDayBtn.addEventListener('click', () => markVisibleAttendance(false));
    }
    if (els.attToggleSettingsBtn) {
      els.attToggleSettingsBtn.addEventListener('click', () => {
        if (!isCoachAdmin()) return;
        state.attendanceSettingsOpen = !state.attendanceSettingsOpen;
        els.attSettingsPanel.classList.toggle('hidden', !state.attendanceSettingsOpen);
        if (state.attendanceSettingsOpen) {
          renderAttendanceSettingsGrid();
        }
      });
    }
    if (els.attResetSettingsBtn) {
      els.attResetSettingsBtn.addEventListener('click', () => {
        if (!isCoachAdmin()) return;
        if (!confirm('Ripristinare i valori predefiniti (Esordienti C/Reclutamento 2/sett, altre categorie 4/sett)?')) return;
        const defaults = createDefaultAttendanceData().settings;
        if (!state.attendance) state.attendance = createDefaultAttendanceData();
        state.attendance.settings.weeklyMaxByCategory = { ...defaults.weeklyMaxByCategory };
        saveAttendanceData({
          action: 'save_settings',
          settings: state.attendance.settings
        });
        renderAttendanceSettingsGrid();
        renderAttendanceView();
        renderAthletesView();
      });
    }
    if (els.attRefreshBtn) {
      els.attRefreshBtn.addEventListener('click', async () => {
        refreshTodayDateIfRolledOver();
        setAttendanceSaveStatus('saving', '⏳ Aggiornamento dal cloud...');
        await fetchRemoteAttendance(true);
        renderAttendanceView();
      });
    }
    if (els.attExportCsvBtn) {
      els.attExportCsvBtn.addEventListener('click', exportAttendanceCsv);
    }

    // Aggiornamento automatico giornaliero al rientro nell'app o al ritorno della rete
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.activeDataset) {
        const prevDate = state.attendanceDate;
        refreshTodayDateIfRolledOver();
        if (state.currentView === 'attendance' && canShowAttendanceTab() && state.attendanceDate !== prevDate) {
          renderAttendanceView();
        }
        fetchRemoteAttendance(false);
        fetchRemoteGoals(false);
        fetchRemoteTrophies(false);
      }
    });

    window.addEventListener('online', () => {
      if (state.activeDataset) {
        fetchRemoteAttendance(true);
        fetchRemoteGoals(true);
        fetchRemoteTrophies(true);
      }
    });
  }

  async function init() {
    bindEvents();
    if (window.location.protocol === 'file:') {
      els.localFallback.classList.remove('hidden');
    }
    const saved = loadSavedPassword();
    if (saved) {
      els.passwordInput.value = saved;
      try {
        await tryUnlock(saved);
      } catch (_) {
        clearSavedPassword();
      }
    }
  }

  init();
})();

