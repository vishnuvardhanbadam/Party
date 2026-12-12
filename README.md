# Sush’s Christmas Party

Seven games for a Christmas party. One shared screen shows the games and plays music. Everyone, including the host, can play on their phones.

## Online hosting

Run one Node 24 instance with `npm start`. Mount persistent storage at `/data` and set `PARTY_DB=/data/party.sqlite`, `NODE_ENV=production` and `PUBLIC_URL` to the public HTTPS origin. Configure the platform to forward WebSockets and route traffic to `PORT`. The health endpoint is `/health`.

Set a private, randomly generated `HOST_PASSWORD` of at least 12 characters in the service settings, or use `HOST_PASSWORD_HASH` (a 16-byte salt and 32-byte Node scrypt digest, both hexadecimal and separated by a colon). Keep credentials out of Git.

1. Sign in at `/host` on one device connected to the speakers. Keep the tab open. YouTube streams directly to this browser. Use **Start audio** if prompted.
2. Guests scan the lobby QR, enter their name and pick a character. For manual entry, the paired phone shows the room code.
3. Select **Phone remote** to pair one phone at `/remote.html`. Choose **Play as host** there to join with a private player screen. Guests and the remote can use separate networks.
4. Use **New party** in the lobby to clear players, scores, gifts and songs, disconnect the phone and replace the guest code.

SQLite retains the current roster, reconnect tokens, scores, room code, scene, volume and song queue. On restart, sign in and pair the phone again. The app returns to the lobby. An unfinished round, private answers, votes and playback position are not saved.

## Local hosting

- **Host screen:** `http://localhost:3000/host` — big screen, QR code, scoreboard.
- **Phones:** `http://<laptop-ip>:3000` (or just scan the QR code).
- The games, scenes and music request queue work over the local network. YouTube Music search and embedded YouTube playback need internet access on the host computer.

### Setup

```bash
npm install
npm start            # prints your LAN address + room code
```

Open `http://localhost:3000/host` on the computer connected to your speakers. Choose a password at setup. Only the server computer can set it. Keep this browser tab open. Press **F** for fullscreen and have everyone scan the QR code.

One host connection can control the room. Reloading in the same tab restores your session. To switch devices, open **Songs** and choose **Sign out of hosting**. The password, requests and room state expire when the server stops. You can set `HOST_PASSWORD` in your environment before launch to skip password creation. Use trusted Wi-Fi because this server runs over HTTP.
Set `PORT=8080 npm start` to change the port, or `ROOM=XMAS npm start` to pin the room code (otherwise a new random one is generated on each start).

Host keyboard shortcuts: `M` mute, `F` fullscreen, left and right arrows to browse games, and Enter to start the selection.
Test everything without a party: `npm test` (boots the server and plays all seven games with bot players).

## Phone remote

1. Leave the host page open on the Mac at `http://localhost:3000/host` (use your configured port). Sign in there once.
2. Select **Phone remote** on that screen. Scan the pairing QR with the designated phone on the same Wi-Fi. Alternatively, tap **Phone remote** on the guest landing page and enter the six digits from the Mac. The pairing code expires in two minutes and works once. Keep the pairing screen private while connecting.
3. The phone can change scenes, show or hide the guest QR, announce gift steals, manage guests and songs, start games, run rounds, and show scores.

One phone can pair at a time. Keep its browser tab to reconnect after sleep. Select **Phone paired → Disconnect phone** on the Mac to revoke access, then pair the next person. The guest room code does not grant remote access.

## Play as host

Choose **Play as host** in the Mac lobby or on the paired remote. On the phone, enter your name and pick a character before starting a game. You count as one of the 3–16 players. Tap **Choose game** to start a round. For games with a setup step, select the deck or format first.

**Host controls** takes you back to the remote. **My game** returns to the same player screen, keeping cards, votes and drawing tools on the phone. Leave the Mac connected to the TV and speakers. You can also run the party without taking a player spot.

## Party scenes

Open **Scenes** in the host lobby or use number keys. **1** is Arrivals, **2** White Elephant, **3** Music, **4** Drinks, **5** Games and **6** Winter Night. **Q** toggles the QR code and roster. White Elephant, Music and Drinks begin in display mode. Browsing games or playing a round temporarily shows the Games scene.

## White Elephant

Choose **Scenes → White Elephant** on the host or paired remote. **Open a gift** adds a named gift and its owner. Select a gift to choose who stole it, or use **Record a steal** to enter a gift that was never logged. Choose someone from the roster or type a name. The display announces who took what from whom, and the table updates the current owner. **History** shows transfers. **Undo last** reverses one action. Clear the table before a new exchange. You can track up to 32 gifts and 100 actions per exchange.

## Game settings and uploads

Go to **Browse games** on the host or **Games** on the paired phone. Choose a game and open **Game settings** before starting it. Use the phone to keep questions and quiz answers off the TV. Set the timer and rounds, turns or role counts. Blank fields use the normal pace for that game.

- Choose **Edit built-ins** for a starting collection, **Add prompt** to write one, or **Paste list** to add several. **Upload file** appends to the current draft. **Clear list** lets you start over.
- TXT uses one prompt per line. CSV uses one `prompt` column. Download **Sample CSV** for a spreadsheet example. For Office, use `type,prompt,A,B,C,D,correct` with `quiz`, `feud`, `likely` or `memo`. For quizzes enter A through D as the correct choice. Put `___` where the missing phrase goes in a memo. Plain text becomes Office Feud prompts.
- **Export JSON** downloads your question list for reuse. Import that file into the same game. JSON quiz answers are zero-based indices. Uploads allow up to 200 items and 160 KB per file, with a 96 KB limit on saved settings.
- Custom questions replace the built-in list unless **Mix with built-in prompts** is checked. Use **Save settings** to apply your changes. The online server retains saved packs across restarts and new parties. **Reset defaults** followed by **Save settings** removes a game's custom pack.

### Let someone narrate Mafia

Ask the narrator to join as a guest, then select **Who Stole Christmas? → Game settings → Mafia narrator**. Pick their name and save. The narrator reads the highlighted script aloud, sees private roles and night actions, and advances each phase on their phone. Five to twelve other players receive roles. The narrator sits out of votes and scoring. The host can advance a phase or switch to automatic play if the narrator disconnects. Choose the narrator again after a restart or new party.

## Host picks and guest requests

On the Mac or paired phone, open **Songs → Pick a song**. Search by song or artist, or paste a YouTube Music or YouTube link. **Play now** replaces the current song and keeps the rest of the queue. **Add to queue** plays the selection after approved songs, or starts it if the player is idle. Neither action needs guest approval. Choosing an existing request keeps the guest’s name.


Guests can tap the music note on the phone at any time, even before choosing a character. Enter a title and artist or paste a track link from YouTube Music. Scanning the QR fills in the invitation for song requests too. Guest names and pending requests are visible to the host, so anyone watching the host display can also see them when the panel opens.

Choose **Find recording** to select a specific version. The server sends search text and title-only requests to YouTube Music via the unofficial `ytmusic-api` library. Pasting a YouTube link also works when search is unavailable.

With an empty playback queue on the Mac, choose **Songs → Test YouTube audio** for a ten-second sound check. It leaves the guest queue untouched.

In **Songs**, approve a request to start playback through the visible embedded YouTube player on the host computer. Additional approvals play in approval order. If the browser blocks autoplay, click **Start audio** on the Mac. If a video cannot be embedded, try another link. The host can pause, skip or adjust volume. The game sound button controls game audio separately.

Choose **Fullscreen** on the video or in **Songs** to expand the current song. **Back to party** restores the small player while the song keeps playing. On the paired phone, **Songs → Fill host screen** fills the display’s browser window. For a borderless TV view, put the host page in fullscreen first. Starting a game or finishing the queue restores the party view.

Use **Songs** on the paired phone to approve or decline requests, play, pause, skip, and change music volume. The Mac stays connected to the speakers. If the browser blocks playback, click **Start audio** on the Mac.

## The games

| Game | Players | Notes |
|---|---|---|
| **Spill the Beans** | 3–16 | Five anonymous office votes by default. The host can skip a prompt. At least three votes and two picks for the same person are required to reveal a name. |
| **Did You Really?** | 3–16 | The phone assigns a truth or bluff. Write a story without names, then guess which stories are real. At least two submissions are required. |
| **Read the Room** | 3–16 | Answer yes or no, then estimate what percentage said yes. The nearest guesses win 100 points each if at least three people answer. |
| 🎭 **Who Stole Christmas?** (Mafia) | 5–12 | Grinches (≈1 per 4 players), Elf Detective, Nurse Reindeer, Villagers. Roles go privately to phones. Night = dark host screen with heavy snow. Eliminated players become ghosts who send emoji reactions and can see everyone's role. The host has a timer (+30s / skip) and a narrator box with auto-generated narration plus a custom announcement field. |
| 🦌 **Antler Up!** (Heads Up) | 3+ | Teams alternate turns, 60 seconds each. Holder puts the phone on their forehead (landscape; it auto-rotates the UI if the phone is in portrait). Tilt **down** = correct, tilt **up** = pass (DeviceOrientation, with the iOS permission prompt on the "I'm ready" tap; tap zones on the screen sides are the fallback). **Clue-givers see the word on their own phones; the host screen never shows it.** Choose **Describe the word aloud** or **Silent charades** in Game settings. The guesser holds the phone facing out and calls out guesses. Other people describe the word without saying it or act it out silently. Each three-answer streak awards an extra five points per teammate. |
| ⛄ **Sketchy Snowman** (Pictionary) | 3+ | Drawer gets the word and draws on a phone canvas (six colours, three brush widths, eraser, undo and clear). Strokes stream to the host screen live. Guesses are fuzzy-matched (typos, plurals, case); the drawer can swap once before drawing, and the host can add two hints; faster guesses score more; 80-second turns. |
| 🏢 **The Holiday Office Party** | 3+ | Manager Moose runs it in a North Pole break room. Rounds: Office Feud (answers are grouped and revealed board-style), Who's Most Likely (podium), Office Quiz (faster = more points), Fill-in-the-Blank Memo (anonymous voting, authors revealed). 30+ prompts per round type in `lib/office-content.js`. |

Spill the Beans, Did You Really? and Read the Room let anyone pass privately. Of these three, only Read the Room changes public scores. Start with a group that wants to play, and skip questions people are uncomfortable with. No individual ballots appear on the host screen. Friends may still infer answers in a small group. The local server processes choices in memory over unencrypted Wi-Fi. Use a trusted network and avoid sensitive material.

Scores accumulate across games and appear on the leaderboard with shared ranks for tied players (host → **End game** or **Scores**).

## Characters

30 portraits are included locally. There are eight office characters, ten winter animals, six pirates and six cars. Existing avatar IDs keep their new portraits on reconnect. Artwork lives in `public/assets/covers.webp`, `public/assets/avatars/winter.webp` and `public/assets/avatars/crew.webp`. The original SVGs remain available.

Put your own square character images in `public/assets/avatars/custom/One Piece/` or another named subfolder. Reload the host and phones to see the new pack. The tab appears when the folder contains images.

## Practice players

Choose **Add bot** in the lobby or select a game and add the exact number of missing players. **Clear bots** removes only practice players managed by this host tab. Keep the tab open while playing. Each bot connects as a separate player and takes one of the 16 seats. Closing the tab can leave an offline seat that the host can remove by clicking the player.

Bots make simulated choices and guesses. They use preset stories and simple drawings, and cannot give spoken clues or participate in live discussion. Their votes count in polls, so clear them before playing for real.

The lobby and game library use local WebP art and a system sans-serif typeface. Change the typeface in `public/shared/polish.css`.

## Adding a game

Create `games/<name>.js` — it's auto-loaded. Export:

```js
module.exports = {
  name, tagline, desc, min, max,          // metadata shown in the game library
  init(ctx, players) { return state },    // game state lives on the server only
  onInput(ctx, state, player, msg) {},    // msg = whatever the phone sent
  onHostInput(ctx, state, msg) {},        // optional: host buttons (skip, deck pick…)
  tick(ctx, state, now) {},               // called every 250 ms
  hostView(ctx, state) { return {…} },    // JSON for the big screen (may include `controls:[{label,send}]`)
  playerView(ctx, state, player) { … },   // JSON for ONE phone — put secrets only here
};
```

`ctx` gives you `addScore`, `isConnected`, `toHost`, `sound`, `end`, etc. (see `server.js`). Then add a renderer on each side: `public/host/games/<name>.js` (`HG.<name> = { render(view, c) → html, mount? }`) and `public/controller/games/<name>.js` (`CG.<name> = { render(view, c) → html }`). Elements with `data-send='{"type":"…"}'` send input events when tapped. Both sides diff-patch the DOM so animations and typed text survive updates.

## Wifi troubleshooting

1. **Same network.** Phones and the laptop must be on the same wifi (phones on mobile data won't reach it). The server prints every LAN address it finds; the QR uses the first private one. If you have VPN/Docker adapters and the QR shows the wrong IP, open the host page via the right address manually (`http://<right-ip>:3000/host`) — phones can still type `ip:3000` + the room code.
2. **Firewall.** macOS: *System Settings → Network → Firewall* → allow incoming connections for `node` (or turn the firewall off for the party). Windows: allow Node.js on *Private networks* when prompted (or `netsh advfirewall firewall add rule name="Party" dir=in action=allow protocol=TCP localport=3000`). Linux: `sudo ufw allow 3000/tcp`.
3. **Guest wifi / "client isolation".** Many guest networks, hotels and offices block devices from talking to each other. Symptom: the laptop loads `localhost` fine but phones time out. Fix: use the main (non-guest) network, or the hotspot fallback below.
4. **Hotspot fallback (works anywhere, even with no internet):** turn on your **phone's hotspot** or the laptop's *Internet Sharing / Mobile Hotspot*, connect the laptop and the other phones to it, restart `npm start`, and use the newly printed address. The hotspot owner's phone can join too via the same hotspot.
5. **Phone sleeps or locks?** Reopen the same browser. A saved token lets that device reclaim its seat during play. After the round, the host can remove a disconnected player from the lobby if they need to switch phones.
6. **Still stuck?** Check the port isn't used (`PORT=3001 npm start`) and that the URL starts with `http://` (not `https://`).

## Notes & limitations

- Haptic vibration works on Android Chrome; iOS Safari doesn't expose the Vibration API, so iPhones get visual feedback only.
- Tilt controls need a secure-ish context on some browsers: iOS Safari only exposes `DeviceOrientation` after the permission prompt (we ask on the "I'm ready" tap) and may require HTTPS on newer iOS versions. If tilt doesn't work, the on-screen ✅ / ⏭ side zones always do. Tilt has only been checked in code and with the on-screen fallback; please try it on your own phones before the party.
- Host sound starts after the first click on the host page (browser autoplay rules).
- An active round lives in memory and ends on restart. With `PARTY_DB` configured, the lobby, gift history, scores, songs and saved game settings survive.

## Layout

```
server.js            HTTP + WebSocket server, room, players, broadcast loop
games/*.js           all seven game plug-ins
lib/                 storage, music, pairing and prompt banks
public/host/         big-screen UI (+ games/)
public/controller/   phone UI (+ games/)
public/shared/       theme.css, DOM morph, snow, particles, confetti, synthesized sound
public/assets/       lobby art, cover portraits, SVG avatars, fonts folder
scripts/             avatar generator
test/smoke.js        bot-driven end-to-end test
```
