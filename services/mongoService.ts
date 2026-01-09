import { SocialPost } from '../types';

const API_BASE_URL = 'http://localhost:5000/api';

export const fetchPosts = async (): Promise<SocialPost[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/posts`);
    if (!response.ok) {
      throw new Error('Failed to fetch posts');
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching posts:', error);
    return [];
  }
};

export const fetchHighRiskPosts = async (): Promise<SocialPost[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/posts/risk/high`);
    if (!response.ok) {
      throw new Error('Failed to fetch high-risk posts');
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching high-risk posts:', error);
    return [];
  }
};

export const fetchPostsByLocation = async (location: string): Promise<SocialPost[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/posts/location/${encodeURIComponent(location)}`);
    if (!response.ok) {
      throw new Error('Failed to fetch posts by location');
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching posts by location:', error);
    return [];
  }
};

export const createPost = async (post: SocialPost): Promise<SocialPost | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/posts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(post),
    });
    if (!response.ok) {
      throw new Error('Failed to create post');
    }
    return await response.json();
  } catch (error) {
    console.error('Error creating post:', error);
    return null;
  }
};

export const fetchStats = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/stats`);
    if (!response.ok) {
      throw new Error('Failed to fetch stats');
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching stats:', error);
    return null;
  }
};

export const seedDatabase = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/seed`, {
      method: 'POST',
    });
    if (!response.ok) {
      throw new Error('Failed to seed database');
    }
    return await response.json();
  } catch (error) {
    console.error('Error seeding database:', error);
    return null;
  }
};
