// Configuração do painel. Estas duas chaves são PÚBLICAS por desenho (a segurança vem das regras RLS do banco).
// NUNCA coloque aqui a chave "service_role".
// Deixe vazio para abrir em MODO DEMONSTRAÇÃO (dados de exemplo, nada é gravado no Supabase).
window.SOLARIS_CONFIG = {
  supabaseUrl: '',      // ex.: 'https://abcdxyz.supabase.co'
  supabaseAnonKey: ''   // chave "anon / public"
};
