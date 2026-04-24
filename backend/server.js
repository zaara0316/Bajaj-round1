const express = require('express');
const cors = require('cors');
const treeRoutes = require('./routes/treeRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Routes
app.use('/', treeRoutes);

// Health check
app.get('/', (req, res) => {
  res.send('SRM Full Stack Challenge API is running');
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
