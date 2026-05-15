# Etapas para enseñar un chatbot con Cloudflare

Tres ejemplos completos de chatbots con Cloudflare Workers AI. Todos hacen lo mismo, pero cada etapa muestra una forma más madura de manejar contexto.

## Etapas

1. `examples/01-inline-prompt` - chatbot mínimo con datos básicos de Grano y Café dentro del system prompt.
2. `examples/02-context-file` - mismo chatbot, pero el conocimiento del café vive en un archivo de contexto.
3. `examples/03-database` - mismo chatbot, pero el conocimiento y los mensajes de conversación vienen desde D1.

Todos usan la forma actual del binding de Workers AI:

```ts
await env.AI.run(MODEL, { messages });
```

El modelo por defecto es `@cf/meta/llama-3.1-8b-instruct-fast`. Cloudflare anunció que modelos antiguos como `@cf/meta/llama-2-7b-chat-int8` entran en deprecación el 30 de mayo de 2026, mientras que las variantes `-fast` siguen activas.

## Ejecutar localmente

En la máquina de Sushaantu, ejecutar los comandos con el contexto de Aureolab para usar las cuentas correctas de Cloudflare y GitHub:

```bash
direnv exec /Users/sushaantu/Aureolab bun run dev:1
```

Identidad local verificada:

- Cloudflare: `su@aureolab.cl`, cuenta `Aureolab`
- GitHub activo: `su-aureolab`

Para estudiantes en sus propias máquinas, pueden usar los comandos normales después de iniciar sesión en su propia cuenta de Cloudflare.

```bash
bun install
bun run dev:1
bun run dev:2
bun run d1:init
bun run dev:3
```

Abrir la URL de Wrangler, normalmente `http://127.0.0.1:8787`.

## Flujo de enseñanza

Etapa 1 enseña el modelo mental: el navegador envía un mensaje, el Worker agrega un system prompt, y la IA responde.

Etapa 2 enseña mantenibilidad: el prompt queda corto y los datos del negocio viven en un archivo editable.

Etapa 3 enseña producto: el contexto es data, las conversaciones tienen IDs, y el producto puede actualizar conocimiento sin redeployar código.

## Notas para PM

Usar Etapa 1 para explicar: "¿cuál es el chatbot útil más pequeño?"

Usar Etapa 2 para explicar: "¿dónde debería vivir el conocimiento que una persona no técnica necesita revisar?"

Usar Etapa 3 para explicar: "¿cuándo un chatbot deja de ser una demo y empieza a ser una superficie de producto?"
