var currentActivePageId = 'home';
/* ==========================================================================
   CRIC CLASH • PRO LIQUID BROADCAST EDITION (COMPLETE script.js - V3 BALL-BY-BALL SAVE & RESUME)
   ========================================================================== */

const firebaseConfig = {
    apiKey: "AIzaSyB0vDSruAblivdCLm8o3s48AFuckFY_Oec",
    authDomain: "cric-clash.firebaseapp.com",
    databaseURL: "https://cric-clash-default-rtdb.firebaseio.com",
    projectId: "cric-clash",
    storageBucket: "cric-clash.firebasestorage.app",
    messagingSenderId: "26915012588",
    appId: "1:26915012588:web:5b6c7e85ef018881e9cac9"
};

try { if (!firebase.apps.length) firebase.initializeApp(firebaseConfig); } catch (e) {}
const database = (typeof firebase !== 'undefined' && firebase.database) ? firebase.database() : null;
const auth = (typeof firebase !== 'undefined' && firebase.auth) ? firebase.auth() : null;
let googleProvider = null;
try {
    if (typeof firebase !== 'undefined' && firebase.auth && firebase.auth.GoogleAuthProvider) {
        googleProvider = new firebase.auth.GoogleAuthProvider();
        googleProvider.setCustomParameters({ prompt: 'select_account' });
    }
} catch (e) {}

const DAY_MS = 24 * 60 * 60 * 1000;
var settings = { appTheme: 'oled', voice: true, sfx: true, autoSave: true, commTone: 'hype', customWpOpacity: 32, customWpBlur: 0, glassDepth: 'medium', customAccent: '' };
var APP_THEMES = ['oled', 'pearl', 'ipl', 'turf', 'cyber', 'crimson'];
var PAGE_ORDER = ['home', 'profiles', 'leader', 'league', 'trophy', 'settings'];
var lastPageIndex = 0;

var matchHistory = [], publicFinishedMatches = [], pausedMatches = [], players = [], rivalries = {}, leagues = [];
var totalAllTimeMatches = 0;
var isStrictSpectatorLinkMode = false, liveBroadcastPrivacy = 'public', activePausedMatchId = null, activePublicHubTab = 'live', sharedAudioCtx = null;
var selected1v1StrikerIdx = 0, selected1v1BowlerIdx = 1, h2hPlayerAIdx = 0, h2hPlayerBIdx = 1;
var activeLeagueMatchMeta = null;

var matchMode = '1v1', teamWicketRule = 'all_out', teamAName = 'Team A', teamBName = 'Team B', teamAColor = '#4285f4', teamBColor = '#ff1744', teamALogo = null, teamBLogo = null, teamA = [], teamB = [], battingTeam = [], bowlingTeam = [], matchActive = false, cur = 0, nonStriker = -1, curBowler = -1, currOver = [], allBalls = [], overByOver = [], overWickets = [], fowList = [], partnershipRuns = 0, partnershipBalls = 0, innings1 = null, isSecondInnings = false, targetToWin = 0, maxOvers = 10, isFreeHit = false, isSuperOver = false, wicketsDown = 0, tempAvatar = null, currentTab = 'runs', selectedTheme = '#f5c542', currentTrophyTab = 'badges';
var ffaPlayers = [], ffaCurrentBatterIdx = -1, ffaPickedBatterTemp = -1, ffaTurnNumber = 0;
var editIndex = -1, editTempAvatar = null, editSelectedTheme = '#f5c542';
var currentGmailUser = localStorage.getItem('cric_gmail_user') || null;
var currentGoogleName = localStorage.getItem('cric_google_name') || '';
var currentGooglePhoto = localStorage.getItem('cric_google_photo') || '';
var overRuns = 0, overWktsCount = 0, undoStack = [], highlightFilter = 'all';
var hostRoomCode = localStorage.getItem('cric_host_room') || null, fullSpectatorRoomRef = null, specAudioEnabled = true, voiceScoringActive = false, recognition = null;
var widesCount = 0, noBallsCount = 0;

var TEAM_THEMES = [
    { name: 'Gold', color: '#f5c542' }, { name: 'CSK', color: '#FFFF00' },
    { name: 'MI', color: '#38bdf8' }, { name: 'RCB', color: '#ff3b5c' },
    { name: 'KKR Purple', color: '#b87cff' }, { name: 'GT', color: '#1B82E1' },
    { name: 'SRH', color: '#FF822A' }, { name: 'RR', color: '#FF1493' }
];

function getReadableThemeColor(hex) {
    if (!hex || typeof hex !== 'string') return '#f5c542';
    var clean = hex.replace('#', '').trim();
    if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    if (clean.length !== 6) return hex;
    var r = parseInt(clean.substring(0, 2), 16) || 0;
    var g = parseInt(clean.substring(2, 4), 16) || 0;
    var b = parseInt(clean.substring(4, 6), 16) || 0;
    var lum = (0.299 * r + 0.587 * g + 0.114 * b);
    var isLightTheme = document.body && document.body.classList.contains('theme-pearl');
    if (isLightTheme) {
        if (lum > 155) {
            var factor = 0.52;
            r = Math.max(0, Math.round(r * factor));
            g = Math.max(0, Math.round(g * factor));
            b = Math.max(0, Math.round(b * factor));
            return 'rgb(' + r + ',' + g + ',' + b + ')';
        }
        return hex;
    }
    if (lum < 105) {
        var boost = 125 - lum;
        r = Math.min(255, Math.round(r + boost * 1.15));
        g = Math.min(255, Math.round(g + boost * 0.85));
        b = Math.min(255, Math.round(b + boost * 1.35));
        return 'rgb(' + r + ',' + g + ',' + b + ')';
    }
    return hex;
}

/* ================== 6-AXIS PRO SPIDER / RADAR CHART ENGINE ================== */
function computePlayerRadarMetrics(p) {
    var c = (p && p.career) ? p.career : {};
    var m = c.matches || 0, r = c.runs || 0, b = c.balls || 0, w = c.wickets || 0;
    var f4 = c.fours || 0, f6 = c.sixes || 0, wins = c.wins || 0;
    var avg = m > 0 ? (r / m) : 0;
    var sr = b > 0 ? ((r / b) * 100) : 0;
    var winPct = m > 0 ? ((wins / m) * 100) : 0;

    var power = Math.min(99, Math.round(18 + f6 * 4.5 + f4 * 1.8));
    var consistency = Math.min(99, Math.round(18 + avg * 2.2 + (c.fifties || 0) * 8 + (c.hundreds || 0) * 15));
    var strike = Math.min(99, Math.round(18 + (sr / 220) * 80));
    var bowling = Math.min(99, Math.round(18 + w * 4.8 + (c.fiveWicketHauls || 0) * 14));
    var experience = Math.min(99, Math.round(18 + m * 3.8));
    var clutch = Math.min(99, Math.round(18 + winPct * 0.72 + (c.maxStreak || 0) * 3));

    var ovr = Math.round((power + consistency + strike + bowling + experience + clutch) / 6);
    return {
        labels: ['POWER', 'AVG', 'STRIKE', 'BOWL', 'EXP', 'IMPACT'],
        values: [power, consistency, strike, bowling, experience, clutch],
        ovr: ovr
    };
}

function drawSpiderRadarCanvas(canvasId, datasets) {
    var canvas = document.getElementById(canvasId);
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    var cx = W / 2, cy = H / 2 + 4;
    var radius = Math.min(W, H) * 0.34;
    var labels = ['POWER', 'AVG', 'STRIKE', 'BOWL', 'EXP', 'IMPACT'];
    var totalAxes = 6;

    for (var ring = 1; ring <= 4; ring++) {
        var r = (radius / 4) * ring;
        ctx.beginPath();
        for (var i = 0; i < totalAxes; i++) {
            var angle = (Math.PI * 2 * i) / totalAxes - Math.PI / 2;
            var x = cx + r * Math.cos(angle);
            var y = cy + r * Math.sin(angle);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = ring === 4 ? 'rgba(245, 197, 66, 0.35)' : 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = ring === 4 ? 1.5 : 1;
        ctx.stroke();
    }

    ctx.font = '900 9px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var a = 0; a < totalAxes; a++) {
        var ang = (Math.PI * 2 * a) / totalAxes - Math.PI / 2;
        var ax = cx + radius * Math.cos(ang);
        var ay = cy + radius * Math.sin(ang);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ax, ay);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();

        var lx = cx + (radius + 22) * Math.cos(ang);
        var ly = cy + (radius + 17) * Math.sin(ang);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(labels[a], lx, ly);
    }

    (datasets || []).forEach(function(ds) {
        var vals = ds.values || [20, 20, 20, 20, 20, 20];
        ctx.beginPath();
        var pts = [];
        for (var j = 0; j < totalAxes; j++) {
            var valRatio = Math.max(0.12, Math.min(1, (vals[j] || 20) / 100));
            var pang = (Math.PI * 2 * j) / totalAxes - Math.PI / 2;
            var px = cx + radius * valRatio * Math.cos(pang);
            var py = cy + radius * valRatio * Math.sin(pang);
            pts.push({ x: px, y: py });
            if (j === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = ds.fill || 'rgba(245, 197, 66, 0.28)';
        ctx.fill();
        ctx.strokeStyle = ds.stroke || '#f5c542';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        pts.forEach(function(pt) {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = ds.stroke || '#f5c542';
            ctx.fill();
        });
    });
}

/* ================== CUSTOM LIQUID GLASS DIALOG ENGINE ================== */
var customDialogCallback = null;
var customDialogMode = 'confirm';

function openCustomConfirm(icon, title, msg, confirmLabel, onConfirm) {
    customDialogMode = 'confirm';
    customDialogCallback = onConfirm;
    document.getElementById('customDialogIcon').textContent = icon || '⚠️';
    document.getElementById('customDialogTitle').textContent = title || 'CONFIRM';
    document.getElementById('customDialogMsg').textContent = msg || '';
    document.getElementById('customDialogInputWrap').style.display = 'none';
    document.getElementById('customDialogChips').style.display = 'none';
    document.getElementById('customDialogConfirmBtn').textContent = confirmLabel || 'CONFIRM →';
    document.getElementById('customDialogModal').classList.add('open');
}

function openCustomPrompt(icon, title, msg, defaultVal, quickValues, onConfirm) {
    customDialogMode = 'prompt';
    customDialogCallback = onConfirm;
    document.getElementById('customDialogIcon').textContent = icon || '🏏';
    document.getElementById('customDialogTitle').textContent = title || 'ENTER VALUE';
    document.getElementById('customDialogMsg').textContent = msg || '';
    var inpWrap = document.getElementById('customDialogInputWrap');
    var inp = document.getElementById('customDialogInput');
    inpWrap.style.display = 'block';
    inp.value = defaultVal !== undefined ? defaultVal : '';

    var chipsBox = document.getElementById('customDialogChips');
    if (quickValues && quickValues.length) {
        chipsBox.style.display = 'grid';
        chipsBox.innerHTML = quickValues.map(function(v) {
            return '<button class="btn light" style="padding:8px 0;font-size:12px" onclick="selectCustomPromptQuickVal(' + v + ')">+' + v + '</button>';
        }).join('');
    } else {
        chipsBox.style.display = 'none';
    }
    document.getElementById('customDialogConfirmBtn').textContent = 'APPLY →';
    document.getElementById('customDialogModal').classList.add('open');
    setTimeout(function() { inp.focus(); inp.select(); }, 80);
}

function selectCustomPromptQuickVal(val) {
    var inp = document.getElementById('customDialogInput');
    if (inp) inp.value = val;
    confirmCustomDialogAction();
}

function confirmCustomDialogAction() {
    var cb = customDialogCallback;
    var mode = customDialogMode;
    var val = document.getElementById('customDialogInput').value;
    closeCustomDialog();
    if (cb) {
        if (mode === 'prompt') cb(val);
        else cb(true);
    }
}

function closeCustomDialog() {
    document.getElementById('customDialogModal').classList.remove('open');
    customDialogCallback = null;
}

/* ================== 100% COPYRIGHT-FREE PRO STADIUM SFX SYNTHESIZER (PRO MOBILE FIXED) ================== */
var masterSfxCompressor = null;
var masterSfxGain = null;
var MASTER_SFX_VOLUME = 0.34; // Balanced, pleasant stadium SFX volume (not too loud)

function ensureAudioContext() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!sharedAudioCtx) {
        sharedAudioCtx = new AC();
    }
    if (sharedAudioCtx && !masterSfxGain && sharedAudioCtx.createGain) {
        try {
            masterSfxGain = sharedAudioCtx.createGain();
            masterSfxGain.gain.setValueAtTime(MASTER_SFX_VOLUME, sharedAudioCtx.currentTime);
            masterSfxGain.connect(sharedAudioCtx.destination);
        } catch (e) { masterSfxGain = null; }
    }
    if (sharedAudioCtx && !masterSfxCompressor && sharedAudioCtx.createDynamicsCompressor) {
        try {
            masterSfxCompressor = sharedAudioCtx.createDynamicsCompressor();
            masterSfxCompressor.threshold.setValueAtTime(-16, sharedAudioCtx.currentTime);
            masterSfxCompressor.knee.setValueAtTime(20, sharedAudioCtx.currentTime);
            masterSfxCompressor.ratio.setValueAtTime(6, sharedAudioCtx.currentTime);
            masterSfxCompressor.connect(masterSfxGain || sharedAudioCtx.destination);
        } catch (e) { masterSfxCompressor = null; }
    }
    return sharedAudioCtx;
}

function getSfxOutNode(ctx) {
    return masterSfxCompressor || masterSfxGain || ctx.destination;
}

function runWithAudioCtx(callback) {
    try {
        var ctx = ensureAudioContext();
        if (!ctx) return;
        if (ctx.state === 'suspended') {
            ctx.resume().then(function() {
                try { callback(ctx); } catch (e) {}
            }).catch(function() {});
        } else {
            callback(ctx);
        }
    } catch (e) {}
}

// Keep AudioContext unlocked on any user gesture on mobile & desktop
['pointerdown', 'touchstart', 'click'].forEach(function(evtName) {
    window.addEventListener(evtName, function() {
        if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
            sharedAudioCtx.resume().catch(function() {});
        }
    }, { passive: true });
});

function playCrowdCheerBuffer(ctx, duration, peakGain) {
    try {
        var out = getSfxOutNode(ctx);
        var bufferSize = Math.floor(ctx.sampleRate * duration);
        var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        var data = buffer.getChannelData(0);
        var b0 = 0, b1 = 0, b2 = 0;
        for (var i = 0; i < bufferSize; i++) {
            var white = Math.random() * 2 - 1;
            b0 = 0.996 * b0 + white * 0.032;
            b1 = 0.982 * b1 + white * 0.038;
            b2 = 0.945 * b2 + white * 0.055;
            data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.025) * 3.8));
        }
        var noise = ctx.createBufferSource();
        noise.buffer = buffer;

        var filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        var now = ctx.currentTime;
        filter.frequency.setValueAtTime(780, now);
        filter.frequency.exponentialRampToValueAtTime(1320, now + Math.min(0.45, duration * 0.35));
        filter.frequency.exponentialRampToValueAtTime(860, now + duration);
        filter.Q.setValueAtTime(0.68, now);

        var gain = ctx.createGain();
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(peakGain || 0.45, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.008, now + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        noise.start(now);
        noise.stop(now + duration);
    } catch (e) {}
}

function playBatCrackEffect(ctx, powerScale) {
    try {
        var out = getSfxOutNode(ctx);
        var now = ctx.currentTime;
        var pwr = powerScale || 1.0;

        // Layer 1: Crisp Willow-on-Leather Transient Snap (cuts clearly on mobile speakers!)
        var snapLen = Math.floor(ctx.sampleRate * 0.055);
        var snapBuf = ctx.createBuffer(1, snapLen, ctx.sampleRate);
        var snapData = snapBuf.getChannelData(0);
        for (var i = 0; i < snapLen; i++) {
            var env = Math.pow(1 - (i / snapLen), 2.8);
            snapData[i] = (Math.random() * 2 - 1) * env;
        }
        var snapSrc = ctx.createBufferSource();
        snapSrc.buffer = snapBuf;
        var snapFilter = ctx.createBiquadFilter();
        snapFilter.type = 'bandpass';
        snapFilter.frequency.setValueAtTime(2250, now);
        snapFilter.Q.setValueAtTime(1.3, now);
        var snapGain = ctx.createGain();
        snapGain.gain.setValueAtTime(0.95 * pwr, now);
        snapGain.gain.exponentialRampToValueAtTime(0.01, now + 0.052);
        snapSrc.connect(snapFilter);
        snapFilter.connect(snapGain);
        snapGain.connect(out);
        snapSrc.start(now);
        snapSrc.stop(now + 0.056);

        // Layer 2: Woody Sweet-Spot Knock (Dual Resonant Harmonics)
        [1420, 840].forEach(function(freq, idx) {
            var o = ctx.createOscillator();
            var g = ctx.createGain();
            o.type = idx === 0 ? 'triangle' : 'sine';
            o.frequency.setValueAtTime(freq, now);
            o.frequency.exponentialRampToValueAtTime(freq * 0.42, now + 0.068);
            g.gain.setValueAtTime((idx === 0 ? 0.52 : 0.42) * pwr, now);
            g.gain.exponentialRampToValueAtTime(0.008, now + 0.07);
            o.connect(g);
            g.connect(out);
            o.start(now);
            o.stop(now + 0.075);
        });

        // Layer 3: Ball Punch Body
        var bodyOsc = ctx.createOscillator();
        var bodyGain = ctx.createGain();
        bodyOsc.type = 'triangle';
        bodyOsc.frequency.setValueAtTime(290, now);
        bodyOsc.frequency.exponentialRampToValueAtTime(110, now + 0.06);
        bodyGain.gain.setValueAtTime(0.65 * pwr, now);
        bodyGain.gain.exponentialRampToValueAtTime(0.01, now + 0.065);
        bodyOsc.connect(bodyGain);
        bodyGain.connect(out);
        bodyOsc.start(now);
        bodyOsc.stop(now + 0.07);
    } catch (e) {}
}

function playWicketShatter(ctx) {
    try {
        var out = getSfxOutNode(ctx);
        var now = ctx.currentTime;
        // 3 staggered woody stump/bail hits
        [0, 0.048, 0.105].forEach(function(delay, idx) {
            var t0 = now + delay;
            var clackLen = Math.floor(ctx.sampleRate * 0.065);
            var buf = ctx.createBuffer(1, clackLen, ctx.sampleRate);
            var d = buf.getChannelData(0);
            for (var i = 0; i < clackLen; i++) {
                d[i] = (Math.random() * 2 - 1) * Math.pow(1 - (i / clackLen), 2.2);
            }
            var src = ctx.createBufferSource();
            src.buffer = buf;
            var flt = ctx.createBiquadFilter();
            flt.type = 'bandpass';
            flt.frequency.setValueAtTime(1650 - idx * 240, t0);
            flt.Q.setValueAtTime(2.0, t0);
            var gn = ctx.createGain();
            gn.gain.setValueAtTime(0.85, t0);
            gn.gain.exponentialRampToValueAtTime(0.01, t0 + 0.065);
            src.connect(flt); flt.connect(gn); gn.connect(out);
            src.start(t0); src.stop(t0 + 0.07);

            var o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'square';
            o.frequency.setValueAtTime(520 - idx * 100, t0);
            o.frequency.exponentialRampToValueAtTime(135, t0 + 0.085);
            g.gain.setValueAtTime(0.32, t0);
            g.gain.exponentialRampToValueAtTime(0.01, t0 + 0.09);
            o.connect(g); g.connect(out);
            o.start(t0); o.stop(t0 + 0.095);
        });
    } catch (e) {}
}

function playSFX(type) {
    if (typeof sfxMuteMicUntil !== 'undefined') sfxMuteMicUntil = Date.now() + 380;
    if (!settings.sfx) return;
    runWithAudioCtx(function(ctx) {
        var out = getSfxOutNode(ctx);
        var now = ctx.currentTime;

        if (type === 'four') {
            playBatCrackEffect(ctx, 1.15);
            playCrowdCheerBuffer(ctx, 1.35, 0.44);
            [523.25, 659.25, 783.99, 1046.5].forEach(function(freq, idx) {
                var o = ctx.createOscillator(), g = ctx.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(freq, now + 0.05 + idx * 0.065);
                g.gain.setValueAtTime(0.28, now + 0.05 + idx * 0.065);
                g.gain.exponentialRampToValueAtTime(0.008, now + 0.05 + idx * 0.065 + 0.26);
                o.connect(g); g.connect(out);
                o.start(now + 0.05 + idx * 0.065); o.stop(now + 0.05 + idx * 0.065 + 0.28);
            });
        } else if (type === 'six') {
            playBatCrackEffect(ctx, 1.3);
            playCrowdCheerBuffer(ctx, 1.95, 0.56);
            [440, 554.37, 659.25, 880, 1108.73].forEach(function(freq, idx) {
                var o = ctx.createOscillator(), g = ctx.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(freq, now + 0.06 + idx * 0.075);
                g.gain.setValueAtTime(0.24, now + 0.06 + idx * 0.075);
                g.gain.exponentialRampToValueAtTime(0.008, now + 0.06 + idx * 0.075 + 0.36);
                o.connect(g); g.connect(out);
                o.start(now + 0.06 + idx * 0.075); o.stop(now + 0.06 + idx * 0.075 + 0.38);
            });
        } else if (type === 'wicket') {
            playWicketShatter(ctx);
            playCrowdCheerBuffer(ctx, 1.45, 0.46);
        } else if (type === 'siren') {
            var osc = ctx.createOscillator(), gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(460, now);
            osc.frequency.linearRampToValueAtTime(920, now + 0.24);
            osc.frequency.linearRampToValueAtTime(460, now + 0.48);
            gain.gain.setValueAtTime(0.32, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.52);
            osc.connect(gain); gain.connect(out);
            osc.start(now); osc.stop(now + 0.54);
        } else if (type === 'win') {
            playCrowdCheerBuffer(ctx, 2.4, 0.58);
            [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach(function(freq, idx) {
                var o = ctx.createOscillator(), g = ctx.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(freq, now + idx * 0.11);
                g.gain.setValueAtTime(0.32, now + idx * 0.11);
                g.gain.exponentialRampToValueAtTime(0.008, now + idx * 0.11 + 0.34);
                o.connect(g); g.connect(out);
                o.start(now + idx * 0.11); o.stop(now + idx * 0.11 + 0.36);
            });
        } else {
            playBatCrackEffect(ctx, 0.95);
        }
    });
}

function previewStadiumSFX() {
    var prev = settings.sfx;
    settings.sfx = true;
    playSFX('four');
    settings.sfx = prev;
    showToast('🏏 Pro Stadium Bat Crack & Crowd SFX!');
}

/* ================== CLEAN VOICE COMMENTARY ================== */
var cachedVoices = [];
function initSpeechVoices() {
    if (!('speechSynthesis' in window)) return;
    cachedVoices = window.speechSynthesis.getVoices() || [];
}
if ('speechSynthesis' in window) {
    initSpeechVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = initSpeechVoices;
    }
}

window.addEventListener('pointerdown', function unlockAudioOnce() {
    ensureAudioContext();
    if ('speechSynthesis' in window) {
        try { window.speechSynthesis.resume(); } catch (e) {}
    }
    window.removeEventListener('pointerdown', unlockAudioOnce);
}, { once: true });

function speakCommentary(text) {
    var box = document.getElementById('commentaryText');
    if (box) box.textContent = text;
    if (!settings.voice || !('speechSynthesis' in window)) return;
    try {
        window.speechSynthesis.cancel();
        window.speechSynthesis.resume();
        var u = new SpeechSynthesisUtterance(text);
        if (!cachedVoices.length) cachedVoices = window.speechSynthesis.getVoices() || [];
        var engVoice = cachedVoices.find(function(v) { return v.lang && v.lang.toLowerCase().startsWith('en') && (v.name.includes('Google') || v.name.includes('Natural') || v.default); }) || cachedVoices.find(function(v) { return v.lang && v.lang.toLowerCase().startsWith('en'); });
        if (engVoice) u.voice = engVoice;
        u.lang = 'en-US';
        u.rate = 1.06;
        u.pitch = 1.05;
        u.volume = 1.0;
        u.onstart = function() { ttsMuteMicUntil = Date.now() + 1400; };
        u.onend = function() { ttsMuteMicUntil = Date.now() + 350; };
        ttsMuteMicUntil = Date.now() + 1200;
        window.speechSynthesis.speak(u);
    } catch (e) {}
}

function testVoiceAudio() {
    settings.voice = true;
    var vTog = document.getElementById('voiceToggle');
    if (vTog) vTog.classList.add('on');
    playSFX('four');
    speakCommentary("Stadium voice commentary and sound effects are live and ready!");
    showToast('🔊 Audio & Voice Active!');
}

/* ================== SUBTLE TOP CONFETTI & SLEEK MILESTONE BANNER ================== */
function triggerImpactEffect(type) {
    if (type === 'win') {
        launchConfetti(22);
    }
}

function launchConfetti(count) {
    var canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    canvas.style.display = 'block';
    var ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    var totalPieces = count || 18;
    var pieces = [];
    var palette = [
        { base: '#f5c542', light: '#fff3b0', dark: '#b38600' },
        { base: '#ff2d55', light: '#ff8fa3', dark: '#a30021' },
        { base: '#0a84ff', light: '#82c4ff', dark: '#004999' },
        { base: '#00e676', light: '#99ffcb', dark: '#008a47' },
        { base: '#a855f7', light: '#e0b3ff', dark: '#5e17a3' }
    ];

    for (var i = 0; i < totalPieces; i++) {
        var col = palette[Math.floor(Math.random() * palette.length)];
        pieces.push({
            x: Math.random() * canvas.width,
            y: -15 - (Math.random() * 80),
            z: 0.65 + Math.random() * 0.45,
            w: 6 + Math.random() * 5,
            h: 9 + Math.random() * 6,
            col: col,
            vx: (Math.random() - 0.5) * 2.2,
            vy: 2.2 + Math.random() * 2.6,
            gravity: 0.045,
            rotX: Math.random() * Math.PI * 2,
            rotY: Math.random() * Math.PI * 2,
            rotZ: Math.random() * Math.PI * 2,
            vRotX: (Math.random() - 0.5) * 0.16,
            vRotY: (Math.random() - 0.5) * 0.16,
            vRotZ: (Math.random() - 0.5) * 0.1,
            wobblePhase: Math.random() * Math.PI * 2,
            wobbleSpeed: 0.04 + Math.random() * 0.04
        });
    }

    var frames = 0;
    var maxFrames = 115;

    function drawTopConfetti() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        var alive = 0;

        pieces.forEach(function(p) {
            p.vy += p.gravity;
            p.wobblePhase += p.wobbleSpeed;
            p.x += p.vx + Math.sin(p.wobblePhase) * 0.9;
            p.y += p.vy;

            p.rotX += p.vRotX;
            p.rotY += p.vRotY;
            p.rotZ += p.vRotZ;

            if (p.y < canvas.height * 0.72) alive++;

            var scaleX = Math.cos(p.rotY);
            var scaleY = Math.cos(p.rotX);
            var fadeRatio = Math.max(0, 1 - (p.y / (canvas.height * 0.72)));
            var timeFade = frames > (maxFrames - 25) ? Math.max(0, (maxFrames - frames) / 25) : 1;
            var alpha = Math.min(fadeRatio, timeFade);

            if (alpha <= 0.01) return;

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotZ);
            ctx.scale(scaleX * p.z, scaleY * p.z);

            var facing = scaleX * scaleY;
            ctx.fillStyle = facing > 0.2 ? p.col.light : (facing < -0.2 ? p.col.dark : p.col.base);
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
        });

        frames++;
        if (frames < maxFrames && alive > 0) {
            requestAnimationFrame(drawTopConfetti);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            canvas.style.display = 'none';
        }
    }
    requestAnimationFrame(drawTopConfetti);
}

var batRaiseTimer = null;
function showBatRaise(runs, playerName) {
    var banner = document.getElementById('milestoneToastBanner');
    var tierPill = document.getElementById('milestoneTierPill');
    var titleEl = document.getElementById('batRaiseText');
    if (!banner) return;

    var milestoneData = {
        50:  { tier: 'HALF CENTURY', title: '50 RUNS • ' + playerName.toUpperCase() },
        100: { tier: 'CENTURY HERO', title: '100 RUNS • ' + playerName.toUpperCase() },
        150: { tier: 'DADDY HUNDRED', title: '150 RUNS • ' + playerName.toUpperCase() },
        200: { tier: 'DOUBLE CENTURY', title: '200 RUNS • ' + playerName.toUpperCase() },
        250: { tier: 'SUPER KNOCK', title: '250 RUNS • ' + playerName.toUpperCase() },
        300: { tier: 'TRIPLE CENTURY', title: '300 RUNS • ' + playerName.toUpperCase() },
        350: { tier: 'ELITE INNINGS', title: '350 RUNS • ' + playerName.toUpperCase() },
        400: { tier: 'HISTORIC KNOCK', title: '400 RUNS • ' + playerName.toUpperCase() },
        450: { tier: 'SUPREME KNOCK', title: '450 RUNS • ' + playerName.toUpperCase() },
        500: { tier: 'LEGENDARY 500', title: '500 RUNS • ' + playerName.toUpperCase() }
    };
    var info = milestoneData[runs] || { tier: 'MILESTONE', title: runs + ' RUNS • ' + playerName.toUpperCase() };

    banner.style.display = 'none';
    void banner.offsetWidth;

    if (tierPill) tierPill.textContent = info.tier;
    if (titleEl) titleEl.textContent = info.title;

    banner.style.display = 'flex';
    playSFX('four');
    launchConfetti(16);
    speakCommentary('What a milestone! ' + runs + ' runs reached with a brilliant knock!');

    if (batRaiseTimer) clearTimeout(batRaiseTimer);
    batRaiseTimer = setTimeout(function() {
        banner.style.display = 'none';
    }, 2600);
}

var COMMENTARY_BANK = {
    dot: ["Dot ball! Right on the money, no run.", "Solid defense straight back down the pitch.", "Beaten on the outside edge! Superb delivery.", "Tight line and length, keeps the scoring in check."],
    one: ["Quick single taken! Smart rotation of strike.", "Pushed into the gap for a comfortable single.", "Tapped softly to the leg side for one."],
    two: ["Driven into the deep and they come back hard for two!", "Placed nicely in the gap, hustling back for the second run!"],
    three: ["Timed into the big pocket! Three runs added to the scoreboard!", "Superb placement and brilliant running, three runs taken!"],
    four: ["Cracking shot! Races away to the fence for FOUR!", "Shot of authority! Splits the gap for a glorious boundary!", "Pure timing! Bullet to the boundary rope for FOUR!"],
    six: ["MASSIVE SIX! Launched high and handsome into the stands!", "Out of the park! Sent into orbit for SIX!", "BOOM! Clean strike right off the sweet spot for a maximum!"],
    wd: ["Wide ball signalled! Drifting way down the leg side.", "Strays off target, umpire stretches the arms for a wide."],
    nb: ["No ball called! Overstepped the crease, Free Hit coming up!", "Siren goes off for a No Ball! Next delivery is a Free Hit!"],
    wicket: ["OUT! Clean breakthrough! The stumps are shattered!", "GONE! Huge wicket right when it mattered most!", "UP GOES THE FINGER! Big dismissal shakes up the innings!"],
    start: ["The players are set, umpire calls play, let the clash begin!", "We are live from the stadium! First ball coming right up!"],
    inningsBreak: ["End of the first innings! A thrilling chase is set up next!"],
    finish: ["And that wraps up an unforgettable clash of champions!", "What a finish! A masterclass performance seals the victory!"]
};

var lastSpokenPhrase = '';
function pickRandomCommentary(cat) {
    var arr = COMMENTARY_BANK[cat] || COMMENTARY_BANK.dot;
    var pick = arr[Math.floor(Math.random() * arr.length)];
    if (arr.length > 1 && pick === lastSpokenPhrase) pick = arr[(arr.indexOf(pick) + 1) % arr.length];
    lastSpokenPhrase = pick;
    return pick;
}

/* ================== 113 MASTER BADGES ================== */
var MASTER_BADGES = [
    { id: '🎖️ 10-Match Veteran', icon: '🎖️', title: '10-Match Veteran', desc: 'Play 10+ clashes', check: function(c) { return (c.matches || 0) >= 10; } },
    { id: '👑 25-Clash Legend', icon: '👑', title: '25-Clash Legend', desc: 'Play 25+ matches', check: function(c) { return (c.matches || 0) >= 25; } },
    { id: '🏏 100R Club', icon: '🏏', title: '100 Runs Club', desc: 'Score 100+ runs', check: function(c) { return (c.runs || 0) >= 100; } },
    { id: '⚡ 500R Titan', icon: '⚡', title: '500 Runs Titan', desc: 'Score 500+ runs', check: function(c) { return (c.runs || 0) >= 500; } },
    { id: '🔥 Half-Century Hero', icon: '🔥', title: 'Half-Century Hero', desc: 'Score 50+ in an innings', check: function(c) { return (c.fifties || 0) >= 1 || (c.best || 0) >= 50; } },
    { id: '💯 Century Maker', icon: '💯', title: 'Century Maker', desc: 'Score 100+ in an innings', check: function(c) { return (c.hundreds || 0) >= 1 || (c.best || 0) >= 100; } },
    { id: '💥 6-Sixes Blitz', icon: '💥', title: '6-Sixes Blitz', desc: '6+ Sixes in a match', check: function(c) { return !!c.sixBlitz || (c.maxSixesInMatch || 0) >= 6; } },
    { id: '🚀 Sixer King', icon: '🚀', title: 'Sixer King', desc: 'Hit 10+ Sixes', check: function(c) { return (c.sixes || 0) >= 10; } },
    { id: '☄️ 50-Sixes Monster', icon: '☄️', title: '50-Sixes Monster', desc: 'Hit 50+ Sixes', check: function(c) { return (c.sixes || 0) >= 50; } },
    { id: '🎯 Strike Bowler', icon: '🎯', title: 'Strike Bowler', desc: 'Take 5+ wickets', check: function(c) { return (c.wickets || 0) >= 5; } },
    { id: '🖐️ 5-Wicket Haul', icon: '🖐️', title: '5-Wicket Haul', desc: '5+ wickets in a match', check: function(c) { return (c.fiveWicketHauls || 0) >= 1; } },
    { id: '🟣 25W Viper', icon: '🟣', title: '25-Wicket Viper', desc: 'Take 25+ wickets', check: function(c) { return (c.wickets || 0) >= 25; } },
    { id: '🌋 God Mode', icon: '🌋', title: 'God Mode Streak', desc: 'Win 5 matches in a row', check: function(c) { return (c.maxStreak || 0) >= 5; } }
];

(function build100MoreBadges() {
    [10, 25, 50, 75, 150, 200, 250, 300, 400, 600, 750, 1000, 1250, 1500, 1750, 2000, 2500, 3000, 4000, 5000, 6000, 7500, 8500, 10000, 12000].forEach(function(r) {
        MASTER_BADGES.push({ id: '🏏 ' + r + 'R Milestone', icon: '🏏', title: r + ' Career Runs', desc: 'Score ' + r + '+ runs', check: function(c) { return (c.runs || 0) >= r; } });
    });
    [1, 3, 5, 15, 20, 25, 30, 40, 60, 75, 100, 125, 150, 175, 200, 250, 300, 400, 500, 600].forEach(function(s) {
        MASTER_BADGES.push({ id: '🚀 ' + s + ' Sixes Club', icon: '🚀', title: s + ' Career Sixes', desc: 'Smash ' + s + '+ Sixes', check: function(c) { return (c.sixes || 0) >= s; } });
    });
    [1, 5, 10, 15, 25, 35, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 600, 750, 900, 1000].forEach(function(f) {
        MASTER_BADGES.push({ id: '⚡ ' + f + ' Fours Club', icon: '⚡', title: f + ' Boundary Fours', desc: 'Hit ' + f + '+ Fours', check: function(c) { return (c.fours || 0) >= f; } });
    });
    [1, 3, 10, 15, 20, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300, 400, 500].forEach(function(w) {
        MASTER_BADGES.push({ id: '🎯 ' + w + 'W Hunter', icon: '🎯', title: w + ' Career Wickets', desc: 'Take ' + w + '+ wickets', check: function(c) { return (c.wickets || 0) >= w; } });
    });
    [1, 3, 5, 15, 20, 30, 40, 50, 75, 100, 150, 200].forEach(function(m) {
        MASTER_BADGES.push({ id: '🏟️ ' + m + ' Caps', icon: '🏟️', title: m + ' Matches Played', desc: 'Play ' + m + '+ matches', check: function(c) { return (c.matches || 0) >= m; } });
    });
    [1, 3, 5, 10, 25].forEach(function(w) {
        MASTER_BADGES.push({ id: '🏆 ' + w + ' Victories', icon: '🏆', title: w + ' Match Wins', desc: 'Win ' + w + '+ clashes', check: function(c) { return (c.wins || 0) >= w; } });
    });
})();

function checkAndAwardBadges(pl) {
    if (!pl || !pl.career) return;
    pl.career.badges = [];
    MASTER_BADGES.forEach(function(b) { if (b.check(pl.career)) pl.career.badges.push(b.id); });
}

/* ================== PERSISTENCE & 24H PAUSE AUTO-CLEANUP ================== */
function cleanupExpiredPausedMatches() {
    var nowMs = Date.now();
    var beforeLen = pausedMatches.length;
    pausedMatches = pausedMatches.filter(function(m) {
        if (!m.pausedAt) {
            m.pausedAt = nowMs;
            return true;
        }
        var expired = (nowMs - m.pausedAt) > DAY_MS;
        if (expired && database && m.hostRoomCode) {
            try { database.ref('live_rooms/' + m.hostRoomCode).remove(); } catch (e) {}
        }
        return !expired;
    });
    if (pausedMatches.length !== beforeLen) saveAll(true);
}


/* ================== STORAGE-SAFE SERIALIZATION & AVATAR COMPRESSION ================== */
function stripAvatarsFromPlayerList(list) {
    if (!Array.isArray(list)) return [];
    return list.map(function(p) {
        if (!p || typeof p !== 'object') return p;
        var copy = Object.assign({}, p);
        if (copy.avatar && String(copy.avatar).length > 200) copy.avatar = null;
        return copy;
    });
}

function sanitizeMatchRecordForStorage(rec) {
    if (!rec || typeof rec !== 'object') return rec;
    var clean = JSON.parse(JSON.stringify(rec));
    if (clean.mvp && clean.mvp.avatar && String(clean.mvp.avatar).length > 200) clean.mvp.avatar = null;
    if (clean.inn1Data) {
        clean.inn1Data.batting = stripAvatarsFromPlayerList(clean.inn1Data.batting);
        clean.inn1Data.bowling = stripAvatarsFromPlayerList(clean.inn1Data.bowling);
        if (clean.inn1Data.allBalls && clean.inn1Data.allBalls.length > 180) {
            clean.inn1Data.allBalls = clean.inn1Data.allBalls.slice(-180);
        }
    }
    if (clean.inn2Data) {
        clean.inn2Data.batting = stripAvatarsFromPlayerList(clean.inn2Data.batting);
        clean.inn2Data.bowling = stripAvatarsFromPlayerList(clean.inn2Data.bowling);
        if (clean.inn2Data.allBalls && clean.inn2Data.allBalls.length > 180) {
            clean.inn2Data.allBalls = clean.inn2Data.allBalls.slice(-180);
        }
    }
    if (clean.ffaData) {
        clean.ffaData = stripAvatarsFromPlayerList(clean.ffaData);
    }
    return clean;
}

function safeLocalStorageSet(key, valueStr) {
    try {
        localStorage.setItem(key, valueStr);
        return true;
    } catch (e) {
        return false;
    }
}

function compressAvatarImageFile(file, callback) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(e) {
        var img = new Image();
        img.onload = function() {
            var size = 160;
            var canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            var ctx = canvas.getContext('2d');
            var side = Math.min(img.width, img.height);
            var sx = (img.width - side) / 2;
            var sy = (img.height - side) / 2;
            ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
            callback(canvas.toDataURL('image/jpeg', 0.75));
        };
        img.onerror = function() { callback(e.target.result); };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function loadPersistentData() {
    try { var s = localStorage.getItem('cric_settings_v30'); if (s) settings = Object.assign(settings, JSON.parse(s)); } catch (e) {}
    try { var h = localStorage.getItem('cric_clash_history_v10'); if (h) matchHistory = (JSON.parse(h) || []).map(sanitizeMatchRecordForStorage); } catch (e) { matchHistory = []; }
    try { var pm = localStorage.getItem('cric_paused_matches_v30'); if (pm) pausedMatches = JSON.parse(pm) || []; } catch (e) { pausedMatches = []; }
    cleanupExpiredPausedMatches();
    try {
        var savedTotal = parseInt(localStorage.getItem('cric_total_alltime_v30'));
        totalAllTimeMatches = (!isNaN(savedTotal) && savedTotal >= matchHistory.length) ? savedTotal : matchHistory.length;
    } catch (e) { totalAllTimeMatches = matchHistory.length; }
    try {
        var p = localStorage.getItem('cric_clash_players_v10');
        if (p) players = JSON.parse(p) || [];
        players.forEach(function(pl) {
            if (!pl.career) pl.career = { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, best: 0, wins: 0, fifties: 0, hundreds: 0, ducks: 0, streak: 0, maxStreak: 0, badges: [], wickets: 0, ballsBowled: 0, runsConceded: 0, form: [], fiveWicketHauls: 0, sixBlitz: false, maxSixesInMatch: 0 };
            if (!pl.career.form) pl.career.form = [];
            if (!pl.career.badges) pl.career.badges = [];
            if (!pl.theme) pl.theme = '#f5c542';
            checkAndAwardBadges(pl);
        });
    } catch (e) { players = []; }
    try {
        var l = localStorage.getItem('cric_league_v11');
        if (l) leagues = JSON.parse(l) || [];
        leagues.forEach(ensureLeagueStructure);
    } catch (e) { leagues = []; }
}

function saveAll(silent) {
    if (isStrictSpectatorLinkMode) return;
    if (matchHistory.length > 60) matchHistory = matchHistory.slice(0, 60);

    // 1. Always save lightweight critical career & tournament data FIRST so refresh NEVER loses stats!
    safeLocalStorageSet('cric_total_alltime_v30', String(totalAllTimeMatches));
    safeLocalStorageSet('cric_league_v11', JSON.stringify(leagues));

    // 2. Save players (if oversized avatars cause quota error, strip heavy avatars only as fallback)
    if (!safeLocalStorageSet('cric_clash_players_v10', JSON.stringify(players))) {
        safeLocalStorageSet('cric_clash_players_v10', JSON.stringify(stripAvatarsFromPlayerList(players)));
    }

    // 3. Save sanitized matchHistory (auto-trims old ball-by-ball arrays if quota is tight)
    var cleanHistory = matchHistory.map(sanitizeMatchRecordForStorage);
    matchHistory = cleanHistory;
    if (!safeLocalStorageSet('cric_clash_history_v10', JSON.stringify(cleanHistory))) {
        var compactHistory = cleanHistory.map(function(m) {
            var c = Object.assign({}, m);
            if (c.inn1Data && c.inn1Data.allBalls) c.inn1Data = Object.assign({}, c.inn1Data, { allBalls: [] });
            if (c.inn2Data && c.inn2Data.allBalls) c.inn2Data = Object.assign({}, c.inn2Data, { allBalls: [] });
            return c;
        });
        if (!safeLocalStorageSet('cric_clash_history_v10', JSON.stringify(compactHistory))) {
            safeLocalStorageSet('cric_clash_history_v10', JSON.stringify(compactHistory.slice(0, 25)));
        }
    }

    // 4. Save paused matches without heavy avatars
    var cleanPaused = (pausedMatches || []).map(function(pm) {
        var cp = Object.assign({}, pm);
        cp.teamA = stripAvatarsFromPlayerList(cp.teamA);
        cp.teamB = stripAvatarsFromPlayerList(cp.teamB);
        cp.battingTeam = stripAvatarsFromPlayerList(cp.battingTeam);
        cp.bowlingTeam = stripAvatarsFromPlayerList(cp.bowlingTeam);
        cp.ffaPlayers = stripAvatarsFromPlayerList(cp.ffaPlayers);
        return cp;
    });
    safeLocalStorageSet('cric_paused_matches_v30', JSON.stringify(cleanPaused));

    if (!silent && currentGmailUser && settings.autoSave && (players.length > 0 || matchHistory.length > 0)) {
        cloudBackup(true);
    }
}

function saveSettings() {
    try { localStorage.setItem('cric_settings_v30', JSON.stringify(settings)); } catch (e) {}
}

/* ================== BALL-BY-BALL AUTO-SAVE & AUTO-RESUME ENGINE ================== */
function buildActiveMatchSnapshot() {
    return {
        id: activePausedMatchId || ('active_' + Date.now()),
        savedAt: new Date().toLocaleTimeString(),
        pausedAt: Date.now(),
        hostRoomCode: hostRoomCode,
        liveBroadcastPrivacy: liveBroadcastPrivacy,
        matchMode: matchMode,
        teamWicketRule: teamWicketRule,
        teamAName: teamAName,
        teamBName: teamBName,
        teamAColor: teamAColor,
        teamBColor: teamBColor,
        teamA: teamA,
        teamB: teamB,
        ffaPlayers: ffaPlayers,
        battingTeam: battingTeam,
        bowlingTeam: bowlingTeam,
        cur: cur,
        nonStriker: nonStriker,
        curBowler: curBowler,
        currOver: currOver,
        allBalls: allBalls,
        overByOver: overByOver,
        overWickets: overWickets,
        fowList: fowList,
        partnershipRuns: partnershipRuns,
        partnershipBalls: partnershipBalls,
        overRuns: overRuns,
        overWktsCount: overWktsCount,
        isFreeHit: Boolean(isFreeHit),
        isSuperOver: Boolean(isSuperOver),
        innings1: innings1,
        isSecondInnings: Boolean(isSecondInnings),
        targetToWin: targetToWin,
        maxOvers: maxOvers,
        wicketsDown: wicketsDown,
        widesCount: widesCount,
        noBallsCount: noBallsCount,
        ffaTurnNumber: ffaTurnNumber,
        activeLeagueMatchMeta: activeLeagueMatchMeta
    };
}

function autoSaveBallByBallState() {
    if (isStrictSpectatorLinkMode || !matchActive) return;
    try {
        var snap = buildActiveMatchSnapshot();
        snap.teamA = stripAvatarsFromPlayerList(snap.teamA);
        snap.teamB = stripAvatarsFromPlayerList(snap.teamB);
        snap.battingTeam = stripAvatarsFromPlayerList(snap.battingTeam);
        snap.bowlingTeam = stripAvatarsFromPlayerList(snap.bowlingTeam);
        snap.ffaPlayers = stripAvatarsFromPlayerList(snap.ffaPlayers);
        safeLocalStorageSet('cric_active_match_autosave_v1', JSON.stringify(snap));
        if (database && currentGmailUser) {
            var key = currentGmailUser.toLowerCase().replace(/[.@]/g, '_');
            database.ref('user_active_match/' + key).set(snap).catch(function() {});
        }
    } catch (e) {}
}

function clearActiveMatchAutoSave() {
    try {
        localStorage.removeItem('cric_active_match_autosave_v1');
        if (database && currentGmailUser) {
            var key = currentGmailUser.toLowerCase().replace(/[.@]/g, '_');
            database.ref('user_active_match/' + key).remove().catch(function() {});
        }
    } catch (e) {}
}

function hydrateMatchStateFromSnapshot(m) {
    if (!m) return false;
    activePausedMatchId = m.id || null;
    hostRoomCode = m.hostRoomCode || hostRoomCode;
    liveBroadcastPrivacy = m.liveBroadcastPrivacy || 'offline';
    matchMode = m.matchMode || '1v1';
    teamWicketRule = m.teamWicketRule || 'all_out';
    teamAName = m.teamAName || 'Team A';
    teamBName = m.teamBName || 'Team B';
    teamAColor = m.teamAColor || '#4285f4';
    teamBColor = m.teamBColor || '#ff1744';
    teamA = m.teamA || [];
    teamB = m.teamB || [];
    ffaPlayers = m.ffaPlayers || [];
    battingTeam = m.battingTeam || [];
    bowlingTeam = m.bowlingTeam || [];
    cur = (m.cur !== undefined) ? m.cur : 0;
    nonStriker = (m.nonStriker !== undefined) ? m.nonStriker : -1;
    curBowler = (m.curBowler !== undefined) ? m.curBowler : 0;
    currOver = m.currOver || [];
    allBalls = m.allBalls || [];
    overByOver = m.overByOver || [];
    overWickets = m.overWickets || [];
    fowList = m.fowList || [];
    partnershipRuns = m.partnershipRuns || 0;
    partnershipBalls = m.partnershipBalls || 0;
    overRuns = m.overRuns || 0;
    overWktsCount = m.overWktsCount || 0;
    isFreeHit = Boolean(m.isFreeHit);
    isSuperOver = Boolean(m.isSuperOver);
    innings1 = m.innings1 || null;
    isSecondInnings = Boolean(m.isSecondInnings);
    targetToWin = m.targetToWin || 0;
    maxOvers = m.maxOvers || 10;
    wicketsDown = m.wicketsDown || 0;
    widesCount = m.widesCount || 0;
    noBallsCount = m.noBallsCount || 0;
    ffaTurnNumber = m.ffaTurnNumber || 0;
    activeLeagueMatchMeta = m.activeLeagueMatchMeta || null;
    matchActive = true;

    var badge = document.getElementById('broadcastPrivacyBadge');
    if (badge) {
        if (liveBroadcastPrivacy === 'public') { badge.textContent = '🌐 PUBLIC'; badge.style.background = '#00c853'; badge.style.color = '#fff'; }
        else if (liveBroadcastPrivacy === 'private') { badge.textContent = '🔒 PRIVATE'; badge.style.background = '#0a84ff'; badge.style.color = '#fff'; }
        else { badge.textContent = '📴 OFFLINE'; badge.style.background = 'rgba(255,255,255,0.12)'; badge.style.color = '#ccc'; }
    }
    var shareWrap = document.getElementById('shareLiveBtnWrap');
    if (shareWrap) shareWrap.style.display = (liveBroadcastPrivacy === 'offline') ? 'none' : 'grid';

    showPage('match');
    updateMatchUI();
    if (liveBroadcastPrivacy !== 'offline') {
        startHostingRoom(true);
        pushLiveRoomUpdate(false);
    }
    return true;
}

function checkAndRestoreInterruptedMatch() {
    if (isStrictSpectatorLinkMode) return false;
    try {
        var raw = localStorage.getItem('cric_active_match_autosave_v1');
        if (!raw) return false;
        var snap = JSON.parse(raw);
        if (!snap || !snap.battingTeam || !snap.battingTeam.length) {
            clearActiveMatchAutoSave();
            return false;
        }
        if (snap.pausedAt && (Date.now() - snap.pausedAt) > DAY_MS) {
            clearActiveMatchAutoSave();
            return false;
        }
        if (hydrateMatchStateFromSnapshot(snap)) {
            showToast('⚡ Live Match Resumed Automatically (' + snap.teamAName + ' vs ' + snap.teamBName + ')');
            return true;
        }
    } catch (e) {}
    return false;
}

window.addEventListener('beforeunload', function() {
    if (isStrictSpectatorLinkMode) return;
    if (matchActive) {
        autoSaveBallByBallState();
        if (liveBroadcastPrivacy !== 'offline') pushLiveRoomUpdate(true);
    }
    saveAll(true);
});

document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'hidden' && matchActive && !isStrictSpectatorLinkMode) {
        autoSaveBallByBallState();
        if (liveBroadcastPrivacy !== 'offline') pushLiveRoomUpdate(false);
    }
});

/* ================== UI NAVIGATION, SLIDE ANIMATIONS & THEMES ================== */
function showToast(msg) {
    var container = document.getElementById('toastContainer');
    if (!container) return;
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    container.appendChild(t);
    setTimeout(function() {
        t.style.opacity = '0';
        setTimeout(function() { if (t.parentNode) t.parentNode.removeChild(t); }, 300);
    }, 2400);
}

function triggerTabSlideAnim(el) {
    if (!el) return;
    el.classList.remove('tab-slide-anim');
    void el.offsetWidth;
    el.classList.add('tab-slide-anim');
}

function toggleCustomOversInput(selectId, inputId) {
    var sel = document.getElementById(selectId), inp = document.getElementById(inputId);
    if (!sel || !inp) return;
    if (sel.value === 'custom') { inp.style.display = 'block'; inp.focus(); }
    else inp.style.display = 'none';
}

function getResolvedOversValue(selectId, inputId) {
    var sel = document.getElementById(selectId), inp = document.getElementById(inputId);
    if (sel && sel.value === 'custom') {
        var v = parseInt(inp ? inp.value : '');
        return (!v || v < 1) ? null : v;
    }
    return parseInt(sel ? sel.value : '10') || 10;
}

function showPage(pageId) {
    document.body.classList.toggle('wide-match-mode', pageId === 'match');
    currentActivePageId = pageId;
    var nextIdx = PAGE_ORDER.indexOf(pageId);
    var isGoingLeft = (nextIdx !== -1 && nextIdx < lastPageIndex);
    if (nextIdx !== -1) lastPageIndex = nextIdx;

    document.querySelectorAll('.page').forEach(function(p) {
        p.classList.remove('active', 'slide-left');
    });
    var target = document.getElementById(pageId + 'Page');
    if (target) {
        void target.offsetWidth;
        if (isGoingLeft) target.classList.add('slide-left');
        target.classList.add('active');
    }

    document.querySelectorAll('#mainBottomNav button').forEach(function(b) { b.classList.remove('active'); });
    var activeNav = document.getElementById('nav' + pageId.charAt(0).toUpperCase() + pageId.slice(1));
    if (activeNav) activeNav.classList.add('active');

    var bottomNav = document.getElementById('mainBottomNav'), floatingHud = document.getElementById('floatingHud');
    if (pageId === 'match') {
        if (bottomNav) bottomNav.style.display = 'none';
        if (floatingHud) floatingHud.style.display = 'flex';
    } else {
        if (bottomNav) bottomNav.style.display = 'flex';
        if (floatingHud) floatingHud.style.display = 'none';
    }

    if (pageId === 'home') { refreshHomeUI(); triggerDeferredUpdateIfReady(); }
    if (pageId === 'profiles') renderProfiles();
    if (pageId === 'leader') renderLeader(currentTab);
    if (pageId === 'league') renderLeagues();
    if (pageId === 'trophy') renderTrophiesTab(currentTrophyTab);
}

/* ================== CUSTOM GALLERY WALLPAPER STUDIO (ZERO VFX) ================== */
var CUSTOM_WP_STORAGE_KEY = 'cric_custom_wallpaper_v10';

function applySavedCustomWallpaper() {
    var imgEl = document.getElementById('customBgImg');
    var ctrlBox = document.getElementById('customWallpaperControls');
    var badge = document.getElementById('customWpStatusBadge');
    var dataUrl = '';
    try { dataUrl = localStorage.getItem(CUSTOM_WP_STORAGE_KEY) || ''; } catch (e) {}

    if (dataUrl && imgEl) {
        imgEl.style.backgroundImage = "url('" + dataUrl + "')";
        document.body.setAttribute('data-custom-wp', 'true');
        if (ctrlBox) ctrlBox.style.display = 'block';
        if (badge) { badge.textContent = 'ACTIVE'; badge.className = 'badge gold'; }
        setCustomWpOpacity(settings.customWpOpacity || 32, true);
        setCustomWpBlur(settings.customWpBlur || 0, true);
    } else {
        if (imgEl) imgEl.style.backgroundImage = '';
        document.body.removeAttribute('data-custom-wp');
        if (ctrlBox) ctrlBox.style.display = 'none';
        if (badge) { badge.textContent = 'DEFAULT'; badge.className = 'badge dark'; }
    }
}

function handleCustomWallpaperUpload(input) {
    var file = input && input.files && input.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(e) {
        var img = new Image();
        img.onload = function() {
            var maxDim = 1280;
            var scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            var canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            var ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            var compressed = canvas.toDataURL('image/jpeg', 0.84);
            try {
                localStorage.setItem(CUSTOM_WP_STORAGE_KEY, compressed);
                applySavedCustomWallpaper();
                showToast('🖼️ Custom Wallpaper Applied!');
            } catch (err) {
                var smaller = canvas.toDataURL('image/jpeg', 0.65);
                try {
                    localStorage.setItem(CUSTOM_WP_STORAGE_KEY, smaller);
                    applySavedCustomWallpaper();
                    showToast('🖼️ Custom Wallpaper Applied!');
                } catch (err2) {
                    showToast('⚠️ Image too large for browser storage');
                }
            }
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
    input.value = '';
}

function clearCustomWallpaper() {
    try { localStorage.removeItem(CUSTOM_WP_STORAGE_KEY); } catch (e) {}
    applySavedCustomWallpaper();
    showToast('🧹 Custom wallpaper removed');
}

function setCustomWpOpacity(val, silent) {
    var num = Math.max(10, Math.min(75, parseInt(val) || 32));
    settings.customWpOpacity = num;
    document.body.style.setProperty('--custom-wp-opacity', (num / 100).toFixed(2));
    var lbl = document.getElementById('customWpOpacityVal');
    if (lbl) lbl.textContent = num + '%';
    var slider = document.getElementById('customWpOpacitySlider');
    if (slider) slider.value = num;
    if (!silent) saveSettings();
}

function setCustomWpBlur(val, silent) {
    var num = Math.max(0, Math.min(16, parseInt(val, 10) || 0));
    settings.customWpBlur = num;
    var blurVal = num + 'px';
    document.body.style.setProperty('--custom-wp-blur', blurVal);
    var imgEl = document.getElementById('customBgImg');
    if (imgEl) {
        imgEl.style.setProperty('filter', num > 0 ? ('blur(' + blurVal + ')') : 'none', 'important');
        imgEl.style.setProperty('-webkit-filter', num > 0 ? ('blur(' + blurVal + ')') : 'none', 'important');
    }
    var lbl = document.getElementById('customWpBlurVal');
    if (lbl) lbl.textContent = blurVal;
    var slider = document.getElementById('customWpBlurSlider');
    if (slider) slider.value = num;
    if (!silent) saveSettings();
}

function setAppTheme(themeName) {
    if (!APP_THEMES.includes(themeName)) themeName = 'oled';
    settings.appTheme = themeName;
    document.body.className = 'theme-' + themeName;
    APP_THEMES.forEach(function(t) {
        var btn = document.getElementById('themeBtn_' + t);
        if (btn) btn.classList.toggle('active', t === themeName);
    });
    applySavedCustomWallpaper();
    applyVisualPolishSettings(true);
    saveSettings();
    if (currentActivePageId === 'profiles') renderProfiles();
    if (currentActivePageId === 'leader') renderLeader(currentTab);
    if (currentActivePageId === 'home') { populateSetupSelectors(); renderMatchHistory(); }
    if (currentActivePageId === 'match' && matchActive) updateMatchUI();
}

function cycleAppTheme() {
    var idx = (APP_THEMES.indexOf(settings.appTheme || 'oled') + 1) % APP_THEMES.length;
    setAppTheme(APP_THEMES[idx]);
    showToast('🎨 Theme: ' + APP_THEMES[idx].toUpperCase());
}

function toggleSetting(key) {
    settings[key] = !settings[key];
    var el = document.getElementById(key + 'Toggle');
    if (el) el.classList.toggle('on', settings[key]);
    saveSettings();
    if (key === 'voice' && settings.voice) speakCommentary('Voice commentary enabled');
    if (key === 'sfx' && settings.sfx) playSFX('four');
    showToast((settings[key] ? '✅ Enabled ' : '❌ Disabled ') + key.toUpperCase());
}

/* ================== PUBLIC LIVE HUB ================== */
function switchPublicHubTab(tab) {
    activePublicHubTab = tab;
    var btnLive = document.getElementById('pubHubTab_live'), btnHist = document.getElementById('pubHubTab_history');
    var liveBox = document.getElementById('publicHubLiveContent'), histBox = document.getElementById('publicHubHistoryContent');
    if (btnLive) btnLive.classList.toggle('active', tab === 'live');
    if (btnHist) btnHist.classList.toggle('active', tab === 'history');
    if (liveBox) {
        liveBox.style.display = (tab === 'live') ? 'block' : 'none';
        if (tab === 'live') triggerTabSlideAnim(liveBox);
    }
    if (histBox) {
        histBox.style.display = (tab === 'history') ? 'block' : 'none';
        if (tab === 'history') triggerTabSlideAnim(histBox);
    }
    refreshPublicHubFeed();
}

function formatTimeAgo(ts) {
    if (!ts) return '';
    var diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return 'just now';
    var mins = Math.floor(diffSec / 60);
    if (mins < 60) return mins + 'm ago';
    var hrs = Math.floor(mins / 60);
    return hrs + 'h ago';
}

function refreshPublicHubFeed() {
    var liveBox = document.getElementById('publicHubLiveContent'), histBox = document.getElementById('publicHubHistoryContent');
    if (!liveBox || !histBox) return;
    if (!database) {
        liveBox.innerHTML = '<div style="font-size:10px;color:var(--muted);text-align:center;padding:8px">📴 Offline Mode</div>';
        histBox.innerHTML = '<div style="font-size:10px;color:var(--muted);text-align:center;padding:8px">📴 Offline Mode</div>';
        return;
    }
    var nowMs = Date.now();
    database.ref('live_rooms').limitToLast(25).once('value', function(snap) {
        var val = snap.val(), publicRooms = [];
        if (val) {
            Object.keys(val).forEach(function(k) {
                var r = val[k];
                if (!r) return;
                var code = r.roomCode || k, tA = r.teamA || '', tB = r.teamB || '';
                var refTime = r.pausedAt || r.updatedAt || 0;
                if (!tA || !tB || tA === 'undefined' || tB === 'undefined' || code === 'undefined' || !refTime || (nowMs - refTime) > DAY_MS || r.ended || r.aborted) {
                    try { database.ref('live_rooms/' + k).remove(); } catch (e) {}
                    return;
                }
                if (r.privacy === 'public') {
                    publicRooms.push({
                        roomCode: code, teamA: tA, teamB: tB, battingTeam: r.battingTeam || tA,
                        score: r.score || '0/0', overs: r.overs || '0.0', striker: r.striker || '',
                        bowler: r.bowler || '', paused: !!r.paused, updatedAt: r.updatedAt || refTime
                    });
                }
            });
        }
        if (!publicRooms.length) {
            liveBox.innerHTML = '<div style="font-size:10px;color:var(--muted);text-align:center;padding:8px">No active public matches right now.</div>';
        } else {
            liveBox.innerHTML = publicRooms.reverse().map(function(r) {
                var statusTag = r.paused ? '<span class="badge gold" style="font-size:7px;margin-left:4px">⏸️ PAUSED</span>' : '<span class="badge dark" style="font-size:7px;color:#00e676;border-color:#00e676;margin-left:4px">● LIVE</span>';
                var agoTag = '<span style="font-size:7px;color:var(--muted);margin-left:4px">' + formatTimeAgo(r.updatedAt) + '</span>';
                return '<div style="padding:9px 10px;background:var(--pill-bg);border:1px solid var(--border);border-radius:12px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center">' +
                    '<div><div style="font-size:11px;font-weight:900;color:var(--gold)">🔴 #' + r.roomCode + ' • ' + r.teamA + ' vs ' + r.teamB + statusTag + agoTag + '</div>' +
                    '<div style="font-size:10px;color:#fff;font-weight:800;margin-top:2px">' + r.battingTeam + ': ' + r.score + ' (' + r.overs + ' ov)</div>' +
                    (r.striker ? '<div style="font-size:8px;color:var(--muted);margin-top:2px">🏏 ' + r.striker + (r.bowler ? ' • 🎯 ' + r.bowler : '') + '</div>' : '') + '</div>' +
                    '<button class="btn gold" style="padding:6px 10px;font-size:9px" onclick="openFullSpectatorScreen(\'' + r.roomCode + '\', false)">📺 WATCH</button></div>';
            }).join('');
        }
    });

    database.ref('public_finished_matches').limitToLast(35).once('value', function(snap) {
        var val = snap.val();
        publicFinishedMatches = [];
        if (val) {
            Object.keys(val).forEach(function(k) {
                var m = val[k];
                if (m && m.teamA && m.teamB && m.teamA !== 'undefined') {
                    m._firebaseKey = k;
                    publicFinishedMatches.push(m);
                } else {
                    try { database.ref('public_finished_matches/' + k).remove(); } catch (e) {}
                }
            });
            publicFinishedMatches.reverse();
        }
        renderPublicHubHistoryList();
    });
}



var publicHubHistoryLimit = 4;
function togglePublicHubHistoryExpand(more) {
    publicHubHistoryLimit = more ? (publicHubHistoryLimit + 8) : 4;
    renderPublicHubHistoryList();
}
function renderPublicHubHistoryList() {
    var histBox = document.getElementById('publicHubHistoryContent');
    if (!histBox) return;
    if (!publicFinishedMatches.length) {
        histBox.innerHTML = '<div style="font-size:10px;color:var(--muted);text-align:center;padding:8px">No finished public matches yet.</div>';
        return;
    }
    var visible = publicFinishedMatches.slice(0, publicHubHistoryLimit);
    var rem = publicFinishedMatches.length - visible.length;
    var rows = visible.map(function(m, idx) {
        return '<div style="padding:8px 10px;background:var(--pill-bg);border:1px solid var(--border);border-radius:14px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:6px">' +
            '<div style="min-width:0;flex:1"><div style="font-size:11px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + m.teamA + ' vs ' + m.teamB + '</div>' +
            '<div style="font-size:9px;color:var(--gold);font-weight:800">🏆 ' + m.winner + ' • ' + m.inn1Score + (m.inn2Score ? ' | ' + m.inn2Score : '') + '</div></div>' +
            '<div style="display:flex;gap:4px;flex-shrink:0">' +
            '<button class="btn light" style="padding:5px 8px;font-size:8px" onclick="openPublicHistoryScorecard(' + idx + ')">📋 CARD</button>' +
            '<button class="btn red" style="padding:5px 8px;font-size:8px" onclick="deletePublicHistoryMatch(' + idx + ')" title="Remove from Live Hub History">🗑️</button>' +
            '</div></div>';
    }).join('');
    var btn = '';
    if (rem > 0) btn = '<button type="button" class="list-expand-arrow-btn" onclick="togglePublicHubHistoryExpand(true)"><span>SHOW MORE (+' + rem + ')</span><span class="list-expand-arrow-ico">⌄</span></button>';
    else if (publicFinishedMatches.length > 4 && publicHubHistoryLimit > 4) btn = '<button type="button" class="list-expand-arrow-btn" onclick="togglePublicHubHistoryExpand(false)"><span>SHOW LESS</span><span class="list-expand-arrow-ico">⌃</span></button>';
    histBox.innerHTML = rows + btn;
}

function deletePublicHistoryMatch(idx) {
    var m = publicFinishedMatches[idx];
    if (!m) return;
    openCustomConfirm('🗑️', 'REMOVE FROM LIVE HUB?', 'Permanently delete "' + m.teamA + ' vs ' + m.teamB + '" from Public Live Hub History?', 'DELETE', function() {
        if (database && m._firebaseKey) {
            database.ref('public_finished_matches/' + m._firebaseKey).remove().then(function() {
                showToast('🗑️ Removed from Live Hub History!');
                refreshPublicHubFeed();
            }).catch(function() {
                showToast('⚠️ Could not remove from Live Hub');
            });
        } else {
            removeMatchFromPublicHubHistory(m);
            showToast('🗑️ Removed from Live Hub History!');
        }
    });
}

/* ================== GLOBAL ADMIN ANNOUNCEMENT & PROMO AD ENGINE ================== */
var activeAdminAnnouncement = null;

function escapePromoHTML(str) {
    return String(str || '').replace(/[&<>"']/g, function(c) {
        return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
}

function startGlobalAnnouncementListener() {
    if (!database) return;
    try {
        database.ref('admin_config/announcement').on('value', function(snap) {
            activeAdminAnnouncement = snap.val() || null;
            renderGlobalAnnouncementBanners();
        });
    } catch (e) {}
}

function dismissHomePromoBanner(ts) {
    try { localStorage.setItem('cc_dismissed_ann_ts', String(ts || '')); } catch (e) {}
    var el = document.getElementById('homePromoBannerWrap');
    if (el) el.style.display = 'none';
}

function handlePromoCtaAction() {
    var ann = activeAdminAnnouncement;
    if (!ann) return;
    var actType = ann.ctaType || 'none';
    if (actType === 'url' && ann.ctaUrl) {
        var safeUrl = ann.ctaUrl.trim();
        if (!/^https?:\/\//i.test(safeUrl)) safeUrl = 'https://' + safeUrl;
        window.open(safeUrl, '_blank', 'noopener');
    } else if (actType === 'page' && ann.ctaPage) {
        if (ann.ctaPage === 'spectator') openSpectatorHub();
        else showPage(ann.ctaPage);
    }
}

function renderGlobalAnnouncementBanners() {
    var homeWrap = document.getElementById('homePromoBannerWrap');
    var hubWrap = document.getElementById('liveHubPromoWrap');
    var ann = activeAdminAnnouncement;

    if (!ann || (!ann.title && !ann.body && !ann.imageUrl)) {
        if (homeWrap) { homeWrap.style.display = 'none'; homeWrap.innerHTML = ''; }
        if (hubWrap) { hubWrap.style.display = 'none'; hubWrap.innerHTML = ''; }
        return;
    }

    var placement = ann.placement || 'both';
    var badge = escapePromoHTML(ann.badge || '📢 ANNOUNCEMENT');
    var title = escapePromoHTML(ann.title || '');
    var body = escapePromoHTML(ann.body || '');
    var img = (ann.imageUrl || '').trim();
    var hasCta = Boolean(ann.ctaLabel && ann.ctaType && ann.ctaType !== 'none');
    var ctaLabel = escapePromoHTML(ann.ctaLabel || 'OPEN →');
    var ts = ann.updatedAt || 1;
    var dismissedTs = '';
    try { dismissedTs = localStorage.getItem('cc_dismissed_ann_ts') || ''; } catch (e) {}

    // 1. Home Top Banner
    if (homeWrap) {
        if ((placement === 'both' || placement === 'home') && String(ts) !== dismissedTs) {
            homeWrap.innerHTML =
                '<div class="promo-ad-card">' +
                '<button class="promo-ad-dismiss" onclick="dismissHomePromoBanner(' + ts + ')" title="Dismiss">✕</button>' +
                (img ? '<div class="promo-ad-img-wrap"><img src="' + escapePromoHTML(img) + '" alt="Announcement"><div class="promo-ad-img-overlay"></div></div>' : '') +
                '<div class="promo-ad-body">' +
                '<div class="promo-ad-tag">' + badge + '</div>' +
                (title ? '<div class="promo-ad-title">' + title + '</div>' : '') +
                (body ? '<div class="promo-ad-text">' + body + '</div>' : '') +
                (hasCta ? '<button class="btn gold promo-ad-cta" onclick="handlePromoCtaAction()">' + ctaLabel + '</button>' : '') +
                '</div></div>';
            homeWrap.style.display = 'block';
        } else {
            homeWrap.style.display = 'none';
            homeWrap.innerHTML = '';
        }
    }

    // 2. Live Hub Compact Card
    if (hubWrap) {
        if (placement === 'both' || placement === 'hub') {
            hubWrap.innerHTML =
                '<div class="promo-hub-card">' +
                (img ? '<img class="promo-hub-thumb" src="' + escapePromoHTML(img) + '" alt="Promo">' : '<div style="width:42px;height:42px;border-radius:12px;background:rgba(245,197,66,0.18);border:1px solid var(--gold);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0">📢</div>') +
                '<div style="min-width:0;flex:1">' +
                '<div style="font-size:7px;font-weight:900;color:var(--gold);letter-spacing:0.6px">' + badge + '</div>' +
                (title ? '<div style="font-size:11px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + title + '</div>' : '') +
                (body ? '<div style="font-size:9px;color:#cbd5e1;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-top:2px">' + body + '</div>' : '') +
                '</div>' +
                (hasCta ? '<button class="btn gold" style="padding:6px 10px;font-size:8px;flex-shrink:0" onclick="handlePromoCtaAction()">' + ctaLabel + '</button>' : '') +
                '</div>';
            hubWrap.style.display = 'block';
        } else {
            hubWrap.style.display = 'none';
            hubWrap.innerHTML = '';
        }
    }
}


/* ================== MAINTENANCE MODE & FORCE UPDATE LISTENERS ================== */
var activeForceUpdateConfig = null;

function startSystemMaintenanceAndUpdateListeners() {
    if (!database) return;
    try {
        database.ref('admin_config/maintenance').on('value', function(snap) {
            var m = snap.val();
            var ov = document.getElementById('maintenanceOverlay');
            if (!ov) return;
            if (m && m.enabled) {
                var titleTxt = m.title || 'Scheduled Maintenance';
                var msgTxt = m.message || 'CRIC CLASH is currently being upgraded. Please check back shortly!';
                var etaTxt = m.eta || '';
                try {
                    localStorage.setItem('cc_maint_cache', JSON.stringify({ enabled: true, title: titleTxt, message: msgTxt, eta: etaTxt }));
                } catch (e) {}
                var tEl = document.getElementById('maintOverlayTitle');
                var msgEl = document.getElementById('maintOverlayMsg');
                var etaEl = document.getElementById('maintOverlayEta');
                if (tEl) tEl.textContent = titleTxt;
                if (msgEl) msgEl.textContent = msgTxt;
                if (etaEl) {
                    if (etaTxt) { etaEl.textContent = '⏱️ ' + etaTxt; etaEl.style.display = 'inline-block'; }
                    else { etaEl.style.display = 'none'; }
                }
                ov.style.display = 'flex';
            } else {
                try { localStorage.removeItem('cc_maint_cache'); } catch (e) {}
                ov.style.display = 'none';
            }
        });

        database.ref('admin_config/force_update').on('value', function(snap) {
            var u = snap.val();
            activeForceUpdateConfig = u || null;
            var modal = document.getElementById('forceUpdateModal');
            if (!modal) return;
            if (!u || !u.enabled) {
                modal.classList.remove('open');
                return;
            }
            var updStamp = String(u.updatedAt || u.version || '');
            var appliedTs = '';
            var dismissedTs = '';
            try {
                appliedTs = localStorage.getItem('cc_applied_upd_ts') || '';
                dismissedTs = localStorage.getItem('cc_dismissed_upd_ts') || '';
            } catch (e) {}
            if (updStamp && updStamp === appliedTs) {
                modal.classList.remove('open');
                return;
            }
            if (!u.required && updStamp && updStamp === dismissedTs) {
                modal.classList.remove('open');
                return;
            }
            var verEl = document.getElementById('forceUpdVersionPill');
            var notesEl = document.getElementById('forceUpdNotesText');
            var laterBtn = document.getElementById('forceUpdLaterBtn');
            if (verEl) verEl.textContent = (u.required ? '🔒 REQUIRED UPDATE • ' : '🚀 NEW UPDATE • ') + (u.version || 'LATEST');
            if (notesEl) notesEl.textContent = u.notes || 'A new version of CRIC CLASH is available. Update now for the latest features!';
            if (laterBtn) laterBtn.style.display = u.required ? 'none' : 'inline-flex';
            modal.classList.add('open');
        });
    } catch (e) {}
}

function dismissOptionalUpdate() {
    var modal = document.getElementById('forceUpdateModal');
    if (modal) modal.classList.remove('open');
    if (activeForceUpdateConfig) {
        var updStamp = String(activeForceUpdateConfig.updatedAt || activeForceUpdateConfig.version || '');
        try { localStorage.setItem('cc_dismissed_upd_ts', updStamp); } catch (e) {}
    }
}

function applyForceUpdateAction() {
    var u = activeForceUpdateConfig;
    if (u) {
        var updStamp = String(u.updatedAt || u.version || '');
        try { localStorage.setItem('cc_applied_upd_ts', updStamp); } catch (e) {}
    }
    if (u && u.url && u.url.trim()) {
        var targetUrl = u.url.trim();
        if (!/^https?:\/\//i.test(targetUrl)) targetUrl = 'https://' + targetUrl;
        window.open(targetUrl, '_blank', 'noopener');
        return;
    }
    forceFreshAppReload('🚀 Updating CRIC CLASH...');
}

function openPublicHistoryScorecard(idx) {
    var m = publicFinishedMatches[idx];
    if (m) renderScorecardModalFromRecord(m);
}

/* ================== PLAYER ROSTER, SEARCH FILTER & PROFILES ================== */
function renderThemeChips(containerId, activeColor, callbackName) {
    var el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = TEAM_THEMES.map(function(t) {
        var active = (t.color.toLowerCase() === activeColor.toLowerCase()) ? 'border:2px solid #fff;transform:scale(1.1);' : 'border:1px solid rgba(255,255,255,0.28);';
        return '<div onclick="' + callbackName + '(\'' + t.color + '\')" style="width:25px;height:25px;border-radius:50%;background:' + t.color + ';cursor:pointer;' + active + '" title="' + t.name + '"></div>';
    }).join('');
}

function selectTheme(col) {
    selectedTheme = col;
    var picker = document.getElementById('customColorPicker');
    if (picker && col.startsWith('#')) picker.value = col;
    renderThemeChips('themeSelector', selectedTheme, 'selectTheme');
}

function previewAvatar(input) {
    if (input.files && input.files[0]) {
        compressAvatarImageFile(input.files[0], function(dataUrl) {
            tempAvatar = dataUrl;
            var prev = document.getElementById('avatarPreview');
            if (prev) prev.innerHTML = '<img src="' + tempAvatar + '" style="width:100%;height:100%;object-fit:cover;border-radius:50%">';
        });
    }
}

function addProfile() {
    var nameInp = document.getElementById('pName');
    var name = nameInp ? nameInp.value.trim() : '';
    if (!name) return showToast('⚠️ Enter player name!');
    if (players.some(function(p) { return p.name.toLowerCase() === name.toLowerCase(); })) return showToast('⚠️ Player already exists!');
    players.push({
        id: 'pl_' + Date.now(), name: name, avatar: tempAvatar, theme: selectedTheme,
        career: { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, best: 0, wins: 0, fifties: 0, hundreds: 0, ducks: 0, streak: 0, maxStreak: 0, badges: [], wickets: 0, ballsBowled: 0, runsConceded: 0, form: [], fiveWicketHauls: 0, sixBlitz: false, maxSixesInMatch: 0 }
    });
    nameInp.value = ''; tempAvatar = null;
    var prev = document.getElementById('avatarPreview');
    if (prev) prev.innerHTML = '?';
    saveAll(); renderProfiles(); refreshHomeUI();
    showToast('✅ Added ' + name);
}

function getAvatarHTML(p, size, fontSize) {
    size = size || 38; fontSize = fontSize || 13;
    var rawCol = (p && p.theme) ? p.theme : '#f5c542';
    var safeCol = getReadableThemeColor(rawCol);
    var avSrc = (p && p.avatar) ? p.avatar : '';
    if (!avSrc && p && p.name && Array.isArray(players)) {
        var regAv = players.find(function(x) { return matchPlayerIdentity(p, x); });
        if (regAv && regAv.avatar) avSrc = regAv.avatar;
    }
    if (avSrc) return '<div class="avatar avatar-ring-pro" style="width:' + size + 'px;height:' + size + 'px;border-color:' + safeCol + ';--ring-col:' + safeCol + ';overflow:hidden"><img src="' + avSrc + '" style="width:100%;height:100%;object-fit:cover"></div>';
    var initials = p && p.name ? p.name.substring(0, 2).toUpperCase() : '?';
    return '<div class="avatar avatar-ring-pro" style="width:' + size + 'px;height:' + size + 'px;font-size:' + fontSize + 'px;border-color:' + safeCol + ';--ring-col:' + safeCol + ';color:' + safeCol + '">' + initials + '</div>';
}

function buildPlayerMiniPillsHTML(p) {
    var c = (p && p.career) ? p.career : {};
    var m = c.matches || 0;
    var winPct = m > 0 ? Math.round(((c.wins || 0) / m) * 100) : 0;
    var streak = c.streak || 0;
    var lastForm = (c.form && c.form.length) ? c.form[c.form.length - 1] : '';
    var pills = '<span class="mini-stat-pill win">WIN ' + winPct + '%</span>';
    if (streak > 0) pills += '<span class="mini-stat-pill streak">🔥 ' + streak + 'W</span>';
    if (lastForm) pills += '<span class="mini-stat-pill form">LAST ' + lastForm + '</span>';
    return '<div class="mini-pill-row">' + pills + '</div>';
}

function findRegisteredCareerPlayer(matchPlayer) {
    if (!matchPlayer) return null;
    return players.find(function(pl) { return matchPlayerIdentity(matchPlayer, pl); }) || null;
}

function filterRegisteredPlayers(query) {
    renderProfiles(query);
}

function renderProfiles(searchQuery) {
    var list = document.getElementById('profilesList');
    var countBadge = document.getElementById('rosterCountBadge');
    if (countBadge) countBadge.textContent = players.length;
    if (!list) return;
    if (!players.length) {
        list.innerHTML = '<div style="text-align:center;color:var(--muted);padding:14px;font-size:10px">No players yet. Add above!</div>';
        return;
    }
    var inpEl = document.getElementById('rosterSearchInput');
    var q = (searchQuery !== undefined ? searchQuery : (inpEl ? inpEl.value : '')).toLowerCase().trim();
    var filtered = players.map(function(p, idx) {
        return { player: p, origIdx: idx, radar: computePlayerRadarMetrics(p) };
    }).filter(function(item) {
        return !q || item.player.name.toLowerCase().includes(q);
    });

    if (!filtered.length) {
        list.innerHTML = '<div style="text-align:center;color:var(--muted);padding:14px;font-size:10px">No matching players found.</div>';
        return;
    }
    list.innerHTML = filtered.map(function(item) {
        var p = item.player, idx = item.origIdx, radar = item.radar;
        var c = p.career || {}, sr = c.balls ? ((c.runs / c.balls) * 100).toFixed(1) : '0.0', avg = c.matches ? (c.runs / c.matches).toFixed(1) : '0.0';
        var safeCol = getReadableThemeColor(p.theme || '#f5c542');
        var ovrPct = Math.max(12, Math.min(100, radar.ovr));
        return '<div class="player-row" style="padding:10px;background:var(--pill-bg);border-radius:16px;margin-bottom:7px;border-left:3.5px solid ' + safeCol + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center">' +
            '<div style="display:flex;gap:10px;align-items:center;cursor:pointer;flex:1;min-width:0" onclick="openPlayerDetail(' + idx + ')">' +
            getAvatarHTML(p, 44, 14) +
            '<div style="min-width:0;flex:1"><div style="font-weight:900;font-size:12px;color:' + safeCol + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + p.name + ' <span class="badge gold" style="font-size:8px;padding:1px 6px;margin-left:3px">OVR ' + radar.ovr + '</span></div>' +
            '<div style="font-size:9px;color:var(--muted);margin-top:1px">M:' + (c.matches || 0) + ' • R:' + (c.runs || 0) + ' • AVG:' + avg + ' • SR:' + sr + ' • W:' + (c.wickets || 0) + '</div>' +
            buildPlayerMiniPillsHTML(p) +
            '<div class="leader-bar-track" style="height:3.5px;margin-top:5px"><div class="leader-bar-fill" style="width:' + ovrPct + '%"></div></div></div></div>' +
            '<div style="display:flex;gap:4px;margin-left:6px;flex-shrink:0">' +
            '<button class="btn light" style="padding:5px 8px;font-size:9px" onclick="openEditPlayer(' + idx + ')">✏️</button>' +
            '<button class="btn red" style="padding:5px 8px;font-size:9px" onclick="deletePlayer(' + idx + ')">🗑️</button></div></div></div>';
    }).join('');
}

function deletePlayer(idx) {
    if (!players[idx]) return;
    openCustomConfirm('🗑️', 'DELETE PLAYER?', 'Remove "' + players[idx].name + '" from your registered roster?', 'DELETE', function() {
        players.splice(idx, 1);
        saveAll(); renderProfiles(); refreshHomeUI();
        showToast('🗑️ Player removed');
    });
}

function openEditPlayer(idx) {
    editIndex = idx;
    var p = players[idx];
    editTempAvatar = p.avatar || null; editSelectedTheme = p.theme || '#f5c542';
    document.getElementById('editPName').value = p.name;
    if (editSelectedTheme.startsWith('#')) document.getElementById('editCustomColor').value = editSelectedTheme;
    document.getElementById('editAvatarPreview').innerHTML = editTempAvatar ? '<img src="' + editTempAvatar + '" style="width:100%;height:100%;object-fit:cover;border-radius:50%">' : p.name.substring(0, 2).toUpperCase();
    renderThemeChips('editThemeSelector', editSelectedTheme, 'selectEditTheme');
    document.getElementById('editPlayerModal').classList.add('open');
}
function closeEditPlayer() { document.getElementById('editPlayerModal').classList.remove('open'); }
function selectEditTheme(col) {
    editSelectedTheme = col;
    if (col.startsWith('#')) document.getElementById('editCustomColor').value = col;
    renderThemeChips('editThemeSelector', editSelectedTheme, 'selectEditTheme');
}
function previewEditAvatar(input) {
    if (input.files && input.files[0]) {
        compressAvatarImageFile(input.files[0], function(dataUrl) {
            editTempAvatar = dataUrl;
            document.getElementById('editAvatarPreview').innerHTML = '<img src="' + editTempAvatar + '" style="width:100%;height:100%;object-fit:cover;border-radius:50%">';
        });
    }
}
function saveEditPlayer() {
    if (editIndex < 0) return;
    var n = document.getElementById('editPName').value.trim();
    if (!n) return showToast('⚠️ Name required');
    players[editIndex].name = n; players[editIndex].avatar = editTempAvatar; players[editIndex].theme = editSelectedTheme;
    saveAll(); closeEditPlayer(); renderProfiles(); refreshHomeUI();
    showToast('✅ Player updated');
}


/* ================== PLAYER VS. TEAM CAREER FILTER ENGINE (v18) ================== */
function getAllRecordedTeamsList() {
    var set = {};
    (matchHistory || []).forEach(function(m) {
        if (!m || m.mode === 'ffa') return;
        if (m.teamA) set[m.teamA] = true;
        if (m.teamB) set[m.teamB] = true;
    });
    return Object.keys(set).sort();
}

function getOpponentTeamsForPlayer(p) {
    var set = {};
    if (!p) return [];
    (matchHistory || []).forEach(function(m) {
        if (!m || m.mode === 'ffa') return;
        var inA = (m.inn1Data && (m.inn1Data.batting || []).some(function(x) { return matchPlayerIdentity(x, p); })) ||
                  (m.inn2Data && (m.inn2Data.bowling || []).some(function(x) { return matchPlayerIdentity(x, p); }));
        var inB = (m.inn2Data && (m.inn2Data.batting || []).some(function(x) { return matchPlayerIdentity(x, p); })) ||
                  (m.inn1Data && (m.inn1Data.bowling || []).some(function(x) { return matchPlayerIdentity(x, p); }));
        if (inA && m.teamB) set[m.teamB] = true;
        if (inB && m.teamA) set[m.teamA] = true;
    });
    return Object.keys(set).sort();
}

function computePlayerStatsAgainstTeam(p, teamFilter) {
    if (!p) return {};
    if (!teamFilter || teamFilter === 'ALL') return p.career || {};
    var st = { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, best: 0, wickets: 0, runsConceded: 0, ballsBowled: 0, wins: 0, maxStreak: 0, form: [], badges: (p.career && p.career.badges) || [] };
    (matchHistory || []).forEach(function(m) {
        if (!m || m.mode === 'ffa') return;
        var inA = (m.inn1Data && (m.inn1Data.batting || []).some(function(x) { return matchPlayerIdentity(x, p); })) ||
                  (m.inn2Data && (m.inn2Data.bowling || []).some(function(x) { return matchPlayerIdentity(x, p); }));
        var inB = (m.inn2Data && (m.inn2Data.batting || []).some(function(x) { return matchPlayerIdentity(x, p); })) ||
                  (m.inn1Data && (m.inn1Data.bowling || []).some(function(x) { return matchPlayerIdentity(x, p); }));

        var matchedSide = null;
        if (inA && m.teamB === teamFilter) matchedSide = 'A';
        else if (inB && m.teamA === teamFilter) matchedSide = 'B';
        if (!matchedSide) return;

        st.matches++;
        var batInn = matchedSide === 'A' ? m.inn1Data : m.inn2Data;
        var bowlInn = matchedSide === 'A' ? m.inn2Data : m.inn1Data;
        if (batInn && Array.isArray(batInn.batting)) {
            var bRec = batInn.batting.find(function(x) { return matchPlayerIdentity(x, p); });
            if (bRec) {
                var r = bRec.runs || 0;
                st.runs += r;
                st.balls += (bRec.balls || 0);
                st.fours += (bRec.fours || 0);
                st.sixes += (bRec.sixes || 0);
                if (r > st.best) st.best = r;
                st.form.push(r + (bRec.out ? '' : '*'));
            }
        }
        if (bowlInn && Array.isArray(bowlInn.bowling)) {
            var bwRec = bowlInn.bowling.find(function(x) { return matchPlayerIdentity(x, p); });
            if (bwRec) {
                st.wickets += (bwRec.wicketsTaken || 0);
                st.runsConceded += (bwRec.runsConceded || 0);
                st.ballsBowled += (bwRec.ballsBowled || 0);
            }
        }
        var winTeam = matchedSide === 'A' ? m.teamA : m.teamB;
        if (m.winner && winTeam && m.winner.indexOf(winTeam) === 0) st.wins++;
    });
    return st;
}


/* ================== PLAYER FORM SPARKLINE (SVG) & CAREER MILESTONES TIMELINE (v19) ================== */
function buildPlayerFormSparklineHTML(p, c, safeCol) {
    var rawForm = (c && Array.isArray(c.form)) ? c.form.slice(-10) : [];
    if (!rawForm.length) {
        return '<div class="sparkline-card-box"><div class="flagship-eyebrow">FORM TREND (LAST 10 INNINGS)</div><div style="font-size:9px;color:var(--muted);margin-top:6px;text-align:center">Play matches to generate form sparkline</div></div>';
    }
    var pts = rawForm.map(function(f) {
        var s = String(f);
        return { runs: parseInt(s.replace(/[^0-9]/g, ''), 10) || 0, notOut: s.indexOf('*') !== -1, label: s };
    });
    var maxR = Math.max(20, Math.max.apply(null, pts.map(function(x) { return x.runs; })));
    var W = 280, H = 76, padX = 16, padY = 14;
    var spanW = W - padX * 2, spanH = H - padY * 2;
    var coords = pts.map(function(pt, i) {
        var x = pts.length === 1 ? W / 2 : (padX + (i / (pts.length - 1)) * spanW);
        var y = padY + spanH - (pt.runs / maxR) * spanH;
        return { x: +x.toFixed(1), y: +y.toFixed(1), runs: pt.runs, notOut: pt.notOut, label: pt.label };
    });

    var polyPoints = coords.map(function(k) { return k.x + ',' + k.y; }).join(' ');
    var areaPoints = coords[0].x + ',' + (H - 4) + ' ' + polyPoints + ' ' + coords[coords.length - 1].x + ',' + (H - 4);
    var dotsSvg = coords.map(function(k) {
        var col = k.runs >= 50 ? '#f5c542' : (k.notOut ? '#34d399' : (safeCol || '#e2be67'));
        return '<circle cx="' + k.x + '" cy="' + k.y + '" r="' + (k.runs >= 30 ? '3.8' : '2.8') + '" fill="' + col + '" stroke="#05060b" stroke-width="1.2"/>' +
            '<text x="' + k.x + '" y="' + Math.max(9, k.y - 6) + '" fill="#cbd5e1" font-size="7.5" font-weight="800" text-anchor="middle">' + k.label + '</text>';
    }).join('');

    var recentAvg = (pts.reduce(function(acc, k) { return acc + k.runs; }, 0) / pts.length).toFixed(1);
    return '<div class="sparkline-card-box">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">' +
        '<span class="flagship-eyebrow">FORM SPARKLINE (LAST ' + pts.length + ')</span>' +
        '<span class="badge dark" style="font-size:7.5px;color:var(--gold)">AVG ' + recentAvg + '</span></div>' +
        '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block;overflow:visible">' +
        '<defs><linearGradient id="sparkFillGrad" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="' + (safeCol || '#e2be67') + '" stop-opacity="0.34"/>' +
        '<stop offset="100%" stop-color="' + (safeCol || '#e2be67') + '" stop-opacity="0.01"/></linearGradient></defs>' +
        '<polygon points="' + areaPoints + '" fill="url(#sparkFillGrad)"/>' +
        '<polyline points="' + polyPoints + '" fill="none" stroke="' + (safeCol || '#e2be67') + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        dotsSvg + '</svg></div>';
}

function buildPlayerMilestonesTimelineHTML(c, sr, econ, winPct) {
    var items = [
        { label: 'Highest Individual Score', val: (c.best || 0) + ' Runs', col: 'var(--gold)' },
        { label: 'Career Runs & Strike Rate', val: (c.runs || 0) + ' R • SR ' + sr, col: 'var(--text)' },
        { label: 'Bowling Wickets & Economy', val: (c.wickets || 0) + ' W • Econ ' + econ, col: 'var(--cyan)' },
        { label: 'Longest Winning Streak', val: (c.maxStreak || 0) + ' Wins (' + winPct + '% Win)', col: 'var(--emerald)' }
    ];
    return '<div class="milestone-timeline-wrap">' +
        '<div class="flagship-eyebrow">CAREER MILESTONES TIMELINE</div>' +
        '<div class="milestone-tl-list">' +
        items.map(function(it) {
            return '<div class="milestone-tl-item"><span style="color:var(--muted);font-weight:700">' + it.label + '</span><b style="color:' + it.col + '">' + it.val + '</b></div>';
        }).join('') + '</div></div>';
}

function openPlayerDetail(idx, teamFilter) {
    var p = players[idx];
    if (!p) return;
    var activeTeamFilter = teamFilter || 'ALL';
    var oppTeams = getOpponentTeamsForPlayer(p);
    var c = computePlayerStatsAgainstTeam(p, activeTeamFilter);
    var teamFilterOpts = '<option value="ALL"' + (activeTeamFilter === 'ALL' ? ' selected' : '') + '>All Teams (Career)</option>' +
        oppTeams.map(function(tn) { return '<option value="' + tn.replace(/"/g, '&quot;') + '"' + (activeTeamFilter === tn ? ' selected' : '') + '>vs ' + tn + '</option>'; }).join('');
    var teamFilterBarHtml = '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:9px;padding:7px 9px;border-radius:12px;background:var(--pill-bg);border:1px solid var(--border)">' +
        '<span style="font-size:8.5px;font-weight:900;color:var(--gold);letter-spacing:0.6px">FILTER VS TEAM</span>' +
        '<select style="width:auto;min-width:145px;padding:5px 8px;font-size:10px;margin:0" onchange="openPlayerDetail(' + idx + ', this.value)">' + teamFilterOpts + '</select></div>';
    checkAndAwardBadges(p);
    var safeCol = getReadableThemeColor(p.theme || '#f5c542');
    var avg = c.matches ? (c.runs / c.matches).toFixed(1) : '0.0', sr = c.balls ? ((c.runs / c.balls) * 100).toFixed(1) : '0.0';
    var winPct = c.matches ? Math.round(((c.wins || 0) / c.matches) * 100) : 0;
    var econ = c.ballsBowled ? ((c.runsConceded / c.ballsBowled) * 6).toFixed(2) : '0.00';
    var oversBowled = Math.floor((c.ballsBowled || 0) / 6) + '.' + ((c.ballsBowled || 0) % 6);
    var radar = computePlayerRadarMetrics(p);
    var clutchObj = computePlayerClutchIndex(p);

    var allUnlocked = c.badges || [], topFiveBadges = allUnlocked.slice(-5).reverse(), remainingCount = Math.max(0, allUnlocked.length - 5);
    var badgesHtml = topFiveBadges.length ? topFiveBadges.map(function(b) { return '<span class="badge gold" style="font-size:8px;padding:3px 7px;margin:2px">' + b + '</span>'; }).join('') +
        (remainingCount > 0 ? '<span class="badge dark" style="font-size:8px;padding:3px 7px;margin:2px;cursor:pointer" onclick="closePlayerDetail();showPage(\'trophy\')">+' + remainingCount + ' more →</span>' : '')
        : '<span style="font-size:9px;color:var(--muted)">Play matches to unlock badges!</span>';

    var formArr = (c.form || []).slice(-5);
    var formHtml = formArr.length ? formArr.map(function(f) { return '<span class="badge dark" style="font-size:8px;border-color:var(--gold)">' + f + '</span>'; }).join(' ') : '<span style="font-size:8px;color:var(--muted)">No recent innings</span>';

    document.getElementById('playerDetailContent').innerHTML =
        '<div><div style="display:flex;align-items:center;gap:12px;padding-bottom:10px;border-bottom:1px solid var(--border)">' +
        getAvatarHTML(p, 56, 20) +
        '<div style="flex:1"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0;font-size:17px;color:' + safeCol + '">' + p.name + renderPlayerFormBadgeHTML(p) + '</h3><span style="display:flex;gap:4px;align-items:center"><span class="badge gold">OVR ' + radar.ovr + '</span><span class="clutch-badge-pill ' + (clutchObj.score >= 78 ? 'tier-elite' : '') + '">CLUTCH ' + clutchObj.score + '</span></span></div>' +
        '<div style="font-size:9px;color:var(--muted);margin-top:3px">🏟️ M: <b>' + (c.matches || 0) + '</b> • 🏆 Wins: <b>' + (c.wins || 0) + '</b> • 🔥 Max Streak: <b>' + (c.maxStreak || 0) + '</b></div>' +
        '<div style="margin-top:5px;display:flex;gap:4px;align-items:center"><span style="font-size:8px;color:var(--muted);font-weight:900">FORM:</span> ' + formHtml + '</div></div></div>' +

        teamFilterBarHtml +
        '<div style="margin-top:10px;background:rgba(0,0,0,0.32);border:1px solid var(--border);border-radius:16px;padding:8px;text-align:center">' +
        '<div style="font-size:8px;font-weight:900;color:var(--gold);letter-spacing:1px">🕸️ 6-AXIS PRO SKILL RADAR</div>' +
        '<canvas id="playerDetailRadarCanvas" width="260" height="205" style="max-width:100%;display:block;margin:0 auto"></canvas></div>' +

        buildPlayerFormSparklineHTML(p, c, safeCol) +
        buildPlayerMilestonesTimelineHTML(c, sr, econ, winPct) +
        '<div style="font-size:9px;font-weight:900;color:var(--gold);margin:10px 0 5px">🏏 BATTING CAREER</div>' +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:5px">' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted)">RUNS</div><div style="font-size:13px;font-weight:900">' + (c.runs || 0) + '</div></div>' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted)">BEST</div><div style="font-size:13px;font-weight:900;color:var(--gold)">' + (c.best || 0) + '</div></div>' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted)">AVG</div><div style="font-size:13px;font-weight:900">' + avg + '</div></div>' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted)">SR</div><div style="font-size:13px;font-weight:900;color:var(--emerald)">' + sr + '</div></div>' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted)">BALLS</div><div style="font-size:12px;font-weight:900">' + (c.balls || 0) + '</div></div>' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted)">4s / 6s</div><div style="font-size:12px;font-weight:900">' + (c.fours || 0) + '/' + (c.sixes || 0) + '</div></div>' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted)">50s / 100s</div><div style="font-size:12px;font-weight:900">' + (c.fifties || 0) + '/' + (c.hundreds || 0) + '</div></div>' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted)">STREAK</div><div style="font-size:12px;font-weight:900;color:#ff9f0a">' + (c.streak || 0) + '🔥</div></div></div>' +
        '<div style="font-size:9px;font-weight:900;color:var(--cyan);margin:10px 0 5px">🎯 BOWLING CAREER</div>' +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:5px">' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted)">WICKETS</div><div style="font-size:13px;font-weight:900;color:var(--cyan)">' + (c.wickets || 0) + '</div></div>' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted)">OVERS</div><div style="font-size:13px;font-weight:900">' + oversBowled + '</div></div>' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted)">ECON</div><div style="font-size:13px;font-weight:900">' + econ + '</div></div>' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted)">5W HAULS</div><div style="font-size:13px;font-weight:900;color:var(--gold)">' + (c.fiveWicketHauls || 0) + '</div></div></div>' +
        '<div style="margin-top:10px;padding-top:8px;border-top:1px dashed var(--border)"><div style="font-size:8px;font-weight:900;color:var(--gold);margin-bottom:4px">🎖️ BADGES (' + allUnlocked.length + '/' + MASTER_BADGES.length + ')</div>' +
        '<div style="display:flex;flex-wrap:wrap">' + badgesHtml + '</div></div>' +
        '<div style="display:grid;grid-template-columns:1.35fr 1fr;gap:8px;margin-top:10px">' +
        '<button type="button" class="btn gold uniform-btn" onclick="openPlayerTradingCardModal(' + idx + ')">🃏 1:1 PLAYER CARD</button>' +
        '<button type="button" class="btn light uniform-btn" onclick="closePlayerDetail()">← CLOSE</button></div></div>';

    document.getElementById('playerDetailModal').classList.add('open');
    setTimeout(function() {
        drawSpiderRadarCanvas('playerDetailRadarCanvas', [{ values: radar.values, stroke: safeCol, fill: 'rgba(245, 197, 66, 0.26)' }]);
    }, 30);
}
function closePlayerDetail() { document.getElementById('playerDetailModal').classList.remove('open'); }

/* ================== INTERACTIVE PLAYER CARDS & TEAM LOGIC ================== */
function updateTeamSetupAura(team, col) {
    var safeCol = getReadableThemeColor(col);
    if (team === 'A') {
        teamAColor = col;
        var cardA = document.getElementById('teamASetupCard'), inpA = document.getElementById('setupTeamAName'), listA = document.getElementById('teamAList');
        if (cardA) cardA.style.borderColor = safeCol;
        if (inpA) { inpA.style.borderColor = safeCol; inpA.style.color = safeCol; }
        if (listA) listA.style.borderColor = safeCol;
    } else {
        teamBColor = col;
        var cardB = document.getElementById('teamBSetupCard'), inpB = document.getElementById('setupTeamBName'), listB = document.getElementById('teamBList');
        if (cardB) cardB.style.borderColor = safeCol;
        if (inpB) { inpB.style.borderColor = safeCol; inpB.style.color = safeCol; }
        if (listB) listB.style.borderColor = safeCol;
    }
}

function previewTeamLogo(team, input) {
    if (input.files && input.files[0]) {
        var r = new FileReader();
        r.onload = function(e) {
            if (team === 'A') teamALogo = e.target.result;
            else teamBLogo = e.target.result;
            showToast('🛡️ Team ' + team + ' Logo Uploaded!');
        };
        r.readAsDataURL(input.files[0]);
    }
}

function toggleSetupMode() {
    matchMode = document.getElementById('matchModeSelect').value;
    document.getElementById('setup1v1Area').style.display = (matchMode === '1v1') ? 'block' : 'none';
    document.getElementById('setupTeamArea').style.display = (matchMode === 'team') ? 'block' : 'none';
    document.getElementById('setupFFAArea').style.display = (matchMode === 'ffa') ? 'block' : 'none';
    var serEl = document.getElementById('setupSeriesFormat');
    var flipWrap = document.getElementById('seriesFlipRowWrap');
    if (serEl) {
        serEl.style.display = (matchMode === 'ffa') ? 'none' : 'inline-block';
        if (matchMode === 'ffa') {
            serEl.value = '1';
            if (flipWrap) flipWrap.style.display = 'none';
        }
    }
    populateSetupSelectors();
}

function populateSetupSelectors() {
    if (selected1v1StrikerIdx >= players.length) selected1v1StrikerIdx = 0;
    if (selected1v1BowlerIdx >= players.length) selected1v1BowlerIdx = players.length > 1 ? 1 : 0;
    if (players.length > 1 && selected1v1StrikerIdx === selected1v1BowlerIdx) selected1v1BowlerIdx = (selected1v1StrikerIdx + 1) % players.length;
    render1v1CardLists();
    renderMultiSelectLists();
}

function render1v1CardLists() {
    var sList = document.getElementById('setup1v1StrikerList'), bList = document.getElementById('setup1v1BowlerList');
    if (!sList || !bList) return;
    if (!players.length) {
        sList.innerHTML = '<div style="font-size:9px;color:var(--muted);padding:8px;text-align:center">Add players first</div>';
        bList.innerHTML = '<div style="font-size:9px;color:var(--muted);padding:8px;text-align:center">Add players first</div>';
        return;
    }
    sList.innerHTML = players.map(function(p, i) {
        var c = p.career || {}, isSel = (i === selected1v1StrikerIdx);
        return '<div class="adv-pick-card p1v1-pick-item p1v1A-pick-item ' + (isSel ? 'selected' : '') + '" data-name="' + p.name.toLowerCase() + '" onclick="select1v1PlayerCard(\'striker\',' + i + ')">' +
            '<div style="display:flex;align-items:center;gap:7px;min-width:0">' + getAvatarHTML(p, 30, 10) +
            '<div style="min-width:0"><div style="font-size:10px;font-weight:900;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + p.name + '</div>' +
            '<div style="font-size:8px;color:var(--gold);font-weight:800">🏏' + (c.runs || 0) + 'R</div></div></div><div class="adv-pick-check">✓</div></div>';
    }).join('');

    bList.innerHTML = players.map(function(p, i) {
        var c = p.career || {}, isSel = (i === selected1v1BowlerIdx);
        return '<div class="adv-pick-card p1v1-pick-item p1v1B-pick-item ' + (isSel ? 'selected-teamA' : '') + '" data-name="' + p.name.toLowerCase() + '" onclick="select1v1PlayerCard(\'bowler\',' + i + ')">' +
            '<div style="display:flex;align-items:center;gap:7px;min-width:0">' + getAvatarHTML(p, 30, 10) +
            '<div style="min-width:0"><div style="font-size:10px;font-weight:900;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + p.name + '</div>' +
            '<div style="font-size:8px;color:var(--cyan);font-weight:800">🎯' + (c.wickets || 0) + 'W</div></div></div><div class="adv-pick-check">✓</div></div>';
    }).join('');

    var b1 = document.getElementById('p1PickedBadge'), b2 = document.getElementById('p2PickedBadge');
    if (b1 && players[selected1v1StrikerIdx]) b1.textContent = players[selected1v1StrikerIdx].name;
    if (b2 && players[selected1v1BowlerIdx]) b2.textContent = players[selected1v1BowlerIdx].name;
}

function select1v1PlayerCard(role, idx) {
    if (role === 'striker') {
        selected1v1StrikerIdx = idx;
        if (selected1v1BowlerIdx === idx && players.length > 1) selected1v1BowlerIdx = (idx + 1) % players.length;
    } else {
        selected1v1BowlerIdx = idx;
        if (selected1v1StrikerIdx === idx && players.length > 1) selected1v1StrikerIdx = (idx + 1) % players.length;
    }
    playSFX('dot');
    render1v1CardLists();
}

function buildInteractivePlayerCardHTML(p, i, groupType) {
    var c = p.career || {};
    var inputClass = groupType === 'A' ? 'teamA-cb' : (groupType === 'B' ? 'teamB-cb' : 'ffa-cb');
    var filterClass = (groupType === 'A' || groupType === 'B') ? 'squad-pick-item' : 'ffa-pick-item';
    var activeClass = groupType === 'A' ? 'selected-teamA' : (groupType === 'B' ? 'selected-teamB' : 'selected');
    return '<div class="adv-pick-card ' + filterClass + '" id="pickCard_' + groupType + '_' + i + '" data-name="' + p.name.toLowerCase() + '" onclick="toggleInteractivePickCard(\'' + groupType + '\',' + i + ',\'' + activeClass + '\')">' +
        '<input type="checkbox" class="' + inputClass + '" id="cb_' + groupType + '_' + i + '" value="' + i + '" style="display:none;pointer-events:none">' +
        '<div style="display:flex;align-items:center;gap:7px;min-width:0">' + getAvatarHTML(p, 30, 10) +
        '<div style="min-width:0"><div style="font-size:10px;font-weight:900;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + p.name + '</div>' +
        '<div style="font-size:8px;color:var(--muted);font-weight:800">🏏' + (c.runs || 0) + ' • 🎯' + (c.wickets || 0) + '</div></div></div><div class="adv-pick-check">✓</div></div>';
}

function toggleInteractivePickCard(groupType, idx, activeClass) {
    var cb = document.getElementById('cb_' + groupType + '_' + idx);
    var card = document.getElementById('pickCard_' + groupType + '_' + idx);
    if (!cb || !card) return;
    var nextState = !card.classList.contains(activeClass);
    cb.checked = nextState;
    card.classList.toggle(activeClass, nextState);

    if (nextState && (groupType === 'A' || groupType === 'B')) {
        var oppGroup = groupType === 'A' ? 'B' : 'A';
        var oppClass = oppGroup === 'A' ? 'selected-teamA' : 'selected-teamB';
        var oppCb = document.getElementById('cb_' + oppGroup + '_' + idx);
        var oppCard = document.getElementById('pickCard_' + oppGroup + '_' + idx);
        if (oppCb && oppCard && oppCard.classList.contains(oppClass)) {
            oppCb.checked = false;
            oppCard.classList.remove(oppClass);
        }
    }
    playSFX('dot');
    updateSquadCounts();
}

function renderMultiSelectLists() {
    var listA = document.getElementById('teamAList'), listB = document.getElementById('teamBList'), listFFA = document.getElementById('ffaPlayersList');
    if (listA && listB) {
        listA.innerHTML = players.map(function(p, i) { return buildInteractivePlayerCardHTML(p, i, 'A'); }).join('');
        listB.innerHTML = players.map(function(p, i) { return buildInteractivePlayerCardHTML(p, i, 'B'); }).join('');
    }
    if (listFFA) listFFA.innerHTML = players.map(function(p, i) { return buildInteractivePlayerCardHTML(p, i, 'FFA'); }).join('');
    updateSquadCounts();
}

function filterSetupPlayerCards(type, query) {
    var q = (query || '').toLowerCase().trim();
    var cls = '.p1v1-pick-item';
    if (type === '1v1A') cls = '.p1v1A-pick-item';
    else if (type === '1v1B') cls = '.p1v1B-pick-item';
    else if (type === 'team') cls = '.squad-pick-item';
    else if (type === 'ffa') cls = '.ffa-pick-item';
    document.querySelectorAll(cls).forEach(function(el) {
        var name = el.getAttribute('data-name') || '';
        el.style.display = name.includes(q) ? 'flex' : 'none';
    });
}

function updateSquadCounts() {
    var aCnt = document.querySelectorAll('.teamA-cb:checked').length;
    var bCnt = document.querySelectorAll('.teamB-cb:checked').length;
    var fCnt = document.querySelectorAll('.ffa-cb:checked').length;
    var bA = document.getElementById('teamACountBadge'), bB = document.getElementById('teamBCountBadge'), bF = document.getElementById('ffaSelectedCountBadge');
    if (bA) bA.textContent = aCnt + ' Picked';
    if (bB) bB.textContent = bCnt + ' Picked';
    if (bF) bF.textContent = fCnt + ' / 11';
    var vsBadge = document.getElementById('teamFormatVsBadge');
    if (vsBadge) {
        vsBadge.textContent = aCnt + ' vs ' + bCnt;
        if (aCnt === 1 && bCnt === 1) {
            vsBadge.style.background = 'rgba(255,45,85,0.25)';
            vsBadge.style.color = '#ff4d6d';
            vsBadge.textContent = '1v1 BLOCKED';
        } else {
            vsBadge.style.background = 'linear-gradient(135deg, var(--gold), var(--gold2))';
            vsBadge.style.color = '#111';
        }
    }
}

function refreshHomeUI() {
    var totalHero = document.getElementById('totalMatchesHero');
    if (totalHero) totalHero.textContent = totalAllTimeMatches;
    var heroPlayersEl = document.getElementById('heroPlayersCount');
    if (heroPlayersEl) heroPlayersEl.textContent = players.length;
    populateSetupSelectors();
    renderPausedMatches();
    renderMatchHistory();
    refreshPublicHubFeed();
}

/* ================== MATCH ENGINE, REMATCH & BUG FIXES ================== */
function createMatchPlayerObj(p) {
    return { id: p.id, name: p.name, avatar: p.avatar || null, theme: p.theme || '#f5c542', runs: 0, balls: 0, fours: 0, sixes: 0, out: false, howOut: '', oversBowled: 0, ballsBowled: 0, runsConceded: 0, wicketsTaken: 0 };
}

function triggerQuickRematch(idx) {
    var m = matchHistory[idx];
    if (!m) return;
    closePostMatchSummaryModal();
    activeLeagueMatchMeta = null;
    isSuperOver = false;
    matchMode = m.mode || '1v1';
    maxOvers = m.maxOvers || 10;

    if (matchMode === 'ffa' && m.ffaData && m.ffaData.length >= 3) {
        teamAName = 'Solo Free-For-All';
        teamBName = m.ffaData.length + ' Players';
        ffaPlayers = m.ffaData.map(function(p) { return createMatchPlayerObj(p); });
        document.getElementById('broadcastModePromptModal').classList.add('open');
        showToast('🔄 Rematch Ready: Solo FFA!');
        return;
    }

    var sqA = (m.inn1Data && m.inn1Data.batting) ? m.inn1Data.batting : [];
    var sqB = (m.inn2Data && m.inn2Data.batting) ? m.inn2Data.batting : [];
    if (!sqA.length || !sqB.length) return showToast('⚠️ Cannot rematch this record');

    teamAName = m.teamA;
    teamBName = m.teamB;
    teamA = sqA.map(function(p) { return createMatchPlayerObj(p); });
    teamB = sqB.map(function(p) { return createMatchPlayerObj(p); });
    document.getElementById('broadcastModePromptModal').classList.add('open');
    showToast('🔄 Rematch Ready: ' + teamAName + ' vs ' + teamBName);
}

function startSetupMatch() {
    if (players.length < 2) { showToast('⚠️ Add at least 2 players first!'); showPage('profiles'); return; }
    var resolvedOvers = getResolvedOversValue('setupOvers', 'customOversInput');
    if (!resolvedOvers) return showToast('⚠️ Enter valid overs!');
    maxOvers = resolvedOvers;
    matchMode = document.getElementById('matchModeSelect').value;
    activeLeagueMatchMeta = null;

    if (matchMode === '1v1') {
        if (selected1v1StrikerIdx === selected1v1BowlerIdx) return showToast('⚠️ Tap two different players!');
        var p1 = players[selected1v1StrikerIdx], p2 = players[selected1v1BowlerIdx];
        teamAName = p1.name; teamBName = p2.name;
        teamA = [createMatchPlayerObj(p1)]; teamB = [createMatchPlayerObj(p2)];
    } else if (matchMode === 'team') {
        teamWicketRule = document.getElementById('teamWicketRuleSelect').value;
        teamAName = document.getElementById('setupTeamAName').value.trim() || 'Team A';
        teamBName = document.getElementById('setupTeamBName').value.trim() || 'Team B';
        var aIdxs = Array.from(document.querySelectorAll('.teamA-cb:checked')).map(function(cb) { return parseInt(cb.value); });
        var bIdxs = Array.from(document.querySelectorAll('.teamB-cb:checked')).map(function(cb) { return parseInt(cb.value); });
        if (aIdxs.length < 1 || bIdxs.length < 1) {
            return showToast('⚠️ Select at least 1 player per side!');
        }
        if (aIdxs.length === 1 && bIdxs.length === 1) {
            return showToast('⚠️ 1v1 not allowed in Team Mode! Pick 1v2, 1v3, 1v4+ or use 1v1 Mode!');
        }
        teamA = aIdxs.map(function(i) { return createMatchPlayerObj(players[i]); });
        teamB = bIdxs.map(function(i) { return createMatchPlayerObj(players[i]); });
    } else if (matchMode === 'ffa') {
        var fIdxs = Array.from(document.querySelectorAll('.ffa-cb:checked')).map(function(cb) { return parseInt(cb.value); });
        if (fIdxs.length < 3 || fIdxs.length > 11) return showToast('⚠️ Select 3 to 11 players for Solo FFA!');
        ffaPlayers = fIdxs.map(function(i) { return createMatchPlayerObj(players[i]); });
        teamAName = 'Solo Free-For-All'; teamBName = fIdxs.length + ' Players';
    }
    isSuperOver = false;
    maybeInitSeriesFromSetup();
    document.getElementById('broadcastModePromptModal').classList.add('open');
}

function closeBroadcastPromptModal() { document.getElementById('broadcastModePromptModal').classList.remove('open'); }

function selectPreMatchBroadcastMode(privacy) {
    liveBroadcastPrivacy = privacy;
    closeBroadcastPromptModal();
    var badge = document.getElementById('broadcastPrivacyBadge');
    if (badge) {
        if (privacy === 'public') { badge.textContent = '🌐 PUBLIC'; badge.style.background = '#00c853'; badge.style.color = '#fff'; }
        else if (privacy === 'private') { badge.textContent = '🔒 PRIVATE'; badge.style.background = '#0a84ff'; badge.style.color = '#fff'; }
        else { badge.textContent = '📴 OFFLINE'; badge.style.background = 'rgba(255,255,255,0.12)'; badge.style.color = '#ccc'; }
    }
    var shareWrap = document.getElementById('shareLiveBtnWrap');
    if (shareWrap) shareWrap.style.display = (privacy === 'offline') ? 'none' : 'grid';

    if (privacy !== 'offline') {
        hostRoomCode = String(Math.floor(1000 + Math.random() * 9000));
        localStorage.setItem('cric_host_room', hostRoomCode);
    } else {
        hostRoomCode = null;
        localStorage.removeItem('cric_host_room');
    }

    if (matchMode === '1v1') initMatchEngine(teamA, teamB, 0, -1, 0);
    else if (matchMode === 'team') openTeamOpenersModal(teamA, teamB);
    else if (matchMode === 'ffa') { ffaTurnNumber = 0; openFFAPickModal(); }
}

function openTeamOpenersModal(batSq, bowlSq) {
    battingTeam = batSq; bowlingTeam = bowlSq;
    var sSel = document.getElementById('openStrikerSelect'), nsSel = document.getElementById('openNonStrikerSelect'), bSel = document.getElementById('openBowlerSelect');
    sSel.innerHTML = batSq.map(function(p, i) { return '<option value="' + i + '">' + p.name + '</option>'; }).join('');
    if (batSq.length === 1) nsSel.innerHTML = '<option value="-1" selected>Solo Batter (1-Man Side)</option>';
    else {
        nsSel.innerHTML = '<option value="-1">None (Solo Batter)</option>' + batSq.map(function(p, i) { return '<option value="' + i + '">' + p.name + '</option>'; }).join('');
        nsSel.value = '1';
    }
    bSel.innerHTML = bowlSq.map(function(p, i) { return '<option value="' + i + '">' + p.name + '</option>'; }).join('');
    document.getElementById('teamOpenersModal').classList.add('open');
}
function closeTeamOpenersModal() { document.getElementById('teamOpenersModal').classList.remove('open'); }

function syncNonStrikerDropdown() {
    var sIdx = document.getElementById('openStrikerSelect').value, nsSel = document.getElementById('openNonStrikerSelect');
    if (battingTeam.length <= 1) { nsSel.value = '-1'; return; }
    if (nsSel.value === sIdx) nsSel.value = (sIdx === '0') ? '1' : '0';
}

function confirmTeamOpeners() {
    var sIdx = parseInt(document.getElementById('openStrikerSelect').value), nsIdx = parseInt(document.getElementById('openNonStrikerSelect').value), bIdx = parseInt(document.getElementById('openBowlerSelect').value);
    if (sIdx === nsIdx && nsIdx !== -1) return showToast('⚠️ Striker & Non-Striker cannot be same!');
    closeTeamOpenersModal();
    if (!isSecondInnings) initMatchEngine(battingTeam, bowlingTeam, sIdx, nsIdx, bIdx);
    else {
        cur = sIdx; nonStriker = nsIdx; curBowler = bIdx;
        updateMatchUI();
        autoSaveBallByBallState();
        if (liveBroadcastPrivacy !== 'offline') pushLiveRoomUpdate(false);
        speakCommentary(pickRandomCommentary('start'));
    }
}

function openFFAPickModal() {
    var choices = document.getElementById('ffaBatterChoices'), bSel = document.getElementById('ffaBowlerSelect');
    ffaPickedBatterTemp = -1;
    choices.innerHTML = ffaPlayers.map(function(p, i) {
        if (p.out) return '';
        return '<div class="adv-pick-card" id="ffaChoice_' + i + '" onclick="selectFFABatterCard(' + i + ')">' +
            '<div style="display:flex;align-items:center;gap:8px">' + getAvatarHTML(p, 30, 10) + '<div><div style="font-size:11px;font-weight:900">' + p.name + '</div></div></div><span class="badge gold">BAT</span></div>';
    }).join('');
    bSel.innerHTML = ffaPlayers.map(function(p, i) { return '<option value="' + i + '">' + p.name + '</option>'; }).join('');
    document.getElementById('ffaPickModal').classList.add('open');
}
function closeFFAPickModal() { document.getElementById('ffaPickModal').classList.remove('open'); }

function selectFFABatterCard(idx) {
    ffaPickedBatterTemp = idx;
    ffaPlayers.forEach(function(_, i) { var el = document.getElementById('ffaChoice_' + i); if (el) el.classList.toggle('selected', i === idx); });
    var bSel = document.getElementById('ffaBowlerSelect');
    if (bSel && parseInt(bSel.value) === idx) bSel.selectedIndex = (idx + 1) % ffaPlayers.length;
    playSFX('dot');
}

function confirmFFANextTurn() {
    if (ffaPickedBatterTemp < 0) return showToast('⚠️ Tap a batter first!');
    var bIdx = parseInt(document.getElementById('ffaBowlerSelect').value);
    if (bIdx === ffaPickedBatterTemp) return showToast('⚠️ Batter cannot bowl to themselves!');
    closeFFAPickModal();
    ffaCurrentBatterIdx = ffaPickedBatterTemp;
    if (ffaTurnNumber === 0) initMatchEngine(ffaPlayers, ffaPlayers, ffaCurrentBatterIdx, -1, bIdx);
    else {
        cur = ffaCurrentBatterIdx; curBowler = bIdx; currOver = []; overRuns = 0; overWktsCount = 0; partnershipRuns = 0; partnershipBalls = 0; widesCount = 0; noBallsCount = 0; isFreeHit = false;
        updateMatchUI();
        autoSaveBallByBallState();
        if (liveBroadcastPrivacy !== 'offline') pushLiveRoomUpdate(false);
        speakCommentary(pickRandomCommentary('start'));
    }
    ffaTurnNumber++;
}

function initMatchEngine(batSq, bowlSq, strikerIdx, nonStrikerIdx, bowlerIdx) {
    battingTeam = batSq; bowlingTeam = bowlSq; cur = strikerIdx; nonStriker = nonStrikerIdx; curBowler = bowlerIdx;
    currOver = []; allBalls = []; overByOver = []; overWickets = []; fowList = []; partnershipRuns = 0; partnershipBalls = 0;
    innings1 = null; isSecondInnings = false; targetToWin = 0; isFreeHit = false; wicketsDown = 0; overRuns = 0; overWktsCount = 0; widesCount = 0; noBallsCount = 0; undoStack = []; matchActive = true; activePausedMatchId = null;
    showPage('match');
    updateMatchUI();
    autoSaveBallByBallState();
    if (liveBroadcastPrivacy !== 'offline') {
        startHostingRoom(true);
    }
    speakCommentary(pickRandomCommentary('start'));
}

function getTotalRuns() {
    if (matchMode === 'ffa') return battingTeam[cur] ? (battingTeam[cur].runs || 0) : 0;
    return battingTeam.reduce(function(sum, p) { return sum + (p.runs || 0); }, 0) + widesCount + noBallsCount;
}

function getLegalBallsCount() {
    if (matchMode === 'ffa') return battingTeam[cur] ? (battingTeam[cur].balls || 0) : 0;
    return allBalls.filter(function(b) { return b.legal; }).length;
}

function formatOvers(balls) { return Math.floor(balls / 6) + '.' + (balls % 6); }

function pushUndoSnapshot() {
    undoStack.push(JSON.stringify({
        battingTeam: battingTeam, bowlingTeam: bowlingTeam, cur: cur, nonStriker: nonStriker, curBowler: curBowler,
        currOver: currOver, allBalls: allBalls, overByOver: overByOver, overWickets: overWickets, fowList: fowList,
        partnershipRuns: partnershipRuns, partnershipBalls: partnershipBalls, wicketsDown: wicketsDown,
        isFreeHit: Boolean(isFreeHit), overRuns: overRuns, overWktsCount: overWktsCount, widesCount: widesCount, noBallsCount: noBallsCount
    }));
    if (undoStack.length > 25) undoStack.shift();
}

function undo() {
    if (!undoStack.length) return showToast('⚠️ Nothing to undo!');
    var snap = JSON.parse(undoStack.pop());
    battingTeam = snap.battingTeam; bowlingTeam = snap.bowlingTeam; cur = snap.cur; nonStriker = snap.nonStriker; curBowler = snap.curBowler;
    currOver = snap.currOver || []; allBalls = snap.allBalls || []; overByOver = snap.overByOver || []; overWickets = snap.overWickets || [];
    fowList = snap.fowList || []; partnershipRuns = snap.partnershipRuns || 0; partnershipBalls = snap.partnershipBalls || 0;
    wicketsDown = snap.wicketsDown || 0; overRuns = snap.overRuns || 0; overWktsCount = snap.overWktsCount || 0;
    widesCount = snap.widesCount || 0; noBallsCount = snap.noBallsCount || 0;

    var lastBall = allBalls.length ? allBalls[allBalls.length - 1] : null;
    isFreeHit = Boolean(snap.isFreeHit) && Boolean(lastBall && lastBall.label === 'NB');

    var fhBadge = document.getElementById('freeHitBadge');
    if (fhBadge) fhBadge.style.display = isFreeHit ? 'inline-block' : 'none';

    var banner = document.getElementById('milestoneToastBanner');
    if (banner) banner.style.display = 'none';

    updateMatchUI();
    autoSaveBallByBallState();
    if (liveBroadcastPrivacy !== 'offline') pushLiveRoomUpdate(false);
    showToast('↩️ Last ball undone');
}

function score(runs) {
    if (!matchActive || !battingTeam[cur] || !bowlingTeam[curBowler]) return;
    pushUndoSnapshot();
    var batter = battingTeam[cur], bowler = bowlingTeam[curBowler], prevRuns = batter.runs;
    batter.runs += runs; batter.balls += 1;
    if (runs === 4) batter.fours += 1;
    if (runs === 6) batter.sixes += 1;
    bowler.ballsBowled += 1; bowler.runsConceded += runs;
    partnershipRuns += runs; partnershipBalls += 1; overRuns += runs;
    isFreeHit = false;

    var label = runs === 0 ? '•' : String(runs);
    currOver.push(label);
    allBalls.push({ label: label, runs: runs, legal: true, wicket: false, batter: batter.name, bowler: bowler.name, over: formatOvers(getLegalBallsCount()) });
    evaluateBroadcastLowerThirdMilestones('run', batter, bowler);

    var milestones = [50, 100, 150, 200, 250, 300, 350, 400, 450, 500];
    var crossedMilestone = 0;
    for (var mIdx = 0; mIdx < milestones.length; mIdx++) {
        if (prevRuns < milestones[mIdx] && batter.runs >= milestones[mIdx]) {
            crossedMilestone = milestones[mIdx];
        }
    }

    if (crossedMilestone > 0) {
        showBatRaise(crossedMilestone, batter.name);
        if (runs === 4) document.getElementById('commentaryText').textContent = pickRandomCommentary('four');
        else if (runs === 6) document.getElementById('commentaryText').textContent = pickRandomCommentary('six');
    } else if (runs === 4) {
        playSFX('four');
        triggerImpactEffect('four');
        triggerBroadcastMomentBanner('four', batter.name + ' CRACKS A BOUNDARY!', batter.runs + ' (' + batter.balls + ')');
        speakCommentary(pickRandomCommentary('four'));
    } else if (runs === 6) {
        playSFX('six');
        triggerImpactEffect('six');
        triggerBroadcastMomentBanner('six', batter.name + ' LAUNCHES IT HUGE!', batter.runs + ' (' + batter.balls + ')');
        speakCommentary(pickRandomCommentary('six'));
    } else if (runs === 0) {
        playSFX('dot'); speakCommentary(pickRandomCommentary('dot'));
    } else if (runs === 1) {
        playSFX('dot'); speakCommentary(pickRandomCommentary('one'));
    } else if (runs === 2) {
        playSFX('dot'); speakCommentary(pickRandomCommentary('two'));
    } else {
        playSFX('dot'); speakCommentary(pickRandomCommentary('three'));
    }

    if (runs % 2 === 1 && nonStriker !== -1) swapStrikeInternal();
    checkPostBallProgress();
}

function scoreOverthrow() {
    if (!matchActive) return;
    openCustomPrompt('🚀', 'OVERTHROW RUNS (+OT)', 'Tap a quick overthrow button or enter total runs scored on this delivery:', 2, [2, 3, 5, 6, 7], function(val) {
        var r = parseInt(val);
        if (!isNaN(r) && r > 0) score(r);
    });
}

function extraWd() {
    if (!matchActive || !battingTeam[cur] || !bowlingTeam[curBowler]) return;
    pushUndoSnapshot();
    var batter = battingTeam[cur], bowler = bowlingTeam[curBowler];
    var addRun = (gullyRules && gullyRules.wideRun === false) ? 0 : 1;
    var isLegalBall = (gullyRules && gullyRules.reballExtras === false);
    widesCount += addRun; bowler.runsConceded += addRun; partnershipRuns += addRun; overRuns += addRun;
    if (isLegalBall) { bowler.ballsBowled += 1; partnershipBalls += 1; }
    currOver.push(addRun ? 'WD' : 'WD0');
    allBalls.push({ label: 'WD', runs: addRun, legal: isLegalBall, wicket: false, batter: batter.name, bowler: bowler.name, over: formatOvers(getLegalBallsCount()) });
    playSFX('dot'); speakCommentary(pickRandomCommentary('wd'));
    checkPostBallProgress(!isLegalBall);
}

function extraNoBall() {
    if (!matchActive || !battingTeam[cur] || !bowlingTeam[curBowler]) return;
    pushUndoSnapshot();
    var batter = battingTeam[cur], bowler = bowlingTeam[curBowler];
    var addRun = (gullyRules && gullyRules.nbRun === false) ? 0 : 1;
    var allowFH = (gullyRules && gullyRules.freeHit === false) ? false : true;
    var isLegalBall = (gullyRules && gullyRules.reballExtras === false);
    noBallsCount += addRun; bowler.runsConceded += addRun; partnershipRuns += addRun; overRuns += addRun;
    if (isLegalBall) { bowler.ballsBowled += 1; partnershipBalls += 1; }
    if (allowFH) isFreeHit = true;
    currOver.push(addRun ? 'NB' : 'NB0');
    allBalls.push({ label: 'NB', runs: addRun, legal: isLegalBall, wicket: false, batter: batter.name, bowler: bowler.name, over: formatOvers(getLegalBallsCount()) });
    playSFX('siren'); speakCommentary(pickRandomCommentary('nb'));
    checkPostBallProgress(!isLegalBall);
}

function outPlayer() { if (matchActive) document.getElementById('wicketModal').classList.add('open'); }
function closeWicketModal() { document.getElementById('wicketModal').classList.remove('open'); }
function closeNextBatterModal() { document.getElementById('nextBatterModal').classList.remove('open'); }

function confirmWicket(howOut) {
    closeWicketModal();
    if (!matchActive || !battingTeam[cur] || !bowlingTeam[curBowler]) return;
    if (isFreeHit && howOut !== 'Run Out') { showToast('🚫 FREE HIT! NOT OUT!'); score(0); return; }
    pushUndoSnapshot();
    var batter = battingTeam[cur], bowler = bowlingTeam[curBowler];
    batter.balls += 1; batter.out = true; batter.howOut = howOut + (howOut !== 'Run Out' ? ' b ' + bowler.name : '');
    bowler.ballsBowled += 1;
    if (howOut !== 'Run Out') bowler.wicketsTaken += 1;
    wicketsDown += 1; overWktsCount += 1; isFreeHit = false;
    fowList.push(getTotalRuns() + '/' + wicketsDown + ' (' + batter.name + ')');
    currOver.push('W');
    allBalls.push({ label: 'W', runs: 0, legal: true, wicket: true, batter: batter.name, bowler: bowler.name, over: formatOvers(getLegalBallsCount()) });
    playSFX('wicket');
    triggerImpactEffect('wicket');
    var recentLegal3 = allBalls.filter(function(b) { return b.legal; }).slice(-3);
    var isHatTrick = (recentLegal3.length === 3 && recentLegal3.every(function(b) { return b.wicket && b.bowler === bowler.name; }));
    if (isHatTrick) {
        triggerBroadcastMomentBanner('hattrick', bowler.name.toUpperCase() + ' • 3 IN 3!', bowler.wicketsTaken + '-' + bowler.runsConceded); lastPartnershipAlerted = 0;
        launchConfetti(24);
    } else {
        triggerBroadcastMomentBanner('wicket', batter.name + ' • ' + howOut.toUpperCase(), bowler.wicketsTaken + '-' + bowler.runsConceded); lastPartnershipAlerted = 0; evaluateBroadcastLowerThirdMilestones('wicket', batter, bowler);
    }
    speakCommentary(isHatTrick ? ('UNBELIEVABLE! HAT-TRICK FOR ' + bowler.name + '!') : pickRandomCommentary('wicket'));

    if (matchMode === 'ffa') {
        var remainingFFA = ffaPlayers.filter(function(p) { return !p.out; });
        if (remainingFFA.length === 0) {
            updateMatchUI();
            autoSaveBallByBallState();
            promptInningsEndWithUndo('ALL FFA PLAYERS OUT');
        } else {
            updateMatchUI();
            autoSaveBallByBallState();
            if (liveBroadcastPrivacy !== 'offline') pushLiveRoomUpdate(false);
            openFFAPickModal();
        }
        return;
    }

    var maxWkts = isSuperOver ? Math.min(2, battingTeam.length) : ((battingTeam.length === 1) ? 1 : (teamWicketRule === 'standard' ? Math.max(1, battingTeam.length - 1) : battingTeam.length));
    if (wicketsDown >= maxWkts) {
        updateMatchUI();
        autoSaveBallByBallState();
        promptInningsEndWithUndo('ALL OUT (' + wicketsDown + ' Wickets)');
        return;
    }

    var unbatted = battingTeam.map(function(p, i) { return (!p.out && i !== cur && i !== nonStriker) ? i : -1; }).filter(function(i) { return i !== -1; });
    unbatted.sort(function(a, b) { return (battingTeam[a].retired ? 1 : 0) - (battingTeam[b].retired ? 1 : 0); });
    if (unbatted.length > 0) {
        autoSaveBallByBallState();
        document.getElementById('nextBatterList').innerHTML = unbatted.map(function(idx) {
            var bt = battingTeam[idx];
            var reg = findRegisteredCareerPlayer(bt);
            var c = (reg && reg.career) ? reg.career : {};
            var avg = c.matches ? (c.runs / c.matches).toFixed(1) : '0.0';
            var sr = c.balls ? ((c.runs / c.balls) * 100).toFixed(0) : '0';
            var lastForm = (c.form && c.form.length) ? (' • Last: ' + c.form[c.form.length - 1]) : '';
            var subSnap = 'Career: ' + (c.runs || 0) + 'R • AVG ' + avg + ' • SR ' + sr + lastForm;
            return '<button class="btn light modal-pick-snap-btn" onclick="selectNextBatter(' + idx + ')">' +
                '<div style="display:flex;align-items:center;gap:9px;min-width:0;flex:1">' + getAvatarHTML(bt, 34, 11) +
                '<div style="min-width:0"><div style="font-size:11.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">🏏 ' + bt.name + '</div>' +
                '<div class="modal-pick-snap-sub">' + subSnap + '</div></div></div>' +
                '<span class="badge gold" style="font-size:8px;flex-shrink:0">SEND IN</span></button>';
        }).join('');
        document.getElementById('nextBatterModal').classList.add('open');
    } else if (nonStriker !== -1 && !battingTeam[nonStriker].out) {
        cur = nonStriker; nonStriker = -1;
        showToast('🔥 Last Man Stands: ' + battingTeam[cur].name);
        checkPostBallProgress();
    } else endCurrentInnings();
}

function retireCurrentBatter() {
    if (!matchActive || !battingTeam[cur]) return;
    if (matchMode === '1v1' || matchMode === 'ffa') return showToast('ℹ️ Retire Hurt is available in Team vs Team matches');
    var avail = battingTeam.map(function(p, i) { return (!p.out && !p.retired && i !== cur && i !== nonStriker) ? i : -1; }).filter(function(i) { return i !== -1; });
    if (!avail.length) return showToast('⚠️ No other batters available in squad to replace!');
    pushUndoSnapshot();
    var bt = battingTeam[cur];
    bt.retired = true;
    bt.out = false;
    bt.howOut = 'retired hurt';
    showToast('🩹 ' + bt.name + ' Retired Hurt (Not Out) — Can return later!');
    speakCommentary(bt.name + ' retires hurt, not out.');
    populateAndOpenNextBatterModal(avail, true);
}

function populateAndOpenNextBatterModal(availIndices, isRetireFlow) {
    var listEl = document.getElementById('nextBatterList');
    if (!listEl) return;
    listEl.innerHTML = availIndices.map(function(idx) {
        var bt = battingTeam[idx];
        var reg = findRegisteredCareerPlayer(bt);
        var c = (reg && reg.career) ? reg.career : {};
        var avg = c.matches ? (c.runs / c.matches).toFixed(1) : '0.0';
        var sr = c.balls ? ((c.runs / c.balls) * 100).toFixed(0) : '0';
        var retBadge = bt.retired ? ' <span class="badge gold" style="font-size:7px;padding:1px 5px">🩹 RETURN (' + bt.runs + '*)</span>' : '';
        return '<div class="adv-pick-card" onclick="selectNextBatter(' + idx + ',' + (isRetireFlow ? 'true' : 'false') + ')" style="margin-bottom:6px">' +
            '<div style="display:flex;align-items:center;gap:8px">' + getAvatarHTML(bt, 32, 11) +
            '<div><div style="font-size:11px;font-weight:900;color:var(--text)">' + bt.name + retBadge + '</div>' +
            '<div style="font-size:8px;color:var(--muted)">Avg ' + avg + ' • SR ' + sr + '</div></div></div>' +
            '<span class="badge dark" style="font-size:8px">SEND IN →</span></div>';
    }).join('');
    document.getElementById('nextBatterModal').classList.add('open');
}

function selectNextBatter(idx, isRetireFlow) {
    closeNextBatterModal();
    cur = idx;
    if (battingTeam[cur]) {
        var returning = !!battingTeam[cur].retired;
        battingTeam[cur].retired = false;
        battingTeam[cur].howOut = 'not out';
        if (returning) showToast('🔥 ' + battingTeam[cur].name + ' returns to the crease!');
    }
    partnershipRuns = 0; partnershipBalls = 0; lastPartnershipAlerted = 0;
    speakCommentary('New batter walks to the crease.');
    if (isRetireFlow) {
        updateMatchUI();
        autoSaveBallByBallState();
        if (liveBroadcastPrivacy !== 'offline') pushLiveRoomUpdate(false);
    } else {
        checkPostBallProgress();
    }
}
function swapStrikeInternal() { if (nonStriker === -1) return; var tmp = cur; cur = nonStriker; nonStriker = tmp; }
function switchStrikeBtn() {
    if (nonStriker === -1) return showToast('⚠️ Solo batter');
    swapStrikeInternal();
    updateMatchUI();
    autoSaveBallByBallState();
    if (liveBroadcastPrivacy !== 'offline') pushLiveRoomUpdate(false);
}
function quickSwapRoles() { if (matchMode === '1v1') endCurrentInnings(); }

function checkPostBallProgress(isExtra) {
    var totalRuns = getTotalRuns(), legalBalls = getLegalBallsCount();
    if (isSecondInnings && matchMode !== 'ffa' && totalRuns >= targetToWin) { updateMatchUI(); finishFullMatch(); return; }
    if (!isExtra && legalBalls > 0 && legalBalls % 6 === 0) {
        overByOver.push(overRuns); overWickets.push(overWktsCount); swapStrikeInternal();
        var overNum = Math.floor(legalBalls / 6);
        if (overNum >= maxOvers) {
            updateMatchUI();
            autoSaveBallByBallState();
            if (matchMode === 'ffa') {
                battingTeam[cur].out = true; battingTeam[cur].howOut = 'overs completed';
                var remFFA = ffaPlayers.filter(function(p) { return !p.out; });
                if (remFFA.length === 0) promptInningsEndWithUndo('ALL PLAYERS COMPLETED');
                else openFFAPickModal();
            } else promptInningsEndWithUndo(maxOvers + ' OVERS COMPLETED');
            return;
        }
        document.getElementById('overSummaryTitle').textContent = 'END OF OVER ' + overNum;
        document.getElementById('overSummaryBalls').innerHTML = currOver.map(function(b) { return '<span class="badge dark" style="font-size:11px;padding:5px 9px">' + b + '</span>'; }).join('');
        document.getElementById('overSummaryRuns').textContent = overRuns + ' Runs • ' + overWktsCount + ' Wickets';
        document.getElementById('overSummaryModal').classList.add('open');
        currOver = []; overRuns = 0; overWktsCount = 0;
    }
    updateMatchUI();
    autoSaveBallByBallState();
    if (liveBroadcastPrivacy !== 'offline') pushLiveRoomUpdate(false);
}

function closeOverSummary() { document.getElementById('overSummaryModal').classList.remove('open'); if (bowlingTeam.length > 1) openChangeBowler(); }
function openChangeBowler() {
    document.getElementById('nextBowlerList').innerHTML = bowlingTeam.map(function(b, i) {
        if (matchMode === 'ffa' && i === cur) return '';
        var reg = findRegisteredCareerPlayer(b);
        var c = (reg && reg.career) ? reg.career : {};
        var matchOv = formatOvers(b.ballsBowled || 0);
        var matchEcon = b.ballsBowled ? ((b.runsConceded / b.ballsBowled) * 6).toFixed(2) : '0.00';
        var carEcon = c.ballsBowled ? ((c.runsConceded / c.ballsBowled) * 6).toFixed(2) : '0.00';
        var isCur = (i === curBowler);
        var subSnap = 'Match: ' + matchOv + ' ov • ECON ' + matchEcon + ' | Career: ' + (c.wickets || 0) + 'W • ECON ' + carEcon;
        return '<button class="btn light modal-pick-snap-btn" style="' + (isCur ? 'border-color:var(--cyan)' : '') + '" onclick="selectBowler(' + i + ')">' +
            '<div style="display:flex;align-items:center;gap:9px;min-width:0;flex:1">' + getAvatarHTML(b, 34, 11) +
            '<div style="min-width:0"><div style="font-size:11.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">🎯 ' + b.name + (isCur ? ' <span style="font-size:8px;color:var(--cyan)">(ACTIVE)</span>' : '') + '</div>' +
            '<div class="modal-pick-snap-sub">' + subSnap + '</div></div></div>' +
            '<span class="badge dark" style="font-size:9px;color:var(--gold);flex-shrink:0">' + b.wicketsTaken + '-' + b.runsConceded + '</span></button>';
    }).join('');
    document.getElementById('changeBowlerModal').classList.add('open');
}
function closeChangeBowler() { document.getElementById('changeBowlerModal').classList.remove('open'); }
function selectBowler(idx) {
    curBowler = idx; closeChangeBowler(); updateMatchUI();
    autoSaveBallByBallState();
    speakCommentary('New bowler comes into the attack.');
    if (liveBroadcastPrivacy !== 'offline') pushLiveRoomUpdate(false);
}
function quickNextBowler() {
    if (bowlingTeam.length <= 1) return showToast('⚠️ Only 1 bowler');
    curBowler = (curBowler + 1) % bowlingTeam.length;
    if (matchMode === 'ffa' && curBowler === cur) curBowler = (curBowler + 1) % bowlingTeam.length;
    updateMatchUI();
    autoSaveBallByBallState();
    speakCommentary('Bowling change! New bowler takes the ball.');
    if (liveBroadcastPrivacy !== 'offline') pushLiveRoomUpdate(false);
}

function promptInningsEndWithUndo(reasonText) {
    var modal = document.getElementById('inningsEndConfirmModal');
    if (!modal) {
        if (matchMode === 'ffa') finishFFAMatch();
        else endCurrentInnings();
        return;
    }
    var batName = (matchMode === 'ffa') ? 'Solo FFA' : (isSecondInnings ? teamBName : teamAName);
    var scoreLine = getTotalRuns() + '/' + wicketsDown + ' (' + formatOvers(getLegalBallsCount()) + ' ov)';
    document.getElementById('inningsEndReasonBadge').textContent = reasonText || 'INNINGS COMPLETE';
    document.getElementById('inningsEndTeamScore').textContent = batName + ': ' + scoreLine;

    var nextBtn = document.getElementById('inningsEndProceedBtn');
    if (matchMode === 'ffa' || isSecondInnings) {
        nextBtn.textContent = '🏆 FINISH MATCH & VIEW RESULT →';
    } else {
        nextBtn.textContent = '🏏 START 2ND INNINGS (' + teamBName + ') →';
    }
    modal.classList.add('open');
}

function undoFromInningsEndModal() {
    var modal = document.getElementById('inningsEndConfirmModal');
    if (modal) modal.classList.remove('open');
    undo();
}

function proceedFromInningsEndModal() {
    var modal = document.getElementById('inningsEndConfirmModal');
    if (modal) modal.classList.remove('open');
    if (matchMode === 'ffa') finishFFAMatch();
    else endCurrentInnings();
}

function endCurrentInnings() {
    if (!isSecondInnings) {
        var inn1History = overByOver.slice(); if (currOver.length > 0) inn1History.push(overRuns);
        var inn1WktHist = overWickets.slice(); if (currOver.length > 0) inn1WktHist.push(overWktsCount);
        innings1 = { teamName: teamAName, runs: getTotalRuns(), wickets: wicketsDown, overs: formatOvers(getLegalBallsCount()), balls: getLegalBallsCount(), extras: (widesCount + noBallsCount), fow: fowList.slice(), allBalls: allBalls.slice(), batting: JSON.parse(JSON.stringify(battingTeam)), bowling: JSON.parse(JSON.stringify(bowlingTeam)), overByOver: inn1History, overWickets: inn1WktHist };
        targetToWin = innings1.runs + 1; isSecondInnings = true; wicketsDown = 0; currOver = []; allBalls = []; overByOver = []; overWickets = []; fowList = []; partnershipRuns = 0; partnershipBalls = 0; overRuns = 0; overWktsCount = 0; widesCount = 0; noBallsCount = 0; isFreeHit = false; undoStack = []; lastPartnershipAlerted = 0; lastCrunchBallsAlerted = -1; if (typeof resetMatchDrsStats === 'function') resetMatchDrsStats();
        showToast('🏏 Target: ' + targetToWin);
        if (matchMode === '1v1') {
            battingTeam = teamB; bowlingTeam = teamA; cur = 0; nonStriker = -1; curBowler = 0;
            updateMatchUI();
            autoSaveBallByBallState();
            if (liveBroadcastPrivacy !== 'offline') pushLiveRoomUpdate(false);
            speakCommentary('First innings complete! Target is ' + targetToWin + ' runs to win!');
            openTVInningsSummarySlideCard(innings1, targetToWin, false);
        } else {
            autoSaveBallByBallState();
            speakCommentary(pickRandomCommentary('inningsBreak'));
            openTVInningsSummarySlideCard(innings1, targetToWin, true);
        }
    } else finishFullMatch();
}

function startSuperOver() {
    document.getElementById('superOverModal').classList.remove('open');
    isSuperOver = true; maxOvers = 1;
    if (matchMode === 'ffa') {
        var maxScore = Math.max.apply(null, ffaPlayers.map(function(p) { return p.runs || 0; }));
        var tiedLeaders = ffaPlayers.filter(function(p) { return (p.runs || 0) === maxScore; });
        if (tiedLeaders.length >= 2) ffaPlayers = tiedLeaders;
        ffaPlayers.forEach(function(p) { p.runs = 0; p.balls = 0; p.fours = 0; p.sixes = 0; p.out = false; p.howOut = ''; p.ballsBowled = 0; p.runsConceded = 0; p.wicketsTaken = 0; });
        ffaTurnNumber = 0;
        openFFAPickModal();
        showToast('⚡ FFA SUPER OVER SHOOTOUT!');
        return;
    }
    teamA.forEach(function(p) { p.runs = 0; p.balls = 0; p.fours = 0; p.sixes = 0; p.out = false; p.howOut = ''; p.ballsBowled = 0; p.runsConceded = 0; p.wicketsTaken = 0; });
    teamB.forEach(function(p) { p.runs = 0; p.balls = 0; p.fours = 0; p.sixes = 0; p.out = false; p.howOut = ''; p.ballsBowled = 0; p.runsConceded = 0; p.wicketsTaken = 0; });
    if (matchMode === '1v1') initMatchEngine(teamA, teamB, 0, -1, 0);
    else openTeamOpenersModal(teamA, teamB);
    showToast('⚡ 1-OVER SUPER OVER STARTED!');
}
function closeSuperOverModal() { document.getElementById('superOverModal').classList.remove('open'); }

function computeMatchMVP(rec) {
    if (rec.mode === 'ffa' && rec.ffaData && rec.ffaData.length) {
        var topFfa = rec.ffaData[0];
        return { name: topFfa.name || 'Player', avatar: null, theme: topFfa.theme || '#f5c542', runs: topFfa.runs || 0, balls: topFfa.balls || 0, wkts: topFfa.wicketsTaken || 0, pts: (topFfa.runs || 0) + ((topFfa.wicketsTaken || 0) * 20) };
    }
    var map = {};
    function addPerf(list, isBat) {
        (list || []).forEach(function(p) {
            if (!map[p.name]) map[p.name] = { name: p.name || 'Player', avatar: null, theme: p.theme || '#f5c542', runs: 0, balls: 0, wkts: 0, rc: 0, pts: 0 };
            if (isBat) { map[p.name].runs += (p.runs || 0); map[p.name].balls += (p.balls || 0); map[p.name].pts += (p.runs || 0) + ((p.fours || 0) * 2) + ((p.sixes || 0) * 4); }
            else { map[p.name].wkts += (p.wicketsTaken || 0); map[p.name].rc += (p.runsConceded || 0); map[p.name].pts += ((p.wicketsTaken || 0) * 22); }
        });
    }
    if (rec.inn1Data) { addPerf(rec.inn1Data.batting, true); addPerf(rec.inn1Data.bowling, false); }
    if (rec.inn2Data) { addPerf(rec.inn2Data.batting, true); addPerf(rec.inn2Data.bowling, false); }
    var arr = Object.keys(map).map(function(k) { return map[k]; }).sort(function(a, b) { return b.pts - a.pts; });
    return arr[0] || { name: rec.teamA, runs: 0, balls: 0, wkts: 0, pts: 0 };
}


function finalizePublicBroadcastMatch(record, privacy, roomCode) {
    if (!database || privacy === 'offline') return;
    var cleanRec = sanitizeMatchRecordForStorage(record);
    var tasks = [];

    // 1. Always remove the active live room & reactions FIRST (independent of push)
    if (roomCode) {
        try {
            tasks.push(database.ref('live_rooms/' + roomCode).remove().catch(function() {}));
            tasks.push(database.ref('live_room_reactions/' + roomCode).remove().catch(function() {}));
        } catch (e) {}
        stopRoomReactionsListener();
        if (hostRoomCode === roomCode) {
            hostRoomCode = null;
            try { localStorage.removeItem('cric_host_room'); } catch (e) {}
        }
    }

    // 2. Push sanitized finished match record to Public Live Hub History
    if (privacy === 'public') {
        try {
            // Strip any undefined fields via JSON round-trip so Firebase NEVER throws!
            var firebaseSafeRec = JSON.parse(JSON.stringify(cleanRec));
            if (firebaseSafeRec.inn1Data && firebaseSafeRec.inn1Data.allBalls) delete firebaseSafeRec.inn1Data.allBalls;
            if (firebaseSafeRec.inn2Data && firebaseSafeRec.inn2Data.allBalls) delete firebaseSafeRec.inn2Data.allBalls;
            tasks.push(
                database.ref('public_finished_matches').push(firebaseSafeRec).catch(function() {})
            );
        } catch (e) {}
    }

    // 3. Refresh Live Hub ONLY AFTER both remove & push complete!
    Promise.all(tasks).finally(function() {
        refreshPublicHubFeed();
    });
}

function finishFullMatch() {
    var inn2Runs = getTotalRuns(), inn2Balls = getLegalBallsCount(), inn2OversStr = formatOvers(inn2Balls);
    if (inn2Runs === innings1.runs && !isSuperOver) {
        triggerAutoSuperOverCinema(innings1.runs);
        return;
    }
    matchActive = false;
    if (voiceScoringActive) stopVoiceScoringCleanly();
    if (activePausedMatchId) { pausedMatches = pausedMatches.filter(function(x) { return x.id !== activePausedMatchId; }); activePausedMatchId = null; }
    clearActiveMatchAutoSave();
    var winner = 'Match Tied', marginText = 'Scores Level';
    if (inn2Runs >= targetToWin) {
        winner = teamBName + (isSuperOver ? ' Won Super Over' : ' Won');
        var maxWktsForMargin = isSuperOver ? Math.min(2, battingTeam.length) : ((battingTeam.length === 1) ? 1 : (teamWicketRule === 'standard' ? Math.max(1, battingTeam.length - 1) : battingTeam.length));
        var wktsLeft = Math.max(1, maxWktsForMargin - wicketsDown);
        marginText = teamBName + ' won by ' + wktsLeft + ' wicket' + (wktsLeft > 1 ? 's' : '');
    } else if (inn2Runs < innings1.runs) {
        winner = teamAName + (isSuperOver ? ' Won Super Over' : ' Won');
        var runDiff = innings1.runs - inn2Runs;
        marginText = teamAName + ' won by ' + runDiff + ' run' + (runDiff > 1 ? 's' : '');
    }

    var inn2History = overByOver.slice(); if (currOver.length > 0) inn2History.push(overRuns);
    var inn2WktHist = overWickets.slice(); if (currOver.length > 0) inn2WktHist.push(overWktsCount);

    var recId = 'm_' + Date.now();
    var ownerUid = getCurrentMatchOwnerUid();
    var record = {
        id: recId, matchId: recId, ownerUid: ownerUid, date: new Date().toLocaleDateString(), finishedAt: Date.now(), mode: matchMode, privacy: liveBroadcastPrivacy,
        teamA: teamAName, teamB: teamBName, maxOvers: maxOvers,
        fastestBall: (matchFastestBall && matchFastestBall.kmh > 0) ? Object.assign({}, matchFastestBall) : null,
        inn1Score: innings1.runs + '/' + innings1.wickets + ' (' + innings1.overs + ')',
        inn2Score: inn2Runs + '/' + wicketsDown + ' (' + inn2OversStr + ')',
        winner: winner, margin: marginText, inn1Data: innings1,
        inn2Data: { teamName: teamBName, runs: inn2Runs, wickets: wicketsDown, overs: inn2OversStr, balls: inn2Balls, extras: (widesCount + noBallsCount), fow: fowList.slice(), allBalls: allBalls.slice(), batting: JSON.parse(JSON.stringify(battingTeam)), bowling: JSON.parse(JSON.stringify(bowlingTeam)), overByOver: inn2History, overWickets: inn2WktHist }
    };
    record.mvp = computeMatchMVP(record);
    matchHistory.unshift(record);
    totalAllTimeMatches++;
    applyMatchCareerDelta(record, 1);

    if (activeLeagueMatchMeta) {
        recordLeagueFixtureResult(activeLeagueMatchMeta.leagueId, activeLeagueMatchMeta.fixtureId, record);
        activeLeagueMatchMeta = null;
    }
    if (activeSeriesMatchPending && activeSeriesData) {
        recordSeriesMatchResult(record);
        activeSeriesMatchPending = false;
    }

    record = sanitizeMatchRecordForStorage(record);
    matchHistory[0] = record;
    var finishedRoomCode = hostRoomCode;
    var finishedPrivacy = liveBroadcastPrivacy;
    finalizePublicBroadcastMatch(record, finishedPrivacy, finishedRoomCode);
    saveAll(); playSFX('win'); triggerImpactEffect('win');
    speakCommentary(pickRandomCommentary('finish'));
    showPage('home'); openPostMatchSummaryModal(0);
}

function copyMatchSummaryText(idx) {
    var m = matchHistory[idx];
    if (!m) return;
    var mvp = m.mvp || computeMatchMVP(m);
    var txt = '🏏 CRIC CLASH RESULT\n' + m.teamA + ' vs ' + m.teamB + '\n🏆 ' + m.winner + ' (' + (m.margin || '') + ')\n📊 ' + m.teamA + ': ' + m.inn1Score + (m.inn2Score ? '\n📊 ' + m.teamB + ': ' + m.inn2Score : '') + '\n🏅 MVP: ' + mvp.name + ' (' + mvp.runs + 'R, ' + mvp.wkts + 'W)';
    navigator.clipboard.writeText(txt).then(function() { showToast('📋 Match summary copied!'); });
}

function openPostMatchSummaryModal(idx) {
    var m = matchHistory[idx];
    if (!m) return;
    var mvp = m.mvp || computeMatchMVP(m);

    var allBats = [], allBowls = [], totalFours = 0, totalSixes = 0;
    if (m.mode === 'ffa' && m.ffaData) {
        allBats = m.ffaData.slice();
        allBowls = m.ffaData.slice();
    } else {
        if (m.inn1Data) {
            allBats = allBats.concat(m.inn1Data.batting || []);
            allBowls = allBowls.concat(m.inn1Data.bowling || []);
        }
        if (m.inn2Data) {
            allBats = allBats.concat(m.inn2Data.batting || []);
            allBowls = allBowls.concat(m.inn2Data.bowling || []);
        }
    }
    allBats.forEach(function(b) {
        totalFours += (b.fours || 0);
        totalSixes += (b.sixes || 0);
    });
    allBats.sort(function(a, b) { return (b.runs || 0) - (a.runs || 0); });
    allBowls.sort(function(a, b) {
        if ((b.wicketsTaken || 0) !== (a.wicketsTaken || 0)) return (b.wicketsTaken || 0) - (a.wicketsTaken || 0);
        return (a.runsConceded || 0) - (b.runsConceded || 0);
    });

    var topBatter = allBats[0] ? (allBats[0].name + ' ' + allBats[0].runs + '(' + allBats[0].balls + ')') : '-';
    var topBowler = allBowls[0] ? (allBowls[0].name + ' ' + allBowls[0].wicketsTaken + '-' + allBowls[0].runsConceded) : '-';

    var regMvp = players.find(function(p) { return p.name === mvp.name; });
    var mvpOvr = regMvp ? computePlayerRadarMetrics(regMvp).ovr : Math.min(99, 65 + Math.round((mvp.pts || 0) / 3));

    var teamAWon = m.winner && m.winner.includes(m.teamA);
    var teamBWon = m.winner && m.winner.includes(m.teamB);

    document.getElementById('postMatchSummaryBody').innerHTML =
        '<div style="text-align:center">' +
        '<div class="summary-stagger-1">' +
        '<div class="trophy-hero-float">🏆</div>' +
        '<div style="font-size:9px;font-weight:900;color:var(--gold);letter-spacing:1.6px;margin-top:2px">CHAMPIONSHIP CLASH RESULT</div>' +
        '<h2 style="margin:4px 0 2px;font-size:21px;font-family:\'Space Grotesk\',sans-serif;color:#00e676;text-shadow:0 0 18px rgba(0,230,118,0.4)">' + m.winner.toUpperCase() + '</h2>' +
        '<div style="display:inline-block;padding:3px 10px;border-radius:99px;background:rgba(0,230,118,0.14);border:1px solid rgba(0,230,118,0.35);font-size:10px;font-weight:900;color:#e2e8f0;margin-bottom:12px">' + (m.margin || 'Match Completed') + '</div>' +
        '</div>' +

        '<div class="summary-stagger-2" style="display:grid;grid-template-columns:' + (m.inn2Score ? '1fr 1fr' : '1fr') + ';gap:8px;margin-bottom:10px">' +
        '<div class="glass" style="margin:0;padding:10px;border:' + (teamAWon ? '1.5px solid var(--gold)' : '1px solid var(--border)') + ';background:' + (teamAWon ? 'rgba(245,197,66,0.1)' : 'var(--pill-bg)') + '">' +
        '<div style="font-size:9px;color:var(--gold);font-weight:900">' + (teamAWon ? '👑 ' : '') + m.teamA + '</div>' +
        '<div style="font-size:17px;font-family:\'Space Grotesk\',sans-serif;font-weight:900;margin-top:3px">' + m.inn1Score + '</div></div>' +
        (m.inn2Score ? ('<div class="glass" style="margin:0;padding:10px;border:' + (teamBWon ? '1.5px solid var(--cyan)' : '1px solid var(--border)') + ';background:' + (teamBWon ? 'rgba(10,132,255,0.12)' : 'var(--pill-bg)') + '">' +
        '<div style="font-size:9px;color:var(--cyan);font-weight:900">' + (teamBWon ? '👑 ' : '') + m.teamB + '</div>' +
        '<div style="font-size:17px;font-family:\'Space Grotesk\',sans-serif;font-weight:900;margin-top:3px">' + m.inn2Score + '</div></div>') : '') +
        '</div>' +

        '<div class="summary-stagger-3 mvp-spotlight-card specular-tilt-card" style="margin-bottom:10px;text-align:left">' +
        '<div style="display:flex;align-items:center;justify-content:space-between">' +
        '<div style="display:flex;align-items:center;gap:10px">' + getAvatarHTML(mvp, 46, 15) +
        '<div><div style="font-size:8px;font-weight:900;color:var(--gold);letter-spacing:1px">🏅 PLAYER OF THE MATCH</div>' +
        '<div style="font-size:15px;font-weight:900;color:#fff">' + mvp.name + ' <span class="badge gold" style="font-size:8px;margin-left:3px">OVR ' + mvpOvr + '</span></div>' +
        '<div style="font-size:9px;color:#cbd5e1;font-weight:800;margin-top:2px">🏏 ' + mvp.runs + '(' + (mvp.balls || 0) + ') • 🎯 ' + mvp.wkts + ' Wkts</div></div></div>' +
        '<div style="text-align:right"><div style="font-size:18px;font-family:\'Space Grotesk\',sans-serif;font-weight:900;color:var(--gold)">' + mvp.pts + '</div><div style="font-size:7px;font-weight:900;color:var(--muted)">IMPACT PTS</div></div></div></div>' +

        '<div class="summary-stagger-4" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px">' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted);font-weight:900">🏏 TOP BAT</div><div style="font-size:10px;font-weight:900;color:var(--gold);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + topBatter + '</div></div>' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted);font-weight:900">🎯 TOP BOWL</div><div style="font-size:10px;font-weight:900;color:var(--cyan);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + topBowler + '</div></div>' +
        '<div class="stat-pill"><div style="font-size:7px;color:var(--muted);font-weight:900">💥 BOUNDARIES</div><div style="font-size:10px;font-weight:900;color:#00e676;margin-top:2px">' + totalFours + '×4s • ' + totalSixes + '×6s</div></div>' +
        '</div>' +
        (m.fastestBall ? ('<div class="stat-pill" style="margin-bottom:10px;border-color:rgba(226,190,103,0.45);background:rgba(226,190,103,0.10)"><div style="font-size:7px;color:var(--gold);font-weight:900;letter-spacing:0.8px">⚡ FASTEST BALL (HAWK-EYE RADAR)</div><div style="font-size:12px;font-weight:900;color:#fff;margin-top:2px">' + Number(m.fastestBall.kmh).toFixed(1) + ' km/h <span style="color:var(--cyan);font-size:9.5px">(' + (m.fastestBall.bowler || 'Bowler') + ')</span></div></div>') : '') +

        '<div class="summary-stagger-5">' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<button class="btn light uniform-btn" onclick="closePostMatchSummaryModal();openScorecardModal(' + idx + ')">📋 SCORECARD</button>' +
        '<button class="btn gold uniform-btn" onclick="closePostMatchSummaryModal();openCertificateModal(' + idx + ')">📸 1:1 POSTER</button></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">' +
        '<button class="btn gold uniform-btn" style="background:linear-gradient(135deg,#00e676,#0a84ff);color:#fff" onclick="triggerQuickRematch(' + idx + ')">🔄 REMATCH</button>' +
        '<button class="btn light uniform-btn" onclick="copyMatchSummaryText(' + idx + ')">📋 COPY RESULT</button></div>' +
        '<div class="share-social-row">' +
        '<button class="btn uniform-btn btn-whatsapp" onclick="shareMatchToPlatform(' + idx + ',\'whatsapp\')">💬 WHATSAPP</button>' +
        '<button class="btn uniform-btn btn-telegram" onclick="shareMatchToPlatform(' + idx + ',\'telegram\')">✈️ TELEGRAM</button></div>' +
        '<button class="btn dark uniform-btn" style="margin-top:8px" onclick="closePostMatchSummaryModal()">✓ CONTINUE</button>' +
        '</div></div>';

    document.getElementById('postMatchSummaryModal').classList.add('open');
    bindSpecularTiltCards();
    loadSavedSquadPresets();
    loadGullyRulesUI();
    loadActiveSeriesData();
    refreshOfflineQueueCount();
    loadArchivedSeasons();
    initBatteryAutoSaver();
    setTimeout(function() { flushOfflineSyncQueue(false); }, 1800);
    launchConfetti(26);
}
function closePostMatchSummaryModal() { document.getElementById('postMatchSummaryModal').classList.remove('open'); }

function finishFFAMatch() {
    var sorted = ffaPlayers.slice().sort(function(a, b) { return (b.runs || 0) - (a.runs || 0); });
    if (sorted.length >= 2 && (sorted[0].runs || 0) === (sorted[1].runs || 0) && !isSuperOver) {
        var tiedNames = sorted.filter(function(p) { return (p.runs || 0) === (sorted[0].runs || 0); }).map(function(p) { return p.name; }).join(' vs ');
        document.getElementById('superOverModalTitle').textContent = 'FFA LEADERS TIED!';
        document.getElementById('superOverModalSub').textContent = tiedNames + ' tied at ' + sorted[0].runs + ' runs! Play 1-Over Super Over Shootout!';
        document.getElementById('superOverModal').classList.add('open');
        return;
    }

    matchActive = false;
    if (voiceScoringActive) stopVoiceScoringCleanly();
    if (activePausedMatchId) { pausedMatches = pausedMatches.filter(function(x) { return x.id !== activePausedMatchId; }); activePausedMatchId = null; }
    clearActiveMatchAutoSave();
    var winner = sorted[0] ? sorted[0].name + (isSuperOver ? ' Won FFA Super Over' : ' Won (Solo FFA)') : 'Completed';
    var ffaRecId = 'm_' + Date.now();
    var ffaOwnerUid = getCurrentMatchOwnerUid();
    var rec = { id: ffaRecId, matchId: ffaRecId, ownerUid: ffaOwnerUid, date: new Date().toLocaleDateString(), finishedAt: Date.now(), mode: 'ffa', privacy: liveBroadcastPrivacy, maxOvers: maxOvers, teamA: 'Solo Free-For-All', teamB: sorted.length + ' Players', inn1Score: 'Top: ' + (sorted[0] ? sorted[0].runs : 0) + ' runs', inn2Score: '', winner: winner, ffaData: JSON.parse(JSON.stringify(sorted)) };
    rec.mvp = computeMatchMVP(rec);
    matchHistory.unshift(rec); totalAllTimeMatches++;
    applyMatchCareerDelta(rec, 1);
    rec = sanitizeMatchRecordForStorage(rec);
    matchHistory[0] = rec;
    var finishedFfaRoom = hostRoomCode;
    var finishedFfaPrivacy = liveBroadcastPrivacy;
    finalizePublicBroadcastMatch(rec, finishedFfaPrivacy, finishedFfaRoom);
    saveAll(); playSFX('win'); triggerImpactEffect('win');
    speakCommentary(pickRandomCommentary('finish'));
    document.getElementById('ffaPodiumDisplay').innerHTML = sorted.slice(0, 3).map(function(p, i) { return '<div class="stat-pill" style="margin-bottom:4px"><b>#' + (i + 1) + ' ' + p.name + '</b> — ' + p.runs + ' (' + p.balls + ')</div>'; }).join('');
    document.getElementById('ffaFullRankingTable').innerHTML = sorted.map(function(p, i) { return '<div style="display:flex;justify-content:space-between;padding:6px;border-bottom:1px solid var(--border);font-size:11px"><span>#' + (i + 1) + ' ' + p.name + '</span><b>' + p.runs + ' runs (' + p.wicketsTaken + ' wkts)</b></div>'; }).join('');
    document.getElementById('ffaPodiumModal').classList.add('open');
    showPage('home');
}
function closeFFAPodium() { document.getElementById('ffaPodiumModal').classList.remove('open'); }

function matchPlayerIdentity(entry, pl) {
    if (!entry || !pl) return false;
    if (entry.id && pl.id && entry.id === pl.id) return true;
    var n1 = (entry.name || '').trim().toLowerCase();
    var n2 = (pl.name || '').trim().toLowerCase();
    return Boolean(n1 && n2 && n1 === n2);
}

function recalculatePlayerDerivedRecords(pl) {
    if (!pl || !pl.career) return;
    var bestScore = 0, curStreak = 0, maxStreak = 0, hasSixBlitz = false;
    var formItems = [];
    var chrono = matchHistory.slice().reverse();
    chrono.forEach(function(m) {
        var bEntry = null;
        if (m.mode === 'ffa' && m.ffaData) {
            bEntry = m.ffaData.find(function(x) { return matchPlayerIdentity(x, pl); });
        } else {
            if (m.inn1Data && m.inn1Data.batting) bEntry = m.inn1Data.batting.find(function(x) { return matchPlayerIdentity(x, pl); });
            if (!bEntry && m.inn2Data && m.inn2Data.batting) bEntry = m.inn2Data.batting.find(function(x) { return matchPlayerIdentity(x, pl); });
        }
        if (bEntry) {
            var r = bEntry.runs || 0;
            if (r > bestScore) bestScore = r;
            if ((bEntry.sixes || 0) >= 6) hasSixBlitz = true;
            formItems.push(r + '(' + (bEntry.balls || 0) + ')');
            var pLow = (pl.name || '').trim().toLowerCase();
            var wLow = (m.winner || '').toLowerCase();
            if (pLow && wLow.includes(pLow)) {
                curStreak++;
                if (curStreak > maxStreak) maxStreak = curStreak;
            } else {
                curStreak = 0;
            }
        }
    });
    pl.career.best = bestScore;
    pl.career.streak = curStreak;
    pl.career.maxStreak = maxStreak;
    pl.career.sixBlitz = hasSixBlitz;
    pl.career.form = formItems.slice(-10);
}

function applyMatchCareerDelta(rec, sign) {
    players.forEach(function(pl) {
        var foundBat = null, foundBowl = null;
        if (rec.mode === 'ffa' && rec.ffaData) {
            var ffaPl = rec.ffaData.find(function(x) { return matchPlayerIdentity(x, pl); });
            if (ffaPl) { foundBat = ffaPl; foundBowl = ffaPl; }
        } else {
            if (rec.inn1Data) {
                foundBat = (rec.inn1Data.batting || []).find(function(x) { return matchPlayerIdentity(x, pl); }) || foundBat;
                foundBowl = (rec.inn1Data.bowling || []).find(function(x) { return matchPlayerIdentity(x, pl); }) || foundBowl;
            }
            if (rec.inn2Data) {
                foundBat = (rec.inn2Data.batting || []).find(function(x) { return matchPlayerIdentity(x, pl); }) || foundBat;
                foundBowl = (rec.inn2Data.bowling || []).find(function(x) { return matchPlayerIdentity(x, pl); }) || foundBowl;
            }
        }
        if (foundBat || foundBowl) {
            pl.career.matches = Math.max(0, (pl.career.matches || 0) + (1 * sign));
            if (foundBat) {
                pl.career.runs = Math.max(0, (pl.career.runs || 0) + ((foundBat.runs || 0) * sign));
                pl.career.balls = Math.max(0, (pl.career.balls || 0) + ((foundBat.balls || 0) * sign));
                pl.career.fours = Math.max(0, (pl.career.fours || 0) + ((foundBat.fours || 0) * sign));
                pl.career.sixes = Math.max(0, (pl.career.sixes || 0) + ((foundBat.sixes || 0) * sign));
                if ((foundBat.runs || 0) >= 50 && (foundBat.runs || 0) < 100) pl.career.fifties = Math.max(0, (pl.career.fifties || 0) + (1 * sign));
                if ((foundBat.runs || 0) >= 100) pl.career.hundreds = Math.max(0, (pl.career.hundreds || 0) + (1 * sign));
                if (sign > 0 && (foundBat.runs || 0) > (pl.career.best || 0)) pl.career.best = foundBat.runs;
                if (sign > 0 && (foundBat.sixes || 0) >= 6) pl.career.sixBlitz = true;
                if (!pl.career.form) pl.career.form = [];
                if (sign > 0) pl.career.form.push((foundBat.runs || 0) + '(' + (foundBat.balls || 0) + ')');
            }
            if (foundBowl) {
                pl.career.wickets = Math.max(0, (pl.career.wickets || 0) + ((foundBowl.wicketsTaken || 0) * sign));
                pl.career.ballsBowled = Math.max(0, (pl.career.ballsBowled || 0) + ((foundBowl.ballsBowled || 0) * sign));
                pl.career.runsConceded = Math.max(0, (pl.career.runsConceded || 0) + ((foundBowl.runsConceded || 0) * sign));
                if ((foundBowl.wicketsTaken || 0) >= 5) pl.career.fiveWicketHauls = Math.max(0, (pl.career.fiveWicketHauls || 0) + (1 * sign));
            }
            var pLow = (pl.name || '').trim().toLowerCase();
            var wLow = (rec.winner || '').toLowerCase();
            var isTeamAPlayer = rec.inn1Data && (rec.inn1Data.batting || []).some(function(x) { return matchPlayerIdentity(x, pl); });
            var isTeamBPlayer = rec.inn2Data && (rec.inn2Data.batting || []).some(function(x) { return matchPlayerIdentity(x, pl); });
            var wonMatch = (pLow && wLow.includes(pLow)) ||
                (isTeamAPlayer && rec.teamA && wLow.includes(rec.teamA.toLowerCase())) ||
                (isTeamBPlayer && rec.teamB && wLow.includes(rec.teamB.toLowerCase()));

            if (wonMatch) {
                pl.career.wins = Math.max(0, (pl.career.wins || 0) + (1 * sign));
                if (sign > 0) {
                    pl.career.streak = (pl.career.streak || 0) + 1;
                    if (pl.career.streak > (pl.career.maxStreak || 0)) pl.career.maxStreak = pl.career.streak;
                }
            } else if (sign > 0) {
                pl.career.streak = 0;
            }
            if (sign < 0) {
                recalculatePlayerDerivedRecords(pl);
            }
            checkAndAwardBadges(pl);
        }
    });
}

/* ================== LIVE UI, SPRING ANIMATIONS, AI WIN PREDICTOR (v18 ACCURATE) & CHARTS ================== */
var lastLiveWinProb = { probA: 50, probB: 50, labelA: 'TEAM A', labelB: 'TEAM B' };

function computeAccurateWinProbability(totalRuns, legalBalls) {
    if (matchMode === 'ffa') {
        var sortedFfa = (ffaPlayers || []).slice().sort(function(a, b) { return (b.runs || 0) - (a.runs || 0); });
        if (sortedFfa.length >= 2) {
            var r1 = sortedFfa[0].runs || 0, r2 = sortedFfa[1].runs || 0;
            var diff = r1 - r2;
            var p1 = Math.min(92, Math.max(50, Math.round(50 + diff * 2.4)));
            return { probA: p1, probB: 100 - p1, labelA: sortedFfa[0].name, labelB: sortedFfa[1].name };
        }
        return { probA: 50, probB: 50, labelA: 'LEADER', labelB: 'CHASER' };
    }

    var totalMatchBalls = isSuperOver ? 6 : (maxOvers === 999 ? 60 : Math.max(6, maxOvers * 6));
    var maxWkts = isSuperOver
        ? Math.min(2, Math.max(1, battingTeam.length))
        : ((battingTeam.length === 1) ? 1 : (teamWicketRule === 'standard' ? Math.max(1, battingTeam.length - 1) : Math.max(1, battingTeam.length)));
    var wktsLeft = Math.max(0, maxWkts - wicketsDown);
    var wktsLeftRatio = maxWkts > 0 ? (wktsLeft / maxWkts) : 0;

    var parRPO = isSuperOver ? 11.5 : (maxOvers <= 2 ? 11.0 : (maxOvers <= 5 ? 9.5 : (maxOvers <= 10 ? 8.5 : 7.8)));
    var probA = 50, probB = 50;

    if (!isSecondInnings) {
        if (legalBalls === 0 && wicketsDown === 0) {
            probA = 50; probB = 50;
        } else {
            var crr = legalBalls > 0 ? ((totalRuns / legalBalls) * 6) : parRPO;
            var progress = Math.min(1, Math.max(0.18, legalBalls / Math.max(6, totalMatchBalls * 0.65)));
            var wktLostPenalty = (1 - wktsLeftRatio) * (matchMode === '1v1' ? 1.8 : 2.3);
            var rateAdvantage = (crr - parRPO) * 0.24;
            var z1 = (rateAdvantage - wktLostPenalty * 0.65 + (wktsLeftRatio - 0.5) * 0.55) * (0.6 + 0.7 * progress);
            if (wicketsDown >= maxWkts) {
                var parTotal = (parRPO / 6) * totalMatchBalls;
                z1 = (totalRuns - parTotal) / Math.max(6, parTotal * 0.28);
            }
            probA = Math.min(91, Math.max(9, Math.round(100 / (1 + Math.exp(-z1)))));
            probB = 100 - probA;
        }
    } else {
        var needed = Math.max(0, targetToWin - totalRuns);
        var remBalls = Math.max(0, totalMatchBalls - legalBalls);
        if (needed <= 0) {
            probB = 100; probA = 0;
        } else if (remBalls <= 0 || wicketsDown >= maxWkts) {
            probA = 100; probB = 0;
        } else if (needed > remBalls * 6 + 6) {
            probB = 2; probA = 98;
        } else {
            var rrr = (needed / remBalls) * 6;
            var crr2 = legalBalls > 0 ? ((totalRuns / legalBalls) * 6) : parRPO;
            var chaseProgress = Math.min(1, legalBalls / Math.max(6, totalMatchBalls));
            var pressureMult = 1 + chaseProgress * 0.65;
            var rrrMargin = (parRPO - rrr) * 0.28 * pressureMult;
            var momentum = (crr2 - rrr) * 0.14 * chaseProgress;
            var wktResource = (wktsLeftRatio - 0.45) * 1.65;
            var tailPenalty = (wktsLeft === 1 && needed > 6) ? -0.65 : 0;
            var z2 = rrrMargin + momentum + wktResource + tailPenalty;
            probB = Math.min(97, Math.max(3, Math.round(100 / (1 + Math.exp(-z2)))));
            probA = 100 - probB;
        }
    }
    return { probA: probA, probB: probB, labelA: teamAName || 'TEAM A', labelB: teamBName || 'TEAM B' };
}

function updateLiveWinPredictor(totalRuns, legalBalls) {
    var box = document.getElementById('winPredictorBox');
    if (!box) return;
    box.style.display = 'block';

    var res = computeAccurateWinProbability(totalRuns, legalBalls);
    lastLiveWinProb = res;

    var colA = getActiveSideAccentColor('A');
    var colB = getActiveSideAccentColor('B');
    var lblA = document.getElementById('winPredTeamA'), lblB = document.getElementById('winPredTeamB');
    var barA = document.getElementById('winPredBarA'), barB = document.getElementById('winPredBarB');
    if (lblA) { lblA.textContent = res.labelA.toUpperCase() + ' ' + res.probA + '%'; lblA.style.color = colA; }
    if (lblB) { lblB.textContent = res.labelB.toUpperCase() + ' ' + res.probB + '%'; lblB.style.color = colB; }
    if (barA) { barA.style.width = res.probA + '%'; barA.style.background = colA; }
    if (barB) { barB.style.width = res.probB + '%'; barB.style.background = colB; }
}

function updateMatchUI() {
    var totalRuns = getTotalRuns(), legalBalls = getLegalBallsCount(), oversStr = formatOvers(legalBalls);
    document.getElementById('liveBattingTeamLabel').textContent = matchMode === 'ffa' ? (battingTeam[cur] ? battingTeam[cur].name + ' (SOLO)' : 'FFA') : (isSecondInnings ? teamBName : teamAName);
    
    syncLiveJumbotronTeamGlow();
    var projEl = document.getElementById('projectedText');
    var nextScoreStr = totalRuns + '/' + wicketsDown;
    if (projEl.textContent !== nextScoreStr) {
        projEl.textContent = nextScoreStr;
        triggerNumberRollAnim(projEl);
    }

    document.getElementById('overText').textContent = oversStr;
    document.getElementById('maxOverText').textContent = maxOvers === 999 ? '∞' : maxOvers;
    var wktBadge = document.getElementById('wicketsOrTurnBadge');
    if (matchMode === 'ffa' && wktBadge) {
        var ffaOutCnt = ffaPlayers.filter(function(p) { return p.out; }).length;
        wktBadge.innerHTML = 'PLAYERS OUT: <b id="wicketText" style="color:#ff2d55">' + ffaOutCnt + '/' + ffaPlayers.length + '</b>';
    } else if (wktBadge) {
        wktBadge.innerHTML = 'WICKETS: <b id="wicketText" style="color:#ff2d55">' + wicketsDown + '</b>';
    }
    document.getElementById('extrasCounterBadge').textContent = 'EXTRAS: ' + (widesCount + noBallsCount) + ' (WD:' + widesCount + ' | NB:' + noBallsCount + ')';
    document.getElementById('freeHitBadge').style.display = isFreeHit ? 'inline-block' : 'none';

    var crr = legalBalls > 0 ? ((totalRuns / legalBalls) * 6).toFixed(2) : '0.00';
    document.getElementById('rrText').textContent = 'CRR: ' + crr;

    var infoBox = document.getElementById('inningsInfo');
    if (isSecondInnings && matchMode !== 'ffa') {
        var needed = Math.max(0, targetToWin - totalRuns), remBalls = Math.max(0, (maxOvers * 6) - legalBalls);
        document.getElementById('rrLabel').textContent = 'RRR';
        document.getElementById('reqRRText').textContent = remBalls > 0 ? ((needed / remBalls) * 6).toFixed(2) : '0.00';
        infoBox.style.display = 'block';
        infoBox.textContent = '🎯 TARGET: ' + targetToWin + ' • Need ' + needed + ' in ' + remBalls + ' balls';
        renderLiveChaseEquationBox(needed, remBalls);
    } else {
        document.getElementById('rrLabel').textContent = 'PROJ';
        document.getElementById('reqRRText').textContent = maxOvers !== 999 ? Math.round((legalBalls > 0 ? (totalRuns / legalBalls) * 6 : 6) * maxOvers) : totalRuns;
        infoBox.style.display = 'none';
        var eqBox = document.getElementById('liveChaseEquationBox');
        if (eqBox) eqBox.style.display = 'none';
    }
    renderLiveMilestoneCountdown();
    renderDesktopLiveMiniScorecard();
    var retBtn = document.getElementById('retireBatterBtn');
    if (retBtn) retBtn.style.display = (matchMode === 'team') ? 'inline-flex' : 'none';

    updateLiveWinPredictor(totalRuns, legalBalls);

    var b1 = battingTeam[cur];
    if (b1) {
        var b1Col = getReadableThemeColor(b1.theme || '#f5c542');
        document.getElementById('batterName').textContent = b1.name + ' *';
        document.getElementById('batterName').style.color = b1Col;
        var b1Sr = b1.balls > 0 ? ((b1.runs / b1.balls) * 100).toFixed(1) : '0.0';
        document.getElementById('batterStats').textContent = b1.runs + ' (' + b1.balls + ' balls)';
        var srPill = document.getElementById('strikerSrPill');
        if (srPill && srPill.textContent !== ('SR ' + b1Sr)) { srPill.textContent = 'SR ' + b1Sr; triggerNumberRollAnim(srPill); }
        var bndPill = document.getElementById('strikerBoundaryPill');
        if (bndPill) bndPill.textContent = '4s:' + b1.fours + ' • 6s:' + b1.sixes;
        var av1 = document.getElementById('photoAvatar');
        av1.style.borderColor = b1Col;
        av1.innerHTML = b1.avatar ? '<img src="' + b1.avatar + '" style="width:100%;height:100%;object-fit:cover;border-radius:50%">' : b1.name.substring(0, 2).toUpperCase();
    }

    var nsRow = document.getElementById('nonStrikerRow'), lastManBadge = document.getElementById('lastManBadge');
    if (nonStriker !== -1 && battingTeam[nonStriker]) {
        var b2 = battingTeam[nonStriker];
        nsRow.style.display = 'flex'; lastManBadge.style.display = 'none';
        document.getElementById('nsName').textContent = b2.name;
        var b2Sr = b2.balls > 0 ? ((b2.runs / b2.balls) * 100).toFixed(0) : '0';
        document.getElementById('nsStats').textContent = b2.runs + ' (' + b2.balls + ' balls)';
        var nsSrPill = document.getElementById('nsSrPill');
        if (nsSrPill) nsSrPill.textContent = 'SR ' + b2Sr;
        document.getElementById('photoAvatarNS').innerHTML = b2.avatar ? '<img src="' + b2.avatar + '" style="width:100%;height:100%;object-fit:cover;border-radius:50%">' : b2.name.substring(0, 2).toUpperCase();
    } else {
        nsRow.style.display = 'none'; lastManBadge.style.display = 'inline-block';
    }

    document.getElementById('partnershipBadge').textContent = 'Stand: ' + partnershipRuns + '(' + partnershipBalls + ')';
    var bw = bowlingTeam[curBowler];
    if (bw) {
        var bwCol = getReadableThemeColor(bw.theme || '#4285f4');
        document.getElementById('bowlerName').textContent = bw.name;
        document.getElementById('bowlerName').style.color = bwCol;
        var bwEcon = bw.ballsBowled > 0 ? ((bw.runsConceded / bw.ballsBowled) * 6).toFixed(2) : '0.00';
        var bwOvStr = formatOvers(bw.ballsBowled);
        document.getElementById('bowlerStats').textContent = bw.wicketsTaken + '-' + bw.runsConceded + ' (' + bwOvStr + ' ov)';
        var econPill = document.getElementById('bowlerEconPill');
        if (econPill) econPill.textContent = 'ECON ' + bwEcon;
        var ovPill = document.getElementById('bowlerOversPill');
        if (ovPill) ovPill.textContent = bwOvStr + ' OV';
        var avBw = document.getElementById('bowlerAvatar');
        avBw.style.borderColor = bwCol;
        avBw.innerHTML = bw.avatar ? '<img src="' + bw.avatar + '" style="width:100%;height:100%;object-fit:cover;border-radius:50%">' : bw.name.substring(0, 2).toUpperCase();
    }

    document.getElementById('currentOverDots').innerHTML = currOver.map(function(d, idx) {
        var dotCls = 'over-ball-dot ';
        if (d === 'W') dotCls += 'dot-wkt';
        else if (d === '6') dotCls += 'dot-six';
        else if (d === '4') dotCls += 'dot-four';
        else if (d === 'WD' || d === 'NB') dotCls += 'dot-extra';
        else dotCls += 'dot-run';
        if (idx === currOver.length - 1) dotCls += ' ball-dot-pop';
        return '<span class="' + dotCls + '">' + d + '</span>';
    }).join('');
    renderRecentOversHeatStrip();
    renderBallTimelineFeed();
}

function openLiveGraphsModal() {
    document.getElementById('liveGraphsModal').classList.add('open');
    var curOversArr = overByOver.slice(), curWktsArr = overWickets.slice();
    if (currOver.length > 0) { curOversArr.push(overRuns); curWktsArr.push(overWktsCount); }
    var inn1Overs = (isSecondInnings && innings1 && innings1.overByOver) ? innings1.overByOver : curOversArr;
    var inn2Overs = isSecondInnings ? curOversArr : [];

    // Populate Run Rate & Worm Insights Strip
    var insightsBox = document.getElementById('liveGraphInsightsGrid');
    if (insightsBox) {
        var totalRuns = getTotalRuns(), legalBalls = getLegalBallsCount();
        var crr = legalBalls > 0 ? ((totalRuns / legalBalls) * 6).toFixed(2) : '0.00';
        var projOrReq = isSecondInnings
            ? ('Need ' + Math.max(0, targetToWin - totalRuns) + ' off ' + Math.max(0, (maxOvers * 6) - legalBalls) + 'b')
            : ('Proj: ' + (maxOvers !== 999 ? Math.round((legalBalls > 0 ? (totalRuns / legalBalls) * 6 : 6) * maxOvers) : totalRuns));
        var bestOvRuns = curOversArr.length ? Math.max.apply(null, curOversArr) : 0;
        var bestOvIdx = curOversArr.length ? (curOversArr.indexOf(bestOvRuns) + 1) : 1;
        var bndRuns = 0;
        allBalls.forEach(function(b) { if (b.runs === 4 || b.runs === 6) bndRuns += b.runs; });
        var bndPct = totalRuns > 0 ? Math.round((bndRuns / totalRuns) * 100) : 0;

        insightsBox.innerHTML =
            '<div class="stat-pill"><div style="font-size:7px;color:var(--muted);font-weight:900">⚡ RUN RATE</div><div style="font-size:12px;font-weight:900;color:var(--gold);margin-top:2px">' + crr + ' CRR</div><div style="font-size:7.5px;color:var(--muted)">' + projOrReq + '</div></div>' +
            '<div class="stat-pill"><div style="font-size:7px;color:var(--muted);font-weight:900">🔥 PEAK OVER</div><div style="font-size:12px;font-weight:900;color:var(--cyan);margin-top:2px">Over ' + bestOvIdx + ' (' + bestOvRuns + 'R)</div><div style="font-size:7.5px;color:var(--muted)">Stand: ' + partnershipRuns + '(' + partnershipBalls + ')</div></div>' +
            '<div class="stat-pill"><div style="font-size:7px;color:var(--muted);font-weight:900">💥 BOUNDARY %</div><div style="font-size:12px;font-weight:900;color:var(--emerald);margin-top:2px">' + bndPct + '%</div><div style="font-size:7.5px;color:var(--muted)">' + bndRuns + ' of ' + totalRuns + ' runs</div></div>' +
            '<div class="stat-pill"><div style="font-size:7px;color:var(--muted);font-weight:900">🎯 WICKETS</div><div style="font-size:12px;font-weight:900;color:var(--red);margin-top:2px">' + wicketsDown + ' Lost</div><div style="font-size:7.5px;color:var(--muted)">Extras: ' + (widesCount + noBallsCount) + '</div></div>';
    }

    var wormCanvas = document.getElementById('liveWormCanvas');
    if (wormCanvas) {
        var ctx = wormCanvas.getContext('2d'), W = wormCanvas.width, H = wormCanvas.height;
        ctx.clearRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1;
        for (var g = 1; g <= 3; g++) { var gy = (H / 4) * g; ctx.beginPath(); ctx.moveTo(28, gy); ctx.lineTo(W - 10, gy); ctx.stroke(); }
        var maxLen = Math.max(inn1Overs.length, inn2Overs.length, 5);
        var sum1 = inn1Overs.reduce(function(a, b) { return a + b; }, 0), sum2 = inn2Overs.reduce(function(a, b) { return a + b; }, 0);
        var maxY = Math.max(sum1, sum2, 20);
        function drawWormLine(arr, wktArr, color) {
            if (!arr.length) return;
            ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(28, H - 18);
            var cum = 0, pts = [];
            arr.forEach(function(r, idx) {
                cum += r;
                var x = 28 + ((idx + 1) / maxLen) * (W - 42), y = (H - 18) - (cum / maxY) * (H - 36);
                ctx.lineTo(x, y); pts.push({ x: x, y: y, wkts: wktArr ? wktArr[idx] : 0 });
            });
            ctx.stroke();
            pts.forEach(function(pt) { ctx.fillStyle = pt.wkts > 0 ? '#ff2d55' : color; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.wkts > 0 ? 5 : 3.5, 0, Math.PI * 2); ctx.fill(); });
        }
        drawWormLine(inn1Overs, isSecondInnings && innings1 ? innings1.overWickets : curWktsArr, '#f5c542');
        if (isSecondInnings) drawWormLine(inn2Overs, curWktsArr, '#0a84ff');
        ctx.fillStyle = '#aaa'; ctx.font = 'bold 9px Outfit, sans-serif';
        ctx.fillText(maxY + 'R', 2, 16); ctx.fillText('0R', 6, H - 14);
    }

    var barCanvas = document.getElementById('liveRunBarCanvas');
    if (barCanvas) {
        var bctx = barCanvas.getContext('2d'), BW = barCanvas.width, BH = barCanvas.height;
        bctx.clearRect(0, 0, BW, BH);
        var activeBars = curOversArr.length ? curOversArr : [0];
        var maxBarRun = Math.max.apply(null, activeBars.concat([12]));
        var barStep = (BW - 36) / Math.max(activeBars.length, 6), barW = Math.min(24, barStep * 0.65);
        activeBars.forEach(function(r, i) {
            var bh = (r / maxBarRun) * (BH - 34), bx = 24 + i * barStep + 4, by = (BH - 18) - bh;
            bctx.fillStyle = r >= 12 ? '#f5c542' : '#0a84ff'; bctx.fillRect(bx, by, barW, Math.max(2, bh));
            bctx.fillStyle = '#fff'; bctx.font = 'bold 9px Outfit, sans-serif'; bctx.fillText(String(r), bx + 2, by - 4);
            bctx.fillStyle = '#888'; bctx.fillText('O' + (i + 1), bx + 2, BH - 5);
        });
    }
}
function closeLiveGraphsModal() { document.getElementById('liveGraphsModal').classList.remove('open'); }

function setHighlightFilter(f) {
    highlightFilter = f;
    ['all', 'boundaries', 'wickets'].forEach(function(k) { var btn = document.getElementById('hlBtn_' + k); if (btn) btn.classList.toggle('active', k === f); });
    renderBallTimelineFeed();
}

function renderBallTimelineFeed() {
    var feed = document.getElementById('liveCommentaryFeed');
    if (!feed) return;
    var combinedBalls = (isSecondInnings && innings1 && innings1.allBalls) ? innings1.allBalls.concat(allBalls) : allBalls;
    var filtered = combinedBalls.slice().reverse().filter(function(b) {
        if (highlightFilter === 'boundaries') return b.runs === 4 || b.runs === 6;
        if (highlightFilter === 'wickets') return b.wicket;
        return true;
    });
    feed.innerHTML = filtered.slice(0, 25).map(function(b) {
        return '<div style="padding:5px 8px;background:var(--pill-bg);border-radius:8px;display:flex;justify-content:space-between"><span><b>' + b.over + '</b> ' + b.bowler + ' to ' + b.batter + '</span><b style="color:' + (b.wicket ? '#ff2d55' : (b.runs >= 4 ? 'var(--gold)' : '#fff')) + '">' + b.label + '</b></div>';
    }).join('');
}

/* ================== PAUSE / RESUME (24H EXPIRY) & ABORT ================== */
function saveLiveState() {
    if (!matchActive) return;
    var stateObj = buildActiveMatchSnapshot();
    stateObj.id = activePausedMatchId || ('pm_' + Date.now());
    var idx = pausedMatches.findIndex(function(m) { return m.id === stateObj.id; });
    if (idx >= 0) pausedMatches[idx] = stateObj;
    else pausedMatches.unshift(stateObj);
    activePausedMatchId = stateObj.id;
    saveAll(true);
}

function pauseAndExitToHome() {
    if (voiceScoringActive) stopVoiceScoringCleanly();
    saveLiveState();
    clearActiveMatchAutoSave();
    if (liveBroadcastPrivacy !== 'offline') pushLiveRoomUpdate(true);
    matchActive = false;
    showToast('⏸️ Match Paused! (Auto-clears after 24h)');
    showPage('home');
}

function resumePausedMatch(id) {
    var m = pausedMatches.find(function(x) { return x.id === id; });
    if (!m) return;
    pausedMatches = pausedMatches.filter(function(x) { return x.id !== id; });
    saveAll(true);
    hydrateMatchStateFromSnapshot(m);
    autoSaveBallByBallState();
    showToast('▶️ Match Resumed!');
}

function deletePausedMatch(id) {
    var m = pausedMatches.find(function(x) { return x.id === id; });
    if (m && database && m.hostRoomCode) {
        try { database.ref('live_rooms/' + m.hostRoomCode).remove(); } catch (e) {}
    }
    pausedMatches = pausedMatches.filter(function(x) { return x.id !== id; });
    saveAll(true); renderPausedMatches(); refreshPublicHubFeed();
}

function renderPausedMatches() {
    cleanupExpiredPausedMatches();
    var box = document.getElementById('pausedMatchesContainer');
    if (!box) return;
    if (!pausedMatches.length) { box.innerHTML = ''; return; }
    box.innerHTML = pausedMatches.map(function(m) {
        return '<div style="margin-top:8px;padding:10px;background:rgba(245,197,66,0.12);border:1px solid var(--gold);border-radius:12px;display:flex;justify-content:space-between;align-items:center">' +
            '<div><div style="font-size:10px;font-weight:900;color:var(--gold)">⏸️ PAUSED: ' + m.teamAName + ' vs ' + m.teamBName + '</div><div style="font-size:9px;color:var(--muted)">Saved at ' + m.savedAt + ' (24h auto-expire)</div></div>' +
            '<div style="display:flex;gap:4px"><button class="btn gold" style="padding:6px 10px;font-size:9px" onclick="resumePausedMatch(\'' + m.id + '\')">▶️ RESUME</button>' +
            '<button class="btn red" style="padding:6px 8px;font-size:9px" onclick="deletePausedMatch(\'' + m.id + '\')">✕</button></div></div>';
    }).join('');
}

var matchHistoryVisibleLimit = 4;

function toggleMatchHistoryExpand(expandMore) {
    if (expandMore) matchHistoryVisibleLimit += 8;
    else matchHistoryVisibleLimit = 4;
    renderMatchHistory();
}

function renderMatchHistory() {
    var list = document.getElementById('matchHistoryList'), empty = document.getElementById('noMatches');
    if (!list) return;
    if (!matchHistory.length) {
        list.innerHTML = '';
        if (empty) { empty.style.display = 'block'; empty.textContent = 'No clashes played yet'; }
        return;
    }
    var searchInp = document.getElementById('archiveSearchInput');
    var modeSel = document.getElementById('archiveModeFilter');
    var q = (searchInp ? searchInp.value : '').toLowerCase().trim();
    var modeF = modeSel ? modeSel.value : 'all';

    var filtered = matchHistory.map(function(m, idx) { return { m: m, idx: idx }; }).filter(function(item) {
        var m = item.m;
        var okMode = (modeF === 'all') || ((m.mode || '1v1') === modeF);
        var okQ = !q || (m.teamA || '').toLowerCase().includes(q) || (m.teamB || '').toLowerCase().includes(q) || (m.winner || '').toLowerCase().includes(q) || (m.mvp && (m.mvp.name || '').toLowerCase().includes(q));
        return okMode && okQ;
    });

    if (!filtered.length) {
        list.innerHTML = '';
        if (empty) { empty.style.display = 'block'; empty.textContent = 'No matching clashes found'; }
        return;
    }
    if (empty) empty.style.display = 'none';

    var showAll = Boolean(q);
    var visibleItems = showAll ? filtered : filtered.slice(0, matchHistoryVisibleLimit);
    var remaining = filtered.length - visibleItems.length;

    var cardsHtml = visibleItems.map(function(item) {
        var m = item.m, idx = item.idx;
        var mvp = m.mvp || computeMatchMVP(m);
        return '<div style="margin-top:8px;padding:10px;background:var(--pill-bg);border-radius:14px;border:1px solid var(--border)">' +
            '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:11px">' + m.teamA + ' vs ' + m.teamB + '</b><span style="font-size:8px;color:var(--muted)">' + m.date + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:3px"><span style="font-size:10px;color:var(--gold);font-weight:900">🏆 ' + m.winner + '</span><span class="badge dark" style="font-size:8px;color:var(--cyan)">🏅 MVP: ' + mvp.name + '</span></div>' +
            '<div style="font-size:9px;color:var(--muted);margin-top:2px">' + m.inn1Score + (m.inn2Score ? ' • ' + m.inn2Score : '') + '</div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:5px;margin-top:6px">' +
            '<button class="btn light" style="padding:5px 6px;font-size:8px" onclick="openScorecardModal(' + idx + ')">📋 CARD</button>' +
            '<button class="btn gold" style="padding:5px 6px;font-size:8px" onclick="openCertificateModal(' + idx + ')">📸 POSTER</button>' +
            '<button class="btn dark" style="padding:5px 6px;font-size:8px;border-color:var(--emerald);color:var(--emerald)" onclick="triggerQuickRematch(' + idx + ')">🔄 REMATCH</button>' +
            '<button class="btn red" style="padding:5px 7px;font-size:8px" onclick="deleteSingleMatchFromHistory(' + idx + ')">🗑️</button></div></div>';
    }).join('');

    var expandBtnHtml = '';
    if (!showAll && remaining > 0) {
        expandBtnHtml = '<button type="button" class="list-expand-arrow-btn" onclick="toggleMatchHistoryExpand(true)"><span>SHOW MORE MATCHES (+' + remaining + ')</span><span class="list-expand-arrow-ico">⌄</span></button>';
    } else if (!showAll && filtered.length > 4 && matchHistoryVisibleLimit > 4) {
        expandBtnHtml = '<button type="button" class="list-expand-arrow-btn" onclick="toggleMatchHistoryExpand(false)"><span>SHOW LESS</span><span class="list-expand-arrow-ico">⌃</span></button>';
    }

    list.innerHTML = cardsHtml + expandBtnHtml;
}

function clearHistory() {
    if (!matchHistory.length) return showToast('⚠️ Archive is already empty');
    openCustomConfirm('🧹', 'CLEAR ARCHIVE LIST?', 'Clear match archive list? Your Total Clashes count, Player Career Stats & 113 Badges will stay 100% safe!', 'CLEAR LIST', function() {
        matchHistory = [];
        saveAll(); renderMatchHistory(); refreshHomeUI();
        showToast('🧹 Archive cleared (All stats & Total Clashes preserved!)');
    });
}

function getCurrentMatchOwnerUid() {
    if (currentGmailUser) return 'user_' + currentGmailUser.toLowerCase().replace(/[.@#$\[\]]/g, '_');
    if (auth && auth.currentUser && auth.currentUser.uid) return 'auth_' + auth.currentUser.uid;
    var dUid = localStorage.getItem('cc_device_uid');
    if (!dUid) {
        dUid = 'dev_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now().toString(36);
        localStorage.setItem('cc_device_uid', dUid);
    }
    return dUid;
}

function removeMatchFromPublicHubHistory(rec) {
    if (!database || !rec) return;
    var myUid = getCurrentMatchOwnerUid();
    database.ref('public_finished_matches').once('value', function(snap) {
        var val = snap.val();
        if (!val) return;
        Object.keys(val).forEach(function(k) {
            var item = val[k];
            if (!item) return;
            var sameId = Boolean(rec.id && (item.id === rec.id || item.matchId === rec.id));
            var sameOwnerAndMatch = Boolean(
                item.ownerUid && myUid && item.ownerUid === myUid &&
                item.teamA === rec.teamA && item.teamB === rec.teamB &&
                (item.finishedAt && rec.finishedAt ? item.finishedAt === rec.finishedAt : item.inn1Score === rec.inn1Score)
            );
            var sameExactFallback = Boolean(
                !item.ownerUid &&
                item.teamA === rec.teamA && item.teamB === rec.teamB &&
                item.inn1Score === rec.inn1Score && item.winner === rec.winner
            );
            if (sameId || sameOwnerAndMatch || sameExactFallback) {
                try { database.ref('public_finished_matches/' + k).remove(); } catch (e) {}
            }
        });
        setTimeout(function() { refreshPublicHubFeed(); }, 250);
    });
}

function deleteSingleMatchFromHistory(idx) {
    var m = matchHistory[idx];
    if (!m) return;
    openCustomConfirm('🗑️', 'DELETE MATCH?', 'Delete "' + m.teamA + ' vs ' + m.teamB + '" and deduct its stats from career records?', 'DELETE', function() {
        var removedRec = matchHistory.splice(idx, 1)[0];
        applyMatchCareerDelta(removedRec, -1);
        totalAllTimeMatches = Math.max(0, totalAllTimeMatches - 1);
        removeMatchFromPublicHubHistory(removedRec);
        saveAll(); renderMatchHistory(); renderProfiles(); refreshHomeUI();
        showToast('🗑️ Match deleted & removed from Live Hub');
    });
}

function openScorecardModal(idx) { var m = matchHistory[idx]; if (m) renderScorecardModalFromRecord(m); }

var activeScorecardRecordRef = null;
var activeScorecardLocalIdx = -1;
var activeAuditInningsKey = 'inn2';

function computeBatterVsBowlerMatrix(inn, batterName) {
    var balls = (inn && Array.isArray(inn.allBalls)) ? inn.allBalls : [];
    var map = {};
    balls.forEach(function(b) {
        if (!b || b.batter !== batterName) return;
        var bw = b.bowler || 'Bowler';
        if (!map[bw]) map[bw] = { bowler: bw, runs: 0, balls: 0, dots: 0, fours: 0, sixes: 0, out: false };
        if (b.legal) {
            map[bw].balls++;
            var r = parseInt(b.runs, 10) || 0;
            map[bw].runs += r;
            if (r === 0 && !b.wicket) map[bw].dots++;
            if (r === 4) map[bw].fours++;
            if (r === 6) map[bw].sixes++;
        }
        if (b.wicket) map[bw].out = true;
    });
    return Object.keys(map).map(function(k) { return map[k]; });
}

function toggleBatterMatchupRow(innKey, batterIdx) {
    var row = document.getElementById('matchupRow_' + innKey + '_' + batterIdx);
    if (!row) return;
    var isHidden = (row.style.display === 'none' || !row.style.display);
    row.style.display = isHidden ? 'table-row' : 'none';
}

function computeInningsPartnerships(inn) {
    if (!inn) return [];
    var balls = Array.isArray(inn.allBalls) ? inn.allBalls : [];
    var totalRuns = Math.max(1, inn.runs || 0);
    var list = [];
    if (balls.length > 0) {
        var wktNum = 1, pRuns = 0, pBalls = 0, battersSet = {};
        balls.forEach(function(b) {
            if (b.batter) battersSet[b.batter] = true;
            var r = parseInt(b.runs, 10) || 0;
            if (b.label === 'WD' || b.label === 'NB') pRuns += Math.max(1, r);
            else pRuns += r;
            if (b.legal) pBalls++;
            if (b.wicket) {
                list.push({
                    wicket: wktNum,
                    batters: Object.keys(battersSet).slice(-2).join(' & ') || 'Stand',
                    runs: pRuns,
                    balls: pBalls,
                    pct: Math.min(100, Math.round((pRuns / totalRuns) * 100)),
                    unbroken: false
                });
                wktNum++;
                pRuns = 0; pBalls = 0; battersSet = {};
            }
        });
        if (pBalls > 0 || pRuns > 0) {
            list.push({
                wicket: wktNum,
                batters: Object.keys(battersSet).slice(-2).join(' & ') || 'Stand',
                runs: pRuns,
                balls: pBalls,
                pct: Math.min(100, Math.round((pRuns / totalRuns) * 100)),
                unbroken: true
            });
        }
        return list;
    }
    var fow = Array.isArray(inn.fow) ? inn.fow : [];
    if (fow.length > 0) {
        var prevScore = 0;
        fow.forEach(function(fStr, idx) {
            var mNum = String(fStr).match(/(\d+)/);
            var sc = mNum ? parseInt(mNum[1], 10) : prevScore;
            var stand = Math.max(0, sc - prevScore);
            list.push({ wicket: idx + 1, batters: 'Wicket ' + (idx + 1) + ' Stand', runs: stand, balls: 0, pct: Math.min(100, Math.round((stand / totalRuns) * 100)), unbroken: false });
            prevScore = sc;
        });
        if ((inn.runs || 0) > prevScore) {
            var rem = (inn.runs || 0) - prevScore;
            list.push({ wicket: fow.length + 1, batters: 'Unbroken Stand', runs: rem, balls: 0, pct: Math.min(100, Math.round((rem / totalRuns) * 100)), unbroken: true });
        }
    } else if ((inn.runs || 0) > 0) {
        list.push({ wicket: 1, batters: (inn.batting || []).slice(0, 2).map(function(x) { return x.name; }).join(' & ') || 'Opening Stand', runs: inn.runs || 0, balls: inn.balls || 0, pct: 100, unbroken: true });
    }
    return list;
}

function buildPartnershipsCardHTML(m) {
    if (!m || m.mode === 'ffa') return '';
    var p1 = computeInningsPartnerships(m.inn1Data);
    var p2 = computeInningsPartnerships(m.inn2Data);
    if (!p1.length && !p2.length) return '';

    function renderGroup(title, arr, col) {
        if (!arr.length) return '';
        return '<div style="margin-top:8px"><div style="font-size:8.5px;font-weight:900;color:' + col + ';letter-spacing:0.8px;margin-bottom:4px">' + title.toUpperCase() + '</div>' +
            arr.map(function(st) {
                var ballsStr = st.balls ? (' (' + st.balls + 'b)') : '';
                return '<div class="partnership-row-card">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;font-size:9.5px">' +
                    '<span><b style="color:' + col + '">W' + st.wicket + (st.unbroken ? '*' : '') + '</b> ' + st.batters + '</span>' +
                    '<span><b>' + st.runs + '</b>' + ballsStr + ' <span style="color:var(--muted);font-size:8.5px">(' + st.pct + '%)</span></span></div>' +
                    '<div class="partnership-bar-track"><div class="partnership-bar-fill" style="width:' + st.pct + '%;background:' + col + '"></div></div></div>';
            }).join('') + '</div>';
    }

    return '<div class="glass" style="padding:11px;margin-top:8px">' +
        '<div class="flagship-eyebrow" style="margin-bottom:4px">PARTNERSHIP BREAKDOWN &amp; RUN-RATE CURVE</div>' +
        renderGroup((m.inn1Data && m.inn1Data.teamName) || m.teamA || 'Innings 1', p1, 'var(--gold)') +
        renderGroup((m.inn2Data && m.inn2Data.teamName) || m.teamB || 'Innings 2', p2, 'var(--cyan)') +
        '<div style="margin-top:11px;padding-top:9px;border-top:1px dashed var(--border)">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
        '<span style="font-size:8.5px;font-weight:900;color:var(--muted);letter-spacing:0.7px">OVER-BY-OVER RUN-RATE PROGRESSION</span>' +
        '<span style="font-size:8px;font-weight:800"><span style="color:var(--gold)">● ' + ((m.inn1Data && m.inn1Data.teamName) || m.teamA) + '</span> &nbsp; <span style="color:var(--cyan)">● ' + ((m.inn2Data && m.inn2Data.teamName) || m.teamB) + '</span></span></div>' +
        '<canvas id="scorecardRRCurveCanvas" width="540" height="190" style="width:100%;height:auto;border-radius:12px;background:rgba(0,0,0,0.28);border:1px solid var(--border);display:block"></canvas>' +
        '</div></div>';
}

function drawScorecardRunRateCurve(m) {
    var canvas = document.getElementById('scorecardRRCurveCanvas');
    if (!canvas || !m) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    var ov1 = (m.inn1Data && Array.isArray(m.inn1Data.overByOver)) ? m.inn1Data.overByOver : [];
    var ov2 = (m.inn2Data && Array.isArray(m.inn2Data.overByOver)) ? m.inn2Data.overByOver : [];
    var wk1 = (m.inn1Data && Array.isArray(m.inn1Data.overWickets)) ? m.inn1Data.overWickets : [];
    var wk2 = (m.inn2Data && Array.isArray(m.inn2Data.overWickets)) ? m.inn2Data.overWickets : [];

    function toCumRR(arr) {
        var sum = 0;
        return arr.map(function(r, idx) {
            sum += (parseInt(r, 10) || 0);
            return +(sum / (idx + 1)).toFixed(2);
        });
    }
    var rr1 = toCumRR(ov1);
    var rr2 = toCumRR(ov2);
    var maxOversPlot = Math.max(1, rr1.length, rr2.length);
    var maxRR = Math.max(8, Math.ceil(Math.max.apply(null, [6].concat(rr1, rr2)) + 2));

    var padL = 36, padR = 16, padT = 16, padB = 26;
    var plotW = W - padL - padR, plotH = H - padT - padB;

    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.fillStyle = '#8b95a9';
    ctx.font = '700 10px Outfit, sans-serif';
    ctx.lineWidth = 1;
    for (var g = 0; g <= 4; g++) {
        var gy = padT + (plotH * g) / 4;
        var val = (maxRR * (4 - g) / 4).toFixed(0);
        ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(W - padR, gy); ctx.stroke();
        ctx.fillText(val, 6, gy + 3);
    }

    function drawSeries(rrArr, wktArr, color) {
        if (!rrArr.length) return;
        ctx.beginPath();
        rrArr.forEach(function(val, i) {
            var x = padL + (maxOversPlot === 1 ? plotW / 2 : (i / (maxOversPlot - 1)) * plotW);
            var y = padT + plotH - (val / maxRR) * plotH;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.stroke();

        rrArr.forEach(function(val, i) {
            var x = padL + (maxOversPlot === 1 ? plotW / 2 : (i / (maxOversPlot - 1)) * plotW);
            var y = padT + plotH - (val / maxRR) * plotH;
            var hasWkt = (wktArr[i] || 0) > 0;
            ctx.beginPath();
            ctx.arc(x, y, hasWkt ? 5.2 : 3.4, 0, Math.PI * 2);
            ctx.fillStyle = hasWkt ? '#f43f5e' : color;
            ctx.fill();
            if (hasWkt) {
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
        });
    }

    drawSeries(rr1, wk1, '#e2be67');
    drawSeries(rr2, wk2, '#60a5fa');

    ctx.fillStyle = '#8b95a9';
    ctx.textAlign = 'center';
    for (var ox = 0; ox < maxOversPlot; ox++) {
        if (maxOversPlot > 10 && ox % 2 !== 0 && ox !== maxOversPlot - 1) continue;
        var lx = padL + (maxOversPlot === 1 ? plotW / 2 : (ox / (maxOversPlot - 1)) * plotW);
        ctx.fillText('O' + (ox + 1), lx, H - 8);
    }
    ctx.textAlign = 'left';
}

function buildInningsTableHTML(inn, labelColor, innKey) {
    if (!inn) return '';
    var key = innKey || 'inn';
    var batRows = (inn.batting || []).map(function(b, bIdx) {
        var sr = b.balls ? ((b.runs / b.balls) * 100).toFixed(0) : '0';
        var matrix = computeBatterVsBowlerMatrix(inn, b.name);
        var matrixHtml = '';
        if (matrix.length > 0) {
            matrixHtml = '<div class="matchup-matrix-box">' +
                '<div style="font-size:7.5px;font-weight:900;color:var(--gold);letter-spacing:0.7px;margin-bottom:4px">HEAD-TO-HEAD VS BOWLERS • ' + b.name.toUpperCase() + '</div>' +
                '<div class="matchup-grid-row matchup-grid-hdr"><span>BOWLER</span><span>R</span><span>B</span><span>DOT</span><span>4/6</span><span>STAT</span></div>' +
                matrix.map(function(mx) {
                    return '<div class="matchup-grid-row"><span style="color:var(--cyan);font-weight:800">' + mx.bowler + '</span><b>' + mx.runs + '</b><span>' + mx.balls + '</span><span>' + mx.dots + '</span><span>' + mx.fours + '/' + mx.sixes + '</span><span style="color:' + (mx.out ? 'var(--red)' : 'var(--emerald)') + ';font-weight:900">' + (mx.out ? 'OUT' : 'NO') + '</span></div>';
                }).join('') + '</div>';
        } else {
            matrixHtml = '<div class="matchup-matrix-box" style="font-size:8.5px;color:var(--muted);text-align:center">No ball-by-ball matchup log recorded for this innings.</div>';
        }

        return '<tr><td><span class="batter-tap-name" onclick="toggleBatterMatchupRow(\'' + key + '\',' + bIdx + ')">' + b.name + ' <span class="batter-tap-caret">▾</span></span><div style="font-size:8px;color:var(--muted)">' + (b.howOut || 'not out') + '</div></td><td><b>' + b.runs + '</b></td><td>' + b.balls + '</td><td>' + (b.fours || 0) + '</td><td>' + (b.sixes || 0) + '</td><td style="color:var(--gold)">' + sr + '</td></tr>' +
            '<tr id="matchupRow_' + key + '_' + bIdx + '" class="matchup-expand-row" style="display:none"><td colspan="6">' + matrixHtml + '</td></tr>';
    }).join('');

    var bowlRows = (inn.bowling || []).map(function(bw) {
        var ov = Math.floor((bw.ballsBowled || 0) / 6) + '.' + ((bw.ballsBowled || 0) % 6), ec = bw.ballsBowled ? ((bw.runsConceded / bw.ballsBowled) * 6).toFixed(1) : '0.0';
        return '<tr><td style="color:var(--cyan);font-weight:900">' + bw.name + '</td><td>' + ov + '</td><td>' + (bw.runsConceded || 0) + '</td><td><b style="color:var(--emerald)">' + (bw.wicketsTaken || 0) + '</b></td><td>' + ec + '</td></tr>';
    }).join('');

    return '<div class="glass" style="padding:10px;margin-top:8px;border-left:3px solid ' + labelColor + '">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><span style="font-size:11px;font-weight:900;color:' + labelColor + '">' + inn.teamName + '</span><span style="font-size:13px;font-weight:900">' + inn.runs + '/' + inn.wickets + ' (' + inn.overs + ')</span></div>' +
        '<div style="font-size:7.5px;color:var(--muted);margin-bottom:5px">Tap any batter name to expand Batter vs. Bowler Matrix</div>' +
        '<table class="pro-score-table"><thead><tr><th>BATTER</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead><tbody>' + batRows + '</tbody></table>' +
        '<div style="font-size:8px;color:var(--muted);margin:6px 0">Extras: <b>' + (inn.extras || 0) + '</b>' + (inn.fow && inn.fow.length ? ' • FOW: ' + inn.fow.join(', ') : '') + '</div>' +
        '<table class="pro-score-table" style="margin-top:6px"><thead><tr><th>BOWLER</th><th>O</th><th>R</th><th>W</th><th>ECON</th></tr></thead><tbody>' + bowlRows + '</tbody></table></div>';
}

/* ================== INTERACTIVE POST-MATCH AUDIT / SCORE CORRECTION MODE ================== */
function toggleScorecardAuditMode() {
    var panel = document.getElementById('scorecardAuditPanel');
    if (!panel) return;
    var isHidden = (panel.style.display === 'none' || !panel.style.display);
    panel.style.display = isHidden ? 'block' : 'none';
    if (isHidden) renderScorecardAuditPanel(activeAuditInningsKey);
}

function renderScorecardAuditPanel(innKey) {
    activeAuditInningsKey = innKey || 'inn2';
    var panel = document.getElementById('scorecardAuditPanel');
    var m = (activeScorecardLocalIdx >= 0 && matchHistory[activeScorecardLocalIdx]) ? matchHistory[activeScorecardLocalIdx] : null;
    if (!panel || !m || m.mode === 'ffa') return;

    var inn = (activeAuditInningsKey === 'inn1') ? m.inn1Data : m.inn2Data;
    var balls = (inn && Array.isArray(inn.allBalls)) ? inn.allBalls : [];

    var rowsHtml = '';
    if (balls.length > 0) {
        rowsHtml = '<div style="max-height:210px;overflow-y:auto;margin-top:6px">' +
            balls.map(function(b, idx) {
                var curVal = b.wicket ? 'W' : (b.label === 'WD' ? 'WD' : (b.label === 'NB' ? 'NB' : String(parseInt(b.runs, 10) || 0)));
                var opts = ['0', '1', '2', '3', '4', '6', 'WD', 'NB', 'W'].map(function(o) {
                    return '<option value="' + o + '"' + (curVal === o ? ' selected' : '') + '>' + (o === '0' ? 'DOT (0)' : o) + '</option>';
                }).join('');
                return '<div class="audit-ball-row">' +
                    '<b style="color:var(--gold)">' + (b.over || ('#' + (idx + 1))) + '</b>' +
                    '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + (b.bowler || '') + ' → ' + (b.batter || '') + '</span>' +
                    '<select id="auditBallSel_' + idx + '" style="padding:4px 5px;font-size:9px;margin:0">' + opts + '</select></div>';
            }).join('') + '</div>';
    } else {
        rowsHtml = '<div style="margin-top:8px;display:grid;grid-template-columns:1fr 1fr;gap:6px">' +
            '<div><label style="font-size:8px;color:var(--muted);font-weight:800">ADJUST RUNS (+/-)</label><input type="number" id="auditManualRunDelta" value="0" style="padding:7px;font-size:11px;margin-top:3px"></div>' +
            '<div><label style="font-size:8px;color:var(--muted);font-weight:800">ADJUST WICKETS (+/-)</label><input type="number" id="auditManualWktDelta" value="0" style="padding:7px;font-size:11px;margin-top:3px"></div></div>';
    }

    panel.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<span class="flagship-eyebrow">POST-MATCH SCORE AUDIT MODE</span>' +
        '<div style="display:flex;gap:4px">' +
        '<button type="button" class="btn light' + (activeAuditInningsKey === 'inn1' ? ' active' : '') + '" style="padding:3px 8px;font-size:8px" onclick="renderScorecardAuditPanel(\'inn1\')">1ST INN</button>' +
        '<button type="button" class="btn light' + (activeAuditInningsKey === 'inn2' ? ' active' : '') + '" style="padding:3px 8px;font-size:8px" onclick="renderScorecardAuditPanel(\'inn2\')">2ND INN</button>' +
        '</div></div>' +
        rowsHtml +
        '<button type="button" class="btn gold uniform-btn" style="margin-top:9px;width:100%" onclick="applyScorecardAuditChanges()">✅ APPLY AUDIT &amp; RECALCULATE</button>';
}

function applyScorecardAuditChanges() {
    if (activeScorecardLocalIdx < 0 || !matchHistory[activeScorecardLocalIdx]) return;
    var oldRec = JSON.parse(JSON.stringify(matchHistory[activeScorecardLocalIdx]));
    var m = matchHistory[activeScorecardLocalIdx];
    var inn = (activeAuditInningsKey === 'inn1') ? m.inn1Data : m.inn2Data;
    if (!inn) return;

    applyMatchCareerDelta(oldRec, -1);

    if (Array.isArray(inn.allBalls) && inn.allBalls.length > 0) {
        inn.allBalls.forEach(function(b, idx) {
            var sel = document.getElementById('auditBallSel_' + idx);
            if (!sel) return;
            var v = sel.value;
            if (v === 'W') { b.wicket = true; b.legal = true; b.runs = 0; b.label = 'W'; }
            else if (v === 'WD') { b.wicket = false; b.legal = false; b.runs = 1; b.label = 'WD'; }
            else if (v === 'NB') { b.wicket = false; b.legal = false; b.runs = 1; b.label = 'NB'; }
            else { var r = parseInt(v, 10) || 0; b.wicket = false; b.legal = true; b.runs = r; b.label = r === 0 ? '•' : String(r); }
        });

        var batMap = {}, bowlMap = {};
        (inn.batting || []).forEach(function(p) {
            p.runs = 0; p.balls = 0; p.fours = 0; p.sixes = 0; p.out = false; p.howOut = 'not out';
            batMap[p.name] = p;
        });
        (inn.bowling || []).forEach(function(bw) {
            bw.ballsBowled = 0; bw.runsConceded = 0; bw.wicketsTaken = 0;
            bowlMap[bw.name] = bw;
        });

        var totR = 0, totW = 0, totExtras = 0, legalB = 0;
        var ovArr = [], ovWktArr = [], curOvR = 0, curOvW = 0;

        inn.allBalls.forEach(function(b) {
            var bt = batMap[b.batter], bw = bowlMap[b.bowler];
            var r = parseInt(b.runs, 10) || 0;
            if (b.label === 'WD' || b.label === 'NB') {
                totR += r; totExtras += r; curOvR += r;
                if (bw) bw.runsConceded += r;
            } else {
                legalB++;
                totR += r; curOvR += r;
                if (bt) {
                    bt.balls++; bt.runs += r;
                    if (r === 4) bt.fours++;
                    if (r === 6) bt.sixes++;
                    if (b.wicket) { bt.out = true; bt.howOut = 'out (audited)'; }
                }
                if (bw) {
                    bw.ballsBowled++; bw.runsConceded += r;
                    if (b.wicket) bw.wicketsTaken++;
                }
                if (b.wicket) { totW++; curOvW++; }
                if (legalB % 6 === 0) {
                    ovArr.push(curOvR); ovWktArr.push(curOvW);
                    curOvR = 0; curOvW = 0;
                }
            }
        });
        if (legalB % 6 !== 0 || curOvR > 0 || curOvW > 0) {
            ovArr.push(curOvR); ovWktArr.push(curOvW);
        }
        inn.runs = totR;
        inn.wickets = totW;
        inn.balls = legalB;
        inn.overs = formatOvers(legalB);
        inn.extras = totExtras;
        inn.overByOver = ovArr;
        inn.overWickets = ovWktArr;
    } else {
        var rDelta = parseInt((document.getElementById('auditManualRunDelta') || {}).value, 10) || 0;
        var wDelta = parseInt((document.getElementById('auditManualWktDelta') || {}).value, 10) || 0;
        inn.runs = Math.max(0, (inn.runs || 0) + rDelta);
        inn.wickets = Math.max(0, (inn.wickets || 0) + wDelta);
    }

    m.inn1Score = m.inn1Data.runs + '/' + m.inn1Data.wickets + ' (' + m.inn1Data.overs + ')';
    m.inn2Score = m.inn2Data.runs + '/' + m.inn2Data.wickets + ' (' + m.inn2Data.overs + ')';
    if (m.inn2Data.runs > m.inn1Data.runs) {
        m.winner = m.teamB + ' Won';
        m.margin = m.teamB + ' won (Audited)';
    } else if (m.inn1Data.runs > m.inn2Data.runs) {
        m.winner = m.teamA + ' Won';
        m.margin = m.teamA + ' won by ' + (m.inn1Data.runs - m.inn2Data.runs) + ' runs';
    } else {
        m.winner = 'Match Tied';
        m.margin = 'Scores Level (Audited)';
    }
    m.mvp = computeMatchMVP(m);
    m.auditedAt = Date.now();

    applyMatchCareerDelta(m, 1);
    saveAll();
    renderMatchHistory();
    renderScorecardModalFromRecord(m);
    showToast('✅ Score Audited & Career Stats Recalculated!');
}

function renderScorecardModalFromRecord(m) {
    activeScorecardRecordRef = m;
    activeScorecardLocalIdx = matchHistory.indexOf(m);
    var mvp = m.mvp || computeMatchMVP(m), ffaHtml = '';
    if (m.mode === 'ffa' && m.ffaData) {
        ffaHtml = '<div class="glass" style="padding:10px;margin-top:8px"><table class="pro-score-table"><thead><tr><th>PLAYER</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>WKTS</th></tr></thead><tbody>' +
            m.ffaData.map(function(p, i) { return '<tr><td><b>#' + (i + 1) + ' ' + p.name + '</b></td><td><b>' + p.runs + '</b></td><td>' + p.balls + '</td><td>' + (p.fours || 0) + '</td><td>' + (p.sixes || 0) + '</td><td>' + (p.wicketsTaken || 0) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }
    var canAudit = (activeScorecardLocalIdx >= 0 && m.mode !== 'ffa');
    var auditBadge = m.auditedAt ? '<span class="badge dark" style="margin-left:5px;border-color:var(--emerald);color:var(--emerald)">✓ AUDITED</span>' : '';
    var auditBtnHtml = canAudit ? '<button type="button" class="btn light uniform-btn" style="margin-top:8px;width:100%;border-color:var(--border-hi);color:var(--gold)" onclick="toggleScorecardAuditMode()">🛠️ AUDIT / CORRECT SCORE</button><div id="scorecardAuditPanel" class="audit-panel-box" style="display:none"></div>' : '';

    document.getElementById('scorecardContent').innerHTML =
        '<div><div style="text-align:center;padding-bottom:8px;border-bottom:1px solid var(--border)"><div style="font-size:9px;color:var(--gold);font-weight:900">SCORECARD • ' + (m.date || '') + auditBadge + '</div><h3 style="margin:3px 0;font-size:16px">' + m.teamA + ' vs ' + m.teamB + '</h3><div style="font-size:12px;font-weight:900;color:var(--emerald)">🏆 ' + m.winner + '</div><div style="margin-top:5px"><span class="badge gold">MVP: ' + mvp.name + ' (' + mvp.runs + 'R, ' + mvp.wkts + 'W)</span></div></div>' +
        ffaHtml +
        buildInningsTableHTML(m.inn1Data, 'var(--gold)', 'inn1') +
        buildInningsTableHTML(m.inn2Data, 'var(--cyan)', 'inn2') +
        buildPartnershipsCardHTML(m) +
        auditBtnHtml +
        (activeScorecardLocalIdx >= 0 ? ('<div class="share-social-row"><button type="button" class="btn uniform-btn btn-whatsapp" onclick="shareMatchToPlatform(' + activeScorecardLocalIdx + ',\'whatsapp\')">💬 WHATSAPP</button><button type="button" class="btn uniform-btn btn-telegram" onclick="shareMatchToPlatform(' + activeScorecardLocalIdx + ',\'telegram\')">✈️ TELEGRAM</button></div>') : '') +
        '<button class="btn light uniform-btn" style="margin-top:10px" onclick="closeScorecard()">← CLOSE</button></div>';
    document.getElementById('scorecardModal').classList.add('open');
    setTimeout(function() { drawScorecardRunRateCurve(m); }, 40);
}
function closeScorecard() { document.getElementById('scorecardModal').classList.remove('open'); }

function confirmAbandonMatch() {
    openCustomConfirm('🗑️', 'ABORT MATCH?', 'Abort current live match and remove it from Live Hub?', 'ABORT MATCH', function() {
        matchActive = false;
        if (voiceScoringActive) stopVoiceScoringCleanly();
        activeLeagueMatchMeta = null;
        clearActiveMatchAutoSave();
        if (database && hostRoomCode) {
            try { database.ref('live_rooms/' + hostRoomCode).remove(); database.ref('live_room_reactions/' + hostRoomCode).remove(); stopRoomReactionsListener(); } catch (e) {}
        }
        if (activePausedMatchId) {
            pausedMatches = pausedMatches.filter(function(x) { return x.id !== activePausedMatchId; });
            activePausedMatchId = null;
            saveAll(true);
        }
        showPage('home');
        showToast('🗑️ Match aborted & removed from Live Hub');
    });
}

/* ================== LEADERBOARD, H2H & TROPHIES ================== */
function getPlayerMetric(p, key, teamFilter) {
    var c = (teamFilter && teamFilter !== 'ALL') ? computePlayerStatsAgainstTeam(p, teamFilter) : (p.career || {});
    if (key === 'avg') return c.matches ? parseFloat((c.runs / c.matches).toFixed(1)) : 0;
    if (key === 'sr') return c.balls ? parseFloat(((c.runs / c.balls) * 100).toFixed(1)) : 0;
    return c[key] || 0;
}


function scrollLeaderTabs(delta) {
    var bar = document.getElementById('leaderStatTabs');
    if (bar) bar.scrollBy({ left: delta, behavior: 'smooth' });
}

(function bindLeaderTabsWheelScroll() {
    window.addEventListener('DOMContentLoaded', function() {
        var bar = document.getElementById('leaderStatTabs');
        if (!bar) return;
        bar.addEventListener('wheel', function(e) {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                bar.scrollLeft += e.deltaY;
                e.preventDefault();
            }
        }, { passive: false });
    });
})();

function renderLeader(statKey) {
    currentTab = statKey || 'runs';
    ['Runs', 'Wickets', 'Avg', 'Sr', 'Sixes', 'Fours', 'Wins'].forEach(function(t) {
        var btn = document.getElementById('tab' + t);
        if (btn) {
            var isAct = (t.toLowerCase() === currentTab);
            btn.classList.toggle('active', isAct);
            if (isAct && btn.scrollIntoView) {
                try { btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) {}
            }
        }
    });
    var list = document.getElementById('leaderList');
    var podiumBox = document.getElementById('leaderPodiumBox');
    if (!list) return;

    var teamSelEl = document.getElementById('leaderTeamFilter');
    var selectedTeamFilter = teamSelEl ? (teamSelEl.value || 'ALL') : 'ALL';
    if (teamSelEl) {
        var allTeams = getAllRecordedTeamsList();
        var curOpts = '<option value="ALL">All Teams</option>' + allTeams.map(function(tn) {
            return '<option value="' + tn.replace(/"/g, '&quot;') + '"' + (selectedTeamFilter === tn ? ' selected' : '') + '>vs ' + tn + '</option>';
        }).join('');
        if (teamSelEl.getAttribute('data-teams-sig') !== allTeams.join('|')) {
            teamSelEl.innerHTML = curOpts;
            teamSelEl.setAttribute('data-teams-sig', allTeams.join('|'));
            teamSelEl.value = (selectedTeamFilter === 'ALL' || allTeams.includes(selectedTeamFilter)) ? selectedTeamFilter : 'ALL';
            selectedTeamFilter = teamSelEl.value;
        }
    }

    var sortedAll = players.slice().sort(function(a, b) {
        return getPlayerMetric(b, currentTab, selectedTeamFilter) - getPlayerMetric(a, currentTab, selectedTeamFilter);
    });

    var statLabels = { runs: 'RUNS', wickets: 'WKTS', avg: 'AVG', sr: 'SR', sixes: '6s', fours: '4s', wins: 'WINS' };
    var statLbl = statLabels[currentTab] || currentTab.toUpperCase();
    var maxVal = sortedAll.length ? Math.max(1, getPlayerMetric(sortedAll[0], currentTab, selectedTeamFilter)) : 1;

    var searchEl = document.getElementById('leaderSearchInput');
    var q = (searchEl ? searchEl.value : '').toLowerCase().trim();

    // Render Top 3 Championship Podium when not searching & >= 3 players
    if (podiumBox) {
        if (!q && sortedAll.length >= 3) {
            var p1 = sortedAll[0], p2 = sortedAll[1], p3 = sortedAll[2];
            function buildPodCard(p, rank, medal) {
                var rad = computePlayerRadarMetrics(p);
                var val = getPlayerMetric(p, currentTab, selectedTeamFilter);
                var origIdx = players.indexOf(p);
                return '<div class="podium-card rank-' + rank + '" onclick="openPlayerDetail(' + origIdx + ')">' +
                    '<div class="podium-crown">' + medal + '</div>' +
                    '<div style="display:flex;justify-content:center">' + getAvatarHTML(p, rank === 1 ? 46 : 38, rank === 1 ? 15 : 12) + '</div>' +
                    '<div class="podium-name">' + p.name + '</div>' +
                    '<div class="podium-val">' + val + '</div>' +
                    '<div class="podium-sub">' + statLbl + ' • OVR ' + rad.ovr + ' • CLUTCH ' + computePlayerClutchIndex(p).score + '</div>' +
                '</div>';
            }
            podiumBox.innerHTML = buildPodCard(p2, 2, '🥈') + buildPodCard(p1, 1, '👑') + buildPodCard(p3, 3, '🥉');
            podiumBox.style.display = 'grid';
        } else {
            podiumBox.style.display = 'none';
            podiumBox.innerHTML = '';
        }
    }

    var filtered = sortedAll.map(function(p, idx) {
        return { p: p, rank: idx + 1, radar: computePlayerRadarMetrics(p) };
    }).filter(function(item) {
        return !q || item.p.name.toLowerCase().includes(q);
    });

    if (!filtered.length) {
        list.innerHTML = '<div style="text-align:center;color:var(--muted);padding:16px;font-size:10px">No players found</div>';
        return;
    }

    list.innerHTML = filtered.map(function(item) {
        var p = item.p, rank = item.rank;
        var c = p.career || {};
        var avg = c.matches ? (c.runs / c.matches).toFixed(1) : '0.0';
        var sr = c.balls ? ((c.runs / c.balls) * 100).toFixed(1) : '0.0';
        var val = getPlayerMetric(p, currentTab, selectedTeamFilter);
        var pct = Math.max(4, Math.min(100, Math.round((val / maxVal) * 100)));
        var rad = computePlayerRadarMetrics(p);
        var cap = rank === 1 && currentTab === 'runs' ? ' 🟠' : (rank === 1 && currentTab === 'wickets' ? ' 🟣' : '');
        var safeCol = getReadableThemeColor(p.theme || '#f5c542');
        var rankBadgeStyle = rank === 1 ? 'background:rgba(245,197,66,0.22);color:var(--gold);border-color:var(--gold)' :
                             (rank === 2 ? 'background:rgba(203,213,225,0.18);color:#e2e8f0' :
                             (rank === 3 ? 'background:rgba(217,119,6,0.22);color:#fbbf24' : ''));
        return '<div class="leader-pro-row" style="border-left:3.5px solid ' + safeCol + '" onclick="openPlayerDetail(' + players.indexOf(p) + ')">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
            '<div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1">' +
            '<span class="leader-rank-pill" style="' + rankBadgeStyle + '">#' + rank + '</span>' +
            getAvatarHTML(p, 36, 12) +
            '<div style="min-width:0">' +
            '<div style="font-size:11.5px;font-weight:900;color:' + safeCol + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + p.name + cap + ' <span class="badge dark" style="font-size:7px;padding:1px 5px;margin-left:3px">OVR ' + rad.ovr + '</span></div>' +
            '<div style="font-size:8.5px;color:var(--muted);margin-top:1px">M:' + (c.matches || 0) + ' • AVG:' + avg + ' • SR:' + sr + ' • W:' + (c.wickets || 0) + '</div>' +
            buildPlayerMiniPillsHTML(p) +
            '</div></div>' +
            '<div style="text-align:right;flex-shrink:0">' +
            '<div style=\"font-family:\'Space Grotesk\',sans-serif;font-size:16px;font-weight:900;color:var(--gold);line-height:1\">' + val + '</div>' +
            '<div style="font-size:7px;font-weight:900;color:var(--muted);margin-top:2px">' + statLbl + '</div>' +
            '</div></div>' +
            '<div class="leader-bar-track"><div class="leader-bar-fill" style="width:' + pct + '%"></div></div>' +
        '</div>';
    }).join('');
    triggerTabSlideAnim(list);
}

function openCompareModal() {
    if (players.length < 2) return showToast('⚠️ Need at least 2 players');
    if (h2hPlayerAIdx >= players.length) h2hPlayerAIdx = 0;
    if (h2hPlayerBIdx >= players.length) h2hPlayerBIdx = 1;
    renderCompareModalContent();
    document.getElementById('compareModal').classList.add('open');
}
function updateH2HSelection(side, val) { if (side === 'A') h2hPlayerAIdx = parseInt(val); else h2hPlayerBIdx = parseInt(val); renderCompareModalContent(); }
function closeCompareModal() { document.getElementById('compareModal').classList.remove('open'); }

function buildH2HRow(label, vA, vB) {
    var numA = parseFloat(vA) || 0, numB = parseFloat(vB) || 0, total = numA + numB;
    var pctA = total > 0 ? Math.round((numA / total) * 100) : 50;
    return '<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between;font-size:10px;font-weight:900"><span style="color:var(--gold)">' + vA + '</span><span style="font-size:8px;color:var(--muted)">' + label + '</span><span style="color:var(--cyan)">' + vB + '</span></div><div class="h2h-bar-track"><div style="width:' + pctA + '%;background:var(--gold)"></div><div style="width:' + (100 - pctA) + '%;background:var(--cyan)"></div></div></div>';
}

function renderCompareModalContent() {
    var pA = players[h2hPlayerAIdx], pB = players[h2hPlayerBIdx];
    if (!pA || !pB) return;
    var optsA = players.map(function(p, i) { return '<option value="' + i + '" ' + (i === h2hPlayerAIdx ? 'selected' : '') + '>' + p.name + '</option>'; }).join('');
    var optsB = players.map(function(p, i) { return '<option value="' + i + '" ' + (i === h2hPlayerBIdx ? 'selected' : '') + '>' + p.name + '</option>'; }).join('');
    var h2hClashes = 0, aDirectWins = 0, bDirectWins = 0;
    matchHistory.forEach(function(m) {
        if ((m.teamA === pA.name || m.teamB === pA.name) && (m.teamA === pB.name || m.teamB === pB.name)) {
            h2hClashes++;
            if (m.winner && m.winner.includes(pA.name)) aDirectWins++;
            if (m.winner && m.winner.includes(pB.name)) bDirectWins++;
        }
    });
    var cA = pA.career || {}, cB = pB.career || {}, avgA = cA.matches ? (cA.runs / cA.matches).toFixed(1) : '0.0', avgB = cB.matches ? (cB.runs / cB.matches).toFixed(1) : '0.0', srA = cA.balls ? ((cA.runs / cA.balls) * 100).toFixed(1) : '0.0', srB = cB.balls ? ((cB.runs / cB.balls) * 100).toFixed(1) : '0.0';
    var radA = computePlayerRadarMetrics(pA), radB = computePlayerRadarMetrics(pB);

    document.getElementById('compareContent').innerHTML =
        '<div><div style="text-align:center;margin-bottom:10px"><h3 style="margin:2px 0;font-size:16px">⚔️ H2H RIVALRY & RADAR</h3></div>' +
        '<div style="display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;margin-bottom:10px">' +
        '<div style="text-align:center"><div style="display:flex;justify-content:center;margin-bottom:5px">' + getAvatarHTML(pA, 46, 16) + '</div><select onchange="updateH2HSelection(\'A\',this.value)">' + optsA + '</select><div style="font-size:9px;color:var(--gold);font-weight:900;margin-top:3px">OVR ' + radA.ovr + '</div></div>' +
        '<div style="font-size:14px;font-weight:900;color:var(--gold)">VS</div>' +
        '<div style="text-align:center"><div style="display:flex;justify-content:center;margin-bottom:5px">' + getAvatarHTML(pB, 46, 16) + '</div><select onchange="updateH2HSelection(\'B\',this.value)">' + optsB + '</select><div style="font-size:9px;color:var(--cyan);font-weight:900;margin-top:3px">OVR ' + radB.ovr + '</div></div></div>' +

        '<div style="background:rgba(0,0,0,0.34);border:1px solid var(--border);border-radius:16px;padding:8px;margin-bottom:10px;text-align:center">' +
        '<div style="font-size:8px;font-weight:900;color:var(--muted);margin-bottom:2px"><span style="color:var(--gold)">■ ' + pA.name.toUpperCase() + '</span> vs <span style="color:var(--cyan)">■ ' + pB.name.toUpperCase() + '</span></div>' +
        '<canvas id="h2hRadarCanvas" width="260" height="200" style="max-width:100%;display:block;margin:0 auto"></canvas></div>' +

        '<div class="glass" style="padding:9px;margin-bottom:10px;text-align:center;border-color:var(--gold)"><div style="font-size:8px;color:var(--gold);font-weight:900">1v1 CLASHES (' + h2hClashes + ')</div><div style="font-size:14px;font-weight:900;margin-top:3px"><span style="color:var(--gold)">' + pA.name + ': ' + aDirectWins + '</span> — <span style="color:var(--cyan)">' + pB.name + ': ' + bDirectWins + '</span></div></div>' +
        buildH2HRow('RUNS', cA.runs || 0, cB.runs || 0) + buildH2HRow('AVERAGE', avgA, avgB) + buildH2HRow('STRIKE RATE', srA, srB) + buildH2HRow('WICKETS', cA.wickets || 0, cB.wickets || 0) + buildH2HRow('SIXES', cA.sixes || 0, cB.sixes || 0) + buildH2HRow('WINS', cA.wins || 0, cB.wins || 0) +
        '<button class="btn light uniform-btn" style="margin-top:8px" onclick="closeCompareModal()">← CLOSE</button></div>';

    setTimeout(function() {
        drawSpiderRadarCanvas('h2hRadarCanvas', [
            { values: radA.values, stroke: '#f5c542', fill: 'rgba(245, 197, 66, 0.25)' },
            { values: radB.values, stroke: '#0a84ff', fill: 'rgba(10, 132, 255, 0.25)' }
        ]);
    }, 30);
}

var badgesVisibleLimit = 8;
var matchMvpVisibleLimit = 6;

function toggleBadgesExpand(more) {
    if (currentTrophyTab === 'badges') {
        badgesVisibleLimit = more ? (badgesVisibleLimit + 16) : 8;
    } else if (currentTrophyTab === 'match') {
        matchMvpVisibleLimit = more ? (matchMvpVisibleLimit + 10) : 6;
    }
    renderTrophiesTab(currentTrophyTab, true);
}

function renderTrophiesTab(tab, keepLimit) {
    var prevTab = currentTrophyTab;
    currentTrophyTab = tab || 'badges';
    if (!keepLimit && prevTab !== currentTrophyTab) {
        badgesVisibleLimit = 8;
        matchMvpVisibleLimit = 6;
    }
    ['Badges', 'Match', 'HOF'].forEach(function(k) { var btn = document.getElementById('btnTabTrophy' + k); if (btn) btn.classList.toggle('active', k.toLowerCase() === currentTrophyTab); });
    var grid = document.getElementById('trophyListGrid'), empty = document.getElementById('noTrophies'), filterWrap = document.getElementById('badgesPlayerFilterWrap'), sel = document.getElementById('badgeShowcasePlayerSelect'), dash = document.getElementById('trophyStatsDashboard'), expWrap = document.getElementById('trophyExpandWrap');
    if (expWrap) expWrap.innerHTML = '';

    if (currentTrophyTab === 'badges') {
        if (filterWrap) filterWrap.style.display = players.length ? 'block' : 'none';
        if (players.length && sel && sel.options.length !== players.length) sel.innerHTML = players.map(function(p, i) { return '<option value="' + i + '">' + p.name + '</option>'; }).join('');
        var activePl = players[sel ? (parseInt(sel.value) || 0) : 0];
        if (activePl) checkAndAwardBadges(activePl);
        var unlocked = activePl && activePl.career ? activePl.career.badges : [];
        if (dash) dash.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><div><div style="font-size:10px;font-weight:900;color:var(--gold)">' + (activePl ? activePl.name.toUpperCase() : 'PLAYER') + ' BADGES</div><div style="font-size:9px;color:var(--muted)">Unlocked ' + unlocked.length + ' / ' + MASTER_BADGES.length + '</div></div><div style="font-size:18px;font-weight:900;color:#00e676">' + unlocked.length + '/' + MASTER_BADGES.length + '</div></div>';
        if (empty) empty.style.display = 'none';

        // Sort unlocked badges first so user sees achievements immediately
        var orderedBadges = MASTER_BADGES.slice().sort(function(a, b) {
            var ua = unlocked.includes(a.id) ? 1 : 0;
            var ub = unlocked.includes(b.id) ? 1 : 0;
            return ub - ua;
        });
        var visibleBadges = orderedBadges.slice(0, badgesVisibleLimit);
        var remBadges = orderedBadges.length - visibleBadges.length;

        if (grid) grid.innerHTML = visibleBadges.map(function(b) {
            var isU = unlocked.includes(b.id);
            return '<div class="glass" style="padding:10px;text-align:center;margin-bottom:0;opacity:' + (isU ? '1' : '0.45') + ';border:1px solid ' + (isU ? 'var(--gold)' : 'var(--border)') + '"><div style="font-size:24px">' + b.icon + '</div><div style="font-size:10px;font-weight:900;margin-top:3px">' + b.title + '</div><div style="font-size:8px;color:var(--muted);margin-top:2px">' + b.desc + '</div><div style="margin-top:5px;font-size:8px;font-weight:900;color:' + (isU ? '#00e676' : 'var(--muted)') + '">' + (isU ? '✅ UNLOCKED' : '🔒 LOCKED') + '</div></div>';
        }).join('');

        if (expWrap) {
            if (remBadges > 0) {
                expWrap.innerHTML = '<button type="button" class="list-expand-arrow-btn" onclick="toggleBadgesExpand(true)"><span>SHOW MORE BADGES (+' + remBadges + ')</span><span class="list-expand-arrow-ico">⌄</span></button>';
            } else if (orderedBadges.length > 8 && badgesVisibleLimit > 8) {
                expWrap.innerHTML = '<button type="button" class="list-expand-arrow-btn" onclick="toggleBadgesExpand(false)"><span>SHOW LESS BADGES</span><span class="list-expand-arrow-ico">⌃</span></button>';
            }
        }
    } else if (currentTrophyTab === 'match') {
        if (filterWrap) filterWrap.style.display = 'none';
        if (!matchHistory.length) { if (grid) grid.innerHTML = ''; if (empty) empty.style.display = 'block'; }
        else {
            if (empty) empty.style.display = 'none';
            var visMvp = matchHistory.slice(0, matchMvpVisibleLimit);
            var remMvp = matchHistory.length - visMvp.length;
            if (grid) grid.innerHTML = visMvp.map(function(m) {
                var mvp = m.mvp || computeMatchMVP(m);
                return '<div class="glass" style="padding:10px;text-align:center;margin-bottom:0;border:1px solid var(--gold)"><div style="font-size:22px">🏅</div><div style="font-size:11px;font-weight:900;color:var(--gold);margin-top:3px">' + mvp.name + '</div><div style="font-size:8px;color:var(--muted);margin-top:2px">' + m.teamA + ' vs ' + m.teamB + '</div></div>';
            }).join('');
            if (expWrap) {
                if (remMvp > 0) expWrap.innerHTML = '<button type="button" class="list-expand-arrow-btn" onclick="toggleBadgesExpand(true)"><span>SHOW MORE MVPs (+' + remMvp + ')</span><span class="list-expand-arrow-ico">⌄</span></button>';
                else if (matchHistory.length > 6 && matchMvpVisibleLimit > 6) expWrap.innerHTML = '<button type="button" class="list-expand-arrow-btn" onclick="toggleBadgesExpand(false)"><span>SHOW LESS</span><span class="list-expand-arrow-ico">⌃</span></button>';
            }
        }
    } else {
        if (filterWrap) filterWrap.style.display = 'none';
        var seasonCardsHtml = buildHallOfFameSeasonsHTML();
        var topP = players.slice().sort(function(a, b) { return (b.career.runs || 0) - (a.career.runs || 0); }).slice(0, 6);
        if (!topP.length && !seasonCardsHtml) { if (grid) grid.innerHTML = ''; if (empty) empty.style.display = 'block'; }
        else {
            if (empty) empty.style.display = 'none';
            if (grid) grid.innerHTML = seasonCardsHtml + topP.map(function(p, i) {
                return '<div class="glass" style="padding:10px;text-align:center;margin-bottom:0;border:1px solid var(--cyan)"><div style="font-size:22px">' + (i === 0 ? '👑' : '🌟') + '</div><div style="font-size:11px;font-weight:900;margin-top:3px">' + p.name + '</div><div style="font-size:8px;color:var(--gold);margin-top:2px">' + (p.career.runs || 0) + 'R • ' + (p.career.wickets || 0) + 'W</div></div>';
            }).join('');
        }
    }
    triggerTabSlideAnim(grid);
}

/* ================== PRO AUTO LEAGUE ENGINE ================== */
function ensureLeagueStructure(lg) {
    if (!lg) return;
    if (!lg.standings) {
        lg.standings = {};
        (lg.players || []).forEach(function(pName) {
            lg.standings[pName] = { p: 0, w: 0, l: 0, pts: 0, runsFor: 0, ballsFor: 0, runsAgainst: 0, ballsAgainst: 0, nrr: 0 };
        });
    }
    if (!lg.fixtures || !lg.fixtures.length) {
        lg.fixtures = [];
        var pList = lg.players || [];
        if (lg.type === 'knockout') {
            if (pList.length === 4) {
                lg.fixtures.push({ id: 'fx_sf1', p1: pList[0], p2: pList[1], played: false, winner: '', scoreSummary: '', stage: 'SF1' });
                lg.fixtures.push({ id: 'fx_sf2', p1: pList[2], p2: pList[3], played: false, winner: '', scoreSummary: '', stage: 'SF2' });
            } else if (pList.length === 3) {
                lg.fixtures.push({ id: 'fx_sf1', p1: pList[0], p2: pList[1], played: false, winner: '', scoreSummary: '', stage: 'SF1' });
                lg.byeFinalist = pList[2];
            } else {
                for (var i = 0; i < pList.length - 1; i += 2) {
                    lg.fixtures.push({ id: 'fx_ko_' + i, p1: pList[i], p2: pList[i + 1], played: false, winner: '', scoreSummary: '', stage: 'Knockout' });
                }
                if (pList.length % 2 === 1 && pList.length >= 5) {
                    lg.byeFinalist = pList[pList.length - 1];
                }
            }
        } else if (lg.type === 'multi_group' && pList.length >= 6) {
            var grpA = [], grpB = [];
            pList.forEach(function(nm, idx) {
                if (idx % 2 === 0) grpA.push(nm);
                else grpB.push(nm);
            });
            lg.groups = { A: grpA, B: grpB };
            var gfIdx = 0;
            for (var ga = 0; ga < grpA.length; ga++) {
                for (var gb = ga + 1; gb < grpA.length; gb++) {
                    lg.fixtures.push({ id: 'fx_ga_' + (++gfIdx), p1: grpA[ga], p2: grpA[gb], played: false, winner: '', scoreSummary: '', stage: 'Group A' });
                }
            }
            for (var g2a = 0; g2a < grpB.length; g2a++) {
                for (var g2b = g2a + 1; g2b < grpB.length; g2b++) {
                    lg.fixtures.push({ id: 'fx_gb_' + (++gfIdx), p1: grpB[g2a], p2: grpB[g2b], played: false, winner: '', scoreSummary: '', stage: 'Group B' });
                }
            }
        } else {
            var fIdx = 0;
            for (var a = 0; a < pList.length; a++) {
                for (var b = a + 1; b < pList.length; b++) {
                    lg.fixtures.push({ id: 'fx_' + (++fIdx), p1: pList[a], p2: pList[b], played: false, winner: '', scoreSummary: '', stage: 'Group' });
                }
            }
        }
    }
}

function getCleanFixtureWinnerName(fx) {
    if (!fx || !fx.played || !fx.winner) return '';
    var w = fx.winner.replace(' Won Super Over', '').replace(' Won', '').trim();
    if (fx.p1 && w.toLowerCase().includes(fx.p1.toLowerCase())) return fx.p1;
    if (fx.p2 && w.toLowerCase().includes(fx.p2.toLowerCase())) return fx.p2;
    return w;
}

var draftLeagueTeams = [];

function toggleLeagueModeUI() {
    var mode = document.getElementById('leagueModeSelect') ? document.getElementById('leagueModeSelect').value : '1v1';
    var wrap1v1 = document.getElementById('league1v1PickerWrap');
    var wrapTeam = document.getElementById('leagueTeamBuilderWrap');
    if (wrap1v1) wrap1v1.style.display = (mode === '1v1') ? 'block' : 'none';
    if (wrapTeam) wrapTeam.style.display = (mode === 'team') ? 'block' : 'none';
    if (mode === 'team') renderLeagueTeamSquadPicker();
}

function toggleLeaguePickCard(idx) {
    var cb = document.getElementById('cb_LG_' + idx), card = document.getElementById('pickCard_LG_' + idx);
    if (!cb || !card) return;
    var nextState = !card.classList.contains('selected');
    cb.checked = nextState; card.classList.toggle('selected', nextState);
    playSFX('dot');
    var el = document.getElementById('leagueSelectedCount');
    if (el) el.textContent = document.querySelectorAll('.league-cb:checked').length + ' selected';
}

function toggleLeagueTeamSquadCard(idx) {
    var cb = document.getElementById('cb_LGT_' + idx), card = document.getElementById('pickCard_LGT_' + idx);
    if (!cb || !card) return;
    var nextState = !card.classList.contains('selected-teamA');
    cb.checked = nextState; card.classList.toggle('selected-teamA', nextState);
    playSFX('dot');
}

function getAssignedDraftPlayerMap() {
    var map = {};
    (draftLeagueTeams || []).forEach(function(t) {
        (t.squad || []).forEach(function(sp) {
            var k = (sp.id || sp.name || '').toString().toLowerCase();
            if (k) map[k] = t.name;
        });
    });
    return map;
}

function renderLeagueTeamSquadPicker() {
    var box = document.getElementById('leagueTeamSquadChecklist');
    if (!box) return;
    if (!players.length) {
        box.innerHTML = '<div style="text-align:center;padding:8px;font-size:10px;color:var(--muted)">Add players in Players tab first!</div>';
        return;
    }
    var assignedMap = getAssignedDraftPlayerMap();
    box.innerHTML = '<div style="display:flex;flex-direction:column;gap:5px">' + players.map(function(p, i) {
        var k = (p.id || p.name || '').toString().toLowerCase();
        var usedInTeam = assignedMap[k] || '';
        var tagHtml = usedInTeam
            ? '<span class="badge dark" style="font-size:7px;color:var(--gold);border-color:rgba(245,197,66,0.35)">IN ' + usedInTeam.toUpperCase() + '</span>'
            : '<div class="adv-pick-check">✓</div>';
        return '<div class="adv-pick-card" id="pickCard_LGT_' + i + '" onclick="toggleLeagueTeamSquadCard(' + i + ')" style="' + (usedInTeam ? 'opacity:0.55;border-style:dashed' : '') + '">' +
            '<input type="checkbox" class="lg-team-sq-cb" id="cb_LGT_' + i + '" value="' + i + '" style="display:none;pointer-events:none">' +
            '<div style="display:flex;align-items:center;gap:7px">' + getAvatarHTML(p, 26, 9) +
            '<div style="font-size:10px;font-weight:900;color:var(--text)">' + p.name + '</div></div>' + tagHtml + '</div>';
    }).join('') + '</div>';
    renderDraftLeagueTeamsList();
}

function addTeamToDraftLeague() {
    var nameInp = document.getElementById('lgNewTeamName');
    var colInp = document.getElementById('lgNewTeamColor');
    var tName = nameInp ? nameInp.value.trim() : '';
    var tCol = colInp ? colInp.value : '#38bdf8';
    var pickedIdxs = Array.from(document.querySelectorAll('.lg-team-sq-cb:checked')).map(function(cb) { return parseInt(cb.value); });
    if (!tName) return showToast('⚠️ Enter team name!');
    if (draftLeagueTeams.some(function(t) { return t.name.toLowerCase() === tName.toLowerCase(); })) return showToast('⚠️ Team name already added!');
    if (pickedIdxs.length < 1) return showToast('⚠️ Select at least 1 player for ' + tName);

    var assignedMap = getAssignedDraftPlayerMap();
    var duplicateNames = [];
    var squadObjs = [];
    pickedIdxs.forEach(function(i) {
        var pl = players[i];
        if (!pl) return;
        var k = (pl.id || pl.name || '').toString().toLowerCase();
        if (assignedMap[k]) {
            duplicateNames.push(pl.name + ' (' + assignedMap[k] + ')');
        } else {
            squadObjs.push(pl);
        }
    });

    if (duplicateNames.length) {
        return showToast('⚠️ Player already in another team: ' + duplicateNames.join(', '));
    }
    if (!squadObjs.length) return showToast('⚠️ No valid new players selected!');

    draftLeagueTeams.push({
        name: tName,
        color: tCol,
        squad: squadObjs.map(function(p) { return { id: p.id, name: p.name, avatar: p.avatar || null, theme: p.theme || tCol }; })
    });
    if (nameInp) nameInp.value = '';
    renderLeagueTeamSquadPicker();
    showToast('🛡️ Added Team: ' + tName + ' (' + squadObjs.length + 'P)');
}

function removeDraftLeagueTeam(idx) {
    draftLeagueTeams.splice(idx, 1);
    renderDraftLeagueTeamsList();
}

function renderDraftLeagueTeamsList() {
    var list = document.getElementById('leagueDraftTeamsList');
    var pill = document.getElementById('leagueTeamCountPill');
    if (pill) pill.textContent = draftLeagueTeams.length + ' Teams';
    if (!list) return;
    if (!draftLeagueTeams.length) {
        list.innerHTML = '<div style="font-size:9px;color:var(--muted);text-align:center;padding:4px">No teams added yet (Add at least 3 teams)</div>';
        return;
    }
    list.innerHTML = draftLeagueTeams.map(function(t, idx) {
        var safeCol = getReadableThemeColor(t.color || '#38bdf8');
        return '<div class="lg-team-chip" style="border-left:3.5px solid ' + safeCol + '">' +
            '<div><div style="font-size:11px;font-weight:900;color:' + safeCol + '">🛡️ ' + t.name + '</div>' +
            '<div style="font-size:8px;color:var(--muted)">' + t.squad.map(function(p) { return p.name; }).join(', ') + '</div></div>' +
            '<button class="btn red" style="padding:4px 7px;font-size:8px" onclick="removeDraftLeagueTeam(' + idx + ')">✕</button></div>';
    }).join('');
}

function createLeague() {
    var name = document.getElementById('leagueNameInput').value.trim();
    var mode = document.getElementById('leagueModeSelect') ? document.getElementById('leagueModeSelect').value : '1v1';
    if (!name) return showToast('⚠️ Enter tournament name');
    var resolvedOvers = getResolvedOversValue('leagueOvers', 'customLeagueOversInput');
    if (!resolvedOvers) return showToast('⚠️ Enter valid overs!');

    if (mode === 'team') {
        var selTypeT = document.getElementById('leagueType').value;
        if (selTypeT === 'multi_group' && (draftLeagueTeams.length < 6 || draftLeagueTeams.length > 12)) return showToast('⚠️ Multi-Group requires 6 to 12 teams!');
        if (draftLeagueTeams.length < 3) return showToast('⚠️ Add at least 3 teams for a Team Tournament!');
        var teamNames = draftLeagueTeams.map(function(t) { return t.name; });
        var teamsMap = {};
        draftLeagueTeams.forEach(function(t) { teamsMap[t.name] = t; });
        var newTeamLg = {
            id: 'lg_' + Date.now(),
            name: name,
            mode: 'team',
            overs: resolvedOvers,
            type: document.getElementById('leagueType').value,
            players: teamNames,
            teamsMap: teamsMap,
            standings: {},
            fixtures: [],
            champion: ''
        };
        ensureLeagueStructure(newTeamLg);
        leagues.unshift(newTeamLg);
        draftLeagueTeams = [];
        document.getElementById('leagueNameInput').value = '';
        saveAll(); renderLeagues();
        showToast('🏆 Team Tournament Created with Schedule & Points Table!');
        return;
    }

    var picked = Array.from(document.querySelectorAll('.league-cb:checked')).map(function(cb) {
        var idx = parseInt(cb.value);
        return players[idx] ? players[idx].name : null;
    }).filter(Boolean);
    var selType1 = document.getElementById('leagueType').value;
    if (selType1 === 'multi_group' && (picked.length < 6 || picked.length > 12)) return showToast('⚠️ Multi-Group requires 6 to 12 players!');
    if (picked.length < 3) return showToast('⚠️ Pick at least 3 players');

    var newLg = { id: 'lg_' + Date.now(), name: name, mode: '1v1', overs: resolvedOvers, type: document.getElementById('leagueType').value, players: picked, standings: {}, fixtures: [], champion: '' };
    ensureLeagueStructure(newLg);
    leagues.unshift(newLg);
    document.getElementById('leagueNameInput').value = '';
    saveAll(); renderLeagues();
    showToast('🏆 Tournament Created with Schedule & Points Table!');
}

var pendingLeagueMatchData = null;

function playLeagueFixture(leagueId, fixtureId) {
    var lg = leagues.find(function(x) { return x.id === leagueId; });
    if (!lg) return;
    var fx = lg.fixtures.find(function(f) { return f.id === fixtureId; });
    if (!fx || fx.played) return;

    var lgMode = lg.mode || '1v1';
    pendingLeagueMatchData = {
        leagueId: lg.id,
        fixtureId: fx.id,
        mode: lgMode,
        overs: lg.overs || 2,
        p1: fx.p1,
        p2: fx.p2,
        teamsMap: lg.teamsMap || null
    };

    var stagePill = document.getElementById('leagueFirstBatStagePill');
    if (stagePill) stagePill.textContent = (lgMode === 'team' ? '🛡️ TEAM TOURNAMENT • ' : '⚡ 1v1 TOURNAMENT • ') + (fx.stage || 'MATCH').toUpperCase();
    document.getElementById('leagueFirstBatMatchTitle').textContent = fx.p1 + ' vs ' + fx.p2;

    var grid = document.getElementById('leagueFirstBatCardsGrid');
    if (grid) {
        function buildCard(sideKey, sideName, isP2) {
            var avatarHtml = '', metaText = '';
            if (lgMode === 'team' && lg.teamsMap && lg.teamsMap[sideName]) {
                var tm = lg.teamsMap[sideName];
                var col = getReadableThemeColor(tm.color || (isP2 ? '#0a84ff' : '#f5c542'));
                avatarHtml = '<div class="avatar" style="width:48px;height:48px;font-size:18px;border-color:' + col + ';color:' + col + '">🛡️</div>';
                metaText = (tm.squad ? tm.squad.length : 0) + ' Players Squad';
            } else {
                var plObj = players.find(function(p) { return p.name === sideName; }) || { name: sideName, theme: isP2 ? '#0a84ff' : '#f5c542' };
                var rad = computePlayerRadarMetrics(plObj);
                var c = plObj.career || {};
                avatarHtml = getAvatarHTML(plObj, 48, 16);
                metaText = 'OVR ' + rad.ovr + ' • ' + (c.runs || 0) + 'R';
            }
            return '<div class="first-bat-card ' + (isP2 ? 'p2-accent' : '') + '" onclick="confirmLeagueFirstBatter(\'' + sideKey + '\')">' +
                avatarHtml +
                '<div style="font-size:13px;font-weight:900;color:#fff;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + sideName + '</div>' +
                '<div style="font-size:9px;color:var(--muted);font-weight:800">' + metaText + '</div>' +
                '<div class="fb-cta">🏏 BAT FIRST</div></div>';
        }
        grid.innerHTML = buildCard('p1', fx.p1, false) + buildCard('p2', fx.p2, true);
    }

    document.getElementById('leagueFirstBatModal').classList.add('open');
}

function closeLeagueFirstBatModal() {
    document.getElementById('leagueFirstBatModal').classList.remove('open');
}

function confirmLeagueFirstBatter(choice) {
    if (!pendingLeagueMatchData) return;
    var d = pendingLeagueMatchData;
    closeLeagueFirstBatModal();

    var firstName = (choice === 'p2') ? d.p2 : d.p1;
    var secondName = (choice === 'p2') ? d.p1 : d.p2;

    maxOvers = d.overs || 2;
    isSuperOver = false;
    activeLeagueMatchMeta = { leagueId: d.leagueId, fixtureId: d.fixtureId };

    if (d.mode === 'team' && d.teamsMap && d.teamsMap[firstName] && d.teamsMap[secondName]) {
        var t1 = d.teamsMap[firstName];
        var t2 = d.teamsMap[secondName];
        matchMode = 'team';
        teamWicketRule = 'all_out';
        teamAName = t1.name;
        teamBName = t2.name;
        teamAColor = t1.color || '#4285f4';
        teamBColor = t2.color || '#ff1744';
        teamA = (t1.squad || []).map(function(p) { return createMatchPlayerObj(p); });
        teamB = (t2.squad || []).map(function(p) { return createMatchPlayerObj(p); });
    } else {
        var p1Obj = players.find(function(p) { return p.name === firstName; }) || { id: 'lgp1', name: firstName, theme: '#f5c542' };
        var p2Obj = players.find(function(p) { return p.name === secondName; }) || { id: 'lgp2', name: secondName, theme: '#0a84ff' };
        matchMode = '1v1';
        teamAName = p1Obj.name;
        teamBName = p2Obj.name;
        teamA = [createMatchPlayerObj(p1Obj)];
        teamB = [createMatchPlayerObj(p2Obj)];
    }

    document.getElementById('broadcastModePromptModal').classList.add('open');
    showToast('🏏 ' + firstName + ' bats first vs ' + secondName + '!');
}

function recordLeagueFixtureResult(leagueId, fixtureId, rec) {
    var lg = leagues.find(function(x) { return x.id === leagueId; });
    if (!lg) return;
    ensureLeagueStructure(lg);
    var fx = lg.fixtures.find(function(f) { return f.id === fixtureId; });
    if (!fx || fx.played) return;

    fx.played = true;
    fx.winner = rec.winner;
    fx.scoreSummary = rec.inn1Score + ' vs ' + rec.inn2Score;

    var p1 = fx.p1, p2 = fx.p2;
    if (!lg.standings[p1]) lg.standings[p1] = { p: 0, w: 0, l: 0, pts: 0, runsFor: 0, ballsFor: 0, runsAgainst: 0, ballsAgainst: 0, nrr: 0 };
    if (!lg.standings[p2]) lg.standings[p2] = { p: 0, w: 0, l: 0, pts: 0, runsFor: 0, ballsFor: 0, runsAgainst: 0, ballsAgainst: 0, nrr: 0 };

    var s1 = lg.standings[p1], s2 = lg.standings[p2];
    s1.p += 1; s2.p += 1;

    var maxQuotaBalls = (lg.overs || 2) * 6;
    var inn1IsP1 = (rec.teamA === p1);
    var p1Data = inn1IsP1 ? rec.inn1Data : rec.inn2Data;
    var p2Data = inn1IsP1 ? rec.inn2Data : rec.inn1Data;

    var r1 = p1Data ? p1Data.runs : 0;
    var b1 = p1Data ? Math.max(1, p1Data.balls || maxQuotaBalls) : maxQuotaBalls;
    var r2 = p2Data ? p2Data.runs : 0;
    var b2 = p2Data ? Math.max(1, p2Data.balls || maxQuotaBalls) : maxQuotaBalls;

    s1.runsFor += r1; s1.ballsFor += b1; s1.runsAgainst += r2; s1.ballsAgainst += b2;
    s2.runsFor += r2; s2.ballsFor += b2; s2.runsAgainst += r1; s2.ballsAgainst += b1;

    if (rec.winner.includes(p1)) { s1.w += 1; s1.pts += 2; s2.l += 1; }
    else if (rec.winner.includes(p2)) { s2.w += 1; s2.pts += 2; s1.l += 1; }
    else { s1.pts += 1; s2.pts += 1; }

    [s1, s2].forEach(function(st) {
        var forRate = st.ballsFor > 0 ? (st.runsFor / st.ballsFor) * 6 : 0;
        var agRate = st.ballsAgainst > 0 ? (st.runsAgainst / st.ballsAgainst) * 6 : 0;
        st.nrr = parseFloat((forRate - agRate).toFixed(2));
    });

    if (fx.stage === 'FINAL') {
        lg.champion = getCleanFixtureWinnerName(fx);
        saveAll();
        return;
    }

    var unplayed = lg.fixtures.filter(function(f) { return !f.played; });
    var hasSF = lg.fixtures.some(function(f) { return f.stage === 'SF1' || f.stage === 'SF2'; });
    var hasQ1 = lg.fixtures.some(function(f) { return f.stage === 'Q1'; });
    var hasQ2 = lg.fixtures.some(function(f) { return f.stage === 'Q2'; });
    var hasFinal = lg.fixtures.some(function(f) { return f.stage === 'FINAL'; });

    if (unplayed.length === 0 && !hasFinal) {
        var ranked = Object.keys(lg.standings).sort(function(a, b) {
            if (lg.standings[b].pts !== lg.standings[a].pts) return lg.standings[b].pts - lg.standings[a].pts;
            return lg.standings[b].nrr - lg.standings[a].nrr;
        });

        if (lg.type === 'ipl_playoffs' && ranked.length >= 4) {
            if (!hasQ1) {
                lg.fixtures.push({ id: 'fx_q1_' + Date.now(), p1: ranked[0], p2: ranked[1], played: false, winner: '', scoreSummary: '', stage: 'Q1' });
                lg.fixtures.push({ id: 'fx_elim_' + (Date.now() + 1), p1: ranked[2], p2: ranked[3], played: false, winner: '', scoreSummary: '', stage: 'ELIM' });
                showToast('🔥 IPL PLAYOFFS UNLOCKED: Q1 (#1 vs #2) & ELIMINATOR (#3 vs #4)!');
            } else if (!hasQ2) {
                var q1Fx = lg.fixtures.find(function(f) { return f.stage === 'Q1'; });
                var elFx = lg.fixtures.find(function(f) { return f.stage === 'ELIM'; });
                var q1Win = getCleanFixtureWinnerName(q1Fx);
                var q1Lose = (q1Fx && q1Win) ? (q1Win === q1Fx.p1 ? q1Fx.p2 : q1Fx.p1) : '';
                var elWin = getCleanFixtureWinnerName(elFx);
                if (q1Lose && elWin && q1Lose !== elWin) {
                    lg.fixtures.push({ id: 'fx_q2_' + Date.now(), p1: q1Lose, p2: elWin, played: false, winner: '', scoreSummary: '', stage: 'Q2' });
                    showToast('🔥 QUALIFIER 2 UNLOCKED: ' + q1Lose + ' vs ' + elWin + '!');
                }
            } else {
                var q1Fx2 = lg.fixtures.find(function(f) { return f.stage === 'Q1'; });
                var q2Fx2 = lg.fixtures.find(function(f) { return f.stage === 'Q2'; });
                var fin1 = getCleanFixtureWinnerName(q1Fx2);
                var fin2 = getCleanFixtureWinnerName(q2Fx2);
                if (fin1 && fin2 && fin1 !== fin2) {
                    lg.fixtures.push({ id: 'fx_final_' + Date.now(), p1: fin1, p2: fin2, played: false, winner: '', scoreSummary: '', stage: 'FINAL' });
                    showToast('🏆 GRAND FINAL UNLOCKED: ' + fin1 + ' vs ' + fin2 + '!');
                }
            }
        }
        // Case A: Semi-Finals already played -> Advance winners to GRAND FINAL
        else if (hasSF) {
            var sf1 = lg.fixtures.find(function(f) { return f.stage === 'SF1'; });
            var sf2 = lg.fixtures.find(function(f) { return f.stage === 'SF2'; });
            var f1 = getCleanFixtureWinnerName(sf1);
            var f2 = sf2 ? getCleanFixtureWinnerName(sf2) : (lg.byeFinalist || ranked.find(function(n) { return n !== f1; }) || '');
            if (f1 && f2 && f1 !== f2) {
                lg.fixtures.push({ id: 'fx_final_' + Date.now(), p1: f1, p2: f2, played: false, winner: '', scoreSummary: '', stage: 'FINAL' });
                showToast('🔥 GRAND FINAL UNLOCKED: ' + f1 + ' vs ' + f2 + '!');
            }
        }
        // Multi-Group Crossover Semi-Finals (A#1 vs B#2 & B#1 vs A#2)
        else if (lg.type === 'multi_group' && lg.groups && lg.groups.A && lg.groups.B) {
            function sortPool(arr) {
                return arr.slice().sort(function(x, y) {
                    var sx = lg.standings[x] || { pts: 0, nrr: 0 }, sy = lg.standings[y] || { pts: 0, nrr: 0 };
                    if (sy.pts !== sx.pts) return sy.pts - sx.pts;
                    return sy.nrr - sx.nrr;
                });
            }
            var rA = sortPool(lg.groups.A), rB = sortPool(lg.groups.B);
            if (rA.length >= 2 && rB.length >= 2) {
                lg.fixtures.push({ id: 'fx_sf1_' + Date.now(), p1: rA[0], p2: rB[1], played: false, winner: '', scoreSummary: '', stage: 'SF1' });
                lg.fixtures.push({ id: 'fx_sf2_' + (Date.now() + 1), p1: rB[0], p2: rA[1], played: false, winner: '', scoreSummary: '', stage: 'SF2' });
                showToast('🔥 CROSSOVER SEMI-FINALS UNLOCKED: ' + rA[0] + ' vs ' + rB[1] + ' & ' + rB[0] + ' vs ' + rA[1] + '!');
            }
        }
        // Case B: Group or Opening Knockout finished with 4+ players -> Unlock SEMI-FINAL 1 & SEMI-FINAL 2
        else if (ranked.length >= 4) {
            if (lg.type === 'knockout') {
                var koWinners = lg.fixtures.filter(function(f) { return f.stage === 'Knockout' && f.played; }).map(getCleanFixtureWinnerName).filter(Boolean);
                if (lg.byeFinalist && !koWinners.includes(lg.byeFinalist)) koWinners.push(lg.byeFinalist);
                var sfPool = koWinners.length >= 4 ? koWinners.slice(0, 4) : ranked.slice(0, 4);
                lg.fixtures.push({ id: 'fx_sf1_' + Date.now(), p1: sfPool[0], p2: sfPool[3], played: false, winner: '', scoreSummary: '', stage: 'SF1' });
                lg.fixtures.push({ id: 'fx_sf2_' + (Date.now() + 1), p1: sfPool[1], p2: sfPool[2], played: false, winner: '', scoreSummary: '', stage: 'SF2' });
                showToast('🔥 KNOCKOUT SEMI-FINALS UNLOCKED!');
            } else {
                lg.fixtures.push({ id: 'fx_sf1_' + Date.now(), p1: ranked[0], p2: ranked[3], played: false, winner: '', scoreSummary: '', stage: 'SF1' });
                lg.fixtures.push({ id: 'fx_sf2_' + (Date.now() + 1), p1: ranked[1], p2: ranked[2], played: false, winner: '', scoreSummary: '', stage: 'SF2' });
                showToast('🔥 SEMI-FINALS UNLOCKED: #1 vs #4 & #2 vs #3!');
            }
        }
        // Case C: 3-team tournament -> Top 2 go to GRAND FINAL
        else if (ranked.length >= 2) {
            lg.fixtures.push({ id: 'fx_final_' + Date.now(), p1: ranked[0], p2: ranked[1], played: false, winner: '', scoreSummary: '', stage: 'FINAL' });
            showToast('🔥 GRAND FINAL UNLOCKED: ' + ranked[0] + ' vs ' + ranked[1] + '!');
        }
    }
    saveAll();
}

var leagueViewModes = {};
function setLeagueViewMode(lgId, mode) {
    leagueViewModes[lgId] = mode;
    renderLeagues();
}

function buildLeagueBracketTreeHTML(lg, rankedNames) {
    if (lg.type === 'ipl_playoffs') {
        var q1 = (lg.fixtures || []).find(function(f) { return f.stage === 'Q1'; });
        var el = (lg.fixtures || []).find(function(f) { return f.stage === 'ELIM'; });
        var q2 = (lg.fixtures || []).find(function(f) { return f.stage === 'Q2'; });
        var finIpl = (lg.fixtures || []).find(function(f) { return f.stage === 'FINAL'; });
        function renderIplNode(fx, title, fb1, fb2, isFinal) {
            var n1 = fx ? fx.p1 : (fb1 || 'TBD'), n2 = fx ? fx.p2 : (fb2 || 'TBD');
            var winName = fx && fx.played ? getCleanFixtureWinnerName(fx) : '';
            var w1 = Boolean(winName && winName === n1), w2 = Boolean(winName && winName === n2);
            var foot = (fx && !fx.played)
                ? '<div class="bracket-node-foot"><span>' + title + '</span><button class="btn gold" style="padding:3px 7px;font-size:7.5px;border-radius:8px" onclick="playLeagueFixture(\'' + lg.id + '\',\'' + fx.id + '\')">▶ PLAY</button></div>'
                : (fx && fx.played ? '<div class="bracket-node-foot"><span style="color:var(--emerald);font-weight:900">✓ ' + winName + '</span><span>' + title + '</span></div>' : '<div class="bracket-node-foot"><span>' + title + '</span><span>LOCKED</span></div>');
            return '<div class="bracket-node ' + (isFinal ? 'final-node' : '') + '">' +
                '<div class="bracket-slot ' + (w1 ? 'is-winner' : '') + '"><span class="bracket-slot-name">' + (w1 ? '👑 ' : '') + n1 + '</span>' + (w1 ? '<span class="bracket-slot-tag">WIN</span>' : '') + '</div>' +
                '<div class="bracket-slot ' + (w2 ? 'is-winner' : '') + '"><span class="bracket-slot-name">' + (w2 ? '👑 ' : '') + n2 + '</span>' + (w2 ? '<span class="bracket-slot-tag">WIN</span>' : '') + '</div>' + foot + '</div>';
        }
        var q1W = q1 && q1.played ? getCleanFixtureWinnerName(q1) : 'Winner Q1';
        var q1L = (q1 && q1.played && q1W) ? (q1W === q1.p1 ? q1.p2 : q1.p1) : 'Loser Q1';
        var elW = el && el.played ? getCleanFixtureWinnerName(el) : 'Winner ELIM';
        var q2W = q2 && q2.played ? getCleanFixtureWinnerName(q2) : 'Winner Q2';
        var iplChamp = lg.champion ? '<div class="bracket-champ-pill">🏆 CHAMPION: ' + lg.champion.toUpperCase() + '</div>' : '<div class="bracket-champ-pill" style="opacity:0.65;border-style:dashed">🏆 CHAMPION TBD</div>';
        return '<div class="bracket-view-shell">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
            '<span style="font-size:8px;font-weight:900;color:var(--gold);letter-spacing:0.8px">🏆 IPL PLAYOFF BRACKET</span>' +
            '<span style="font-size:7.5px;color:var(--muted)">Q1 &amp; ELIM → Q2 → FINAL</span></div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:7px">' +
            '<div><div class="bracket-stage-hdr">QUALIFIER 1 (#1 vs #2)</div>' + renderIplNode(q1, 'Q1', rankedNames[0] ? '#1 ' + rankedNames[0] : 'Seed #1', rankedNames[1] ? '#2 ' + rankedNames[1] : 'Seed #2', false) + '</div>' +
            '<div><div class="bracket-stage-hdr" style="color:var(--cyan)">ELIMINATOR (#3 vs #4)</div>' + renderIplNode(el, 'ELIM', rankedNames[2] ? '#3 ' + rankedNames[2] : 'Seed #3', rankedNames[3] ? '#4 ' + rankedNames[3] : 'Seed #4', false) + '</div></div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;align-items:end">' +
            '<div><div class="bracket-stage-hdr" style="color:#fbbf24">QUALIFIER 2</div>' + renderIplNode(q2, 'Q2', q1L, elW, false) + '</div>' +
            '<div><div class="bracket-stage-hdr" style="color:var(--emerald)">🏆 GRAND FINAL</div>' + renderIplNode(finIpl, 'FINAL', q1W, q2W, true) + '</div></div>' +
            '<div style="margin-top:7px">' + iplChamp + '</div></div>';
    }
    var sf1 = (lg.fixtures || []).find(function(f) { return f.stage === 'SF1'; });
    var sf2 = (lg.fixtures || []).find(function(f) { return f.stage === 'SF2'; });
    var fin = (lg.fixtures || []).find(function(f) { return f.stage === 'FINAL'; });

    function renderNode(fx, title, fallbackP1, fallbackP2, isFinal) {
        var n1 = fx ? fx.p1 : (fallbackP1 || 'TBD');
        var n2 = fx ? fx.p2 : (fallbackP2 || 'TBD');
        var winName = fx && fx.played ? getCleanFixtureWinnerName(fx) : '';
        var w1 = Boolean(winName && winName === n1);
        var w2 = Boolean(winName && winName === n2);
        var footHtml = '';
        if (fx && !fx.played) {
            footHtml = '<div class="bracket-node-foot"><span>' + title + '</span><button class="btn gold" style="padding:3px 7px;font-size:7.5px;border-radius:8px" onclick="playLeagueFixture(\'' + lg.id + '\',\'' + fx.id + '\')">▶ PLAY</button></div>';
        } else if (fx && fx.played) {
            footHtml = '<div class="bracket-node-foot"><span style="color:#00e676;font-weight:900">✓ ' + winName + '</span><span>' + title + '</span></div>';
        } else {
            footHtml = '<div class="bracket-node-foot"><span>' + title + '</span><span>LOCKED</span></div>';
        }
        return '<div class="bracket-node ' + (isFinal ? 'final-node' : '') + '">' +
            '<div class="bracket-slot ' + (w1 ? 'is-winner' : '') + '"><span class="bracket-slot-name">' + (w1 ? '👑 ' : '') + n1 + '</span>' + (w1 ? '<span class="bracket-slot-tag">WIN</span>' : '') + '</div>' +
            '<div class="bracket-slot ' + (w2 ? 'is-winner' : '') + '"><span class="bracket-slot-name">' + (w2 ? '👑 ' : '') + n2 + '</span>' + (w2 ? '<span class="bracket-slot-tag">WIN</span>' : '') + '</div>' +
            footHtml + '</div>';
    }

    var is3Team = (lg.players || []).length === 3;
    var sf1P1 = sf1 ? sf1.p1 : (rankedNames[0] ? ('#1 ' + rankedNames[0]) : 'Seed #1');
    var sf1P2 = sf1 ? sf1.p2 : (is3Team ? (rankedNames[1] ? '#2 ' + rankedNames[1] : 'Seed #2') : (rankedNames[3] ? '#4 ' + rankedNames[3] : 'Seed #4'));
    var sf2P1 = sf2 ? sf2.p1 : (is3Team ? (lg.byeFinalist || rankedNames[2] || 'Direct Seed') : (rankedNames[1] ? '#2 ' + rankedNames[1] : 'Seed #2'));
    var sf2P2 = sf2 ? sf2.p2 : (is3Team ? 'BYE TO FINAL' : (rankedNames[2] ? '#3 ' + rankedNames[2] : 'Seed #3'));

    var finP1 = fin ? fin.p1 : (sf1 && sf1.played ? getCleanFixtureWinnerName(sf1) : 'Winner SF 1');
    var finP2 = fin ? fin.p2 : (sf2 && sf2.played ? getCleanFixtureWinnerName(sf2) : (is3Team ? (lg.byeFinalist || 'Direct Finalist') : 'Winner SF 2'));

    var champPill = lg.champion
        ? '<div class="bracket-champ-pill">🏆 CHAMPION: ' + lg.champion.toUpperCase() + '</div>'
        : '<div class="bracket-champ-pill" style="opacity:0.65;border-style:dashed">🏆 CHAMPION TBD</div>';

    return '<div class="bracket-view-shell">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
        '<span style="font-size:8px;font-weight:900;color:var(--gold);letter-spacing:0.8px">🌿 KNOCKOUT PLAYOFF BRACKET</span>' +
        '<span style="font-size:7.5px;color:var(--muted)">SF1 &amp; SF2 → GRAND FINAL</span></div>' +
        '<div class="bracket-tree-grid">' +
            '<div class="bracket-col-sf">' +
                '<div><div class="bracket-stage-hdr">SEMI-FINAL 1</div>' + renderNode(sf1, 'SF 1', sf1P1, sf1P2, false) + '</div>' +
                '<div><div class="bracket-stage-hdr">' + (is3Team && !sf2 ? 'DIRECT FINALIST' : 'SEMI-FINAL 2') + '</div>' + renderNode(sf2, is3Team && !sf2 ? 'BYE' : 'SF 2', sf2P1, sf2P2, false) + '</div>' +
            '</div>' +
            '<div class="bracket-connectors"></div>' +
            '<div class="bracket-col-final">' +
                '<div><div class="bracket-stage-hdr" style="color:#00e676">🏆 GRAND FINAL</div>' + renderNode(fin, 'FINAL', finP1, finP2, true) + '</div>' +
                champPill +
            '</div>' +
        '</div></div>';
}

function renderLeagues() {
    var checklist = document.getElementById('leaguePlayerChecklist');
    if (checklist) {
        if (!players.length) {
            checklist.innerHTML = '<div style="text-align:center;padding:10px;font-size:10px;color:var(--muted)">Add players in Players tab first!</div>';
        } else {
            checklist.innerHTML = '<div style="display:flex;flex-direction:column;gap:6px">' + players.map(function(p, i) {
                var c = p.career || {};
                return '<div class="adv-pick-card" id="pickCard_LG_' + i + '" onclick="toggleLeaguePickCard(' + i + ')">' +
                    '<input type="checkbox" class="league-cb" id="cb_LG_' + i + '" value="' + i + '" style="display:none;pointer-events:none">' +
                    '<div style="display:flex;align-items:center;gap:8px">' + getAvatarHTML(p, 30, 10) +
                    '<div><div style="font-size:11px;font-weight:900;color:var(--text)">' + p.name + '</div><div style="font-size:8px;color:var(--muted)">Runs: ' + (c.runs || 0) + ' • Wkts: ' + (c.wickets || 0) + '</div></div></div><div class="adv-pick-check">✓</div></div>';
            }).join('') + '</div>';
        }
    }
    renderLeagueTeamSquadPicker();

    var list = document.getElementById('leaguesList'), empty = document.getElementById('noLeagues'), badge = document.getElementById('leagueCountBadge');
    if (badge) badge.textContent = leagues.length;
    if (!list) return;
    if (!leagues.length) { list.innerHTML = ''; if (empty) empty.style.display = 'block'; return; }
    if (empty) empty.style.display = 'none';

    list.innerHTML = leagues.map(function(lg, idx) {
        ensureLeagueStructure(lg);
        var isTeamLg = (lg.mode === 'team');
        var rankedNames = Object.keys(lg.standings).sort(function(a, b) {
            if (lg.standings[b].pts !== lg.standings[a].pts) return lg.standings[b].pts - lg.standings[a].pts;
            return lg.standings[b].nrr - lg.standings[a].nrr;
        });

        var topRunsName = '', topRunsVal = 0, topBowlName = '', topBowlVal = 0;
        rankedNames.forEach(function(pName) {
            var st = lg.standings[pName] || {};
            if ((st.runsFor || 0) > topRunsVal) { topRunsVal = st.runsFor || 0; topRunsName = pName; }
            if (!isTeamLg) {
                var regPl = players.find(function(x) { return (x.name || '').trim().toLowerCase() === (pName || '').trim().toLowerCase(); });
                var wVal = (regPl && regPl.career) ? (regPl.career.wickets || 0) : 0;
                if (wVal > topBowlVal) { topBowlVal = wVal; topBowlName = pName; }
            } else if (st.p > 0) {
                var agRate = st.ballsAgainst > 0 ? (st.runsAgainst / st.ballsAgainst) * 6 : 99;
                if (topBowlName === '' || agRate < topBowlVal) { topBowlVal = agRate; topBowlName = pName; }
            }
        });

        var tableRows = rankedNames.map(function(pName, rIdx) {
            var st = lg.standings[pName];
            var nrrStr = (st.nrr >= 0 ? '+' : '') + (st.nrr || 0).toFixed(2);
            var qBadge = rIdx < 2 ? '<span style="color:var(--gold);font-size:8px;margin-left:3px">★Q</span>' : '';
            var batIcon = (topRunsVal > 0 && pName === topRunsName) ? ' <span title="Top Scorer" style="font-size:9px">🏏</span>' : '';
            var bowlIcon = (topBowlName && pName === topBowlName && (isTeamLg ? st.p > 0 : topBowlVal > 0)) ? ' <span title="Best Bowling" style="font-size:9px">🎯</span>' : '';
            return '<tr><td><b>#' + (rIdx + 1) + ' ' + pName + '</b>' + qBadge + batIcon + bowlIcon + '</td><td>' + st.p + '</td><td>' + st.w + '</td><td>' + st.l + '</td><td style="color:' + (st.nrr >= 0 ? '#00e676' : '#ff4d6d') + ';font-weight:800">' + nrrStr + '</td><td><b style="color:var(--gold)">' + st.pts + '</b></td></tr>';
        }).join('');

        var fixturesHtml = (lg.fixtures || []).map(function(fx) {
            var isFinal = fx.stage === 'FINAL';
            var stageBadge = '<span class="badge ' + (isFinal ? 'gold' : 'dark') + '" style="font-size:7px">' + (fx.stage || 'Match') + '</span>';
            if (fx.played) {
                return '<div style="padding:7px 9px;background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:10px;margin-bottom:5px;display:flex;justify-content:space-between;align-items:center">' +
                    '<div><div>' + stageBadge + ' <b style="font-size:10px">' + fx.p1 + ' vs ' + fx.p2 + '</b></div>' +
                    '<div style="font-size:8px;color:#00e676;font-weight:800;margin-top:2px">🏆 ' + fx.winner + ' (' + fx.scoreSummary + ')</div></div>' +
                    '<span class="badge dark" style="color:#00e676">✓ DONE</span></div>';
            }
            return '<div style="padding:7px 9px;background:var(--pill-bg);border:1px solid ' + (isFinal ? 'var(--gold)' : 'var(--border)') + ';border-radius:10px;margin-bottom:5px;display:flex;justify-content:space-between;align-items:center">' +
                '<div>' + stageBadge + ' <b style="font-size:11px;margin-left:4px">' + fx.p1 + ' vs ' + fx.p2 + '</b></div>' +
                '<button class="btn gold" style="padding:5px 10px;font-size:9px" onclick="playLeagueFixture(\'' + lg.id + '\',\'' + fx.id + '\')">▶ PLAY</button></div>';
        }).join('');

        var awardsHtml = '';
        if (lg.champion) {
            var bestBatName = '-', bestBatRuns = 0, bestBowlName = '-', bestBowlWkts = 0;
            if (isTeamLg && lg.teamsMap) {
                Object.keys(lg.teamsMap).forEach(function(tn) {
                    (lg.teamsMap[tn].squad || []).forEach(function(sp) {
                        var reg = players.find(function(x) { return matchPlayerIdentity(sp, x); });
                        var c = (reg && reg.career) ? reg.career : {};
                        if ((c.runs || 0) > bestBatRuns) { bestBatRuns = c.runs || 0; bestBatName = sp.name; }
                        if ((c.wickets || 0) > bestBowlWkts) { bestBowlWkts = c.wickets || 0; bestBowlName = sp.name; }
                    });
                });
            } else {
                (lg.players || []).forEach(function(pn) {
                    var reg = players.find(function(x) { return (x.name || '').trim().toLowerCase() === (pn || '').trim().toLowerCase(); });
                    var c = (reg && reg.career) ? reg.career : {};
                    if ((c.runs || 0) > bestBatRuns) { bestBatRuns = c.runs || 0; bestBatName = pn; }
                    if ((c.wickets || 0) > bestBowlWkts) { bestBowlWkts = c.wickets || 0; bestBowlName = pn; }
                });
            }
            awardsHtml = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:9px">' +
                '<div class="trophy-award-card golden-bat"><div style="font-size:16px;line-height:1">🏏</div><div style="font-size:7px;color:var(--gold);font-weight:900;letter-spacing:0.7px;margin-top:2px">GOLDEN BAT AWARD</div><div style="font-size:10.5px;font-weight:900;margin-top:2px">' + bestBatName + '</div><div style="font-size:8.5px;color:var(--gold);font-weight:800">' + bestBatRuns + ' RUNS</div></div>' +
                '<div class="trophy-award-card golden-ball"><div style="font-size:16px;line-height:1">🎯</div><div style="font-size:7px;color:var(--cyan);font-weight:900;letter-spacing:0.7px;margin-top:2px">GOLDEN BALL AWARD</div><div style="font-size:10.5px;font-weight:900;margin-top:2px">' + bestBowlName + '</div><div style="font-size:8.5px;color:var(--cyan);font-weight:800">' + bestBowlWkts + ' WKTS</div></div></div>';
        }
        var champBanner = lg.champion ? ('<div class="champ-ribbon-stage"><div class="champ-ribbon-badge">🏆 TOURNAMENT CHAMPION</div><div class="champ-name-hero"><span class="champ-crown-anim">👑</span> ' + lg.champion.toUpperCase() + ' <span class="champ-crown-anim">🏆</span></div></div>' + awardsHtml) : '';

        var activeLgView = leagueViewModes[lg.id] || (lg.type === 'knockout' ? 'bracket' : 'table');
        var viewToggleBar = '<div style="display:grid;grid-template-columns:1fr 1fr auto auto;gap:5px;margin-bottom:8px">' +
            '<button type="button" class="btn light ' + (activeLgView === 'table' ? 'active' : '') + '" style="padding:6px 6px;font-size:8.5px" onclick="setLeagueViewMode(\'' + lg.id + '\',\'table\')">📊 TABLE</button>' +
            '<button type="button" class="btn light ' + (activeLgView === 'bracket' ? 'active' : '') + '" style="padding:6px 6px;font-size:8.5px" onclick="setLeagueViewMode(\'' + lg.id + '\',\'bracket\')">🌿 BRACKET</button>' +
            '<button type="button" class="btn light" style="padding:6px 7px;font-size:8.5px;border-color:var(--border-hi);color:var(--cyan)" onclick="openNrrSimulatorModal(\'' + lg.id + '\')" title="NRR What-If Simulator">🧮 NRR</button>' +
            '<button type="button" class="btn gold" style="padding:6px 8px;font-size:8.5px" onclick="exportLeaguePosterPNG(\'' + lg.id + '\')" title="Export Tournament Poster PNG">🖼️ PNG</button></div>';

        var groupTablesHtml = '';
        if (lg.type === 'multi_group' && lg.groups && lg.groups.A && lg.groups.B) {
            function buildPoolTbl(poolTitle, poolList, accentCol) {
                var sortedP = poolList.slice().sort(function(a, b) {
                    var sa = lg.standings[a] || { pts: 0, nrr: 0 }, sb = lg.standings[b] || { pts: 0, nrr: 0 };
                    if (sb.pts !== sa.pts) return sb.pts - sa.pts;
                    return sb.nrr - sa.nrr;
                });
                var rowsP = sortedP.map(function(pName, rIdx) {
                    var st = lg.standings[pName] || { p: 0, w: 0, l: 0, nrr: 0, pts: 0 };
                    var nrrStr = (st.nrr >= 0 ? '+' : '') + (st.nrr || 0).toFixed(2);
                    var qBadge = rIdx < 2 ? '<span style="color:var(--gold);font-size:8px;margin-left:3px">★Q</span>' : '';
                    return '<tr><td style="font-weight:900;color:' + (rIdx < 2 ? accentCol : 'var(--text)') + '">' + (rIdx + 1) + '. ' + pName + qBadge + '</td><td>' + st.p + '</td><td>' + st.w + '</td><td>' + st.l + '</td><td style="color:' + (st.nrr >= 0 ? 'var(--emerald)' : 'var(--red)') + '">' + nrrStr + '</td><td><b>' + st.pts + '</b></td></tr>';
                }).join('');
                return '<div style="font-size:8.5px;font-weight:900;color:' + accentCol + ';margin:6px 0 3px;letter-spacing:0.8px">' + poolTitle + ' (TOP 2 → CROSSOVER SF)</div>' +
                    '<table class="pro-score-table" style="margin-bottom:8px"><thead><tr><th>' + (isTeamLg ? 'TEAM' : 'PLAYER') + '</th><th>P</th><th>W</th><th>L</th><th>NRR</th><th>PTS</th></tr></thead><tbody>' + rowsP + '</tbody></table>';
            }
            groupTablesHtml = buildPoolTbl('GROUP A', lg.groups.A, 'var(--gold)') + buildPoolTbl('GROUP B', lg.groups.B, 'var(--cyan)');
        }
        var tableViewBody = (groupTablesHtml || (
            '<div style="font-size:9px;font-weight:900;color:var(--cyan);margin-bottom:4px">📊 POINTS TABLE (WITH NRR)</div>' +
            '<table class="pro-score-table" style="margin-bottom:10px"><thead><tr><th>' + (isTeamLg ? 'TEAM' : 'PLAYER') + '</th><th>P</th><th>W</th><th>L</th><th>NRR</th><th>PTS</th></tr></thead><tbody>' + tableRows + '</tbody></table>')) +
            '<div style="font-size:9px;font-weight:900;color:var(--gold);margin-bottom:5px">⚔️ TOURNAMENT FIXTURES</div>' +
            '<div style="max-height:195px;overflow-y:auto">' + fixturesHtml + '</div>';

        var bracketViewBody = buildLeagueBracketTreeHTML(lg, rankedNames) +
            '<div style="font-size:8.5px;font-weight:900;color:var(--muted);margin:8px 0 4px">ALL FIXTURES</div>' +
            '<div style="max-height:140px;overflow-y:auto">' + fixturesHtml + '</div>';

        return '<div class="glass" style="padding:12px;margin-bottom:10px;border:1.5px solid ' + (isTeamLg ? 'var(--cyan)' : 'var(--gold)') + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
            '<div><div style="font-size:13px;font-weight:900;color:' + (isTeamLg ? 'var(--cyan)' : 'var(--gold)') + '">' + (isTeamLg ? '🛡️ ' : '🏆 ') + lg.name + '</div><div style="font-size:8px;color:var(--muted)">' + lg.players.length + (isTeamLg ? ' Teams' : ' Players') + ' • ' + lg.overs + ' Overs • ' + (lg.type === 'knockout' ? 'Knockout Bracket' : 'League + Playoffs') + '</div></div>' +
            '<button class="btn red" style="padding:4px 8px;font-size:8px" onclick="deleteLeagueByIdx(' + idx + ')">🗑️</button></div>' +
            champBanner + viewToggleBar + (activeLgView === 'bracket' ? bracketViewBody : tableViewBody) + '</div>';
    }).join('');
}

function deleteLeagueByIdx(idx) {
    if (!leagues[idx]) return;
    openCustomConfirm('🗑️', 'DELETE LEAGUE?', 'Remove tournament "' + leagues[idx].name + '"?', 'DELETE', function() {
        leagues.splice(idx, 1);
        saveAll(); renderLeagues();
        showToast('🗑️ League removed');
    });
}

/* ================== 1:1 HD ESPORTS / BROADCAST MATCH POSTER (1080x1080) ================== */
function drawRoundedRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function fitPosterText(ctx, text, maxW, baseSize, fontWeight, fontFamily) {
    var sz = baseSize;
    while (sz > 18) {
        ctx.font = fontWeight + ' ' + sz + 'px ' + fontFamily;
        if (ctx.measureText(text).width <= maxW) break;
        sz -= 2;
    }
    return sz;
}

function openCertificateModal(idx) {
    var m = matchHistory[idx]; if (!m) return;
    var mvp = m.mvp || computeMatchMVP(m);
    var c = document.getElementById('certificateCanvas');
    if (!c) return;
    c.width = 1080; c.height = 1080;
    var ctx = c.getContext('2d');

    // 1. Deep Stadium Midnight Gradient Base
    var bgGrad = ctx.createLinearGradient(0, 0, 1080, 1080);
    bgGrad.addColorStop(0, '#04060f');
    bgGrad.addColorStop(0.5, '#0b132b');
    bgGrad.addColorStop(1, '#050712');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 1080);

    // 2. Twin Stadium Floodlight Glows
    var gGold = ctx.createRadialGradient(220, 180, 20, 220, 180, 520);
    gGold.addColorStop(0, 'rgba(245, 197, 66, 0.28)');
    gGold.addColorStop(1, 'rgba(245, 197, 66, 0)');
    ctx.fillStyle = gGold; ctx.fillRect(0, 0, 1080, 1080);

    var gCyan = ctx.createRadialGradient(880, 860, 20, 880, 860, 520);
    gCyan.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
    gCyan.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = gCyan; ctx.fillRect(0, 0, 1080, 1080);

    // 3. Subtle Broadcast Diagonal Light Beams
    ctx.save();
    ctx.globalAlpha = 0.055;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(0, 240); ctx.lineTo(360, 0); ctx.lineTo(520, 0); ctx.lineTo(0, 410); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(1080, 620); ctx.lineTo(640, 1080); ctx.lineTo(800, 1080); ctx.lineTo(1080, 790); ctx.closePath(); ctx.fill();
    ctx.restore();

    // 4. Outer Pro Frame & Corner Accent Brackets
    drawRoundedRectPath(ctx, 28, 28, 1024, 1024, 34);
    ctx.strokeStyle = 'rgba(245, 197, 66, 0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 6;
    // Top-left & Bottom-right L-brackets
    ctx.beginPath(); ctx.moveTo(46, 108); ctx.lineTo(46, 46); ctx.lineTo(108, 46); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(972, 46); ctx.lineTo(1034, 46); ctx.lineTo(1034, 108); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(46, 972); ctx.lineTo(46, 1034); ctx.lineTo(108, 1034); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(972, 1034); ctx.lineTo(1034, 1034); ctx.lineTo(1034, 972); ctx.stroke();

    // 5. Header Pill & Title
    drawRoundedRectPath(ctx, 315, 62, 450, 44, 22);
    ctx.fillStyle = 'rgba(245, 197, 66, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 197, 66, 0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5c542';
    ctx.font = '900 20px Outfit, sans-serif';
    ctx.fillText('⚡ CRIC CLASH  •  OFFICIAL MATCH CARD', 540, 91);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 20px Outfit, sans-serif';
    ctx.fillText((m.date || '') + '   •   ' + (m.mode ? m.mode.toUpperCase() : 'CLASH') + ' EDITION', 540, 142);

    // 6. Hero Winner Banner
    drawRoundedRectPath(ctx, 68, 166, 944, 152, 26);
    var winGrad = ctx.createLinearGradient(68, 166, 1012, 318);
    winGrad.addColorStop(0, 'rgba(0, 230, 118, 0.20)');
    winGrad.addColorStop(0.5, 'rgba(16, 185, 129, 0.12)');
    winGrad.addColorStop(1, 'rgba(245, 197, 66, 0.18)');
    ctx.fillStyle = winGrad;
    ctx.fill();
    ctx.strokeStyle = '#00e676';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    var winTxt = '🏆 ' + (m.winner || 'MATCH COMPLETED').toUpperCase();
    fitPosterText(ctx, winTxt, 890, 48, '900', '"Space Grotesk", sans-serif');
    ctx.fillStyle = '#00e676';
    ctx.fillText(winTxt, 540, 236);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 25px Outfit, sans-serif';
    ctx.fillText(m.margin || 'Championship Clash Result', 540, 286);

    // 7. Side-by-Side VS Scoreboard Cards
    var hasTwoInnings = Boolean(m.inn2Score);
    var teamAWon = m.winner && m.winner.includes(m.teamA);
    var teamBWon = m.winner && m.winner.includes(m.teamB);

    if (hasTwoInnings) {
        // Left Card (Team A)
        drawRoundedRectPath(ctx, 68, 344, 446, 200, 24);
        ctx.fillStyle = teamAWon ? 'rgba(245, 197, 66, 0.14)' : 'rgba(255, 255, 255, 0.05)';
        ctx.fill();
        ctx.strokeStyle = teamAWon ? '#f5c542' : 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = teamAWon ? 3.5 : 2;
        ctx.stroke();

        var nameA = (teamAWon ? '👑 ' : '') + (m.teamA || 'TEAM A').toUpperCase();
        fitPosterText(ctx, nameA, 400, 28, '900', 'Outfit, sans-serif');
        ctx.fillStyle = '#f5c542';
        ctx.fillText(nameA, 291, 405);

        fitPosterText(ctx, m.inn1Score || '0/0', 410, 50, '900', '"Space Grotesk", sans-serif');
        ctx.fillStyle = '#ffffff';
        ctx.fillText(m.inn1Score || '0/0', 291, 492);

        // Right Card (Team B)
        drawRoundedRectPath(ctx, 566, 344, 446, 200, 24);
        ctx.fillStyle = teamBWon ? 'rgba(56, 189, 248, 0.16)' : 'rgba(255, 255, 255, 0.05)';
        ctx.fill();
        ctx.strokeStyle = teamBWon ? '#38bdf8' : 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = teamBWon ? 3.5 : 2;
        ctx.stroke();

        var nameB = (teamBWon ? '👑 ' : '') + (m.teamB || 'TEAM B').toUpperCase();
        fitPosterText(ctx, nameB, 400, 28, '900', 'Outfit, sans-serif');
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(nameB, 789, 405);

        fitPosterText(ctx, m.inn2Score, 410, 50, '900', '"Space Grotesk", sans-serif');
        ctx.fillStyle = '#ffffff';
        ctx.fillText(m.inn2Score, 789, 492);

        // Center VS Circle Badge
        ctx.beginPath(); ctx.arc(540, 444, 34, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a'; ctx.fill();
        ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = '#f5c542';
        ctx.font = '900 24px "Space Grotesk", sans-serif';
        ctx.fillText('VS', 540, 453);
    } else {
        drawRoundedRectPath(ctx, 68, 344, 944, 200, 24);
        ctx.fillStyle = 'rgba(245, 197, 66, 0.12)';
        ctx.fill();
        ctx.strokeStyle = '#f5c542';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#f5c542';
        ctx.font = '900 32px Outfit, sans-serif';
        ctx.fillText((m.teamA || 'SOLO FFA').toUpperCase() + '  •  ' + (m.teamB || ''), 540, 408);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 58px "Space Grotesk", sans-serif';
        ctx.fillText(m.inn1Score || 'COMPLETED', 540, 492);
    }

    // 8. MVP Spotlight Panel
    drawRoundedRectPath(ctx, 68, 570, 944, 210, 26);
    var mvpGrad = ctx.createLinearGradient(68, 570, 1012, 780);
    mvpGrad.addColorStop(0, 'rgba(245, 197, 66, 0.18)');
    mvpGrad.addColorStop(0.55, 'rgba(168, 85, 247, 0.14)');
    mvpGrad.addColorStop(1, 'rgba(56, 189, 248, 0.16)');
    ctx.fillStyle = mvpGrad;
    ctx.fill();
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = '#f5c542';
    ctx.font = '900 22px Outfit, sans-serif';
    ctx.fillText('🏅  PLAYER OF THE MATCH (MVP)', 540, 616);

    var mvpNameTxt = (mvp.name || 'MVP').toUpperCase();
    fitPosterText(ctx, mvpNameTxt, 860, 56, '900', '"Space Grotesk", sans-serif');
    ctx.fillStyle = '#ffffff';
    ctx.fillText(mvpNameTxt, 540, 688);

    ctx.fillStyle = '#00e676';
    ctx.font = '800 28px Outfit, sans-serif';
    ctx.fillText('🏏 ' + (mvp.runs || 0) + ' (' + (mvp.balls || 0) + ')   •   🎯 ' + (mvp.wkts || 0) + ' WICKETS   •   ⚡ ' + (mvp.pts || 0) + ' IMPACT PTS', 540, 744);

    // 9. Bottom 3-Column Match Highlights Strip
    var allBats = [], allBowls = [], total4s = 0, total6s = 0;
    if (m.mode === 'ffa' && m.ffaData) {
        allBats = m.ffaData.slice(); allBowls = m.ffaData.slice();
    } else {
        if (m.inn1Data) { allBats = allBats.concat(m.inn1Data.batting || []); allBowls = allBowls.concat(m.inn1Data.bowling || []); }
        if (m.inn2Data) { allBats = allBats.concat(m.inn2Data.batting || []); allBowls = allBowls.concat(m.inn2Data.bowling || []); }
    }
    allBats.forEach(function(b) { total4s += (b.fours || 0); total6s += (b.sixes || 0); });
    allBats.sort(function(a, b) { return (b.runs || 0) - (a.runs || 0); });
    allBowls.sort(function(a, b) {
        if ((b.wicketsTaken || 0) !== (a.wicketsTaken || 0)) return (b.wicketsTaken || 0) - (a.wicketsTaken || 0);
        return (a.runsConceded || 0) - (b.runsConceded || 0);
    });

    var topBatStr = allBats[0] ? (allBats[0].name + ' ' + allBats[0].runs + '(' + allBats[0].balls + ')') : '-';
    var topBowlStr = allBowls[0] ? (allBowls[0].name + ' ' + allBowls[0].wicketsTaken + '-' + allBowls[0].runsConceded) : '-';
    var bndStr = total4s + ' FOURS  •  ' + total6s + ' SIXES';

    var tiles = [
        { x: 68,  lbl: '🏏 TOP BATTER',  val: topBatStr,  col: '#f5c542' },
        { x: 390, lbl: '🎯 TOP BOWLER',  val: topBowlStr, col: '#38bdf8' },
        { x: 712, lbl: '💥 BOUNDARIES',  val: bndStr,     col: '#00e676' }
    ];
    tiles.forEach(function(t) {
        drawRoundedRectPath(ctx, t.x, 804, 300, 146, 20);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = '900 18px Outfit, sans-serif';
        ctx.fillText(t.lbl, t.x + 150, 846);

        fitPosterText(ctx, t.val, 268, 25, '900', 'Outfit, sans-serif');
        ctx.fillStyle = t.col;
        ctx.fillText(t.val, t.x + 150, 902);
    });

    // 10. Footer Brand Line
    ctx.fillStyle = '#f5c542';
    ctx.font = '900 22px "Space Grotesk", sans-serif';
    ctx.fillText('CRIC CLASH  •  PRO CRICKET SCORER', 540, 1004);

    document.getElementById('certificateModal').classList.add('open');
}

function closeCertificate() { document.getElementById('certificateModal').classList.remove('open'); }
function downloadCertificate() {
    var c = document.getElementById('certificateCanvas'), a = document.createElement('a');
    a.download = 'cric-clash-poster-1x1-' + Date.now() + '.png';
    a.href = c.toDataURL('image/png');
    a.click();
    showToast('📥 1:1 HD Match Poster Saved!');
}
function shareCertificateWhatsApp() {
    var c = document.getElementById('certificateCanvas');
    if (navigator.canShare && c.toBlob) {
        c.toBlob(function(blob) {
            var file = new File([blob], 'cric-clash-poster-1x1.png', { type: 'image/png' });
            if (navigator.canShare({ files: [file] })) {
                navigator.share({ title: 'CRIC CLASH Match Poster', text: 'Check out our CRIC CLASH match result!', files: [file] }).catch(function() {});
                return;
            }
            downloadCertificate();
        });
    } else {
        downloadCertificate();
    }
}

/* ================== FULL LIVE SPECTATOR TV, QR, AUTH & CLOUD RESTORE ================== */
function isOnlineLiveMatchRunning() {
    return Boolean(matchActive && liveBroadcastPrivacy !== 'offline' && hostRoomCode);
}

function syncSpectatorHostPanelUI() {
    var disp = document.getElementById('hostRoomCodeDisplay');
    var notice = document.getElementById('spectatorNoMatchNotice');
    var qrBox = document.getElementById('spectatorQRBox');
    var qrImg = document.getElementById('spectatorQRImg');
    var urlBox = document.getElementById('spectatorDirectUrlBox');
    var actionsWrap = document.getElementById('spectatorHostActionsWrap');

    if (isOnlineLiveMatchRunning()) {
        var shareUrl = window.location.origin + window.location.pathname + '?room=' + hostRoomCode;
        if (disp) disp.textContent = '#' + hostRoomCode;
        if (notice) notice.style.display = 'none';
        if (urlBox) { urlBox.style.display = 'block'; urlBox.textContent = shareUrl; }
        if (qrBox && qrImg) {
            qrBox.style.display = 'inline-block';
            qrImg.src = 'https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=' + encodeURIComponent(shareUrl);
        }
        if (actionsWrap) actionsWrap.style.display = 'grid';
    } else {
        if (disp) disp.textContent = matchActive ? 'OFFLINE MATCH' : 'NO LIVE MATCH';
        if (notice) {
            notice.style.display = 'block';
            notice.innerHTML = matchActive
                ? 'This match is in <b>Offline Mode</b>. Start a <b>Public</b> or <b>Private</b> Live Match to generate a QR code &amp; shareable link.'
                : 'Start a <b>Public</b> or <b>Private</b> Live Match first to generate a Live Room QR code &amp; shareable link.';
        }
        if (qrBox) qrBox.style.display = 'none';
        if (urlBox) urlBox.style.display = 'none';
        if (actionsWrap) actionsWrap.style.display = 'none';
    }
}

function openSpectatorHub() {
    syncSpectatorHostPanelUI();
    document.getElementById('spectatorModal').classList.add('open');
    loadActiveBroadcastRooms();
}
function closeSpectatorHub() { document.getElementById('spectatorModal').classList.remove('open'); }

function copySpectatorRoomUrl() {
    if (!isOnlineLiveMatchRunning()) return showToast('⚠️ Start a Public or Private Live Match first!');
    var shareUrl = window.location.origin + window.location.pathname + '?room=' + hostRoomCode;
    navigator.clipboard.writeText('🏏 Watch CRIC CLASH Live!\nRoom Code: #' + hostRoomCode + '\nLink: ' + shareUrl)
        .then(function() { showToast('📋 Live Room Link Copied!'); });
}

function startHostingRoom(silent) {
    if (!matchActive && !silent) {
        syncSpectatorHostPanelUI();
        return showToast('⚠️ Start a Public or Private Live Match first!');
    }
    if (liveBroadcastPrivacy === 'offline') {
        syncSpectatorHostPanelUI();
        if (!silent) showToast('📴 Offline match cannot host a live room');
        return;
    }
    if (!hostRoomCode) hostRoomCode = String(Math.floor(1000 + Math.random() * 9000));
    localStorage.setItem('cric_host_room', hostRoomCode);
    syncSpectatorHostPanelUI();
    pushLiveRoomUpdate(false);
    startRoomReactionsListener(hostRoomCode);
    startLivePollListener(hostRoomCode, 'host');
    startLiveChantsListener(hostRoomCode, 'host');
    if (!silent) showToast('📡 Room #' + hostRoomCode + ' Ready!');
}

function buildCompactLiveInningsSnapshot(teamLabel, runs, wkts, legalB, extrasVal, fowArr, batArr, bowlArr, ballsLog) {
    return {
        teamName: teamLabel || 'Team',
        runs: runs || 0,
        wickets: wkts || 0,
        overs: formatOvers(legalB || 0),
        extras: extrasVal || 0,
        fow: (fowArr || []).slice(-12),
        allBalls: (ballsLog || []).slice(-120),
        batting: (batArr || []).map(function(p) {
            return { name: p.name, runs: p.runs || 0, balls: p.balls || 0, fours: p.fours || 0, sixes: p.sixes || 0, howOut: p.out ? (p.howOut || 'out') : 'not out' };
        }),
        bowling: (bowlArr || []).map(function(bw) {
            return { name: bw.name, ballsBowled: bw.ballsBowled || 0, runsConceded: bw.runsConceded || 0, wicketsTaken: bw.wicketsTaken || 0 };
        })
    };
}

function pushLiveRoomUpdate(isPaused) {
    if (!database || !hostRoomCode || liveBroadcastPrivacy === 'offline' || (!matchActive && !isPaused)) return;
    if (!teamAName || !teamBName || teamAName === 'undefined') return;
    var totalRuns = getTotalRuns(), legalBalls = getLegalBallsCount();
    var crr = legalBalls > 0 ? ((totalRuns / legalBalls) * 6).toFixed(2) : '0.00';
    var targetInfo = (isSecondInnings && matchMode !== 'ffa') ? ('Target: ' + targetToWin + ' • Need ' + Math.max(0, targetToWin - totalRuns)) : ('CRR: ' + crr);
    var nsObj = (nonStriker !== -1 && battingTeam[nonStriker]) ? battingTeam[nonStriker] : null;
    var winProb = computeAccurateWinProbability(totalRuns, legalBalls);

    var liveCurrentInn = buildCompactLiveInningsSnapshot(
        isSecondInnings ? teamBName : teamAName,
        totalRuns, wicketsDown, legalBalls, (widesCount + noBallsCount), fowList, battingTeam, bowlingTeam, allBalls
    );
    var liveInn1 = (isSecondInnings && innings1)
        ? buildCompactLiveInningsSnapshot(innings1.teamName, innings1.runs, innings1.wickets, innings1.balls, innings1.extras, innings1.fow, innings1.batting, innings1.bowling, innings1.allBalls)
        : liveCurrentInn;
    var liveInn2 = isSecondInnings ? liveCurrentInn : null;

    try {
        database.ref('live_rooms/' + hostRoomCode).set({
            roomCode: hostRoomCode,
            privacy: liveBroadcastPrivacy,
            matchMode: matchMode,
            isSuperOver: !!isSuperOver,
            ended: false,
            aborted: false,
            paused: !!isPaused,
            pausedAt: isPaused ? Date.now() : null,
            teamA: teamAName,
            teamB: teamBName,
            battingTeam: isSecondInnings ? teamBName : teamAName,
            score: totalRuns + '/' + wicketsDown,
            overs: formatOvers(legalBalls) + '/' + (maxOvers === 999 ? '∞' : maxOvers),
            crr: crr,
            targetInfo: targetInfo,
            chaseEquation: (isSecondInnings && matchMode !== 'ffa' && maxOvers !== 999) ? computeLiveChaseEquationText(Math.max(0, targetToWin - totalRuns), Math.max(0, (isSuperOver ? 6 : maxOvers * 6) - legalBalls)) : '',
            winProbA: winProb.probA,
            winProbB: winProb.probB,
            winLabelA: winProb.labelA,
            winLabelB: winProb.labelB,
            striker: battingTeam[cur] ? battingTeam[cur].name + ' ' + battingTeam[cur].runs + '(' + battingTeam[cur].balls + ')' : '-',
            nonStriker: nsObj ? nsObj.name + ' ' + nsObj.runs + '(' + nsObj.balls + ')' : '',
            bowler: bowlingTeam[curBowler] ? bowlingTeam[curBowler].name + ' ' + bowlingTeam[curBowler].wicketsTaken + '-' + bowlingTeam[curBowler].runsConceded + ' (' + formatOvers(bowlingTeam[curBowler].ballsBowled) + ')' : '-',
            currOver: currOver.slice(),
            recentBalls: allBalls.slice(-8).reverse(),
            liveScorecard: { inn1: liveInn1, inn2: liveInn2 },
            updatedAt: Date.now()
        });
    } catch (e) {}
}

function loadActiveBroadcastRooms() {
    var pills = document.getElementById('activeRoomsPills');
    if (!database || !pills) return;
    var nowMs = Date.now();
    database.ref('live_rooms').limitToLast(15).once('value', function(snap) {
        var val = snap.val();
        if (!val) { pills.innerHTML = '<span style="font-size:9px;color:var(--muted)">No public rooms live</span>'; return; }
        var htmlArr = [];
        Object.keys(val).forEach(function(k) {
            var r = val[k];
            var refTime = (r && (r.pausedAt || r.updatedAt)) || 0;
            if (!r || !r.teamA || r.teamA === 'undefined' || r.ended || r.aborted || !refTime || (nowMs - refTime) > DAY_MS) {
                try { database.ref('live_rooms/' + k).remove(); } catch (e) {}
                return;
            }
            if (r.privacy === 'public') htmlArr.push('<button class="btn light" style="padding:4px 8px;font-size:9px" onclick="openFullSpectatorScreen(\'' + k + '\', false)">' + (r.paused ? '⏸️' : '🔴') + ' #' + k + ' (' + r.teamA + ' vs ' + r.teamB + ')</button>');
        });
        pills.innerHTML = htmlArr.length ? htmlArr.join('') : '<span style="font-size:9px;color:var(--muted)">No public rooms live</span>';
    });
}

function joinSpectatorRoom() {
    var code = document.getElementById('joinRoomCodeInput').value.trim().replace('#', '');
    if (!code) return showToast('⚠️ Enter Room Code');
    openFullSpectatorScreen(code, false);
}

window.activeSpectatorViewTab = 'live';
function switchSpectatorViewTab(tab) {
    window.activeSpectatorViewTab = (tab === 'scorecard') ? 'scorecard' : 'live';
    var lp = document.getElementById('specLivePane');
    var sp = document.getElementById('specScorecardPane');
    if (lp) lp.style.display = (window.activeSpectatorViewTab === 'live') ? 'block' : 'none';
    if (sp) sp.style.display = (window.activeSpectatorViewTab === 'scorecard') ? 'block' : 'none';
    document.querySelectorAll('.spec-tab-bar button').forEach(function(b, i) {
        b.classList.toggle('active', (i === 0 && window.activeSpectatorViewTab === 'live') || (i === 1 && window.activeSpectatorViewTab === 'scorecard'));
    });
}

function openFullSpectatorScreen(code, strictMode) {
    code = (code || '').trim().replace('#', '');
    if (!code) return showToast('⚠️ Invalid Room Code');
    isStrictSpectatorLinkMode = !!strictMode;
    activeSpectatorRoomCode = code;
    document.getElementById('tvSpecRoomCode').textContent = 'ROOM #' + code;
    document.getElementById('fullSpectatorBroadcastScreen').style.display = 'block';
    var dock = document.getElementById('specReactionDock');
    if (dock) dock.style.display = 'flex';
    closeSpectatorHub();
    startRoomReactionsListener(code);
    startLivePollListener(code, 'spectator');
    startLiveChantsListener(code, 'spectator');
    loadSpectatorMultiRoomSwitcher(code);
    if (!database) return;
    if (fullSpectatorRoomRef) fullSpectatorRoomRef.off();
    stopLivePollListener();
    stopLiveChantsListener();
    fullSpectatorRoomRef = database.ref('live_rooms/' + code);
    fullSpectatorRoomRef.on('value', function(snap) {
        var r = snap.val();
        if (!r || !r.teamA || r.teamA === 'undefined' || r.aborted) {
            document.getElementById('tvSpecLiveBody').innerHTML = '<div class="glass" style="text-align:center;padding:24px">⚠️ Room #' + code + ' has ended or been removed.</div>';
            return;
        }
        var overDotsHtml = (r.currOver || []).map(function(d) {
            var bg = d === 'W' ? '#ff2d55' : (d === '4' || d === '6' ? 'var(--gold)' : 'var(--pill-bg)');
            return '<span style="min-width:26px;height:26px;border-radius:50%;background:' + bg + ';color:' + (d === '4' || d === '6' ? '#111' : '#fff') + ';display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:900">' + d + '</span>';
        }).join('') || '<span style="font-size:9px;color:var(--muted)">Waiting for next ball...</span>';

        var timelineHtml = (r.recentBalls || []).map(function(b) {
            return '<div style="padding:5px 8px;background:var(--pill-bg);border-radius:8px;display:flex;justify-content:space-between;font-size:10px;margin-top:4px"><span><b>' + b.over + '</b> ' + b.bowler + ' to ' + b.batter + '</span><b style="color:' + (b.wicket ? '#ff2d55' : (b.runs >= 4 ? 'var(--gold)' : '#fff')) + '">' + b.label + '</b></div>';
        }).join('');

        var wpA = (r.winProbA !== undefined) ? r.winProbA : 50;
        var wpB = (r.winProbB !== undefined) ? r.winProbB : (100 - wpA);
        var wpLblA = (r.winLabelA || r.teamA || 'TEAM A').toUpperCase();
        var wpLblB = (r.winLabelB || r.teamB || 'TEAM B').toUpperCase();
        var specWinBarHtml = '<div style="margin-top:10px;padding:7px 9px;background:rgba(0,0,0,0.34);border-radius:11px;border:1px solid rgba(255,255,255,0.08)">' +
            '<div style="display:flex;justify-content:space-between;font-size:8px;font-weight:900;margin-bottom:4px"><span style="color:var(--gold)">' + wpLblA + ' ' + wpA + '%</span><span style="color:var(--muted)">WIN PROBABILITY</span><span style="color:var(--cyan)">' + wpLblB + ' ' + wpB + '%</span></div>' +
            '<div class="h2h-bar-track" style="height:6px"><div style="width:' + wpA + '%;background:var(--gold);transition:width 0.35s ease"></div><div style="width:' + wpB + '%;background:var(--cyan);transition:width 0.35s ease"></div></div></div>';

        var liveTabActive = (window.activeSpectatorViewTab !== 'scorecard');
        var specTabsHtml = '<div class="spec-tab-bar">' +
            '<button type="button" class="btn light' + (liveTabActive ? ' active' : '') + '" style="padding:8px;font-size:9px" onclick="switchSpectatorViewTab(\'live\')">📡 LIVE VIEW</button>' +
            '<button type="button" class="btn light' + (!liveTabActive ? ' active' : '') + '" style="padding:8px;font-size:9px" onclick="switchSpectatorViewTab(\'scorecard\')">📋 LIVE SCORECARD</button></div>';

        var liveViewHtml =
            '<div class="jumbotron"><div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:11px;color:var(--gold);font-weight:900">' + (r.isSuperOver ? '⚡ SUPER OVER • ' : '') + r.teamA + ' vs ' + r.teamB + '</span>' +
            (r.paused ? '<span class="badge gold">⏸️ PAUSED</span>' : '<span class="badge dark" style="color:var(--emerald);border-color:var(--emerald)">● LIVE</span>') + '</div>' +
            '<div style="font-size:12px;color:#aaa;margin-top:6px">' + (r.battingTeam || r.teamA) + ' BATTING</div>' +
            '<div class="jumbo-score">' + (r.score || '0/0') + '</div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px"><span style="font-size:13px;font-weight:900;color:var(--cyan)">OVERS: ' + (r.overs || '0.0') + '</span><span style="font-size:10px;font-weight:900;color:var(--emerald)">' + (r.targetInfo || '') + '</span></div>' +
            specWinBarHtml +
            (r.chaseEquation ? ('<div class="chase-eq-strip" style="margin-top:8px"><span style="font-size:8px;color:var(--gold);letter-spacing:0.8px">LIVE CHASE EQUATION</span><span>' + r.chaseEquation + '</span></div>') : '') +
            '<div style="margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.15);font-size:11px">' +
            '<div>🏏 <b>' + (r.striker || '-') + ' *</b></div>' +
            (r.nonStriker ? '<div style="margin-top:3px;opacity:0.85">🏃 ' + r.nonStriker + '</div>' : '') +
            '<div style="margin-top:6px;color:var(--cyan)">🎯 <b>' + (r.bowler || '-') + '</b></div></div>' +
            '<div style="margin-top:10px;padding-top:8px;border-top:1px dashed rgba(255,255,255,0.15)"><div style="font-size:8px;color:var(--muted);font-weight:900;margin-bottom:5px">THIS OVER</div><div style="display:flex;gap:6px;flex-wrap:wrap">' + overDotsHtml + '</div></div></div>' +
            (timelineHtml ? '<div class="glass" style="margin-top:10px"><div style="font-size:9px;font-weight:900;color:var(--gold);margin-bottom:4px">🎬 RECENT BALLS</div>' + timelineHtml + '</div>' : '');

        var scData = r.liveScorecard || null;
        var specScorecardHtml = scData
            ? ('<div style="font-size:9px;font-weight:900;color:var(--emerald);text-align:center;margin-bottom:6px">● REAL-TIME SYNCED SCORECARD</div>' +
               buildInningsTableHTML(scData.inn1, 'var(--gold)', 'specInn1') +
               (scData.inn2 ? buildInningsTableHTML(scData.inn2, 'var(--cyan)', 'specInn2') : ''))
            : '<div class="glass" style="text-align:center;padding:20px;font-size:10px;color:var(--muted)">Live scorecard syncs automatically on the next ball...</div>';

        document.getElementById('tvSpecLiveBody').innerHTML = specTabsHtml +
            '<div id="specLivePane" style="display:' + (liveTabActive ? 'block' : 'none') + '">' + liveViewHtml + buildSpectatorPollCardHTML(code, r.teamA, r.teamB) + buildSpectatorChantWallHTML(code) + '</div>' +
            '<div id="specScorecardPane" style="display:' + (!liveTabActive ? 'block' : 'none') + '">' + specScorecardHtml + '</div>';
    });
}
function closeFullSpectatorScreen() {
    if (isStrictSpectatorLinkMode) return showToast('🔒 Spectator Mode Active');
    document.getElementById('fullSpectatorBroadcastScreen').style.display = 'none';
    var dock = document.getElementById('specReactionDock');
    if (dock) dock.style.display = 'none';
    if (fullSpectatorRoomRef) fullSpectatorRoomRef.off();
    activeSpectatorRoomCode = '';
    if (!matchActive || liveBroadcastPrivacy === 'offline') stopRoomReactionsListener();
    else if (hostRoomCode) startRoomReactionsListener(hostRoomCode);
}
function toggleSpecAudio() { specAudioEnabled = !specAudioEnabled; document.getElementById('tvSpecAudioBtn').textContent = specAudioEnabled ? '🔊 AUDIO' : '🔇 MUTE'; }

function shareLiveLink() {
    if (!matchActive) return showToast('⚠️ Start a Live Match first!');
    if (liveBroadcastPrivacy === 'offline') return showToast('📴 Offline match cannot share live link');
    startHostingRoom(true);
    var url = window.location.origin + window.location.pathname + '?room=' + hostRoomCode;
    document.getElementById('liveLinkText').textContent = '🏏 Watch CRIC CLASH Live!\nRoom Code: #' + hostRoomCode + '\nLink: ' + url;
    var qrWrap = document.getElementById('modalQRWrap'), qrImg = document.getElementById('modalQRImg');
    if (qrWrap && qrImg) { qrWrap.style.display = 'inline-block'; qrImg.src = 'https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=' + encodeURIComponent(url); }
    document.getElementById('liveLinkModal').classList.add('open');
}
function closeLiveLink() { document.getElementById('liveLinkModal').classList.remove('open'); }
function copyLiveLink() { navigator.clipboard.writeText(document.getElementById('liveLinkText').textContent).then(function() { showToast('📋 Copied!'); }); }
function shareLiveLinkWhatsApp() { window.open('https://wa.me/?text=' + encodeURIComponent(document.getElementById('liveLinkText').textContent), '_blank'); }
function shareClickableSpectatorLink() { if (!isOnlineLiveMatchRunning()) return showToast('⚠️ Start a Public or Private Live Match first!'); shareLiveLink(); shareLiveLinkWhatsApp(); }

function loginWithGoogle() {
    if (!auth || !googleProvider) return showToast('⚠️ Auth unavailable');
    auth.signInWithPopup(googleProvider).then(function(res) {
        currentGmailUser = res.user.email;
        currentGoogleName = res.user.displayName || '';
        localStorage.setItem('cric_gmail_user', currentGmailUser);
        localStorage.setItem('cric_google_name', currentGoogleName);
        updateAuthUI();
        showToast('✅ Signed in as ' + currentGmailUser);
        if (players.length === 0 && matchHistory.length === 0) {
            cloudRestore(false);
        }
    }).catch(function(err) { showToast('⚠️ ' + err.message); });
}

function gmailBridgeLogin(isRestore) {
    var email = document.getElementById('gmailInput') ? document.getElementById('gmailInput').value.trim().toLowerCase() : '';
    if (!email || !email.includes('@')) return showToast('⚠️ Enter valid email');
    currentGmailUser = email;
    localStorage.setItem('cric_gmail_user', email);
    updateAuthUI();
    if (isRestore || (players.length === 0 && matchHistory.length === 0)) {
        cloudRestore(false);
    } else {
        cloudBackup(false);
    }
}

function gmailLogout() { currentGmailUser = null; localStorage.removeItem('cric_gmail_user'); updateAuthUI(); showToast('👋 Signed out'); }

function updateAuthUI() {
    var loginArea = document.getElementById('gmailLoginArea'), loggedArea = document.getElementById('gmailLoggedArea'), status = document.getElementById('gmailStatus');
    if (currentGmailUser) {
        if (loginArea) loginArea.style.display = 'none';
        if (loggedArea) loggedArea.style.display = 'block';
        if (status) status.textContent = 'Connected: ' + currentGmailUser;
        var gn = document.getElementById('loggedGmailName'), ge = document.getElementById('loggedGmail');
        if (gn) gn.textContent = currentGoogleName || 'CRIC CLASH Player';
        if (ge) ge.textContent = currentGmailUser;
    } else {
        if (loginArea) loginArea.style.display = 'block';
        if (loggedArea) loggedArea.style.display = 'none';
        if (status) status.textContent = 'Not signed in';
    }
}

function cloudBackup(silent) {
    if (!database || !currentGmailUser) return;
    if (players.length === 0 && matchHistory.length === 0 && leagues.length === 0) {
        if (!silent) showToast('⚠️ Nothing local to backup (Try Restore first!)');
        return;
    }
    var key = currentGmailUser.toLowerCase().replace(/[.@]/g, '_');
    var payload = {
        email: currentGmailUser,
        players: players,
        matchHistory: matchHistory,
        leagues: leagues,
        totalAllTimeMatches: totalAllTimeMatches,
        updatedAt: new Date().toLocaleString()
    };
    if (!navigator.onLine) {
        enqueueOfflineSyncTask('user_backup', 'user_backups/' + key, payload);
        if (!silent) showToast('📦 Offline — Backup queued in IndexedDB (auto-syncs online)');
        return;
    }
    database.ref('user_backups/' + key).set(payload).then(function() {
        if (!silent) showToast('☁️ Cloud Backup Complete!');
    }).catch(function(err) {
        enqueueOfflineSyncTask('user_backup', 'user_backups/' + key, payload);
        if (!silent) showToast('📦 Network weak — Backup queued for auto-sync');
    });
}

function normalizeLegacyMatchItem(rawItem, index) {
    if (!rawItem || typeof rawItem !== 'object') return null;
    if (rawItem.teamA && rawItem.teamB && rawItem.inn1Score && rawItem.inn1Data) return rawItem;

    var tA = rawItem.batter1 || rawItem.teamA || 'Team A';
    var tB = rawItem.batter2 || rawItem.teamB || 'Team B';
    var sc1 = rawItem.batter1Runs || rawItem.inn1Score || '0/0';
    var sc2 = rawItem.batter2Runs || rawItem.inn2Score || '';
    var b1 = Number(rawItem.batter1Balls || 0);
    var b2 = Number(rawItem.batter2Balls || 0);
    var dt = rawItem.date || rawItem.timestamp || new Date().toLocaleDateString();

    function mapBatters(list) {
        if (!Array.isArray(list)) return [];
        return list.map(function(x, i) {
            return {
                id: 'leg_bat_' + index + '_' + i,
                name: x.name || x.playerName || ('Batter ' + (i + 1)),
                runs: Number(x.runs || 0),
                balls: Number(x.balls || 0),
                fours: Number(x.fours || 0),
                sixes: Number(x.sixes || 0),
                out: !!x.out,
                howOut: x.howOut || x.dismissal || ''
            };
        });
    }

    function mapBowlers(list) {
        if (!Array.isArray(list)) return [];
        return list.map(function(x, i) {
            var balls = Number(x.ballsBowled || x.balls || 0);
            return {
                id: 'leg_bowl_' + index + '_' + i,
                name: x.name || x.playerName || ('Bowler ' + (i + 1)),
                ballsBowled: balls,
                oversBowled: Math.floor(balls / 6) + '.' + (balls % 6),
                runsConceded: Number(x.runsConceded || x.runs || 0),
                wicketsTaken: Number(x.wicketsTaken || x.wickets || 0)
            };
        });
    }

    var winnerTxt = (rawItem.awards && rawItem.awards.winner) ? rawItem.awards.winner : (rawItem.winner || (tA + ' vs ' + tB));
    var inn1Bat = mapBatters(rawItem.inn1Batters);
    var inn1Bowl = mapBowlers(rawItem.inn1Bowlers);
    var inn2Bat = mapBatters(rawItem.inn2Batters);
    var inn2Bowl = mapBowlers(rawItem.inn2Bowlers);

    if (!inn1Bat.length && tA && tA !== 'Team A') {
        inn1Bat.push({ id: 'leg_b1_' + index, name: tA, runs: parseInt(String(sc1).split('/')[0]) || 0, balls: b1, fours: 0, sixes: 0, out: false, howOut: '' });
    }
    if (!inn2Bat.length && tB && tB !== 'Team B' && sc2) {
        inn2Bat.push({ id: 'leg_b2_' + index, name: tB, runs: parseInt(String(sc2).split('/')[0]) || 0, balls: b2, fours: 0, sixes: 0, out: false, howOut: '' });
    }

    return {
        id: 'leg_m_' + index + '_' + Date.now(),
        date: dt,
        mode: rawItem.mode || '1v1',
        teamA: tA,
        teamB: tB,
        inn1Score: sc1 + (b1 ? ' (' + b1 + 'b)' : ''),
        inn2Score: sc2 ? (sc2 + (b2 ? ' (' + b2 + 'b)' : '')) : '',
        winner: winnerTxt,
        margin: rawItem.margin || '',
        inn1Data: {
            teamName: tA,
            runs: parseInt(String(sc1).split('/')[0]) || 0,
            wickets: parseInt(String(sc1).split('/')[1]) || 0,
            overs: (b1 ? (Math.floor(b1 / 6) + '.' + (b1 % 6)) : '0.0'),
            balls: b1,
            extras: Number(rawItem.inn1Extras || 0),
            fow: [],
            batting: inn1Bat,
            bowling: inn1Bowl
        },
        inn2Data: sc2 ? {
            teamName: tB,
            runs: parseInt(String(sc2).split('/')[0]) || 0,
            wickets: parseInt(String(sc2).split('/')[1]) || 0,
            overs: (b2 ? (Math.floor(b2 / 6) + '.' + (b2 % 6)) : '0.0'),
            balls: b2,
            extras: Number(rawItem.inn2Extras || 0),
            fow: [],
            batting: inn2Bat,
            bowling: inn2Bowl
        } : null
    };
}

function rebuildPlayersAndCareerFromMatches(matchesArr) {
    var seen = {};
    var builtPlayers = [];
    (matchesArr || []).forEach(function(m) {
        var pools = [];
        if (m.inn1Data) pools = pools.concat(m.inn1Data.batting || [], m.inn1Data.bowling || []);
        if (m.inn2Data) pools = pools.concat(m.inn2Data.batting || [], m.inn2Data.bowling || []);
        pools.forEach(function(p) {
            if (!p || !p.name) return;
            var cleanName = p.name.trim();
            var key = cleanName.toLowerCase();
            if (!key || key === 'team a' || key === 'team b' || seen[key]) return;
            seen[key] = true;
            builtPlayers.push({
                id: 'pl_' + key.replace(/[^a-z0-9]/g, '_'),
                name: cleanName,
                avatar: null,
                theme: '#f5c542',
                career: {
                    matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0,
                    best: 0, wins: 0, fifties: 0, hundreds: 0, ducks: 0,
                    streak: 0, maxStreak: 0, badges: [],
                    wickets: 0, ballsBowled: 0, runsConceded: 0,
                    form: [], fiveWicketHauls: 0, sixBlitz: false, maxSixesInMatch: 0
                }
            });
        });
    });
    players = builtPlayers;
    var chronological = (matchesArr || []).slice().reverse();
    chronological.forEach(function(rec) {
        applyMatchCareerDelta(rec, 1);
    });
}

function applyRestoredPayload(d, silent) {
    var rawHist = Array.isArray(d.history) ? d.history : (d.history ? Object.values(d.history) : (Array.isArray(d.matchHistory) ? d.matchHistory : (d.matchHistory ? Object.values(d.matchHistory) : [])));
    matchHistory = rawHist.map(function(item, idx) { return normalizeLegacyMatchItem(item, idx); }).filter(Boolean);

    if (Array.isArray(d.players) && d.players.length > 0) {
        players = d.players;
    } else if (d.players && typeof d.players === 'object' && Object.keys(d.players).length > 0) {
        players = Object.values(d.players);
    } else {
        rebuildPlayersAndCareerFromMatches(matchHistory);
    }

    leagues = Array.isArray(d.leagues) ? d.leagues : (d.leagues ? Object.values(d.leagues) : []);
    leagues.forEach(ensureLeagueStructure);
    totalAllTimeMatches = Math.max(Number(d.totalAllTimeMatches || 0), matchHistory.length);

    players.forEach(function(pl) {
        if (!pl.career) {
            pl.career = { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, best: 0, wins: 0, fifties: 0, hundreds: 0, ducks: 0, streak: 0, maxStreak: 0, badges: [], wickets: 0, ballsBowled: 0, runsConceded: 0, form: [], fiveWicketHauls: 0, sixBlitz: false, maxSixesInMatch: 0 };
        }
        if (!pl.career.form) pl.career.form = [];
        if (!pl.career.badges) pl.career.badges = [];
        if (!pl.theme) pl.theme = '#f5c542';
        checkAndAwardBadges(pl);
    });

    saveAll(true);
    refreshHomeUI();
    renderProfiles();
    if (!silent) showToast('✅ Restored ' + players.length + ' Players & ' + matchHistory.length + ' Matches!');
}

function cloudRestore(silent) {
    if (!database) return showToast('⚠️ Database offline');
    if (!currentGmailUser && !(auth && auth.currentUser)) {
        return showToast('⚠️ Sign in with Gmail first!');
    }

    var emailStr = (currentGmailUser || (auth && auth.currentUser ? auth.currentUser.email : '')).trim().toLowerCase();
    var underscoreKey = emailStr.replace(/[.@]/g, '_');
    var atPreservedKey = emailStr.replace(/\./g, '_');

    var candidatePaths = [
        'user_backups/' + underscoreKey,
        'user_backups/' + atPreservedKey,
        'backups/' + underscoreKey,
        'backups/' + atPreservedKey,
        'users/' + underscoreKey,
        'users/' + atPreservedKey,
        atPreservedKey,
        underscoreKey
    ];

    if (!silent) showToast('🔄 Restoring cloud data...');

    function tryNextPath(idx) {
        if (idx >= candidatePaths.length) {
            if (!silent) showToast('⚠️ No backup found for ' + emailStr);
            return;
        }
        var path = candidatePaths[idx];
        database.ref(path).once('value').then(function(snap) {
            var val = snap.val();
            if (val && typeof val === 'object' && !Array.isArray(val) && (val.history || val.matchHistory || val.players)) {
                applyRestoredPayload(val, silent);
            } else {
                tryNextPath(idx + 1);
            }
        }).catch(function() {
            tryNextPath(idx + 1);
        });
    }

    tryNextPath(0);
}

function deleteCloudDataOnly() {
    if (!database || !currentGmailUser) return showToast('⚠️ Sign in first to delete cloud data');
    openCustomConfirm('🗑️', 'DELETE CLOUD DATA?', 'Permanently delete all backup data stored in the cloud for ' + currentGmailUser + '? (Your local phone data will remain untouched).', 'DELETE CLOUD', function() {
        var key = currentGmailUser.toLowerCase().replace(/[.@]/g, '_');
        database.ref('user_backups/' + key).remove().then(function() {
            showToast('🗑️ Cloud data permanently deleted!');
        }).catch(function() {
            showToast('⚠️ Failed to delete cloud data');
        });
    });
}


/* ================== OFFLINE JSON FILE BACKUP & RESTORE ================== */
function exportLocalJsonBackup() {
    var payload = {
        app: 'CRIC_CLASH',
        version: 'v7',
        exportedAt: new Date().toISOString(),
        players: players,
        matchHistory: matchHistory,
        leagues: leagues,
        totalAllTimeMatches: totalAllTimeMatches,
        settings: settings
    };
    try {
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        var a = document.createElement('a');
        var dateTag = new Date().toISOString().split('T')[0];
        a.href = URL.createObjectURL(blob);
        a.download = 'cric-clash-backup-' + dateTag + '.json';
        a.click();
        showToast('📥 JSON Backup Downloaded!');
    } catch (e) {
        showToast('⚠️ Export failed');
    }
}

function importLocalJsonBackup(input) {
    var file = input && input.files && input.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(e) {
        try {
            var parsed = JSON.parse(e.target.result);
            if (!parsed || typeof parsed !== 'object' || (!parsed.players && !parsed.matchHistory && !parsed.history)) {
                return showToast('⚠️ Invalid CRIC CLASH JSON backup file');
            }
            if (parsed.settings && typeof parsed.settings === 'object') {
                settings = Object.assign(settings, parsed.settings);
                saveSettings();
                setAppTheme(settings.appTheme || 'oled');
    applyVisualPolishSettings(true);
    bindSpecularTiltCards();
            }
            applyRestoredPayload(parsed, false);
        } catch (err) {
            showToast('⚠️ Could not read JSON file');
        }
        input.value = '';
    };
    reader.readAsText(file);
}

function resetAppCompletely() {
    openCustomConfirm('⚠️', 'FACTORY RESET APP?', 'Reset the ENTIRE app (all players, match history, leagues, badges, settings, and cache) back to factory default?', 'RESET ENTIRE APP', function() {
        matchActive = false;
        matchHistory = [];
        pausedMatches = [];
        players = [];
        leagues = [];
        totalAllTimeMatches = 0;
        currentGmailUser = null;
        currentGoogleName = '';
        currentGooglePhoto = '';
        hostRoomCode = null;
        settings = { appTheme: 'oled', voice: true, sfx: true, autoSave: true, commTone: 'hype' };

        try {
            if (auth && auth.signOut) auth.signOut().catch(function() {});
        } catch (e) {}

        try { localStorage.clear(); } catch (e) {}
        try { sessionStorage.clear(); } catch (e) {}

        function finishReload() {
            window.location.href = window.location.origin + window.location.pathname;
        }

        var cleanupTasks = [];
        if ('caches' in window) {
            cleanupTasks.push(caches.keys().then(function(names) {
                return Promise.all(names.map(function(name) { return caches.delete(name); }));
            }));
        }
        if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
            cleanupTasks.push(navigator.serviceWorker.getRegistrations().then(function(regs) {
                return Promise.all(regs.map(function(reg) { return reg.unregister(); }));
            }));
        }
        if (cleanupTasks.length) {
            Promise.all(cleanupTasks).then(finishReload).catch(finishReload);
        } else {
            finishReload();
        }
    });
}
function openAboutApp() { document.getElementById('aboutModal').classList.add('open'); }
function closeAboutApp() { document.getElementById('aboutModal').classList.remove('open'); }

function triggerDLSMethod() {
    if (!isSecondInnings) return showToast('⚠️ DLS available in 2nd Innings only');
    openCustomPrompt('🌧️', 'REVISED DLS TARGET', 'Enter the revised target score for the chasing side:', targetToWin, [], function(newT) {
        var parsed = parseInt(newT);
        if (!isNaN(parsed) && parsed > 0) {
            targetToWin = parsed;
            updateMatchUI();
            autoSaveBallByBallState();
            if (liveBroadcastPrivacy !== 'offline') pushLiveRoomUpdate(false);
            showToast('🌧️ DLS Target: ' + targetToWin);
        }
    });
}

function openBallEdit() {
    document.getElementById('ballEditList').innerHTML = allBalls.slice().reverse().map(function(b) {
        return '<div style="padding:7px;background:var(--pill-bg);border-radius:8px;display:flex;justify-content:space-between;font-size:11px"><span><b>' + b.over + '</b> ' + b.batter + '</span><b>' + b.label + '</b></div>';
    }).join('');
    document.getElementById('ballEditModal').classList.add('open');
}
function closeBallEdit() { document.getElementById('ballEditModal').classList.remove('open'); }

/* ================== ULTRA-SENSITIVE NOISE-CANCELLED VOICE SCORING ENGINE (v20.0) ================== */
var voiceLastActionTime = 0;
var ttsMuteMicUntil = 0;
var sfxMuteMicUntil = 0;
var voiceScoringLang = 'si-LK';
var voiceRestartTimer = null;
var voiceIsStarting = false;
var voiceConsecutiveErrors = 0;

function parseVoiceCricketCommand(rawTranscript, confidence) {
    var cmd = (rawTranscript || '').toLowerCase().trim();
    if (!cmd) return null;

    var clean = cmd.replace(/[.,!?'"\-_/]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!clean) return null;

    // NOISE GATE 1: Reject long background crowd/conversation chatter (> 4 words)
    var words = clean.split(' ').filter(Boolean);
    var hasMultiCricketPhrase = /(අන්ඩු|අන්ඩූ|අන්ඩෝ|අන්\s*ඩු|අන්\s*ඩූ|ආපස්සට|වැරදුනා|නෝ\s*බෝල්|නො\s*බෝල්|ෆ්‍රී\s*හිට්|රන්\s*අවුට්|වයිඩ්\s*බෝල්|ලකුණු\s*නෑ|ස්ට්‍රයික්|බෝලර්|\bundo\b|\bun\s*do\b|\band\s*do\b|\ban\s*do\b|\bon\s*do\b|\bgo\s*back\b|\bno\s*ball\b|\bfree\s*hit\b|\brun\s*out\b|\bdot\s*ball\b|\bwide\s*ball\b|\bno\s*run\b|\bswitch\s*strike\b|\bnext\s*bowler\b|\bchange\s*bowler\b|\bwide\s*four\b|\bwide\s*4\b|\bno\s*ball\s*six\b|\bno\s*ball\s*6\b|\bno\s*ball\s*four\b|\bno\s*ball\s*4\b)/.test(clean);
    if (words.length > 4 && !hasMultiCricketPhrase) return null;

    // NOISE GATE 2: Reject low-confidence ambient noise on multi-word snippets
    if (typeof confidence === 'number' && confidence > 0 && confidence < 0.36 && words.length > 2 && !hasMultiCricketPhrase) {
        return null;
    }

    // PRIORITY 0: UNDO FIRST (Comprehensive Sinhala + Singlish + English speech-to-text variants!)
    if (/(අන්ඩු|අන්ඩූ|අන්ඩෝ|අන්ඩො|අන්\s*ඩු|අන්\s*ඩූ|අන්\s*ඩෝ|ඇන්ඩු|ඇන්ඩූ|අන්දූ|අන්දු|ආපස්සට|පස්සට|වැරදුනා|වැරදියි|කැන්සල්|බැක්|අයින්\s*කරන්න|මකන්න|\bundo\b|\bun\s*do\b|\band\s*do\b|\ban\s*do\b|\bon\s*do\b|\bend\s*do\b|\bunder\b|\bandu\b|\bando\b|\bandoo\b|\banduu\b|\bgo\s*back\b|\bback\b|\bcancel\b|\bmistake\b|\breverse\b|\brevert\b|\bremove\b)/.test(clean)) {
        return { action: 'undo', label: 'UNDO ↩' };
    }

    // PRIORITY 0.5: Compound Cricket Calls (e.g., "wide four", "no ball six", "no ball four")
    if (/(වයිඩ්|වයිට්|\bwide\b|\bwhite\b).*(හතර|ෆෝ|\bfour\b|\b4\b)/.test(clean)) {
        return { action: 'wd_four', label: 'WD + 4' };
    }
    if (/(නෝ\s*බෝල්|නොබෝල්|\bno\s*ball\b|\bnoball\b).*(හය|සික්ස්|\bsix\b|\b6\b)/.test(clean)) {
        return { action: 'nb_six', label: 'NB + 6' };
    }
    if (/(නෝ\s*බෝල්|නොබෝල්|\bno\s*ball\b|\bnoball\b).*(හතර|ෆෝ|\bfour\b|\b4\b)/.test(clean)) {
        return { action: 'nb_four', label: 'NB + 4' };
    }

    // PRIORITY 1: Multi-word, Utility & Special Commands
    if (/(ඩී\s*ආර්\s*එස්|රිවීව්|\bdrs\b|\breview\b|\bhawk\s*eye\b)/.test(clean)) {
        return { action: 'drs', label: 'OPEN DRS' };
    }
    if (/(ස්ට්‍රයික්\s*මාරු|මාරු\s*කරන්න|\bswitch\s*strike\b|\brotate\s*strike\b|\bchange\s*strike\b)/.test(clean)) {
        return { action: 'strike', label: 'SWITCH STRIKE' };
    }
    if (/(ඊළඟ\s*බෝලර්|බෝලර්\s*මාරු|\bnext\s*bowler\b|\bchange\s*bowler\b|\bnew\s*bowler\b)/.test(clean)) {
        return { action: 'bowler', label: 'NEXT BOWLER' };
    }
    if (/(නෝ\s*බෝල්|නොබෝල්|නෝබෝල්|නො\s*බෝල්|ෆ්‍රී\s*හිට්|ෆ්‍රීහිට්|\bno\s*ball\b|\bnoball\b|\bno\s*bowl\b|\bnoble\b|\bfree\s*hit\b|\bfreehit\b)/.test(clean)) {
        return { action: 'nb', label: 'NB + FH' };
    }
    if (/(අවුට්|අවුට|විකට්|විකට්ටුව|දැවී|දැවි|කැච්|බෝල්ඩ්|රන්\s*අවුට්|ස්ටම්ප්|\bout\b|\bwicket\b|\bwikket\b|\bgone\b|\bbowled\b|\bbold\b|\bcaught\b|\bcot\b|\blbw\b|\brun\s*out\b|\bstumped\b|\bhowzat\b|\bawut\b|\bwikat\b|\bwickets\b)/.test(clean)) {
        return { action: 'out', label: 'OUT' };
    }
    if (/(වයිඩ්|වයිට්|වයිඩ|වයිඩ්\s*බෝල්|\bwide\b|\bwhite\b|\bwild\b|\bwait\b|\bwayid\b|\bwaid\b|\bwide\s*ball\b)/.test(clean)) {
        return { action: 'wd', label: 'WD' };
    }

    // PRIORITY 2: Boundary & Run Scores (Sinhala Unicode + Soft-Speech Phonetics + Singlish + English + Digits)
    if (/(හය|හයේ|හයක්|හයයි|හයෙ|හයට|සික්ස්|සික්|හය\s*ක්|\bsix\b|\bsixer\b|\bsixth\b|\bsixes\b|\b6\b|\bhaya\b|\bhaye\b|\bhayak\b|\bhayai\b|\bsiks\b|\bsixs\b|\bseeks\b|\bsex\b|\bsick\b|\bfix\b|\bticks\b|\bchakka\b)/.test(clean)) {
        return { action: 'six', label: '+6' };
    }
    if (/(හතර|හතරේ|හතරක්|හතරයි|හතරෙ|ෆෝ|ෆෝර්|පෝ|පෝර්|බවුන්ඩරි|\bfour\b|\b4\b|\bfor\b|\bfore\b|\bfourth\b|\bboundary\b|\bhathara\b|\bhatara\b|\bhathare\b|\bhatare\b|\bhatharak\b|\bhatharai\b|\bfall\b|\bfar\b|\bfoul\b|\bcore\b|\bfo\b|\bchauka\b)/.test(clean)) {
        return { action: 'four', label: '+4' };
    }
    if (/(තුන|තුනේ|තුනක්|තුනයි|තුනෙ|ත්‍රී|ත්‍රි|\bthree\b|\b3\b|\btree\b|\bfree\b|\bthuna\b|\btuna\b|\bthune\b|\bthunak\b|\bthunai\b|\btunai\b|\btriple\b)/.test(clean)) {
        return { action: 'three', label: '+3' };
    }
    if (/(දෙක|දෙකේ|දෙකක්|දෙකයි|දෙකෙ|ටූ|ටු|ඩබල්|\btwo\b|\b2\b|\bto\b|\btoo\b|\bdouble\b|\btu\b|\bdeka\b|\bdeke\b|\bdekak\b|\bdekai\b)/.test(clean)) {
        return { action: 'two', label: '+2' };
    }
    if (/(ඩොට්|ඩොට|බින්දුව|බිංදුව|බින්දු|ලකුණු\s*නෑ|ලකුණක්\s*නෑ|නෑ|\bdot\b|\bdot\s*ball\b|\b0\b|\bzero\b|\bno\s*run\b|\bnothing\b|\bnil\b|\bbinduwa\b|\bbinduva\b|\bbindu\b|\bnot\b|\bgot\b|\bdog\b)/.test(clean)) {
        return { action: 'dot', label: 'DOT' };
    }
    if (/(එක|එකේ|එකක්|එකයි|එකෙ|සිංගල්|සින්ගල්|වන්|රන්|\bone\b|\b1\b|\bwon\b|\bsingle\b|\brun\b|\bvan\b|\bfun\b|\bwant\b|\beka\b|\beke\b|\bekak\b|\bekai\b)/.test(clean)) {
        return { action: 'one', label: '+1' };
    }

    return null;
}

function executeVoiceCricketCommand(parsed) {
    if (!parsed) return;
    if (parsed.action === 'undo') { undo(); showToast('🎙️ Voice Undo Executed!'); }
    else if (parsed.action === 'drs') openHawkEyeDrsModal();
    else if (parsed.action === 'six') score(6);
    else if (parsed.action === 'four') score(4);
    else if (parsed.action === 'three') score(3);
    else if (parsed.action === 'two') score(2);
    else if (parsed.action === 'one') score(1);
    else if (parsed.action === 'dot') score(0);
    else if (parsed.action === 'wd') extraWd();
    else if (parsed.action === 'nb') extraNoBall();
    else if (parsed.action === 'wd_four') { extraWd(); setTimeout(function() { score(4); }, 180); }
    else if (parsed.action === 'nb_six') { extraNoBall(); setTimeout(function() { score(6); }, 180); }
    else if (parsed.action === 'nb_four') { extraNoBall(); setTimeout(function() { score(4); }, 180); }
    else if (parsed.action === 'strike') switchStrikeBtn();
    else if (parsed.action === 'bowler') quickNextBowler();
    else if (parsed.action === 'out') outPlayer();
}

function stopVoiceScoringCleanly() {
    voiceScoringActive = false;
    voiceIsStarting = false;
    if (voiceRestartTimer) { clearTimeout(voiceRestartTimer); voiceRestartTimer = null; }
    if (recognition) {
        try { recognition.onend = null; recognition.onerror = null; recognition.onresult = null; recognition.abort(); } catch (e) {}
        recognition = null;
    }
    var btn = document.getElementById('voiceScoreBtn');
    if (btn) {
        btn.textContent = 'VOICE';
        btn.classList.remove('voice-listening-active');
    }
    var heardEl = document.getElementById('voiceHeardText');
    if (heardEl) heardEl.textContent = '';
}

function toggleVoiceScoring() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return showToast('⚠️ Voice mic not supported in this browser (Use Chrome)');
    var btn = document.getElementById('voiceScoreBtn');
    if (voiceScoringActive) {
        stopVoiceScoringCleanly();
        showToast('🎙️ Voice Scoring Stopped');
        return;
    }

    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
    ttsMuteMicUntil = 0;
    sfxMuteMicUntil = 0;
    voiceConsecutiveErrors = 0;

    function startRecognizerLoop() {
        if (!voiceScoringActive || !matchActive || voiceIsStarting) return;
        voiceIsStarting = true;

        var heardEl = document.getElementById('voiceHeardText');
        if (heardEl && !heardEl.textContent) {
            heardEl.textContent = '🎙️ Noise-Filtered Mic Active...';
        }

        recognition = new SR();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.maxAlternatives = 10;
        recognition.lang = voiceScoringLang || 'si-LK';

        recognition.onstart = function() {
            voiceIsStarting = false;
            voiceConsecutiveErrors = 0;
            var hEl = document.getElementById('voiceHeardText');
            if (hEl && (!hEl.textContent || hEl.textContent.indexOf('Mic Active') !== -1 || hEl.textContent.indexOf('Listening') !== -1)) {
                hEl.textContent = '🎙️ Noise-Filtered Mic Active...';
            }
        };

        recognition.onresult = function(e) {
            if (!voiceScoringActive || !matchActive) return;

            var nowMs = Date.now();
            var isTtsSpeaking = ('speechSynthesis' in window && window.speechSynthesis.speaking);
            if ((isTtsSpeaking && nowMs < ttsMuteMicUntil) || nowMs < sfxMuteMicUntil) return;

            var heardEl = document.getElementById('voiceHeardText');
            var latestPrimary = '';
            var matched = null;

            for (var rIdx = e.results.length - 1; rIdx >= e.resultIndex; rIdx--) {
                var res = e.results[rIdx];
                if (!res) continue;
                if (!latestPrimary && res[0] && res[0].transcript) {
                    latestPrimary = res[0].transcript.trim();
                }
                for (var a = 0; a < res.length; a++) {
                    var alt = res[a];
                    if (!alt || !alt.transcript) continue;
                    var m = parseVoiceCricketCommand(alt.transcript, alt.confidence);
                    if (m) {
                        matched = m;
                        latestPrimary = alt.transcript.trim();
                        break;
                    }
                }
                if (matched) break;
            }

            if (heardEl && latestPrimary) {
                heardEl.textContent = '🎙️ "' + latestPrimary + '"';
            }

            if (matched) {
                if (nowMs - voiceLastActionTime < 1050) return;
                voiceLastActionTime = nowMs;
                if (heardEl) heardEl.textContent = '🎙️ "' + latestPrimary + '" → ' + matched.label;
                try { recognition.abort(); } catch (err) {}
                executeVoiceCricketCommand(matched);
            }
        };

        recognition.onerror = function(err) {
            voiceIsStarting = false;
            var code = err ? err.error : '';
            var hEl = document.getElementById('voiceHeardText');
            if (code === 'not-allowed' || code === 'service-not-allowed') {
                stopVoiceScoringCleanly();
                showToast('⚠️ Allow Microphone permission in Chrome settings');
                return;
            }
            if (code === 'audio-capture' && hEl) hEl.textContent = '⚠️ Mic busy — retrying...';
            if (code === 'language-not-supported' && voiceScoringLang === 'si-LK') {
                voiceScoringLang = 'en-IN';
            }
            if (code !== 'no-speech' && code !== 'aborted') voiceConsecutiveErrors++;
        };

        recognition.onend = function() {
            voiceIsStarting = false;
            if (voiceScoringActive && matchActive) {
                var delay = voiceConsecutiveErrors > 2 ? 550 : 110;
                voiceRestartTimer = setTimeout(startRecognizerLoop, delay);
            } else if (!matchActive) {
                stopVoiceScoringCleanly();
            }
        };

        try {
            recognition.start();
        } catch (e) {
            voiceIsStarting = false;
            if (voiceScoringActive && matchActive) {
                voiceRestartTimer = setTimeout(startRecognizerLoop, 280);
            }
        }
    }

    voiceScoringActive = true;
    if (btn) {
        btn.textContent = '● LIVE';
        btn.classList.add('voice-listening-active');
    }
    startRecognizerLoop();
    showToast('🎙️ Noise-Filtered Auto Voice Active (Sinhala + English)');
}

var deferredPrompt = null;
window.addEventListener('beforeinstallprompt', function(e) {
    e.preventDefault(); deferredPrompt = e;
    var b = document.getElementById('pwaInstallBtn');
    if (b) b.style.display = 'inline-flex';
});

function installPWA() {
    if (!deferredPrompt) return showToast('📲 Open browser menu → "Add to Home Screen"');
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function(c) {
        if (c.outcome === 'accepted') {
            var b = document.getElementById('pwaInstallBtn');
            if (b) b.style.display = 'none';
        }
        deferredPrompt = null;
    });
}

/* ==========================================================================
   CRIC CLASH • ADMIN PRESENCE & USER MONITOR HOOK
   ========================================================================== */
var adminMonitorStarted = false;
function startCricClashAdminMonitor() {
    if (!database || adminMonitorStarted) return;
    adminMonitorStarted = true;

    var deviceUid = localStorage.getItem('cc_device_uid');
    if (!deviceUid) {
        deviceUid = 'dev_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now().toString(36);
        localStorage.setItem('cc_device_uid', deviceUid);
    }

    function getActiveUserKey() {
        if (currentGmailUser) return 'user_' + currentGmailUser.toLowerCase().replace(/[.@#$[\]]/g, '_');
        if (auth && auth.currentUser && auth.currentUser.uid) return 'auth_' + auth.currentUser.uid;
        return deviceUid;
    }

    function syncPresenceToAdmin() {
        var key = getActiveUserKey();
        var userRef = database.ref('admin_users/' + key);
        var connectedRef = database.ref('.info/connected');

        var displayName = currentGoogleName || (currentGmailUser ? currentGmailUser.split('@')[0] : (players[0] ? players[0].name : 'Guest Player'));
        var emailVal = currentGmailUser || (auth && auth.currentUser ? auth.currentUser.email : 'Guest Device');
        var loginMethod = (auth && auth.currentUser) ? 'Google Auth' : (currentGmailUser ? 'Gmail Bridge' : 'Guest');
        var deviceType = /Android/i.test(navigator.userAgent) ? 'Android' : (/iPhone|iPad/i.test(navigator.userAgent) ? 'iOS' : 'PC / Web');

        connectedRef.on('value', function(snap) {
            if (snap.val() === true) {
                userRef.onDisconnect().update({
                    online: false,
                    lastSeen: firebase.database.ServerValue.TIMESTAMP
                }).catch(function() {});

                userRef.update({
                    id: key,
                    name: displayName,
                    email: emailVal,
                    loginType: loginMethod,
                    device: deviceType,
                    playersCount: players.length,
                    matchesCount: totalAllTimeMatches,
                    online: true,
                    lastSeen: firebase.database.ServerValue.TIMESTAMP
                }).catch(function() {});
            }
        });

        userRef.child('banned').on('value', function(snap) {
            if (snap.val() === true) {
                document.body.innerHTML = '<div style="background:#05060a;color:#ff2d55;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;font-family:sans-serif"><h2>🚫 ACCESS SUSPENDED</h2><p style="color:#aaa;margin-top:8px">Your access to CRIC CLASH has been restricted by the Administrator.</p></div>';
            }
        });
    }

    syncPresenceToAdmin();
    if (auth) {
        auth.onAuthStateChanged(function() {
            syncPresenceToAdmin();
        });
    }
}


/* ==========================================================================
   CRIC CLASH • AUTOMATIC ZERO-DATA-LOSS UPDATE MANAGER (v15.0)
   ========================================================================== */
var APP_BUILD_VERSION = 'v26.2';
var swRegistrationRef = null;
var swReloadInProgress = false;
var pendingAppUpdateReload = false;

function cleanCacheBustParamFromUrl() {
    try {
        var url = new URL(window.location.href);
        if (url.searchParams.has('upd')) {
            url.searchParams.delete('upd');
            window.history.replaceState({}, document.title, url.pathname + (url.search ? url.search : '') + url.hash);
        }
    } catch (e) {}
}

function forceFreshAppReload(toastMsg) {
    if (swReloadInProgress) return;
    swReloadInProgress = true;
    if (toastMsg) showToast(toastMsg);

    try { saveAll(true); } catch (e) {}
    if (matchActive) {
        try { autoSaveBallByBallState(); } catch (e) {}
    }

    var tasks = [];
    if ('caches' in window) {
        tasks.push(
            caches.keys().then(function(names) {
                return Promise.all(names.map(function(n) { return caches.delete(n); }));
            }).catch(function() {})
        );
    }
    if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
        tasks.push(
            navigator.serviceWorker.getRegistrations().then(function(regs) {
                return Promise.all(regs.map(function(reg) {
                    return reg.update().catch(function() {});
                }));
            }).catch(function() {})
        );
    }

    Promise.all(tasks).finally(function() {
        try { sessionStorage.setItem('cc_last_sw_reload', String(Date.now())); } catch (e) {}
        var url = new URL(window.location.href);
        url.searchParams.set('upd', String(Date.now()));
        window.location.replace(url.toString());
    });
}

function triggerDeferredUpdateIfReady() {
    if (pendingAppUpdateReload && !matchActive) {
        pendingAppUpdateReload = false;
        forceFreshAppReload('✨ Applying downloaded update...');
    }
}

function initAutoUpdateManager() {
    cleanCacheBustParamFromUrl();
    var verBadge = document.getElementById('appVersionBadge');
    if (verBadge) verBadge.textContent = APP_BUILD_VERSION;

    if (!('serviceWorker' in navigator)) return;

    navigator.serviceWorker.addEventListener('controllerchange', function() {
        if (swReloadInProgress) return;
        var lastReload = 0;
        try { lastReload = parseInt(sessionStorage.getItem('cc_last_sw_reload') || '0', 10) || 0; } catch (e) {}
        if (Date.now() - lastReload < 10000) return;

        if (matchActive) {
            pendingAppUpdateReload = true;
            showToast('✨ Update ready! Will auto-apply after match.');
        } else {
            forceFreshAppReload('✨ New update installed! Refreshing...');
        }
    });

    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function(reg) {
        swRegistrationRef = reg;

        function activateWaitingWorker(worker) {
            if (!worker) return;
            try { worker.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {}
        }

        if (reg.waiting) activateWaitingWorker(reg.waiting);

        reg.addEventListener('updatefound', function() {
            var newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', function() {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    activateWaitingWorker(newWorker);
                }
            });
        });

        reg.update().catch(function() {});

        document.addEventListener('visibilitychange', function() {
            if (document.visibilityState === 'visible' && swRegistrationRef) {
                swRegistrationRef.update().catch(function() {});
                triggerDeferredUpdateIfReady();
            }
        });
        window.addEventListener('online', function() {
            if (swRegistrationRef) swRegistrationRef.update().catch(function() {});
        });

        setInterval(function() {
            if (swRegistrationRef && navigator.onLine) {
                swRegistrationRef.update().catch(function() {});
            }
        }, 10 * 60 * 1000);
    }).catch(function() {});
}

function checkForAppUpdateManual() {
    if (!navigator.onLine) return showToast('📴 Connect to internet to check for updates');
    showToast('🔄 Checking for latest update...');
    if ('serviceWorker' in navigator && swRegistrationRef) {
        swRegistrationRef.update().then(function() {
            if (swRegistrationRef.waiting) {
                swRegistrationRef.waiting.postMessage({ type: 'SKIP_WAITING' });
                setTimeout(function() { forceFreshAppReload('✨ Applying latest update...'); }, 350);
            } else {
                forceFreshAppReload('🔄 Refreshing latest version (data safe)...');
            }
        }).catch(function() {
            forceFreshAppReload('🔄 Refreshing latest version...');
        });
    } else {
        forceFreshAppReload('🔄 Refreshing latest version...');
    }
}

/* ==========================================================================
   LIVE SPECTATOR EMOJI REACTIONS ENGINE (FIREBASE REAL-TIME SYNC)
   ========================================================================== */
var activeSpectatorRoomCode = '';
var activeReactionsRef = null;
var reactionsListenStartMs = 0;
var lastReactionSendMs = 0;

function spawnFloatingReactionEmoji(emoji) {
    var layer = document.getElementById('liveReactionFloatLayer');
    if (!layer || !emoji) return;
    var el = document.createElement('div');
    el.className = 'floating-reaction-emoji';
    el.textContent = emoji;
    var leftPct = 14 + Math.random() * 72;
    el.style.left = leftPct.toFixed(1) + '%';
    el.style.setProperty('--drift-mid', Math.round((Math.random() - 0.5) * 34) + 'px');
    el.style.setProperty('--drift-end', Math.round((Math.random() - 0.5) * 62) + 'px');
    el.style.setProperty('--drift-top', Math.round((Math.random() - 0.5) * 48) + 'px');
    el.style.fontSize = (24 + Math.floor(Math.random() * 12)) + 'px';
    layer.appendChild(el);
    setTimeout(function() {
        if (el.parentNode) el.parentNode.removeChild(el);
    }, 2400);
}

function stopRoomReactionsListener() {
    if (activeReactionsRef) {
        try { activeReactionsRef.off(); } catch (e) {}
        activeReactionsRef = null;
    }
}

function startRoomReactionsListener(code) {
    if (!database || !code) return;
    stopRoomReactionsListener();
    reactionsListenStartMs = Date.now() - 800;
    activeReactionsRef = database.ref('live_room_reactions/' + code).limitToLast(12);
    activeReactionsRef.on('child_added', function(snap) {
        var r = snap.val();
        if (!r || !r.emoji) return;
        if (r.ts && r.ts < reactionsListenStartMs) return;
        if (r.sender && r.sender === getCurrentMatchOwnerUid() && (Date.now() - (r.ts || 0)) < 1200) return;
        spawnFloatingReactionEmoji(r.emoji);
    });
}

function sendSpectatorReaction(emoji) {
    var now = Date.now();
    if (now - lastReactionSendMs < 220) return;
    lastReactionSendMs = now;
    spawnFloatingReactionEmoji(emoji);
    if (specAudioEnabled && settings.sfx) playSFX('dot');
    var code = activeSpectatorRoomCode || hostRoomCode;
    if (database && code) {
        try {
            database.ref('live_room_reactions/' + code).push({
                emoji: emoji,
                ts: now,
                sender: getCurrentMatchOwnerUid()
            });
        } catch (e) {}
    }
}


/* ==========================================================================
   V16 ULTRA VISUAL POLISH ENGINE
   - Team-Color Dynamic Jumbotron Glow & Over Heat Strip
   - Big-Moment Broadcast Banner (4 / 6 / W / HAT-TRICK)
   - Glass Frost Depth & Custom Accent Swatch Controls
   - Animated Number Rollers & 3D Specular Tilt Sheen
   - 1:1 Holographic Player Trading Card PNG Generator
   ========================================================================== */
function getActiveSideAccentColor(side) {
    if (matchMode === 'team') {
        return getReadableThemeColor(side === 'A' ? (teamAColor || '#4285f4') : (teamBColor || '#ff1744'));
    }
    var sq = side === 'A' ? teamA : teamB;
    var p = (sq && sq[0]) ? sq[0] : null;
    if (p && p.theme) return getReadableThemeColor(p.theme);
    return side === 'A' ? '#f5c542' : '#38bdf8';
}

function syncLiveJumbotronTeamGlow() {
    var box = document.getElementById('liveJumbotronBox');
    if (!box) return;
    var batCol = '#f5c542', bowlCol = '#38bdf8';
    if (matchMode === 'ffa') {
        var b = battingTeam[cur];
        batCol = (b && b.theme) ? getReadableThemeColor(b.theme) : '#f5c542';
    } else if (isSecondInnings) {
        batCol = getActiveSideAccentColor('B');
        bowlCol = getActiveSideAccentColor('A');
    } else {
        batCol = getActiveSideAccentColor('A');
        bowlCol = getActiveSideAccentColor('B');
    }
    box.style.setProperty('--jumbo-bat-glow', batCol);
    box.style.setProperty('--jumbo-bowl-glow', bowlCol);
}

var bmBannerTimer = null;
function triggerBroadcastMomentBanner(type, subtitle, statText) {
    var el = document.getElementById('broadcastMomentBanner');
    if (!el) return;
    var emb = document.getElementById('bmBannerEmblem');
    var kck = document.getElementById('bmBannerKicker');
    var ttl = document.getElementById('bmBannerTitle');
    var sub = document.getElementById('bmBannerSub');
    var stEl = document.getElementById('bmBannerStat');

    var cfg = {
        four:     { emblem: '4',  kicker: 'BOUNDARY ALERT',   title: 'CRACKING FOUR!', cls: 'bm-four' },
        six:      { emblem: '6',  kicker: 'MAXIMUM ALERT',    title: 'MASSIVE SIX!',   cls: 'bm-six' },
        wicket:   { emblem: 'W',  kicker: 'BREAKTHROUGH',     title: 'WICKET DOWN!',   cls: 'bm-wicket' },
        hattrick: { emblem: '🔥', kicker: 'HISTORIC MOMENT',  title: 'HAT-TRICK!!!',   cls: 'bm-hattrick' }
    }[type] || { emblem: '🏏', kicker: 'LIVE MOMENT', title: 'BIG MOMENT!', cls: 'bm-four' };

    el.className = 'broadcast-moment-banner ' + cfg.cls;
    if (emb) emb.textContent = cfg.emblem;
    if (kck) kck.textContent = cfg.kicker;
    if (ttl) ttl.textContent = cfg.title;
    if (sub) sub.textContent = (subtitle || 'STADIUM LIVE').toUpperCase();
    if (stEl) {
        if (statText) { stEl.textContent = statText; stEl.style.display = 'block'; }
        else { stEl.style.display = 'none'; }
    }

    void el.offsetWidth;
    el.classList.add('bm-active');
    if (bmBannerTimer) clearTimeout(bmBannerTimer);
    bmBannerTimer = setTimeout(function() {
        el.classList.remove('bm-active');
    }, 2200);
}

var ltTickerTimer = null;
var lastPartnershipAlerted = 0;
var lastCrunchBallsAlerted = -1;

function triggerLowerThirdAlert(kicker, headline, detail, isDanger) {
    var el = document.getElementById('broadcastLowerThird');
    if (!el) return;
    var kEl = document.getElementById('ltKicker');
    var hEl = document.getElementById('ltHeadline');
    var dEl = document.getElementById('ltDetail');
    el.className = 'broadcast-lower-third' + (isDanger ? ' lt-danger' : '');
    if (kEl) kEl.textContent = (kicker || 'MILESTONE ALERT').toUpperCase();
    if (hEl) hEl.textContent = headline || '';
    if (dEl) dEl.textContent = detail || '';
    void el.offsetWidth;
    el.classList.add('lt-active');
    if (ltTickerTimer) clearTimeout(ltTickerTimer);
    ltTickerTimer = setTimeout(function() {
        el.classList.remove('lt-active');
    }, 3650);
}

function evaluateBroadcastLowerThirdMilestones(eventType, batterObj, bowlerObj) {
    if (!matchActive) return;

    if (eventType === 'wicket' && bowlerObj) {
        var last2 = allBalls.filter(function(b) { return b.legal; }).slice(-2);
        if (last2.length === 2 && last2.every(function(b) { return b.wicket && b.bowler === bowlerObj.name; })) {
            triggerLowerThirdAlert('HAT-TRICK BALL!', bowlerObj.name.toUpperCase() + ' ON A HAT-TRICK', '2 wickets in 2 consecutive balls!', true);
            return;
        }
    }

    if (eventType === 'run') {
        var milestones = [25, 50, 75, 100, 150];
        for (var i = milestones.length - 1; i >= 0; i--) {
            var ms = milestones[i];
            if (partnershipRuns >= ms && lastPartnershipAlerted < ms) {
                lastPartnershipAlerted = ms;
                var nsName = (nonStriker !== -1 && battingTeam[nonStriker]) ? (' & ' + battingTeam[nonStriker].name) : '';
                var bName = batterObj ? batterObj.name : 'Batters';
                triggerLowerThirdAlert('PARTNERSHIP MILESTONE', ms + ' RUN PARTNERSHIP!', bName + nsName + ' • ' + partnershipRuns + ' (' + partnershipBalls + 'b)', false);
                return;
            }
        }
    }

    if (isSecondInnings && matchMode !== 'ffa' && maxOvers !== 999) {
        var totalRuns = getTotalRuns(), legalB = getLegalBallsCount();
        var needed = Math.max(0, targetToWin - totalRuns);
        var remBalls = Math.max(0, (isSuperOver ? 6 : maxOvers * 6) - legalB);
        if (needed > 0 && (remBalls === 12 || remBalls === 6 || remBalls === 3 || remBalls === 1) && lastCrunchBallsAlerted !== remBalls) {
            lastCrunchBallsAlerted = remBalls;
            var tag = remBalls === 6 ? 'FINAL OVER THRILLER' : (remBalls <= 3 ? 'LAST-BALL DRAMA' : 'CRUNCH TIME');
            triggerLowerThirdAlert(tag, 'NEED ' + needed + ' OFF ' + remBalls + ' BALL' + (remBalls > 1 ? 'S' : ''), (teamBName || 'Chasers') + ' • RRR ' + ((needed / remBalls) * 6).toFixed(2), needed > remBalls * 2);
        }
    }
}

function renderRecentOversHeatStrip() {
    var wrap = document.getElementById('recentOversHeatWrap');
    var strip = document.getElementById('recentOversHeatStrip');
    if (!wrap || !strip) return;
    if (!overByOver || !overByOver.length) {
        wrap.style.display = 'none';
        strip.innerHTML = '';
        return;
    }
    wrap.style.display = 'block';
    var totalOv = overByOver.length;
    var startIdx = Math.max(0, totalOv - 3);
    var htmlParts = [];
    for (var i = startIdx; i < totalOv; i++) {
        var r = overByOver[i] || 0;
        var w = overWickets[i] || 0;
        var cls = 'over-heat-pill ';
        var tag = '';
        if (w > 0) { cls += 'heat-wkt'; tag = ' • ' + w + 'W'; }
        else if (r >= 12) { cls += 'heat-hot'; tag = ' 🔥'; }
        else if (r <= 5) { cls += 'heat-tight'; tag = ' 🛡️'; }
        htmlParts.push('<span class="' + cls + '">O' + (i + 1) + ': ' + r + 'R' + tag + '</span>');
    }
    strip.innerHTML = htmlParts.join('');
}

function triggerNumberRollAnim(el) {
    if (!el) return;
    el.classList.remove('num-roll-tick');
    void el.offsetWidth;
    el.classList.add('num-roll-tick');
}

function setGlassDepth(level, silent) {
    var valid = ['low', 'medium', 'ultra'];
    if (!valid.includes(level)) level = 'medium';
    settings.glassDepth = level;
    document.body.setAttribute('data-glass-depth', level);
    valid.forEach(function(lv) {
        var btn = document.getElementById('glassDepth_' + lv);
        if (btn) btn.classList.toggle('active', lv === level);
    });
    var badge = document.getElementById('glassDepthBadge');
    if (badge) badge.textContent = level.toUpperCase();
    if (!silent) {
        saveSettings();
        showToast('✨ Glass Depth: ' + level.toUpperCase());
    }
}

function setCustomAccentColor(hex, silent) {
    settings.customAccent = hex || '';
    if (hex) {
        document.body.style.setProperty('--gold', hex);
        document.body.style.setProperty('--gold2', hex);
        document.body.style.setProperty('--border-hi', hex);
    } else {
        document.body.style.removeProperty('--gold');
        document.body.style.removeProperty('--gold2');
        document.body.style.removeProperty('--border-hi');
    }
    document.querySelectorAll('.accent-swatch-dot').forEach(function(dot) {
        dot.classList.toggle('active', Boolean(hex && dot.getAttribute('data-accent') === hex));
    });
    if (!silent) {
        saveSettings();
        showToast(hex ? '🎨 Custom Accent Applied!' : '🎨 Theme Accent Restored');
    }
}

function applyVisualPolishSettings(silent) {
    setGlassDepth(settings.glassDepth || 'medium', true);
    setCustomAccentColor(settings.customAccent || '', true);
}

/* 3D Specular Tilt Sheen Binding for Hero & Post-Match MVP Cards */
function bindSpecularTiltCards() {
    document.querySelectorAll('.specular-tilt-card').forEach(function(card) {
        if (card.getAttribute('data-tilt-bound') === '1') return;
        card.setAttribute('data-tilt-bound', '1');
        card.addEventListener('pointermove', function(e) {
            var rect = card.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            var px = (e.clientX - rect.left) / rect.width;
            var py = (e.clientY - rect.top) / rect.height;
            var rx = ((0.5 - py) * 7).toFixed(2) + 'deg';
            var ry = ((px - 0.5) * 8).toFixed(2) + 'deg';
            card.style.setProperty('--tilt-x', rx);
            card.style.setProperty('--tilt-y', ry);
            card.style.setProperty('--sheen-x', Math.round(px * 100) + '%');
            card.style.setProperty('--sheen-y', Math.round(py * 100) + '%');
            card.style.setProperty('--sheen-opacity', '0.78');
        }, { passive: true });
        card.addEventListener('pointerleave', function() {
            card.style.setProperty('--tilt-x', '0deg');
            card.style.setProperty('--tilt-y', '0deg');
            card.style.setProperty('--sheen-opacity', '0.35');
        }, { passive: true });
    });
}

/* ================== 1:1 HOLOGRAPHIC PLAYER TRADING CARD (1080x1080 PNG) ================== */
var activeTradingCardPlayerName = 'player';

function openPlayerTradingCardModal(idx) {
    var p = players[idx];
    if (!p) return;
    activeTradingCardPlayerName = (p.name || 'player').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    var c = p.career || {};
    checkAndAwardBadges(p);
    var radar = computePlayerRadarMetrics(p);
    var avg = c.matches ? (c.runs / c.matches).toFixed(1) : '0.0';
    var sr = c.balls ? ((c.runs / c.balls) * 100).toFixed(1) : '0.0';
    var winPct = c.matches ? Math.round(((c.wins || 0) / c.matches) * 100) : 0;
    var econ = c.ballsBowled ? ((c.runsConceded / c.ballsBowled) * 6).toFixed(2) : '0.00';
    var accent = p.theme || '#f5c542';

    var canvas = document.getElementById('playerTradingCardCanvas');
    if (!canvas) return;
    canvas.width = 1080; canvas.height = 1080;
    var ctx = canvas.getContext('2d');

    function renderCardArtwork(avatarImg) {
        // 1. Deep Holographic Obsidian Base
        var bg = ctx.createLinearGradient(0, 0, 1080, 1080);
        bg.addColorStop(0, '#040610');
        bg.addColorStop(0.45, '#0e1730');
        bg.addColorStop(1, '#060814');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 1080, 1080);

        // 2. Holographic Glow Orbs
        var g1 = ctx.createRadialGradient(240, 220, 20, 240, 220, 520);
        g1.addColorStop(0, 'rgba(245, 197, 66, 0.30)');
        g1.addColorStop(1, 'rgba(245, 197, 66, 0)');
        ctx.fillStyle = g1; ctx.fillRect(0, 0, 1080, 1080);

        var g2 = ctx.createRadialGradient(860, 820, 20, 860, 820, 520);
        g2.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
        g2.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g2; ctx.fillRect(0, 0, 1080, 1080);

        // Diagonal holographic foil streaks
        ctx.save();
        ctx.globalAlpha = 0.065;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(0, 320); ctx.lineTo(420, 0); ctx.lineTo(580, 0); ctx.lineTo(0, 480); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(1080, 560); ctx.lineTo(540, 1080); ctx.lineTo(720, 1080); ctx.lineTo(1080, 740); ctx.closePath(); ctx.fill();
        ctx.restore();

        // 3. Outer Metallic Pro Frame & Corner Brackets
        drawRoundedRectPath(ctx, 30, 30, 1020, 1020, 38);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 4;
        ctx.stroke();

        drawRoundedRectPath(ctx, 48, 48, 984, 984, 30);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // 4. Top Header Brand Pill
        drawRoundedRectPath(ctx, 320, 68, 440, 42, 21);
        ctx.fillStyle = 'rgba(245, 197, 66, 0.18)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(245, 197, 66, 0.72)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f5c542';
        ctx.font = '900 19px Outfit, sans-serif';
        ctx.fillText('⚡ CRIC CLASH  •  PRO PLAYER CARD', 540, 96);

        // 5. Left OVR Rating Shield Crest
        drawRoundedRectPath(ctx, 82, 148, 190, 216, 26);
        var ovrGrad = ctx.createLinearGradient(82, 148, 272, 364);
        ovrGrad.addColorStop(0, 'rgba(245, 197, 66, 0.28)');
        ovrGrad.addColorStop(1, 'rgba(15, 23, 42, 0.78)');
        ctx.fillStyle = ovrGrad;
        ctx.fill();
        ctx.strokeStyle = '#f5c542';
        ctx.lineWidth = 3.5;
        ctx.stroke();

        ctx.fillStyle = '#f5c542';
        ctx.font = '900 22px Outfit, sans-serif';
        ctx.fillText('OVERALL', 177, 190);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 88px "Space Grotesk", sans-serif';
        ctx.fillText(String(radar.ovr), 177, 282);
        ctx.fillStyle = '#00e676';
        ctx.font = '900 20px Outfit, sans-serif';
        ctx.fillText('WIN ' + winPct + '%', 177, 334);

        // 6. Center Circular Holographic Player Portrait
        var avCx = 540, avCy = 256, avR = 112;
        ctx.save();
        ctx.beginPath(); ctx.arc(avCx, avCy, avR + 9, 0, Math.PI * 2);
        ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.stroke();
        ctx.beginPath(); ctx.arc(avCx, avCy, avR, 0, Math.PI * 2); ctx.clip();
        if (avatarImg) {
            var side = Math.min(avatarImg.width, avatarImg.height);
            var sx = (avatarImg.width - side) / 2, sy = (avatarImg.height - side) / 2;
            ctx.drawImage(avatarImg, sx, sy, side, side, avCx - avR, avCy - avR, avR * 2, avR * 2);
        } else {
            var avBg = ctx.createLinearGradient(avCx - avR, avCy - avR, avCx + avR, avCy + avR);
            avBg.addColorStop(0, '#1e293b'); avBg.addColorStop(1, '#0f172a');
            ctx.fillStyle = avBg; ctx.fillRect(avCx - avR, avCy - avR, avR * 2, avR * 2);
            ctx.fillStyle = accent;
            ctx.font = '900 84px "Space Grotesk", sans-serif';
            ctx.textBaseline = 'middle';
            ctx.fillText((p.name || '?').substring(0, 2).toUpperCase(), avCx, avCy + 4);
            ctx.textBaseline = 'alphabetic';
        }
        ctx.restore();

        // 7. Right 6-Axis Mini Radar Emblem on Canvas
        drawRoundedRectPath(ctx, 808, 148, 190, 216, 26);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = '900 16px Outfit, sans-serif';
        ctx.fillText('SKILL RADAR', 903, 180);

        var rcx = 903, rcy = 272, rRad = 66;
        for (var rg = 1; rg <= 3; rg++) {
            ctx.beginPath();
            for (var ai = 0; ai < 6; ai++) {
                var ang = (Math.PI * 2 * ai) / 6 - Math.PI / 2;
                var rx = rcx + (rRad * rg / 3) * Math.cos(ang);
                var ry = rcy + (rRad * rg / 3) * Math.sin(ang);
                if (ai === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
            }
            ctx.closePath();
            ctx.strokeStyle = 'rgba(255,255,255,0.16)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }
        ctx.beginPath();
        for (var vi = 0; vi < 6; vi++) {
            var ratio = Math.max(0.18, Math.min(1, (radar.values[vi] || 20) / 100));
            var vang = (Math.PI * 2 * vi) / 6 - Math.PI / 2;
            var vx = rcx + rRad * ratio * Math.cos(vang);
            var vy = rcy + rRad * ratio * Math.sin(vang);
            if (vi === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.stroke();

        // 8. Player Nameplate Banner
        var pNameUp = (p.name || 'PLAYER').toUpperCase();
        fitPosterText(ctx, pNameUp, 860, 62, '900', '"Space Grotesk", sans-serif');
        ctx.fillStyle = '#ffffff';
        ctx.fillText(pNameUp, 540, 448);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '800 23px Outfit, sans-serif';
        ctx.fillText('MATCHES: ' + (c.matches || 0) + '   •   WINS: ' + (c.wins || 0) + '   •   BEST STREAK: ' + (c.maxStreak || 0) + '🔥', 540, 492);

        // 9. Pro 6-Tile Career Stats Grid (3x2)
        var statTiles = [
            { lbl: '🏏 CAREER RUNS', val: String(c.runs || 0),      col: '#f5c542' },
            { lbl: '⭐ HIGHEST',      val: String(c.best || 0),      col: '#fde047' },
            { lbl: '⚡ STRIKE RATE',  val: sr,                       col: '#00e676' },
            { lbl: '🎯 WICKETS',      val: String(c.wickets || 0),   col: '#38bdf8' },
            { lbl: '📊 AVERAGE',      val: avg,                      col: '#e2e8f0' },
            { lbl: '🔥 ECONOMY',      val: econ,                     col: '#c084fc' }
        ];
        statTiles.forEach(function(st, i) {
            var colIdx = i % 3, rowIdx = Math.floor(i / 3);
            var tx = 82 + colIdx * 316, ty = 528 + rowIdx * 164;
            drawRoundedRectPath(ctx, tx, ty, 294, 142, 22);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#94a3b8';
            ctx.font = '900 18px Outfit, sans-serif';
            ctx.fillText(st.lbl, tx + 147, ty + 44);

            ctx.fillStyle = st.col;
            ctx.font = '900 46px "Space Grotesk", sans-serif';
            ctx.fillText(st.val, tx + 147, ty + 108);
        });

        // 10. Top Unlocked Badges Strip
        drawRoundedRectPath(ctx, 82, 868, 916, 98, 22);
        ctx.fillStyle = 'rgba(245, 197, 66, 0.11)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(245, 197, 66, 0.42)';
        ctx.lineWidth = 2;
        ctx.stroke();

        var bList = (c.badges || []).slice(-3).reverse();
        ctx.fillStyle = '#f5c542';
        ctx.font = '900 17px Outfit, sans-serif';
        ctx.fillText('🎖️ UNLOCKED BADGES (' + (c.badges ? c.badges.length : 0) + '/' + MASTER_BADGES.length + ')', 540, 902);

        var badgeLine = bList.length ? bList.join('   •   ') : 'PLAY MATCHES TO UNLOCK CHAMPIONSHIP BADGES';
        fitPosterText(ctx, badgeLine, 870, 23, '900', 'Outfit, sans-serif');
        ctx.fillStyle = '#ffffff';
        ctx.fillText(badgeLine, 540, 944);

        // 11. Footer
        ctx.fillStyle = '#f5c542';
        ctx.font = '900 20px "Space Grotesk", sans-serif';
        ctx.fillText('CRIC CLASH  •  OFFICIAL CAREER TRADING CARD', 540, 1012);

        document.getElementById('playerTradingCardModal').classList.add('open');
    }

    if (p.avatar) {
        var img = new Image();
        img.onload = function() { renderCardArtwork(img); };
        img.onerror = function() { renderCardArtwork(null); };
        img.src = p.avatar;
    } else {
        renderCardArtwork(null);
    }
}

function closePlayerTradingCardModal() {
    var m = document.getElementById('playerTradingCardModal');
    if (m) m.classList.remove('open');
}

function downloadPlayerTradingCard() {
    var c = document.getElementById('playerTradingCardCanvas');
    if (!c) return;
    var a = document.createElement('a');
    a.download = 'cric-clash-card-' + activeTradingCardPlayerName + '.png';
    a.href = c.toDataURL('image/png');
    a.click();
    showToast('📥 1:1 Player Trading Card Saved!');
}

function sharePlayerTradingCard() {
    var c = document.getElementById('playerTradingCardCanvas');
    if (!c) return;
    if (navigator.canShare && c.toBlob) {
        c.toBlob(function(blob) {
            var file = new File([blob], 'cric-clash-player-card.png', { type: 'image/png' });
            if (navigator.canShare({ files: [file] })) {
                navigator.share({ title: 'CRIC CLASH Player Card', text: 'Check out this CRIC CLASH Pro Player Card!', files: [file] }).catch(function() {});
                return;
            }
            downloadPlayerTradingCard();
        });
    } else {
        downloadPlayerTradingCard();
    }
}



/* ==========================================================================
   V19 1-TAP SAVED SQUAD PRESETS & AUCTION / RANDOM TEAM DRAFTER ENGINE
   ========================================================================== */
var savedSquadPresets = [];
var drafterMode = 'balanced';
var drafterPoolIndices = [];
var drafterTeamAIndices = [];
var drafterTeamBIndices = [];
var drafterCaptainTurn = 'A';

function loadSavedSquadPresets() {
    try {
        var raw = localStorage.getItem('cric_squad_presets_v19');
        savedSquadPresets = raw ? (JSON.parse(raw) || []) : [];
    } catch (e) { savedSquadPresets = []; }
    renderSavedSquadPresetsBar();
}

function persistSavedSquadPresets() {
    safeLocalStorageSet('cric_squad_presets_v19', JSON.stringify(savedSquadPresets));
}

function getCheckedTeamPlayerNames(side) {
    var cls = side === 'A' ? '.teamA-cb:checked' : '.teamB-cb:checked';
    var names = [];
    document.querySelectorAll(cls).forEach(function(cb) {
        var idx = parseInt(cb.value, 10);
        if (players[idx]) names.push(players[idx].name);
    });
    return names;
}

function saveTeamSquadPreset(side) {
    var nameEl = document.getElementById(side === 'A' ? 'setupTeamAName' : 'setupTeamBName');
    var colEl = document.getElementById(side === 'A' ? 'teamAColorPicker' : 'teamBColorPicker');
    var tName = (nameEl && nameEl.value.trim()) ? nameEl.value.trim() : ('Team ' + side);
    var tCol = (colEl && colEl.value) ? colEl.value : (side === 'A' ? '#4285f4' : '#ff1744');
    var pNames = getCheckedTeamPlayerNames(side);
    if (!pNames.length) return showToast('⚠️ Pick at least 1 player in Team ' + side + ' first!');

    savedSquadPresets = savedSquadPresets.filter(function(pr) { return pr.name.toLowerCase() !== tName.toLowerCase(); });
    savedSquadPresets.unshift({ id: 'sq_' + Date.now(), name: tName, color: tCol, players: pNames });
    if (savedSquadPresets.length > 12) savedSquadPresets = savedSquadPresets.slice(0, 12);
    persistSavedSquadPresets();
    renderSavedSquadPresetsBar();
    showToast('✅ Saved Squad Preset: ' + tName + ' (' + pNames.length + 'P)');
}

function setTeamSetupSelectionByNames(side, teamName, colorHex, playerNames) {
    var nameEl = document.getElementById(side === 'A' ? 'setupTeamAName' : 'setupTeamBName');
    var colEl = document.getElementById(side === 'A' ? 'teamAColorPicker' : 'teamBColorPicker');
    if (nameEl && teamName) nameEl.value = teamName;
    if (colEl && colorHex) {
        colEl.value = colorHex;
        updateTeamSetupAura(side, colorHex);
    }

    var activeClass = side === 'A' ? 'selected-teamA' : 'selected-teamB';
    var otherSide = side === 'A' ? 'B' : 'A';
    var otherActiveClass = otherSide === 'A' ? 'selected-teamA' : 'selected-teamB';
    var lowerTarget = (playerNames || []).map(function(n) { return String(n).toLowerCase(); });

    players.forEach(function(p, idx) {
        var cb = document.getElementById('cb_' + side + '_' + idx);
        var card = document.getElementById('pickCard_' + side + '_' + idx);
        var want = lowerTarget.includes(p.name.toLowerCase());
        if (cb) cb.checked = want;
        if (card) card.classList.toggle(activeClass, want);
        if (want) {
            var oCb = document.getElementById('cb_' + otherSide + '_' + idx);
            var oCard = document.getElementById('pickCard_' + otherSide + '_' + idx);
            if (oCb) oCb.checked = false;
            if (oCard) oCard.classList.remove(otherActiveClass);
        }
    });
    updateSquadCounts();
}

function loadTeamSquadPreset(presetId, side) {
    var pr = savedSquadPresets.find(function(x) { return x.id === presetId; });
    if (!pr) return;
    setTeamSetupSelectionByNames(side, pr.name, pr.color, pr.players);
    showToast('⚡ Loaded ' + pr.name + ' into Team ' + side);
}

function deleteTeamSquadPreset(presetId) {
    savedSquadPresets = savedSquadPresets.filter(function(x) { return x.id !== presetId; });
    persistSavedSquadPresets();
    renderSavedSquadPresetsBar();
    showToast('🗑️ Squad preset deleted');
}

function renderSavedSquadPresetsBar() {
    var bar = document.getElementById('savedSquadPresetsBar');
    if (!bar) return;
    if (!savedSquadPresets.length) {
        bar.innerHTML = '<span style="font-size:8.5px;color:var(--muted)">No saved squads yet — pick players &amp; tap SAVE A / SAVE B</span>';
        return;
    }
    bar.innerHTML = savedSquadPresets.map(function(pr) {
        return '<div class="preset-chip-card">' +
            '<span style="width:8px;height:8px;border-radius:50%;background:' + (pr.color || '#e2be67') + ';display:inline-block"></span>' +
            '<span>' + pr.name + ' (' + (pr.players ? pr.players.length : 0) + ')</span>' +
            '<button type="button" class="preset-load-tag" style="background:rgba(96,165,250,0.22);color:#60a5fa" onclick="loadTeamSquadPreset(\'' + pr.id + '\',\'A\')">→ A</button>' +
            '<button type="button" class="preset-load-tag" style="background:rgba(244,63,94,0.22);color:#fb7185" onclick="loadTeamSquadPreset(\'' + pr.id + '\',\'B\')">→ B</button>' +
            '<button type="button" class="preset-load-tag" style="background:transparent;color:var(--muted)" onclick="deleteTeamSquadPreset(\'' + pr.id + '\')">✕</button></div>';
    }).join('');
}

function openTeamDrafterModal() {
    if (players.length < 2) return showToast('⚠️ Add at least 2 players first!');
    drafterMode = 'balanced';
    drafterPoolIndices = players.map(function(_, i) { return i; });
    drafterTeamAIndices = [];
    drafterTeamBIndices = [];
    drafterCaptainTurn = 'A';
    var nA = document.getElementById('setupTeamAName'), nB = document.getElementById('setupTeamBName');
    if (document.getElementById('draftTeamAName') && nA) document.getElementById('draftTeamAName').value = nA.value || 'Team A';
    if (document.getElementById('draftTeamBName') && nB) document.getElementById('draftTeamBName').value = nB.value || 'Team B';
    setDrafterMode('balanced');
    var prev = document.getElementById('drafterResultPreview');
    if (prev) prev.style.display = 'none';
    document.getElementById('teamDrafterModal').classList.add('open');
}

function closeTeamDrafterModal() {
    var m = document.getElementById('teamDrafterModal');
    if (m) m.classList.remove('open');
}

function setDrafterMode(mode) {
    drafterMode = mode || 'balanced';
    ['balanced', 'random', 'captain'].forEach(function(k) {
        var b = document.getElementById('draftModeBtn_' + k);
        if (b) b.classList.toggle('active', k === drafterMode);
    });
    var capBox = document.getElementById('drafterCaptainStatus');
    var runBtn = document.getElementById('drafterRunBtn');
    if (drafterMode === 'captain') {
        drafterTeamAIndices = [];
        drafterTeamBIndices = [];
        drafterCaptainTurn = 'A';
        if (capBox) capBox.style.display = 'block';
        if (runBtn) runBtn.style.display = 'none';
        updateDrafterCaptainStatus();
        renderDrafterResultPreview();
    } else {
        if (capBox) capBox.style.display = 'none';
        if (runBtn) runBtn.style.display = 'block';
    }
    renderDrafterPoolList();
}

function updateDrafterCaptainStatus() {
    var capBox = document.getElementById('drafterCaptainStatus');
    if (!capBox) return;
    var tName = drafterCaptainTurn === 'A'
        ? ((document.getElementById('draftTeamAName') || {}).value || 'Team A')
        : ((document.getElementById('draftTeamBName') || {}).value || 'Team B');
    capBox.textContent = '👑 CAPTAIN PICK TURN: ' + tName.toUpperCase() + ' (TAP A PLAYER)';
}

function selectAllDrafterPool(allOn) {
    if (drafterMode === 'captain') {
        drafterTeamAIndices = [];
        drafterTeamBIndices = [];
        drafterCaptainTurn = 'A';
        updateDrafterCaptainStatus();
        renderDrafterResultPreview();
    } else {
        drafterPoolIndices = allOn ? players.map(function(_, i) { return i; }) : [];
    }
    renderDrafterPoolList();
}

function toggleDrafterPoolPlayer(idx) {
    if (drafterMode === 'captain') {
        if (drafterTeamAIndices.includes(idx)) {
            drafterTeamAIndices = drafterTeamAIndices.filter(function(x) { return x !== idx; });
        } else if (drafterTeamBIndices.includes(idx)) {
            drafterTeamBIndices = drafterTeamBIndices.filter(function(x) { return x !== idx; });
        } else {
            if (drafterCaptainTurn === 'A') { drafterTeamAIndices.push(idx); drafterCaptainTurn = 'B'; }
            else { drafterTeamBIndices.push(idx); drafterCaptainTurn = 'A'; }
        }
        updateDrafterCaptainStatus();
        renderDrafterPoolList();
        renderDrafterResultPreview();
        return;
    }
    if (drafterPoolIndices.includes(idx)) {
        drafterPoolIndices = drafterPoolIndices.filter(function(x) { return x !== idx; });
    } else {
        drafterPoolIndices.push(idx);
    }
    renderDrafterPoolList();
}

function renderDrafterPoolList() {
    var box = document.getElementById('drafterPoolList');
    if (!box) return;
    box.innerHTML = players.map(function(p, idx) {
        var ovr = computePlayerRadarMetrics(p).ovr;
        var cls = 'drafter-pool-chip';
        var tag = 'OVR ' + ovr;
        if (drafterMode === 'captain') {
            if (drafterTeamAIndices.includes(idx)) { cls += ' picked-a'; tag = 'TEAM A'; }
            else if (drafterTeamBIndices.includes(idx)) { cls += ' picked-b'; tag = 'TEAM B'; }
        } else if (drafterPoolIndices.includes(idx)) {
            cls += ' selected';
        }
        return '<div class="' + cls + '" onclick="toggleDrafterPoolPlayer(' + idx + ')">' +
            '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + p.name + '</span>' +
            '<span style="font-size:7.5px;color:var(--gold);flex-shrink:0">' + tag + '</span></div>';
    }).join('');
}

function runAutoTeamDraft() {
    if (drafterPoolIndices.length < 2) return showToast('⚠️ Select at least 2 players in pool!');
    var pool = drafterPoolIndices.slice();
    drafterTeamAIndices = [];
    drafterTeamBIndices = [];

    if (drafterMode === 'balanced') {
        pool.sort(function(a, b) {
            return computePlayerRadarMetrics(players[b]).ovr - computePlayerRadarMetrics(players[a]).ovr;
        });
        pool.forEach(function(pIdx, i) {
            var round = Math.floor(i / 2);
            var pickA = (round % 2 === 0) ? (i % 2 === 0) : (i % 2 === 1);
            if (pickA) drafterTeamAIndices.push(pIdx);
            else drafterTeamBIndices.push(pIdx);
        });
    } else {
        for (var i = pool.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
        }
        pool.forEach(function(pIdx, k) {
            if (k % 2 === 0) drafterTeamAIndices.push(pIdx);
            else drafterTeamBIndices.push(pIdx);
        });
    }
    renderDrafterResultPreview();
    showToast(drafterMode === 'balanced' ? '⚖️ Balanced OVR Teams Drafted!' : '🎲 Random Teams Shuffled!');
}

function renderDrafterResultPreview() {
    var prev = document.getElementById('drafterResultPreview');
    if (!prev) return;
    if (!drafterTeamAIndices.length && !drafterTeamBIndices.length) {
        prev.style.display = 'none';
        return;
    }
    prev.style.display = 'block';
    var tA = (document.getElementById('draftTeamAName') || {}).value || 'Team A';
    var tB = (document.getElementById('draftTeamBName') || {}).value || 'Team B';
    if (document.getElementById('draftResTitleA')) document.getElementById('draftResTitleA').textContent = tA.toUpperCase();
    if (document.getElementById('draftResTitleB')) document.getElementById('draftResTitleB').textContent = tB.toUpperCase();

    function avgOvr(arr) {
        if (!arr.length) return 0;
        var sum = arr.reduce(function(acc, idx) { return acc + computePlayerRadarMetrics(players[idx]).ovr; }, 0);
        return Math.round(sum / arr.length);
    }
    if (document.getElementById('draftResOvrA')) document.getElementById('draftResOvrA').textContent = 'AVG OVR ' + avgOvr(drafterTeamAIndices);
    if (document.getElementById('draftResOvrB')) document.getElementById('draftResOvrB').textContent = 'AVG OVR ' + avgOvr(drafterTeamBIndices);

    if (document.getElementById('draftResListA')) {
        document.getElementById('draftResListA').innerHTML = drafterTeamAIndices.map(function(idx) {
            return '<div>• ' + players[idx].name + ' <span style="color:var(--muted);font-size:8px">(' + computePlayerRadarMetrics(players[idx]).ovr + ')</span></div>';
        }).join('') || '<div style="color:var(--muted)">No picks</div>';
    }
    if (document.getElementById('draftResListB')) {
        document.getElementById('draftResListB').innerHTML = drafterTeamBIndices.map(function(idx) {
            return '<div>• ' + players[idx].name + ' <span style="color:var(--muted);font-size:8px">(' + computePlayerRadarMetrics(players[idx]).ovr + ')</span></div>';
        }).join('') || '<div style="color:var(--muted)">No picks</div>';
    }
}

function applyDraftedTeamsToSetup() {
    if (!drafterTeamAIndices.length || !drafterTeamBIndices.length) {
        return showToast('⚠️ Draft at least 1 player for both teams!');
    }
    var tA = (document.getElementById('draftTeamAName') || {}).value.trim() || 'Team A';
    var tB = (document.getElementById('draftTeamBName') || {}).value.trim() || 'Team B';
    var namesA = drafterTeamAIndices.map(function(i) { return players[i].name; });
    var namesB = drafterTeamBIndices.map(function(i) { return players[i].name; });
    setTeamSetupSelectionByNames('A', tA, null, namesA);
    setTeamSetupSelectionByNames('B', tB, null, namesB);
    closeTeamDrafterModal();
    showToast('✅ Drafted Squads Applied to Match Setup!');
}


/* ==========================================================================
   V20 ULTIMATE PRO ENGINES
   1. Gully / Street Cricket Rules Manager
   2. Series / Best-of-3 / Best-of-5 Clash Mode (Series Tracker)
   3. Live Spectator Prediction Poll ("Who Wins?") — Spectator + Host Sync
   4. Live TV Multi-Room Switcher Bar
   5. Auto Super-Over Cinematic Tie-Breaker Overlay
   6. Tournament Points Table & Bracket HD Poster (PNG Export)
   ========================================================================== */

var gullyRules = { wideRun: true, nbRun: true, freeHit: true, reballExtras: true };

function loadGullyRulesUI() {
    try {
        var raw = localStorage.getItem('cc_gully_rules_v21');
        if (raw) gullyRules = Object.assign(gullyRules, JSON.parse(raw) || {});
    } catch (e) {}
    var elW = document.getElementById('ruleWideRun');
    var elN = document.getElementById('ruleNbRun');
    var elF = document.getElementById('ruleFreeHit');
    var elR = document.getElementById('ruleReballExtras');
    if (elW) elW.checked = gullyRules.wideRun !== false;
    if (elN) elN.checked = gullyRules.nbRun !== false;
    if (elF) elF.checked = gullyRules.freeHit !== false;
    if (elR) elR.checked = gullyRules.reballExtras !== false;

    var serSel = document.getElementById('setupSeriesFormat');
    if (serSel && !serSel.getAttribute('data-bound')) {
        serSel.setAttribute('data-bound', '1');
        serSel.addEventListener('change', function() {
            var wrap = document.getElementById('seriesFlipRowWrap');
            if (wrap) wrap.style.display = (parseInt(serSel.value, 10) > 1) ? 'flex' : 'none';
        });
    }
}

function saveGullyRulesFromUI() {
    var elW = document.getElementById('ruleWideRun');
    var elN = document.getElementById('ruleNbRun');
    var elF = document.getElementById('ruleFreeHit');
    var elR = document.getElementById('ruleReballExtras');
    gullyRules = {
        wideRun: elW ? !!elW.checked : true,
        nbRun: elN ? !!elN.checked : true,
        freeHit: elF ? !!elF.checked : true,
        reballExtras: elR ? !!elR.checked : true
    };
    safeLocalStorageSet('cc_gully_rules_v21', JSON.stringify(gullyRules));
}

var activeSeriesData = null;
var activeSeriesMatchPending = false;

function loadActiveSeriesData() {
    try {
        var raw = localStorage.getItem('cc_active_series_v20');
        activeSeriesData = raw ? JSON.parse(raw) : null;
    } catch (e) { activeSeriesData = null; }
    renderActiveSeriesCard();
}

function persistActiveSeriesData() {
    if (activeSeriesData) safeLocalStorageSet('cc_active_series_v20', JSON.stringify(activeSeriesData));
    else { try { localStorage.removeItem('cc_active_series_v20'); } catch (e) {} }
}

function maybeInitSeriesFromSetup() {
    var serEl = document.getElementById('setupSeriesFormat');
    var totalM = serEl ? (parseInt(serEl.value, 10) || 1) : 1;
    if (totalM <= 1 || matchMode === 'ffa') {
        activeSeriesMatchPending = false;
        return;
    }
    var flipEl = document.getElementById('ruleSeriesFlipSides');
    activeSeriesData = {
        id: 'ser_' + Date.now(),
        bestOf: totalM,
        mode: matchMode,
        overs: maxOvers,
        flipSides: flipEl ? !!flipEl.checked : true,
        teamA: teamAName,
        teamB: teamBName,
        teamANames: teamA.map(function(p) { return p.name; }),
        teamBNames: teamB.map(function(p) { return p.name; }),
        winsA: 0,
        winsB: 0,
        ties: 0,
        matches: [],
        clinchedBy: '',
        completed: false
    };
    activeSeriesMatchPending = true;
    persistActiveSeriesData();
    if (serEl) serEl.value = '1';
    var wrap = document.getElementById('seriesFlipRowWrap');
    if (wrap) wrap.style.display = 'none';
}

function recordSeriesMatchResult(rec) {
    if (!activeSeriesData || !rec) return;
    var s = activeSeriesData;
    var w = (rec.winner || '');
    if (w.indexOf(s.teamA) === 0) s.winsA++;
    else if (w.indexOf(s.teamB) === 0) s.winsB++;
    else s.ties++;

    s.matches.push({
        matchNum: s.matches.length + 1,
        recId: rec.id,
        winner: rec.winner,
        scoreA: (rec.teamA === s.teamA) ? rec.inn1Score : rec.inn2Score,
        scoreB: (rec.teamA === s.teamA) ? rec.inn2Score : rec.inn1Score,
        mvpName: rec.mvp ? rec.mvp.name : '-'
    });

    var clinchTarget = Math.floor(s.bestOf / 2) + 1;
    if (!s.clinchedBy) {
        if (s.winsA >= clinchTarget) {
            s.clinchedBy = s.teamA;
            showToast('🏆 SERIES CLINCHED BY ' + s.teamA.toUpperCase() + ' (' + s.winsA + '-' + s.winsB + ')!');
        } else if (s.winsB >= clinchTarget) {
            s.clinchedBy = s.teamB;
            showToast('🏆 SERIES CLINCHED BY ' + s.teamB.toUpperCase() + ' (' + s.winsB + '-' + s.winsA + ')!');
        }
    }
    if (s.matches.length >= s.bestOf) {
        s.completed = true;
    }
    persistActiveSeriesData();
    renderActiveSeriesCard();
}

function computeSeriesLeaders(s) {
    if (!s || !s.matches || !s.matches.length) return null;
    var stats = {};
    s.matches.forEach(function(sm) {
        var rec = matchHistory.find(function(x) { return x.id === sm.recId; });
        if (!rec) return;
        [rec.inn1Data, rec.inn2Data].forEach(function(inn) {
            if (!inn) return;
            (inn.batting || []).forEach(function(b) {
                if (!stats[b.name]) stats[b.name] = { name: b.name, runs: 0, wkts: 0, pts: 0 };
                stats[b.name].runs += (b.runs || 0);
                stats[b.name].pts += (b.runs || 0) + (b.sixes || 0) * 2 + (b.fours || 0);
            });
            (inn.bowling || []).forEach(function(bw) {
                if (!stats[bw.name]) stats[bw.name] = { name: bw.name, runs: 0, wkts: 0, pts: 0 };
                stats[bw.name].wkts += (bw.wicketsTaken || 0);
                stats[bw.name].pts += (bw.wicketsTaken || 0) * 22;
            });
        });
    });
    var arr = Object.keys(stats).map(function(k) { return stats[k]; });
    if (!arr.length) return null;
    var mvp = arr.slice().sort(function(a, b) { return b.pts - a.pts; })[0];
    var topBat = arr.slice().sort(function(a, b) { return b.runs - a.runs; })[0];
    var topBowl = arr.slice().sort(function(a, b) { return b.wkts - a.wkts; })[0];
    return { mvp: mvp, topBat: topBat, topBowl: topBowl };
}

function openSeriesMatchScorecard(recId) {
    var idx = matchHistory.findIndex(function(x) { return x.id === recId; });
    if (idx !== -1) openScorecard(idx);
    else showToast('ℹ️ Scorecard not found in local archive');
}

function playNextSeriesMatch() {
    if (!activeSeriesData) return;
    var s = activeSeriesData;
    if (s.matches.length >= s.bestOf) return showToast('🏆 Series already completed!');

    var nextNum = s.matches.length + 1;
    var flipNow = s.flipSides && (nextNum % 2 === 0);
    var sideAName = flipNow ? s.teamB : s.teamA;
    var sideBName = flipNow ? s.teamA : s.teamB;
    var sideANames = flipNow ? s.teamBNames : s.teamANames;
    var sideBNames = flipNow ? s.teamANames : s.teamBNames;

    function resolveSquad(names) {
        return (names || []).map(function(nm) {
            var reg = players.find(function(x) { return (x.name || '').toLowerCase() === String(nm).toLowerCase(); });
            return createMatchPlayerObj(reg || { name: nm, theme: '#e2be67', career: {} });
        });
    }

    maxOvers = s.overs || 5;
    matchMode = s.mode || '1v1';
    activeLeagueMatchMeta = null;
    isSuperOver = false;
    teamAName = sideAName;
    teamBName = sideBName;
    teamA = resolveSquad(sideANames);
    teamB = resolveSquad(sideBNames);
    if (!teamA.length || !teamB.length) return showToast('⚠️ Could not rebuild series squads');

    activeSeriesMatchPending = true;
    document.getElementById('broadcastModePromptModal').classList.add('open');
}

function shareSeriesSummary() {
    if (!activeSeriesData) return;
    var s = activeSeriesData;
    var ldr = computeSeriesLeaders(s);
    var lines = [
        '🏆 CRIC CLASH — BEST OF ' + s.bestOf + ' SERIES',
        s.teamA + '  ' + s.winsA + ' - ' + s.winsB + '  ' + s.teamB,
        s.clinchedBy ? ('👑 Winner: ' + s.clinchedBy) : ('Match ' + s.matches.length + ' of ' + s.bestOf)
    ];
    s.matches.forEach(function(m) {
        lines.push('• M' + m.matchNum + ': ' + m.winner + ' (' + m.scoreA + ' vs ' + m.scoreB + ')');
    });
    if (ldr && ldr.mvp) {
        lines.push('🏅 Series MVP: ' + ldr.mvp.name + ' (' + ldr.mvp.runs + 'R, ' + ldr.mvp.wkts + 'W)');
    }
    var txt = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function() { showToast('📋 Series Summary Copied!'); }).catch(function() { showToast('📋 Copied!'); });
    } else {
        showToast('📋 ' + s.teamA + ' ' + s.winsA + '-' + s.winsB + ' ' + s.teamB);
    }
}

function endActiveSeries() {
    activeSeriesData = null;
    activeSeriesMatchPending = false;
    persistActiveSeriesData();
    renderActiveSeriesCard();
    showToast('✓ Series closed');
}

function renderActiveSeriesCard() {
    var box = document.getElementById('activeSeriesTrackerCard');
    if (!box) return;
    if (!activeSeriesData) {
        box.style.display = 'none';
        return;
    }
    var s = activeSeriesData;
    box.style.display = 'block';
    var ldr = computeSeriesLeaders(s);
    var statusText = s.completed
        ? ('🏆 SERIES COMPLETE • ' + (s.clinchedBy ? (s.clinchedBy.toUpperCase() + ' WON') : 'DRAWN'))
        : (s.clinchedBy ? ('👑 CLINCHED BY ' + s.clinchedBy.toUpperCase() + ' • DEAD RUBBER AVAILABLE') : ('MATCH ' + s.matches.length + ' / ' + s.bestOf + ' PLAYED'));

    var pillsHtml = '';
    for (var i = 1; i <= s.bestOf; i++) {
        var played = s.matches[i - 1];
        if (played) {
            pillsHtml += '<button type="button" class="series-match-pill done" onclick="openSeriesMatchScorecard(\'' + played.recId + '\')">✓ M' + i + ': ' + played.winner.split(' ')[0] + '</button>';
        } else {
            pillsHtml += '<span class="series-match-pill">M' + i + ' PENDING</span>';
        }
    }

    var leadersHtml = ldr ? ('<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin:7px 0">' +
        '<div class="stat-pill" style="padding:5px"><div style="font-size:7px;color:var(--gold)">SERIES MVP</div><div style="font-size:9.5px;font-weight:900">' + ldr.mvp.name + '</div></div>' +
        '<div class="stat-pill" style="padding:5px"><div style="font-size:7px;color:var(--muted)">TOP RUNS</div><div style="font-size:9.5px;font-weight:900">' + ldr.topBat.name + ' (' + ldr.topBat.runs + ')</div></div>' +
        '<div class="stat-pill" style="padding:5px"><div style="font-size:7px;color:var(--cyan)">TOP WKTS</div><div style="font-size:9.5px;font-weight:900">' + ldr.topBowl.name + ' (' + ldr.topBowl.wkts + ')</div></div></div>') : '';

    var canPlayNext = s.matches.length < s.bestOf;
    box.innerHTML =
        '<div class="flagship-card-hdr" style="margin-bottom:4px">' +
        '<div><div class="flagship-eyebrow">BEST OF ' + s.bestOf + ' SERIES TRACKER</div><div style="font-size:9px;font-weight:800;color:var(--emerald);margin-top:1px">' + statusText + '</div></div>' +
        '<button type="button" class="btn light" style="padding:4px 8px;font-size:8px" onclick="endActiveSeries()">✕ END</button></div>' +
        '<div class="series-scoreline-box">' +
        '<div style="text-align:left;font-weight:900;font-size:11px;color:var(--gold);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + s.teamA + '</div>' +
        '<div class="series-score-num">' + s.winsA + ' — ' + s.winsB + '</div>' +
        '<div style="text-align:right;font-weight:900;font-size:11px;color:var(--cyan);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + s.teamB + '</div></div>' +
        '<div class="series-match-pills">' + pillsHtml + '</div>' +
        leadersHtml +
        '<div style="display:grid;grid-template-columns:' + (canPlayNext ? '1.4fr 1fr' : '1fr') + ';gap:6px;margin-top:8px">' +
        (canPlayNext ? '<button type="button" class="btn gold uniform-btn" onclick="playNextSeriesMatch()">▶ PLAY MATCH ' + (s.matches.length + 1) + '</button>' : '') +
        '<button type="button" class="btn light uniform-btn" onclick="shareSeriesSummary()">📋 SHARE SERIES</button></div>';
}

var livePollRef = null;
var latestLivePollState = { teamA: 0, teamB: 0 };

function buildSpectatorPollCardHTML(code, tA, tB) {
    var voted = '';
    try { voted = localStorage.getItem('cc_poll_voted_' + code) || ''; } catch (e) {}
    var cA = latestLivePollState.teamA || 0;
    var cB = latestLivePollState.teamB || 0;
    var tot = cA + cB;
    var pA = tot > 0 ? Math.round((cA / tot) * 100) : 50;
    var pB = tot > 0 ? (100 - pA) : 50;
    var nA = (tA || 'TEAM A'), nB = (tB || 'TEAM B');

    return '<div id="specPollCardBox" class="spec-poll-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<span class="flagship-eyebrow" style="margin:0">FAN PREDICTION POLL — WHO WINS?</span>' +
        '<span id="specPollTotalLbl" style="font-size:8px;font-weight:900;color:var(--muted)">' + tot + ' VOTE' + (tot === 1 ? '' : 'S') + '</span></div>' +
        '<div style="display:flex;justify-content:space-between;font-size:9px;font-weight:900;margin-top:7px">' +
        '<span id="specPollPctA" style="color:var(--gold)">' + nA.toUpperCase() + ' ' + pA + '%</span>' +
        '<span id="specPollPctB" style="color:var(--cyan)">' + nB.toUpperCase() + ' ' + pB + '%</span></div>' +
        '<div class="h2h-bar-track" style="height:7px;margin-top:4px">' +
        '<div id="specPollBarA" style="width:' + pA + '%;background:var(--gold);transition:width 0.35s ease"></div>' +
        '<div id="specPollBarB" style="width:' + pB + '%;background:var(--cyan);transition:width 0.35s ease"></div></div>' +
        '<div class="spec-poll-btn-grid">' +
        '<button type="button" class="btn light spec-poll-vote-btn' + (voted === 'A' ? ' voted' : '') + '" onclick="castSpectatorPollVote(\'' + code + '\',\'A\')">' + (voted === 'A' ? '✓ ' : '') + nA + '</button>' +
        '<button type="button" class="btn light spec-poll-vote-btn' + (voted === 'B' ? ' voted' : '') + '" onclick="castSpectatorPollVote(\'' + code + '\',\'B\')">' + (voted === 'B' ? '✓ ' : '') + nB + '</button>' +
        '</div></div>';
}

function castSpectatorPollVote(code, side) {
    if (!database || !code) return showToast('⚠️ Cloud connection required to vote');
    var key = 'cc_poll_voted_' + code;
    var prev = '';
    try { prev = localStorage.getItem(key) || ''; } catch (e) {}
    if (prev === side) return showToast('✓ Already voted for this side!');

    var ref = database.ref('live_room_polls/' + code);
    ref.transaction(function(cur) {
        if (!cur) cur = { teamA: 0, teamB: 0 };
        if (prev === 'A' && cur.teamA > 0) cur.teamA--;
        if (prev === 'B' && cur.teamB > 0) cur.teamB--;
        if (side === 'A') cur.teamA = (cur.teamA || 0) + 1;
        else cur.teamB = (cur.teamB || 0) + 1;
        return cur;
    }, function(err, committed) {
        if (!err && committed) {
            try { localStorage.setItem(key, side); } catch (e) {}
            showToast('🗳️ Vote Recorded!');
        }
    });
}

function startLivePollListener(code, role) {
    stopLivePollListener();
    if (!database || !code) return;
    livePollRef = database.ref('live_room_polls/' + code);
    livePollRef.on('value', function(snap) {
        var v = snap.val() || { teamA: 0, teamB: 0 };
        latestLivePollState = { teamA: v.teamA || 0, teamB: v.teamB || 0 };
        var tot = latestLivePollState.teamA + latestLivePollState.teamB;
        var pA = tot > 0 ? Math.round((latestLivePollState.teamA / tot) * 100) : 50;
        var pB = tot > 0 ? (100 - pA) : 50;

        var sTot = document.getElementById('specPollTotalLbl');
        var sBarA = document.getElementById('specPollBarA');
        var sBarB = document.getElementById('specPollBarB');
        var sPctA = document.getElementById('specPollPctA');
        var sPctB = document.getElementById('specPollPctB');
        if (sTot) sTot.textContent = tot + ' VOTE' + (tot === 1 ? '' : 'S');
        if (sBarA) sBarA.style.width = pA + '%';
        if (sBarB) sBarB.style.width = pB + '%';
        if (sPctA) sPctA.textContent = sPctA.textContent.replace(/\d+%$/, pA + '%');
        if (sPctB) sPctB.textContent = sPctB.textContent.replace(/\d+%$/, pB + '%');

        var hBox = document.getElementById('hostLivePollBox');
        if (hBox && role === 'host') {
            hBox.style.display = tot > 0 ? 'block' : 'none';
            var hA = document.getElementById('hostPollTeamA');
            var hB = document.getElementById('hostPollTeamB');
            var hC = document.getElementById('hostPollCount');
            var hbA = document.getElementById('hostPollBarA');
            var hbB = document.getElementById('hostPollBarB');
            if (hA) hA.textContent = (teamAName || 'TEAM A').toUpperCase() + ' ' + pA + '%';
            if (hB) hB.textContent = (teamBName || 'TEAM B').toUpperCase() + ' ' + pB + '%';
            if (hC) hC.textContent = 'FAN POLL • ' + tot + ' VOTE' + (tot === 1 ? '' : 'S');
            if (hbA) hbA.style.width = pA + '%';
            if (hbB) hbB.style.width = pB + '%';
        }
    });
}

function stopLivePollListener() {
    if (livePollRef) {
        try { livePollRef.off(); } catch (e) {}
        livePollRef = null;
    }
    var hBox = document.getElementById('hostLivePollBox');
    if (hBox) hBox.style.display = 'none';
}

function loadSpectatorMultiRoomSwitcher(currentCode) {
    var bar = document.getElementById('specMultiRoomSwitcher');
    if (!bar || !database) return;
    var nowMs = Date.now();
    database.ref('live_rooms').limitToLast(12).once('value', function(snap) {
        var val = snap.val();
        if (!val) { bar.style.display = 'none'; return; }
        var pills = [];
        Object.keys(val).forEach(function(k) {
            var r = val[k];
            if (!r || r.ended || r.aborted || r.privacy === 'private') return;
            if (r.updatedAt && (nowMs - r.updatedAt) > 1000 * 60 * 60 * 3) return;
            var isCur = (String(k) === String(currentCode));
            pills.push('<button type="button" class="spec-room-pill' + (isCur ? ' active' : '') + '" onclick="openFullSpectatorScreen(\'' + k + '\',' + (isStrictSpectatorLinkMode ? 'true' : 'false') + ')">' +
                '<span class="live-dot" style="width:5px;height:5px;background:' + (isCur ? '#0b0d14' : '#34d399') + '"></span>' +
                '<span>' + (r.teamA || 'A') + ' vs ' + (r.teamB || 'B') + ' (' + (r.score || '0/0') + ')</span></button>');
        });
        if (pills.length >= 2) {
            bar.style.display = 'flex';
            bar.innerHTML = '<span style="font-size:7.5px;font-weight:900;color:var(--gold);letter-spacing:0.8px;flex-shrink:0">SWITCH TV:</span>' + pills.join('');
        } else {
            bar.style.display = 'none';
        }
    });
}

var autoSuperOverTimer = null;

function triggerAutoSuperOverCinema(tiedRuns) {
    var ov = document.getElementById('autoSuperOverOverlay');
    var sub = document.getElementById('autoSoSubText');
    var cnt = document.getElementById('autoSoCountdown');
    if (!ov) { startSuperOver(); return; }

    playSFX('siren');
    speakCommentary('Scores are level at ' + tiedRuns + '! Match tied! Launching the 1-Over Super Over Eliminator!');
    if (sub) sub.textContent = 'Scores level at ' + tiedRuns + ' each! Launching 1-Over Super Over...';
    ov.style.display = 'flex';

    var sec = 3;
    if (cnt) cnt.textContent = sec;
    if (autoSuperOverTimer) clearInterval(autoSuperOverTimer);
    autoSuperOverTimer = setInterval(function() {
        sec--;
        if (cnt) cnt.textContent = Math.max(0, sec);
        if (sec <= 0) {
            clearInterval(autoSuperOverTimer);
            autoSuperOverTimer = null;
            launchAutoSuperOverNow();
        }
    }, 1000);
}

function launchAutoSuperOverNow() {
    if (autoSuperOverTimer) { clearInterval(autoSuperOverTimer); autoSuperOverTimer = null; }
    var ov = document.getElementById('autoSuperOverOverlay');
    if (ov) ov.style.display = 'none';
    startSuperOver();
}

function cancelAutoSuperOver() {
    if (autoSuperOverTimer) { clearInterval(autoSuperOverTimer); autoSuperOverTimer = null; }
    var ov = document.getElementById('autoSuperOverOverlay');
    if (ov) ov.style.display = 'none';
    document.getElementById('superOverModalTitle').textContent = 'MATCH TIED!';
    document.getElementById('superOverModalSub').textContent = 'Tap below whenever ready to begin the 1-Over Super Over!';
    document.getElementById('superOverModal').classList.add('open');
}

function exportLeaguePosterPNG(lgId) {
    var lg = leagues.find(function(x) { return x.id === lgId; });
    if (!lg) return showToast('⚠️ League not found');
    ensureLeagueStructure(lg);

    var W = 1080, H = 1350;
    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#060810');
    bg.addColorStop(0.55, '#0d1120');
    bg.addColorStop(1, '#05060b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var rad = ctx.createRadialGradient(W * 0.5, 220, 30, W * 0.5, 220, 520);
    rad.addColorStop(0, 'rgba(226, 190, 103, 0.22)');
    rad.addColorStop(1, 'rgba(226, 190, 103, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(226, 190, 103, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2be67';
    ctx.font = '800 24px Outfit, sans-serif';
    ctx.fillText('CRIC CLASH • OFFICIAL TOURNAMENT SUMMARY', W / 2, 105);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px Space Grotesk, sans-serif';
    ctx.fillText((lg.name || 'PRO LEAGUE').toUpperCase().slice(0, 26), W / 2, 175);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 22px Outfit, sans-serif';
    ctx.fillText((lg.overs || 2) + ' OVERS • ' + (lg.type === 'ipl_playoffs' ? 'IPL PLAYOFFS' : (lg.type === 'knockout' ? 'KNOCKOUT' : 'LEAGUE + FINAL')), W / 2, 218);

    ctx.fillStyle = 'rgba(226, 190, 103, 0.14)';
    ctx.strokeStyle = '#e2be67';
    ctx.lineWidth = 2;
    ctx.fillRect(90, 255, W - 180, 128);
    ctx.strokeRect(90, 255, W - 180, 128);

    ctx.fillStyle = '#e2be67';
    ctx.font = '800 20px Outfit, sans-serif';
    ctx.fillText(lg.champion ? 'TOURNAMENT CHAMPION' : 'TOURNAMENT STATUS', W / 2, 298);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px Space Grotesk, sans-serif';
    ctx.fillText(lg.champion ? ('👑 ' + lg.champion.toUpperCase()) : 'IN PROGRESS', W / 2, 355);

    var bestBatName = '-', bestBatRuns = 0, bestBowlName = '-', bestBowlWkts = 0;
    var isTeamLg = (lg.mode === 'team');
    if (isTeamLg && lg.teamsMap) {
        Object.keys(lg.teamsMap).forEach(function(tn) {
            (lg.teamsMap[tn].squad || []).forEach(function(sp) {
                var reg = players.find(function(x) { return matchPlayerIdentity(sp, x); });
                var c = (reg && reg.career) ? reg.career : {};
                if ((c.runs || 0) > bestBatRuns) { bestBatRuns = c.runs || 0; bestBatName = sp.name; }
                if ((c.wickets || 0) > bestBowlWkts) { bestBowlWkts = c.wickets || 0; bestBowlName = sp.name; }
            });
        });
    } else {
        (lg.players || []).forEach(function(pn) {
            var reg = players.find(function(x) { return (x.name || '').trim().toLowerCase() === (pn || '').trim().toLowerCase(); });
            var c = (reg && reg.career) ? reg.career : {};
            if ((c.runs || 0) > bestBatRuns) { bestBatRuns = c.runs || 0; bestBatName = pn; }
            if ((c.wickets || 0) > bestBowlWkts) { bestBowlWkts = c.wickets || 0; bestBowlName = pn; }
        });
    }

    var cardW = 435;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.strokeStyle = 'rgba(226, 190, 103, 0.45)';
    ctx.fillRect(90, 412, cardW, 118); ctx.strokeRect(90, 412, cardW, 118);
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.45)';
    ctx.fillRect(W - 90 - cardW, 412, cardW, 118); ctx.strokeRect(W - 90 - cardW, 412, cardW, 118);

    ctx.fillStyle = '#e2be67'; ctx.font = '800 18px Outfit, sans-serif';
    ctx.fillText('GOLDEN BAT', 90 + cardW / 2, 448);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 28px Space Grotesk, sans-serif';
    ctx.fillText(bestBatName.slice(0, 16), 90 + cardW / 2, 486);
    ctx.fillStyle = '#e2be67'; ctx.font = '700 20px Outfit, sans-serif';
    ctx.fillText(bestBatRuns + ' RUNS', 90 + cardW / 2, 515);

    ctx.fillStyle = '#60a5fa'; ctx.font = '800 18px Outfit, sans-serif';
    ctx.fillText('GOLDEN BALL', W - 90 - cardW / 2, 448);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 28px Space Grotesk, sans-serif';
    ctx.fillText(bestBowlName.slice(0, 16), W - 90 - cardW / 2, 486);
    ctx.fillStyle = '#60a5fa'; ctx.font = '700 20px Outfit, sans-serif';
    ctx.fillText(bestBowlWkts + ' WICKETS', W - 90 - cardW / 2, 515);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#e2be67';
    ctx.font = '900 22px Outfit, sans-serif';
    ctx.fillText('STANDINGS & POINTS TABLE', 90, 592);

    var ranked = Object.keys(lg.standings || {}).sort(function(a, b) {
        if (lg.standings[b].pts !== lg.standings[a].pts) return lg.standings[b].pts - lg.standings[a].pts;
        return lg.standings[b].nrr - lg.standings[a].nrr;
    }).slice(0, 6);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(90, 610, W - 180, 48);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '800 20px Outfit, sans-serif';
    ctx.fillText('#', 112, 642);
    ctx.fillText(isTeamLg ? 'TEAM' : 'PLAYER', 165, 642);
    ctx.fillText('P', 575, 642);
    ctx.fillText('W', 655, 642);
    ctx.fillText('L', 735, 642);
    ctx.fillText('NRR', 815, 642);
    ctx.fillText('PTS', 925, 642);

    ranked.forEach(function(nm, idx) {
        var st = lg.standings[nm] || { p: 0, w: 0, l: 0, nrr: 0, pts: 0 };
        var y = 664 + idx * 62;
        ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)';
        ctx.fillRect(90, y, W - 180, 56);
        ctx.fillStyle = idx === 0 ? '#e2be67' : '#cbd5e1';
        ctx.font = '900 22px Space Grotesk, sans-serif';
        ctx.fillText(String(idx + 1), 112, y + 36);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(nm.slice(0, 20), 165, y + 36);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 22px Outfit, sans-serif';
        ctx.fillText(String(st.p || 0), 575, y + 36);
        ctx.fillText(String(st.w || 0), 655, y + 36);
        ctx.fillText(String(st.l || 0), 735, y + 36);
        ctx.fillText((st.nrr >= 0 ? '+' : '') + Number(st.nrr || 0).toFixed(2), 815, y + 36);
        ctx.fillStyle = '#34d399';
        ctx.font = '900 24px Space Grotesk, sans-serif';
        ctx.fillText(String(st.pts || 0), 925, y + 36);
    });

    var finFx = (lg.fixtures || []).find(function(f) { return f.stage === 'FINAL' && f.played; });
    if (finFx) {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.12)';
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
        ctx.fillRect(90, 1085, W - 180, 110);
        ctx.strokeRect(90, 1085, W - 180, 110);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#34d399';
        ctx.font = '800 18px Outfit, sans-serif';
        ctx.fillText('GRAND FINAL RESULT', W / 2, 1120);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 26px Space Grotesk, sans-serif';
        ctx.fillText(finFx.p1 + ' vs ' + finFx.p2 + '  •  ' + finFx.winner, W / 2, 1156);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '700 19px Outfit, sans-serif';
        ctx.fillText(finFx.scoreSummary || '', W / 2, 1184);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#64748b';
    ctx.font = '700 18px Outfit, sans-serif';
    ctx.fillText('GENERATED BY CRIC CLASH PRO • v20.0', W / 2, 1280);

    var safeName = (lg.name || 'cric-clash-league').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    var dataUrl = canvas.toDataURL('image/png');
    var a = document.createElement('a');
    a.href = dataUrl;
    a.download = safeName + '-poster.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('🖼️ HD Tournament Poster Downloaded (PNG)!');
}


/* ==========================================================================
   V21 PRO MAX ENGINES
   1. Live Chase Equation & Required Boundary Calculator
   2. Spectator Live Chat / Quick Chant Wall (Moderated + Host Ticker)
   3. Player Consistency & Clutch Rating Index (0–100)
   4. Tournament NRR "What-If" Simulator Modal
   5. Automated WhatsApp / Telegram Match Result Card Generator
   6. Full Offline IndexedDB Sync Queue
   ========================================================================== */

function computeLiveChaseEquationText(needed, remBalls) {
    if (needed <= 0) return 'TARGET REACHED! 🏆';
    if (remBalls <= 0) return 'INNINGS COMPLETE';
    var rrr = ((needed / remBalls) * 6).toFixed(2);
    if (needed > remBalls * 6) {
        return 'Need ' + needed + ' off ' + remBalls + 'b • Virtually out of reach (RRR ' + rrr + ')';
    }
    var sixes = 0, fours = 0, singles = needed;
    if (needed >= remBalls * 2) {
        sixes = Math.min(remBalls, Math.floor(needed / 6));
        var rem1 = needed - sixes * 6;
        fours = Math.min(remBalls - sixes, Math.floor(rem1 / 4));
        singles = Math.max(0, rem1 - fours * 4);
    } else if (needed >= 10) {
        sixes = Math.min(Math.floor(remBalls / 3), Math.floor(needed / 10));
        var rem2 = needed - sixes * 6;
        fours = Math.min(Math.floor((remBalls - sixes) / 2), Math.floor(rem2 / 6));
        singles = Math.max(0, rem2 - fours * 4);
    }
    var parts = [];
    if (sixes > 0) parts.push(sixes + '×6s');
    if (fours > 0) parts.push(fours + '×4s');
    if (singles > 0) parts.push(singles + ' singles');
    return 'Need ' + needed + ' in ' + remBalls + 'b • e.g. ' + (parts.join(' + ') || (needed + ' runs')) + ' (RRR ' + rrr + ')';
}

function renderLiveChaseEquationBox(needed, remBalls) {
    var box = document.getElementById('liveChaseEquationBox');
    if (!box) return;
    if (!isSecondInnings || matchMode === 'ffa' || maxOvers === 999 || needed <= 0 || remBalls <= 0) {
        box.style.display = 'none';
        return;
    }
    var rrr = ((needed / remBalls) * 6).toFixed(2);
    var minSixes = Math.ceil(needed / 6);
    var minFours = Math.ceil(needed / 4);
    var summary = computeLiveChaseEquationText(needed, remBalls);
    box.style.display = 'flex';
    box.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<span style="font-size:7.5px;font-weight:900;color:var(--gold);letter-spacing:0.9px">CHASE BOUNDARY CALCULATOR</span>' +
        '<span style="font-size:7.5px;font-weight:900;color:var(--cyan)">RRR ' + rrr + '</span></div>' +
        '<div style="font-size:9.5px;font-weight:800">' + summary + '</div>' +
        '<div class="chase-eq-pills">' +
        '<span class="chase-eq-pill">ALL 6s: ' + minSixes + ' hits</span>' +
        '<span class="chase-eq-pill">ALL 4s: ' + minFours + ' hits</span>' +
        '<span class="chase-eq-pill">' + (needed / remBalls).toFixed(2) + ' runs/ball</span></div>';
}

var liveChantsRef = null;
var latestRoomChants = [];
var lastChantSentAt = 0;
var PRESET_CRICKET_CHANTS = ['Shot! 🔥', 'Sixer! 🚀', 'Out! 🎯', 'Super Over! ⚡', 'Come on! 💪', 'Clutch! 👑'];

function sanitizeChantMessage(raw) {
    var s = String(raw || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 45);
    if (!s) return '';
    var blocked = /\b(fuck|shit|bitch|asshole|huththa|pakaya|kariya|ponnaya|wesige)\b/i;
    if (blocked.test(s)) return '***';
    return s;
}

function buildSpectatorChantWallHTML(code) {
    var presetBtns = PRESET_CRICKET_CHANTS.map(function(ch) {
        var safe = ch.replace(/'/g, "\\'");
        return '<button type="button" class="btn light chant-preset-btn" onclick="sendSpectatorChant(\'' + code + '\',\'' + safe + '\')">' + ch + '</button>';
    }).join('');

    var feedHtml = latestRoomChants.length ? latestRoomChants.slice(-10).reverse().map(function(item) {
        return '<div class="chant-feed-item"><span><b style="color:var(--gold)">' + (item.sender || 'Fan') + ':</b> ' + item.text + '</span><span style="font-size:7.5px;color:var(--muted)">LIVE</span></div>';
    }).join('') : '<div style="font-size:8.5px;color:var(--muted);text-align:center;padding:8px">Tap a quick chant or cheer your team!</div>';

    return '<div id="specChantWallCard" class="spec-chant-card">' +
        '<div class="flagship-eyebrow" style="margin-bottom:2px">LIVE FAN CHANT WALL</div>' +
        '<div class="chant-preset-row">' + presetBtns + '</div>' +
        '<div style="display:flex;gap:6px">' +
        '<input type="text" id="specChantInput" placeholder="Cheer in 45 chars..." maxlength="45" style="flex:1;padding:7px 9px;font-size:10px;margin:0">' +
        '<button type="button" class="btn gold" style="padding:7px 12px;font-size:9px" onclick="submitCustomSpectatorChant(\'' + code + '\')">SEND</button></div>' +
        '<div id="specChantFeedList" class="chant-feed-list">' + feedHtml + '</div></div>';
}

function submitCustomSpectatorChant(code) {
    var inp = document.getElementById('specChantInput');
    if (!inp) return;
    var msg = sanitizeChantMessage(inp.value);
    if (!msg) return;
    inp.value = '';
    sendSpectatorChant(code, msg);
}

function sendSpectatorChant(code, text) {
    if (!database || !code) return showToast('⚠️ Cloud connection required');
    var now = Date.now();
    if (now - lastChantSentAt < 2200) return showToast('⏳ Slow down! Wait 2s before next chant');
    var clean = sanitizeChantMessage(text);
    if (!clean || clean === '***') return showToast('⚠️ Keep fan chants clean!');
    lastChantSentAt = now;
    var senderName = (currentGmailUser ? currentGmailUser.split('@')[0] : 'Fan').slice(0, 14);
    try {
        database.ref('live_room_chants/' + code).push({ sender: senderName, text: clean, ts: now });
    } catch (e) {}
}

function startLiveChantsListener(code, role) {
    stopLiveChantsListener();
    if (!database || !code) return;
    liveChantsRef = database.ref('live_room_chants/' + code).limitToLast(15);
    liveChantsRef.on('value', function(snap) {
        var val = snap.val();
        var arr = [];
        if (val) {
            Object.keys(val).forEach(function(k) {
                if (val[k] && val[k].text) arr.push(val[k]);
            });
            arr.sort(function(a, b) { return (a.ts || 0) - (b.ts || 0); });
        }
        latestRoomChants = arr;

        var feedEl = document.getElementById('specChantFeedList');
        if (feedEl) {
            feedEl.innerHTML = arr.length ? arr.slice(-10).reverse().map(function(item) {
                return '<div class="chant-feed-item"><span><b style="color:var(--gold)">' + (item.sender || 'Fan') + ':</b> ' + item.text + '</span><span style="font-size:7.5px;color:var(--muted)">LIVE</span></div>';
            }).join('') : '<div style="font-size:8.5px;color:var(--muted);text-align:center;padding:8px">Tap a quick chant or cheer your team!</div>';
        }

        var hostTick = document.getElementById('hostLiveChantTicker');
        if (hostTick && role === 'host') {
            if (arr.length) {
                var latest = arr[arr.length - 1];
                hostTick.style.display = 'block';
                hostTick.textContent = '📣 FAN WALL • ' + (latest.sender || 'Fan') + ': ' + latest.text;
            } else {
                hostTick.style.display = 'none';
            }
        }
    });
}

function stopLiveChantsListener() {
    if (liveChantsRef) {
        try { liveChantsRef.off(); } catch (e) {}
        liveChantsRef = null;
    }
    latestRoomChants = [];
    var hostTick = document.getElementById('hostLiveChantTicker');
    if (hostTick) hostTick.style.display = 'none';
}

function computePlayerClutchIndex(p) {
    if (!p || !p.career) return { score: 50, tier: 'RISING' };
    var c = p.career;
    var matches = Math.max(0, c.matches || 0);
    if (matches === 0) return { score: 50, tier: 'RISING' };

    var winRate = (c.wins || 0) / matches;
    var sr = c.balls ? ((c.runs || 0) / c.balls) * 100 : 100;
    var econ = c.ballsBowled ? ((c.runsConceded || 0) / c.ballsBowled) * 6 : 8.0;
    var streakBonus = Math.min(12, (c.maxStreak || 0) * 2.5);

    var chaseWins = 0, notOutFinishes = 0;
    (matchHistory || []).slice(0, 30).forEach(function(m) {
        if (!m || !m.inn2Data || !Array.isArray(m.inn2Data.batting)) return;
        var bRec = m.inn2Data.batting.find(function(x) { return matchPlayerIdentity(x, p); });
        if (bRec && m.winner && m.winner.indexOf(m.teamB) === 0) {
            chaseWins++;
            if (!bRec.out) notOutFinishes++;
        }
    });

    var raw = 42
        + (winRate * 24)
        + Math.min(14, Math.max(-8, (sr - 110) * 0.14))
        + Math.min(10, Math.max(-6, (8.5 - econ) * 2.0))
        + streakBonus
        + Math.min(10, chaseWins * 2.5 + notOutFinishes * 2);

    var score = Math.min(99, Math.max(25, Math.round(raw)));
    var tier = score >= 82 ? 'ELITE' : (score >= 68 ? 'CLUTCH' : (score >= 52 ? 'STEADY' : 'RISING'));
    return { score: score, tier: tier };
}

var activeNrrSimLeagueId = '';

function openNrrSimulatorModal(lgId) {
    var lg = leagues.find(function(x) { return x.id === lgId; });
    if (!lg) return showToast('⚠️ League not found');
    ensureLeagueStructure(lg);
    activeNrrSimLeagueId = lgId;

    var names = Object.keys(lg.standings || {});
    if (names.length < 2) return showToast('⚠️ Need at least 2 teams in standings');
    var ranked = names.slice().sort(function(a, b) {
        if (lg.standings[b].pts !== lg.standings[a].pts) return lg.standings[b].pts - lg.standings[a].pts;
        return lg.standings[b].nrr - lg.standings[a].nrr;
    });

    var opts = ranked.map(function(nm, i) {
        var st = lg.standings[nm];
        return '<option value="' + nm.replace(/"/g, '&quot;') + '">#' + (i + 1) + ' ' + nm + ' (NRR ' + (st.nrr >= 0 ? '+' : '') + Number(st.nrr || 0).toFixed(2) + ')</option>';
    }).join('');

    var defaultTeam = ranked[Math.min(2, ranked.length - 1)];
    var defaultRival = ranked[Math.min(1, ranked.length - 1)];
    var defOv = lg.overs || 5;

    document.getElementById('nrrSimBody').innerHTML =
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">' +
        '<div><label style="font-size:8px;font-weight:900;color:var(--gold)">YOUR TEAM</label><select id="nrrSimTeam" style="padding:7px;font-size:9.5px;margin-top:3px" onchange="runNrrSimulation()">' + opts + '</select></div>' +
        '<div><label style="font-size:8px;font-weight:900;color:var(--cyan)">OVERTAKE RIVAL</label><select id="nrrSimRival" style="padding:7px;font-size:9.5px;margin-top:3px" onchange="runNrrSimulation()">' + opts + '</select></div></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:8px">' +
        '<div><label style="font-size:8px;font-weight:900;color:var(--muted)">MATCH OVERS</label><input type="number" id="nrrSimOvers" value="' + defOv + '" min="1" max="50" style="padding:7px;font-size:10px;margin-top:3px" oninput="runNrrSimulation()"></div>' +
        '<div><label style="font-size:8px;font-weight:900;color:var(--muted)">SCENARIO</label><select id="nrrSimScenario" style="padding:7px;font-size:9.5px;margin-top:3px" onchange="runNrrSimulation()"><option value="bat1">Batting 1st (Defend)</option><option value="chase">Chasing Target</option></select></div></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:8px">' +
        '<div><label id="nrrSimIn1Lbl" style="font-size:8px;font-weight:900;color:var(--muted)">YOUR SCORE (RUNS)</label><input type="number" id="nrrSimScoreA" value="' + (defOv * 10) + '" min="1" style="padding:7px;font-size:10px;margin-top:3px" oninput="runNrrSimulation()"></div>' +
        '<div><label id="nrrSimIn2Lbl" style="font-size:8px;font-weight:900;color:var(--muted)">OPPONENT SCORE</label><input type="number" id="nrrSimScoreB" value="' + Math.max(1, defOv * 8) + '" min="0" style="padding:7px;font-size:10px;margin-top:3px" oninput="runNrrSimulation()"></div></div>' +
        '<div id="nrrSimOutput" class="nrr-result-card"></div>';

    document.getElementById('nrrSimTeam').value = defaultTeam;
    document.getElementById('nrrSimRival').value = defaultRival;
    document.getElementById('nrrSimulatorModal').classList.add('open');
    runNrrSimulation();
}

function closeNrrSimulatorModal() {
    var m = document.getElementById('nrrSimulatorModal');
    if (m) m.classList.remove('open');
}

function runNrrSimulation() {
    var lg = leagues.find(function(x) { return x.id === activeNrrSimLeagueId; });
    if (!lg) return;
    var tName = (document.getElementById('nrrSimTeam') || {}).value;
    var rName = (document.getElementById('nrrSimRival') || {}).value;
    var ov = Math.max(1, parseInt((document.getElementById('nrrSimOvers') || {}).value, 10) || lg.overs || 5);
    var scen = (document.getElementById('nrrSimScenario') || {}).value || 'bat1';
    var in1 = Math.max(0, parseInt((document.getElementById('nrrSimScoreA') || {}).value, 10) || 0);
    var in2 = Math.max(0, parseFloat((document.getElementById('nrrSimScoreB') || {}).value) || 0);

    var lbl1 = document.getElementById('nrrSimIn1Lbl'), lbl2 = document.getElementById('nrrSimIn2Lbl');
    if (lbl1) lbl1.textContent = scen === 'bat1' ? 'YOUR SCORE (RUNS)' : 'TARGET TO CHASE';
    if (lbl2) lbl2.textContent = scen === 'bat1' ? 'OPPONENT SCORE' : 'OVERS TAKEN (e.g. 3.2)';

    var st = lg.standings[tName] || { runsFor: 0, ballsFor: 0, runsAgainst: 0, ballsAgainst: 0, nrr: 0 };
    var rv = lg.standings[rName] || { nrr: 0 };
    var targetNrr = Number(rv.nrr || 0);
    var quotaBalls = ov * 6;

    function calcNrr(rf, bf, ra, ba) {
        var fr = bf > 0 ? (rf / bf) * 6 : 0;
        var ar = ba > 0 ? (ra / ba) * 6 : 0;
        return +(fr - ar).toFixed(3);
    }

    var projNrr = 0, reqAdvice = '';
    if (scen === 'bat1') {
        projNrr = calcNrr((st.runsFor || 0) + in1, (st.ballsFor || 0) + quotaBalls, (st.runsAgainst || 0) + Math.round(in2), (st.ballsAgainst || 0) + quotaBalls);
        var neededMargin = null;
        for (var opp = in1 - 1; opp >= 0; opp--) {
            var testNrr = calcNrr((st.runsFor || 0) + in1, (st.ballsFor || 0) + quotaBalls, (st.runsAgainst || 0) + opp, (st.ballsAgainst || 0) + quotaBalls);
            if (testNrr > targetNrr) { neededMargin = in1 - opp; break; }
        }
        reqAdvice = neededMargin !== null
            ? ('Defending ' + in1 + ', win by at least <b style="color:var(--gold)">' + neededMargin + ' run' + (neededMargin === 1 ? '' : 's') + '</b> to pass ' + rName + '!')
            : ('Even bowling them out for 0 won\'t pass ' + rName + ' with a total of ' + in1 + ' — aim higher!');
    } else {
        var chaseBalls = Math.max(1, Math.min(quotaBalls, Math.round(in2 * 6)));
        projNrr = calcNrr((st.runsFor || 0) + in1, (st.ballsFor || 0) + chaseBalls, (st.runsAgainst || 0) + Math.max(0, in1 - 1), (st.ballsAgainst || 0) + quotaBalls);
        var maxChaseBalls = null;
        for (var cb = quotaBalls; cb >= 1; cb--) {
            var testNrr2 = calcNrr((st.runsFor || 0) + in1, (st.ballsFor || 0) + cb, (st.runsAgainst || 0) + Math.max(0, in1 - 1), (st.ballsAgainst || 0) + quotaBalls);
            if (testNrr2 > targetNrr) { maxChaseBalls = cb; break; }
        }
        reqAdvice = maxChaseBalls !== null
            ? ('Chase ' + in1 + ' in <b style="color:var(--gold)">' + formatOvers(maxChaseBalls) + ' overs or fewer</b> to overtake ' + rName + '!')
            : ('Chasing ' + in1 + ' cannot overtake ' + rName + '\'s NRR in 1 match.');
    }

    var passes = projNrr > targetNrr;
    var outEl = document.getElementById('nrrSimOutput');
    if (outEl) {
        outEl.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center">' +
            '<div><div style="font-size:8px;color:var(--muted);font-weight:900">PROJECTED NEW NRR</div>' +
            '<div style="font-size:22px;font-family:\'Space Grotesk\',sans-serif;font-weight:900;color:' + (passes ? 'var(--emerald)' : 'var(--gold)') + '">' + (projNrr >= 0 ? '+' : '') + projNrr.toFixed(2) + '</div></div>' +
            '<span class="badge ' + (passes ? 'gold' : 'dark') + '" style="font-size:8.5px">' + (passes ? '✓ OVERTAKES RIVAL' : 'BELOW RIVAL') + '</span></div>' +
            '<div style="font-size:9.5px;color:#cbd5e1;margin-top:8px;line-height:1.45">' + reqAdvice + '</div>';
    }
}

function buildFormattedSocialMatchText(m) {
    if (!m) return '';
    var mvp = m.mvp || computeMatchMVP(m);
    var appUrl = (window.location && window.location.origin && window.location.origin.indexOf('http') === 0)
        ? (window.location.origin + window.location.pathname)
        : 'https://lakiyaz.github.io/CricClash/';

    var lines = [
        '🏏 *CRIC CLASH — MATCH RESULT*',
        '━━━━━━━━━━━━━━━━━━',
        '⚔️ *' + m.teamA + ' vs ' + m.teamB + '*',
        '🏆 *' + (m.winner || 'Completed') + '* (' + (m.margin || '') + ')',
        '',
        '📊 *SCORE SUMMARY*',
        '• ' + m.teamA + ': ' + (m.inn1Score || '-'),
        (m.inn2Score ? ('• ' + m.teamB + ': ' + m.inn2Score) : ''),
        '',
        '🏅 *Player of the Match:* ' + mvp.name + ' (' + mvp.runs + 'R, ' + mvp.wkts + 'W)',
        '📅 ' + (m.date || ''),
        '🔗 Track live scores: ' + appUrl
    ].filter(function(l) { return l !== ''; });
    return lines.join('\n');
}

function shareMatchToPlatform(idx, platform) {
    var m = matchHistory[idx];
    if (!m) return showToast('⚠️ Match record not found');
    var txt = buildFormattedSocialMatchText(m);
    var appUrl = (window.location && window.location.origin && window.location.origin.indexOf('http') === 0)
        ? (window.location.origin + window.location.pathname)
        : 'https://lakiyaz.github.io/CricClash/';

    if (navigator.clipboard && navigator.clipboard.writeText) {
        try { navigator.clipboard.writeText(txt); } catch (e) {}
    }

    var shareUrl = '';
    if (platform === 'whatsapp') {
        shareUrl = 'https://wa.me/?text=' + encodeURIComponent(txt);
    } else if (platform === 'telegram') {
        shareUrl = 'https://t.me/share/url?url=' + encodeURIComponent(appUrl) + '&text=' + encodeURIComponent(txt);
    }
    if (shareUrl) {
        window.open(shareUrl, '_blank', 'noopener,noreferrer');
        showToast(platform === 'whatsapp' ? '💬 Opening WhatsApp Share...' : '✈️ Opening Telegram Share...');
    }
}

var OFFLINE_IDB_NAME = 'CricClashOfflineQueueDB';
var OFFLINE_IDB_STORE = 'sync_queue';
var offlineSyncInProgress = false;

function openOfflineSyncDB(cb) {
    if (!window.indexedDB) { cb(null); return; }
    try {
        var req = indexedDB.open(OFFLINE_IDB_NAME, 1);
        req.onupgradeneeded = function(ev) {
            var db = ev.target.result;
            if (!db.objectStoreNames.contains(OFFLINE_IDB_STORE)) {
                db.createObjectStore(OFFLINE_IDB_STORE, { keyPath: 'id', autoIncrement: true });
            }
        };
        req.onsuccess = function(ev) { cb(ev.target.result); };
        req.onerror = function() { cb(null); };
    } catch (e) { cb(null); }
}

function updateOfflineQueueStatusBadge(pendingCount, isSyncing) {
    var lbl = document.getElementById('storageSyncLabel');
    var dot = document.getElementById('storageSyncDot');
    if (!lbl) return;
    if (isSyncing) {
        lbl.textContent = 'SYNCING ' + pendingCount + '...';
        if (dot) dot.style.background = '#f5c542';
    } else if (!navigator.onLine) {
        lbl.textContent = pendingCount > 0 ? ('OFFLINE • ' + pendingCount + ' QUEUED') : 'OFFLINE MODE';
        if (dot) dot.style.background = '#f43f5e';
    } else if (pendingCount > 0) {
        lbl.textContent = pendingCount + ' QUEUED (TAP SYNC)';
        if (dot) dot.style.background = '#f59e0b';
    } else {
        lbl.textContent = 'CLOUD READY';
        if (dot) dot.style.background = '#34d399';
    }
}

function enqueueOfflineSyncTask(type, path, payload) {
    openOfflineSyncDB(function(db) {
        if (!db) return;
        try {
            var tx = db.transaction(OFFLINE_IDB_STORE, 'readwrite');
            var store = tx.objectStore(OFFLINE_IDB_STORE);
            store.add({ type: type, path: path, payload: JSON.parse(JSON.stringify(payload)), createdAt: Date.now() });
            tx.oncomplete = function() { refreshOfflineQueueCount(); };
        } catch (e) {}
    });
}

function refreshOfflineQueueCount() {
    openOfflineSyncDB(function(db) {
        if (!db) { updateOfflineQueueStatusBadge(0, false); return; }
        try {
            var tx = db.transaction(OFFLINE_IDB_STORE, 'readonly');
            var req = tx.objectStore(OFFLINE_IDB_STORE).count();
            req.onsuccess = function() { updateOfflineQueueStatusBadge(req.result || 0, false); };
        } catch (e) {}
    });
}

function flushOfflineSyncQueue(manualTrigger) {
    if (offlineSyncInProgress) return;
    if (!navigator.onLine) {
        refreshOfflineQueueCount();
        if (manualTrigger) showToast('📶 Offline — queued matches will auto-sync when signal returns');
        return;
    }
    if (!database) return;

    openOfflineSyncDB(function(db) {
        if (!db) return;
        try {
            var tx = db.transaction(OFFLINE_IDB_STORE, 'readonly');
            var req = tx.objectStore(OFFLINE_IDB_STORE).getAll();
            req.onsuccess = function() {
                var items = req.result || [];
                if (!items.length) {
                    updateOfflineQueueStatusBadge(0, false);
                    if (manualTrigger) showToast('✅ All data synced with Cloud!');
                    return;
                }
                offlineSyncInProgress = true;
                updateOfflineQueueStatusBadge(items.length, true);
                var syncedCount = 0;

                function processNext(idx) {
                    if (idx >= items.length) {
                        offlineSyncInProgress = false;
                        refreshOfflineQueueCount();
                        if (syncedCount > 0) showToast('☁️ Auto-synced ' + syncedCount + ' offline record' + (syncedCount > 1 ? 's' : '') + '!');
                        return;
                    }
                    var it = items[idx];
                    var op = (it.type === 'public_match')
                        ? database.ref(it.path).push(it.payload)
                        : database.ref(it.path).set(it.payload);

                    op.then(function() {
                        syncedCount++;
                        openOfflineSyncDB(function(db2) {
                            if (db2) {
                                try {
                                    var dtx = db2.transaction(OFFLINE_IDB_STORE, 'readwrite');
                                    dtx.objectStore(OFFLINE_IDB_STORE).delete(it.id);
                                } catch (e) {}
                            }
                            processNext(idx + 1);
                        });
                    }).catch(function() {
                        processNext(idx + 1);
                    });
                }
                processNext(0);
            };
        } catch (e) { offlineSyncInProgress = false; }
    });
}

window.addEventListener('online', function() { flushOfflineSyncQueue(false); });
window.addEventListener('offline', function() { refreshOfflineQueueCount(); });


/* ==========================================================================
   V22 ELITE PRO ENGINES
   1. Live Over-by-Over Projected Score Bands (Conservative / Par / Beast Mode)
   2. TV-Style "Innings Summary" Animated Slide Card
   3. Dynamic Player Form Badges (On Fire / Cold Streak / Clutch Finisher)
   4. Live Milestone Countdown Tracker
   5. Season / Monthly Career Archive & Hall of Fame Vault
   6. Battery-Saver "AMOLED Ultra-Minimal" Match Mode (Auto <= 15% + Manual)
   7. Desktop / Tablet Wide Broadcast Live Mini Scorecard
   ========================================================================== */

function renderProjectedScoreBands(totalRuns, legalBalls) {
    var box = document.getElementById('projectedBandsBox');
    if (!box) return;
    if (isSecondInnings || matchMode === 'ffa' || maxOvers === 999 || maxOvers <= 0) {
        box.style.display = 'none';
        return;
    }
    var totalMatchBalls = isSuperOver ? 6 : (maxOvers * 6);
    var remBalls = Math.max(0, totalMatchBalls - legalBalls);
    var crr = legalBalls > 0 ? ((totalRuns / legalBalls) * 6) : 7.5;
    var parRpo = Math.max(10, Math.ceil(crr + 1.5));
    var beastRpo = Math.max(12, parRpo + 2);

    var projCrr = Math.round(totalRuns + (crr / 6) * remBalls);
    var projPar = Math.round(totalRuns + (parRpo / 6) * remBalls);
    var projBeast = Math.round(totalRuns + (beastRpo / 6) * remBalls);

    box.style.display = 'block';
    box.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<span style="font-size:7.5px;font-weight:900;color:var(--gold);letter-spacing:0.9px">PROJECTED SCORE BANDS</span>' +
        '<span style="font-size:7.5px;color:var(--muted);font-weight:800">' + remBalls + ' BALLS LEFT</span></div>' +
        '<div class="proj-bands-grid">' +
        '<div class="proj-band-cell"><div style="font-size:7px;color:var(--muted);font-weight:800">AT CRR (' + crr.toFixed(1) + ')</div><div style="font-size:14px;font-weight:900;color:#fff">' + projCrr + '</div></div>' +
        '<div class="proj-band-cell par"><div style="font-size:7px;color:var(--gold);font-weight:800">PAR (' + parRpo + ' RPO)</div><div style="font-size:14px;font-weight:900;color:var(--gold)">' + projPar + '</div></div>' +
        '<div class="proj-band-cell beast"><div style="font-size:7px;color:#fb7185;font-weight:800">BEAST (' + beastRpo + ' RPO)</div><div style="font-size:14px;font-weight:900;color:#fb7185">' + projBeast + '</div></div>' +
        '</div>';
}

var pendingTeamOpenersAfterSummary = false;

function openTVInningsSummarySlideCard(inn, targetVal, needsTeamOpeners) {
    if (!inn) return;
    pendingTeamOpenersAfterSummary = !!needsTeamOpeners;
    var topBats = (inn.batting || []).slice().sort(function(a, b) { return (b.runs || 0) - (a.runs || 0); }).slice(0, 3);
    var topBowls = (inn.bowling || []).slice().sort(function(a, b) {
        if ((b.wicketsTaken || 0) !== (a.wicketsTaken || 0)) return (b.wicketsTaken || 0) - (a.wicketsTaken || 0);
        return (a.runsConceded || 0) - (b.runsConceded || 0);
    }).slice(0, 3);

    var rrrStr = (maxOvers && maxOvers !== 999) ? (targetVal / maxOvers).toFixed(2) : '—';
    var batHtml = topBats.map(function(b) {
        return '<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px dashed rgba(255,255,255,0.08);font-size:10px">' +
            '<span style="font-weight:800">' + b.name + (!b.out ? '*' : '') + '</span>' +
            '<span><b style="color:var(--gold)">' + b.runs + '</b> <span style="color:var(--muted)">(' + b.balls + ')</span></span></div>';
    }).join('') || '<div style="font-size:9px;color:var(--muted)">—</div>';

    var bowlHtml = topBowls.map(function(bw) {
        var ov = formatOvers(bw.ballsBowled || 0);
        return '<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px dashed rgba(255,255,255,0.08);font-size:10px">' +
            '<span style="font-weight:800;color:var(--cyan)">' + bw.name + '</span>' +
            '<span><b style="color:var(--emerald)">' + (bw.wicketsTaken || 0) + '-' + (bw.runsConceded || 0) + '</b> <span style="color:var(--muted)">(' + ov + ')</span></span></div>';
    }).join('') || '<div style="font-size:9px;color:var(--muted)">—</div>';

    document.getElementById('inningsSummaryBody').innerHTML =
        '<div style="text-align:center">' +
        '<span class="badge gold" style="font-size:8px;letter-spacing:1.2px">INNINGS BREAK • TV SUMMARY</span>' +
        '<h3 style="margin:6px 0 2px;font-family:\'Space Grotesk\',sans-serif;font-size:18px;color:#fff">' + (inn.teamName || 'TEAM A').toUpperCase() + '</h3>' +
        '<div style="font-family:\'Space Grotesk\',sans-serif;font-size:36px;font-weight:900;color:var(--gold);line-height:1.1">' + inn.runs + '/' + inn.wickets + ' <span style="font-size:14px;color:var(--muted)">(' + inn.overs + ' OV)</span></div>' +
        '<div style="font-size:9px;color:var(--muted);margin-top:2px">Extras: <b>' + (inn.extras || 0) + '</b></div></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:11px">' +
        '<div class="glass" style="padding:9px !important;margin:0 !important"><div class="flagship-eyebrow" style="margin-bottom:4px">TOP BATTERS</div>' + batHtml + '</div>' +
        '<div class="glass" style="padding:9px !important;margin:0 !important"><div class="flagship-eyebrow" style="color:var(--cyan);margin-bottom:4px">TOP BOWLERS</div>' + bowlHtml + '</div></div>' +
        '<div class="tv-target-callout">' +
        '<div style="font-size:8px;font-weight:900;letter-spacing:1.2px;color:var(--gold)">TARGET FOR ' + (teamBName || 'CHASERS').toUpperCase() + '</div>' +
        '<div style="font-family:\'Space Grotesk\',sans-serif;font-size:28px;font-weight:900;color:#fff;margin-top:2px">' + targetVal + ' RUNS</div>' +
        '<div style="font-size:9px;color:var(--emerald);font-weight:800">Required Run Rate: ' + rrrStr + ' RPO</div></div>' +
        '<button type="button" class="btn gold flagship-primary-cta" style="width:100%" onclick="proceedFromInningsSummary()">▶ START 2ND INNINGS →</button>';

    document.getElementById('inningsSummaryModal').classList.add('open');
}

function proceedFromInningsSummary() {
    document.getElementById('inningsSummaryModal').classList.remove('open');
    if (pendingTeamOpenersAfterSummary) {
        pendingTeamOpenersAfterSummary = false;
        openTeamOpenersModal(teamB, teamA);
    }
}

function computePlayerFormBadge(p) {
    if (!p || !p.career) return null;
    var c = p.career;
    var form = Array.isArray(c.form) ? c.form.slice(-5) : [];
    if (form.length >= 2) {
        var scores = form.map(function(x) { return parseInt(String(x).replace(/[^0-9]/g, ''), 10) || 0; });
        var avgRecent = scores.reduce(function(a, b) { return a + b; }, 0) / scores.length;
        var bigKnocks = scores.filter(function(r) { return r >= 25; }).length;
        if (avgRecent >= 22 || bigKnocks >= 2 || (c.streak || 0) >= 3) {
            return { label: 'ON FIRE 🔥', cls: 'fire' };
        }
        if (form.length >= 3 && avgRecent < 6) {
            return { label: 'COLD ❄️', cls: 'cold' };
        }
    }
    var clutch = (typeof computePlayerClutchIndex === 'function') ? computePlayerClutchIndex(p) : { score: 50 };
    if (clutch.score >= 76 && (c.matches || 0) >= 2) {
        return { label: 'CLUTCH ⚡', cls: 'clutch' };
    }
    return null;
}

function renderPlayerFormBadgeHTML(p) {
    var b = computePlayerFormBadge(p);
    if (!b) return '';
    return '<span class="form-badge-tag ' + b.cls + '">' + b.label + '</span>';
}

function renderLiveMilestoneCountdown() {
    var pill = document.getElementById('milestoneCountdownPill');
    if (!pill) return;
    if (!matchActive || !battingTeam[cur]) { pill.style.display = 'none'; return; }

    var bt = battingTeam[cur];
    var reg = findRegisteredCareerPlayer(bt);
    var baseRuns = (reg && reg.career) ? (reg.career.runs || 0) : 0;
    var liveCareerRuns = baseRuns + (bt.runs || 0);

    var runMilestones = [50, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000, 3000, 5000];
    var nextRunMs = runMilestones.find(function(ms) { return ms > liveCareerRuns; });

    var crossedMs = runMilestones.slice().reverse().find(function(ms) { return baseRuns < ms && liveCareerRuns >= ms; });
    if (crossedMs) {
        pill.style.display = 'flex';
        pill.innerHTML = '<span>🏆 ' + bt.name + ' REACHED ' + crossedMs + ' CAREER RUNS!</span><span class="badge gold" style="font-size:7px">MILESTONE</span>';
        return;
    }

    if (nextRunMs && (nextRunMs - liveCareerRuns) <= 35) {
        var away = nextRunMs - liveCareerRuns;
        pill.style.display = 'flex';
        pill.innerHTML = '<span>🎯 ' + bt.name + ': <b>' + away + ' run' + (away === 1 ? '' : 's') + '</b> away from ' + nextRunMs + ' Career Runs</span><span style="font-size:7.5px;color:var(--muted)">NOW ' + liveCareerRuns + '</span>';
        return;
    }

    if (bowlingTeam[curBowler]) {
        var bw = bowlingTeam[curBowler];
        var regBw = findRegisteredCareerPlayer(bw);
        var baseWkts = (regBw && regBw.career) ? (regBw.career.wickets || 0) : 0;
        var liveWkts = baseWkts + (bw.wicketsTaken || 0);
        var wktMilestones = [10, 25, 50, 75, 100, 150, 200];
        var nextWMs = wktMilestones.find(function(ms) { return ms > liveWkts; });
        if (nextWMs && (nextWMs - liveWkts) <= 3) {
            var wAway = nextWMs - liveWkts;
            pill.style.display = 'flex';
            pill.innerHTML = '<span>🎯 ' + bw.name + ': <b>' + wAway + ' wkt' + (wAway === 1 ? '' : 's') + '</b> away from ' + nextWMs + ' Career Wickets</span><span style="font-size:7.5px;color:var(--cyan)">NOW ' + liveWkts + '</span>';
            return;
        }
    }
    pill.style.display = 'none';
}

var archivedSeasons = [];

function loadArchivedSeasons() {
    try {
        var raw = localStorage.getItem('cc_season_archive_v22');
        archivedSeasons = raw ? (JSON.parse(raw) || []) : [];
    } catch (e) { archivedSeasons = []; }
}

function persistArchivedSeasons() {
    safeLocalStorageSet('cc_season_archive_v22', JSON.stringify(archivedSeasons));
}

function openSeasonArchiveModal() {
    var inp = document.getElementById('seasonArchiveNameInput');
    if (inp && !inp.value) {
        var d = new Date();
        var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        inp.value = months[d.getMonth()] + ' ' + d.getFullYear() + ' Season';
    }
    renderSeasonArchivePreviewList();
    document.getElementById('seasonArchiveModal').classList.add('open');
}

function closeSeasonArchiveModal() {
    var m = document.getElementById('seasonArchiveModal');
    if (m) m.classList.remove('open');
}

function renderSeasonArchivePreviewList() {
    var el = document.getElementById('seasonArchivePreviewList');
    if (!el) return;
    if (!archivedSeasons.length) {
        el.innerHTML = '<div style="font-size:9px;color:var(--muted);text-align:center">No archived seasons yet.</div>';
        return;
    }
    el.innerHTML = '<div class="flagship-eyebrow" style="margin-bottom:5px">ARCHIVED SEASONS (' + archivedSeasons.length + ')</div>' +
        archivedSeasons.map(function(s) {
            return '<div style="padding:7px 9px;border-radius:10px;background:var(--pill-bg);border:1px solid var(--border);margin-bottom:5px;font-size:9px">' +
                '<div style="display:flex;justify-content:space-between"><b style="color:var(--gold)">' + s.name + '</b><span style="color:var(--muted)">' + s.date + '</span></div>' +
                '<div style="margin-top:2px;color:#cbd5e1">👑 MVP: <b>' + s.mvp + '</b> • 🏏 ' + s.topBat + ' • 🎯 ' + s.topBowl + '</div></div>';
        }).join('');
}

function confirmArchiveCurrentSeason() {
    if (!players.length) return showToast('⚠️ No players to archive!');
    var inp = document.getElementById('seasonArchiveNameInput');
    var sName = (inp && inp.value.trim()) ? inp.value.trim() : ('Season ' + (archivedSeasons.length + 1));
    var doReset = !!(document.getElementById('seasonResetStatsCb') && document.getElementById('seasonResetStatsCb').checked);

    var topBatP = players.slice().sort(function(a, b) { return ((b.career || {}).runs || 0) - ((a.career || {}).runs || 0); })[0];
    var topBowlP = players.slice().sort(function(a, b) { return ((b.career || {}).wickets || 0) - ((a.career || {}).wickets || 0); })[0];
    var mvpP = players.slice().sort(function(a, b) { return computePlayerRadarMetrics(b).ovr - computePlayerRadarMetrics(a).ovr; })[0];
    var latestChampLg = leagues.find(function(lg) { return !!lg.champion; });

    archivedSeasons.unshift({
        id: 'sea_' + Date.now(),
        name: sName,
        date: new Date().toLocaleDateString(),
        matchesCount: matchHistory.length,
        champion: latestChampLg ? latestChampLg.champion : (mvpP ? mvpP.name : '-'),
        mvp: mvpP ? (mvpP.name + ' (OVR ' + computePlayerRadarMetrics(mvpP).ovr + ')') : '-',
        topBat: topBatP ? (topBatP.name + ' (' + ((topBatP.career || {}).runs || 0) + 'R)') : '-',
        topBowl: topBowlP ? (topBowlP.name + ' (' + ((topBowlP.career || {}).wickets || 0) + 'W)') : '-'
    });
    persistArchivedSeasons();

    if (doReset) {
        players.forEach(function(p) {
            var keepBadges = (p.career && Array.isArray(p.career.badges)) ? p.career.badges.slice() : [];
            p.career = { matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, best: 0, fifties: 0, hundreds: 0, wickets: 0, runsConceded: 0, ballsBowled: 0, fiveWicketHauls: 0, wins: 0, streak: 0, maxStreak: 0, form: [], badges: keepBadges };
        });
        saveAll();
        renderProfiles();
        renderLeader(currentTab);
        showToast('🏛️ ' + sName + ' Archived & Career Stats Reset for New Season!');
    } else {
        showToast('🏛️ ' + sName + ' Archived to Hall of Fame!');
    }
    if (inp) inp.value = '';
    renderSeasonArchivePreviewList();
    renderTrophiesTab('hof');
    closeSeasonArchiveModal();
}

function buildHallOfFameSeasonsHTML() {
    if (!archivedSeasons.length) return '';
    return '<div class="season-hof-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
        '<span class="flagship-eyebrow" style="margin:0">🏛️ ARCHIVED SEASONS HALL OF FAME</span>' +
        '<button type="button" class="btn light" style="padding:3px 7px;font-size:7.5px" onclick="openSeasonArchiveModal()">+ ARCHIVE</button></div>' +
        archivedSeasons.map(function(s) {
            return '<div style="padding:7px 9px;border-radius:10px;background:rgba(0,0,0,0.28);border:1px solid var(--border);margin-top:5px;font-size:9px">' +
                '<div style="display:flex;justify-content:space-between"><b style="color:var(--gold)">' + s.name + '</b><span style="color:var(--muted);font-size:8px">' + s.date + '</span></div>' +
                '<div style="margin-top:3px">👑 Champion: <b style="color:var(--emerald)">' + s.champion + '</b></div>' +
                '<div style="margin-top:2px;color:#cbd5e1;font-size:8.5px">🏅 MVP: ' + s.mvp + ' • 🏏 ' + s.topBat + ' • 🎯 ' + s.topBowl + '</div></div>';
        }).join('') + '</div>';
}

var amoledBatterySaverOn = false;

function applyAmoledBatterySaverUI(enabled) {
    amoledBatterySaverOn = !!enabled;
    document.body.classList.toggle('amoled-battery-saver', amoledBatterySaverOn);
    var sb = document.getElementById('amoledSettingsBadge');
    if (sb) {
        sb.textContent = amoledBatterySaverOn ? 'ON' : 'OFF';
        sb.className = 'badge ' + (amoledBatterySaverOn ? 'gold' : 'dark');
    }
    var qb = document.getElementById('amoledQuickBtn');
    if (qb) qb.style.color = amoledBatterySaverOn ? '#34d399' : '#e2e8f0';
}

function toggleAmoledBatterySaver() {
    var next = !amoledBatterySaverOn;
    applyAmoledBatterySaverUI(next);
    safeLocalStorageSet('cc_amoled_saver_v22', next ? '1' : '0');
    showToast(next ? '🔋 AMOLED Ultra-Minimal Mode ON (Pure Black Battery Saver)' : '✨ Standard Liquid Glass Mode Restored');
}

function initBatteryAutoSaver() {
    try {
        if (localStorage.getItem('cc_amoled_saver_v22') === '1') {
            applyAmoledBatterySaverUI(true);
        }
    } catch (e) {}
    if (navigator.getBattery) {
        navigator.getBattery().then(function(bat) {
            function checkBat() {
                if (bat.level <= 0.15 && !bat.charging && !amoledBatterySaverOn) {
                    applyAmoledBatterySaverUI(true);
                    showToast('🪫 Battery ≤ 15% — Auto-enabled AMOLED Ultra-Minimal Mode!');
                }
            }
            checkBat();
            bat.addEventListener('levelchange', checkBat);
            bat.addEventListener('chargingchange', checkBat);
        }).catch(function() {});
    }
}

function renderDesktopLiveMiniScorecard() {
    var box = document.getElementById('desktopLiveMiniScorecard');
    if (!box || !matchActive) return;
    var batRows = (battingTeam || []).map(function(p, i) {
        var sr = p.balls ? ((p.runs / p.balls) * 100).toFixed(0) : '0';
        var tag = (i === cur) ? ' *' : (p.retired ? ' (ret)' : (p.out ? ' (out)' : ''));
        return '<tr><td style="font-weight:800;color:' + (i === cur ? 'var(--gold)' : 'var(--text)') + '">' + p.name + tag + '</td><td><b>' + (p.runs || 0) + '</b></td><td>' + (p.balls || 0) + '</td><td>' + (p.fours || 0) + '/' + (p.sixes || 0) + '</td><td style="color:var(--gold)">' + sr + '</td></tr>';
    }).join('');
    var bowlRows = (bowlingTeam || []).filter(function(bw) { return (bw.ballsBowled || 0) > 0 || bw === bowlingTeam[curBowler]; }).map(function(bw) {
        var ec = bw.ballsBowled ? ((bw.runsConceded / bw.ballsBowled) * 6).toFixed(1) : '0.0';
        return '<tr><td style="font-weight:800;color:var(--cyan)">' + bw.name + '</td><td>' + formatOvers(bw.ballsBowled || 0) + '</td><td>' + (bw.runsConceded || 0) + '</td><td style="color:var(--emerald)"><b>' + (bw.wicketsTaken || 0) + '</b></td><td>' + ec + '</td></tr>';
    }).join('');

    box.innerHTML =
        '<div class="flagship-eyebrow" style="margin-bottom:6px">LIVE BROADCAST MINI SCORECARD</div>' +
        '<table class="pro-score-table"><thead><tr><th>BATTER</th><th>R</th><th>B</th><th>4/6</th><th>SR</th></tr></thead><tbody>' + batRows + '</tbody></table>' +
        '<table class="pro-score-table" style="margin-top:8px"><thead><tr><th>BOWLER</th><th>O</th><th>R</th><th>W</th><th>ECON</th></tr></thead><tbody>' + bowlRows + '</tbody></table>';
}


/* ==========================================================================
   V26 INTERNATIONAL HAWK-EYE DRS ENGINE — ZERO-LAG 60 FPS ARCHITECTURE
   - Native GPU <video> (100vw x 100dvh) + Lightweight Transparent Vector Canvas
   - Zero getImageData / Zero toDataURL during Setup -> Silky 60 FPS Drag & Sliders
   - Async Offscreen Canvas Ring Buffer (Zero Main-Thread Stalls!)
   - Digital Zoom (1x / 1.5x / 2x / 3x) + Collapsible Translucent Drawer
   - Official ICC TV-Style Animated 3D Ball-Tracking Sequence & Big-Screen Verdict
   ========================================================================== */
var drsStream = null;
var drsFacingMode = 'environment';
var drsAnimId = null;
var drsStudioTab = 'setup';
var drsMode = 'calibrate';
var drsRenderView = '3d';
var drsEnhanceLevel = 1;
var drsZoomLevel = 1;
var drsDrawerCollapsed = false;

var drsCalib = {
    perspective: 'bowler',
    xPct: 0.50,
    yPct: 0.42,
    wPct: 0.18,
    hPct: 0.20,
    tiltDeg: 0,
    pitchFeet: 30,
    ballColor: 'auto',
    customRGB: null
};

var drsReviewsRemaining = { A: 2, B: 2 };
var matchFastestBall = { kmh: 0, mph: 0, bowler: '' };

var drsOffscreenCanvas = null;
var drsOffscreenCtx = null;
var drsPrevFrameLuma = null;
var drsStaticBgLuma = null;
var drsBgLearnFrames = 0;
var drsBgLearnAccum = null;
var drsEyedropperActive = false;

var drsRingBuffer = [];
var drsTrackedPoints = [];
var drsReviewFrames = [];
var drsReviewIdx = 0;
var drsSloMoTimer = null;
var drsAnalysisResult = null;
var drsLiveLastResult = null;
var drsLiveResultUntil = 0;
var drsManualPinMode = '';
var drsDraggingStump = false;
var drsDragOffsetX = 0;
var drsDragOffsetY = 0;
var drsPointerBound = false;
var drsLastTrackMotionTs = 0;
var drsLastDetectTs = 0;
var drs3dAnimProgress = 1;
var drs3dAnimRaf = null;
var drsRevealTimers = [];

/* --- UltraEdge / Snicko Web Audio Mic --- */
var drsSnickoActive = false;
var drsSnickoStream = null;
var drsSnickoCtx = null;
var drsSnickoAnalyser = null;
var drsSnickoFreqBuf = null;
var drsSnickoHistory = [];

function resetMatchDrsStats() {
    drsReviewsRemaining = { A: 2, B: 2 };
    matchFastestBall = { kmh: 0, mph: 0, bowler: '' };
    updateDrsQuotaAndFastestUI();
}

function getActiveDrsReviewSide() {
    return isSecondInnings ? 'B' : 'A';
}

function updateDrsQuotaAndFastestUI() {
    var side = getActiveDrsReviewSide();
    var rem = (drsReviewsRemaining && drsReviewsRemaining[side] !== undefined) ? drsReviewsRemaining[side] : 2;
    var qEl = document.getElementById('drsReviewQuotaPill');
    if (qEl) qEl.textContent = 'REV ' + rem + '/2';
    var fEl = document.getElementById('drsFastestLivePill');
    if (fEl) {
        fEl.textContent = matchFastestBall.kmh > 0
            ? ('⚡ FASTEST: ' + matchFastestBall.kmh.toFixed(1) + ' km/h')
            : '⚡ FASTEST: -- km/h';
    }
}

function recordFastestBallIfHigher(kmh, mph) {
    if (!kmh || kmh <= 0) return;
    var bwName = (matchActive && bowlingTeam && bowlingTeam[curBowler]) ? bowlingTeam[curBowler].name : 'Bowler';
    if (kmh > (matchFastestBall.kmh || 0)) {
        matchFastestBall = { kmh: +kmh.toFixed(1), mph: +(mph || kmh * 0.621371).toFixed(1), bowler: bwName };
        updateDrsQuotaAndFastestUI();
    }
}

function syncDrsCanvasResolution() {
    var canvas = document.getElementById('drsLiveCanvas');
    var wrap = document.getElementById('drsViewportWrap');
    if (!canvas || !wrap) return;
    var r = wrap.getBoundingClientRect();
    var targetW = Math.max(320, Math.round(r.width));
    var targetH = Math.max(420, Math.round(r.height));
    if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
    }
}

function applyDrsVideoGpuTransform() {
    var v = document.getElementById('drsVideoEl');
    if (!v) return;
    v.style.transform = 'scale(' + drsZoomLevel + ')';
    if (drsEnhanceLevel === 2) v.style.filter = 'contrast(1.38) brightness(1.22) saturate(1.38)';
    else if (drsEnhanceLevel === 1) v.style.filter = 'contrast(1.16) brightness(1.06) saturate(1.14)';
    else v.style.filter = 'none';
}

function setDrsZoom(z) {
    drsZoomLevel = z || 1;
    applyDrsVideoGpuTransform();
    [['1', 1], ['15', 1.5], ['2', 2], ['3', 3]].forEach(function(pair) {
        var b = document.getElementById('drsZoomBtn_' + pair[0]);
        if (b) b.classList.toggle('active', drsZoomLevel === pair[1]);
    });
}

function toggleDrsDrawerCollapse(forceState) {
    drsDrawerCollapsed = (forceState !== undefined) ? !!forceState : !drsDrawerCollapsed;
    var dr = document.getElementById('drsBottomDrawer');
    var lbl = document.getElementById('drsDrawerToggleLbl');
    if (dr) dr.classList.toggle('collapsed', drsDrawerCollapsed);
    if (lbl) lbl.textContent = drsDrawerCollapsed ? 'SHOW CONTROLS ⌃' : 'HIDE CONTROLS ⌄';
}

function loadDrsCalibrationPreset() {
    try {
        var raw = localStorage.getItem('cc_drs_calib_v26');
        if (raw) drsCalib = Object.assign(drsCalib, JSON.parse(raw) || {});
    } catch (e) {}
    syncDrsCalibControlsUI();
}

function saveDrsCalibrationPreset() {
    safeLocalStorageSet('cc_drs_calib_v26', JSON.stringify(drsCalib));
    showToast('💾 DRS Calibration Saved (' + drsCalib.pitchFeet + 'ft)');
}

function resetDrsCalibrationPreset() {
    var isBwl = (drsCalib.perspective !== 'batter');
    drsCalib = {
        perspective: isBwl ? 'bowler' : 'batter',
        xPct: 0.50,
        yPct: isBwl ? 0.42 : 0.62,
        wPct: isBwl ? 0.18 : 0.26,
        hPct: isBwl ? 0.20 : 0.26,
        tiltDeg: 0,
        pitchFeet: 30,
        ballColor: 'auto',
        customRGB: null
    };
    drsStaticBgLuma = null;
    setDrsZoom(1);
    syncDrsCalibControlsUI();
    showToast('↺ Chair/Stump Box Reset');
}

function setDrsCameraPerspective(persp) {
    drsCalib.perspective = (persp === 'batter') ? 'batter' : 'bowler';
    drsCalib.yPct = drsCalib.perspective === 'bowler' ? 0.42 : 0.62;
    drsCalib.wPct = drsCalib.perspective === 'bowler' ? 0.18 : 0.26;
    drsCalib.hPct = drsCalib.perspective === 'bowler' ? 0.20 : 0.26;
    drsStaticBgLuma = null;
    syncDrsCalibControlsUI();
}

function syncDrsCalibControlsUI() {
    var elFt = document.getElementById('drsPitchFeetInput');
    var elW = document.getElementById('drsStumpW');
    var elH = document.getElementById('drsStumpH');
    var elT = document.getElementById('drsStumpTilt');
    var elC = document.getElementById('drsBallColorSelect');
    if (elFt) elFt.value = drsCalib.pitchFeet;
    if (elW) elW.value = Math.round(drsCalib.wPct * 100);
    if (elH) elH.value = Math.round(drsCalib.hPct * 100);
    if (elT) elT.value = drsCalib.tiltDeg;
    if (elC) elC.value = drsCalib.ballColor || 'auto';
    if (document.getElementById('drsValW')) document.getElementById('drsValW').textContent = Math.round(drsCalib.wPct * 100) + '%';
    if (document.getElementById('drsValH')) document.getElementById('drsValH').textContent = Math.round(drsCalib.hPct * 100) + '%';
    if (document.getElementById('drsValTilt')) document.getElementById('drsValTilt').textContent = drsCalib.tiltDeg + '°';
    if (document.getElementById('drsPitchMetersLbl')) document.getElementById('drsPitchMetersLbl').textContent = ((drsCalib.pitchFeet || 30) * 0.3048).toFixed(1) + ' m';
    var bwlBtn = document.getElementById('drsPosBtn_bowler'), batBtn = document.getElementById('drsPosBtn_batter');
    if (bwlBtn) bwlBtn.classList.toggle('active', drsCalib.perspective !== 'batter');
    if (batBtn) batBtn.classList.toggle('active', drsCalib.perspective === 'batter');
    var sw = document.getElementById('drsLockedSwatch');
    if (sw) {
        if (drsCalib.customRGB) {
            sw.style.display = 'inline-block';
            sw.style.background = 'rgb(' + drsCalib.customRGB.r + ',' + drsCalib.customRGB.g + ',' + drsCalib.customRGB.b + ')';
        } else { sw.style.display = 'none'; }
    }
    updateDrsQuotaAndFastestUI();
}

function updateDrsPitchFeet(val) {
    var ft = Math.max(8, Math.min(80, parseFloat(val) || 30));
    drsCalib.pitchFeet = ft;
    if (document.getElementById('drsPitchMetersLbl')) document.getElementById('drsPitchMetersLbl').textContent = (ft * 0.3048).toFixed(1) + ' m';
    if (drsMode === 'review' && drsAnalysisResult) recomputeDrsPhysicsFromPins();
}

function setDrsPitchFeetQuick(ft) {
    drsCalib.pitchFeet = ft;
    var el = document.getElementById('drsPitchFeetInput');
    if (el) el.value = ft;
    updateDrsPitchFeet(ft);
}

function updateDrsStumpSliders() {
    var w = parseInt((document.getElementById('drsStumpW') || {}).value, 10) || 18;
    var h = parseInt((document.getElementById('drsStumpH') || {}).value, 10) || 20;
    var t = parseInt((document.getElementById('drsStumpTilt') || {}).value, 10) || 0;
    drsCalib.wPct = w / 100;
    drsCalib.hPct = h / 100;
    drsCalib.tiltDeg = t;
    if (document.getElementById('drsValW')) document.getElementById('drsValW').textContent = w + '%';
    if (document.getElementById('drsValH')) document.getElementById('drsValH').textContent = h + '%';
    if (document.getElementById('drsValTilt')) document.getElementById('drsValTilt').textContent = t + '°';
}

function updateDrsBallColorProfile(val) { drsCalib.ballColor = val || 'auto'; }

function cycleDrsCameraEnhance() {
    drsEnhanceLevel = (drsEnhanceLevel + 1) % 3;
    var btn = document.getElementById('drsEnhanceBtn');
    var labels = ['✨ OFF', '✨ STD', '✨ TURBO'];
    if (btn) {
        btn.textContent = labels[drsEnhanceLevel];
        btn.classList.toggle('active', drsEnhanceLevel > 0);
    }
    applyDrsVideoGpuTransform();
}

function clearDrsRevealTimers() {
    drsRevealTimers.forEach(function(id) { clearTimeout(id); });
    drsRevealTimers = [];
    if (drs3dAnimRaf) { cancelAnimationFrame(drs3dAnimRaf); drs3dAnimRaf = null; }
}

function setDrsRenderView(viewMode) {
    drsRenderView = (viewMode === 'camera') ? 'camera' : '3d';
    if (drsRenderView === 'camera') {
        clearDrsRevealTimers();
        var bigScr = document.getElementById('drsBigScreenDecision');
        var iccStack = document.getElementById('drsIccTvStack');
        if (bigScr) bigScr.style.display = 'none';
    var nbNot = document.getElementById('drsNoBallNotice');
    if (nbNot) nbNot.style.display = 'none';
        if (iccStack) iccStack.style.display = 'none';
    }
    var bCam = document.getElementById('drsViewBtn_cam');
    var b3d = document.getElementById('drsViewBtn_3d');
    if (bCam) bCam.classList.toggle('active', drsRenderView === 'camera');
    if (b3d) b3d.classList.toggle('active', drsRenderView === '3d');
    var v = document.getElementById('drsVideoEl');
    if (v) v.style.opacity = (drsMode === 'review' && drsRenderView === '3d') ? '0' : '1';
    if (drsMode === 'review') renderDrsReviewFrame();
}

function setDrsStudioTab(tabName) {
    drsStudioTab = tabName || 'setup';
    clearDrsRevealTimers();
    ['setup', 'ai', 'live', 'review'].forEach(function(k) {
        var btn = document.getElementById('drsTabBtn_' + k);
        var pane = document.getElementById('drsPane_' + k);
        if (btn) btn.classList.toggle('active', k === drsStudioTab);
        if (pane) pane.style.display = (k === drsStudioTab) ? 'block' : 'none';
    });

    var vToggle = document.getElementById('drsViewToggleWrap');
    var iccStack = document.getElementById('drsIccTvStack');
    var bigScr = document.getElementById('drsBigScreenDecision');
    var zoomRail = document.getElementById('drsZoomRail');
    var badge = document.getElementById('drsTrackBadge');
    var sub = document.getElementById('drsStatusSub');
    var vid = document.getElementById('drsVideoEl');

    drsEyedropperActive = false;
    var eyeBtn = document.getElementById('drsEyedropperBtn');
    if (eyeBtn) eyeBtn.classList.remove('active');

    if (drsStudioTab === 'review') {
        toggleDrsDrawerCollapse(false);
        if (vToggle) vToggle.style.display = 'flex';
        if (zoomRail) zoomRail.style.display = 'none';
        if (drsMode !== 'review') captureAndAnalyzeDrsBall();
        return;
    }

    stopDrsSloMoPlayback();
    drsManualPinMode = '';
    updateDrsPinButtonsUI();
    if (vid) vid.style.opacity = '1';
    if (vToggle) vToggle.style.display = 'none';
    if (iccStack) iccStack.style.display = 'none';
    if (bigScr) bigScr.style.display = 'none';
    if (zoomRail) zoomRail.style.display = 'flex';

    if (drsStudioTab === 'live') {
        drsMode = 'armed';
        toggleDrsDrawerCollapse(false);
        if (badge) { badge.textContent = '● 60FPS LIVE RADAR'; badge.className = 'drs-track-badge armed'; }
        if (sub) sub.textContent = (drsCalib.perspective === 'bowler' ? "Bowler's End" : "Batter's End") + ' • ' + drsCalib.pitchFeet + 'ft • Bowl now!';
        var armBtn = document.getElementById('drsArmBtn');
        if (armBtn) armBtn.textContent = '● LIVE TRACK: ON';
    } else {
        drsMode = 'calibrate';
        toggleDrsDrawerCollapse(false);
        if (badge) { badge.textContent = drsStudioTab === 'ai' ? '● AI TUNING' : '● SETUP'; badge.className = 'drs-track-badge'; }
        if (sub) sub.textContent = drsStudioTab === 'ai' ? 'Learn background or tap ball color' : 'Drag Chair/Stump box directly on live camera';
    }
    if (drsStream && !drsAnimId) drsLoopTick();
}

function openHawkEyeDrsModal() {
    loadDrsCalibrationPreset();
    var modal = document.getElementById('hawkEyeDrsModal');
    if (!modal) return;
    modal.classList.add('open');
    bindDrsCanvasPointers();
    syncDrsCanvasResolution();
    applyDrsVideoGpuTransform();
    setDrsStudioTab('setup');
    startDrsCameraStream();
}

function closeHawkEyeDrsModal() {
    clearDrsRevealTimers();
    stopDrsSloMoPlayback();
    stopDrsSnickoMic();
    stopDrsCameraStream();
    var modal = document.getElementById('hawkEyeDrsModal');
    if (modal) modal.classList.remove('open');
}

function stopDrsCameraStream() {
    if (drsAnimId) { cancelAnimationFrame(drsAnimId); drsAnimId = null; }
    if (drsStream) {
        try { drsStream.getTracks().forEach(function(tr) { tr.stop(); }); } catch (e) {}
        drsStream = null;
    }
}

function switchDrsCameraFacing() {
    drsFacingMode = (drsFacingMode === 'environment') ? 'user' : 'environment';
    drsStaticBgLuma = null;
    startDrsCameraStream();
}

function startDrsCameraStream() {
    stopDrsCameraStream();
    var fb = document.getElementById('drsCamFallback');
    var fbMsg = document.getElementById('drsCamFallbackMsg');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (fb) fb.style.display = 'flex';
        if (fbMsg) fbMsg.textContent = 'Camera requires HTTPS (GitHub Pages / Chrome)';
        return;
    }
    navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
            facingMode: { ideal: drsFacingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 60, min: 30 }
        }
    }).then(function(stream) {
        drsStream = stream;
        if (fb) fb.style.display = 'none';
        var video = document.getElementById('drsVideoEl');
        if (video) {
            video.srcObject = stream;
            video.play().catch(function() {});
        }
        applyDrsVideoGpuTransform();
        if (!drsOffscreenCanvas) {
            drsOffscreenCanvas = document.createElement('canvas');
            drsOffscreenCanvas.width = 144;
            drsOffscreenCanvas.height = 192;
            drsOffscreenCtx = drsOffscreenCanvas.getContext('2d', { willReadFrequently: true });
        }
        drsPrevFrameLuma = null;
        drsLoopTick();
    }).catch(function(err) {
        if (fb) fb.style.display = 'flex';
        if (fbMsg) fbMsg.textContent = 'Allow Camera permission (' + (err && err.name ? err.name : 'Blocked') + ')';
    });
}

function startDrsBackgroundCalibration() {
    if (!drsStream) return showToast('⚠️ Enable camera first!');
    drsBgLearnFrames = 18;
    drsBgLearnAccum = new Float32Array(144 * 192);
    drsStaticBgLuma = null;
    var wrap = document.getElementById('drsBgProgWrap');
    var fill = document.getElementById('drsBgProgFill');
    var txt = document.getElementById('drsBgStatusTxt');
    if (wrap) wrap.style.display = 'block';
    if (fill) fill.style.width = '8%';
    if (txt) txt.textContent = 'Hold steady for 1 second...';
    if (!drsAnimId) drsLoopTick();
}

function toggleDrsBallEyedropper() {
    drsEyedropperActive = !drsEyedropperActive;
    var btn = document.getElementById('drsEyedropperBtn');
    if (btn) btn.classList.toggle('active', drsEyedropperActive);
    if (drsEyedropperActive) showToast('🎯 Tap directly on the ball on camera!');
}

function toggleDrsSnickoMic() {
    if (drsSnickoActive) { stopDrsSnickoMic(); showToast('🎙️ UltraEdge OFF'); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return showToast('⚠️ Mic not supported');
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function(aStream) {
        drsSnickoStream = aStream;
        var AC = window.AudioContext || window.webkitAudioContext;
        drsSnickoCtx = new AC();
        var src = drsSnickoCtx.createMediaStreamSource(aStream);
        drsSnickoAnalyser = drsSnickoCtx.createAnalyser();
        drsSnickoAnalyser.fftSize = 256;
        src.connect(drsSnickoAnalyser);
        drsSnickoFreqBuf = new Uint8Array(drsSnickoAnalyser.frequencyBinCount);
        drsSnickoActive = true;
        drsSnickoHistory = [];
        var btn = document.getElementById('drsSnickoToggleBtn');
        if (btn) { btn.textContent = '● MIC LIVE'; btn.classList.add('active'); }
        var hud = document.getElementById('drsMiniSnickoHud');
        if (hud) hud.style.display = 'block';
        showToast('🎙️ UltraEdge Snicko Active');
    }).catch(function() { showToast('⚠️ Allow Microphone permission'); });
}

function stopDrsSnickoMic() {
    drsSnickoActive = false;
    if (drsSnickoStream) { try { drsSnickoStream.getTracks().forEach(function(t) { t.stop(); }); } catch (e) {} drsSnickoStream = null; }
    if (drsSnickoCtx) { try { drsSnickoCtx.close(); } catch (e) {} drsSnickoCtx = null; }
    drsSnickoAnalyser = null;
    var btn = document.getElementById('drsSnickoToggleBtn');
    if (btn) { btn.textContent = '🎙️ MIC OFF'; btn.classList.remove('active'); }
    var hud = document.getElementById('drsMiniSnickoHud');
    if (hud) hud.style.display = 'none';
}

function sampleUltraEdgeAudio(nowTs) {
    if (!drsSnickoActive || !drsSnickoAnalyser || !drsSnickoFreqBuf) return 0;
    drsSnickoAnalyser.getByteFrequencyData(drsSnickoFreqBuf);
    var sum = 0, cnt = 0;
    for (var i = 9; i <= 34 && i < drsSnickoFreqBuf.length; i++) { sum += drsSnickoFreqBuf[i]; cnt++; }
    var energy = cnt ? (sum / cnt) / 255 : 0;
    drsSnickoHistory.push({ energy: energy, ts: nowTs });
    if (drsSnickoHistory.length > 48) drsSnickoHistory.shift();

    var mc = document.getElementById('drsMiniSnickoCanvas');
    if (mc) {
        var mctx = mc.getContext('2d'), mW = mc.width, mH = mc.height;
        mctx.clearRect(0, 0, mW, mH);
        mctx.strokeStyle = 'rgba(255,255,255,0.16)';
        mctx.beginPath(); mctx.moveTo(0, mH / 2); mctx.lineTo(mW, mH / 2); mctx.stroke();
        var peak = 0;
        mctx.beginPath();
        drsSnickoHistory.forEach(function(pt, idx) {
            if (pt.energy > peak) peak = pt.energy;
            var x = (idx / Math.max(1, drsSnickoHistory.length - 1)) * mW;
            var amp = pt.energy * (mH * 0.46) * (idx % 2 === 0 ? 1 : -1);
            if (idx === 0) mctx.moveTo(x, mH / 2 + amp); else mctx.lineTo(x, mH / 2 + amp);
        });
        mctx.strokeStyle = peak > 0.42 ? '#f43f5e' : '#34d399';
        mctx.lineWidth = 1.6; mctx.stroke();
        var tag = document.getElementById('drsMiniSnickoTag');
        if (tag) { tag.textContent = peak > 0.42 ? 'SPIKE!' : 'FLAT'; tag.style.color = peak > 0.42 ? '#fb7185' : '#34d399'; }
    }
    return energy;
}

function getDrsCanvasCoords(ev) {
    var canvas = document.getElementById('drsLiveCanvas');
    if (!canvas) return { nx: 0.5, ny: 0.5 };
    var rect = canvas.getBoundingClientRect();
    var cx = (ev.touches && ev.touches[0]) ? ev.touches[0].clientX : ev.clientX;
    var cy = (ev.touches && ev.touches[0]) ? ev.touches[0].clientY : ev.clientY;
    return {
        nx: Math.max(0, Math.min(1, (cx - rect.left) / rect.width)),
        ny: Math.max(0, Math.min(1, (cy - rect.top) / rect.height))
    };
}

function bindDrsCanvasPointers() {
    if (drsPointerBound) return;
    var canvas = document.getElementById('drsLiveCanvas');
    if (!canvas) return;
    drsPointerBound = true;

    canvas.addEventListener('pointerdown', function(ev) {
        var pt = getDrsCanvasCoords(ev);
        if (drsEyedropperActive && drsOffscreenCtx) {
            var video = document.getElementById('drsVideoEl');
            if (video && video.readyState >= 2) {
                drsOffscreenCtx.drawImage(video, 0, 0, drsOffscreenCanvas.width, drsOffscreenCanvas.height);
                var px = Math.min(drsOffscreenCanvas.width - 1, Math.max(0, Math.round(pt.nx * drsOffscreenCanvas.width)));
                var py = Math.min(drsOffscreenCanvas.height - 1, Math.max(0, Math.round(pt.ny * drsOffscreenCanvas.height)));
                var pix = drsOffscreenCtx.getImageData(px, py, 1, 1).data;
                drsCalib.customRGB = { r: pix[0], g: pix[1], b: pix[2] };
                drsCalib.ballColor = 'custom';
                drsEyedropperActive = false;
                var eyeBtn = document.getElementById('drsEyedropperBtn');
                if (eyeBtn) eyeBtn.classList.remove('active');
                syncDrsCalibControlsUI();
                showToast('🎯 Ball Color Locked!');
            }
            return;
        }
        if (drsMode === 'review' && drsManualPinMode) {
            applyManualDrsPin(drsManualPinMode, pt.nx, pt.ny);
            return;
        }
        if (drsMode === 'calibrate' || drsMode === 'armed') {
            var halfW = drsCalib.wPct / 2, halfH = drsCalib.hPct / 2;
            if (Math.abs(pt.nx - drsCalib.xPct) <= halfW + 0.12 && Math.abs(pt.ny - drsCalib.yPct) <= halfH + 0.12) {
                drsDraggingStump = true;
                drsDragOffsetX = pt.nx - drsCalib.xPct;
                drsDragOffsetY = pt.ny - drsCalib.yPct;
                try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
            }
        }
    });

    canvas.addEventListener('pointermove', function(ev) {
        if (!drsDraggingStump) return;
        var pt = getDrsCanvasCoords(ev);
        drsCalib.xPct = Math.max(0.10, Math.min(0.90, pt.nx - drsDragOffsetX));
        drsCalib.yPct = Math.max(0.14, Math.min(0.84, pt.ny - drsDragOffsetY));
    });

    canvas.addEventListener('pointerup', function() { drsDraggingStump = false; });
    canvas.addEventListener('pointercancel', function() { drsDraggingStump = false; });
}

function drawCustomStumpAndPitchOverlay(ctx, W, H) {
    var cx = drsCalib.xPct * W;
    var cy = drsCalib.yPct * H;
    var bw = drsCalib.wPct * W;
    var bh = drsCalib.hPct * H;
    var tiltRad = (drsCalib.tiltDeg || 0) * Math.PI / 180;
    var isBowlerEnd = (drsCalib.perspective !== 'batter');

    ctx.save();
    if (isBowlerEnd) {
        var farBaseY = cy + bh * 0.50;
        var nearY = Math.min(H - 12, farBaseY + Math.max(H * 0.38, bh * 2.4));
        var farHalfW = bw * 0.50;
        var nearHalfW = Math.min(W * 0.47, bw * 2.1);
        var skewX = Math.tan(tiltRad) * (nearY - farBaseY) * 0.35;

        ctx.beginPath();
        ctx.moveTo(cx - farHalfW, farBaseY);
        ctx.lineTo(cx + farHalfW, farBaseY);
        ctx.lineTo(cx + nearHalfW + skewX, nearY);
        ctx.lineTo(cx - nearHalfW + skewX, nearY);
        ctx.closePath();
        ctx.fillStyle = 'rgba(226, 190, 103, 0.09)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 190, 103, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([7, 5]);
        ctx.stroke();

        // Popping Crease & Length Lines
        [0.14, 0.38, 0.65].forEach(function(frac, idx) {
            var ly = farBaseY + (nearY - farBaseY) * frac;
            var hw = farHalfW + (nearHalfW - farHalfW) * frac;
            var sx = skewX * frac;
            ctx.beginPath();
            ctx.moveTo(cx - hw + sx, ly);
            ctx.lineTo(cx + hw + sx, ly);
            ctx.strokeStyle = idx === 0 ? 'rgba(255,255,255,0.65)' : 'rgba(56,189,248,0.28)';
            ctx.lineWidth = idx === 0 ? 2 : 1;
            ctx.setLineDash(idx === 0 ? [] : [4, 4]);
            ctx.stroke();
        });
        ctx.setLineDash([]);
    } else {
        var topY = Math.max(18, cy - bh * 1.55);
        var baseY = cy + bh * 0.50;
        var skewX2 = Math.tan(tiltRad) * (baseY - topY) * 0.35;
        ctx.beginPath();
        ctx.moveTo(cx - bw * 0.50, baseY);
        ctx.lineTo(cx - bw * 0.24 + skewX2, topY);
        ctx.lineTo(cx + bw * 0.24 + skewX2, topY);
        ctx.lineTo(cx + bw * 0.50, baseY);
        ctx.closePath();
        ctx.fillStyle = 'rgba(226, 190, 103, 0.09)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 190, 103, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    // Draggable Chair / Stump Target Box
    ctx.translate(cx, cy);
    ctx.rotate(tiltRad);
    ctx.fillStyle = 'rgba(226, 190, 103, 0.13)';
    ctx.strokeStyle = '#e2be67';
    ctx.lineWidth = 2.4;
    ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
    ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);

    // Top Seat / Bails Laser Line
    ctx.beginPath();
    ctx.moveTo(-bw / 2 - 8, -bh / 2);
    ctx.lineTo(bw / 2 + 8, -bh / 2);
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // 3 Virtual Stumps
    [-bw * 0.34, 0, bw * 0.34].forEach(function(sx) {
        ctx.beginPath(); ctx.moveTo(sx, -bh / 2 + 3); ctx.lineTo(sx, bh / 2 - 3);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)'; ctx.lineWidth = 2.8; ctx.stroke();
    });

    ctx.fillStyle = 'rgba(5, 8, 16, 0.86)';
    ctx.fillRect(-Math.max(54, bw / 2), -bh / 2 - 18, Math.max(108, bw), 16);
    ctx.fillStyle = '#fde68a';
    ctx.font = '800 9px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isBowlerEnd ? 'FAR CHAIR / STUMPS' : 'CHAIR / STUMP ZONE', 0, -bh / 2 - 7);
    ctx.restore();
}

function detectMovingBallInOffscreen(oCtx, oW, oH) {
    var frame = oCtx.getImageData(0, 0, oW, oH);
    var d = frame.data;
    var curLuma = new Uint8Array(oW * oH);
    var colPref = drsCalib.ballColor || 'auto';
    var cust = drsCalib.customRGB;

    if (drsBgLearnFrames > 0 && drsBgLearnAccum) {
        for (var i = 0; i < oW * oH; i++) {
            var ii = i * 4;
            drsBgLearnAccum[i] += ((d[ii] * 77 + d[ii + 1] * 150 + d[ii + 2] * 29) >> 8);
        }
        drsBgLearnFrames--;
        var pct = Math.round(((18 - drsBgLearnFrames) / 18) * 100);
        if (document.getElementById('drsBgProgFill')) document.getElementById('drsBgProgFill').style.width = pct + '%';
        if (drsBgLearnFrames === 0) {
            drsStaticBgLuma = new Uint8Array(oW * oH);
            for (var j = 0; j < oW * oH; j++) drsStaticBgLuma[j] = Math.round(drsBgLearnAccum[j] / 18);
            drsBgLearnAccum = null;
            if (document.getElementById('drsBgProgWrap')) document.getElementById('drsBgProgWrap').style.display = 'none';
            if (document.getElementById('drsBgStatusTxt')) document.getElementById('drsBgStatusTxt').textContent = '✓ Background Locked!';
            showToast('🧠 Static Background Locked!');
        }
        return null;
    }

    var sumX = 0, sumY = 0, sumW = 0, count = 0;
    for (var y = 4; y < oH - 4; y += 2) {
        for (var x = 4; x < oW - 4; x += 2) {
            var p = y * oW + x;
            var idx = p * 4;
            var r = d[idx], g = d[idx + 1], b = d[idx + 2];
            var luma = (r * 77 + g * 150 + b * 29) >> 8;
            curLuma[p] = luma;

            var refLuma = drsStaticBgLuma ? drsStaticBgLuma[p] : (drsPrevFrameLuma ? drsPrevFrameLuma[p] : luma);
            var diff = Math.abs(luma - refLuma);
            var frameDiff = drsPrevFrameLuma ? Math.abs(luma - drsPrevFrameLuma[p]) : diff;

            if (diff > 28 && frameDiff > 18) {
                var colorWeight = 1;
                if (colPref === 'custom' && cust) {
                    var cDist = Math.abs(r - cust.r) + Math.abs(g - cust.g) + Math.abs(b - cust.b);
                    colorWeight = cDist < 95 ? 5.5 : (cDist < 150 ? 2.0 : 0.1);
                } else if (colPref === 'neon') {
                    colorWeight = (g > 130 && r > 105 && b < 115) ? 4.8 : 0.15;
                } else if (colPref === 'red') {
                    colorWeight = (r > 135 && r > g * 1.35 && r > b * 1.35) ? 4.8 : 0.15;
                } else if (colPref === 'white') {
                    colorWeight = (r > 185 && g > 185 && b > 185) ? 4.2 : 0.2;
                } else {
                    var maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
                    colorWeight = ((maxC - minC) > 45 || luma > 165) ? 2.3 : 1.0;
                }
                var w = (diff - 20) * colorWeight;
                if (w > 10) { sumX += x * w; sumY += y * w; sumW += w; count++; }
            }
        }
    }
    drsPrevFrameLuma = curLuma;

    if (count >= 4 && count <= 360 && sumW > 0) {
        return { nx: (sumX / sumW) / oW, ny: (sumY / sumW) / oH, ts: performance.now(), strength: count };
    }
    return null;
}

function cloneOffscreenFrameFast(srcCanvas) {
    var c = document.createElement('canvas');
    c.width = srcCanvas.width;
    c.height = srcCanvas.height;
    c.getContext('2d').drawImage(srcCanvas, 0, 0);
    return c;
}

function smoothTrackedPoints(rawPts) {
    if (!rawPts || rawPts.length < 3) return rawPts || [];
    var out = [rawPts[0]];
    for (var i = 1; i < rawPts.length - 1; i++) {
        out.push({
            nx: rawPts[i - 1].nx * 0.2 + rawPts[i].nx * 0.6 + rawPts[i + 1].nx * 0.2,
            ny: rawPts[i - 1].ny * 0.2 + rawPts[i].ny * 0.6 + rawPts[i + 1].ny * 0.2,
            ts: rawPts[i].ts,
            frameIdx: rawPts[i].frameIdx
        });
    }
    out.push(rawPts[rawPts.length - 1]);
    return out;
}

function computeAdvancedHawkEyePhysics(rel, bnc, imp, allPts, snickoPeak) {
    var isBowlerEnd = (drsCalib.perspective !== 'batter');
    var distMeters = (drsCalib.pitchFeet || 30) * 0.3048;
    var dtMs = Math.abs((imp.ts || 0) - (rel.ts || 0));
    if (dtMs < 95) {
        var span = Math.max(2, Math.abs((imp.frameIdx || 0) - (rel.frameIdx || 0)));
        dtMs = (span / 28) * 1000;
    }
    var speedKmh = Math.min(164, Math.max(24, (distMeters / Math.max(0.17, dtMs / 1000)) * 3.6));
    var speedMph = speedKmh * 0.621371;

    var v1x = bnc.nx - rel.nx, v1y = bnc.ny - rel.ny;
    var v2x = imp.nx - bnc.nx, v2y = imp.ny - bnc.ny;
    var turnRad = Math.atan2(v2y, v2x) - Math.atan2(v1y, v1x);
    while (turnRad > Math.PI) turnRad -= Math.PI * 2;
    while (turnRad < -Math.PI) turnRad += Math.PI * 2;
    var turnDeg = Math.max(-18, Math.min(18, +(turnRad * 180 / Math.PI * 0.35).toFixed(1)));
    var swingTag = Math.abs(turnDeg) < 0.8 ? 'STRAIGHT' : (turnDeg > 0 ? ('TURN +' + turnDeg + '°') : ('TURN ' + turnDeg + '°'));

    var farBaseY = drsCalib.yPct + drsCalib.hPct * 0.50;
    var distFromStumpNorm = isBowlerEnd ? Math.max(0, bnc.ny - farBaseY) : Math.max(0, farBaseY - bnc.ny);
    var lengthTag = distFromStumpNorm < 0.08 ? 'YORKER' : (distFromStumpNorm < 0.19 ? 'FULL LENGTH' : (distFromStumpNorm < 0.34 ? 'GOOD LENGTH' : 'SHORT PITCH'));

    var dx = imp.nx - bnc.nx, dy = imp.ny - bnc.ny;
    var proj = {
        nx: imp.nx + dx * 0.42 + (turnDeg * 0.0018),
        ny: imp.ny + dy * 0.42 + (isBowlerEnd ? -0.008 : 0.016)
    };

    var leftEdge = drsCalib.xPct - drsCalib.wPct / 2;
    var rightEdge = drsCalib.xPct + drsCalib.wPct / 2;
    var topEdge = drsCalib.yPct - drsCalib.hPct / 2;
    var botEdge = drsCalib.yPct + drsCalib.hPct / 2;
    var marginUmps = drsCalib.wPct * 0.14;

    var pitching = (bnc.nx >= leftEdge && bnc.nx <= rightEdge) ? 'IN LINE' : (bnc.nx < leftEdge ? 'OUTSIDE OFF' : 'OUTSIDE LEG');
    var impactStr = (imp.nx >= leftEdge && imp.nx <= rightEdge) ? 'IN LINE' : (imp.nx < leftEdge ? 'OUTSIDE OFF' : 'OUTSIDE LEG');

    var inXCore = (proj.nx >= leftEdge + marginUmps && proj.nx <= rightEdge - marginUmps);
    var inXEdge = (proj.nx >= leftEdge - marginUmps * 0.5 && proj.nx <= rightEdge + marginUmps * 0.5);
    var inYCore = (proj.ny >= topEdge + drsCalib.hPct * 0.08 && proj.ny <= botEdge);
    var inYEdge = (proj.ny >= topEdge - drsCalib.hPct * 0.06 && proj.ny <= botEdge + 0.04);

    var wickets = proj.ny < topEdge - drsCalib.hPct * 0.06 ? 'OVER STUMPS' : (inXCore && inYCore ? 'HITTING' : (inXEdge && inYEdge ? "UMPIRE'S CALL" : 'MISSING'));
    var hasEdge = (snickoPeak > 0.44);

    var decision = 'NOT OUT', cls = '';
    if (hasEdge) { decision = 'NOT OUT (EDGE)'; cls = ''; }
    else if (pitching !== 'OUTSIDE LEG' && impactStr === 'IN LINE' && wickets === 'HITTING') { decision = 'OUT'; cls = 'is-out'; }
    else if (pitching !== 'OUTSIDE LEG' && impactStr === 'IN LINE' && wickets === "UMPIRE'S CALL") { decision = "UMPIRE'S CALL"; cls = 'is-umpires'; }

    return {
        release: rel, bounce: bnc, impact: imp, proj: proj,
        points: allPts || [rel, bnc, imp],
        speedKmh: speedKmh, speedMph: speedMph,
        turnDeg: turnDeg, swingTag: swingTag, lengthTag: lengthTag,
        pitching: pitching, impactStr: impactStr, wickets: wickets,
        hasEdge: hasEdge, snickoPeak: snickoPeak || 0,
        decision: decision, cls: cls
    };
}

/* --- ULTRA-SMOOTH 60 FPS VECTOR OVERLAY LOOP (ZERO CAMERA COPY LAG!) --- */
function drsLoopTick() {
    if (!drsStream || drsMode === 'review') return;
    var canvas = document.getElementById('drsLiveCanvas');
    var video = document.getElementById('drsVideoEl');
    if (canvas) {
        var ctx = canvas.getContext('2d');
        var W = canvas.width, H = canvas.height;
        var nowTs = performance.now();

        // Clear ONLY transparent vector overlay (native <video> plays underneath at hardware 60 FPS!)
        ctx.clearRect(0, 0, W, H);
        drawCustomStumpAndPitchOverlay(ctx, W, H);

        var audioEnergy = sampleUltraEdgeAudio(nowTs);

        // Run lightweight motion detection ONLY when learning BG or armed, throttled to ~30Hz
        if (video && video.readyState >= 2 && drsOffscreenCtx && (drsBgLearnFrames > 0 || drsMode === 'armed') && (nowTs - drsLastDetectTs) >= 32) {
            drsLastDetectTs = nowTs;
            var oW = drsOffscreenCanvas.width, oH = drsOffscreenCanvas.height;
            drsOffscreenCtx.drawImage(video, 0, 0, oW, oH);

            if (drsBgLearnFrames > 0) {
                detectMovingBallInOffscreen(drsOffscreenCtx, oW, oH);
            } else if (drsMode === 'armed') {
                var det = detectMovingBallInOffscreen(drsOffscreenCtx, oW, oH);
                // Fast offscreen canvas clone (0ms main-thread block vs 25ms toDataURL!)
                drsRingBuffer.push({ frameCanvas: cloneOffscreenFrameFast(drsOffscreenCanvas), ts: nowTs, det: det, audio: audioEnergy });
                if (drsRingBuffer.length > 42) drsRingBuffer.shift();

                if (det) {
                    drsTrackedPoints.push(det);
                    if (drsTrackedPoints.length > 36) drsTrackedPoints.shift();
                    drsLastTrackMotionTs = nowTs;
                } else if (drsTrackedPoints.length >= 4 && (nowTs - drsLastTrackMotionTs) > 320) {
                    var firstPt = drsTrackedPoints[0], lastPt = drsTrackedPoints[drsTrackedPoints.length - 1];
                    var travelDist = Math.hypot(lastPt.nx - firstPt.nx, lastPt.ny - firstPt.ny);
                    if (travelDist < 0.14) {
                        drsTrackedPoints = [];
                    } else {
                    var sm = smoothTrackedPoints(drsTrackedPoints);
                    var peakAudio = drsRingBuffer.slice(-16).reduce(function(mx, f) { return Math.max(mx, f.audio || 0); }, 0);
                    var liveRes = computeAdvancedHawkEyePhysics(sm[0], sm[Math.floor(sm.length / 2)], sm[sm.length - 1], sm, peakAudio);

                    drsLiveLastResult = liveRes;
                    drsLiveResultUntil = nowTs + 4200;
                    recordFastestBallIfHigher(liveRes.speedKmh, liveRes.speedMph);

                    var hud = document.getElementById('drsSpeedHud');
                    if (hud) hud.style.display = 'flex';
                    if (document.getElementById('drsSpeedVal')) document.getElementById('drsSpeedVal').textContent = liveRes.speedKmh.toFixed(1) + ' km/h';
                    if (document.getElementById('drsSpeedMph')) document.getElementById('drsSpeedMph').textContent = liveRes.speedMph.toFixed(1) + ' mph • ' + liveRes.swingTag;

                    var vStrip = document.getElementById('drsLiveVerdictStrip');
                    var vTxt = document.getElementById('drsLiveVerdictText');
                    var vDet = document.getElementById('drsLiveVerdictDetail');
                    if (vStrip) { vStrip.style.display = 'flex'; vStrip.className = 'drs-live-verdict-strip ' + liveRes.cls; }
                    if (vTxt) vTxt.textContent = liveRes.decision + ' • ' + liveRes.speedKmh.toFixed(1) + ' km/h';
                    if (vDet) vDet.textContent = liveRes.lengthTag + ' • ' + liveRes.wickets;

                    var autoFreeze = !!(document.getElementById('drsAutoFreezeCb') && document.getElementById('drsAutoFreezeCb').checked);
                    drsTrackedPoints = [];
                    if (autoFreeze) { captureAndAnalyzeDrsBall(); return; }
                    }
                }
            }
        }

        // Draw smooth 60fps live tracking reticle & trail
        if (drsMode === 'armed') {
            if (drsTrackedPoints.length >= 1) {
                var lp = drsTrackedPoints[drsTrackedPoints.length - 1];
                ctx.beginPath(); ctx.arc(lp.nx * W, lp.ny * H, 14, 0, Math.PI * 2);
                ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.beginPath(); ctx.arc(lp.nx * W, lp.ny * H, 5, 0, Math.PI * 2);
                ctx.fillStyle = '#fde68a'; ctx.fill();
            }
            if (drsTrackedPoints.length >= 2) {
                ctx.beginPath();
                drsTrackedPoints.slice(-16).forEach(function(pt, i) {
                    if (i === 0) ctx.moveTo(pt.nx * W, pt.ny * H); else ctx.lineTo(pt.nx * W, pt.ny * H);
                });
                ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.5; ctx.stroke();
            }
            if (drsLiveLastResult && nowTs < drsLiveResultUntil) {
                drawHawkEyeTrajectoryLines(ctx, W, H, drsLiveLastResult);
            }
        }
    }
    drsAnimId = requestAnimationFrame(drsLoopTick);
}

function drawHawkEyeTrajectoryLines(ctx, W, H, res) {
    if (!res) return;
    var rel = res.release, bnc = res.bounce, imp = res.impact, prj = res.proj;
    ctx.beginPath();
    ctx.moveTo(rel.nx * W, rel.ny * H);
    ctx.quadraticCurveTo(((rel.nx + bnc.nx) / 2) * W, (Math.min(rel.ny, bnc.ny) - 0.05) * H, bnc.nx * W, bnc.ny * H);
    ctx.lineTo(imp.nx * W, imp.ny * H);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.stroke();

    var isHit = (res.wickets === 'HITTING');
    ctx.beginPath(); ctx.moveTo(imp.nx * W, imp.ny * H); ctx.lineTo(prj.nx * W, prj.ny * H);
    ctx.strokeStyle = isHit ? '#f43f5e' : '#34d399'; ctx.lineWidth = 4.5;
    ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);

    function drawDot(pt, color, lbl) {
        ctx.beginPath(); ctx.arc(pt.nx * W, pt.ny * H, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = color; ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '900 8.5px Outfit, sans-serif';
        ctx.fillText(lbl, pt.nx * W + 9, pt.ny * H + 3);
    }
    drawDot(rel, '#a78bfa', 'REL');
    drawDot(bnc, '#f5c542', 'PITCH');
    drawDot(imp, '#fb7185', 'IMPACT');
    drawDot(prj, isHit ? '#e11d48' : '#10b981', isHit ? 'HIT!' : 'PROJ');
}

/* --- OFFICIAL INTERNATIONAL TV 3D HAWK-EYE STADIUM RENDERER (ANIMATED!) --- */
function renderVirtual3DHawkEyeCanvas(ctx, W, H, res, prog) {
    var t = (prog === undefined) ? 1 : Math.max(0, Math.min(1, prog));
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#030712');
    sky.addColorStop(0.28, '#0b1830');
    sky.addColorStop(1, '#062012');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // Floodlight Stadium Glow
    var glow = ctx.createRadialGradient(W / 2, H * 0.24, 15, W / 2, H * 0.24, W * 0.65);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.20)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H * 0.5);

    // Lush Broadcast Outfield Grass with mowed stripes
    var grassTop = H * 0.26;
    ctx.fillStyle = '#0e3c23'; ctx.fillRect(0, grassTop, W, H - grassTop);
    for (var s = 0; s < 10; s++) {
        if (s % 2 === 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.03)';
            ctx.fillRect(0, grassTop + s * ((H - grassTop) / 10), W, (H - grassTop) / 10);
        }
    }

    // 3D Perspective Pitch Mat (Bowler's End TV View)
    var farY = H * 0.30, nearY = H * 0.78;
    var farHalf = W * 0.16, nearHalf = W * 0.42;
    ctx.beginPath();
    ctx.moveTo(W / 2 - farHalf, farY); ctx.lineTo(W / 2 + farHalf, farY);
    ctx.lineTo(W / 2 + nearHalf, nearY); ctx.lineTo(W / 2 - nearHalf, nearY);
    ctx.closePath();
    var mat = ctx.createLinearGradient(0, farY, 0, nearY);
    mat.addColorStop(0, '#d0bc8c'); mat.addColorStop(1, '#9c8657');
    ctx.fillStyle = mat; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.stroke();

    // Official ICC Red/Amber Stump-to-Stump Hawk-Eye Mat Corridor
    var corFar = farHalf * 0.42, corNear = nearHalf * 0.42;
    ctx.beginPath();
    ctx.moveTo(W / 2 - corFar, farY); ctx.lineTo(W / 2 + corFar, farY);
    ctx.lineTo(W / 2 + corNear, nearY); ctx.lineTo(W / 2 - corNear, nearY);
    ctx.closePath();
    ctx.fillStyle = 'rgba(225, 29, 72, 0.22)'; ctx.fill();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)'; ctx.lineWidth = 1.4; ctx.stroke();

    // Popping Crease
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(W / 2 - farHalf * 1.15, farY + 26); ctx.lineTo(W / 2 + farHalf * 1.15, farY + 26); ctx.stroke();

    // 3D Far Stumps / Chair Target Plane (Flashes bright red if HITTING at t >= 0.92!)
    var isHit = !!(res && res.wickets === 'HITTING');
    var hitFlash = (isHit && t >= 0.92);
    var stW = corFar * 2, stH = 58;
    ctx.fillStyle = hitFlash ? 'rgba(225, 29, 72, 0.38)' : 'rgba(226, 190, 103, 0.14)';
    ctx.strokeStyle = hitFlash ? '#f43f5e' : '#e2be67';
    ctx.lineWidth = hitFlash ? 3 : 2;
    ctx.fillRect(W / 2 - stW / 2, farY - stH, stW, stH);
    ctx.strokeRect(W / 2 - stW / 2, farY - stH, stW, stH);
    [-stW * 0.34, 0, stW * 0.34].forEach(function(sx) {
        ctx.beginPath(); ctx.moveTo(W / 2 + sx, farY - stH + 3); ctx.lineTo(W / 2 + sx, farY);
        ctx.strokeStyle = hitFlash ? '#fda4af' : '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
    });
    ctx.beginPath(); ctx.moveTo(W / 2 - stW * 0.36, farY - stH + 3); ctx.lineTo(W / 2 + stW * 0.36, farY - stH + 3);
    ctx.strokeStyle = hitFlash ? '#ff1744' : '#f43f5e'; ctx.lineWidth = 3.5; ctx.stroke();

    if (!res) return;
    function mapTo3D(pt, depthFrac) {
        var offsetFromCenter = (pt.nx - drsCalib.xPct) / Math.max(0.08, drsCalib.wPct);
        var y = farY + (nearY - farY) * depthFrac;
        var halfCor = corFar + (corNear - corFar) * depthFrac;
        return { x: W / 2 + offsetFromCenter * (halfCor * 2), y: y };
    }
    var pRel = mapTo3D(res.release, 0.92); pRel.y -= 56;
    var pBnc = mapTo3D(res.bounce, 0.38);
    var pImp = mapTo3D(res.impact, 0.14); pImp.y -= 26;
    var pPrj = mapTo3D(res.proj, 0.0);
    var stumpRelY = (res.proj.ny - (drsCalib.yPct - drsCalib.hPct / 2)) / Math.max(0.08, drsCalib.hPct);
    pPrj.y = farY - stH + Math.max(-20, Math.min(stH + 10, stumpRelY * stH));

    // Animate ball path progressively (0..0.45: Rel->Bounce, 0.45..0.72: Bounce->Impact, 0.72..1.0: Impact->Stumps)
    var p1 = Math.min(1, t / 0.45);
    var p2 = Math.max(0, Math.min(1, (t - 0.45) / 0.27));
    var p3 = Math.max(0, Math.min(1, (t - 0.72) / 0.28));

    function lerp(a, b, f) { return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }; }

    ctx.save();
    ctx.lineCap = 'round';
    // Segment 1: Release -> Bounce
    var cur1 = lerp(pRel, pBnc, p1);
    ctx.beginPath(); ctx.moveTo(pRel.x, pRel.y);
    ctx.quadraticCurveTo((pRel.x + cur1.x) / 2, Math.min(pRel.y, cur1.y) - 20 * p1, cur1.x, cur1.y);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8; ctx.stroke();

    if (p1 >= 0.98) {
        ctx.beginPath(); ctx.ellipse(pBnc.x, pBnc.y, 14, 5.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(245, 197, 66, 0.55)'; ctx.fill();
        ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2; ctx.stroke();
    }

    // Segment 2: Bounce -> Impact
    if (p2 > 0) {
        var cur2 = lerp(pBnc, pImp, p2);
        ctx.beginPath(); ctx.moveTo(pBnc.x, pBnc.y); ctx.lineTo(cur2.x, cur2.y);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8; ctx.stroke();
    }

    // Segment 3: Impact -> Projected Stumps Plane
    if (p3 > 0) {
        var cur3 = lerp(pImp, pPrj, p3);
        ctx.beginPath(); ctx.moveTo(pImp.x, pImp.y); ctx.lineTo(cur3.x, cur3.y);
        ctx.strokeStyle = isHit ? '#f43f5e' : '#34d399';
        ctx.lineWidth = 8; ctx.setLineDash([11, 7]); ctx.stroke(); ctx.setLineDash([]);
    }

    // Animated Leading Ball Sphere
    var headPt = p3 > 0 ? lerp(pImp, pPrj, p3) : (p2 > 0 ? lerp(pBnc, pImp, p2) : cur1);
    ctx.beginPath(); ctx.arc(headPt.x, headPt.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = isHit && p3 > 0 ? '#f43f5e' : '#e2be67'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
}

function replayInternationalDrsSequence() {
    if (!drsAnalysisResult) return;
    clearDrsRevealTimers();
    setDrsRenderView('3d');

    var iccStack = document.getElementById('drsIccTvStack');
    var bigScr = document.getElementById('drsBigScreenDecision');
    if (iccStack) iccStack.style.display = 'block';
    if (bigScr) bigScr.style.display = 'none';

    var r = drsAnalysisResult;
    var rows = [
        { id: 'pitch', val: r.pitching, cls: r.pitching === 'OUTSIDE LEG' ? 'v-green' : 'v-red' },
        { id: 'impact', val: r.impactStr, cls: r.impactStr === 'IN LINE' ? 'v-red' : 'v-green' },
        { id: 'wickets', val: r.wickets, cls: r.wickets === 'HITTING' ? 'v-red' : (r.wickets === "UMPIRE'S CALL" ? 'v-amber' : 'v-green') },
        { id: 'edge', val: r.hasEdge ? 'SPIKE!' : (drsSnickoActive ? 'FLAT LINE' : 'NO EDGE'), cls: r.hasEdge ? 'v-green' : 'v-amber' }
    ];
    rows.forEach(function(item) {
        var rowEl = document.getElementById('drsIccRow_' + item.id);
        var vEl = document.getElementById('drsIccV_' + item.id);
        if (rowEl) rowEl.className = 'drs-icc-row ' + item.cls;
        if (vEl) vEl.textContent = item.val;
    });

    // Smooth 60 FPS 3D Ball-Flight Animation (1.15 seconds)
    var startTs = performance.now();
    drs3dAnimProgress = 0;
    function step3D(now) {
        if (drsRenderView !== '3d' || drsMode !== 'review') return;
        drs3dAnimProgress = Math.min(1, (now - startTs) / 1100);
        var c3 = document.getElementById('drsLiveCanvas');
        if (c3) renderVirtual3DHawkEyeCanvas(c3.getContext('2d'), c3.width, c3.height, drsAnalysisResult, drs3dAnimProgress);
        if (drs3dAnimProgress < 1) {
            drs3dAnimRaf = requestAnimationFrame(step3D);
        }
    }
    drs3dAnimRaf = requestAnimationFrame(step3D);

    // Step-by-step ICC TV Panel Reveals
    rows.forEach(function(item, idx) {
        drsRevealTimers.push(setTimeout(function() {
            var rowEl = document.getElementById('drsIccRow_' + item.id);
            if (rowEl) rowEl.classList.add('revealed');
        }, 320 + idx * 300));
    });

    // Giant Stadium Big-Screen Decision Reveal!
    drsRevealTimers.push(setTimeout(function() {
        if (bigScr) {
            bigScr.className = 'drs-big-screen-card ' + r.cls;
            bigScr.style.display = 'block';
        }
        if (document.getElementById('drsBigScreenText')) document.getElementById('drsBigScreenText').textContent = r.decision;
        if (document.getElementById('drsBigScreenSub')) document.getElementById('drsBigScreenSub').textContent = r.speedKmh.toFixed(1) + ' km/h • ' + r.lengthTag + ' • ' + r.swingTag;
        if (r.decision === 'OUT') playSFX('wicket');
    }, 1580));
}

function toggleDrsAutoTrack() {
    var btn = document.getElementById('drsArmBtn');
    var badge = document.getElementById('drsTrackBadge');
    if (drsMode === 'armed') {
        drsMode = 'calibrate';
        if (btn) btn.textContent = '▶ RESUME LIVE TRACK';
        if (badge) { badge.textContent = '● PAUSED'; badge.className = 'drs-track-badge'; }
    } else {
        drsMode = 'armed';
        drsRingBuffer = []; drsTrackedPoints = []; drsPrevFrameLuma = null;
        if (btn) btn.textContent = '● LIVE TRACK: ON';
        if (badge) { badge.textContent = '● 60FPS LIVE RADAR'; badge.className = 'drs-track-badge armed'; }
        if (!drsAnimId) drsLoopTick();
    }
}

function captureAndAnalyzeDrsBall() {
    drsMode = 'review';
    drsStudioTab = 'review';
    if (drsAnimId) { cancelAnimationFrame(drsAnimId); drsAnimId = null; }
    drsManualPinMode = '';
    updateDrsPinButtonsUI();

    ['setup', 'ai', 'live', 'review'].forEach(function(k) {
        var btn = document.getElementById('drsTabBtn_' + k);
        var pane = document.getElementById('drsPane_' + k);
        if (btn) btn.classList.toggle('active', k === 'review');
        if (pane) pane.style.display = (k === 'review') ? 'block' : 'none';
    });
    if (document.getElementById('drsViewToggleWrap')) document.getElementById('drsViewToggleWrap').style.display = 'flex';
    if (document.getElementById('drsZoomRail')) document.getElementById('drsZoomRail').style.display = 'none';

    if (!drsRingBuffer.length) {
        var video = document.getElementById('drsVideoEl');
        if (video && video.readyState >= 2 && drsOffscreenCtx) {
            drsOffscreenCtx.drawImage(video, 0, 0, drsOffscreenCanvas.width, drsOffscreenCanvas.height);
            drsRingBuffer.push({ frameCanvas: cloneOffscreenFrameFast(drsOffscreenCanvas), ts: performance.now(), det: null, audio: 0 });
        }
    }

    drsReviewFrames = drsRingBuffer.slice();
    var detPts = [];
    drsReviewFrames.forEach(function(fr, idx) {
        if (fr.det) detPts.push({ nx: fr.det.nx, ny: fr.det.ny, ts: fr.ts, frameIdx: idx });
    });

    drsReviewIdx = Math.max(0, drsReviewFrames.length - 1);
    var slider = document.getElementById('drsFrameSlider');
    if (slider) { slider.max = Math.max(0, drsReviewFrames.length - 1); slider.value = drsReviewIdx; }
    if (document.getElementById('drsMatchApplyRow')) document.getElementById('drsMatchApplyRow').style.display = matchActive ? 'grid' : 'none';

    var hasRealTravel = false;
    if (detPts.length >= 4) {
        var dSpan = Math.hypot(detPts[detPts.length - 1].nx - detPts[0].nx, detPts[detPts.length - 1].ny - detPts[0].ny);
        if (dSpan >= 0.14) hasRealTravel = true;
    }

    var nbNotice = document.getElementById('drsNoBallNotice');
    if (!hasRealTravel) {
        // NO FAKE GHOST BALL! Wait for a real delivery or manual pin placement on CAM
        drsAnalysisResult = null;
        clearDrsRevealTimers();
        if (document.getElementById('drsIccTvStack')) document.getElementById('drsIccTvStack').style.display = 'none';
        if (document.getElementById('drsBigScreenDecision')) document.getElementById('drsBigScreenDecision').style.display = 'none';
        if (document.getElementById('drsSpeedHud')) document.getElementById('drsSpeedHud').style.display = 'none';
        if (nbNotice) nbNotice.style.display = 'block';
        var badge0 = document.getElementById('drsTrackBadge');
        if (badge0) { badge0.textContent = '● NO BALL TRACKED'; badge0.className = 'drs-track-badge'; }
        var sub0 = document.getElementById('drsStatusSub');
        if (sub0) sub0.textContent = 'Bowl a ball in LIVE tab, or tap 📷 CAM to pin manually';
        setDrsRenderView('3d');
        renderReviewSnickoWaveform();
        return;
    }

    if (nbNotice) nbNotice.style.display = 'none';
    var sm = smoothTrackedPoints(detPts);
    var relPt = sm[0], impPt = sm[sm.length - 1], bncPt = sm[Math.floor(sm.length / 2)];
    var peakAudio = drsReviewFrames.reduce(function(mx, fr) { return Math.max(mx, fr.audio || 0); }, 0);
    drsAnalysisResult = computeAdvancedHawkEyePhysics(relPt, bncPt, impPt, detPts, peakAudio);
    recordFastestBallIfHigher(drsAnalysisResult.speedKmh, drsAnalysisResult.speedMph);

    var hud = document.getElementById('drsSpeedHud');
    if (hud) hud.style.display = 'flex';
    if (document.getElementById('drsSpeedVal')) document.getElementById('drsSpeedVal').textContent = drsAnalysisResult.speedKmh.toFixed(1) + ' km/h';
    if (document.getElementById('drsSpeedMph')) document.getElementById('drsSpeedMph').textContent = drsAnalysisResult.speedMph.toFixed(1) + ' mph • ' + drsCalib.pitchFeet + 'ft';

    var badge = document.getElementById('drsTrackBadge');
    if (badge) { badge.textContent = '● DRS TV REVIEW'; badge.className = 'drs-track-badge review'; }
    var sub = document.getElementById('drsStatusSub');
    if (sub) sub.textContent = 'Ball Tracked! Switch to 📷 CAM anytime to scrub or refine pins';

    renderReviewSnickoWaveform();
    replayInternationalDrsSequence();
}

function recomputeDrsPhysicsFromPins() {
    if (!drsAnalysisResult) return;
    drsAnalysisResult = computeAdvancedHawkEyePhysics(
        drsAnalysisResult.release, drsAnalysisResult.bounce, drsAnalysisResult.impact,
        drsAnalysisResult.points, drsAnalysisResult.snickoPeak
    );
    recordFastestBallIfHigher(drsAnalysisResult.speedKmh, drsAnalysisResult.speedMph);
    if (document.getElementById('drsSpeedVal')) document.getElementById('drsSpeedVal').textContent = drsAnalysisResult.speedKmh.toFixed(1) + ' km/h';
    if (document.getElementById('drsSpeedMph')) document.getElementById('drsSpeedMph').textContent = drsAnalysisResult.speedMph.toFixed(1) + ' mph • ' + drsCalib.pitchFeet + 'ft';
    replayInternationalDrsSequence();
}

function renderReviewSnickoWaveform() {
    var c = document.getElementById('drsReviewSnickoCanvas');
    var pill = document.getElementById('drsSnickoVerdictPill');
    if (!c) return;
    var ctx = c.getContext('2d'), W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();

    var samples = drsReviewFrames.map(function(f) { return f.audio || 0; });
    var peak = samples.reduce(function(m, v) { return Math.max(m, v); }, 0);
    if (pill) {
        if (!drsSnickoActive && peak === 0) { pill.textContent = 'MIC OFF'; pill.style.color = 'var(--muted)'; }
        else if (peak > 0.44) { pill.textContent = 'SPIKE DETECTED!'; pill.style.color = '#fb7185'; }
        else { pill.textContent = 'FLAT LINE • NO EDGE'; pill.style.color = '#34d399'; }
    }
    if (samples.length < 2) return;
    ctx.beginPath();
    samples.forEach(function(e, idx) {
        var x = (idx / (samples.length - 1)) * W;
        var amp = Math.max(1.2, e * (H * 0.44)) * (idx % 2 === 0 ? 1 : -1);
        if (idx === 0) ctx.moveTo(x, H / 2 + amp); else ctx.lineTo(x, H / 2 + amp);
    });
    ctx.strokeStyle = peak > 0.44 ? '#f43f5e' : '#34d399';
    ctx.lineWidth = 2; ctx.stroke();
    var px = (drsReviewIdx / Math.max(1, samples.length - 1)) * W;
    ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
}

function renderDrsReviewFrame() {
    var canvas = document.getElementById('drsLiveCanvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    var cntEl = document.getElementById('drsFrameCounter');
    if (cntEl) cntEl.textContent = 'FRAME ' + (drsReviewIdx + 1) + ' / ' + Math.max(1, drsReviewFrames.length);

    if (drsRenderView === '3d') {
        renderVirtual3DHawkEyeCanvas(ctx, W, H, drsAnalysisResult, drs3dAnimProgress);
        return;
    }

    var fr = drsReviewFrames[drsReviewIdx];
    ctx.clearRect(0, 0, W, H);
    if (fr && fr.frameCanvas) {
        ctx.drawImage(fr.frameCanvas, 0, 0, W, H);
    }
    // If no captured frame exists, native live <video> stays visible underneath transparent canvas!
    drawCustomStumpAndPitchOverlay(ctx, W, H);
    if (drsAnalysisResult) drawHawkEyeTrajectoryLines(ctx, W, H, drsAnalysisResult);
}

function scrubDrsReviewFrame(val) {
    stopDrsSloMoPlayback();
    if (drsRenderView === '3d') setDrsRenderView('camera');
    drsReviewIdx = Math.max(0, Math.min(drsReviewFrames.length - 1, parseInt(val, 10) || 0));
    renderDrsReviewFrame();
}

function stepDrsReviewFrame(delta) {
    stopDrsSloMoPlayback();
    if (drsRenderView === '3d') setDrsRenderView('camera');
    drsReviewIdx = Math.max(0, Math.min(drsReviewFrames.length - 1, drsReviewIdx + delta));
    var sl = document.getElementById('drsFrameSlider');
    if (sl) sl.value = drsReviewIdx;
    renderDrsReviewFrame();
}

function stopDrsSloMoPlayback() {
    if (drsSloMoTimer) { clearInterval(drsSloMoTimer); drsSloMoTimer = null; }
    var btn = document.getElementById('drsPlaySloMoBtn');
    if (btn) btn.textContent = '▶ SLO-MO';
}

function toggleDrsSloMoPlayback() {
    if (drsSloMoTimer) { stopDrsSloMoPlayback(); return; }
    if (drsReviewFrames.length < 2) return;
    if (drsRenderView === '3d') setDrsRenderView('camera');
    var btn = document.getElementById('drsPlaySloMoBtn');
    if (btn) btn.textContent = '⏸ PAUSE';
    drsReviewIdx = 0;
    drsSloMoTimer = setInterval(function() {
        drsReviewIdx = (drsReviewIdx + 1) % drsReviewFrames.length;
        var sl = document.getElementById('drsFrameSlider');
        if (sl) sl.value = drsReviewIdx;
        renderDrsReviewFrame();
    }, 120);
}

function setDrsManualPinMode(pinType) {
    if (drsRenderView === '3d') setDrsRenderView('camera');
    var bigScr = document.getElementById('drsBigScreenDecision');
    if (bigScr) bigScr.style.display = 'none';
    var nbN = document.getElementById('drsNoBallNotice'); if (nbN) nbN.style.display = 'none';
    drsManualPinMode = (drsManualPinMode === pinType) ? '' : pinType;
    updateDrsPinButtonsUI();
    if (drsManualPinMode) showToast('👆 Tap on camera frame to pin ' + drsManualPinMode.toUpperCase());
}

function updateDrsPinButtonsUI() {
    ['release', 'bounce', 'impact'].forEach(function(k) {
        var b = document.getElementById('drsPinBtn_' + k);
        if (b) b.classList.toggle('active', drsManualPinMode === k);
    });
}

function applyManualDrsPin(pinType, nx, ny) {
    var curFr = drsReviewFrames[drsReviewIdx];
    var ts = curFr ? curFr.ts : performance.now();
    if (!drsAnalysisResult) {
        var isBwl = (drsCalib.perspective !== 'batter');
        drsAnalysisResult = {
            release: { nx: drsCalib.xPct, ny: isBwl ? 0.78 : 0.20, ts: ts - 360, frameIdx: 0 },
            bounce: { nx: drsCalib.xPct, ny: isBwl ? Math.min(0.70, drsCalib.yPct + drsCalib.hPct) : Math.min(0.80, drsCalib.yPct + 0.12), ts: ts - 160, frameIdx: Math.floor(drsReviewIdx / 2) },
            impact: { nx: drsCalib.xPct, ny: drsCalib.yPct, ts: ts, frameIdx: drsReviewIdx },
            points: [], snickoPeak: 0
        };
    }
    var nbNotice = document.getElementById('drsNoBallNotice');
    if (nbNotice) nbNotice.style.display = 'none';
    drsAnalysisResult[pinType] = { nx: nx, ny: ny, ts: ts, frameIdx: drsReviewIdx };
    drsManualPinMode = '';
    updateDrsPinButtonsUI();
    recomputeDrsPhysicsFromPins();
    showToast('✓ ' + pinType.toUpperCase() + ' pinned & recalculated!');
}

function resetDrsToLiveCamera() {
    clearDrsRevealTimers();
    drsRingBuffer = [];
    drsTrackedPoints = [];
    drsAnalysisResult = null;
    drsLiveLastResult = null;
    drsLiveResultUntil = 0;
    if (document.getElementById('drsSpeedHud')) document.getElementById('drsSpeedHud').style.display = 'none';
    if (document.getElementById('drsLiveVerdictStrip')) document.getElementById('drsLiveVerdictStrip').style.display = 'none';
    setDrsStudioTab('live');
}

function applyDrsVerdictToMatch(verdict) {
    var spdTxt = (drsAnalysisResult && drsAnalysisResult.speedKmh) ? (' (' + drsAnalysisResult.speedKmh.toFixed(1) + ' km/h)') : '';
    var side = getActiveDrsReviewSide();
    if (verdict === 'notout' && drsAnalysisResult && drsAnalysisResult.wickets === 'MISSING' && drsReviewsRemaining[side] > 0) {
        drsReviewsRemaining[side] = Math.max(0, drsReviewsRemaining[side] - 1);
    }
    updateDrsQuotaAndFastestUI();
    closeHawkEyeDrsModal();
    if (!matchActive) return;
    if (verdict === 'out') {
        confirmWicket('LBW');
        showToast('☝️ DRS DECISION: OUT (LBW)' + spdTxt);
    } else {
        score(0);
        showToast('✋ DRS DECISION: NOT OUT' + spdTxt);
    }
}

window.addEventListener('resize', function() { if (drsStream) syncDrsCanvasResolution(); });

window.addEventListener('DOMContentLoaded', function() {
    loadPersistentData();
    setAppTheme(settings.appTheme || 'oled');
    ['voice', 'sfx', 'autoSave'].forEach(function(k) {
        var el = document.getElementById(k + 'Toggle');
        if (el) el.classList.toggle('on', !!settings[k]);
    });
    renderThemeChips('themeSelector', selectedTheme, 'selectTheme');
    updateAuthUI();
    refreshHomeUI();
    startCricClashAdminMonitor();
    startGlobalAnnouncementListener();
    startSystemMaintenanceAndUpdateListeners();
    initAutoUpdateManager();
    var roomParam = new URLSearchParams(window.location.search).get('room');
    if (roomParam) {
        openFullSpectatorScreen(roomParam, true);
    } else {
        checkAndRestoreInterruptedMatch();
    }
});
