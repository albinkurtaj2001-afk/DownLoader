# YouTube Downloader

A full-stack application for downloading YouTube videos as MP3 or MP4 files with a modern UI.

## Features

- 🎵 Download as MP3 with selectable audio quality (128k / 192k / 256k / 320k)
- 🎬 Download as MP4 with selectable video quality (720p / 1080p / Best)
- 🖼️ Preview video info and thumbnail before downloading
- 📱 Responsive design for mobile and desktop

## Prerequisites

- **Node.js** v14+
- **[yt-dlp](https://github.com/yt-dlp/yt-dlp)** — downloads the video/audio from YouTube
- **[ffmpeg](https://ffmpeg.org/)** — converts audio to MP3

### Installing yt-dlp

**Linux (release binary — recommended):**
```bash
mkdir -p ~/.local/bin
wget https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -O ~/.local/bin/yt-dlp
chmod a+rx ~/.local/bin/yt-dlp
```
Make sure `~/.local/bin` is in your `PATH`. Add this to your `~/.bashrc` if it isn't:
```bash
export PATH="$HOME/.local/bin:$PATH"
```

**macOS:**
```bash
brew install yt-dlp
```

**Windows:**
Download `yt-dlp.exe` from [yt-dlp releases](https://github.com/yt-dlp/yt-dlp/releases/latest) and add the folder to your PATH.

### Installing ffmpeg

**Linux (Debian/Ubuntu):**
```bash
sudo apt install ffmpeg
```

**macOS:**
```bash
brew install ffmpeg
```

**Windows:**
Download from [ffmpeg.org](https://ffmpeg.org/download.html) and add to PATH.

## Installation

1. Clone the repository
2. Install all dependencies:
```bash
npm run install-all
```

3. Create environment files from the examples:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

## Running the Application

### Development Mode (Recommended)

```bash
npm run dev
```

This starts:
- Backend server on `http://localhost:5001`
- React frontend on `http://localhost:3000`

### Run Separately

Terminal 1 (Backend):
```bash
npm run server
```

Terminal 2 (Frontend):
```bash
npm run client
```

## Usage

1. Open `http://localhost:3000` in your browser
2. Paste a YouTube URL and click **Get Info** to preview
3. Choose format (MP3 or MP4)
4. Choose quality (bitrate for audio, resolution for video)
5. Click **Download**

## Updating yt-dlp and ffmpeg

YouTube frequently changes its internal APIs. When downloads start failing (you'll typically see errors like `Requested format is not available` or `SABR streaming` warnings in the server logs), **yt-dlp needs to be updated**.

### Updating yt-dlp

**Linux (release binary):**
```bash
wget https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -O ~/.local/bin/yt-dlp
chmod a+rx ~/.local/bin/yt-dlp
```

Or if yt-dlp's self-update works for your installation:
```bash
yt-dlp -U
```

**macOS:**
```bash
brew upgrade yt-dlp
```

**Windows:**
Download the latest `yt-dlp.exe` from [releases](https://github.com/yt-dlp/yt-dlp/releases/latest) and replace the old one.

### Verify your versions
```bash
yt-dlp --version
ffmpeg -version
```

### Common symptoms of an outdated yt-dlp

| Error / symptom | Cause |
|---|---|
| `Requested format is not available` | YouTube changed streaming formats |
| `SABR streaming` warning | YouTube forced a new streaming protocol |
| Downloads start but produce empty/corrupt files | Extraction worked but format URLs expired or changed |
| `Unable to extract` errors | YouTube changed its page structure |

**Rule of thumb:** if downloads suddenly stop working and the app was fine before, update yt-dlp first — it fixes the issue 95% of the time.

### Updating ffmpeg

ffmpeg rarely needs updating for this use case, but if you want to:

**Linux:**
```bash
sudo apt update && sudo apt upgrade ffmpeg
```

**macOS:**
```bash
brew upgrade ffmpeg
```

## Project Structure

```
DownLoader/
├── client/              # React frontend
│   ├── src/
│   │   ├── App.js       # Main component with quality selectors
│   │   ├── App.css      # Styles
│   │   └── index.js     # Entry point
│   ├── .env.example
│   └── package.json
├── server/              # Node.js/Express backend
│   ├── index.js         # API server, yt-dlp + ffmpeg pipeline
│   ├── .env.example
│   └── package.json
└── package.json         # Root — orchestrates both with concurrently
```

## Technologies

- **Frontend:** React 18, Axios
- **Backend:** Node.js, Express, child_process (spawns yt-dlp and ffmpeg)
- **Tools:** yt-dlp (YouTube extraction), ffmpeg (audio conversion)

## License

MIT
