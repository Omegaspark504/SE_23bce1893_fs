// Groq SDK client
// Ensure your .env has GROQ_API_KEY=your_groq_key for authentication

const Groq = require("groq-sdk").default;

const getFinancialAdvice = async (user, prompt, expenses) => {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error("GROQ_API_KEY missing in environment");
    }

    const groq = new Groq({ apiKey });

    const systemContext = `You are a professional Financial Advisor for IntelliFin.\nUser: ${user?.name || "unknown"}\nMonthly Income: $${user?.monthlyIncome ?? "0"}\nMonthly Expenses: $${user?.monthlyExpenses ?? "0"}\nPortfolio: ${user?.portfolio?.length ? user.portfolio.map(p => `${p.symbol} (${p.shares} shares at avg $${p.avgPrice.toFixed(2)}, current $${p.currentPrice.toFixed(2)})`).join('; ') : 'No holdings'}\nRecent Expenses: ${expenses?.length ? expenses.slice(0, 10).map(e => `${e.description} (${e.category}): $${e.amount} on ${new Date(e.date).toLocaleDateString()}`).join('; ') : 'No recent expenses'}\nInstructions: Provide a 1-sentence helpful financial tip based on these numbers, portfolio, and expenses.`;

    const response = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemContext },
        { role: "user", content: prompt }
      ],
    });

    const outputText = response.choices[0].message.content;

    if (!outputText) {
      console.error("GROQ_CORE_ERROR: no text in response", response);
      throw new Error("AI_FAILED");
    }

    return String(outputText).trim();
  } catch (error) {
    console.error("GROQ_CORE_ERROR:", error);
    throw new Error("AI_FAILED");
  }
};

const getFinancialSummary = async (user, expenses) => {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error("GROQ_API_KEY missing in environment");
    }

    const groq = new Groq({ apiKey });

    const systemContext = `You are a professional Financial Advisor for IntelliFin.\nUser: ${user?.name || "unknown"}\nMonthly Income: $${user?.monthlyIncome ?? "0"}\nMonthly Expenses: $${user?.monthlyExpenses ?? "0"}\nPortfolio: ${user?.portfolio?.length ? user.portfolio.map(p => `${p.symbol} (${p.shares} shares at avg $${p.avgPrice.toFixed(2)}, current $${p.currentPrice.toFixed(2)})`).join('; ') : 'No holdings'}\nRecent Expenses: ${expenses?.length ? expenses.slice(0, 10).map(e => `${e.description} (${e.category}): $${e.amount} on ${new Date(e.date).toLocaleDateString()}`).join('; ') : 'No recent expenses'}\n\nIMPORTANT: Respond ONLY with valid JSON in this exact format: {"summary": "your summary here", "suggestions": ["suggestion 1", "suggestion 2"]}. No additional text or explanation.`;

    const response = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemContext },
        { role: "user", content: "Generate my financial summary and suggestions." }
      ],
      temperature: 0.3,
    });

    const outputText = response.choices[0]?.message?.content;

    if (!outputText) {
      console.error("GROQ_CORE_ERROR: no text in response", response);
      throw new Error("AI_FAILED");
    }

    console.log("GROQ_RESPONSE:", outputText); // Debug log

    // Clean the response - remove any markdown formatting
    const cleanedText = outputText.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error("JSON_PARSE_ERROR:", parseError, "Raw response:", outputText, "Cleaned:", cleanedText);
      // Fallback: try to extract JSON from the response
      const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          parsed = JSON.parse(jsonMatch[0]);
        } catch (fallbackError) {
          console.error("FALLBACK_PARSE_ERROR:", fallbackError);
          throw new Error("AI_RESPONSE_INVALID");
        }
      } else {
        throw new Error("AI_RESPONSE_INVALID");
      }
    }

    // Validate the response structure
    if (!parsed.summary || !Array.isArray(parsed.suggestions) || parsed.suggestions.length !== 2) {
      console.error("INVALID_RESPONSE_STRUCTURE:", parsed);
      throw new Error("AI_RESPONSE_INVALID_FORMAT");
    }

    return { summary: parsed.summary, suggestions: parsed.suggestions };
  } catch (error) {
    console.error("SUMMARY_ERROR:", error);
    // Fallback to hardcoded response if AI fails
    return {
      summary: "Your financial overview shows steady income with moderate expenses. Your portfolio contains tech stocks with good growth potential.",
      suggestions: [
        "Consider diversifying your portfolio with some bond investments for stability",
        "Track your monthly expenses more closely to identify potential savings"
      ]
    };
  }
};

module.exports = { getFinancialAdvice, getFinancialSummary };