import React, { useState } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

function App() {
  const [url, setUrl] = useState('');
  const [format, setFormat] = useState('mp3');
  const [loading, setLoading] = useState(false);
  const [videoInfo, setVideoInfo] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleGetInfo = async () => {
    if (!url) {
      setError('Please enter a YouTube URL');
      return;
    }

    setLoading(true);
    setError('');
    setVideoInfo(null);

    try {
      const response = await axios.post(`${API_URL}/api/video-info`, { url });
      setVideoInfo(response.data);
    } catch (err) {
      setError('Failed to get video information. Please check the URL.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!url) {
      setError('Please enter a YouTube URL');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('Downloading... Please wait!');

    const downloadUrl = `${API_URL}/api/download?url=${encodeURIComponent(url)}&format=${format}`;
    console.log('📥 Download URL:', downloadUrl);

    try {
      const response = await fetch(downloadUrl);
      
      console.log('📡 Response status:', response.status);
      console.log('📋 Response headers:', [...response.headers.entries()]);
      
      if (!response.ok) {
        throw new Error('Download failed');
      }

      // Extract filename from headers
      const disposition = response.headers.get('Content-Disposition');
      console.log('🏷️  Content-Disposition header:', disposition);
      
      let filename = `download.${format}`;
      if (disposition) {
        const filenameMatch = disposition.match(/filename="([^"]+)"/);
        console.log('🔍 Filename match:', filenameMatch);
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1];
        }
      }
      console.log('📄 Final filename:', filename);

      // Download as blob
      console.log('⏳ Downloading blob...');
      const blob = await response.blob();
      console.log(`💾 Blob size: ${(blob.size / 1024 / 1024).toFixed(2)} MB`);
      
      // Create download link
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);

      console.log('✅ Download triggered successfully');
      setSuccess(`✅ Downloaded: ${filename}`);
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      console.error('❌ Download error:', err);
      setError('Failed to download video. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="App">
      <div className="container">
        <div className="header">
          <div className="logo">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M23 7l-7 5 7 5V7z" />
              <rect x="1" y="5" width="15" height="14" rx="2" />
            </svg>
          </div>
          <h1>YouTube Downloader</h1>
          <p className="subtitle">Download YouTube videos as MP3 or MP4</p>
        </div>

        <div className="input-section">
          <div className="input-wrapper">
            <input
              type="text"
              placeholder="Paste YouTube URL here..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleGetInfo()}
              disabled={loading}
            />
            <button 
              className="btn-info" 
              onClick={handleGetInfo}
              disabled={loading || !url}
            >
              Get Info
            </button>
          </div>

          <div className="format-selector">
            <label className={`format-option ${format === 'mp3' ? 'active' : ''}`}>
              <input
                type="radio"
                name="format"
                value="mp3"
                checked={format === 'mp3'}
                onChange={(e) => setFormat(e.target.value)}
                disabled={loading}
              />
              <span className="format-icon">🎵</span>
              <span>MP3 Audio</span>
            </label>
            <label className={`format-option ${format === 'mp4' ? 'active' : ''}`}>
              <input
                type="radio"
                name="format"
                value="mp4"
                checked={format === 'mp4'}
                onChange={(e) => setFormat(e.target.value)}
                disabled={loading}
              />
              <span className="format-icon">🎬</span>
              <span>MP4 Video</span>
            </label>
          </div>
        </div>

        {videoInfo && (
          <div className="video-info">
            {videoInfo.thumbnail && (
              <img src={videoInfo.thumbnail} alt="Video thumbnail" className="thumbnail" />
            )}
            <div className="video-details">
              <h3>{videoInfo.title}</h3>
              {videoInfo.duration > 0 && (
                <p className="duration">Duration: {formatDuration(videoInfo.duration)}</p>
              )}
            </div>
          </div>
        )}

        {error && (
          <div className="message error">
            <span className="icon">⚠️</span>
            {error}
          </div>
        )}

        {success && (
          <div className="message success">
            <span className="icon">✅</span>
            {success}
          </div>
        )}

        {loading && (
          <div className="loading">
            <div className="spinner"></div>
            <p>Processing... Please wait</p>
          </div>
        )}

        <button
          className="btn-download"
          onClick={handleDownload}
          disabled={loading || !url}
        >
          {loading ? 'Downloading...' : `Download as ${format.toUpperCase()}`}
        </button>

        <div className="footer">
          <p>💡 Tip: You can download videos in MP3 (audio only) or MP4 (video) format</p>
        </div>
      </div>
    </div>
  );
}

export default App;
