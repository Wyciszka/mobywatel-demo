/* Worker Cloudflare: przekazuje każde żądanie do kontenera z serwerem aplikacji (serwer/server.py, port 8790).
   Zmienne i sekrety Workera są przekazywane do kontenera jako zmienne środowiskowe.
   Opcjonalnie DOSTEP_HASLO (sekret): prosty login (HTTP Basic, użytkownik dowolny), żeby nikt obcy nie zużywał kluczy API. */
import { Container, getContainer } from "@cloudflare/containers";

// zmienne przekazywane do serwera Pythona (patrz README: „Ustawienia”)
const ZMIENNE = [
  "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "ELEVENLABS_API_KEY", "MODEL_API_KEY",
  "PROVIDER", "OPENAI_MODEL", "OPENAI_BASE_URL", "MODEL",
  "OLLAMA_URL", "OLLAMA_ACCESS_ID", "OLLAMA_ACCESS_SECRET", "BIELIK_MODEL", "BIELIK_CTX",
];

export class MObywatel extends Container {
  defaultPort = 8790;      // port serwera w kontenerze (Dockerfile: PORT=8790, HOST=0.0.0.0)
  sleepAfter = "20m";      // po 20 min bez ruchu kontener jest usypiany (pierwsze wejście potem trwa kilka sekund)

  constructor(ctx, env) {
    super(ctx, env);
    this.envVars = Object.fromEntries(ZMIENNE.filter((k) => env[k]).map((k) => [k, String(env[k])]));
  }
}

function wymagajHasla(request, env) {
  if (!env.DOSTEP_HASLO) return null;
  const naglowek = request.headers.get("Authorization") || "";
  if (naglowek.startsWith("Basic ")) {
    try {
      const [, haslo] = atob(naglowek.slice(6)).split(/:(.*)/s);
      if (haslo === env.DOSTEP_HASLO) return null;
    } catch (e) { /* błędny nagłówek: poproś o hasło */ }
  }
  return new Response("Wymagane hasło", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="mObywatel prototyp", charset="UTF-8"' },
  });
}

export default {
  async fetch(request, env) {
    const odmowa = wymagajHasla(request, env);
    if (odmowa) return odmowa;
    // jedna wspólna instancja kontenera dla wszystkich użytkowników
    return getContainer(env.APP).fetch(request);
  },
};
