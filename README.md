# Fruty Cida

Site promocional animado para uma marca de suco em lata, com três sabores — **Pear**, **Apple** e **Exotic** — que alternam em uma vitrine interativa: rótulo desenhado em canvas com projeção cilíndrica, frutas flutuando com parallax de mouse e folhas que fazem transição suave entre sabores.

Construído com [Next.js](https://nextjs.org), [React](https://react.dev), [Framer Motion](https://www.framer.com/motion/) e [Tailwind CSS](https://tailwindcss.com).

## Rodando localmente

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) no navegador.

## Estrutura

- `app/page.tsx` — página principal: renderização do canvas do rótulo, animações da lata e das frutas, troca de sabor.
- `app/flavors.ts` — dados de composição (frutas, folhas, cores, timings de animação) para cada sabor. Sem lógica, só configuração.
- `public/` — imagens das frutas, rótulos e da lata.

## Scripts

| Comando         | Descrição                        |
| --------------- | --------------------------------- |
| `npm run dev`   | Inicia o servidor de desenvolvimento |
| `npm run build` | Build de produção                 |
| `npm run start` | Roda o build de produção          |
| `npm run lint`  | Executa o ESLint                  |

## Deploy

O deploy pode ser feito facilmente na [Vercel](https://vercel.com/new), a plataforma dos criadores do Next.js.
