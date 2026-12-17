// The page chrome and local-state helpers this game needs, written for this repo.
// It replaces the private component library the UI was originally written against,
// so the project builds from a clean clone with nothing but React and Vite.
//
// Exports: FileRouter, useRoute, FileCard, Header, Group, NumberedList, Closing,
// useLocalState, plus the small buttons used by the sibling Blocky World build.
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useId,
    useState,
    type ReactNode,
} from 'react';
import './host.css';

/* ------------------------------------------------------------------ routing */

const RouteContext = createContext<string>('/');

function readRoute(): string {
    try {
        return decodeURIComponent(window.location.hash.replace(/^#/, '')) || '/';
    } catch {
        return '/';
    }
}

/** Keeps the current in-page route (the part after #) available to the app. */
export function FileRouter({ children }: { children: ReactNode }) {
    const [route, setRoute] = useState<string>(readRoute);
    useEffect(() => {
        const onHash = () => setRoute(readRoute());
        window.addEventListener('hashchange', onHash);
        return () => window.removeEventListener('hashchange', onHash);
    }, []);
    return <RouteContext.Provider value={route}>{children}</RouteContext.Provider>;
}

export function useRoute(): string {
    return useContext(RouteContext);
}

/* ------------------------------------------------------------------ layout */

export function FileCard({ children }: { children: ReactNode }) {
    return <main className="file-card">{children}</main>;
}

export function Header({ title, fact, intro }: { title: string; fact?: string; intro?: string }) {
    return (
        <header className="file-header">
            <h1 className="file-title">{title}</h1>
            {fact ? <p className="file-fact">{fact}</p> : null}
            {intro ? <p className="file-intro">{intro}</p> : null}
        </header>
    );
}

export function Group({ label, heading, children }: { label: string; heading?: boolean; children: ReactNode }) {
    const id = useId();
    if (!heading) {
        return (
            <section className="file-group">
                <div className="file-group-label">{label}</div>
                {children}
            </section>
        );
    }
    return (
        <section className="file-group" aria-labelledby={id}>
            <h2 className="file-group-heading" id={id}>{label}</h2>
            {children}
        </section>
    );
}

export function NumberedList({ items }: { items: ReactNode[] }) {
    return (
        <ol className="file-steps">
            {items.map((item, i) => (
                <li key={i}>
                    <span className="file-step-n" aria-hidden>{i + 1}</span>
                    <span>{item}</span>
                </li>
            ))}
        </ol>
    );
}

export function Closing({ children }: { children: ReactNode }) {
    return <footer className="file-closing">{children}</footer>;
}

/* ------------------------------------------------------------------ buttons */

export function FileButton(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'quiet' | 'loud' }) {
    const { tone = 'quiet', className = '', ...rest } = props;
    return <button type="button" {...rest} className={`file-button file-button-${tone} ${className}`.trim()} />;
}

export function CloseButton({ label = 'Close', ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label?: string }) {
    return (
        <button type="button" aria-label={label} {...rest} className={`file-close ${rest.className || ''}`.trim()}>
            <span aria-hidden>&times;</span>
        </button>
    );
}

export function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
    const [said, setSaid] = useState('');
    const copy = async () => {
        let ok = false;
        try {
            await navigator.clipboard.writeText(value);
            ok = true;
        } catch {
            /* clipboard blocked: the user can select the text instead */
        }
        setSaid(ok ? 'Copied' : 'Press and hold to copy');
        setTimeout(() => setSaid(''), 2500);
    };
    return (
        <span className="file-copy">
            <FileButton onClick={copy}>{label}</FileButton>
            {said ? <span className="file-copy-said" role="status">{said}</span> : null}
        </span>
    );
}

/* -------------------------------------------------------------- local state */

export type LocalState<T> = [T, (next: T | ((prev: T) => T)) => void, { ready: boolean }];

/**
 * A value kept in localStorage under `key`, read once on mount. Storage can be
 * blocked (private windows, some in-app browsers), so every access is guarded:
 * if it fails the value still lives in React state for this visit.
 */
export function useLocalState<T>(key: string, initial: T): LocalState<T> {
    const [value, setValue] = useState<T>(initial);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(key);
            if (raw != null) setValue(JSON.parse(raw) as T);
        } catch {
            /* storage unavailable or holds junk: start from the default */
        }
        setReady(true);
    }, [key]);

    const set = useCallback(
        (next: T | ((prev: T) => T)) => {
            setValue(prev => {
                const out = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
                try {
                    window.localStorage.setItem(key, JSON.stringify(out));
                } catch {
                    /* storage unavailable: keep it in memory for this visit */
                }
                return out;
            });
        },
        [key],
    );

    return [value, set, { ready }];
}
