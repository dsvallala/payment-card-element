import { formatPanForDisplay, detectCardType } from "./validation/cardTypes.js";
import { validatePan, validateExpiry, validateCvc, validatePostal, normalizeDigits } from "./validation/rules.js";
import { createSingleUseToken } from "./tokenization/tokenize.js";

const template = document.createElement("template");
template.innerHTML = `
  <style>
    :host{
      --pce-font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif;
      --pce-border-radius: 12px;
      --pce-border-color: #d0d5dd;
      --pce-focus-color: #2563eb;
      --pce-error-color: #dc2626;
      --pce-bg: #ffffff;
      --pce-text: #111827;
      --pce-muted: #6b7280;
      --pce-padding: 16px;

      display: block;
      color: var(--pce-text);
      font-family: var(--pce-font-family);
    }

    .card{
      background: var(--pce-bg);
      border: 1px solid var(--pce-border-color);
      border-radius: var(--pce-border-radius);
      padding: var(--pce-padding);
      box-shadow: 0 1px 2px rgba(0,0,0,0.04);
    }

    .header{
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap: 12px;
      margin-bottom: 12px;
    }

    .title{
      font-size: 14px;
      font-weight: 650;
      margin: 0;
    }

    .brand{
      font-size: 12px;
      color: var(--pce-muted);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .grid{
      display:grid;
      grid-template-columns: 1fr 120px 120px;
      gap: 12px;
    }

    @media (max-width: 520px){
      .grid{ grid-template-columns: 1fr 1fr; }
      .span2{ grid-column: span 2; }
    }

    .field{
      display:flex;
      flex-direction:column;
      gap: 6px;
      min-width:0;
    }

    label{
      font-size: 12px;
      color: var(--pce-muted);
    }

    input{
      appearance:none;
      width:100%;
      border: 1px solid var(--pce-border-color);
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 14px;
      color: var(--pce-text);
      outline: none;
      background: #fff;
    }

    input:focus{
      border-color: var(--pce-focus-color);
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.18);
    }

    input[aria-invalid="true"]{
      border-color: var(--pce-error-color);
      box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.14);
    }

    .error{
      font-size: 12px;
      color: var(--pce-error-color);
      min-height: 16px;
    }

    .hint{
      font-size: 12px;
      color: var(--pce-muted);
    }

    .actions{
      display:flex;
      gap: 10px;
      margin-top: 12px;
      align-items:center;
      justify-content:flex-end;
      flex-wrap:wrap;
    }

    button{
      border: 1px solid var(--pce-border-color);
      background: #fff;
      color: var(--pce-text);
      padding: 10px 12px;
      border-radius: 10px;
      cursor:pointer;
      font-weight: 600;
      font-size: 14px;
    }

    button.primary{
      border-color: var(--pce-focus-color);
    }

    button:focus{
      outline: none;
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.18);
    }

    .sr-live{
      position:absolute;
      width:1px; height:1px;
      padding:0; margin:-1px;
      overflow:hidden;
      clip:rect(0,0,0,0);
      white-space:nowrap;
      border:0;
    }
  </style>

  <div class="card" part="card">
    <div class="header">
      <p class="title">Card details</p>
      <span class="brand" id="brandText" aria-hidden="true">UNKNOWN</span>
    </div>

    <div class="grid">
      <div class="field span2">
        <label for="pan">Card number</label>
        <input id="pan" inputmode="numeric" autocomplete="cc-number" placeholder="1234 5678 9012 3456"
          aria-describedby="panErr panHint" />
        <div class="hint" id="panHint">We never send your card number to the server.</div>
        <div class="error" id="panErr"></div>
      </div>

      <div class="field">
        <label for="exp">Expiry</label>
        <input id="exp" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY"
          aria-describedby="expErr" />
        <div class="error" id="expErr"></div>
      </div>

      <div class="field">
        <label for="cvc">CVC</label>
        <input id="cvc" inputmode="numeric" autocomplete="cc-csc" placeholder="CVC"
          aria-describedby="cvcErr" />
        <div class="error" id="cvcErr"></div>
      </div>

      <div class="field span2">
        <label for="postal">Postal code</label>
        <input id="postal" autocomplete="postal-code" placeholder="Postal code"
          aria-describedby="postalErr" />
        <div class="error" id="postalErr"></div>
      </div>
    </div>

    <div class="actions">
      <button id="clearBtn" type="button">Clear</button>
      <button id="tokenizeBtn" class="primary" type="button">Tokenize</button>
    </div>

    <div class="sr-live" aria-live="polite" id="liveRegion"></div>
  </div>
`;

export class PaymentCardElement extends HTMLElement {
  constructor() {
    super();
    this._shadow = this.attachShadow({ mode: "open" });
    this._shadow.appendChild(template.content.cloneNode(true));

    this._els = {
      pan: this._shadow.getElementById("pan"),
      exp: this._shadow.getElementById("exp"),
      cvc: this._shadow.getElementById("cvc"),
      postal: this._shadow.getElementById("postal"),
      brandText: this._shadow.getElementById("brandText"),
      errors: {
        pan: this._shadow.getElementById("panErr"),
        exp: this._shadow.getElementById("expErr"),
        cvc: this._shadow.getElementById("cvcErr"),
        postal: this._shadow.getElementById("postalErr")
      },
      tokenizeBtn: this._shadow.getElementById("tokenizeBtn"),
      clearBtn: this._shadow.getElementById("clearBtn"),
      live: this._shadow.getElementById("liveRegion")
    };

    this._state = {
      lastToken: null,
      lastBrand: "unknown"
    };

    this._onInput = this._onInput.bind(this);
    this._onBlur = this._onBlur.bind(this);
    this._onTokenize = this._onTokenize.bind(this);
    this._onClear = this._onClear.bind(this);
  }

  connectedCallback() {
    for (const el of [this._els.pan, this._els.exp, this._els.cvc, this._els.postal]) {
      el.addEventListener("input", this._onInput);
      el.addEventListener("blur", this._onBlur);
    }
    this._els.tokenizeBtn.addEventListener("click", this._onTokenize);
    this._els.clearBtn.addEventListener("click", this._onClear);

    this._emitChange();
  }

  disconnectedCallback() {
    for (const el of [this._els.pan, this._els.exp, this._els.cvc, this._els.postal]) {
      el.removeEventListener("input", this._onInput);
      el.removeEventListener("blur", this._onBlur);
    }
    this._els.tokenizeBtn.removeEventListener("click", this._onTokenize);
    this._els.clearBtn.removeEventListener("click", this._onClear);
  }

  validate() {
    const values = this._getValues();
    const out = {
      valid: true,
      errors: { pan: "", exp: "", cvc: "", postal: "" }
    };

    const panRes = validatePan(values.pan);
    const expRes = validateExpiry(values.exp);
    const cvcRes = validateCvc(values.cvc, values.pan);
    const postRes = validatePostal(values.postal);

    out.errors.pan = panRes.error;
    out.errors.exp = expRes.error;
    out.errors.cvc = cvcRes.error;
    out.errors.postal = postRes.error;

    out.valid = panRes.valid && expRes.valid && cvcRes.valid && postRes.valid;

    return out;
  }

  async tokenize() {
    const v = this.validate();
    this._renderErrors(v.errors);

    if (!v.valid) {
      this._announce("Please fix the highlighted fields.");
      this._emitChange(v);
      const err = new Error("Validation failed.");
      err.errors = v.errors;
      throw err;
    }

    const values = this._getValues();
    const token = await createSingleUseToken(values);

    this._state.lastToken = token;
    this._clearSensitiveInputs();

    this._announce("Token created successfully.");
    this.dispatchEvent(new CustomEvent("payment:tokenize", { detail: { token }, bubbles: true, composed: true }));
    this._emitChange();
    return { token };
  }

  clear() {
    this._onClear();
  }

  _getValues() {
    return {
      pan: this._els.pan.value,
      exp: this._els.exp.value,
      cvc: this._els.cvc.value,
      postal: this._els.postal.value
    };
  }

  _onInput(e) {
    if (e.target === this._els.pan) {
      const digits = normalizeDigits(this._els.pan.value);
      const formatted = formatPanForDisplay(digits);
      this._els.pan.value = formatted;

      const { brand } = detectCardType(digits);
      this._state.lastBrand = brand;
      this._els.brandText.textContent = brand.toUpperCase();
    }

    if (e.target === this._els.exp) {
      const d = normalizeDigits(this._els.exp.value).slice(0, 4);
      if (d.length >= 3) this._els.exp.value = d.slice(0, 2) + "/" + d.slice(2);
      else this._els.exp.value = d;
    }

    if (e.target === this._els.cvc) {
      this._els.cvc.value = normalizeDigits(this._els.cvc.value).slice(0, 4);
    }

    this._emitChange();
  }

  _onBlur() {
    const v = this.validate();
    this._renderErrors(v.errors);
    this._emitChange(v);
  }

  async _onTokenize() {
    try {
      await this.tokenize();
    } catch (err) {
      this.dispatchEvent(
        new CustomEvent("payment:error", {
          detail: { message: err?.message || "Tokenization failed.", errors: err?.errors || null },
          bubbles: true,
          composed: true
        })
      );
    }
  }

  _onClear() {
    this._els.pan.value = "";
    this._els.exp.value = "";
    this._els.cvc.value = "";
    this._els.postal.value = "";
    this._els.brandText.textContent = "UNKNOWN";
    this._state.lastBrand = "unknown";
    this._state.lastToken = null;
    this._renderErrors({ pan: "", exp: "", cvc: "", postal: "" });
    this._announce("Form cleared.");
    this._emitChange();
  }

  _clearSensitiveInputs() {
    this._els.pan.value = "";
    this._els.cvc.value = "";
  }

  _renderErrors(errors) {
    const map = {
      pan: this._els.pan,
      exp: this._els.exp,
      cvc: this._els.cvc,
      postal: this._els.postal
    };

    for (const key of ["pan", "exp", "cvc", "postal"]) {
      const msg = errors?.[key] || "";
      this._els.errors[key].textContent = msg;
      map[key].setAttribute("aria-invalid", msg ? "true" : "false");
    }
  }

  _emitChange(precomputedValidation) {
    const v = precomputedValidation || this.validate();
    const digits = normalizeDigits(this._els.pan.value);
    const { brand } = detectCardType(digits);

    this.dispatchEvent(
      new CustomEvent("payment:change", {
        detail: {
          valid: v.valid,
          errors: v.errors,
          brand,
          hasToken: Boolean(this._state.lastToken)
        },
        bubbles: true,
        composed: true
      })
    );
  }

  _announce(message) {
    this._els.live.textContent = "";
    setTimeout(() => {
      this._els.live.textContent = message;
    }, 10);
  }
}

customElements.define("payment-card-element", PaymentCardElement);
