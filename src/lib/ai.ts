// Appel d'un modèle d'IA gratuit via une API compatible OpenAI (côté serveur uniquement).
// Par ordre de priorité : Mistral (MISTRAL_API_KEY, offre « Experiment » gratuite, très bon en français),
// Google Gemini (GEMINI_API_KEY), Groq (GROQ_API_KEY). AI_MODEL change de modèle sans toucher au code.

type Provider = { name: string; url: string; key: string; model: string };

const PROVIDERS = [
  { env: "MISTRAL_API_KEY", name: "Mistral", url: "https://api.mistral.ai/v1/chat/completions", model: "mistral-small-latest" },
  { env: "GEMINI_API_KEY", name: "Gemini", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", model: "gemini-flash-latest" },
  { env: "GROQ_API_KEY", name: "Groq", url: "https://api.groq.com/openai/v1/chat/completions", model: "llama-3.3-70b-versatile" },
];

function provider(): Provider | null {
  for (const p of PROVIDERS) {
    const key = process.env[p.env]?.trim();
    if (key) return { name: p.name, url: p.url, key, model: process.env.AI_MODEL?.trim() || p.model };
  }
  return null;
}

export const aiConfigured = () => provider() !== null;

/** Envoie une consigne et renvoie la réponse JSON du modèle (ou une erreur lisible) */
export async function askJSON(system: string, prompt: string): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
  const p = provider();
  if (!p) return { ok: false, error: "Le Créateur IA n'est pas encore configuré sur ce site." };
  try {
    const res = await fetch(p.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${p.key}` },
      body: JSON.stringify({
        model: p.model,
        temperature: 0.7,
        max_tokens: 8000,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(55_000),
    });
    if (res.status === 429) return { ok: false, error: "L'IA est très sollicitée en ce moment. Réessayez dans une minute." };
    if (!res.ok) {
      console.error(`[ia] ${p.name} ${res.status} :`, (await res.text()).slice(0, 500));
      return { ok: false, error: "L'IA n'a pas pu répondre. Réessayez dans quelques instants." };
    }
    const json = await res.json();
    const content: string = json.choices?.[0]?.message?.content ?? "";
    // Certains modèles entourent le JSON de ```json … ```
    const raw = content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1);
    return { ok: true, data: JSON.parse(raw) };
  } catch (e) {
    console.error(`[ia] ${p.name} :`, e);
    return { ok: false, error: "L'IA a mis trop de temps ou sa réponse était illisible. Réessayez." };
  }
}
