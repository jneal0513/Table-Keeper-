TABLE KEEPER - portable EXE project
===================================

BUILD THE EXE (Windows, one time)
1. Install Node.js (the LTS version) from nodejs.org.
2. Double-click build.bat. It downloads Electron and builds the EXE.
3. Your portable EXE appears in the "dist" folder: TableKeeper-portable.exe
   Copy it anywhere. No installer needed.

To try the app first without building, double-click run-without-building.bat.

GET A READY-MADE EXE WITHOUT INSTALLING ANYTHING (GitHub, free)
Use this to make one EXE that you can hand to everyone else.
1. Create a free GitHub account and a new repository (private is fine).
2. Upload the CONTENTS of this folder to it (including the hidden .github folder).
3. Open the repository's Actions tab, choose "Build Windows EXE", press Run workflow.
4. After a few minutes, open the finished run and download "TableKeeper-portable".
   Unzip it to get TableKeeper-portable.exe.
5. For a permanent download page: create a tag named v1.0.0 (Releases > Draft a
   new release > create tag). The EXE is attached to that release automatically.

The EXE is not code-signed, so Windows SmartScreen shows "Windows protected your
PC" the first time. Click "More info", then "Run anyway". Signing needs a paid
certificate.

RUNNING A GAME
- Open TableKeeper-portable.exe. That window is the HOST (DM) window.
- Create a game on the first screen. The Lobby tab shows the join code.
- Game data is saved in tablekeeper-data.json next to the EXE.

PLAYERS ON THE SAME NETWORK
- The Lobby tab lists an address such as http://192.168.1.20:3737. Players open
  it in any browser, choose "Join a game", and enter the code and a name.
- Windows Firewall asks about network access the first time. Choose Allow on
  private networks.

PLAYERS OVER THE INTERNET (one click)
- In the Lobby tab, press "Go online" in the Online play card.
- The first time, the app downloads Cloudflare's free connection helper
  (cloudflared.exe) into the same folder as the EXE. This needs internet access.
- After a few seconds you get an invite link. Press "Copy invite" and send it to
  your players. The link fills in the game code, so they only type their name.
- No router changes, port forwarding, firewall rules or accounts are needed.
- Press "Go offline" or close the app to shut the link off. You get a NEW link
  every time you go online, so send the new one each session.

If automatic download is blocked (work network, antivirus), download
cloudflared-windows-amd64.exe from Cloudflare's cloudflared releases page on
GitHub, rename it to cloudflared.exe, and place it next to TableKeeper-portable.exe.

SHOPS, MONEY AND LOOT
- Currencies: the System tab has a Currencies card. Rename them, add more, or
  remove them. They are part of the system preset, so presets and character
  files carry them. Every character sheet has a Money card you can edit.
- Shops tab (host): add shops with a name, greeting and shopkeeper image, then
  add items with a price, currency, description and stock. Leave In stock empty
  for unlimited. "Restock to" is what Restock everything resets stock to. Shops
  start closed; open one to show it to players on their Shop tab.
- Buying: players pick a quantity and press Buy. The host window checks the
  stock and their money, takes the payment, and adds the item to their
  inventory. They see the result straight away.
- Enemy drops: each enemy has a Drops card. Set a min and max for each currency
  and add item drops with a quantity and a chance. When the enemy reaches 0 HP
  the drops go to the Loot pool (once only). "Drop now" does it manually.
- Loot tab: players vote on who takes each drop; currency also has a "Split
  evenly" choice. When everyone with a character has voted, the winner gets it
  (ties are decided at random) and the result goes in the combat log. The host
  can also give loot directly, resolve early, discard it, add chests or rewards
  by hand, or turn off automatic resolving.

WEBHOOKS (desktop app only)
- The Webhooks tab (host) sends results to Discord, Slack or Mattermost, or any
  service that accepts JSON. Each message includes the character name, the
  player's name, the game name, what was rolled and the result.
- Choose what each webhook receives: dice rolls, checks and saves, precision
  checks, and/or combat log lines. You can add up to 10, each with its own
  format and an optional message template using {character} {player} {game}
  {type} {label} {result} {details} {time}.
- Discord: Server Settings > Integrations > Webhooks > New Webhook > Copy Webhook
  URL, then paste it in the Webhooks tab and press Send test.
- Webhook addresses are saved in webhooks.json next to the EXE. They are secret
  (anyone with one can post to your channel), so do not share that file. Players
  never receive them.
- Messages are sent one at a time with short gaps, and retried if the service
  asks to slow down. @everyone and other mentions are blocked in Discord.
- The hosted web page cannot contact other sites, so webhooks only work here.

CHARACTER FILES
- Save any sheet to a file with "Save to file" at the bottom of the sheet, or use
  Import / export for "Save all characters". Files are plain .json.
- Load them into any game with "Load from file" in the Party list or in
  Import / export. You can pick several files at once. Loaded sheets are copies,
  so loading the same file twice makes two characters.
- Files include the game's stat system. If a file's system differs from the game
  you are in, you are asked whether to switch the game to it or keep your own
  system and match stats by name.
- In the desktop app, saving opens the normal Windows "Save as" dialog.

SHARED SCENES (push a picture to everyone's screen)
- The Scenes tab (host) lets you add pictures and GIFs (up to 8 MB each; big
  pictures are shrunk automatically) and keep them in the game's library.
- Press "Show to everyone" to put one on every player's screen, and "Hide scene"
  to take it down. Change it as often as you like.
- Show as: Full screen (fill the screen or show the whole picture, with an
  optional caption), or Background behind the game (blur, fade and panel opacity
  set by you, so the game stays readable on top).
- Players see a Close button on a full-screen scene. Closing it hides it for
  them until you push again. Each player can switch scenes off for themselves in
  Display > "Show the host's scenes".
- Scene pictures are saved in the "audio" folder next to the EXE.

ITEMS, RARITIES AND EQUIPMENT
- Items tab (host): make items in the catalog. Each has a name, description,
  rarity, and a kind: Gear, Consumable, or Other. Rarities (names and colors) are
  set in the System tab, so they are part of system presets.
- Requirements: a character must meet every requirement (Level or any stat, at
  least a number) to equip an item. Requirements are checked against the
  character's own stats, never against item bonuses.
- Effects (applied automatically while equipped and requirements are met): bonus to
  a stat, a skill, armor class, max HP, speed, or initiative, and damage reduction.
  Every effect can have an "Only when" condition, for example damage reduction 2
  only when Constitution is 16 or more, so one artifact can unlock more at higher
  stats.
- Abilities: a piece of gear can grant abilities (cost, to hit, damage, uses per
  rest) that appear in the character's ability list while it is equipped, and work
  with the action limits and precision gate like any other ability.
- Consumables: set a heal formula (like 2d4+2), optional temporary HP, and an action
  cost. Using one heals the character sheet (capped at max HP) and uses one up.
  In combat it needs the player's turn and an action of that type.
- Giving items: use "Give to character" in the Items tab, or "Give item" on a
  sheet. Items can also be linked from shop items, enemy drops, and manual loot.
- Players equip, unequip, and use items from their Items tab. The host window checks
  the requirements and performs the change. Sheets show the effective stats, armor
  class, max HP, and damage reduction, with the bonus from items marked.
- Damage reduction applies to hits from enemy moves. The host's manual Damage buttons
  are raw changes and ignore it.
- Saving a character to a file includes the item definitions it carries, so artifacts
  travel with the character and are re-created in the other game.

BACKGROUND IMAGES AND GIFS
- Display > Background image lets you add pictures and GIFs (up to 25 MB each,
  12 kept) and switch between them. They are stored on your device only.
- Blur softens the picture, Fade mixes it toward your background color, and
  Panel opacity lets the picture show through cards and the header while keeping
  text on a readable surface. "No background" turns it off.
- Everyone sets their own background. It is not shared with other players.

DICE ANIMATION
- Dice rolls and d20 checks (including attack rolls and saves) tumble across the
  screen before landing on the result, with a caption underneath. Natural 20s
  and the highest number on a die glow green, and 1s glow red.
- Die shapes match the die: triangle d4, square d6, diamond d8, kite d10,
  pentagon d12, hexagon d20, and a circle for d50, d100, d1000 and custom dice.
- In the Dice tab the result appears when the dice land. The roll is sent to the
  host straight away.
- Turn it off in Display > "Animate dice rolls". It starts off for people whose
  device asks for reduced motion.

DISPLAY SETTINGS
- The Display button in the header opens the color editor. Pick what to change
  (background, panels, text, accent, highlights and more), then use the color
  wheel, the brightness and R/G/B sliders, or type a hex code.
- Presets: Default (follows your system), Dark, Light, High contrast, Parchment
  and Midnight. You can also change text size and font.
- It shows a contrast warning if text becomes hard to read.
- Settings apply to your own screen only and are saved on that device.

PRECISION GATE FOR ATTACKS
- In the Combat tab, "Precision gate" sets a minimum score (%) on the precision
  check that players must reach before an attack lands. 0 turns it off.
- When it is on, a player who presses Attack (or an attack ability) gets the
  precision check in a pop-up first. Reach the minimum and the attack rolls and
  resolves as normal. Miss it and the attack fails.
- "A failed check still uses the action" decides whether a failed attempt costs
  the action (and an ability use). It is on by default.
- Any ability can override the game setting: its "Precision gate %" box on the
  character sheet. Leave it blank to use the game setting, or enter 0 to exempt
  that ability. Abilities with no damage are never gated.
- The host window rejects attacks that arrive without a high enough score.
  Every attempt still shows in the roll log and goes to webhooks.

CUSTOM ACTIONS
- On the Encounter tab, players can type anything they want to try ("Try something
  else") and press Ask the host.
- The request appears at the top of your Combat tab, and the tab shows a count.
  Choose the action cost (main, sub, or none), add the rolls it checks (ability
  check, saving throw, skill check, or plain d20) with a minimum total for each,
  add an optional note, then Accept or Decline.
- On Accept the cost is spent, and the player gets Roll buttons. All rolls must
  reach their minimums to succeed. The result goes to the combat log.
- You decide what a success actually does; use the damage and heal buttons to
  apply it.

MUSIC QUEUE, FADES AND RELIABILITY
- Queue: use "Add to queue" on any song in the Music tab. Reorder with the arrows,
  remove, Shuffle, Clear. "Play the queue" starts the first song, and songs play
  one after another automatically (you can turn that off). "Repeat the queue"
  puts each finished song back at the end. "Next song" fades out the current one
  and starts the next.
- Fades: set Fade in, Fade out and the Gap between songs (seconds). Every song
  fades in when it starts or resumes and fades out before it ends, for you and for
  every player. A looping song only fades in. "Fade out and pause" ramps the music
  down smoothly and then pauses it.
- Downloads are now much more reliable. Each piece of a song is retried if the
  connection hiccups, finished pieces are kept if a download is interrupted, and
  the size is checked at the end. Uploads are read back and checked before the
  song appears in your library, so a song is never shared half-sent.
- Players download the next two queued songs in advance. The Music tab shows how
  many players have each song ready, and who is still waiting. If a player's
  download keeps failing their music bar shows a Retry button.
- The desktop window no longer slows its timers when it is behind other apps, so
  music stays in sync while you use other programs.

ACTIONS PER TURN
- Every character sheet and enemy has Main actions and Sub actions per turn
  (default 1 and 1). Change them on the sheet or enemy editor.
- Each ability or move has an action cost: Main action, Sub action, or Free /
  passive. Abilities with a damage formula can be used in combat.
- Each combatant gets a fresh set of actions when their turn starts. Players
  cannot use an ability once they are out of that type of action, and the host
  window enforces it. In the Combat tab, Main -/+ and Sub -/+ spend or give
  back an action, and "Auto-end turns" passes the turn when a player has none left.

MUSIC
- The Music tab (host) lets you add MP3, WAV, OGG, M4A, FLAC and other files your
  browser can play (up to 15 MB each). They are uploaded once and stay in the
  game's library until you delete them.
- Press Play and every connected player hears it in sync. Pause, stop, loop and
  seek all carry over. You have two volume sliders: yours, and one for players.
- Players get a music bar at the bottom of the page with their own volume slider
  and a Mute button. If their browser blocks sound, the bar shows
  "Tap to enable music".
- On iPhone and iPad the volume slider has no effect (Apple only allows the
  hardware buttons), but Mute still works.
- Music is saved in the "audio" folder next to the EXE.

THINGS TO KNOW
- The internet link uses Cloudflare's free "quick tunnel" service. Cloudflare
  describes it as for testing and development with no uptime guarantee, and it
  allows about 200 requests at once. That is plenty for a game table, but it can
  occasionally drop. If it does, press Go offline and Go online again.
- Anyone who has the link can open the page, so share it only with your players.
  The game code only sorts players into games; there are no passwords.
- Only the EXE window can host. Opening the address in a normal browser always
  joins as a player, even on the same computer.
- If the build fails with "Cannot create symbolic link", turn on Windows
  Developer Mode (Settings > For developers) or run build.bat as administrator.
- To change the local port, set the TK_PORT environment variable before launching.
