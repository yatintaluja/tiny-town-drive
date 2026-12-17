import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from './host';
import { App } from './App';
import './style.css';


// On a short screen (a 720p laptop, a phone in portrait) the title, tagline and description
// above the game push the frame below the fold. The page sizes its frame to the content, so
// viewport units inside the game measure the frame, not the screen; the honest signals are the
// device screen height and the height the page actually ends up needing. Latch it once: hiding
// the description shortens the page, and re-measuring would flip the flag back and forth.
let shortLatched = false;
const markShort = () => {
    if (shortLatched) return;
    const h = (window.screen && window.screen.height) || window.innerHeight;
    const needed = document.documentElement.scrollHeight;
    if (h < 1000 || needed > h - 60) {
        shortLatched = true;
        document.documentElement.dataset.short = '1';
    } else {
        document.documentElement.dataset.short = '0';
    }
};
markShort();
window.addEventListener('resize', markShort);
window.addEventListener('load', markShort);
setTimeout(markShort, 400);
setTimeout(markShort, 1500);

createRoot(document.getElementById('root')!).render(<FileRouter><App /></FileRouter>);

