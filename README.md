<div align="center">

# تبيّن | Tabayyan

### Verify Before You Trust. Think Before You Click.

An AI-powered platform for suspicious message analysis, phishing detection, and security incident triage.

[Live Demo](https://tabayyan-project.vercel.app/ar) · [Repository](https://github.com/Asail7/Tabayyan-project)

---

**Not every message deserves your trust.**

Tabayyan helps users identify potential phishing attempts, fraudulent messages, and suspicious URLs through AI-assisted security analysis and actionable recommendations.

</div>

---

## Overview

Digital scams and phishing attacks are becoming increasingly sophisticated. From fake banking notifications to fraudulent delivery messages and impersonation attempts, identifying malicious content is not always straightforward.

**Tabayyan** is designed to make cybersecurity awareness more accessible by transforming suspicious digital content into understandable security findings.

Users can submit suspicious messages, emails, chat conversations, URLs, or descriptions of security incidents and receive an analysis that highlights potential risks, supporting evidence, and recommended actions.

The platform is built with an Arabic-first experience while supporting both Arabic and English interfaces.

## Features

### Message Analysis
Analyze suspicious content from multiple sources:

- SMS and text messages.
- Emails and phishing attempts.
- WhatsApp messages and conversations.
- Descriptions of suspicious security incidents.

### URL Inspection
Assess suspicious URLs without intentionally visiting or opening their destinations.

- Examine URL characteristics.
- Identify suspicious patterns.
- Assess potential security risks.

### AI-Assisted Threat Analysis
Leverage Google's Gemini AI to help interpret suspicious content and identify potential indicators of social engineering and phishing.

### Privacy-Aware Processing
Privacy is considered throughout the analysis workflow.

- Detect and conceal sensitive information before analysis.
- Protect personally identifiable information such as phone numbers, account numbers, and identity information.
- Avoid directly opening submitted URLs during inspection.

### Actionable Security Reports
Present analysis results in an understandable format, including:

- Risk level.
- Identified warning signs.
- Supporting evidence.
- Recommended next steps.

### Incident Management
Registered users can save security reports and follow up on previously reported incidents.

### Bilingual Interface
- Arabic and English language support.
- Native RTL and LTR layouts.
- Responsive interface across different screen sizes.

### Accessible Scanning
The core scanning experience is available without requiring an account. Registration is intended for users who want to save and track their reports.

---

## How It Works

| Step | Process | Description |
|:---:|---|---|
| 01 | Submit | Paste a suspicious message, provide a URL, or describe an incident. |
| 02 | Protect & Analyze | Sensitive information is concealed before analysis, and submitted content is examined. |
| 03 | Review | Receive a security report with a risk assessment and supporting indicators. |
| 04 | Take Action | Follow practical recommendations to respond safely. |

---

## Technology Stack

Tabayyan is built using a modern web development stack:

| Technology | Purpose |
|---|---|
| Next.js 16 | Full-stack React framework |
| React 19 | User interface development |
| TypeScript | Type-safe application development |
| Tailwind CSS 4 | Styling and responsive design |
| Google Gemini API | AI-assisted content analysis |
| Supabase | Backend services and data management |
| Zod | Data validation and schema enforcement |
| Recharts | Data visualization |
| Lucide React | Interface icons |
| Vercel | Application deployment |

---

## Getting Started

Follow these instructions to run Tabayyan locally.

### Prerequisites

- Node.js 20.9 or later.
- npm.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/Asail7/Tabayyan-project.git
cd Tabayyan-project
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the root directory.

Configure the required environment variables using `.env.example` as a reference.

Keep all API keys, database credentials, and private configuration values secure.

### 4. Run the Development Server

```bash
npm run dev
```

Open your browser and navigate to:

```text
http://localhost:3000
```

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server. |
| `npm run build` | Build the application for production. |
| `npm run start` | Start the production server. |
| `npm run lint` | Run ESLint checks. |

---

## Project Structure

The application follows a modular Next.js architecture:

```text
Tabayyan-project/
│
├── public/                  # Static assets
│
├── scripts/                 # Project scripts
│
├── src/
│   ├── app/                 # Application routes and layouts
│   ├── components/          # Reusable UI components
│   ├── i18n/                # Internationalization
│   └── lib/                 # Shared utilities and services
│
├── supabase/
│   └── migrations/          # Database migrations
│
├── .env.example             # Environment configuration template
├── next.config.ts           # Next.js configuration
├── package.json             # Dependencies and scripts
└── tsconfig.json            # TypeScript configuration
```

---

## Security & Privacy

Tabayyan is designed with privacy-conscious analysis in mind.

- Sensitive information is concealed before content analysis.
- Submitted URLs are inspected without intentionally navigating to their destinations.
- API credentials and private configuration are managed through environment variables.
- Analysis results are intended to support informed security decisions.

**Important:** Tabayyan provides security guidance, not a guarantee that content is safe or malicious. Users should continue exercising caution when interacting with unfamiliar messages and links.

---

## Project Vision

The goal of Tabayyan is to bridge the gap between everyday digital users and cybersecurity awareness.

By combining AI-assisted analysis, privacy-conscious processing, and accessible security reporting, the platform aims to help people recognize digital threats before they become incidents.

**تحقّق قبل أن تضغط.**

---

<div align="center">

**Tabayyan | تبيّن**

Built to promote safer digital interactions.

[Live Application](https://tabayyan-project.vercel.app/ar)

</div>