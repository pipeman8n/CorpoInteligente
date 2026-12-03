# Contexto do projeto — ShapeInForma (antigo CorpoInteligente)

App fitness de prescrição de treino e dieta. Frontend **React 18 + TypeScript + Vite**.
O backend **não é Node**: é Supabase (Postgres + Auth + Edge Function `calculations` em Deno, outro repo/pasta).
Este documento é o briefing para agentes (AI Studio / Gemini CLI) lerem antes de propor mudanças.

## Como rodar
```bash
frontend/npm ci
frontend/npm run dev      # Vite
frontend/npm run build    # tsc -b && vite build
frontend/npm run preview
```

## Mapa do código
| Arquivo | Linhas | Papel |
|---|---|---|
| `frontend/src/App.tsx` | 2.480 | praticamente toda a UI e o fluxo (onboarding → cálculo → plano → histórico) |
| `frontend/src/api.ts` | 262 | cliente da Edge Function `calculations`; token provider + fallback localStorage |
| `frontend/src/supabase.ts` | 13 | `createClient` + registro do token provider (evita ciclo de import) |
| `frontend/src/calc.ts` | 136 | fórmulas locais (TMB, macros, IMC, progressão) |
| `frontend/src/trainingPlan.ts` / `dietaPlan.ts` / `strategyPlan.ts` | 101 / 92 / 104 | geradores de plano |
| `frontend/src/exerciseCatalog.ts` | 3.501 | catálogo estático de exercícios (304 KB) importado direto |
| `frontend/src/SetTimer.tsx` | 60 | cronômetro de série |
| `frontend/src/styles.css` | — | design tokens da paleta Grafite/Lime (dark-first) |
| `frontend/src/main.tsx` | 10 | bootstrap |

Stack: React 18, react-timer-hook, recharts, react-calendar-heatmap, jspdf + html2canvas (export PDF), @supabase/supabase-js.

## Regras que NÃO podem regredir
- **Paleta Grafite/Lime, dark-first**; contraste mínimo AA (4.5:1 texto, 3:1 UI). Tokens em `styles.css` (`--bg`, `--surface`, `--text`, `--accent`, `--accent-fg`, `--accent-ink`).
- **Nunca** colocar chave `service_role` no frontend. Só a chave ANON (pública, por natureza).
- Chamada autenticada passa por `api.ts` → token provider (`supabase.auth.getSession()`); **não** ler token do `localStorage` na mão — token expirado devolvia 401.
- Datas calculadas a partir da data de hoje do cliente; nunca hardcodar.
- UI em português do Brasil.

## Problemas medidos (use como fila de melhorias)
1. **Bundle**: chunk principal **1.186 kB (288 kB gzip)**; `jspdf` (357 kB) e `html2canvas` (201 kB) entram no carregamento inicial. O próprio Vite avisa: chunk > 500 kB. → export de PDF por `import()` dinâmico e `manualChunks`.
2. **Catálogo**: `exerciseCatalog.ts` tem 3.501 linhas importadas inteiras → JSON + import dinâmico ou split por grupo muscular.
3. **God component**: `App.tsx` com **61 `useState`** e **11 `useEffect`** → extrair hooks por domínio (onboarding, cálculo, plano, histórico) e quebrar telas em componentes.
4. **Zero testes** → começar pelas funções puras de `calc.ts` (TMB, macros, progressão) com Vitest.
5. **Sem `ErrorBoundary`** → um erro de render derruba a tela toda; adicionar boundary com fallback e log.
6. `tsconfig` com `noUnusedLocals` e `noUnusedParameters` desligados → ligar e limpar.
7. **Acessibilidade**: revisar `label`/`aria` nos inputs e o foco/teclado do `SetTimer`.

## O que NÃO fazer
- Não introduzir servidor Node/Express: o backend é Edge Function do Supabase.
- Não trocar React/Vite nem a paleta.
- Não commitar `.env`, chaves, `dist/` ou `node_modules`.
- Não mexer em deploy/CI.
