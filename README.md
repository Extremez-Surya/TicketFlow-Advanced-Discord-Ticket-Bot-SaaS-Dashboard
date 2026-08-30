<p align="center">
  <img src="thumbnail.png" alt="TicketFlow All-In-One Ticket Management System Banner" width="100%" />
</p>

<p align="center">
  <strong>⚡ Enterprise-Grade Discord Ticket Bot & Real-Time SaaS Web Dashboard</strong>
</p>

<p align="center">
  <a href="#-key-features"><img src="https://img.shields.io/badge/discord.js-v14.25.1-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="discord.js" /></a>
  <a href="#-key-features"><img src="https://img.shields.io/badge/Next.js-14.2-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js" /></a>
  <a href="#-key-features"><img src="https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" /></a>
  <a href="#-key-features"><img src="https://img.shields.io/badge/Socket.io-Realtime-010101?style=for-the-badge&logo=socket.io&logoColor=white" alt="Socket.io" /></a>
  <a href="#-key-features"><img src="https://img.shields.io/badge/Tailwind_CSS-Material_3-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge" alt="License" /></a>
</p>

---

## 📖 Introduction

**TicketFlow** (AstrixCode Edition) is a production-ready, full-stack Discord support & ticket management ecosystem. It combines an autonomous **discord.js v14 Bot**, a high-performance **Express.js & WebSocket REST API**, and a modern **Next.js 14 SaaS Web Dashboard** crafted with Google Material 3 aesthetics.

Whether managing thousands of community members or running a professional SaaS support desk, TicketFlow streamlines every step of customer assistance with live metrics, multi-question modal forms, visual panel builders, and automated ticket lifecycles.

---

## 🌟 Architecture & Data Flow

```
 ┌────────────────────────────────────────────────────────────────────────┐
 │                   Next.js 14 Frontend (Port 3000)                      │
 │  - Google Material 3 UI / Dual Obsidian Dark & Clean Light Themes     │
 │  - Real-time Socket.IO WebSockets for Zero-Refresh Live Updates        │
 │  - Global Command Palette (Ctrl+K), Drawer Timelines & Modals          │
 │  - Visual Panel Builder with 1-Click Discord Channel Publishing        │
 │  - Interactive Modal Form Builder & SLA Automation Engine              │
 └───────────────────────────────────┬────────────────────────────────────┘
                                     │  REST API & Socket.IO WebSockets
 ┌───────────────────────────────────▼────────────────────────────────────┐
 │              Express + Socket.IO Backend API (Port 4000)               │
 │  - Discord OAuth2 Authentication & Server Permission Verification      │
 │  - Real-Time Message Activity & Staff First-Response Speed Tracking    │
 │  - Inactivity Warning, Auto-Close & SLA Escalation Daemon              │
 └───────────────────────────────────┬────────────────────────────────────┘
                                     │
 ┌───────────────────────────────────▼────────────────────────────────────┐
 │                         MongoDB (Mongoose)                             │
 │  - Tickets, Panels, TicketOptions, GuildSettings, Feedbacks, Tags, etc.│
 └────────────────────────────────────────────────────────────────────────┘
```

---

## ✨ Key Features

### 🖥️ Next.js 14 Web Dashboard

- 🌗 **Dual Obsidian & Light Themes**: Seamless toggle between sleek Google Obsidian Dark (`#0E1015`) and Google Workspace Light (`#F8FAFD`).
- 📊 **Real-Time Analytics & KPI Cards**: Open Tickets, Resolved Today, Avg First-Response Time, and CSAT (Customer Satisfaction 1–5 Stars).
- 🎨 **Visual Multi-Panel & Form Builder**: Live pixel-accurate Discord embed preview with button and select menu dropdown layouts.
- ⚡ **1-Click Discord Channel Publishing**: Post interactive ticket panels directly into any Discord text channel.
- 🗂️ **Slide-over Ticket Drawer**: Inspect ticket history, custom form responses, claim status, and export transcripts with zero page refreshes.
- 🔎 **Global Command Menu (`Ctrl + K`)**: Quick keyboard navigation across all servers, panels, forms, and settings.
- 👥 **Staff Team Leaderboard**: Track support rep efficiency, total resolutions, and average customer review ratings.

### 🤖 Discord Bot Core (discord.js v14)

- 🔘 **Interactive Buttons & Select Menus**: Multi-department support with customizable button styles, emojis, and labels.
- 📝 **Multi-Question Form Modals**: Prompt users for required inputs (e.g., steps to reproduce, transaction ID) before channel creation.
- 🔒 **In-Channel Ticket Controls**: One-click staff buttons for `Claim`, `Priority`, `Transfer`, `Manage Users`, and `Close`.
- 📜 **HTML Transcripts**: Complete Discord-styled transcript generation (`discord-html-transcripts`) automatically attached upon ticket closure.
- ⏰ **Automated SLA & Inactivity Engine**: Background cron alerting idle channels, warning inactive users, and auto-closing abandoned tickets.
- ⭐ **Customer Satisfaction Surveys (CSAT)**: Interactive 1–5 star rating buttons prompted to users when their ticket is resolved.
- 🚫 **Deflection FAQ & Blacklist**: Answer common questions before ticket creation and block abusive users or roles.

---

## 🛠️ Quick Start & Installation

### Prerequisites

- **Node.js**: `v18.0.0` or higher
- **MongoDB**: Local MongoDB instance (`mongodb://127.0.0.1:27017/discord-ticketbot`) or [MongoDB Atlas URI](https://www.mongodb.com/cloud/atlas)
- **Discord Bot Token**: Created at the [Discord Developer Portal](https://discord.com/developers/applications)

---

### 1. Clone Repository

```bash
git clone https://github.com/your-username/ticketflow.git
cd ticketflow
```

### 2. Install Dependencies

```bash
# Install root backend dependencies (Bot + API)
npm install

# Install dashboard frontend dependencies
cd dashboard && npm install && cd ..
```

### 3. Environment Variables Configuration

Copy the documented `.env.example` file to `.env`:

```bash
cp .env.example .env
```

Open `.env` and fill in your credentials:

```env
# 1. Discord Bot Credentials (Required)
DISCORD_TOKEN=your_bot_token_here
CLIENT_ID=your_client_id_here
CLIENT_SECRET=your_client_secret_here

# 2. Database (Required)
MONGODB_URI=mongodb://127.0.0.1:27017/discord-ticketbot

# 3. Ports & Runtime
NODE_ENV=development
API_PORT=4000
PORT=4000

# 4. Web Dashboard Configuration
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
NEXTAUTH_URL=http://localhost:3000
```

---

### 4. Run Locally

Start both the **Discord Bot / API Server** and the **Next.js Dashboard** simultaneously:

```bash
npm run dev
```

| Service                      | URL                                                                  |
| :--------------------------- | :------------------------------------------------------------------- |
| **Web Dashboard**            | [http://localhost:3000](http://localhost:3000)                       |
| **API Server & Healthcheck** | [http://localhost:4000/api/health](http://localhost:4000/api/health) |

---

## 📁 Repository Structure

```
├── dashboard/               # Next.js 14 Frontend Web Application
│   ├── src/
│   │   ├── components/      # UI components, Layout, Modals, Drawer, Badges
│   │   ├── pages/           # Dashboard routes (Panels, Tickets, Analytics, Settings)
│   │   ├── styles/          # Tailwind CSS design system & tokens
│   │   └── lib/             # Axios API client & Socket.IO hooks
├── src/                     # Node.js Discord Bot & Express API Backend
│   ├── api/                 # Express REST routes & Socket.IO server
│   │   └── routes/          # Guilds, Tickets, Panels, Staff, Automation
│   ├── database/            # Mongoose models & connection helper
│   │   └── models/          # Ticket, Panel, TicketOption, GuildSettings, etc.
│   ├── interactions/        # Button, Select Menu, and Modal submit handlers
│   ├── listeners/           # Discord.js event listeners (ready, interactionCreate)
│   ├── services/            # TicketService, PanelService, FormService, TranscriptService
│   └── index.js             # Bot entrypoint & startup sequence
├── .env.example             # Complete environment variable template
├── .gitignore               # Strict gitignore rules for security
├── package.json             # Root scripts and dependencies
├── reset-db.js              # Database reset utility
└── README.md                # Project documentation
```

---

## 📜 Available Scripts

| Command                     | Description                                                         |
| :-------------------------- | :------------------------------------------------------------------ |
| `npm run dev`               | Starts Discord Bot, Express API, and Next.js Dashboard concurrently |
| `npm run bot` / `npm start` | Starts only the Discord Bot and Express Backend API                 |
| `npm run dashboard`         | Starts the Next.js Dashboard dev server                             |
| `npm run dashboard:build`   | Compiles the production build of the Next.js Dashboard              |
| `npm run db:reset`          | Wipes and resets the MongoDB database to a 100% fresh state         |

---

## 🔒 Security & Privacy Best Practices

- 🛡️ **Zero Hardcoded Secrets**: All sensitive tokens and database connection strings are managed exclusively via `.env`.
- 🔐 **Role-Based Guild Protection**: Dashboard API endpoints enforce strict Discord OAuth2 permission verification (`requireAuth`).
- ⚡ **Input Sanitization**: Multi-question modal form inputs and channel names are validated and sanitized to prevent injection errors.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE). Built for high-performance Discord communities.
