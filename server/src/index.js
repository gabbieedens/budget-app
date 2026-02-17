const express = require('express');
const cors = require('cors');
const debtRoutes = require('./routes/debts');

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

app.use('/api/debts', debtRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
