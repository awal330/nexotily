export async function onRequestPost({ request, env }) {
  if (!env.AI) return Response.json({ error: "Workers AI binding is not configured yet." }, { status: 503 });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const task = String(body.task || "rewrite");
  const input = String(body.text || "").slice(0, 12000);
  if (!input.trim()) return Response.json({ error: "Please provide text." }, { status: 400 });
  const instructions = {
  email: "Write exactly ONE complete, polished, professional email. Include a suitable subject line and email body. Do not provide multiple options, alternatives, explanations, or introductory comments. Use plain text only.",
  rewrite: "Rewrite the following text clearly and professionally while preserving its original meaning. Return only the rewritten text.",
  summarize: "Summarize the following text in concise, clearly organized plain-text bullet points.",
  caption: "Create exactly three short, professional and engaging social media captions based only on the user's topic. Do not invent offers, discounts, services, guarantees, contact instructions or business claims. Use natural language. Label them Option 1, Option 2 and Option 3. Plain text only. Do not use Markdown, asterisks or hashtags unless requested.",
  title: "Suggest ten engaging and relevant blog titles in a numbered plain-text list."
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
