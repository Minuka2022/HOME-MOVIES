# Movies | Claude Code server handoff

Movies is a private home cinema web app. This repository contains the application, not a running deployment. A public source repository does not require public hosting. Keep the service on a trusted home LAN. It has no login or TLS.

## When asked to deploy

1. Inspect the host OS, available service manager, Node version, LAN address, free port and SSD location. Check for an existing Movies service and uncommitted changes. Preserve unrelated workloads. The target is a 10th-generation Core i5 desktop with a small SSD and a separate HDD. RAM and OS are unconfirmed.
2. Prefer a single native Node.js 24+ process on the SSD. No root package install, database, API key, video storage, transcoder, GPU, scheduled scan or background worker is needed. Leave the HDD alone. Install Electron only on a viewing device that needs it.
3. Test on loopback first. Use a free port if 8080 is occupied. Never stop another application to free a port. After testing, bind to a stable private LAN IP where practical. Limit inbound TCP access to the trusted subnet. Avoid public tunnels, router forwarding and public reverse proxies.
4. Choose one start method below. Verify restart and access from another device when possible. Report the commit, install path, service name, startup method, LAN URL, tests actually run and anything still unverified. Do not claim a successful stream based on an HTTP 200.

## First run

From a new working directory, if no checkout exists, run the following.

    git clone https://github.com/Minuka2022/HOME-MOVIES.git
    cd HOME-MOVIES
    git rev-parse --short HEAD
    node --version
    node --check server.mjs

For Linux or macOS, run this foreground test.

    HOST=127.0.0.1 PORT=8080 node server.mjs

For Windows PowerShell, run these commands.

    $env:HOST='127.0.0.1'
    $env:PORT='8080'
    node server.mjs

In another terminal at the repository root, run the verification commands below. Stop the foreground test with Ctrl+C before starting a service on that address. Environment variables must be provided by the shell or service manager. There is no automatic .env loader. HOST defaults to 0.0.0.0 and PORT defaults to 8080. The console prints localhost even when bound elsewhere.

## Permanent startup

**Linux with systemd.** Example unit for /etc/systemd/system/movies.service. Replace the account, paths, IP and port with values verified on this host. Use a non-root service account with read access. Confirm the node path with command -v node. Use a reserved LAN address for a fixed binding.

    [Unit]
    Description=Movies home cinema
    Wants=network-online.target
    After=network-online.target

    [Service]
    User=movies
    WorkingDirectory=/opt/movies
    Environment=HOST=192.168.1.50
    Environment=PORT=8080
    ExecStart=/usr/bin/node /opt/movies/server.mjs
    Restart=on-failure
    RestartSec=10
    NoNewPrivileges=true

    [Install]
    WantedBy=multi-user.target

After installing the unit, run sudo systemctl daemon-reload and sudo systemctl enable --now movies. Inspect systemctl status movies and journalctl -u movies -n 50. Use sudo systemctl restart movies after updates. Stop automatic startup with sudo systemctl disable --now movies.

**Windows.** Start.cmd runs a foreground server. For boot startup, use Task Scheduler with a standard account, a startup trigger, the full node.exe path, the quoted absolute server.mjs path as its argument and the checkout as the working directory. Configure restart on failure and disable the task time limit. If a custom HOST or PORT is needed, set it in a dedicated launcher for that task. Restrict the firewall rule to the private profile and trusted subnet. Check task history and verify the URL after startup. Stop or disable only the Movies task for maintenance.

**Docker Compose.** Use this alternative if Docker is already running. The supplied mapping publishes port 8080 on all host interfaces by default. To limit the host binding, replace the ports entry locally with a verified address such as "192.168.1.50:8080:8080". Keep the container listening on 0.0.0.0. Run docker compose config --quiet, docker compose up -d --build, docker compose ps and docker compose logs --tail 50 movies. The service uses unless-stopped. Run docker compose down to stop it. No volume is required. Run check.mjs from a Node-equipped checkout outside the container.

## Acceptance checks

Replace the origin below with the actual listening address. A LAN-only binding need not respond on loopback.

    node check.mjs http://127.0.0.1:8080
    node check.mjs http://127.0.0.1:8080 --online

The first command compares the served HTML, CSS, JavaScript and catalog against the checkout and checks every starter image. The second also checks Inception through /search, which may use a cached result. Both exit nonzero on failure. With no Node on a client, open the LAN URL and verify the home page, posters and search manually.

- Try title search and direct ID tt15239678. Save a film, reload and confirm My List persists. Check that closing playback stops the player. Recently opened records launches only.
- On a viewing device, use a movie you are authorized to stream. Verify advancing video, sound, seeking, fullscreen, close and reopen. Observe extra windows, redirects, dialogs and in-frame ads separately. Never follow a payment or download prompt.
- For idle performance, record process CPU and resident memory after the app settles. Check disk activity during viewing. The earlier development test showed about 57 MiB working set and no measured CPU time increase over six idle seconds. It did not measure server wattage. Use a power meter for actual watts.

## Architecture and failure isolation

| Component | Responsibility |
| --- | --- |
| server.mjs | Node built-ins serve allowlisted files and GET /search?q=TITLE. Cinemeta timeout is 7 seconds. Up to 32 queries stay in memory for 15 minutes each. Restart clears the cache. |
| public/index.html, style.css, app.js | Browser UI, search after 450 ms, ID lookup, movie details, history and external player. |
| public/movies.json and public/art | 36 starter movies and 46 images. The first five require a backdrop and logo as well as a poster. |
| viewer/main.cjs and preload.cjs | Optional Electron desktop viewer with a separate profile, denied new windows and restricted scripts and frames. |
| check.mjs | Manual deployment verification. It does not run continuously. |

The server sends title queries to v3-cinemeta.strem.io. A 503 indicates remote search failure. Check outbound HTTPS and DNS from the server. Local titles and direct IDs still work. Online artwork loads from images.metahub.space on the client. The advertised VidSrc catalog returned 404 during development, so the app uses Cinemeta.

The client connects directly to https://vidsrc.mov/embed/movie/{id}. The server never handles movie bytes. A working catalog with failed video points first to the viewing device, browser settings or provider availability. The provider rejected iframe sandboxing in testing. Browser playback therefore requires an explicit per-tab confirmation before loading the external frame. Browser pop-up settings apply. Do not promise ad-free playback.

For stricter blocking on a desktop client, follow README.md and set MOVIES_URL to the server origin before launching viewer/Watch.cmd or npm start from viewer. The default is the viewing machine's own loopback. The viewer blocks new windows, downloads, script dialogs and main-page redirects and limits script and frame hosts. Source changes can break playback. Preserve isolation and review any proposed host changes individually. In-frame advertising remains possible.

During development Dune Part Two played for about 18 seconds in Chrome and 12.5 seconds in the filtered viewer. An earlier viewer test displayed a deceptive payment overlay. It was absent in the final short test and a deliberate new-window attempt was denied. These samples do not establish full-film playback or future ad behavior.

## State, upgrades and recovery

Watchlist and history live in localStorage keys saved and recent, scoped to the client profile and origin. Changing scheme, hostname or port can make lists appear empty. Keep the LAN URL stable. Clearing site data removes those lists. No server database needs migration.

Before updates record git rev-parse HEAD, git status --short and any local service or Compose settings. Keep a copy of the working release. With a clean checkout use git pull --ff-only, repeat the checks, then restart the selected service or rebuild Compose. Verify again against the running release. If an update fails, point the service back at the saved release or rebuild from the prior commit in a separate checkout. Preserve local changes and client data.
