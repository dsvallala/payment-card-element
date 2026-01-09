export async function makePayment({ token, amount, currency }) {
  const res = await fetch("/api/payments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, amount, currency })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.message || "Payment failed.";
    const err = new Error(msg);
    err.details = data;
    throw err;
  }
  return data;
}
