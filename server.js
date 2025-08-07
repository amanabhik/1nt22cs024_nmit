import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { nanoid } from 'nanoid';
import testApiMiddleware from './middleware/testApiMiddleware.js';

const app = express();
const PORT = 5001; // Using port 5001 as we updated earlier

const urlDatabase = new Map();
const DEFAULT_VALIDITY_MINUTES = 30;

const isValidShortcode = (code) => {
  return /^[a-zA-Z0-9_-]{1,16}$/.test(code);
};

const isUrlExpired = (createdAt, validityMinutes) => {
  const expirationTime = new Date(createdAt.getTime() + validityMinutes * 60000);
  return new Date() > expirationTime;
};

// Middleware setup
app.use(cors());
app.use(express.json());
app.use(morgan(':method :url :status :response-time ms - :res[content-length]'));

// Custom logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.url}`);
  next();
});

// Test API middleware - configure with your test server URL
app.use(testApiMiddleware('https://api-test-server.example.com'));

// Example of how to use the test API data in a route
app.get('/api/test-data', (req, res) => {
  if (req.testApiError) {
    console.log('Using fallback data due to API error:', req.testApiError);
    // Provide fallback data or functionality
    return res.json({ source: 'fallback', data: { message: 'Using fallback data' } });
  }
  
  // Use the data fetched from the test API
  res.json({ 
    source: 'test-api', 
    data: req.testApiData 
  });
});

app.post('/api/shorten', (req, res) => {
  const { url, customCode, validityMinutes = DEFAULT_VALIDITY_MINUTES } = req.body;
  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  try {
    new URL(url);
  } catch (err) {
    return res.status(400).json({ error: 'Invalid URL' });
  }

  if (customCode) {
    if (!isValidShortcode(customCode)) {
      return res.status(400).json({ error: 'Invalid custom shortcode format' });
    }
    if (urlDatabase.has(customCode)) {
      return res.status(409).json({ error: 'Custom shortcode already in use' });
    }
  }

  const shortId = customCode || nanoid(8);
  const urlData = {
    originalUrl: url,
    createdAt: new Date(),
    validityMinutes: validityMinutes
  };
  
  urlDatabase.set(shortId, urlData);
  console.log(`URL shortened: ${url} -> ${shortId} (valid for ${validityMinutes} minutes)`);
  res.json({ shortId, shortUrl: `http://localhost:${PORT}/${shortId}` });
});

app.post('/api/shorten-batch', (req, res) => {
  const { urls, customCode, validityMinutes = DEFAULT_VALIDITY_MINUTES } = req.body;
  
  if (!urls || !Array.isArray(urls) || urls.length === 0) {
    return res.status(400).json({ error: 'At least one URL is required' });
  }
  
  if (urls.length > 5) {
    return res.status(400).json({ error: 'Maximum 5 URLs allowed' });
  }
  
  // Validate all URLs first
  for (const url of urls) {
    try {
      new URL(url);
    } catch (err) {
      return res.status(400).json({ error: `Invalid URL: ${url}` });
    }
  }
  
  // Check custom code if provided
  if (customCode) {
    if (!isValidShortcode(customCode)) {
      return res.status(400).json({ error: 'Invalid custom shortcode format' });
    }
    if (urlDatabase.has(customCode)) {
      return res.status(409).json({ error: 'Custom shortcode already in use' });
    }
  }
  
  const results = [];
  const createdAt = new Date();
  
  // Process each URL
  for (const url of urls) {
    // For the first URL, use the custom code if provided
    const shortId = (urls.indexOf(url) === 0 && customCode) ? customCode : nanoid(8);
    
    const urlData = {
      originalUrl: url,
      createdAt: createdAt,
      validityMinutes: validityMinutes
    };
    
    urlDatabase.set(shortId, urlData);
    console.log(`URL shortened: ${url} -> ${shortId} (valid for ${validityMinutes} minutes)`);
    
    results.push({
      originalUrl: url,
      shortId,
      shortUrl: `http://localhost:${PORT}/${shortId}`
    });
  }
  
  res.json(results);

});

app.get('/:shortId', (req, res) => {
  const { shortId } = req.params;
  const urlData = urlDatabase.get(shortId);

  if (!urlData) {
    console.log(`Short URL not found: ${shortId}`);
    return res.status(404).json({ error: 'URL not found' });
  }

  if (isUrlExpired(urlData.createdAt, urlData.validityMinutes)) {
    console.log(`Expired URL accessed: ${shortId}`);
    urlDatabase.delete(shortId);
    return res.status(410).json({ error: 'URL has expired' });
  }

  console.log(`Redirecting ${shortId} -> ${urlData.originalUrl}`);
  res.redirect(urlData.originalUrl);
});

app.get('/api/urls', (req, res) => {
  const urls = Array.from(urlDatabase.entries())
    .filter(([_, urlData]) => !isUrlExpired(urlData.createdAt, urlData.validityMinutes))
    .map(([shortId, urlData]) => ({
      shortId,
      originalUrl: urlData.originalUrl,
      shortUrl: `http://localhost:${PORT}/${shortId}`,
      createdAt: urlData.createdAt,
      expiresAt: new Date(urlData.createdAt.getTime() + urlData.validityMinutes * 60000)
    }));
  res.json(urls);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});