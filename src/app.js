/**
 * Opti-Brass: AI Content Improvement Advisor for Small Business
 * Entry point: Express server + static UI + /api/scan
 */

require('dotenv').config();
const path = require('path');
const express = require('express');
const scanRouter = require('../routes/scan');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/api', scanRouter);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Opti-Brass running at http://localhost:${PORT}`);
  const hasKey = process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim() !== '';
  console.log('[Opti-Brass] OpenAI:', hasKey ? 'configured (API key present)' : 'not configured (using mock analysis)');
});
