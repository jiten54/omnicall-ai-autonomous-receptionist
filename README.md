# OmniCall AI – Autonomous Receptionist Platform
<img width="1920" height="1080" alt="Screenshot 2026-06-23 173312" src="https://github.com/user-attachments/assets/7f2e8716-2620-43ee-be48-30a4caab272c" />

## Overview

OmniCall AI is an enterprise-grade autonomous receptionist platform designed to replace traditional IVR systems with intelligent conversational AI.

The platform combines Voice AI, Agentic AI, Retrieval-Augmented Generation (RAG), CRM Memory, Appointment Scheduling, Analytics, and Security Guardrails into a unified cloud-native solution.

Built using modern AI engineering principles, OmniCall AI demonstrates production-inspired architecture for AI Engineers, GenAI Engineers, Applied AI Engineers, and Machine Learning Engineers.

---

## Features

### Voice AI

* Natural language conversations
* Speech-to-Text integration
* Text-to-Speech responses
* Intelligent caller interaction

### Multi-Agent Architecture

* Reception Agent
* Appointment Agent
* Knowledge Agent
* Support Agent
* Analytics Agent

### RAG (Retrieval-Augmented Generation)

* Knowledge base retrieval
* Context-aware responses
* Enterprise information grounding

### CRM Memory System

* Caller history tracking
* Session memory
* Personalized interactions

### Appointment Management

* Smart booking workflows
* Calendar scheduling
* Conflict detection

### Security

* Prompt Injection Protection
* PII Redaction
* Request Validation
* Safety Guardrails

### Analytics Dashboard

* Call monitoring
* Latency metrics
* Agent performance
* Operational insights

---

## Architecture

```text
User
 │
 ▼
Voice Input
 │
 ▼
Speech-to-Text
 │
 ▼
AI Orchestrator
 │
 ├── Memory Ledger
 ├── RAG Knowledge Base
 ├── Multi-Agent Router
 ├── CRM System
 └── Analytics Engine
 │
 ▼
Response Generation
 │
 ▼
Text-to-Speech
 │
 ▼
User
```

## Technology Stack

### Frontend

* React
* TypeScript
* Tailwind CSS
* Vite

### Backend

* Node.js
* Express
* TypeScript

### AI Layer

* Gemini API
* Multi-Agent Orchestration
* Prompt Engineering

### Infrastructure

* Vercel
* Render

---

## Project Structure

```text
omnicall-ai-autonomous-receptionist/

├── src/
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   └── App.tsx
│
├── server.ts
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## Installation

Clone the repository:

```bash
git clone https://github.com/jiten54/omnicall-ai-autonomous-receptionist.git
```

Install dependencies:

```bash
npm install
```

Create environment variables:

```env
GEMINI_API_KEY=YOUR_API_KEY
```

Start development server:

```bash
npm run dev
```

---

## Deployment

### Frontend

Deploy on Vercel

### Backend

Deploy on Render

### Environment Variables

```env
GEMINI_API_KEY=YOUR_API_KEY
NODE_ENV=production
```

---

## Key AI Engineering Concepts Demonstrated

* Agentic AI
* Prompt Engineering
* Context Engineering
* Retrieval-Augmented Generation (RAG)
* AI Routing Systems
* Memory Systems
* LLM Integration
* API Design
* Security Guardrails
* Cloud Deployment

---

## Resume Highlights

* Designed and deployed an enterprise-grade AI receptionist platform.
* Implemented multi-agent orchestration and intelligent routing workflows.
* Built Retrieval-Augmented Generation (RAG) powered knowledge retrieval.
* Developed CRM memory and appointment scheduling systems.
* Integrated cloud-native deployment using Vercel and Render.
* Implemented prompt-injection prevention and security guardrails.

---

## Live Demo

Frontend:
https://omnicall-ai-autonomous-receptionist.vercel.app

Backend:
https://omnicall-ai-autonomous-receptionist.onrender.com

---

## Future Improvements

* FastAPI Migration
* LangGraph Integration
* PostgreSQL Database
* Redis Caching
* ChromaDB / FAISS Vector Search
* Twilio Voice Calling
* OAuth Authentication
* Docker Deployment
* CI/CD Pipelines
* Monitoring & Observability

---

## Author

Jiten Moni Das

AI Engineer | Machine Learning Engineer | Generative AI Developer

Focused on building production-grade AI systems, Agentic AI applications, RAG pipelines, and intelligent automation platforms.
