# SharqPay — Digital Wallet for Syria (prototype) | محفظة رقمية لسوريا

A mobile-first digital wallet built for places where most people **cannot open a
bank account**. Accounts are created with just a **national ID number + phone
number**, and money moves between wallets instantly.

**In English and Arabic (with full RTL support).**

## What it does

| Use case | How it works in the app |
|---|---|
| **Send money to family/friends** | Enter their phone number, confirm their name, send. Instant. |
| **Pay at a restaurant / shop** | The merchant taps *Request payment*, gets a short 6-character code (e.g. `K7M2PX`), and shows it to you. You type the code, see the merchant name + amount, and confirm. |
| **Pay for online shopping** | Same payment codes work at online checkout — the shop shows the code on its website, you pay from the app. |
| **Put cash into your wallet** | Hand cash to any local agent (a shop in your neighborhood); they credit your wallet. This is how wallets work without banks (like M-Pesa in Kenya). |

## Quick start

You only need [Node.js](https://nodejs.org) (v18+). **No packages to install.**

```bash
cd wallet
node server.js
```

Then open http://localhost:3000 in your browser (works great on a phone too —
open it from another device on the same network using your computer's IP).

## Try the full flow (2 minutes)

1. Open the app, tap **Create account** — fill name, any 6–14 digit national ID,
   a phone number like `0934567890`, and a PIN.
2. The SMS code is shown on screen (demo mode — no real SMS is sent).
3. On the home screen tap **Cash in** — enter any 4-digit agent code and an
   amount (e.g. `100000`). Your balance updates.
4. Open a second browser (or private window) and create a **second account**,
   ticking *"This is a business account"* — this is your restaurant.
5. As the restaurant, tap **Request payment**, enter an amount → you get a code.
6. As the customer, tap **Pay with code**, type the code, confirm → the
   restaurant's screen flips to *"Paid by …"* automatically.
7. Or just use **Send money** with the other account's phone number.

## How it's built

```
wallet/
├── server.js        # Node.js API server — zero dependencies (http, fs, crypto)
├── public/
│   ├── index.html   # single-page app shell
│   ├── app.js       # UI logic + English/Arabic translations
│   └── style.css    # mobile-first styles, RTL-aware
└── data/db.json     # created at runtime (gitignored)
```

- **Identity**: national ID is stored only as a SHA-256 hash + masked digits
  (`*******1234`); one wallet per ID, one per phone number.
- **PIN**: hashed with scrypt + per-user salt; account locks after 5 failed
  attempts.
- **Money**: integer SYP amounts, per-transaction cap, balance checked before
  every debit.
- **Payment codes**: 6 characters, unambiguous alphabet, expire in 30 minutes,
  single-use.

## What this prototype is NOT (yet)

This is a working demo to show the idea, not a production payment system. To
launch for real you would need:

- **SMS gateway** integration (Syriatel / MTN Syria) for real OTP delivery —
  currently the code is shown on screen.
- **A real agent network** for cash-in/cash-out, with agent float accounts and
  commissions — currently any 4-digit agent code credits the wallet.
- **KYC verification** against actual ID records, and a licensed e-money
  partner — regulations for payment services apply everywhere, including Syria.
- A real database (PostgreSQL), HTTPS, rate limiting, audit logs, and
  double-entry ledger accounting instead of the simple JSON store.
- Native mobile apps (this web app is a good base for a PWA — it already works
  well on phones).

The API and screens are designed so each of these can be swapped in without
changing the product.
