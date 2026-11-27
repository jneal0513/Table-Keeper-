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
