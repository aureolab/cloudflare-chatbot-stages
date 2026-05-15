const MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";

type Role = "system" | "user" | "assistant";

type AiMessage = {
  role: Role;
  content: string;
};

type ChatRequest = {
  message?: string;
  conversationId?: string;
};

type KnowledgeRow = {
  category: string;
  title: string;
  content: string;
};

type StoredMessageRow = {
  role: "user" | "assistant";
  content: string;
};

type Env = {
  AI: Ai;
  DB: D1Database;
};

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat") {
      return handleChat(request, env);
    }

    if (url.pathname === "/api/knowledge") {
      return listKnowledge(env);
    }

    return new Response(renderPage("Etapa 3: Contexto desde base de datos"), {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  },
} satisfies ExportedHandler<Env>;

async function handleChat(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const body = (await request.json().catch(() => ({}))) as ChatRequest;
  const userMessage = body.message?.trim();

  if (!userMessage) {
    return Response.json({ error: "Message is required" }, { status: 400 });
  }

  const conversationId = body.conversationId || crypto.randomUUID();
  await ensureConversation(env.DB, conversationId);
  await saveMessage(env.DB, conversationId, "user", userMessage);

  const [knowledge, history] = await Promise.all([
    loadKnowledge(env.DB),
    loadRecentMessages(env.DB, conversationId),
  ]);

  const messages: AiMessage[] = [
    {
      role: "system",
      content: [
        "Eres un asistente para Grano y Café, una cafetería y restaurante real en Santiago Centro.",
        "Usa el contexto de la base de datos como tu fuente de verdad.",
        "Responde siempre en español, de forma breve. Si la base de datos no contiene la respuesta, di que no tienes esa información.",
        "",
        formatKnowledge(knowledge),
      ].join("\n"),
    },
    ...history,
  ];

  const result = await env.AI.run(MODEL, { messages, max_completion_tokens: 350 });
  const responseText = extractText(result);

  await saveMessage(env.DB, conversationId, "assistant", responseText);

  return Response.json({
    response: responseText,
    conversationId,
    stage: "database",
    model: MODEL,
    contextItems: knowledge.length,
  });
}

async function listKnowledge(env: Env): Promise<Response> {
  const rows = await loadKnowledge(env.DB);
  return Response.json({ knowledge: rows });
}

async function ensureConversation(db: D1Database, conversationId: string): Promise<void> {
  await db
    .prepare("INSERT OR IGNORE INTO conversations (id) VALUES (?)")
    .bind(conversationId)
    .run();
}

async function saveMessage(
  db: D1Database,
  conversationId: string,
  role: "user" | "assistant",
  content: string,
): Promise<void> {
  await db
    .prepare("INSERT INTO messages (conversation_id, role, content) VALUES (?, ?, ?)")
    .bind(conversationId, role, content)
    .run();
}

async function loadKnowledge(db: D1Database): Promise<KnowledgeRow[]> {
  const result = await db
    .prepare("SELECT category, title, content FROM knowledge_base ORDER BY category, title")
    .all<KnowledgeRow>();

  return result.results || [];
}

async function loadRecentMessages(db: D1Database, conversationId: string): Promise<AiMessage[]> {
  const result = await db
    .prepare(
      `SELECT role, content
       FROM messages
       WHERE conversation_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 8`,
    )
    .bind(conversationId)
    .all<StoredMessageRow>();

  return (result.results || [])
    .reverse()
    .map((message) => ({ role: message.role, content: message.content }));
}

function formatKnowledge(rows: KnowledgeRow[]): string {
  if (rows.length === 0) {
    return "Todavía no hay conocimiento cargado. Di que revisen el sitio oficial o Google Maps.";
  }

  return rows
    .map((row) => `## ${row.category}: ${row.title}\n${row.content}`)
    .join("\n\n");
}

function extractText(result: unknown): string {
  if (typeof result === "string") return result;
  if (result && typeof result === "object") {
    const value = result as {
      response?: unknown;
      error?: unknown;
      choices?: Array<{
        message?: { content?: unknown };
        delta?: { content?: unknown };
        text?: unknown;
      }>;
    };

    if (typeof value.response === "string") return value.response;
    if (typeof value.error === "string") return value.error;
    const firstChoice = value.choices?.[0];
    const messageText = contentToText(firstChoice?.message?.content);
    if (messageText) return messageText;
    const deltaText = contentToText(firstChoice?.delta?.content);
    if (deltaText) return deltaText;
    const choiceText = contentToText(firstChoice?.text);
    if (choiceText) return choiceText;
  }

  return JSON.stringify(result);
}

function contentToText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) {
          const text = (part as { text?: unknown }).text;
          return typeof text === "string" ? text : "";
        }
        return "";
      })
      .filter(Boolean)
      .join("");
  }

  return "";
}

function renderPage(title: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <style>
    body { font-family: Inter, system-ui, sans-serif; margin: 0; background: #f7f7f4; color: #171717; }
    main { max-width: 760px; margin: 0 auto; padding: 48px 20px; }
    h1 { font-size: 28px; margin: 0 0 8px; }
    p { color: #555; margin: 0 0 24px; }
    #messages { display: grid; gap: 12px; min-height: 320px; background: white; border: 1px solid #ddd; border-radius: 8px; padding: 16px; align-content: start; }
    .message { max-width: 80%; padding: 10px 12px; border-radius: 8px; white-space: pre-wrap; line-height: 1.45; }
    .user { justify-self: end; background: #171717; color: white; }
    .assistant { justify-self: start; background: #eeeeea; }
    form { display: flex; gap: 8px; margin-top: 12px; }
    input { flex: 1; padding: 12px; border: 1px solid #bbb; border-radius: 8px; font: inherit; }
    button { padding: 12px 16px; border: 0; border-radius: 8px; background: #171717; color: white; font: inherit; cursor: pointer; }
  </style>
</head>
<body>
  <main>
    <h1>${title}</h1>
    <p>El Worker lee conocimiento e historial de conversación desde D1 antes de llamar a Workers AI.</p>
    <section id="messages" aria-live="polite"></section>
    <form id="chat-form">
      <input id="message-input" autocomplete="off" placeholder="Pregunta sobre Grano y Café">
      <button>Enviar</button>
    </form>
  </main>
  <script>
    const form = document.querySelector("#chat-form");
    const input = document.querySelector("#message-input");
    const messages = document.querySelector("#messages");
    let conversationId = localStorage.getItem("stage3ConversationId") || "";

    function addMessage(role, text) {
      const node = document.createElement("div");
      node.className = "message " + role;
      node.textContent = text;
      messages.append(node);
      messages.scrollTop = messages.scrollHeight;
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const message = input.value.trim();
      if (!message) return;
      input.value = "";
      addMessage("user", message);

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message, conversationId })
      });
      const data = await response.json();
      if (data.conversationId) {
        conversationId = data.conversationId;
        localStorage.setItem("stage3ConversationId", conversationId);
      }
      addMessage("assistant", data.response || data.error || "No response");
    });
  </script>
</body>
</html>`;
}
