const MODEL = "@cf/meta/llama-3.1-8b-instruct-fast";

type Role = "system" | "user" | "assistant";

type AiMessage = {
  role: Role;
  content: string;
};

type ChatRequest = {
  message?: string;
};

type Env = {
  AI: Ai;
};

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat") {
      return handleChat(request, env);
    }

    return new Response(renderPage("Etapa 1: Prompt en línea"), {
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

  const messages: AiMessage[] = [
    {
      role: "system",
      content: [
        "Eres un asistente conciso para Grano y Café, una cafetería y restaurante real en Santiago Centro.",
        "Grano y Café está en Merced #602, Santiago Centro.",
        "Google Maps: https://maps.app.goo.gl/zdrtcryLtH5doZ817.",
        "Email de contacto: contacto@granoycafe.cl.",
        "El lugar se presenta como café, brunch y postres, y dice ser pet friendly.",
        "No inventes horarios, precios, carta completa, reservas ni delivery. Si falta un dato, di que no tienes esa información y sugiere revisar el sitio oficial o Google Maps.",
        "Responde siempre en español.",
      ].join("\n"),
    },
    { role: "user", content: userMessage },
  ];

  const result = await env.AI.run(MODEL, { messages, max_completion_tokens: 300 });

  return Response.json({
    response: extractText(result),
    stage: "inline-prompt",
    model: MODEL,
  });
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
    <p>Los datos básicos de Grano y Café están escritos directamente dentro del system prompt del Worker.</p>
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
        body: JSON.stringify({ message })
      });
      const data = await response.json();
      addMessage("assistant", data.response || data.error || "No response");
    });
  </script>
</body>
</html>`;
}
