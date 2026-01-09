# Payment Card Element (Plain JS)

Framework-agnostic payment card UI component built as a Web Component (`<payment-card-element>`).

## Features
- Real-time validation (PAN/Luhn, expiry, CVC, postal)
- Tokenization (host receives token only; never PAN/CVC)
- WCAG-friendly labels, focus states, `aria-invalid`, `aria-live` messaging
- Theming via CSS custom properties
- Demo app + dummy "make payment" API (single-use tokens)

## Quickstart

### Install
```bash
npm install
```

### Run API + demo
```bash
npm run start
```

- Demo: http://localhost:5173/demo/
- API:  http://localhost:8787/api/payments

## Usage (Plain HTML / Any Framework)

```html
<payment-card-element id="pce"></payment-card-element>
<script type="module">
  import "/src/index.js";
  const pce = document.getElementById("pce");

  pce.addEventListener("payment:change", (e) => console.log(e.detail));
  pce.addEventListener("payment:tokenize", (e) => console.log("token", e.detail.token));

  async function pay() {
    const { token } = await pce.tokenize();
    // send token to your server (server never receives PAN/CVC)
  }
</script>
```

### Public Methods
- `validate()` -> `{ valid, errors }`
- `tokenize()` -> `Promise<{ token }>`
- `clear()`

### Events
- `payment:change` -> `{ valid, errors, brand, hasToken }`
- `payment:tokenize` -> `{ token }`
- `payment:error` -> `{ message, errors? }`

## Theming (CSS Variables)

```css
payment-card-element {
  --pce-font-family: system-ui, sans-serif;
  --pce-border-radius: 12px;
  --pce-border-color: #d0d5dd;
  --pce-focus-color: #2563eb;
  --pce-error-color: #dc2626;
  --pce-bg: #fff;
  --pce-text: #111827;
}
```

## Security Notes / Tradeoffs
- The component collects PAN/CVC locally and generates a single-use token.
- The demo server accepts token only.
- In a production payments integration, you'd typically use provider-hosted iframes/hosted fields to reduce PCI scope further.
