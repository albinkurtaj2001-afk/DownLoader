# YouTube Downloader

A full-stack application for downloading YouTube videos as MP3 or MP4 files with a beautiful, modern UI.

## Features

- 🎵 Download YouTube videos as MP3 (audio only)
- 🎬 Download YouTube videos as MP4 (video)
- 🖼️ Preview video information with thumbnail
- 💅 Beautiful, modern UI with gradient design
- ⚡ Fast and efficient downloads
- 📱 Responsive design for mobile and desktop

## Prerequisites

Before running this application, make sure you have:

- Node.js (v14 or higher)
- npm or yarn
- [yt-dlp](https://github.com/yt-dlp/yt-dlp) installed on your system

### Installing yt-dlp

**macOS:**
```bash
brew install yt-dlp
```

**Linux:**
```bash
sudo curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp
sudo chmod a+rx /usr/local/bin/yt-dlp
```

**Windows:**
Download from [yt-dlp releases](https://github.com/yt-dlp/yt-dlp/releases) and add to PATH.

## Installation

1. Clone the repository or navigate to the project directory

2. Install all dependencies:
```bash
npm run install-all
```

This will install dependencies for both the server and client.

## Running the Application

### Development Mode (Recommended)

Run both server and client concurrently:
```bash
npm run dev
```

This will start:
- Backend server on `http://localhost:5000`
- React frontend on `http://localhost:3000`

### Production Mode

Run server and client separately:

Terminal 1 (Backend):
```bash
npm run server
```

Terminal 2 (Frontend):
```bash
npm run client
```

## Usage

1. Open your browser and go to `http://localhost:3000`
2. Paste a YouTube URL in the input field
3. Click "Get Info" to preview video information
4. Select your preferred format (MP3 or MP4)
5. Click "Download" to start the download
6. The file will be downloaded to your Downloads folder

## Project Structure

```
youtube-downloader/
├── client/              # React frontend
│   ├── public/
│   ├── src/
│   │   ├── App.js      # Main app component
│   │   ├── App.css     # Styles
│   │   └── index.js    # Entry point
│   └── package.json
├── server/             # Node.js backend
│   ├── index.js        # Express server
│   ├── temp/           # Temporary download storage
│   └── package.json
└── package.json        # Root package file
```

## Technologies Used

### Frontend
- React 18
- Axios for API calls
- Modern CSS with gradients and animations

### Backend
- Node.js
- Express
- yt-dlp for video downloads
- CORS for cross-origin requests

## Notes

- Downloaded files are temporarily stored on the server and automatically deleted after download
- Old temporary files are cleaned up every 10 minutes
- The server supports both MP3 (audio) and MP4 (video) downloads
- Uses UUID-based identification for tracking downloads
- Make sure you have sufficient disk space for downloads

## License

MIT

## Support

For issues or questions, please open an issue on the repository.
