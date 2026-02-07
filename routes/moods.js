import express from "express";
import { db } from "../db.js";
import { getAIResponse } from "../services/aiService.js"; // Note: renamed to match your 'dir' output

const router = express.Router();

// POST – Create a Mood Entry
router.post("/", async (req, res) => {
  const { user_id, mood_text } = req.body;

  // --- EXTRA CREDIT: Input Validation ---
  if (!user_id || !mood_text || mood_text.trim() === "") {
    return res.status(400).json({ error: "User ID and Mood Text are required." });
  }

  try {
    // 1. Insert the mood into the database
    const [result] = await db.query(
      "INSERT INTO mood_entries (user_id, mood_text) VALUES (?, ?)",
      [user_id, mood_text]
    );

    // 2. Get the AI response
    const aiMessage = await getAIResponse(mood_text);

    // 3. Save the AI response linked to the mood entry
    await db.query(
      "INSERT INTO ai_responses (mood_entry_id, ai_message) VALUES (?, ?)",
      [result.insertId, aiMessage]
    );

    res.json({ 
      message: "Mood saved successfully", 
      aiMessage 
    });
    
  } catch (error) {
    console.error("Database Error:", error);
    res.status(500).json({ error: "Internal Server Error. Check terminal." });
  }
});

// GET – Read all Moods with AI Responses
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT u.full_name, m.mood_text, a.ai_message 
      FROM users u 
      JOIN mood_entries m ON u.id = m.user_id 
      JOIN ai_responses a ON m.id = a.mood_entry_id
    `);

    res.json(rows);
  } catch (error) {
    console.error("Database Error:", error);
    res.status(500).json({ error: "Internal Server Error." });
  }
});

// --- EXTRA CREDIT: DELETE Route ---
router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  try {
    await db.query("DELETE FROM mood_entries WHERE id = ?", [id]);
    res.json({ message: `Entry ${id} deleted.` });
  } catch (error) {
    res.status(500).json({ error: "Delete failed." });
  }
});

export default router;