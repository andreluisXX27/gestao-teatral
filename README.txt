DASHBOARD BI - GESTAO TEATRAL
==============================

O QUE TEM NESTA PASTA
- index.html: estrutura da página.
- styles.css: aparência do dashboard.
- app.js: consultas ao Supabase e gráficos.
- config.example.js: modelo de configuração.

COMO ABRIR NO VS CODE
1. Extraia o ZIP.
2. Abra a pasta "dashboard_bi_teatral" no VS Code.
3. Faça uma cópia de config.example.js e renomeie a cópia para config.js.
4. Edite config.js:
   - url: URL do projeto Supabase.
   - anonKey: chave publishable (sb_publishable_...) ou anon pública legada.
5. Salve.
6. Abra index.html com a extensão Live Server (botão direito > Open with Live Server).

IMPORTANTE
- Nunca use service_role ou sb_secret no navegador.
- O dashboard lê estas Views:
  vw_bi_resumo
  vw_bi_faturamento_diario
  vw_bi_espetaculos
  vw_bi_ocupacao
  vw_bi_pagamentos
  vw_bi_metodos_pagamento

PERMISSÕES NO SUPABASE
Se aparecer erro de permissão, execute no SQL Editor:

GRANT USAGE ON SCHEMA public TO anon;
GRANT SELECT ON
  public.vw_bi_resumo,
  public.vw_bi_faturamento_diario,
  public.vw_bi_espetaculos,
  public.vw_bi_ocupacao,
  public.vw_bi_pagamentos,
  public.vw_bi_metodos_pagamento
TO anon;

Em seguida, no painel do Supabase, confirme que a API está habilitada para o schema public.
Se seu projeto usa somente a chave publishable e o role anon não estiver liberado, revise as permissões de Data API e a configuração de acesso do projeto.

OBSERVACOES
- Não é necessário Flask.
- Chart.js e Supabase JS são carregados por CDN, então é necessária conexão com a internet.
- Este dashboard é somente leitura.
- O acesso público às Views deve ser intencional: elas expõem dados agregados do BI.
- Se o projeto estiver configurado para exigir autenticação, será necessário implementar login antes das consultas.
