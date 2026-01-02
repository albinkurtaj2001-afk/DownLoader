const express = require('express');
const cors = require('cors');
const { exec, spawn } = require('child_process');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5001;
const NODE_ENV = process.env.NODE_ENV || 'development';

app.use(cors({
  exposedHeaders: ['Content-Disposition']
}));
app.use(express.json());

// Helper function to sanitize filename
const sanitizeFilename = (title) => {
  return title.trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '_');
};

// Helper function to log progress
const logProgress = (source, data) => {
  const msg = data.toString().trim();
  if (msg.includes('[download]')) {
    process.stdout.write(`\r${msg}`);
  } else if (msg) {
    console.log(`[${source}] ${msg}`);
  }
};

// Endpoint to get video info
app.post('/api/video-info', (req, res) => {
  const { url } = req.body;

  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  const command = `yt-dlp --print "%(title)s" --print "%(duration)s" --print "%(thumbnail)s" "${url}"`;

  exec(command, (err, stdout) => {
    if (err) {
      console.error('Error getting video info:', err);
      return res.status(500).json({ error: 'Failed to get video information' });
    }

    const [title, duration, thumbnail] = stdout.trim().split('\n');
    res.json({
      title: title || 'Unknown',
      duration: parseInt(duration) || 0,
      thumbnail: thumbnail || ''
    });
  });
});

// Endpoint to download and stream video/audio
app.get('/api/download', (req, res) => {
  const { url, format } = req.query;

  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  const downloadFormat = format || 'mp3';
  console.log(`📥 Download request: ${downloadFormat.toUpperCase()}`);

  // Get video title for filename
  exec(`yt-dlp --print "%(title)s" --no-playlist "${url}"`, (err, stdout) => {
    if (err) {
      console.error('Error getting title:', err);
      return res.status(500).json({ error: 'Failed to get video information' });
    }

    const rawTitle = stdout.trim();
    const filename = `${sanitizeFilename(rawTitle)}.${downloadFormat}`;
    console.log(`📝 Raw title: "${rawTitle}"`);
    console.log(`📄 Sanitized filename: "${filename}"`);

    // Set response headers
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', downloadFormat === 'mp3' ? 'audio/mpeg' : 'video/mp4');
    console.log(`📤 Headers set - Content-Disposition: attachment; filename="${filename}"`);
    console.log(`📤 Content-Type: ${downloadFormat === 'mp3' ? 'audio/mpeg' : 'video/mp4'}`);

    if (downloadFormat === 'mp3') {
      // MP3: Stream through ffmpeg for real-time conversion
      console.log('🎵 Starting MP3 pipeline: yt-dlp → ffmpeg → client');

      const ytdlp = spawn('yt-dlp', ['-f', 'bestaudio', '--no-playlist', '-o', '-', url]);
      const ffmpeg = spawn('ffmpeg', ['-i', 'pipe:0', '-f', 'mp3', '-ab', '192k', '-vn', 'pipe:1']);

      ytdlp.stdout.pipe(ffmpeg.stdin);
      ffmpeg.stdout.pipe(res);

      ytdlp.stderr.on('data', (data) => logProgress('yt-dlp', data));
      ffmpeg.stderr.on('data', (data) => logProgress('ffmpeg', data));

      ytdlp.on('error', (err) => {
        console.error('❌ yt-dlp error:', err);
        ffmpeg.kill();
      });

      ffmpeg.on('error', (err) => {
        console.error('❌ ffmpeg error:', err);
        ytdlp.kill();
      });

      ffmpeg.on('close', (code) => {
        console.log(code === 0 ? '\n✅ MP3 completed' : `\n❌ Failed (code ${code})`);
      });

      req.on('close', () => {
        console.log('⚠️  Client disconnected');
        ytdlp.kill();
        ffmpeg.kill();
      });
    } else {
      // MP4: Direct streaming
      console.log('🎬 Starting MP4 stream');

      const ytdlp = spawn('yt-dlp', [
        '-f', 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
        '--merge-output-format', 'mp4',
        '--no-playlist',
        '-o', '-',
        url
      ]);

      ytdlp.stdout.pipe(res);
      ytdlp.stderr.on('data', (data) => logProgress('yt-dlp', data));

      ytdlp.on('error', (err) => {
        console.error('❌ yt-dlp error:', err);
      });

      ytdlp.on('close', (code) => {
        console.log(code === 0 ? '\n✅ MP4 completed' : `\n❌ Failed (code ${code})`);
      });

      req.on('close', () => {
        console.log('⚠️  Client disconnected');
        ytdlp.kill();
      });
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📦 Environment: ${NODE_ENV}`);
});
