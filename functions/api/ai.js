export async function onRequestPost({ request, env }) {
  if (!env.AI) return Response.json({ error: "Workers AI binding is not configured yet." }, { status: 503 });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const task = String(body.task || "rewrite");
  const input = String(body.text || "").slice(0, 12000);
  if (!input.trim()) return Response.json({ error: "Please provide text." }, { status: 400 });
  const instructions = {
    email: "Write a clear, professional email based on this request:",
    rewrite: "Rewrite the following text clearly while preserving its meaning:",
    summarize: "Summarize the following text in concise bullet points:",
    caption: "Create three concise social media caption options for this topic:",
    title: "Suggest ten useful, engaging blog titles for this topic:"
  };
  const prompt = (instructions[task] || instructions.rewrite) + "\n\n" + input;
  try {
    const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
      messages: [{ role: "system", content: "You are a helpful writing assistant. Do not invent factual claims." }, { role: "user", content: prompt }]
    });
    return Response.json({ result: result.response || result.output || JSON.stringify(result) });
  } catch (error) {
    return Response.json({ error: "AI request failed. Check the Workers AI model and binding configuration." }, { status: 502 });
  }
}
