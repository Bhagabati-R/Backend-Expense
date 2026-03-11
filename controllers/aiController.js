const { GoogleGenerativeAI } = require('@google/generative-ai');
const db = require('../config/db');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// @desc    Extract expense from natural language text
// @route   POST /api/ai/extract
// @access  Private
const extractExpense = async (req, res) => {
  const { text } = req.body;
  
  if (!text) {
    return res.status(400).json({ message: 'Please provide text to analyze' });
  }

  if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ message: 'Gemini API key is missing' });
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const prompt = `You are a financial extraction AI operating in India. I will give you a sentence describing an expense in Rupees. You must extract the amount, category, date (extract relative dates like "yesterday" using today's context, output in YYYY-MM-DD format, default to today if unknown), and description. Reply ONLY with valid JSON exactly in this format:
{
  "amount": 500.00,
  "category": "Food",
  "date": "2023-10-15",
  "description": "Spent on pizza",
  "mood": "Normal",
  "location": "Unknown"
}
If a value is not found, guess a category based on the item, or put "Other" for category. Default mood to Normal if unstated.

Extract from this (assume today is ${new Date().toISOString().split('T')[0]}): "${text}"`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let extractedText = response.text();
    
    // Clean JSON if needed (sometimes Gemini wraps in ```json ... ```)
    extractedText = extractedText.replace(/```json|```/g, '').trim();
    
    const extraction = JSON.parse(extractedText);
    res.status(200).json(extraction);
  } catch (error) {
    res.status(500).json({ message: 'Failed to extract natural language expense' });
  }
};

// @desc    Generate insights & Fraud Detection
// @route   GET /api/ai/insights
// @access  Private
const generateInsights = async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ message: 'Gemini API key is missing' });
  }

  try {
    // Fetch user's expenses and subscriptions for context
    const [expensesResult, subsResult] = await Promise.all([
      db.query(`SELECT amount, category, date, description, mood FROM expenses WHERE user_id = $1 ORDER BY date DESC LIMIT 50`, [req.user.id]),
      db.query(`SELECT name, amount, billing_cycle FROM subscriptions WHERE user_id = $1`, [req.user.id])
    ]);

    const expensesData = expensesResult.rows;
    const subsData = subsResult.rows;

    if (expensesData.length === 0 && subsData.length === 0) {
      return res.status(200).json({ 
          insight: "You haven't recorded any expenses or subscriptions yet. Start tracking to get financial insights!",
          fraudAlert: null,
          savingSuggestion: null
      });
    }

    const contextJSON = JSON.stringify({ expenses: expensesData, subscriptions: subsData });

    const prompt = `You are an expert financial advisor and fraud detector AI. Analyze the following recent data for this user. 
    1. Look for fraud or unusual spending spikes in expenses. If found, populate 'fraudAlert'. Otherwise set it to null.
    2. Suggest a 'savingSuggestion'. Analyze both regular expenses and subscriptions (e.g., mention unused or high-cost subscriptions). 
    3. Generate a general encouraging 'insight' based on their moods and habits.

    Reply ONLY with valid JSON exactly in this format:
    {
      "insight": "General tip...",
      "fraudAlert": "Alert string or null if no anomalies",
      "savingSuggestion": "Suggestion string..."
    }

    Data: ${contextJSON}`;

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    let insightText = response.text();
    
    insightText = insightText.replace(/```json|```/g, '').trim();

    res.status(200).json(JSON.parse(insightText));
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate insights' });
  }
};

// @desc    Chat Assistant
// @route   POST /api/ai/chat
// @access  Private
const chatAssistant = async (req, res) => {
    const { message } = req.body;
    if (!message) return res.status(400).json({ message: "Message is required" });

    try {
        const result = await db.query(`
            SELECT amount, category, date, description, mood, location 
            FROM expenses 
            WHERE user_id = $1 
            ORDER BY date DESC LIMIT 100
        `, [req.user.id]);
        
        const expensesJSON = JSON.stringify(result.rows);
        
        const prompt = `You are a helpful Financial Assistant chatbot for an expense tracking app. A user is asking you a question about their expenses. Here are their most recent 100 expenses (in JSON format): ${expensesJSON}
        Answer the user's question accurately using ONLY this provided data. Be concise, polite, and format the amount in Rupees (₹).
        User Question: "${message}"`;

        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const aiResult = await model.generateContent(prompt);
        const response = await aiResult.response;

        res.status(200).json({ reply: response.text() });
    } catch (error) {
        res.status(500).json({ message: "Failed to process chat query" });
    }
};

module.exports = { extractExpense, generateInsights, chatAssistant };
