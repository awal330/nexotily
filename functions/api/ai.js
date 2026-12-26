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
    const result = await env.AI.run("@cf/zai-org/glm-4.7-flash", {
      messages: [{ role: "system", content: "You are a helpful writing assistant. Do not invent factual claims." }, { role: "user", content: prompt }]
    });
    return Response.json({
  result: result.choices?.[0]?.message?.content || result.response || result.output || "No response generated."
});
  } catch (error) {
  console.error("Workers AI Error:", error);
  return Response.json({
    error: error?.message || String(error)
  }, { status: 502 });
}
}
