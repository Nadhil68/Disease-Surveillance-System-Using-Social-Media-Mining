import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/disease-surveillance';

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
  });

// Define Schemas
const postSchema = new mongoose.Schema({
  id: String,
  platform: String,
  user: String,
  content: String,
  timestamp: String,
  location: String,
  coordinates: {
    lat: Number,
    lng: Number
  },
  isRelevant: Boolean,
  sentiment: String,
  detectedKeywords: [String],
  riskScore: Number,
  refinedAnalysis: {
    severity: String,
    isHealthEmergency: Boolean,
    confidence: Number
  },
  createdAt: { type: Date, default: Date.now }
});

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  role: { type: String, enum: ['Admin', 'Analyst', 'Viewer'] },
  avatar: String,
  password: String,
  createdAt: { type: Date, default: Date.now }
});

// Models
const Post = mongoose.model('Post', postSchema);
const User = mongoose.model('User', userSchema);

// API Routes

// Get all posts
app.get('/api/posts', async (req, res) => {
  try {
    const posts = await Post.find().sort({ createdAt: -1 }).limit(100);
    res.json(posts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get posts by location
app.get('/api/posts/location/:location', async (req, res) => {
  try {
    const posts = await Post.find({ location: req.params.location }).sort({ createdAt: -1 });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get high-risk posts
app.get('/api/posts/risk/high', async (req, res) => {
  try {
    const posts = await Post.find({ riskScore: { $gt: 70 } }).sort({ createdAt: -1 });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new post
app.post('/api/posts', async (req, res) => {
  try {
    const post = new Post(req.body);
    await post.save();
    res.status(201).json(post);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user by email
app.get('/api/users/:email', async (req, res) => {
  try {
    const user = await User.findOne({ email: req.params.email });
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ error: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create a new user
app.post('/api/users', async (req, res) => {
  try {
    const user = new User(req.body);
    await user.save();
    res.status(201).json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get statistics
app.get('/api/stats', async (req, res) => {
  try {
    const totalPosts = await Post.countDocuments();
    const relevantPosts = await Post.countDocuments({ isRelevant: true });
    const highRiskPosts = await Post.countDocuments({ riskScore: { $gt: 70 } });
    const avgRiskScore = await Post.aggregate([
      { $group: { _id: null, avgRisk: { $avg: '$riskScore' } } }
    ]);

    res.json({
      totalPosts,
      relevantPosts,
      highRiskPosts,
      avgRiskScore: avgRiskScore[0]?.avgRisk || 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Seed initial data
app.post('/api/seed', async (req, res) => {
  try {
    const seedPosts = [
      {
        id: '1',
        platform: 'X',
        user: '@user123',
        content: 'Feeling terrible today, high fever and chills. #flu',
        timestamp: '2 mins ago',
        location: 'New York, USA',
        coordinates: { lat: 40.7128, lng: -74.0060 },
        isRelevant: true,
        sentiment: 'Negative',
        detectedKeywords: ['fever', 'chills', 'flu'],
        riskScore: 75
      },
      {
        id: '2',
        platform: 'Reddit',
        user: 'health_conscious',
        content: 'Just got my annual checkup, everything looks good!',
        timestamp: '5 mins ago',
        location: 'London, UK',
        coordinates: { lat: 51.5074, lng: -0.1278 },
        isRelevant: false,
        sentiment: 'Positive',
        detectedKeywords: ['checkup'],
        riskScore: 10
      }
    ];

    await Post.insertMany(seedPosts);
    res.json({ message: 'Database seeded successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
