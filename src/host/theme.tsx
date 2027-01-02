// Light / Dark / Auto theme toggle, identical on every yatintaluja.com surface.
// Operator Notebook theme v1.1.0 (design-tokens, THEME-SPEC-2026-12-31):
// same markup, variables and dark palette everywhere. The inline script in
// index.html applies the stored choice before first paint, so there is no
// flash; this component keeps it in step afterwards. Auto follows
// prefers-color-scheme live. Choice persists in a cookie on
// .yatintaluja.com (host-only off-domain) plus localStorage "theme".
// Only page chrome, menus and HUD are themed: the game canvas and its scene
// lighting are never touched.
import React, { useEffect, useState } from 'react';

export type ThemeChoice = 'light' | 'dark' | 'auto';

const EVENT = 'operator-theme-change';

function storedChoice(): ThemeChoice {
    try {
        const m = document.cookie.match(/(?:^|; )theme=(light|dark|auto)(?:;|$)/);
        if (m) return m[1] as ThemeChoice;
        const p = window.localStorage.getItem('theme');
        if (p === 'light' || p === 'dark' || p === 'auto') return p;
    } catch { /* storage blocked: fall through to auto */ }
    return 'auto';
}

export function applyTheme(choice: ThemeChoice) {
    const dark = choice === 'dark'
        || (choice === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const root = document.documentElement;
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    root.setAttribute('data-theme-choice', choice);
    root.style.colorScheme = dark ? 'dark' : 'light';
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'theme-color');
        document.head.appendChild(meta);
    }
    meta.setAttribute('content', dark ? '#060F0E' : '#F6F1E7');
}

function persist(choice: ThemeChoice) {
    try {
        const domain = /(^|\.)yatintaluja\.com$/.test(window.location.hostname)
            ? '; domain=.yatintaluja.com' : '';
        document.cookie = `theme=${choice}; path=/; max-age=31536000; SameSite=Lax${domain}`;
    } catch { /* cookie blocked: localStorage below still applies */ }
    try { window.localStorage.setItem('theme', choice); } catch { /* keep for this visit */ }
}

export function ThemeToggle() {
    const [choice, setChoice] = useState<ThemeChoice>(() => {
        const c = document.documentElement.getAttribute('data-theme-choice');
        return c === 'light' || c === 'dark' || c === 'auto' ? c : storedChoice();
    });

    useEffect(() => {
        applyTheme(choice);
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const onMedia = () => { if (choice === 'auto') applyTheme('auto'); };
        const onSync = (e: Event) => {
            const next = (e as CustomEvent<ThemeChoice>).detail;
            if (next && next !== choice) setChoice(next);
        };
        media.addEventListener?.('change', onMedia);
        window.addEventListener(EVENT, onSync);
        return () => {
            media.removeEventListener?.('change', onMedia);
            window.removeEventListener(EVENT, onSync);
        };
    }, [choice]);

    const pick = (next: ThemeChoice) => {
        persist(next);
        setChoice(next);
        window.dispatchEvent(new CustomEvent<ThemeChoice>(EVENT, { detail: next }));
    };

    return (
        <div className="theme-toggle-row">
            <div className="theme-toggle" role="group" aria-label="Colour theme">
                {(['light', 'dark', 'auto'] as ThemeChoice[]).map(c => (
                    <button
                        key={c}
                        type="button"
                        data-theme-choice={c}
                        aria-pressed={choice === c}
                        onClick={() => pick(c)}
                    >
                        {c === 'light' ? 'Light' : c === 'dark' ? 'Dark' : 'Auto'}
                    </button>
                ))}
            </div>
        </div>
    );
}
