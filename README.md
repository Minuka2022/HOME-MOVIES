# Movies on a home network

For setup, service management and recovery see [the Claude Code handoff](CLAUDE.md). Verify a running server with `node check.mjs http://127.0.0.1:8080` from the project root.

Extract the entire Movies folder to the SSD. Choose one way to start it.

## Native Node.js (recommended for low overhead)
Install Node.js 24 or newer from https://nodejs.org/ on the server. Windows users can double-click Start.cmd. On Windows or Linux run node server.mjs from the Movies directory. No npm install is needed. Leave the terminal running. Ctrl+C stops the server.

For Windows auto-start use Task Scheduler to run node.exe with the full quoted path to server.mjs as its argument at startup. Use a standard user account. Set the working directory to the extracted Movies directory.

## Docker Compose
If Docker is already running, use docker compose up -d --build in this directory. The restart policy starts Movies when Docker starts unless manually stopped. Use docker compose down to remove the container.

## Connect
Open http://localhost:8080 on the server. On another device on the same trusted network open http://SERVER-IP:8080 using the server's private IPv4 address (ipconfig on Windows or hostname -I on Linux). Allow inbound TCP 8080 only from the private local subnet if required. There is no login or TLS. Do not forward this port to the internet.
Native node uses HOST and PORT environment variables, defaulting to 0.0.0.0 and 8080. Use HOST=127.0.0.1 for a local-only preview. In Compose change the first port number to change the host port.

## Use
Select a poster to see details. Search by title or paste an IMDb ID like tt15239678 or numeric TMDB movie ID. Numeric input opens by ID. My List and recently opened movies are stored per browser and site address. Recently opened tracks player launches, not playback position.

36 starter movies have local metadata and artwork from Cinemeta and Metahub. Title searches go to Cinemeta, with up to 32 searches cached in server memory for 15 minutes. Online artwork comes from Metahub. Playback uses the external https://vidsrc.mov/ embed and requires internet on the viewing device. The app does not host or transcode video, scan disks or periodically refresh data. No HDD folder is required.

Use only content you have permission to stream. The external player can display ads and collect usage data. Avoid downloads or sign-in prompts. If a title fails, check connectivity and try another authorized ID. Provider restrictions and browser settings may prevent playback. The server cannot guarantee title availability.


## Playback and pop-up controls
VidSrc rejects sandboxed iframes. In a normal browser Movies asks before loading the unsandboxed player once per tab session. Keep your browser pop-up blocker enabled. Third-party ads, redirects and pop-ups remain possible.

For stricter control, use the optional desktop viewer on the computer you watch on. The server does not need Electron. Install Node.js 24 or later on the viewing computer, open a terminal in the viewer folder and run npm ci once. The first launch may download the Electron runtime. Run npm start to open Movies with the local server. To connect to another computer, set MOVIES_URL to the trusted server address first. For example, in PowerShell replace the example address below with your server's IP.

    $env:MOVIES_URL='http://192.168.1.50:8080'
    npm start

The viewer denies new windows, main-page navigation initiated by web content, downloads and JavaScript dialogs. It cannot remove advertising inside the external frame or stream. It has a separate watchlist from your browser. Close the viewer after watching. Keep the viewer runtime updated.
The viewer also limits third-party scripts and frames to the playback hosts observed during testing. Source changes may cause some titles to fail. This filter is specific to the desktop viewer.
