const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const connectDB = require('./db');
const tripRoutes = require('./trips');

const app = express();

connectDB();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, './')));

app.use('/api/trips', tripRoutes);

app.get('/api/config', (req, res) => {
  res.json({
    googleMapsBrowserKey: process.env.GOOGLE_MAPS_BROWSER_KEY || ''
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, './index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(` Servidor rodando na porta ${PORT}`);
  console.log(` Acesse: http://localhost:${PORT}`);
});
