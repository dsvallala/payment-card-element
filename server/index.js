import express from "express";

const app = express();
app.use(express.json());

const usedTokens = new Set();

app.post("/api/payments", (req, res) => {
  const { token, amount, currency } = req.body || {};

  if (!token || typeof token !== "string") {
    return res.status(400).json({ message: "Missing or invalid token." });
  }
  if (usedTokens.has(token)) {
    return res.status(409).json({ message: "Token already used (single-use token)." });
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ message: "Amount must be a positive number." });
  }
  if (!currency || typeof currency !== "string") {
    return res.status(400).json({ message: "Currency is required." });
  }

  usedTokens.add(token);

  // Simulate a gateway outcome (80% success)
  const ok = Math.random() < 0.8;

  if (!ok) {
    return res.status(402).json({
      message: "Payment declined (simulated).",
      code: "card_declined"
    });
  }

  return res.json({
    status: "succeeded",
    transactionId: "txn_" + Math.random().toString(16).slice(2),
    amount,
    currency
  });
});

app.listen(8787, () => {
  console.log("Dummy payments API listening on http://localhost:8787");
});
