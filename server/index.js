const express = require('express');
const cors = require('cors');
const { exec, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5001;
const NODE_ENV = process.env.NODE_ENV || 'development';

const VALID_AUDIO_BITRATES = ['128k', '192k', '256k', '320k'];
const VALID_VIDEO_QUALITIES = ['720', '1080', 'best'];

app.use(cors({
  exposedHeaders: ['Content-Disposition']
}));
app.use(express.json());

const sanitizeFilename = (title) => {
  return title.trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '_');
};

const logProgress = (source, data) => {
  const msg = data.toString().trim();
  if (msg.includes('[download]')) {
    process.stdout.write(`\r${msg}`);
  } else if (msg) {
    console.log(`[${source}] ${msg}`);
  }
};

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

app.get('/api/download', (req, res) => {
  const { url, format, quality } = req.query;

  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  const downloadFormat = format || 'mp3';
  const audioBitrate = VALID_AUDIO_BITRATES.includes(quality) ? quality : '320k';
  const videoQuality = VALID_VIDEO_QUALITIES.includes(quality) ? quality : '1080';

  console.log(`📥 Download request: ${downloadFormat.toUpperCase()}`);
  console.log(`🎚️  Quality: ${downloadFormat === 'mp3' ? audioBitrate : videoQuality}`);

  exec(`yt-dlp --print "%(title)s" --no-playlist "${url}"`, (err, stdout) => {
    if (err) {
      console.error('Error getting title:', err);
      return res.status(500).json({ error: 'Failed to get video information' });
    }

    const rawTitle = stdout.trim();
    const filename = `${sanitizeFilename(rawTitle)}.${downloadFormat}`;
    console.log(`📝 Raw title: "${rawTitle}"`);
    console.log(`📄 Sanitized filename: "${filename}"`);

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', downloadFormat === 'mp3' ? 'audio/mpeg' : 'video/mp4');

    if (downloadFormat === 'mp3') {
      console.log(`🎵 Starting MP3 pipeline (${audioBitrate}): yt-dlp → ffmpeg → client`);

      const ytdlp = spawn('yt-dlp', ['-f', 'bestaudio/best', '--no-playlist', '-o', '-', url]);
      const ffmpeg = spawn('ffmpeg', [
        '-i', 'pipe:0',
        '-f', 'mp3',
        '-ab', audioBitrate,
        '-vn',
        'pipe:1'
      ]);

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
      // MP4: download to temp file first since yt-dlp can't merge video+audio to stdout
      const tmpId = crypto.randomBytes(8).toString('hex');
      const tmpFile = path.join(os.tmpdir(), `ytdl-${tmpId}.mp4`);

      let formatStr;
      if (videoQuality === 'best') {
        formatStr = 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio/best';
      } else {
        formatStr = `bestvideo[height<=${videoQuality}][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=${videoQuality}]+bestaudio/best`;
      }

      console.log(`🎬 Starting MP4 download (${videoQuality === 'best' ? 'best' : videoQuality + 'p'}) → temp file`);

      const ytdlp = spawn('yt-dlp', [
        '-f', formatStr,
        '--merge-output-format', 'mp4',
        '--no-playlist',
        '-o', tmpFile,
        url
      ]);

      ytdlp.stderr.on('data', (data) => logProgress('yt-dlp', data));
      ytdlp.stdout.on('data', (data) => logProgress('yt-dlp', data));

      let aborted = false;
      req.on('close', () => {
        if (!res.writableFinished) {
          aborted = true;
          console.log('⚠️  Client disconnected');
          ytdlp.kill();
          fs.unlink(tmpFile, () => {});
        }
      });

      ytdlp.on('close', (code) => {
        if (aborted) return;

        if (code !== 0) {
          console.log(`\n❌ Failed (code ${code})`);
          fs.unlink(tmpFile, () => {});
          if (!res.headersSent) {
            return res.status(500).json({ error: 'Download failed' });
          }
          return res.end();
        }

        console.log('\n✅ MP4 download complete, streaming to client...');
        const stat = fs.statSync(tmpFile);
        res.setHeader('Content-Length', stat.size);

        const fileStream = fs.createReadStream(tmpFile);
        fileStream.pipe(res);
        fileStream.on('end', () => {
          console.log('✅ MP4 sent to client');
          fs.unlink(tmpFile, () => {});
        });
        fileStream.on('error', (err) => {
          console.error('❌ File stream error:', err);
          fs.unlink(tmpFile, () => {});
          res.end();
        });
      });
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📦 Environment: ${NODE_ENV}`);
});
