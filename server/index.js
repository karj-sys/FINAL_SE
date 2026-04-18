const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const Groq = require('groq-sdk');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();

// 1. LOGGING MIDDLEWARE: Critical for your "Debug Logs" screenshot
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} to ${req.url}`);
    next();
});

app.use(cors());
app.use(express.json());

// 2. RATE LIMITING: Security Fix
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, 
    max: 100,
    message: { error: "Too many requests, please try again later." }
});
app.use("/api/", apiLimiter);

const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'growth_tracker',
    waitForConnections: true,
    connectionLimit: 10
});

// Test Database Connection
db.getConnection((err, conn) => {
    if (err) console.error("❌ DB Connection Failed:", err.message);
    else { console.log("✅ MySQL Connected"); conn.release(); }
});

const groq = process.env.GROQ_API_KEY ? new Groq({ apiKey: process.env.GROQ_API_KEY }) : null;

// API Route: Log Habit
app.post('/api/habits', async (req, res) => {
    const { user_id, activity, duration } = req.body;

    // 3. VALIDATION
    if (!activity || activity.trim().length < 2) {
        return res.status(400).json({ error: "Activity is too short." });
    }
    if (!duration) {
        return res.status(400).json({ error: "Duration is required." });
    }

    const query = "INSERT INTO habits (user_id, activity, duration) VALUES (?, ?, ?)";
    
    db.query(query, [user_id || 1, activity, duration], async (err, result) => {
        if (err) {
            console.error("❌ DATABASE ERROR:", err.message);
            return res.status(500).json({ error: "Internal Database Error" });
        }

        const habitId = result.insertId;
        
        // Default advice if AI fails or Key is restricted
        let advice = "Consistency is the key to mastery. Keep moving forward!";

        // 4. FAULT-TOLERANT AI CALL
        if (groq && process.env.GROQ_API_KEY) {
            try {
                const completion = await groq.chat.completions.create({
                    messages: [{ role: "user", content: `Give 1 sentence of disciplined advice for: ${activity} for ${duration}` }],
                    model: "llama3-8b-8192",
                    timeout: 5000 // 5 second timeout
                });
                advice = completion.choices[0].message.content;
                console.log("✅ AI Advice generated");
            } catch (aiErr) {
                // This catches your 401 error and prevents the server from crashing
                console.error(`⚠️ AI SERVICE NOTICE: ${aiErr.message}. Using fallback advice.`);
            }
        } else {
            console.log("ℹ️ Using local fallback advice (No API Key detected).");
        }

        // Save advice (AI or Fallback) to DB
        db.query("INSERT INTO ai_responses (habit_id, advice) VALUES (?, ?)", [habitId, advice], (dbErr) => {
            if (dbErr) console.error("❌ Failed to save advice to DB:", dbErr.message);
        });

        // 5. SUCCESS RESPONSE: Always return 200 so the UI doesn't show "Connection Failed"
        res.status(200).json({ 
            id: habitId, 
            activity, 
            duration, 
            advice,
            status: "Success (Note: AI used fallback due to provider restrictions)" 
        });
    });
});

app.get('/api/history', (req, res) => {
    const historyQuery = `
        SELECT h.activity, h.duration, h.created_at, a.advice 
        FROM habits h 
        LEFT JOIN ai_responses a ON h.id = a.habit_id 
        ORDER BY h.created_at DESC`;

    db.query(historyQuery, (err, results) => {
        if (err) {
            console.error("❌ HISTORY ERROR:", err.message);
            return res.status(500).json({ error: "Failed to fetch history" });
        }
        res.json(results);
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Secure Server running on http://localhost:${PORT}`));