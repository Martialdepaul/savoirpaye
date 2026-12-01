// Appel d'un modèle d'IA gratuit via une API compatible OpenAI (côté serveur uniquement).
// Par ordre de priorité : Mistral (MISTRAL_API_KEY, offre « Experiment » gratuite, très bon en français),
// Google Gemini (GEMINI_API_KEY), Groq (GROQ_API_KEY). AI_MODEL change le modèle du premier service.
// Plusieurs clés peuvent coexister : si un service est saturé ou en panne, le suivant prend le relais.

type Provider = { name: string; url: string; key: string; model: string };

const PROVIDERS = [
  { env: "MISTRAL_API_KEY", name: "Mistral", url: "https://api.mistral.ai/v1/chat/completions", model: "mistral-small-latest" },
  { env: "GEMINI_API_KEY", name: "Gemini", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", model: "gemini-flash-latest" },
  { env: "GROQ_API_KEY", name: "Groq", url: "https://api.groq.com/openai/v1/chat/completions", model: "llama-3.3-70b-versatile" },
];

/** Durée maximale d'une génération (la page doit autoriser un peu plus : `maxDuration`) */
const BUDGET_MS = 110_000;

function providers(): Provider[] {
  const list: Provider[] = [];
  for (const p of PROVIDERS) {
    const key = process.env[p.env]?.trim();
    if (key) list.push({ name: p.name, url: p.url, key, model: (!list.length && process.env.AI_MODEL?.trim()) || p.model });
  }
  return list;
}

export const aiConfigured = () => providers().length > 0;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Attempt = { ok: true; data: unknown } | { ok: false; busy: boolean };

async function call(p: Provider, system: string, prompt: string, timeoutMs: number): Promise<Attempt> {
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
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      console.error(`[ia] ${p.name} ${res.status} :`, (await res.text()).slice(0, 300));
      return { ok: false, busy: res.status === 429 || res.status >= 500 };
    }
    const json = await res.json();
    const content: string = json.choices?.[0]?.message?.content ?? "";
    // Certains modèles entourent le JSON de ```json … ```
    const raw = content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1);
    return { ok: true, data: JSON.parse(raw) };
  } catch (e) {
    console.error(`[ia] ${p.name} :`, e);
    return { ok: false, busy: false };
  }
}

/** Envoie une consigne et renvoie la réponse JSON du modèle (ou une erreur lisible) */
export async function askJSON(system: string, prompt: string): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
  const list = providers();
  if (!list.length) return { ok: false, error: "Le Créateur IA n'est pas encore configuré sur ce site." };
  const deadline = Date.now() + BUDGET_MS;
  let busy = false;
  for (const p of list) {
    // Service saturé (trop de demandes à la même seconde) : on réessaie une fois après une courte pause
    for (let attempt = 0; attempt < 2; attempt++) {
      const left = deadline - Date.now();
      if (left < 20_000) break;
      const r = await call(p, system, prompt, left);
      if (r.ok) return r;
      busy ||= r.busy;
      if (!r.busy) break;
      await wait(2000 + Math.random() * 2000);
    }
  }
  return {
    ok: false,
    error: busy ? "L'IA est très sollicitée en ce moment. Réessayez dans une minute." : "L'IA a mis trop de temps ou sa réponse était illisible. Réessayez.",
  };
}
