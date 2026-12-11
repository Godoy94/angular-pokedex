# Pokédex — Angular

Pokédex feita com **Angular 22** (standalone, Signals e control flow `@if`/`@for`) e a [PokéAPI](https://pokeapi.co/), que é pública e não exige chave. Permite explorar os Pokémon com rolagem infinita, buscar, filtrar por tipo e geração, ver detalhes completos, comparar dois Pokémon e montar a sua equipe.

![Tela inicial da Pokédex](docs/screenshot.png)

## Funcionalidades

- **Grade com rolagem infinita**: arte oficial de cada Pokémon, 24 por vez, carregando mais ao rolar ou pelo botão "Carregar mais". Os cards têm gradiente nas cores dos tipos e botões de favorito e equipe.
- **Busca com debounce** por nome ou número (ignora acentos e `#`).
- **Filtros** por tipo e geração (com a região), combináveis com a busca e refletidos na URL (`?q=&tipo=&geracao=`).
- **Página de detalhes** (`/pokemon/:id` ou nome):
  - arte oficial, número, gênero e descrição da espécie (prioriza pt-BR e usa inglês quando não há tradução);
  - altura, peso e geração;
  - barras de status base (PS, Ataque, Defesa, At. Esp., Def. Esp., Velocidade) com total;
  - habilidades, com marcação das ocultas;
  - fraquezas, resistências e imunidades, combinando os tipos (×4, ×2, ×0,5, ×0,25 e ×0);
  - cadeia de evolução com as condições (nível, pedra, troca etc.), incluindo ramificações como a do Eevee;
  - navegação para o Pokémon anterior e o próximo.
- **Comparar** dois Pokémon lado a lado (`/comparar?a=&b=`), com busca por autocompletar, barras espelhadas de status, destaque do maior valor e totais.
- **Minha equipe** de até 6 Pokémon e **favoritos** ilimitados, salvos no `localStorage`.
- **Tema claro/escuro**, persistido e com detecção da preferência do sistema.
- **Estados de carregamento e erro**: skeletons com efeito shimmer, mensagem de erro com "Tentar novamente" e estado vazio.
- Layout responsivo e acessível (labels, `aria-*`, foco visível, `prefers-reduced-motion`).

## Tecnologias

- Angular 22 (standalone, Signals, `inject()`, zoneless) e Angular Router com rotas lazy
- HttpClient com cache por URL usando `shareReplay` (falhas são removidas do cache para permitir nova tentativa)
- TypeScript estrito, SCSS
- Vitest + HttpTestingController (HttpClient mockado)
- ESLint (angular-eslint) e GitHub Actions

## Como rodar

```bash
npm install
npm start          # http://localhost:4200
npm run lint
npm test
npm run build
```

> O Angular 22 exige Node.js 22.22 ou superior.

## Estrutura

```
src/app/
├── core/
│   ├── data/        # tipos (cores e rótulos pt-BR), gerações, status
│   ├── models/      # interfaces da PokéAPI e modelos da aplicação
│   ├── services/    # PokeApiService (cache), TeamService, ThemeService
│   └── utils/       # formatação, evolução, cálculo de fraquezas
├── features/
│   ├── list/        # grade, busca, filtros, rolagem infinita
│   ├── detail/      # página de detalhes
│   ├── compare/     # comparação lado a lado
│   └── team/        # minha equipe e favoritos
└── shared/components/  # card de Pokémon, badge de tipo, seletor com autocompletar
```

## Dados

Todos os dados vêm da [PokéAPI](https://pokeapi.co/). Pokémon e os nomes de Pokémon são marcas da Nintendo / Game Freak. Este é um projeto de portfólio, sem fins comerciais.
