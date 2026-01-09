import "/src/index.js";
import { makePayment } from "/src/api/dummyApi.js";

const pce = document.getElementById("pce");
const log = document.getElementById("log");
const payBtn = document.getElementById("payBtn");
const themeSel = document.getElementById("themeSel");
const amountEl = document.getElementById("amount");
const currencyEl = document.getElementById("currency");

function write(obj) {
  log.textContent = typeof obj === "string" ? obj : JSON.stringify(obj, null, 2);
}

pce.addEventListener("payment:tokenize", (e) => {
  write({ event: "payment:tokenize", token: e.detail.token });
});

pce.addEventListener("payment:error", (e) => {
  write({ event: "payment:error", ...e.detail });
});

themeSel.addEventListener("change", () => {
  if (themeSel.value === "dark") pce.classList.add("theme-dark");
  else pce.classList.remove("theme-dark");
});

payBtn.addEventListener("click", async () => {
  write("Processing…");
  try {
    const { token } = await pce.tokenize();
    const amount = Number(amountEl.value || 0);
    const currency = currencyEl.value;

    const result = await makePayment({ token, amount, currency });
    write({ status: "success", result });
  } catch (err) {
    write({ status: "error", message: err?.message || "Unknown error", details: err?.details || null });
  }
});
