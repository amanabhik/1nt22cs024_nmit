import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [urls, setUrls] = useState(['']);
  const [customCode, setCustomCode] = useState('');
  const [validityMinutes, setValidityMinutes] = useState(30);
  const [shortenedUrls, setShortenedUrls] = useState([]);

  useEffect(() => {
    fetchUrls();
  }, []);

  const fetchUrls = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/urls');
      const data = await response.json();
      setShortenedUrls(data);
    } catch (error) {
      console.error('Error fetching URLs:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Filter out empty URLs
      const validUrls = urls.filter(url => url.trim() !== '');
      
      if (validUrls.length === 0) {
        alert('Please enter at least one URL');
        return;
      }
      
      const response = await fetch('http://localhost:5000/api/shorten-batch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          urls: validUrls,
          customCode: customCode || undefined,
          validityMinutes: parseInt(validityMinutes)
        }),
      });
      const data = await response.json();
      if (response.ok) {
        await fetchUrls();
        setUrls(['']);
        setCustomCode('');
      } else {
        alert(data.error);
      }
    } catch (error) {
      alert('Error shortening URLs');
    }
  };

  const handleCopy = (shortUrl) => {
    navigator.clipboard.writeText(shortUrl);
    alert('URL copied to clipboard!');
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const handleUrlChange = (index, value) => {
    const newUrls = [...urls];
    newUrls[index] = value;
    setUrls(newUrls);
  };

  const addUrlField = () => {
    if (urls.length < 5) {
      setUrls([...urls, '']);
    } else {
      alert('Maximum 5 URLs allowed');
    }
  };

  const removeUrlField = (index) => {
    if (urls.length > 1) {
      const newUrls = urls.filter((_, i) => i !== index);
      setUrls(newUrls);
    }
  };

  return (
    <div className="container">
      <h1>URL Shortener</h1>
      <p>Add up to 5 URLs to shorten them at once</p>
      <form onSubmit={handleSubmit} className="url-form">
        {urls.map((url, index) => (
          <div key={index} className="url-input-group">
            <input
              type="text"
              value={url}
              onChange={(e) => handleUrlChange(index, e.target.value)}
              placeholder={`Enter URL ${index + 1} to shorten`}
              className="form-input"
              required={index === 0}
            />
            {index > 0 && (
              <button 
                type="button" 
                onClick={() => removeUrlField(index)}
                className="remove-url-btn"
              >
                ✕
              </button>
            )}
          </div>
        ))}
        {urls.length < 5 && (
          <button 
            type="button" 
            onClick={addUrlField}
            className="add-url-btn"
          >
            + Add another URL
          </button>
        )}
        <input
          type="text"
          value={customCode}
          onChange={(e) => setCustomCode(e.target.value)}
          placeholder="Custom shortcode (optional)"
          className="form-input"
          pattern="[a-zA-Z0-9_-]{1,16}"
          title="Alphanumeric characters, underscore, and hyphen only (max 16 chars)"
        />
        <input
          type="number"
          value={validityMinutes}
          onChange={(e) => setValidityMinutes(e.target.value)}
          placeholder="Validity (minutes)"
          min="1"
          className="form-input"
          required
        />
        <button type="submit" className="shorten-btn">Shorten URLs</button>
      </form>

      <div className="url-list">
        {shortenedUrls.map((item, index) => (
          <div key={index} className="url-item">
            <div className="url-details">
              <span className="original-url">{item.originalUrl}</span>
              <a href={item.shortUrl} className="short-url" target="_blank" rel="noopener noreferrer">
                {item.shortUrl}
              </a>
              <div className="validity-info">
                <span>Created: {formatDate(item.createdAt)}</span>
                <span>Expires: {formatDate(item.expiresAt)}</span>
              </div>
            </div>
            <button onClick={() => handleCopy(item.shortUrl)} className="copy-button">
              Copy
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;