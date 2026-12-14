// Comptes en ligne (Supabase). Tant que ces deux valeurs sont vides, l'app marche sans compte
// (progression gardée sur l'appareil). Voir COMPTES.md pour les obtenir.
// La clé « anon / publishable » est faite pour être publique : la sécurité est assurée par les règles
// de la base (supabase/schema.sql). Ne mets JAMAIS ici la clé « service_role / secret ».
const CLOUD_CONFIG = {
  url: 'https://kbsfedahhpxldvdtikfz.supabase.co',        // ex. 'https://abcdefghijkl.supabase.co'
  anonKey: 'sb_publishable_JlYF7cZhJjbCwiRhh6Wzig_G4OefviF',    // ex. 'eyJhbGciOi…' ou 'sb_publishable_…'
  providers: {
    google: false, // passe à true une fois Google activé dans Supabase (Authentication → Providers)
    apple: false,  // nécessite un compte développeur Apple (payant)
  },
};
