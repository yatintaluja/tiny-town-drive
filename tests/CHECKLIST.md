# Checklist v7 (desktop headless Chrome via cloud browser; NOTHING tested on a real iPhone)
PASS = seen working in screenshot or measurement. UNVERIFIED = coded, not seen. NOT BUILT = absent.
PASS: loads at 428x926 and 926x428 (Full page); round dial; joystick ring; 48px+ toolbar; AQI chip (live Open-Meteo, 214); plane flight with ALT; auto rickshaw model; radio stream plays (desktop, real click); car picker; take car.
UNVERIFIED: audio/SFX audible; radio in embedded view and on iPhone; Indian clothes on NPCs/player; 0.62 pedestrian scale; stunts; Auto-drive button; taxi/rickshaw fare jobs and tip; top-down and far camera; weather overlays beyond fog/haze; Save code round trip (built v6).
v8: toolbar collapsed behind a ⋯ button in all orientations; Auto drive verified moving; joystick and GO no longer overwrite each other (two simulated touches verified: heading changed with GO held).
NOT BUILT: bridges/flyovers/underpasses (Overpass unreachable); runway from OSM (stylised strip at OSM aerodrome point); boat/river; ride-booking app; 3D tilted map; camera collision; Indian houses with walls; cows, dogs, dhaba, tractors; Hindi/Punjabi shop signs; realism level; shadows; perf work.
TESTS: tests/smoke.js is a first draft. It was run once and stopped at its first step (selector guess wrong). NOT a working suite yet.
