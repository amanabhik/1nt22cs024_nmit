import axios from 'axios';

/**
 * Middleware that fetches data from a test server using API
 * @param {string} apiUrl - The base URL of the test server API
 * @returns {Function} Express middleware function
 */
const testApiMiddleware = (apiUrl) => {
  return async (req, res, next) => {
    try {
      // Store the original URL for logging
      const originalUrl = req.originalUrl;
      
      console.log(`[TestAPI] Fetching data from test server for ${originalUrl}`);
      
      // Make the API request to the test server
      const response = await axios.get(`${apiUrl}${originalUrl}`, {
        timeout: 5000 // 5 second timeout
      });
      
      // Attach the data to the request object for use in route handlers
      req.testApiData = response.data;
      
      console.log(`[TestAPI] Successfully fetched data from test server`);
    } catch (error) {
      console.error(`[TestAPI] Middleware error: ${error.message}`);
      // Attach error info to request object but continue processing
      req.testApiError = {
        status: error.response?.status || 500,
        message: error.message
      };
    }
    
    // Continue to the next middleware/route handler
    next();
  };
};

export default testApiMiddleware;