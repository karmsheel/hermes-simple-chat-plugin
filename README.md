# Hermes Simple Chat Plugin

A clean, beginner-friendly chat interface for [Hermes Agent](https://github.com/NousResearch/hermes-agent) — brings Claude.ai-style messaging right into the dashboard.

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

---

## 🚀 Quick Start

### Installation

1. **Prerequisites**
   - Hermes Agent installed and running
   - Gateway active (`hermes gateway`)
   - API Server enabled (`API_SERVER_ENABLED=true` in `~/.hermes/.env`)

2. **Copy plugin to your Hermes plugins directory**

   ```bash
   mkdir -p ~/.hermes/plugins
   cp -r simple-chat ~/.hermes/plugins/
   ```

3. **Restart the gateway** (backend routes mount at startup)

   ```bash
   hermes gateway restart
   ```

4. **Rescan plugins in dashboard**

   ```bash
   curl http://127.0.0.1:9119/api/dashboard/plugins/rescan
   ```

5. **Open your dashboard** at http://localhost:9119 and click the **Chat** tab!

---

## ✨ Features

- **Claude.ai-style UI** — clean, centered, bubble-based chat
- **Slash command support** — `/new`, `/model`, `/status`, `/retry`, `/usage`, `/help`, etc.
- **Markdown rendering** — code blocks, bold, italic, links
- **Typing indicator** — animated dots while waiting
- **Theme-aware** — inherits dashboard colors automatically
- **Full Hermes integration** — all tools, memory, skills accessible via chat

---

## 🎯 How It Works

The plugin architecture:

```
User message → Plugin Frontend (React)
                ↓ SDK.fetchJSON()
Plugin Backend (FastAPI) → Reads API_SERVER_KEY from ~/.hermes/.env
                ↓ httpx.post()
Hermes API Server (http://127.0.0.1:8642/v1/chat/completions)
                ↓
Hermes Agent processes (tools, memory, context)
                ↓
Response flows back through same path
```

---

## 📁 Plugin Structure

```
simple-chat/
├── dashboard/
│   ├── manifest.json      # Plugin configuration
│   ├── dist/
│   │   ├── index.js       # React chat UI (IIFE bundle)
│   │   └── style.css      # Styling
│   └── plugin_api.py      # FastAPI backend proxy
└── README.md
```

---

## ⚙️ Configuration

### API Server Key

The plugin uses your existing Hermes API server credentials from `~/.hermes/.env`:

```bash
API_SERVER_ENABLED=true
API_SERVER_KEY=your-secret-key-here
```

If not set, the plugin will show an error. Add these lines and restart the gateway.

---

## 🎨 Customization

### Change Tab Position

Edit `dashboard/manifest.json`:

```json
"tab": {
  "path": "/chat",
  "position": "before:sessions"   // or "after:logs", "end", etc.
}
```

Then rescan: `curl http://127.0.0.1:9119/api/dashboard/plugins/rescan`

---

### Change Icon

Use any [Lucide icon](https://lucide.dev/icons/) name in the manifest:

```json
"icon": "MessageSquare"   // or "Sparkles", "Terminal", "Zap", etc.
```

---

## 🔧 Development

### Local Changes

After editing files, you need to:

1. **Restart gateway** (for backend changes in `plugin_api.py`)
   ```bash
   hermes gateway restart
   ```

2. **Rescan plugins** (for frontend changes)
   ```bash
   curl http://127.0.0.1:9119/api/dashboard/plugins/rescan
   ```

3. **Hard refresh browser** (Ctrl+Shift+R) to clear cache

---

### Adding Streaming

The current version uses non-streaming requests (waits for full response). To add streaming:

1. Modify `plugin_api.py` to use `stream=True` and return `StreamingResponse`
2. Update frontend `index.js` to consume SSE with `ReadableStream` reader
3. Render tokens incrementally as they arrive

See the [Hermes Plugin SDK docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/extending-the-dashboard) for details.

---

## 📋 Slash Commands

All standard Hermes slash commands work:

| Command | Description |
|---------|-------------|
| `/new` or `/reset` | Start fresh conversation |
| `/model [provider:model]` | Show/change model |
| `/retry` | Retry last message |
| `/undo` | Remove last exchange |
| `/status` | Show session info |
| `/usage` | Show token usage |
| `/help` | Show all commands |
| `/<skill-name>` | Invoke installed skill |

Plus any custom skills you've installed!

---

## 🐛 Troubleshooting

### Plugin tab doesn't appear
1. Check gateway is running: `hermes gateway status`
2. Rescan plugins: `curl http://127.0.0.1:9119/api/dashboard/plugins/rescan`
3. Restart gateway if backend routes not mounted: `hermes gateway restart`

### Backend returns 404 on `/api/plugins/simple-chat/chat`
- Gateway must be restarted after plugin installation (backend routes mount at startup only)
- Verify `plugin_api.py` exists and has no syntax errors: `python3 -m py_compile ~/.hermes/plugins/simple-chat/dashboard/plugin_api.py`

### Error: `API_SERVER_KEY not configured`
- Set `API_SERVER_ENABLED=true` and `API_SERVER_KEY=...` in `~/.hermes/.env`
- Restart gateway

### CORS errors
- This plugin uses a backend proxy, so CORS shouldn't occur. If it does, backend route isn't mounted.

---

## 📜 License

MIT — feel free to modify and redistribute.

---

## 🙏 Credits

Built for the [Hermes Agent](https://github.com/NousResearch/hermes-agent) community. Inspired by Claude.ai's clean interface.

---

## 🔗 Links

- [Hermes Agent Docs](https://hermes-agent.nousresearch.com/docs/)
- [Plugin SDK Reference](https://hermes-agent.nousresearch.com/docs/user-guide/features/extending-the-dashboard)
- [GitHub Repo](https://github.com/karmsheel/hermes-simple-chat-plugin)
