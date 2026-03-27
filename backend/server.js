const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/user-access-system';
const LOCAL_MONGODB_URI = 'mongodb://127.0.0.1:27017/user-access-system';

const connectMongo = async (uri) => {
  await mongoose.connect(uri);
  console.log('MongoDB connected to', uri);

  const demoUser = await User.findOne({ email: 'demo@example.com' });
  if (!demoUser) {
    const hashedPassword = await bcrypt.hash('demo123', 10);
    const user = new User({ name: 'Demo User', email: 'demo@example.com', password: hashedPassword });
    await user.save();
    console.log('Demo user created');
  }
};

connectMongo(MONGODB_URI)
  .catch(async (err) => {
    console.error('MongoDB connection error on primary URI:', err.message || err);
    if (MONGODB_URI !== LOCAL_MONGODB_URI) {
      console.log('Falling back to local MongoDB:', LOCAL_MONGODB_URI);
      try {
        await connectMongo(LOCAL_MONGODB_URI);
      } catch (localErr) {
        console.error('Local MongoDB connection error:', localErr.message || localErr);
        process.exit(1);
      }
    } else {
      process.exit(1);
    }
  });

// User schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});

const User = mongoose.model('User', userSchema);

// Routes
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = new User({ name, email, password: hashedPassword });
    await user.save();

    res.status(201).json({ message: 'User created successfully', user: { name, email } });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    res.json({ message: 'Login successful', user: { name: user.name, email: user.email } });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});