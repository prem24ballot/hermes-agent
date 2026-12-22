// A text-only model endpoint for the Hermes routine-task profile.
const model = "@cf/meta/llama-3.1-8b-instruct-fast";
const json = (data, status = 200) => Response.json(data, { status });

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/health" && request.method === "GET") return json({ ok: true });
    if (!env.TASK_TOKEN || request.headers.get("authorization") !== "Bearer " + env.TASK_TOKEN) {
      return json({ error: "Authentication required" }, 401);
    }
    if (path === "/v1/models" && request.method === "GET") {
      return json({ object: "list", data: [{ id: model, object: "model", owned_by: "meta" }] });
    }
    if (path !== "/v1/chat/completions" || request.method !== "POST") return json({ error: "Unknown route" }, 404);
    const raw = await request.text();
    if (raw.length > 65536) return json({ error: "Request too large" }, 413);
    let input;
    try {
      input = JSON.parse(raw);
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }
    if (input?.model !== model || !Array.isArray(input.messages) || !input.messages.length ||
        !input.messages.every(m => m && ["system", "user", "assistant"].includes(m.role) && typeof m.content === "string") ||
        input.tools?.length || input.stream) {
      return json({ error: "Use the listed model with non-streaming text messages and tools disabled" }, 400);
    }
    const limit = input.max_completion_tokens ?? input.max_tokens ?? 512;
    if (!Number.isInteger(limit) || limit < 1) return json({ error: "Invalid output limit" }, 400);
    const result = await env.AI.run(model, { messages: input.messages, max_tokens: Math.min(limit, 1024) });
    if (!result.response) return json({ error: "Empty model response" }, 502);
    return json({
      id: "chatcmpl-" + crypto.randomUUID(), object: "chat.completion", created: Math.floor(Date.now() / 1000),
      model, choices: [{ index: 0, message: { role: "assistant", content: result.response }, finish_reason: "stop" }],
      usage: result.usage
    });
  }
};
