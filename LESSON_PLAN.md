# Plan de clase

## Versión lista para PM

Esta clase muestra cómo un chatbot crece desde una demo hasta una superficie de producto.

La Etapa 1 prueba la interacción básica: una persona hace una pregunta, el Worker agrega una instrucción corta y Workers AI responde.

La Etapa 2 hace que el contenido sea mantenible: los datos del negocio se mueven a un archivo de contexto que una persona de producto, operaciones o negocio puede revisar.

La Etapa 3 vuelve el chatbot operacional: el conocimiento y el historial viven en D1, así que el producto puede actualizarse, medirse y expandirse sin reescribir el prompt cada vez.

## Versión técnica

En esta máquina, ejecutar todo comando de Wrangler o GitHub con:

```bash
direnv exec /Users/sushaantu/Aureolab <comando>
```

Eso mantiene los ejemplos en la cuenta Cloudflare de Aureolab y la cuenta GitHub de Aureolab, no en cuentas personales.

### Etapa 1: Prompt en línea

Ruta: `examples/01-inline-prompt`

Idea central: todo vive en `src/index.ts`.

Usar esta etapa para enseñar:

- Rutas de Worker
- `POST /api/chat`
- `env.AI.run(model, { messages })`
- Diferencia entre system prompt y mensaje del usuario

Comando:

```bash
bun run dev:1
```

Preguntas para pantalla compartida:

- `¿Dónde están ubicados?`
- `Dame el link de Google Maps`
- `¿Son pet friendly?`

### Etapa 2: Archivo de contexto

Ruta: `examples/02-context-file`

Idea central: la lógica del chatbot queda en `src/index.ts`, pero el conocimiento de Grano y Café se mueve a `src/cafe-context.ts`.

Usar esta etapa para enseñar:

- Mantenibilidad del prompt
- Contexto más largo
- Fuente de verdad que negocio puede revisar
- Por qué el modelo debe decir "no tengo esa información" cuando falta contexto

Comando:

```bash
bun run dev:2
```

Preguntas para pantalla compartida:

- `¿Qué venden?`
- `¿Me puedes dar el mapa?`
- `¿Tienen opciones veganas?`
- `¿Cuál es la carta completa?`

### Etapa 3: Base de datos

Ruta: `examples/03-database`

Idea central: D1 guarda filas de conocimiento y mensajes de conversación. El Worker carga ambos antes de llamar a Workers AI.

Usar esta etapa para enseñar:

- Bindings de D1
- Schema SQL y seed data
- IDs de conversación
- Contexto como data de producto, no solo como código

Inicializar D1 local:

```bash
bun run d1:init
```

Comando:

```bash
bun run dev:3
```

Preguntas para pantalla compartida:

- `Voy con mi perro. ¿Puedo ir?`
- `¿Dónde queda exactamente?`
- `¿Qué te dije que iba a llevar?`
- `¿Qué información tienes en la base de datos?`

## Nota sobre el modelo

Los ejemplos usan `@cf/meta/llama-3.1-8b-instruct-fast`.

El modelo original de partida era `@cf/meta/llama-2-7b-chat-int8`, que Cloudflare lista para deprecación el 30 de mayo de 2026. Cloudflare también indica que las variantes `-fast` siguen activas, incluyendo `@cf/meta/llama-3.1-8b-instruct-fast`.
