// Fonction Supabase « comprendre » : quand les mots-clés du site ne comprennent pas une phrase,
// elle demande à Gemini (offre gratuite de Google) laquelle des actions de la station correspond.
// La clé Gemini reste ici, secrète (Edge Functions → Secrets → GEMINI_API_KEY) : elle n'apparaît jamais sur le site.
// Réservée aux comptes connectés, pour que des inconnus ne puissent pas vider le quota gratuit.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

// Modèle : « Flash-Lite », le plus généreux en quota gratuit. Modifiable via le secret GEMINI_MODEL.
const MODELS = [Deno.env.get('GEMINI_MODEL'), 'gemini-flash-lite-latest', 'gemini-flash-latest'].filter(Boolean) as string[];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST seulement' }, 405);

  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) return json({ error: 'GEMINI_API_KEY manquante dans les secrets Supabase' }, 500);

  // Compte connecté obligatoire : on vérifie le jeton de session auprès de Supabase Auth.
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY') || req.headers.get('apikey') || '';
  const who = await fetch(url + '/auth/v1/user', { headers: { apikey: anon, Authorization: 'Bearer ' + token } });
  if (!token || !who.ok) return json({ error: 'Connecte-toi pour utiliser l’IA' }, 401);

  let body: { phrase?: string; actions?: { id: string; label: string; cat?: string }[]; contexte?: string };
  try { body = await req.json(); } catch { return json({ error: 'JSON invalide' }, 400); }
  const phrase = String(body.phrase || '').slice(0, 400).trim();
  const actions = (body.actions || []).slice(0, 600).map(a => ({ id: String(a.id).slice(0, 60), label: String(a.label).slice(0, 120), cat: String(a.cat || '').slice(0, 20) }));
  if (!phrase || !actions.length) return json({ error: 'phrase ou actions manquantes' }, 400);
  const ids = new Set(actions.map(a => a.id));

  const consigne =
    'Tu es le moteur de compréhension d’un simulateur d’ECOS (examen oral de médecine, en français). ' +
    'Un étudiant joue le médecin et écrit ou dicte une phrase (au patient, à l’infirmière ou à l’examinateur). ' +
    'Ta seule tâche : dire quelle action de la liste correspond à cette phrase. ' +
    'Tu ne réponds jamais à la place du patient et tu n’inventes aucune action. ' +
    'Si la phrase ne correspond à aucune action, réponds "aucune". ' +
    '"confiance" va de 0 à 1 (1 = certain). "autres" : jusqu’à 3 autres identifiants plausibles, du plus au moins probable.';
  const liste = actions.map(a => `${a.id} | ${a.label}${a.cat ? ' | ' + a.cat : ''}`).join('\n');
  const prompt = `${body.contexte ? 'Contexte de la station : ' + String(body.contexte).slice(0, 300) + '\n\n' : ''}` +
    `Actions possibles (identifiant | libellé | catégorie) :\n${liste}\n\nPhrase de l’étudiant : « ${phrase} »`;

  const payload = {
    systemInstruction: { parts: [{ text: consigne }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: { id: { type: 'STRING' }, confiance: { type: 'NUMBER' }, autres: { type: 'ARRAY', items: { type: 'STRING' } } },
        required: ['id', 'confiance'],
      },
    },
  };

  let last = '';
  for (const model of MODELS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(payload),
    });
    if (r.status === 404) { last = 'modèle ' + model + ' introuvable'; continue; }
    if (r.status === 429) return json({ error: 'quota', detail: 'Limite gratuite de Gemini atteinte pour le moment' }, 429);
    if (!r.ok) return json({ error: 'gemini', detail: (await r.text()).slice(0, 300) }, 502);
    const j = await r.json();
    const text = j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || '';
    let out: { id?: string; confiance?: number; autres?: string[] } = {};
    try { out = JSON.parse(text); } catch { return json({ error: 'réponse illisible' }, 502); }
    // On ne garde que des identifiants réellement proposés par le site.
    const id = out.id && ids.has(out.id) ? out.id : null;
    const autres = (out.autres || []).filter(a => ids.has(a) && a !== id).slice(0, 3);
    const confiance = Math.max(0, Math.min(1, Number(out.confiance) || 0));
    return json({ id, confiance: id ? confiance : 0, autres, modele: model });
  }
  return json({ error: 'gemini', detail: last }, 502);
});
