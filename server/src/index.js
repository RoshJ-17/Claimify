require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const authRoutes = require('./auth');
const claimRoutes = require('./claims');
const { initDB } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Initialize Database
initDB();

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/claims', claimRoutes);

app.get('/', (req, res) => {
  res.send('Claimify Secure API is Running...');
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
