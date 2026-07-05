export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  try {
    // req.url in Vercel serverless functions usually contains the full path including the /api/ part
    const url = new URL(req.url, `http://${req.headers.host}`);
    const targetUrl = `https://cyti.altistherapy.com${url.pathname}${url.search}`;
    
    const headers = { ...req.headers };
    
    // Spoof origin and referer to bypass backend security
    headers['origin'] = 'https://cyti.altistherapy.com';
    headers['referer'] = 'https://cyti.altistherapy.com/appointment';
    
    // Remove host so fetch automatically sets it to the target host
    delete headers['host'];
    
    const options = {
      method: req.method,
      headers: headers,
    };

    // Forward the body for POST/PUT/PATCH requests
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      options.body = req;
      options.duplex = 'half'; // Required in Node.js 18+ to stream a request body
    }

    const response = await fetch(targetUrl, options);
    
    // Copy the response headers back to the client
    response.headers.forEach((value, key) => {
      // Avoid setting encoding headers that might conflict with Vercel's automatic gzip
      if (key.toLowerCase() !== 'content-encoding' && key.toLowerCase() !== 'transfer-encoding') {
        res.setHeader(key, value);
      }
    });

    // Read the response and send it
    const buffer = await response.arrayBuffer();
    res.status(response.status).send(Buffer.from(buffer));
  } catch (error) {
    console.error('Vercel Proxy Error:', error);
    res.status(500).json({ error: 'Proxy Request Failed', details: error.message });
  }
}
