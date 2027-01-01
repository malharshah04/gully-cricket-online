# Gully Cricket Online

3D gully cricket in the browser. Bat, bowl and argue in a Mumbai lane, where a broken window is out and aunty keeps the ball.

**Play online: https://malharshah04.github.io/gully-cricket-online/**

![Hitting over the top in the chawl lane](assets/lane.jpg)

| Diwali night in the lane | Diving catch on the beach |
| --- | --- |
| ![The lane at night with lamps and rangoli](assets/diwali.jpg) | ![A fielder diving for the ball](assets/catch.jpg) |
| **Holi on the terrace** | **The final, under lights** |
| ![Colours on a building terrace](assets/terrace.jpg) | ![The Grand Arena at night](assets/arena.jpg) |

## Features

- **Seven places, each with its own rules.** Chawl lane, building terrace, local train platform, Juhu beach, school ground and two stadiums. Every rule has a switch.
- **Make your own rule.** Choose what the ball hits and what happens, such as "hits the scooter = 4 runs".
- **Bot with three levels.** Easy, medium and hard, with a separate Rogue switch for wild swings and surprise balls.
- **Live matches by link.** 1 v 1, or 2 v 2 with bots filling the gaps. No sign-up.
- **Six shots and eight balls.** Including the helicopter, scoop, switch hit, yorker, googly and bouncer.
- **Animated fielding.** Players run, dive, jump, catch, throw and celebrate, with slow-motion replays.
- **Gully life.** Aunty's mood meter, one-tip-one-hand, the trial ball, the kid who owns the bat, arguments settled by a toss, and a rare cow on the pitch.
- **Hindi commentary**, on screen and spoken when the device has a Hindi voice.
- **Gully Cup and challenges.** Seven rounds from your lane to the Grand Arena, and six short challenges.
- **Your look.** Name, T-shirt, bat and celebration. Day, evening, night, monsoon, Diwali, Holi and Ganpati.
- **Match card.** A picture of the result to share.

## How one ball works

```mermaid
flowchart LR
    Bowl["Bowler picks a ball<br/>and a landing spot"] --> Flight["sim.js<br/>flight and bounce"]
    Tap["Batter taps:<br/>direction and timing"] --> Sim
    Flight --> Sim["sim.js<br/>bat, walls, fielders, runs"]
    Rules["places.js<br/>rules of the place"] --> Sim
    Sim --> View["view.js<br/>3D, replay"]
    Sim --> Match["match.js<br/>score, arguments, aunty"]
```

A ball is decided only by its inputs and a seed number. The same inputs always give the same result, which is how replays and friends' screens stay exact.

## How live play works

```mermaid
sequenceDiagram
    participant H as Host's browser
    participant S as PeerJS meeting server
    participant F as Friend's browser
    H->>S: Open a match with a 5-letter code
    F->>S: Find that code
    S-->>F: Connect to the host
    H-->>F: Match settings and seed
    F-->>H: Only the choices: ball, shot, argue
    Note over H,F: Each browser works out the same ball
```

If a friend leaves, a bot takes over their player.

## Files

| File | What it does |
| --- | --- |
| `js/sim.js` | Ball flight, bat contact, fielding and runs |
| `js/places.js` | Size, obstacles and rules of each place |
| `js/match.js` | Scorebook, innings, challenges and the cup |
| `js/bot.js` | The computer player |
| `js/view.js`, `js/world.js`, `js/people.js`, `js/build.js` | Camera, places, players and shapes |
| `js/game.js`, `js/main.js` | Match flow, controls and menus |
| `js/net.js` | Live play |
| `js/words.js`, `js/audio.js` | Commentary and sound |
| `js/store.js` | Saves on this device |
| `tests/sim.test.js` | Tests for the cricket and the scoring |

## Before you run it

- A modern browser with WebGL.
- [Python 3](https://www.python.org/downloads/) or [Node.js](https://nodejs.org/), only as a small web server. Opening `index.html` from the folder doesn't work, because browsers block its files.
- Internet for live play and the Baloo 2 font. Everything else works offline.

## Start the project

1. Download the code.

   ```bash
   git clone https://github.com/malharshah04/gully-cricket-online.git
   cd gully-cricket-online
   ```

2. Start the web server.

   ```bash
   python -m http.server 8000
   ```

3. Open http://localhost:8000.

On Windows, `start.bat` does steps 2 and 3. There is nothing to install or build.

To run the tests, use Node.js 20 or newer: `npm test`

## Controls

| | Mouse or touch | Keyboard |
| --- | --- | --- |
| Bat | Tap where you want to hit, just before the ball arrives | Arrow keys aim, `Space` hits |
| Choose a shot | Buttons at the bottom | `1` to `6`, `R` for a risky run |
| Bowl | Move the ring, press **Bowl**, tap again in the dark green | Arrow keys, then `Space` twice |
| Pause | Button at the top right | `Esc` |

## Database

There is no database. Your player, settings, rules and cup progress are saved in your own browser, under the key `gully-cricket-v1`. Clearing the browser's site data resets them.

## Keys

No keys are needed. Live play uses the free public PeerJS server to introduce the two browsers. To use your own server, add `?peer=your-host:9000` to the address on both sides, or change `opts()` in `js/net.js`.

## Libraries

| Library | Used for | Licence |
| --- | --- | --- |
| [Three.js](https://threejs.org/) 0.180 | 3D graphics | MIT |
| [PeerJS](https://peerjs.com/) 1.5.5 | Live play between browsers | MIT |
| [Baloo 2](https://fonts.google.com/specimen/Baloo+2) | Hindi and English lettering | OFL |

Three.js and PeerJS are already in `vendor/`, so `package.json` has nothing to install. All places, players and sounds are made in code.

---

Made with love ❤️ by Malhar Shah
