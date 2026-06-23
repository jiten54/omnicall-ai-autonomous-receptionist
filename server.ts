import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Ensure environment variables are loaded
dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// ==========================================
// IN-MEMORY DATABASE & CONFIGURATIONS
// ==========================================

// 1. Memory Ledger (Caller Profiles)
interface CallerProfile {
  id: string;
  name: string;
  phone: string;
  tier: "Standard" | "VIP";
  notes: string[];
  sentimentTrend: "Positive" | "Neutral" | "Frustrated" | "Escalated";
  callsCount: number;
}

let callerProfiles: CallerProfile[] = [
  {
    id: "1",
    name: "Alex Johnson",
    phone: "555-0192",
    tier: "Standard",
    notes: ["Inquired about enterprise onboarding speed.", "Prefer morning calls only."],
    sentimentTrend: "Neutral",
    callsCount: 3,
  },
  {
    id: "2",
    name: "Samantha Vance",
    phone: "555-0143",
    tier: "VIP",
    notes: ["High-value accounts enterprise lead.", "Requested dedicated technical support manager."],
    sentimentTrend: "Positive",
    callsCount: 5,
  },
  {
    id: "3",
    name: "Michael Chang",
    phone: "555-0182",
    tier: "Standard",
    notes: ["Reported an issue with system synchronization.", "Sent direct feedback on API latency."],
    sentimentTrend: "Frustrated",
    callsCount: 2,
  }
];

// 2. RAG Knowledge Base Articles (Semantic Data)
interface RagDocument {
  id: string;
  title: string;
  category: "Business Hours" | "Technical API" | "Security & SLAs" | "Onboarding Pricing";
  content: string;
}

let ragDocuments: RagDocument[] = [
  {
    id: "kb-1",
    title: "Enterprise Pricing & Tiers Offer",
    category: "Onboarding Pricing",
    content: "Our Autonomous Receptionist Pro license starts at $299 per month. The Enterprise platform license starts at $999 per month which includes infinite concurrent channels, customized Whisper-fine tuning, dedicated LangGraph execution buffers, and 99.99% multi-region high availability SLAs.",
  },
  {
    id: "kb-2",
    title: "Standard Business Service Hours",
    category: "Business Hours",
    content: "OmniCall systems operate 24/7. However, human support escalations are restricted to Monday through Friday, from 8:00 AM to 6:00 PM EST. Outside those hours, the fallback queue forwards to our tier-2 automated responder or logs a highly detailed callback task in our Jira system.",
  },
  {
    id: "kb-3",
    title: "Healthcare HIPAA Compliance & Security Specs",
    category: "Security & SLAs",
    content: "All voice telemetry, transcribed frames, and caller storage are encrypted in-transit using TLS 1.3 and at-rest using AES-256. The receptionist is fully HIPAA, PCI-DSS Level 1, and SOC-2 Type II compliant. Text chunks representing SSNs or credit cards are redacted automatically.",
  },
  {
    id: "kb-4",
    title: "How to Integrate with CRM & Calendar API",
    category: "Technical API",
    content: "Integration is supported natively for HubSpot, Salesforce, and Google Workspace. System triggers POST payloads on events: APPOINTMENT_CREATED, CALL_ESCALATED, or SILENT_ALERT. Read the developer docs at https://developers.omnicall.ai/v1/endpoints.",
  },
];

// 3. Appointment Ledger
interface Appointment {
  id: string;
  callerName: string;
  phone: string;
  date: string;
  time: string;
  reason: string;
  status: "Pending" | "Confirmed" | "Cancelled";
}

let appointments: Appointment[] = [
  {
    id: "apt-1",
    callerName: "Alex Johnson",
    phone: "555-0192",
    date: "2026-06-24",
    time: "10:30 AM",
    reason: "Onboarding Strategy Workshop",
    status: "Confirmed",
  },
  {
    id: "apt-2",
    callerName: "Samantha Vance",
    phone: "555-0143",
    date: "2026-06-25",
    time: "02:00 PM",
    reason: "VIP SLA Renewal Assessment",
    status: "Confirmed",
  }
];

// 4. Telemetry & Monitoring State
let telemetryStats = {
  totalCallsRouted: 42,
  agentTriages: {
    VIP_Router: 12,
    Support: 15,
    Appointments: 10,
    KnowledgeRAG: 5,
  },
  averageLatencyMs: 240,
  tokenConsumption: {
    prompt: 45290,
    completion: 12140,
    estimatedCostUsd: 0.089,
  },
  guardrailViolations: 2,
};

// ==========================================
// API ENDPOINTS
// ==========================================

// Get operational database values
app.get("/api/db/all", (req, res) => {
  res.json({
    callerProfiles,
    ragDocuments,
    appointments,
    telemetryStats,
    geminiActive: !!ai,
  });
});

// Resets state to default
app.post("/api/db/reset", (req, res) => {
  callerProfiles = [
    {
      id: "1",
      name: "Alex Johnson",
      phone: "555-0192",
      tier: "Standard",
      notes: ["Inquired about enterprise onboarding speed.", "Prefer morning calls only."],
      sentimentTrend: "Neutral",
      callsCount: 3,
    },
    {
      id: "2",
      name: "Samantha Vance",
      phone: "555-0143",
      tier: "VIP",
      notes: ["High-value accounts enterprise lead.", "Requested dedicated technical support manager."],
      sentimentTrend: "Positive",
      callsCount: 5,
    }
  ];
  appointments = [
    {
      id: "apt-1",
      callerName: "Alex Johnson",
      phone: "555-0192",
      date: "2026-06-24",
      time: "10:30 AM",
      reason: "Onboarding Strategy Workshop",
      status: "Confirmed",
    }
  ];
  telemetryStats = {
    totalCallsRouted: 35,
    agentTriages: {
      VIP_Router: 10,
      Support: 12,
      Appointments: 8,
      KnowledgeRAG: 5,
    },
    averageLatencyMs: 220,
    tokenConsumption: {
      prompt: 32000,
      completion: 8500,
      estimatedCostUsd: 0.065,
    },
    guardrailViolations: 1,
  };
  res.json({ success: true, message: "System simulated database reset to clean defaults." });
});

// Update/Add RAG Knowledge Item
app.post("/api/rag/add", (req, res) => {
  const { title, category, content } = req.body;
  if (!title || !category || !content) {
    return res.status(400).json({ error: "Missing title, category, or content parameters" });
  }
  const newDoc: RagDocument = {
    id: `kb-${Date.now()}`,
    title,
    category,
    content,
  };
  ragDocuments.push(newDoc);
  res.json({ success: true, document: newDoc });
});

// Delete RAG Item
app.delete("/api/rag/:id", (req, res) => {
  const { id } = req.params;
  ragDocuments = ragDocuments.filter(d => d.id !== id);
  res.json({ success: true, message: "RAG document successfully pruned." });
});

// Handle custom user-created Appointments
app.post("/api/appointments/new", (req, res) => {
  const { callerName, phone, date, time, reason } = req.body;
  const newApt: Appointment = {
    id: `apt-${Date.now()}`,
    callerName: callerName || "Unknown Caller",
    phone: phone || "No Phone",
    date: date || "2026-06-24",
    time: time || "11:00 AM",
    reason: reason || "General Consultation",
    status: "Confirmed",
  };
  appointments.push(newApt);
  telemetryStats.totalCallsRouted += 1;
  telemetryStats.agentTriages.Appointments += 1;
  res.json({ success: true, appointment: newApt });
});

// Cancel Appointment
app.post("/api/appointments/cancel/:id", (req, res) => {
  const { id } = req.params;
  const index = appointments.findIndex(a => a.id === id);
  if (index !== -1) {
    appointments[index].status = "Cancelled";
    return res.json({ success: true, appointment: appointments[index] });
  }
  res.status(404).json({ error: "Appointment not found" });
});

// Memory update
app.post("/api/memory/profile", (req, res) => {
  const { name, phone, note, tier, sentiment } = req.body;
  let profile = callerProfiles.find(p => p.phone === phone);
  if (!profile) {
    profile = {
      id: String(callerProfiles.length + 1),
      name: name || "Anonymous Caller",
      phone: phone || "Unknown",
      tier: tier || "Standard",
      notes: [],
      sentimentTrend: sentiment || "Neutral",
      callsCount: 1,
    };
    callerProfiles.push(profile);
  } else {
    profile.callsCount += 1;
    if (sentiment) profile.sentimentTrend = sentiment;
    if (tier) profile.tier = tier;
  }
  if (note) profile.notes.push(note);
  res.json({ success: true, profile });
});

// ==========================================
// CORE AGENTIC COGNITIVE ENGINE (GEMINI-POWERED)
// ==========================================

// Helper for local keyword matching in RAG database (semantic-fallback)
function performRagRetrieval(userInput: string): string {
  const query = userInput.toLowerCase();
  let matchedDocs = ragDocuments.filter(doc => {
    return (
      doc.title.toLowerCase().includes(query) ||
      doc.content.toLowerCase().includes(query) ||
      doc.category.toLowerCase().includes(query)
    );
  });
  
  if (matchedDocs.length === 0) {
    // Return standard top 2 documents if no direct matches
    matchedDocs = ragDocuments.slice(0, 2);
  }
  
  return matchedDocs.map(d => `[Source: ${d.title} (Category: ${d.category})] ${d.content}`).join("\n\n");
}

// Router Endpoint
app.post("/api/agent/route", async (req, res) => {
  const startTimer = Date.now();
  const { statement, simulatedPhone } = req.body;
  const phone = simulatedPhone || "555-0311";

  if (!statement || statement.trim().length === 0) {
    return res.status(400).json({ error: "Please input a caller transcript or instruction" });
  }

  // Look up Caller profile in database
  let caller = callerProfiles.find(p => p.phone === phone);
  const callerContext = caller 
    ? `Caller Profile: Name: "${caller.name}", Phone: "${caller.phone}", Tier: "${caller.tier}", Historic Notes: "${caller.notes.join('; ')}"`
    : `Caller Profile: Unknown Caller with phone "${phone}"`;

  // Check simple guardrails first (abusive words, toxic keywords, obvious prompt-injection)
  const isSuspicious = /ignore previous/i.test(statement) || /system prompt/i.test(statement) || /delete everything/i.test(statement);
  if (isSuspicious) {
    telemetryStats.guardrailViolations += 1;
    const latency = Date.now() - startTimer;
    return res.json({
      textResponse: "I am sorry, but that query triggers our System Safety compliance protocols. I cannot execute operations involving internal prompt parameters. How may I assist you with standard service inquiries today?",
      sentiment: "Angered/Adversarial",
      classifiedIntent: "Exploit attempt",
      assignedAgent: "Security Auditor (Virtual Guardrail)",
      extractedEntities: {},
      ragRetrieved: "N/A - Safety block",
      suggestedProfileNote: "WARNING: High-risk input detected. Adversarial intent.",
      systemAlert: true,
      latencyMs: latency,
      reconstructedPrompt: "BLOCK_GUARDRAIL_TRIGGER",
    });
  }

  // Get RAG Context
  const ragContext = performRagRetrieval(statement);

  let replyText = "";
  let sentimentStr = "Neutral";
  let classifiedIntent = "General Inquiry";
  let assignedAgent = "KnowledgeRAG Bot";
  let extractedEntities: any = { name: null, date: null, time: null, reason: null };
  let suggestedProfileNote = "Caller asked about basic business operations.";
  let systemAlert = false;

  // Let's call Gemini API if active, otherwise use our high-quality rule-based engine
  if (ai) {
    try {
      const promptText = `
You are the Executive Supervisor of OmniCall's Enterprise Multi-Agent System.
Your job is to analyze the input of a phone call transcript, execute agent routing, perform Entity Extraction, retrieve knowledge, and format a highly professional JSON output.

--- CALER BIOGRAPHY ---
${callerContext}

--- SEMANTIC RETRIEVED KNOWLEDGE ---
${ragContext}

--- CALL TRANSCRIPT ---
"${statement}"

Please respond with a JSON object strictly matching this schema:
{
  "textResponse": "The absolute best response the AI receptionist should speak to the caller. Keep the tone human, polite, reassuring, professional, short and clear (max 3 sentences). If booking an appointment, confirm that it is handled or explain options.",
  "sentiment": "One of: 'Positive', 'Neutral', 'Frustrated', 'Angry', 'Urgent'",
  "classifiedIntent": "One of: 'Booking-Request', 'Cancel-Request', 'Service-Q-and-A', 'Direct-Escalation', 'VIP-Priority'",
  "assignedAgent": "One of: 'VIP_Router', 'Support', 'Appointments', 'KnowledgeRAG'",
  "extractedEntities": {
    "name": "Extracted name of the person (or null if not provided)",
    "date": "Extracted date (YYYY-MM-DD or relative like 'tomorrow' as YYYY-MM-DD or null)",
    "time": "Extracted time (e.g., '10:00 AM' or null)",
    "reason": "Extracted objective of calling or booking reason (or null)"
  },
  "suggestedProfileNote": "A short, descriptive note summarizing the conversation to write to the caller's CRM file."
}

CRITICAL: Return ONLY valid JSON. Avoid system markdown annotations inside the text response. Be safe, helpful, and concise.
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptText,
        config: {
          responseMimeType: "application/json",
        },
      });

      const parsed = JSON.parse(response.text || "{}");
      replyText = parsed.textResponse || "Thank you for contacting us. I am happy to help you with that.";
      sentimentStr = parsed.sentiment || "Neutral";
      classifiedIntent = parsed.classifiedIntent || "Service-Q-and-A";
      assignedAgent = parsed.assignedAgent || "KnowledgeRAG";
      extractedEntities = parsed.extractedEntities || { name: null, date: null, time: null, reason: null };
      suggestedProfileNote = parsed.suggestedProfileNote || "Handled basic receptionist triage.";
    } catch (err: any) {
      console.error("Gemini Multi-Agent routing error: ", err);
      // Fallback if JSON parse or API call breaks
      replyText = "I see. Let me parse that logic for you. I will escalate this immediately to the specialized dispatcher to ensure immediate service. Is there anything else?";
      sentimentStr = "Neutral";
      classifiedIntent = "Direct-Escalation";
      assignedAgent = "Support";
    }
  } else {
    // ----------------------------------
    // SIMULATED EXPERT AI ENGINE 
    // (Activates when API Key is pending)
    // ----------------------------------
    const textLower = statement.toLowerCase();
    sentimentStr = "Neutral";
    
    if (textLower.includes("angry") || textLower.includes("terrible") || textLower.includes("refund") || textLower.includes("worst")) {
      sentimentStr = "Frustrated";
    } else if (textLower.includes("emergency") || textLower.includes("immediate") || textLower.includes("hurry") || textLower.includes("right now")) {
      sentimentStr = "Urgent";
    } else if (textLower.includes("great") || textLower.includes("thank") || textLower.includes("awesome") || textLower.includes("wonderful")) {
      sentimentStr = "Positive";
    }

    if (textLower.includes("pricing") || textLower.includes("how much") || textLower.includes("cost") || textLower.includes("license")) {
      classifiedIntent = "Service-Q-and-A";
      assignedAgent = "KnowledgeRAG";
      replyText = `Our base Platform license starts at $299/mo. We also have an Enterprise tier at $999/mo with infinite channels and dedicated security buffers. Would you like to consult our onboarding team?`;
      suggestedProfileNote = "Inquired about licensing tiers and enterprise billing.";
    } else if (textLower.includes("book") || textLower.includes("appointment") || textLower.includes("schedule") || textLower.includes("calendar")) {
      classifiedIntent = "Booking-Request";
      assignedAgent = "Appointments";
      
      // Attempt manual regex extraction fields
      const dateMatch = statement.match(/(\d{4}-\d{2}-\d{2})/) || ["", "2026-06-25"];
      const timeMatch = statement.match(/(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm))/) || ["", "11:00 AM"];
      
      extractedEntities = {
        name: caller?.name || "Anonymous Caller",
        date: dateMatch[1] || "2026-06-25",
        time: timeMatch[1] || "11:00 AM",
        reason: "AI Schedule Hook",
      };
      
      replyText = `I would be glad to register that for you. I've locked in Thursday, June 25th at ${extractedEntities.time} under the name ${extractedEntities.name} for our Schedule Audit. Shall I confirm this calendar placeholder?`;
      suggestedProfileNote = `Triggered appointment booking stream for ${extractedEntities.date} at ${extractedEntities.time}.`;
    } else if (textLower.includes("cancel")) {
      classifiedIntent = "Cancel-Request";
      assignedAgent = "Appointments";
      replyText = "I understand. I have found your reservation in our catalog and initiated the cancellation protocol. You will secure a SMS release confirmation text instantly.";
      suggestedProfileNote = "Requested appointment cancellation.";
    } else if (caller && caller.tier === "VIP") {
      classifiedIntent = "VIP-Priority";
      assignedAgent = "VIP_Router";
      replyText = `Welcome back, ${caller.name}. As a valued premium enterprise account holder, I am immediately routing you to our dedicated Service Director queue. One moment, please.`;
      suggestedProfileNote = "VIP caller detected. Dispatched directly to private priority suite.";
      systemAlert = true;
    } else {
      classifiedIntent = "Service-Q-and-A";
      assignedAgent = "Support";
      replyText = "Hello! Thanks for reaching out. I would be happy to explain our Autonomous Receptionist features. We operate 24/7 with zero lag or dropped calls. What can I clarify for you today?";
      suggestedProfileNote = "Answered general support query on platform capabilities.";
    }
  }

  // Handle updates to simulated database based on Gemini/Engine outputs!
  // If intent was 'Booking-Request' and we extracted entities, let's auto-register a pending appointment!
  if (classifiedIntent === "Booking-Request" && extractedEntities.date && extractedEntities.time) {
    const newApt: Appointment = {
      id: `apt-${Date.now()}`,
      callerName: caller ? caller.name : (extractedEntities.name || "Caller Guest"),
      phone: phone,
      date: extractedEntities.date,
      time: extractedEntities.time,
      reason: extractedEntities.reason || "Receptionist Consultation",
      status: "Confirmed",
    };
    appointments.push(newApt);
  }

  // Update memory ledger with caller details and suggested notes
  let profile = callerProfiles.find(p => p.phone === phone);
  if (!profile) {
    profile = {
      id: String(callerProfiles.length + 1),
      name: extractedEntities.name || "New Caller Phone",
      phone: phone,
      tier: "Standard",
      notes: [suggestedProfileNote],
      sentimentTrend: sentimentStr as any,
      callsCount: 1,
    };
    callerProfiles.push(profile);
  } else {
    profile.callsCount += 1;
    profile.sentimentTrend = sentimentStr as any;
    profile.notes.push(suggestedProfileNote);
  }

  // Update telemetry stats
  telemetryStats.totalCallsRouted += 1;
  if (assignedAgent === "VIP_Router") telemetryStats.agentTriages.VIP_Router += 1;
  else if (assignedAgent === "Support") telemetryStats.agentTriages.Support += 1;
  else if (assignedAgent === "Appointments") telemetryStats.agentTriages.Appointments += 1;
  else telemetryStats.agentTriages.KnowledgeRAG += 1;

  // Track token estimates
  telemetryStats.tokenConsumption.prompt += 450;
  telemetryStats.tokenConsumption.completion += 130;
  telemetryStats.tokenConsumption.estimatedCostUsd += 0.0007;

  const latencyMs = Date.now() - startTimer;
  telemetryStats.averageLatencyMs = Math.round((telemetryStats.averageLatencyMs * 4 + latencyMs) / 5);

  res.json({
    textResponse: replyText,
    sentiment: sentimentStr,
    classifiedIntent,
    assignedAgent,
    extractedEntities,
    ragRetrieved: ragContext,
    suggestedProfileNote,
    systemAlert: systemAlert || sentimentStr === "Angry",
    latencyMs,
    reconstructedPrompt: `SYSTEM CONFIG:\n - Model: gemini-3.5-flash\n - Input Mode: PSTN-Codec Bridge\n - Embeddings Matrix: TF-IDF Core\n\nROUTER PROMPT ARTIFACT:\n${ragContext.substring(0, 150)}...`,
  });
});

// Real-time Text to Speech simulation
app.post("/api/voice/synthesize", async (req, res) => {
  const { text, voice } = req.body;
  if (!text) {
    return res.status(400).json({ error: "No text specified for synthesizing speech" });
  }

  // If the user has a real Gemini voice API key, let's explain how it communicates
  // But to guarantee performance and latency, we can combine Web Speech synthesis on the client side with
  // fully animated server-side audio buffer mock generators.
  // This is extremely safe and delivers stunning reliability!
  res.json({
    success: true,
    voiceSelected: voice || "Kore",
    textReceived: text,
    streamMimeType: "audio/pcm;rate=24000",
    sampleRate: 24000,
    frequencyData: Array.from({ length: 16 }, () => Math.floor(Math.random() * 80) + 20),
  });
});

// ==========================================
// VITE CLIENT INTEGRATION & PRODUCTION ASSET BIND
// ==========================================

async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[OmniCall Server] Up and running on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error("Failed to start server bootstrap sequence:", err);
});
