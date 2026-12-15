import { lang, setLang } from './i18n.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Language: French by default, ?lang=en or the last choice ---------- */

const store = {
    get() { try { return localStorage.getItem('lang'); } catch { return null; } },
    set(value) { try { localStorage.setItem('lang', value); } catch { /* private mode */ } },
};

function applyLang(next) {
    setLang(next);
    $$('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    showNumbers();
    showWord();
    $('.toast').textContent = '';
    onScroll();
    dispatchEvent(new Event('layout'));
}

$('.lang').addEventListener('click', (e) => {
    const next = e.target.closest('button')?.dataset.lang;
    if (!next) return;
    store.set(next);
    const url = new URL(location.href);
    if (next === 'en') url.searchParams.set('lang', 'en');
    else url.searchParams.delete('lang');
    history.replaceState(null, '', url);
    applyLang(next);
});

/* ---------- Age and years of experience ---------- */

function monthsSince(year, month, day = 1) {
    const now = new Date();
    return (now.getFullYear() - year) * 12 + now.getMonth() + 1 - month - (now.getDate() < day ? 1 : 0);
}

function showNumbers() {
    $('#years').textContent = Math.floor(monthsSince(2018, 9) / 12);
}

/* ---------- Menu on small screens ---------- */

const menu = $('.menu');
function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    $('.top').classList.toggle('open', open);
}
menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
$('#nav').addEventListener('click', (e) => { if (e.target.closest('a')) toggleMenu(false); });
addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('.top').classList.contains('open')) { toggleMenu(false); menu.focus(); }
});
document.addEventListener('click', (e) => { if (!e.target.closest('.top')) toggleMenu(false); });

/* ---------- The two race lanes fill up as they cross the screen ---------- */

const race = $('.race');
const resume = { fr: 'Antoine Delia - CV', en: 'Antoine Delia - Resume' };
let queued = false;
function onScroll() {
    queued = false;
    // The two lanes fill one after the other while the race crosses the screen
    const box = race.getBoundingClientRect();
    const seen = (innerHeight * 0.95 - box.top) / (innerHeight * 0.6);
    race.style.setProperty('--p', calm.matches ? 2 : Math.min(2, Math.max(0, seen * 2)).toFixed(3));
}
const queueScroll = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queueScroll, { passive: true });
addEventListener('resize', queueScroll);

const runner = '<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="36" cy="9" r="6" fill="currentColor" stroke="none"/><path d="M33 20L27 35"/><path class="arm a" d="M33 21L41 29L49 25"/><path class="arm b" d="M33 21L22 24L17 32"/><path class="leg a" d="M27 35L38 42L34 55"/><path class="leg b" d="M27 35L22 46L9 47"/></svg>';
$$('.lane i').forEach((i) => { i.innerHTML = runner; });

/* ---------- The bench, and who visits it ---------- */

const lines = {
    bench: { fr: 'Progression sauvegardée.', en: 'Progress saved.' },
    needle: { fr: 'SHAW !', en: 'SHAW!' },
};
let clearToast;
function wake(egg) {
    const toast = $('.toast');
    toast.textContent = lines[egg.dataset.egg][lang];
    egg.classList.remove('hit');
    egg.getBoundingClientRect(); // restarts the animation
    egg.classList.add('hit');
    clearTimeout(clearToast);
    clearToast = setTimeout(() => { toast.textContent = ''; }, 4000);
}
$$('.egg').forEach((egg) => {
    egg.addEventListener('click', () => wake(egg));
    egg.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wake(egg); }
    });
});

/* ---------- Four words of Japanese ---------- */

const words = [
    { word: '雲', kana: 'くも', romaji: 'kumo', fr: 'nuage', en: 'cloud' },
    { word: '走', kana: 'はしる', romaji: 'hashiru', fr: 'courir', en: 'to run' },
    { word: '遊', kana: 'あそぶ', romaji: 'asobu', fr: 'jouer', en: 'to play' },
    { word: '学', kana: 'まなぶ', romaji: 'manabu', fr: 'apprendre', en: 'to learn' },
];
let current = 0;
function showWord() {
    const { word, kana, romaji, ...meaning } = words[current];
    $('#glyph').textContent = word;
    $('#reading').textContent = kana;
    $('#romaji').textContent = romaji;
    $('#meaning').textContent = meaning[lang];
    $$('.words button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === current)));
}
words.forEach(({ word }, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = word;
    button.addEventListener('click', () => {
        current = i;
        showWord();
        if (!calm.matches) $('#glyph').animate([{ transform: 'scale(.7)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,1.6,.4,1)' });
    });
    $('.words').append(button);
});

/* ---------- Skills pop in one by one ---------- */

const skills = $('.skills ul');
if ('IntersectionObserver' in window && !calm.matches) {
    skills.classList.add('reveal');
    const watch = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        skills.classList.add('shown');
        watch.disconnect();
    }, { threshold: 0.2 });
    watch.observe(skills);
}

/* ---------- The résumé is this page, printed (see the end of site.css) ---------- */

$$('[data-print]').forEach((button) => button.addEventListener('click', () => print()));
// The browser names the PDF after the title
let pageTitle;
addEventListener('beforeprint', () => { pageTitle = document.title; document.title = resume[lang]; });
addEventListener('afterprint', () => { document.title = pageTitle; });

/* ---------- Start ---------- */

const asked = new URLSearchParams(location.search).get('lang');
applyLang(asked ?? store.get() ?? 'fr');

// The 3D sky comes last. Without WebGL the page keeps its plain CSS sky.
const startSky = () => import('./scene.js')
    .then(({ start }) => start($('#sky'), calm))
    .catch((error) => console.warn('3D sky unavailable:', error));
if (document.readyState === 'complete') startSky();
else addEventListener('load', startSky, { once: true });
