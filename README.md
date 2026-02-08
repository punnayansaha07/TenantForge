# 🦅 TenantForge
> **The Invisible Operating System for your SaaS.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Status: Beta](https://img.shields.io/badge/Status-Beta-blue.svg)](https://github.com/your-repo)

---

## 🛑 Stop Building the Boring Stuff.

You didn't become a founder to write authentication logic for the 50th time.
You didn't start your startup to debug which Stripe customer ID maps to which user in your database.
You certainly didn't dream of spending weeks configuring Row Level Security policies just to prevent Customer A from seeing Customer B's data.

**You want to build your product. The unique part. The part that solves a problem.**

**TenantForge** is the answer. It is not just another "SaaS Starter Kit" that gives you a bloated boilerplate you have to spend weeks refactoring.

It is a **Headless SaaS Engine**.

## 💡 What Makes It Different?

Most tools force you into their box. "Use our auth. Use our database wrapper. Deploy to our cloud."

TenantForge is different. **It is an orchestration layer, not a walled garden.**

1.  **You Own Your Data**: You spin up your own Supabase project. You own it completely.
2.  **You Own Your Revenue**: You connect your own Stripe account. The money goes directly to you.
3.  **We Connect the Dots**: TenantForge sits silently in the middle, ensuring that when a user signs up, they get the right permissions, the right billing plan, and the right data isolation—instantly.

**Think of it as the "Control Plane" for your multi-tenant application.**

---

## ⚡ The Impact

By adopting TenantForge, you are effectively hiring a Senior Backend Engineer who works 24/7 to handle:

*   **🛡️ Iron-Clad Isolation**: We implement a "Zero-Trust" architecture. Every request is verified. Every database query is scoped. We use advanced RLS (Row Level Security) patterns so you physically *cannot* accidentally leak data between tenants.
*   **� Billing That Just Works**: Webhooks, prorations, seat-based billing, grandfathering legacy plans... it's all handled. You just define a Price ID in Stripe, and we sync it.
*   **🚀 Infinite Scalability**: Because we help you architecture your app using "Cell-Based Architecture" principles (one Supabase project per big tenant, or shared for smaller ones), you avoid the "noisy neighbor" problem that kills generic SaaS apps.

## 🏗️ How It Works (The "Zero-Lockin" Promise)

We believe your infrastructure should belong to you.

```mermaid
graph TD
    User[Your Customer] -->|Uses| YourApp[Your Frontend Data]
    YourApp -->|Auth context| TF[TenantForge Engine]
    
    subgraph "The Magic Layer"
    TF -->|1. Verifies| Identity[Auth & Permissions]
    TF -->|2. Enforces| Billing[Subscription Status]
    TF -->|3. Connects| Data[Your Data Sources]
    end
    
    subgraph "Your Kingdom"
    Data -->|Direct Connection| SB[(Your Supabase DB)]
    Billing -->|Direct Charge| Stripe[Your Stripe Acct]
    end
```

---

## 🚀 Getting Started

Ready to reclaim your roadmap?

### 1. Prerequisites
- **Node.js 18+** & **pnpm**
- A **Supabase Project** (This will be your "Platform" DB)
- A **Stripe Account**

### 2. Ignition

```bash
# Clone the engine
git clone https://github.com/your-username/tenantforge.git
cd tenantforge && pnpm install

# Connect the pipes
pnpm supabase login
pnpm supabase link --project-ref <your-project-ref>
pnpm supabase db push
```

### 3. Configuration

We take security seriously. You'll need to generate a dedicated encryption key because we store your tenant's API keys using AES-256-GCM.

```bash
# Set up environment
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

# Generate your master key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# -> Paste this into apps/api/.env as ENCRYPTION_KEY
```

### 4. Liftoff

```bash
pnpm dev
```

Your engine is now running at `http://localhost:3001`.
Your control dashboard is at `http://localhost:3000`.

---

## � Roadmap & Vision

We are building the standard for modern SaaS architecture.

- [x] **Core**: Multi-tenant RLS, Org Management, Invite Flows.
- [x] **Billing**: Deep Stripe integration, Per-seat logic.
- [x] **Security**: Credential Vault (AES-256), Audit Logging.
- [x] **Ops**: Automated Backups, Point-in-Time Recovery guidance.
- [ ] **Marketplace**: Allow third-party developers to build extensions for your SaaS.
- [ ] **Analytics**: Built-in revenue and usage metrics.

## 🤝 Join the Movement

We are looking for founders who are tired of rebuilding the wheel.
Open a PR. Request a Feature. Build something ambitious.

**[Read the Contributing Guide](CONTRIBUTING.md)**

---

<p align="center">
  Built with ❤️ for Builders.
</p>
