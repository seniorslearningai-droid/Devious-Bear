# Devious Bear

A cozy sneaking game in one web page. You are a bear whose spaceship crashed on the alien planet Zibbo. Grab snacks from alien picnics without getting caught by Zap-bots, sell them to your friends, buy alien gadgets and find three ship parts.

Once the ship is fixed, fly to the icy planet Frozzle. It is harder: the Zap-bots fly faster than you can walk, purple ones see through your disguise, and the aliens never sleep. Find the five lost shards of Nimbo's Star Lantern to win.

## Play

Play it online at https://seniorslearningai-droid.github.io/Devious-Bear/ or double-click `index.html`. Nothing to install. Your game saves itself in the browser.

New players can start with a short tutorial or skip it. You can replay the tutorial any time from the Menu.

Keys: WASD or arrows to walk, Shift to sneak, E to grab, talk or fish, Q for the disguise, Space for the cloak, F for the decoy balloon. On a phone or tablet, use the on-screen stick and buttons.

## Friends

On Zibbo:

- **Mossa** (snail, at the crash site): tells you what to do next.
- **Zip** (three-eyed space otter, Friend Hollow): sells gadgets.
- **Glorp** (jelly, Friend Hollow): buys snacks, fish and crystals.
- **Tik** (repair robot, at your ship): installs ship parts. Once the ship is fixed, climb into it to fly between the planets.

On Frozzle:

- **Nimbo** (cloud-whale, Glim Camp): looks after the Star Lantern and tells you where the shards are.
- **Bix** (frost beetle, Glim Camp): sells quiet paws, the decoy balloon and the heat shield.
- **Pobble** (snow-mite, Glim Camp): buys snacks, fish and ember stones.

## Changing the game

`index.html` is built from the pieces in `src/`. Edit those, never `index.html` itself:

| File | What's in it |
|---|---|
| `src/page.html` | the page: top bar, dialog box, title and ending screens, touch buttons |
| `src/style.css` | how the page looks |
| `src/js/01-data.js` | both planets: maps, colours, friends, picnics, Zap-bot routes and how tough the guards are; snacks, gadgets, ship parts and shards |
| `src/js/02-state.js` | saving and loading, switching planets, trees and rocks, helpers |
| `src/js/03-input.js` | keyboard and touch controls, disguise, cloak and decoy |
| `src/js/04-update.js` | walking, Zap-bots, aliens, grabbing, fishing, mining |
| `src/js/05-dialog.js` | talking to friends, the shops, hints, flying between planets, the endings |
| `src/js/06-draw-world.js` | drawing the ground, river, lake, buildings, trees, the Star Lantern, night |
| `src/js/07-draw-chars.js` | drawing the bear, aliens, Zap-bots, friends, snacks, shards, the decoy |
| `src/js/08-tutorial.js` | the step-by-step tutorial and its arrow |
| `src/js/09-main.js` | each frame, the top bar, the title screen, the game loop, starting up |

The script files share one scope and load in name order, so keep the number prefixes.

After editing, rebuild with [Node.js](https://nodejs.org):

```
node build.js
```
