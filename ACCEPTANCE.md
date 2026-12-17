# Acceptance criteria: Tiny Town Drive

Every line carries an id. The id is what the test suite reports, so a criterion with no
passing check is a gate failure, not a line someone forgot to read.
A build is only good when every line holds at 390x844 and at 1280x800.

## Load and start
- [ ] TTD-01 The page loads and the start card offers Play, Story mode, Free roam, Car picker, Save game, Settings.
- [ ] TTD-02 Play starts the game and the world is drawn.
- [ ] TTD-03 No page error is raised at any point in the run.
- [ ] TTD-04 The game runs at 390x844 and at 1280x800 without a layout change to the controls.

## Driving
- [ ] TTD-05 Holding GO accelerates the car by touch, and the speed readout rises above 0.
- [ ] TTD-06 STOP brakes the car at any speed by touch, and it reaches a stop.
- [ ] TTD-07 STOP pressed while already stopped does nothing and raises no error.
- [ ] TTD-08 A drag on the left half of the stage steers the car.

## Phone
- [ ] TTD-09 The phone opens from the toolbar by touch.
- [ ] TTD-10 The back control inside the phone returns to the app grid.
- [ ] TTD-11 The X closes the phone.
- [ ] TTD-12 Every app opens: Jobs, Map, Shop, Paint, Style, Goals, Calls, Games, Homes, Story.
- [ ] TTD-13 Homes shows one card per house, drawn art only, no photographs.

## Homes screen
- [ ] TTD-14 The panel stays inside the stage and the list scrolls with a visible fade.

## Toolbar
- [ ] TTD-15 The toolbar opens by touch.
- [ ] TTD-16 The list ends above the drive pads: no row sits under GO, STOP or the joystick.
- [ ] TTD-17 Every visible row answers a hit test at its centre.

## Exit
- [ ] TTD-18 Exit exists in full-page play.
- [ ] TTD-19 Exit is visible without scrolling the toolbar.
- [ ] TTD-20 Exit answers the hit test at its centre, not the Drive pad.
- [ ] TTD-21 Exit returns to the card view of the same page and never to another site.

## Content and honesty
- [ ] TTD-22 The air chip reads a fixed value and says it is made up for the game.
- [ ] TTD-23 No network request leaves the page for weather, maps or images.
- [ ] TTD-24 No real place name, street name, institution or latitude/longitude appears in the source or the bundle.
- [ ] TTD-25 The save is local and there is no save-to-server control.

## Layout
- [ ] TTD-26 At 390x844 nothing is clipped, nothing overlaps, every control is inside the stage.
- [ ] TTD-27 At 1280x800 the stage fills the card and the landmark label is a caption, not a headline.
