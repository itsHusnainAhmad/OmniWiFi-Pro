# 🌐 OmniWiFi Pro — Smart Wireless Network Management Portal

### 👨‍💻 Created & Handcrafted by **[Husnain Ahmad](https://github.com/itsHusnainAhmad)**

[![Next.js](https://img.shields.io/badge/Next.js-14-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](https://choosealicense.com/licenses/mit/)

> **A full-stack WiFi hotspot and client management dashboard with real-time device monitoring, bandwidth control, user session tracking, and a premium dark-themed admin interface — built with Next.js & Express.**

---

<p align="center">
  <img src="OmniWiFi Pro.webp" alt="OmniWiFi Pro Live Preview" width="100%" style="border-radius: 16px; border: 1px solid rgba(255,255,255,0.1); box-shadow: 0 20px 40px rgba(0,0,0,0.5);" />
</p>


## 📖 Overview

**OmniWiFi Pro** is a comprehensive wireless network management portal designed for ISPs, cafes, hotels, co-working spaces, and any business that provides WiFi services to clients. It features a stunning dark-themed admin dashboard built with Next.js 14 and TailwindCSS, backed by a robust Express.js API server for managing connected devices, user sessions, bandwidth allocation, and network health monitoring.

The platform provides real-time visibility into connected clients, their data usage, connection duration, and bandwidth consumption. Network administrators can set speed limits, block/unblock devices, manage user accounts, track revenue from WiFi subscriptions, and view comprehensive usage analytics — all from a single, responsive dashboard.

The architecture follows a modern full-stack pattern with concurrent frontend and backend servers, making it easy to scale, customize, and deploy to any infrastructure.

---

## ✨ Features

- 📡 **Real-Time Device Monitoring** — Live view of all connected devices with MAC addresses, IPs, and signal strength
- 🎛️ **Bandwidth Management** — Set upload/download speed limits per device or per user plan
- 👥 **Client Management** — Create, edit, and manage WiFi user accounts and subscription plans
- 📊 **Usage Analytics** — Detailed charts and graphs showing data consumption, peak hours, and trends
- 🚫 **Device Control** — Block/unblock individual devices from the network in real-time
- ⏱️ **Session Tracking** — Monitor active sessions with connection duration and data transferred
- 💰 **Revenue Dashboard** — Track subscription payments, plan purchases, and revenue metrics
- 🌙 **Premium Dark Theme** — Stunning glassmorphic dark UI with smooth animations and transitions
- 📱 **Fully Responsive** — Optimized for desktop, tablet, and mobile viewing
- 🔐 **Admin Authentication** — Secure login system for network administrators
- 🔄 **Concurrent Architecture** — Frontend (Next.js) and Backend (Express) run simultaneously
- 📋 **Plan Management** — Create tiered WiFi plans with different speeds, quotas, and pricing

---

## 🛠️ Tech Stack

| Technology | Purpose | Version |
|---|---|---|
| Next.js | Frontend Framework | 14.2 |
| React | UI Library | 18.3 |
| TailwindCSS | Styling & Design | 3.4 |
| Express.js | Backend API Server | 4.21 |
| Node.js | Runtime Environment | 18+ |
| Concurrently | Dual Server Runner | 9.1 |
| Nodemon | Development Hot Reload | 3.1 |
| PostCSS | CSS Processing | 8.5 |
| Autoprefixer | CSS Compatibility | 10.4 |

---

## 📂 Folder Structure

```
OmniWiFi Pro/
├── package.json                           # Dependencies & scripts
├── next.config.mjs                        # Next.js configuration
├── tailwind.config.js                     # TailwindCSS theme customization
├── postcss.config.js                      # PostCSS configuration
├── .eslintrc.json                         # ESLint rules
├── .gitignore                             # Git ignore rules
├── app/
│   ├── layout.js                          # Root layout with fonts & metadata
│   ├── page.js                            # Main page entry point
│   └── globals.css                        # Global styles & Tailwind imports
├── components/
│   └── omni-wifi-dashboard.jsx            # Main dashboard component (53KB)
├── backend/
│   └── server.js                          # Express.js API server
├── public/                                # Static assets
└── node_modules/                          # NPM dependencies
```

---

## 🎯 Use Cases

1. **Internet Service Providers (ISPs)** — Manage local WiFi hotspots with user authentication and bandwidth caps
2. **Hotels & Resorts** — Provide guest WiFi with room-based access codes and usage limits
3. **Cafes & Restaurants** — Offer time-limited WiFi access with purchase-based authentication
4. **Co-Working Spaces** — Manage member WiFi accounts with tiered plans and speed tiers
5. **Universities & Schools** — Control campus WiFi with student/staff access management
6. **Events & Conferences** — Temporary WiFi management with session-based access
7. **Apartment Complexes** — Shared WiFi management with per-unit billing and usage tracking

---

## 💻 System Requirements

| Requirement | Minimum | Recommended |
|---|---|---|
| Operating System | Any (Cross-platform) | Windows/Linux |
| Node.js | 18+ | 20+ (LTS) |
| RAM | 1 GB | 4 GB+ |
| Storage | 300 MB | 1 GB+ |
| Browser | Any modern browser | Chrome/Firefox |
| Network | LAN access | Admin network access |

---

## 🚀 Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/itsHusnainAhmad/OmniWiFi-Pro.git
cd "OmniWiFi-Pro"
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Start Development Servers
This launches both the Next.js frontend and Express backend simultaneously:
```bash
npm run dev
```

### 4. Access the Dashboard
- **Frontend:** `http://localhost:3000`
- **Backend API:** `http://localhost:5000`

---

## 📘 How to Use

### Dashboard Overview
1. **Login** to the admin dashboard
2. **View Connected Devices** — See all active clients with real-time stats
3. **Manage Users** — Create WiFi accounts, assign plans, and set quotas
4. **Control Bandwidth** — Set speed limits per device or per user plan
5. **Block Devices** — Instantly block unauthorized or abusive devices
6. **View Analytics** — Track usage trends, peak hours, and revenue

### API Endpoints
```bash
# Get all connected devices
GET /api/devices

# Get user accounts
GET /api/users

# Block a device
POST /api/devices/:mac/block

# Create a WiFi plan
POST /api/plans
```

---

## 📦 Deployment

### Production Build
```bash
npm run build
npm start
```

### Deploy with PM2
```bash
npm install -g pm2
pm2 start npm --name "omniwifi-backend" -- run start:backend
pm2 start npm --name "omniwifi-frontend" -- run start:frontend
```

### Deploy with Docker
```dockerfile
FROM node:20-slim
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
CMD ["npm", "start"]
```

---

## 🔧 Troubleshooting

| Issue | Cause | Solution |
|---|---|---|
| Port 3000 in use | Another process running | Kill the process or change port in `package.json` |
| Backend not starting | Missing dependencies | Run `npm install` again |
| Styles not loading | TailwindCSS build issue | Delete `.next/` and rebuild |
| API connection refused | Backend not running | Ensure both servers start via `npm run dev` |
| Hot reload not working | Nodemon issue | Restart the dev server |
| Build fails | TypeScript/ESLint errors | Run `npm run lint` and fix errors |
| Slow performance | Too many connected devices | Optimize API pagination |

---

## 🗺️ Roadmap

- [ ] 📡 **MikroTik Integration** — Direct API integration with MikroTik routers
- [ ] 📱 **Captive Portal** — Custom login splash page for WiFi authentication
- [ ] 💳 **Payment Gateway** — Online payment for WiFi plans via JazzCash/Easypaisa
- [ ] 📊 **Advanced Analytics** — ML-based usage prediction and network optimization
- [ ] 🔔 **Alerts & Notifications** — Real-time alerts for bandwidth abuse or unauthorized access
- [ ] 🌍 **Multi-Site Management** — Manage multiple hotspot locations from one dashboard
- [ ] 📱 **Mobile Admin App** — React Native companion app for on-the-go management

---

## 👨‍💻 Developer

<table>
  <tr>
    <td><strong>Husnain Ahmad</strong></td>
  </tr>
  <tr>
    <td>📍 Sahiwal, Punjab, Pakistan</td>
  </tr>
</table>

<p>
  <a href="https://wa.me/923446672065"><img src="https://img.shields.io/badge/WhatsApp-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" alt="WhatsApp" /></a>
  <a href="https://github.com/itsHusnainAhmad"><img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" /></a>
  <a href="https://www.linkedin.com/in/husnain-ahmad-undefined-9763992a5/"><img src="https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn" /></a>
  <a href="https://x.com/itshusnainahmad"><img src="https://img.shields.io/badge/Twitter-1DA1F2?style=for-the-badge&logo=twitter&logoColor=white" alt="X/Twitter" /></a>
  <a href="https://www.facebook.com/husnain.ahmad.246152/"><img src="https://img.shields.io/badge/Facebook-1877F2?style=for-the-badge&logo=facebook&logoColor=white" alt="Facebook" /></a>
  <a href="https://www.instagram.com/mortal_bhai_jaan/"><img src="https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white" alt="Instagram" /></a>
  <a href="https://www.tiktok.com/@mortalxhusnain"><img src="https://img.shields.io/badge/TikTok-000000?style=for-the-badge&logo=tiktok&logoColor=white" alt="TikTok" /></a>
  <a href="https://www.youtube.com/@MortalkayPets"><img src="https://img.shields.io/badge/YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="YouTube" /></a>
  <a href="https://husnainahmad.vercel.app/"><img src="https://img.shields.io/badge/Portfolio-%23FF6900.svg?style=for-the-badge&logo=vercel&logoColor=white" alt="Portfolio" /></a>
</p>

---

## 📄 License

```
MIT License

Copyright (c) 2026 Husnain Ahmad
```

---

<p align="center">Built with ❤️ by <strong>Husnain Ahmad</strong></p>