// Light / Dark / Auto theme pick, shared across yatintaluja.com surfaces.
// Constant design (Operator Notebook, design-tokens v1.0.0): same control,
// same variable names, same dark palette on every site. The inline script in
// index.html applies the stored choice before first paint, so there is no
// flash; this component keeps it in step afterwards. Auto follows
// prefers-color-scheme live. Only page chrome, menus and HUD are themed:
// the game canvas and its scene lighting are never touched.
import React, { useEffect, useState } from 'react';

export type ThemePref = 'light' | 'dark' | 'auto';

const DARK_THEME_COLOR = '#12160f';
const EVENT = 'operator-theme-change';

function storedPref(key: string): ThemePref {
    try {
        const p = window.localStorage.getItem(key);
        if (p === 'light' || p === 'dark' || p === 'auto') return p;
    } catch { /* storage blocked: fall through to auto */ }
    return 'auto';
}

export function applyTheme(pref: ThemePref, lightThemeColor: string) {
    const dark = pref === 'dark'
        || (pref === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const root = document.documentElement;
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    root.setAttribute('data-theme-pref', pref);
    root.style.colorScheme = dark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? DARK_THEME_COLOR : lightThemeColor);
}

export function ThemePick({ storageKey, lightThemeColor }: { storageKey: string; lightThemeColor: string }) {
    const [pref, setPref] = useState<ThemePref>(() => {
        const p = document.documentElement.getAttribute('data-theme-pref');
        return p === 'light' || p === 'dark' || p === 'auto' ? p : storedPref(storageKey);
    });

    useEffect(() => {
        applyTheme(pref, lightThemeColor);
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const onMedia = () => { if (pref === 'auto') applyTheme('auto', lightThemeColor); };
        const onSync = (e: Event) => {
            const next = (e as CustomEvent<ThemePref>).detail;
            if (next && next !== pref) setPref(next);
        };
        media.addEventListener?.('change', onMedia);
        window.addEventListener(EVENT, onSync);
        return () => {
            media.removeEventListener?.('change', onMedia);
            window.removeEventListener(EVENT, onSync);
        };
    }, [pref, lightThemeColor]);

    const pick = (next: ThemePref) => {
        try { window.localStorage.setItem(storageKey, next); } catch { /* keep for this visit */ }
        setPref(next);
        window.dispatchEvent(new CustomEvent<ThemePref>(EVENT, { detail: next }));
    };

    return (
        <div className="themepick-row">
            <span className="themepick" role="group" aria-label="Colour theme">
                {(['light', 'dark', 'auto'] as ThemePref[]).map(p => (
                    <button
                        key={p}
                        type="button"
                        data-theme-pref={p}
                        aria-pressed={pref === p}
                        onClick={() => pick(p)}
                    >
                        {p === 'light' ? 'Light' : p === 'dark' ? 'Dark' : 'Auto'}
                    </button>
                ))}
            </span>
        </div>
    );
}
