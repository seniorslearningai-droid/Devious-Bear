# Devious Bear

A cozy sneaking game in one web page. You are a bear whose spaceship crashed on the alien planet Zibbo. Grab snacks from alien picnics without getting caught by Zap-bots, sell them to your friends, buy alien gadgets and find three ship parts.

## Play

Play it online at https://seniorslearningai-droid.github.io/Devious-Bear/ or double-click `index.html`. Nothing to install. Your game saves itself in the browser.

New players can start with a short tutorial or skip it. You can replay the tutorial any time from the Menu.

Keys: WASD or arrows to walk, Shift to sneak, E to grab, talk or fish, Q for the disguise, Space for the cloak. On a phone or tablet, use the on-screen stick and buttons.

## Friends

- **Mossa** (snail, at the crash site): tells you what to do next.
- **Zip** (three-eyed space otter, Friend Hollow): sells gadgets.
- **Glorp** (jelly, Friend Hollow): buys snacks, fish and crystals.
- **Tik** (repair robot, at your ship): installs ship parts.

## Changing the game

`index.html` is built from the pieces in `src/`. Edit those, never `index.html` itself:

| File | What's in it |
|---|---|
| `src/page.html` | the page: top bar, dialog box, title and ending screens, touch buttons |
| `src/style.css` | how the page looks |
| `src/js/01-data.js` | the map, snacks and prices, gadgets, friends, picnics, Zap-bot routes |
| `src/js/02-state.js` | saving and loading, trees and rocks, helpers |
| `src/js/03-input.js` | keyboard and touch controls, disguise and cloak |
| `src/js/04-update.js` | walking, Zap-bots, aliens, grabbing, fishing, mining |
| `src/js/05-dialog.js` | talking to friends, the shop, Mossa's hints, the ending |
| `src/js/06-draw-world.js` | drawing the ground, goo river, lake, buildings, trees, night |
| `src/js/07-draw-chars.js` | drawing the bear, aliens, Zap-bots, friends, snacks |
| `src/js/08-tutorial.js` | the step-by-step tutorial and its arrow |
| `src/js/09-main.js` | each frame, the top bar, the title screen, the game loop, starting up |

The script files share one scope and load in name order, so keep the number prefixes.

After editing, rebuild with [Node.js](https://nodejs.org):

```
node build.js
```
