# Paycrypt — On-Chain Invoicing for Creators

Crypto-native invoicing and automated payment tracking built on **Base** + **Request Network**.

---

## 🚀 Overview

**Paycrypt** enables freelancers, creators and small teams to issue **auditable, on-chain invoices** with a fiat-like user experience.

### **Vision**

* Standardize on-chain invoicing with transparent, verifiable and trackable payment flows.
* Provide a Web2-smooth creator experience while retaining crypto security guarantees.
* Treat the blockchain as an **auditable settlement ledger** for invoicing.
* Minimize payment disputes through cryptographic certainty.

### **User Value**

* Professional on-chain invoices created in minutes.
* Instant confirmation when the client pays.
* Metadata-rich invoices (tax, line items, notes, PO reference, etc.).
* Stablecoin-based settlement on supported EVM networks.
* Shareable payment links for non-Web3 clients.

### **Target Users**

* Freelancers & micro-agencies
* DAOs and Web3 teams
* Small businesses accepting stablecoins

---

# 1. Frontend — Creator Dashboard (React + TypeScript)

### **Tech Stack**

* React + TypeScript + Vite
* Wagmi + WalletConnect
* Axios
* TailwindCSS
* Shimmer-based skeleton loaders

### **Features**

* Invoice creation wizard (line items, tax, metadata)
* Invoice list and status tracking
* Revenue dashboard (ETH/USDC/USDT → USD visual summary)
* Payment instruction UI for clients
* Wallet connection for sending payments

### **Run Frontend**

Frontend runs on **Node 20**:

```bash
cd client
npm install
npm run dev
```

### **Frontend Data Flow**

1. User creates invoice → backend stores and/or triggers Request Network.
2. System generates shareable payment link.
3. Client opens link and connects wallet.
4. Payment is sent using Wagmi.
5. Payment detection updates invoice status.

---

# 2. Backend — Request-Orchestrated Invoicing Service (Node + Express)

### **Tech Stack**

* Node.js (Express)
* SQLite (better-sqlite3)
* Request Network SDK
* JWT-based auth (email + wallet signature login)
* PDF/HTML invoice output

### **Responsibilities**

* Creating Request invoices
* Detecting payments & updating status
* Storing invoice data (line items, taxes, metadata)
* Wallet authentication (signature verification)
* Revenue summaries, total income, and invoice reporting

### **Run Backend**

Backend runs on **Node 18**:

```bash
cd backend
npm install
npm run dev
```

### **Main Endpoints**

```http
POST /invoices              # create invoice
GET  /invoices/:id          # invoice details
GET  /wallet/balance-multi  # multi-token balance fetch
POST /auth/register-email   # email registration
POST /auth/register-wallet  # wallet signature login
```

### **Database (Simplified)**

**users**

* id, email, wallet_address, auth_type, creator_type, ...

**invoices**

* id, user_id, request_id, status, metadata, payment_reference

**wallet_connections**

* user_id, wallet_address, chain_id

### **Backend Payment Flow**

1. Creator submits invoice.
2. Backend creates Request invoice & stores metadata.
3. Payment detector listens for events.
4. On payment → status becomes **Paid**.
5. Notifications + dashboard refresh.

---

# 3. Project Overview

## **Core Abilities**

* Professional invoice creation
* Stablecoin payments
* Automated status updates
* Line-item & tax metadata
* PDF/HTML output
* On-chain audit trail

## **What Is Included in This MVP**

* Base network support
* Request Network invoice creation (in progress)
* Dashboard with revenue totals
* Wallet or email login
* Invoice CRUD features
* Payment link flow

## **Not Included Yet (Future Scope)**

* Multi-chain smart routing
* DeFi escrow / yield flows
* Automated tax filing
* L2 bridging automation

---

# Roadmap

### **Phase 1 — MVP Completion (Current)**

* Base network integration
* Request SDK wiring
* Payment detection logic
* Revenue dashboard

### **Phase 2 — Accounting Layer**

* Categorization
* CSV/JSON exports
* Customer records

### **Phase 3 — Multi-Chain**

* Polygon + Optimism support
* Expanded creator tooling

---

# Contact & Links

* GitHub: *add link*
* Demo video: *add link*
* Notion documentation: *add link*

---

Paycrypt aims to bring **transparent, crypto-native invoicing** to everyday creators — combining Web2 convenience with Web3 verifiability.
