const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Import Google Generative AI
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialize Gemini AI client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client')));

// Function to send user's raw idea to Gemini and return structured project outline
async function clarifyIdea(inputText) {
  try {
    const prompt = `Turn this unstructured idea into a structured plan:
Input: "${inputText}"

You are an expert project planning assistant. Respond with ONLY a valid JSON object containing:
- project_name: A catchy, memorable name for the project
- description: A short, clear description of what the project does
- features: An array of 4-6 core features
- tech_stack: An array of suggested technologies and tools
- roadmap: An array of 5-7 step-by-step development tasks

Keep it practical and actionable. Make the project name creative but professional. Respond with ONLY the JSON object, no other text.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const responseText = response.text();
    
    // Clean the response text (remove any markdown formatting)
    let cleanedText = responseText.trim();
    if (cleanedText.startsWith('```json')) {
      cleanedText = cleanedText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    }
    if (cleanedText.startsWith('```')) {
      cleanedText = cleanedText.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    
    // Try to parse the JSON response
    try {
      const parsedResponse = JSON.parse(cleanedText);
      return parsedResponse;
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      // If parsing fails, create a structured response
      return {
        project_name: "Structured Project",
        description: "AI-generated project structure based on your idea",
        features: ["Core functionality", "User interface", "Data management", "Testing"],
        tech_stack: ["JavaScript", "HTML/CSS", "Node.js"],
        roadmap: ["Plan architecture", "Build core features", "Create UI", "Test and deploy"],
        raw_response: cleanedText
      };
    }
  } catch (error) {
    console.error('Gemini API error:', error);
    throw new Error('Failed to process idea with AI');
  }
}

// API Routes
app.post('/api/generate', async (req, res) => {
  try {
    const { input } = req.body;
    
    if (!input || input.trim().length === 0) {
      return res.status(400).json({ error: 'Input text is required' });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'Gemini API key not configured' });
    }

    const result = await clarifyIdea(input);
    res.json(result);
  } catch (error) {
    console.error('Error processing request:', error);
    res.status(500).json({ error: 'Failed to process your idea. Please try again.' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'MindMeld API is running' });
});

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`🧠 MindMeld server running on port ${PORT}`);
  console.log(`🌐 Open http://localhost:${PORT} to use the app`);
  console.log(`🤖 Powered by Google Gemini AI`);
});
