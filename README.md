# Devious Bear

A cozy sneaking game in one web page. You are a bear whose spaceship crashed on the alien planet Zibbo. Grab snacks from alien picnics without getting caught by Zap-bots, sell them to your friends, buy alien gadgets and find three ship parts.

Once the ship is fixed, fly to the icy planet Frozzle. It is harder: the Zap-bots fly faster than you can walk, purple ones see through your disguise, and the aliens never sleep. Find the five lost shards of Nimbo's Star Lantern to win.

## Bimble, the peaceful planet

Once your ship is fixed, you can also fly to Bimble. Bimble is different from the other planets: you see it from the side, like a picture book, and you run left and right and jump (Space, W or the up arrow; on a phone, the Jump button). Hold jump for a big jump, tap it for a little hop. There are no Zap-bots and no aliens here, so nobody can catch you. You land in **Bimble Meadow**, where five portals lead to five places. In each one a friendly animal teaches you a trick and then gives you a challenge. Pass a challenge to win its badge and 50 star-bits. Slip up and you just go back to the start for another go. Every place has a portal back to the meadow at each end.

- **Hoot** the owl (Hoot's Field, the 1st portal): the statue game. Run towards her while she counts with her back turned. When she turns around, freeze! If she sees you move, even a jump, it's back to the start. She can't see through hay bales, so crouch (sneak) behind one, in the dark patch. Sneaking in the tall grass hides you too.
- **Tortle** the tortoise (the Duckling Nursery, the 2nd portal): tiptoe past eight napping ducklings, over hedges, a hill and a log, and tuck in Dot, the littlest one. Walking wakes them, and so does landing from a jump, unless you sneak.
- **Splash** the frog (the Sprinkler Garden, the 3rd portal): get to the golden bell without the tall sprinklers soaking you. Each one dribbles just before it sprays. The little fountains never stop, so hop over them.
- **Waddles** the penguin (the Lily Pond, the 4th portal): a fishing lesson with a borrowed rod, from the end of the dock. Catch 3 fish for her chicks. Don't fall in the pond! You can hop across the lily pads.
- **Pip** the bunny (the Bunny Hills, the 5th portal): a race. Jump through the 8 flower hoops in order (up hills, across clouds and a log) and reach the finish flag before Pip does, in 28 seconds. Your best time is saved.

**Bumble** the bee, next to your ship in Bimble Meadow, welcomes you and tells you where everyone is, and the badge board beside her shows the badges you've won. Win all five and Bumble gives you the **Flower crown** costume and 100 more star-bits. Online, you see other bears that are in the same place as you. Everything about Bimble (its places, the running and jumping, the challenges and the drawing) is in `src/js/10-bimble.js`.

## Klank, the robot planet

Once the Star Lantern is lit, your ship can fly to Klank, where the Overbot builds every Zap-bot in the galaxy. It is much harder than Zibbo and Frozzle, and there is nothing to collect. Instead you have a mission in three steps:

1. **Get in.** The Overbot's Core sits inside the walled Bolt Works. Its doors, and the Core itself, are guarded by laser beams that blink on and off (they flicker just before they switch on). A laser zaps you like a Zap-bot does.
2. **Hack the Overbot.** Press E at its console. The hack takes 12 seconds, and nobody may see you while you do it: not a Zap-bot, not an alien, not a camera. Being seen knocks the hack back and raises the alarm. Stepping away pauses it.
3. **Get out.** When the hack finishes, LOCKDOWN: you have 60 seconds to get back to your ship. Every 5 seconds the Overbot tells the Zap-bots near you where you are, unless you are hiding. The Core's lasers switch off, but the door lasers flicker fast. If anything zaps you, or time runs out, the Overbot reboots and you hack it again.

New dangers on Klank:

- **Zap-bots hear you.** Walk (instead of sneaking) close to one and it turns to look.
- **Security cameras** sweep back and forth. They see through disguises, but not through cloak fur or cable tangles, and a decoy balloon makes them stare at it.
- Faster bots, more purple bots, and fewer hiding spots.

Hover boots are a must for the escape (Zip sells them on Zibbo), and cloak fur, the decoy balloon or the bot taser get you through the hack. Beating Klank pays 400 star-bits, switches off the lasers and cameras for you, and lets your ship fly to Earth.

## The Sky Forge

Once the Overbot is asleep, Sprocket gives you Portal star 2. Set it down in the middle of the Rust Ruins (south-east Klank) and a portal opens to the Sky Forge: a real 3D platformer high above the clouds, where you run in every direction across floating metal islands. Reach the forge at the far end and it builds you a **mech suit**, a costume you can only get there. Put it on from the Menu, under Costume.

- Run with WASD or the arrow keys (up runs away from you), and jump with Space, J, K or Z. Hold jump to jump higher. Watch your shadow to see where you'll land. On a phone, use the stick and the Jump button.
- Golden platforms carry you, springs bounce you up a tall wall, spinning arms knock you off (jump over them), and you can jump on Zap-bots to bonk them: a bonked Zap-bot stays broken until you leave. Lanterns are checkpoints.

You can play it with friends, but you never have to. Everyone in the Sky Forge sees everyone else, with names and quick chat (T), and each bear has its own run, seen from its own camera. You don't need your own Portal star: when a friend's portal is open in the Rust Ruins, you can walk through it too.

- **Star-bits** are your own. One a friend picks up is still there for you, so you can both get it.
- **Lanterns** are your own too: you light them as you go, and if you fall you go back to the last one *you* lit, never to where a friend has got to.
- **Zap-bots** are shared: when anyone bonks one, it's broken for everyone, so it can't hurt a friend who comes along after.
- **Buttons** help everyone. A cyan button makes a bridge, and the gate near the end opens only while BOTH orange buttons are down: stand on one each. Alone, it still works: a button stays down for a few seconds after you step off, so press it and run.
- **Stand on a friend's head** to reach the copper ledge with the big star-bits. It's too high to jump to alone.

The level is built in `sfLevel()` in `src/js/10-skyforge.js`. Platforms, Zap-bots and spinning arms move with the shared clock, so they're in the same place on every screen.

## The mech suit

While you wear the mech suit, you have an **extra life**. The next time something would catch or hurt you, the suit takes the hit instead:

- On a planet, a Zap-bot or a laser doesn't send you back to your ship. You keep your pouch, a Klank hack or escape carries on, and the jolt knocks out the Zap-bot that got you for a few seconds so you can run.
- On the Starway or in the Sky Forge, you don't go back to the last lantern. If you fell, the suit's rockets fly you back to where you last stood.

Then the suit is in **repair mode** for 2 minutes of play: the core blinks red, the helmet glass is cracked, sparks fizz at the shoulder and the backpack smokes. The top of the screen counts down ("Mech repairing 1:24"), and when it reaches zero you have your extra life again. While it repairs, getting caught works as usual. Other players see your suit in repair mode too.

## Earth, the blue planet

Once the Overbot is asleep, your ship can also fly to Earth. You land in the countryside near the village of Willowbrook. There are a few cottages, a farm, a meadow with a pond, a wood and an old quarry. It's not a city: not many people live here, and there are lots of places to hide.

Some robots ran away from Klank before you switched the Overbot off. These **rebel robots** hid on Earth, and they've been "borrowing" things from the village. Find the five lost things and take each one back home:

- the **Teapot**, in the Rebel Camp in the old quarry, goes back to Rose Cottage
- the **Garden gnome**, carried round Bluebell Wood by a slow rebel robot, goes back to Ivy Cottage
- the **Farm lantern**, which only comes out at night, goes back to the barn
- the **Kite**, by a picnic near the pond, goes back to Willow House
- the **Scarecrow hat**, worn by a rebel robot standing in the corn, goes back on the scarecrow

It's about as hard as Klank, and it works differently from Frozzle:

- You carry one thing at a time, in your paws, and an arrow points to where it belongs. Nobody may see you take it or put it back. If you're caught while carrying it, you drop it and the robots take it back.
- Humans don't catch you straight away. While one can see you, a **?** fills up over their head (faster when you're close). Get out of sight before it turns into **!**, or you'll run all the way back to your ship.
- Humans have never seen an alien, so the disguise doesn't work here. Hide instead: sneak inside a bush, a cornfield or under a willow tree, and nobody can see you. But when you reach out to grab something, anyone looking your way sees your paw.
- Rebel robots have blue lights and hear your footsteps, so sneak near them. To take something a robot is carrying, creep up behind it. Some robots only come out at night and sleep at their dock by day.
- A brook runs round the quarry. Cross it on one of the two bridges, or fly over it with a jet pack.
- By day there are picnickers, stall keepers, Farmer Hobb, the postie, a dog walker and a hiker. At night the picnickers doze off and a night watchman walks the village with a torch.

Put all five back and you win 500 star-bits and the **Leafy hat** costume: humans take longer to notice you while you wear it. Everything about Earth (the humans, the rebel robots, the lost things, Bramble, and drawing it all) is in `src/js/10-earth.js`, and its map is in `src/js/01-data.js`.

## The Starway

When the Star Lantern is lit, Nimbo gives you Portal star 1. Set it down in the middle of the Glowshroom Ring (north-east Frozzle) and a portal opens. Step through it to reach the Starway: a 3D side-scrolling platformer among the stars. Run and jump across floating islands to the portal on the far side.

- Run with the arrow keys or A and D, and jump with Space (or W, up arrow or Z). Hold jump to jump higher. On a phone, use the stick and the Jump button.
- Jump on Zap-bots to bonk them. Glowing mushrooms bounce you up high. Golden platforms carry you. Cracked ice breaks soon after you step on it. Crystal spikes hurt.
- Lanterns are checkpoints. If you fall or get hurt, you start again from the last lantern you passed.
- Star-bits you pick up go straight into your purse, and crossing the Starway the first time gives you 100 more. Your best time is saved.
- Press Esc (or Leave on a phone) to step back out into the Glowshroom Ring.
- Crossing the Starway also earns the **Starway cape**, a starry cape with a gold tiara that you can only get here. Put it on from the Menu, under Costume. Other players see it too. Starting a new game clears all progress, including every earned costume.

Levels are text maps in `src/js/10-starway.js` (`STARWAYS`), one letter per block, so a new level is mostly a new map.

## Play

Play it online at https://seniorslearningai-droid.github.io/Devious-Bear/ or double-click `index.html`. Nothing to install. Your game saves itself in the browser.

New players can start with a short tutorial or skip it. You can replay the tutorial any time from the Menu.

Keys: WASD or arrows to walk, Shift to sneak, E to grab, talk or fish, Q for the disguise, Space for the cloak, F for the decoy balloon, R for the bot taser, T for quick chat. On a phone or tablet, use the on-screen stick and buttons.

## Playing together

Everyone playing at the same time on the same planet sees each other's bears, with their names and fur colours. Pick a name and a fur colour on the title screen. The top bar shows how many bears are on your planet, and an arrow at the edge of the screen points to each friend you can't see.

Press T (or the Chat button) to say something. Chat is a set of friendly phrases, so nobody can type anything unkind.

To trade, walk up to another bear and press E (or Grab / Talk). Pick a snack from your pouch, then pick what you'd like from theirs, or give it as a present. They answer with Trade or No thanks (Y or N on a keyboard). Your snack is set aside until they answer, and comes back if they say no or don't answer within 30 seconds.

Everyone on the same planet shares one world. The Zap-bots and aliens move the same way on every screen, and a Zap-bot chases whichever bear it sees: when one turns red, everyone sees it, and it can zap any of you. A snack or crystal one bear takes disappears for everybody until it grows back. Decoy balloons fool the bots for everyone, a tased Zap-bot freezes on every screen, and an alien who spots you calls the bots on you, wherever they are.

Everyone online shares one clock, so day and night come at the same time for all players.

Each player keeps their own star-bits, gadgets and ship parts. To play alone, untick "Play online" on the title screen.

Online play uses the Firebase project `devious-bear` (Anonymous sign-in and a Realtime Database). Only where each bear is, how it looks and what's in its pouch is shared, under `players/<planet>/<player>`, and a bear disappears when its player closes the game. Bears in the Sky Forge are under `players/s2/<player>` (`x` and `y` are where they are on the ground, and the look also holds their height, checkpoint and the Zap-bots they've broken), so they need no new rules. Trade offers and answers go under `offers/` and `answers/`. The shared world lives under `world/<planet>/`: one player's game (whoever got there first) moves the bots and aliens and writes them to `sim` a few times a second, and the others follow it; if that game stops (closed, in the menu or a hidden tab), another takes over within 2 seconds. Taken snacks go in `snacks`, alien alarms in `alarms` and Zap-bot catches in `zaps`. The database rules are in `database.rules.json`: paste them into Firebase console → Realtime Database → Rules whenever they change. Until the database has the rules that allow them, trading stays hidden and each player sees their own Zap-bots and snacks.

## Friends

On Zibbo:

- **Mossa** (snail, at the crash site): tells you what to do next.
- **Zip** (three-eyed space otter, Friend Hollow): sells gadgets.
- **Glorp** (jelly, Friend Hollow): buys snacks, fish and crystals.
- **Tik** (repair robot, at your ship): installs ship parts. Once the ship is fixed, climb into it to fly between the planets.

On Frozzle:

- **Nimbo** (cloud-whale, Glim Camp): looks after the Star Lantern and tells you where the shards are.
- **Bix** (frost beetle, Glim Camp): sells quiet paws, the decoy balloon, the bot taser (sneak up behind a Zap-bot and it freezes for 5 seconds; recharges in 20) and the heat shield.
- **Pobble** (snow-mite, Glim Camp): buys snacks, fish and ember stones.

On Bimble: **Bumble** the bee, **Hoot** the owl, **Tortle** the tortoise, **Splash** the frog, **Waddles** the penguin and **Pip** the bunny (see Bimble, above).

On Klank:

- **Sprocket** (a runaway cleaning robot, Sprocket's Den, north of the ship): explains the mission step by step, buys snacks and gold bolts from the Scrap Heaps, and gives you Portal star 2 once the Overbot is asleep.

On Earth:

- **Bramble** (badger, Bramble's Sett, just north of your ship): tells you where the lost things are and where they belong, gives tips, and buys snacks, fish and fossils (dig them up in the old quarry).

## Changing the game

`index.html` is built from the pieces in `src/`. Edit those, never `index.html` itself:

| File | What's in it |
|---|---|
| `src/page.html` | the page: top bar, dialog box, title and ending screens, touch buttons |
| `src/style.css` | how the page looks |
| `src/js/01-data.js` | all five planets (Bimble's side-on places are in `10-bimble.js`): maps, colours, friends, picnics, Zap-bot routes and how tough the guards are, plus Klank's walls, lasers and cameras; snacks, gadgets, ship parts and shards |
| `src/js/02-state.js` | saving and loading, switching planets, trees and rocks, helpers |
| `src/js/03-input.js` | keyboard and touch controls, disguise, cloak, decoy and taser |
| `src/js/04-update.js` | walking, Zap-bots, aliens, grabbing, fishing, mining |
| `src/js/05-dialog.js` | talking to friends, the shops, hints, flying between planets, the endings |
| `src/js/06-draw-world.js` | drawing the ground, river, lake, buildings, trees, the Star Lantern, night |
| `src/js/07-draw-chars.js` | drawing the bear, aliens, Zap-bots, friends, snacks, shards, the decoy |
| `src/js/08-tutorial.js` | the step-by-step tutorial and its arrow |
| `src/js/09-online.js` | playing together: the Firebase connection, other bears, names, fur colours, quick chat, the shared world (bots, aliens, snacks), trading, the shared clock |
| `src/js/10-bimble.js` | Bimble, the side-on planet: its places (Bimble Meadow and the five rooms behind its portals), running and jumping, the five friendly animals' lessons and challenges, the badges, Bumble's prize, and drawing it all |
| `src/js/10-earth.js` | Earth: humans and their ? meter, rebel robots, hiding in bushes, corn and willows, carrying the five lost things home, Bramble, and drawing the cottages, barn, scarecrow, bridges, humans and rebel robots |
| `src/js/10-klank.js` | Klank: laser beams, security cameras, bots that hear you, hacking the Overbot, the lockdown escape, Sprocket |
| `src/js/10-skyforge.js` | Portal star 2, its portal in the Rust Ruins, and the Sky Forge: its 3D renderer, running and jumping in 3D, the level, buttons and gates, and seeing other bears there |
| `src/js/10-starway.js` | Portal star 1, the portal in the Glowshroom Ring, and the Starway: its 3D renderer, the bear's running and jumping, the level map |
| `src/js/11-main.js` | each frame, the top bar, the title screen, the game loop, starting up |

The script files share one scope and load in name order, so keep the number prefixes.

After editing, rebuild with [Node.js](https://nodejs.org):

```
node build.js
```
