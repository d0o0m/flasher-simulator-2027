# Flasher Simulator 2027

A browser game about reading a flasher sonar while ice fishing. Pick a spot on a lake map, drill a hole, watch the dial, and set the hook when a fish bites.

The goal: keep up to five fish in ten minutes, score them by size and variety, and beat your high score. A guided tutorial, with no clock, is under How to play.

## Play it from GitHub Pages

1. In this repository, open **Settings > Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, then your main branch and the `/ (root)` folder.
3. Save. GitHub shows the link to share after a minute or so.

There is nothing to build or install. The page loads three.js from jsDelivr and its fonts from Google Fonts, so it needs an internet connection.

## Run it on your computer

Run `python3 -m http.server` in this folder and open http://localhost:8000. Opening `index.html` directly will not work, because browsers block modules loaded from a file.

## Good to know

- Catches, settings, the current trip and the high score are saved in the player's own browser.
- The phone buzzes only for nibbles, bites and the fight. On iPhone the player's thumb has to be on the rod grip.
- Modeled on the controls of the Humminbird ICE-55. Not made by or affiliated with Humminbird.
- The lakes are made up, and fish behavior is simplified for play.
