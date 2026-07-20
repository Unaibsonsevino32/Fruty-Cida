/**
 * Ajuste de composição — só dados, nenhuma lógica de animação.
 *
 * Sistema de coordenadas:
 *  - Frutas: `x` / `y` em % da viewport (ponto = centro da fruta). `width` em px.
 *  - Folhas: `x` / `y` em px no espaço NATURAL da lata (639x1195), medidos a
 *    partir do centro da lata. São reescalados junto com a lata, então a folha
 *    fica "grudada" nela em qualquer tamanho de tela.
 */

export const PANEL_WIDTH = 636; // largura de um rótulo plano, em px
export const CAN_NATURAL = { width: 639, height: 1195 } as const;
export const LEAF_NATURAL = { width: 189, height: 136 } as const;

/** A mesma spring pra tudo — pedido explícito do brief. */
export const SPRING = { type: "spring", duration: 1.2, bounce: 0.24 } as const;

/** Spring mais lenta/mole pro contra-movimento da lata no parallax. */
export const SPRING_SLOW = { stiffness: 60, damping: 22, mass: 1.1 } as const;
export const SPRING_MOUSE = { stiffness: 140, damping: 26, mass: 0.6 } as const;

export type Fruit = {
  src: string;
  /** centro da fruta, em % da viewport */
  x: number;
  y: number;
  /** largura renderizada, em px */
  width: number;
  /** rotação base, em graus */
  rotate?: number;
  /** blur em px — use 4-6 pra fruta "na frente", fora de foco */
  blur?: number;
  /** true = renderiza na frente da lata */
  front?: boolean;
  /** duração do loop de flutuação, em s (varie pra não sincronizar) */
  float: number;
  /** amplitude vertical do float, em px (padrão 13) */
  floatY?: number;
  /** rotação extra no topo do float, em graus */
  floatRotate?: number;
  /** intensidade do parallax de mouse, em px */
  depth: number;
};

export type Leaf = {
  /** offset a partir do centro da lata, em px de espaço natural */
  x: number;
  y: number;
  rotate: number;
  /** multiplicador do tamanho natural da folha */
  scale: number;
  /** espelha horizontalmente */
  flip?: boolean;
};

export type Flavor = {
  id: string;
  /** palavra gigante atrás da lata */
  word: string;
  /** cor do painel de fundo */
  bg: string;
  /** cor da palavra gigante */
  word_color: string;
  /** rótulo plano de 636px desenhado no canvas */
  label: string;
  fruits: Fruit[];
  /** exatamente duas — elas fazem smart-animate entre os sabores */
  leaves: [Leaf, Leaf];
};

export const FLAVORS: Flavor[] = [
  {
    id: "pear",
    word: "Pear",
    bg: "#c9e78a",
    word_color: "#2f6b1e",
    label: "/label-pear.png",
    fruits: [
      { src: "/pear-big.png", x: 13, y: 30, width: 300, rotate: -14, float: 6.4, depth: 26 },
      { src: "/pear-small.png", x: 87, y: 21, width: 268, rotate: 16, float: 7.8, depth: 32 },
      { src: "/pear-small.png", x: 50, y: -4, width: 190, rotate: 4, float: 5.6, depth: 16 },
      { src: "/pear-big.png", x: 84, y: 86, width: 380, rotate: 10, blur: 5, front: true, float: 9.1, depth: 46 },
      { src: "/pear-small.png", x: 10, y: 88, width: 330, rotate: -22, blur: 4, front: true, float: 8.3, depth: 42 },
    ],
    leaves: [
      { x: -215, y: -330, rotate: -28, scale: 1.0 },
      { x: 240, y: 300, rotate: 152, scale: 0.82, flip: true },
    ],
  },
  {
    id: "apple",
    word: "Apple",
    bg: "#ffa3be",
    word_color: "#a12146",
    label: "/label-apple.png",
    fruits: [
      { src: "/apple-slice-tl.png", x: 12, y: 22, width: 300, rotate: -18, float: 6.9, depth: 28 },
      { src: "/apple-slice-tr.png", x: 88, y: 30, width: 260, rotate: 12, float: 7.4, depth: 30 },
      { src: "/apple-slice-tl.png", x: 46, y: -3, width: 210, rotate: 8, float: 5.9, depth: 18 },
      { src: "/apple-slice-tr.png", x: 82, y: 84, width: 360, rotate: -8, blur: 6, front: true, float: 8.7, depth: 48 },
      { src: "/apple-slice-tl.png", x: 14, y: 90, width: 340, rotate: 24, blur: 4, front: true, float: 9.6, depth: 44 },
    ],
    leaves: [
      { x: 205, y: -345, rotate: 34, scale: 0.92, flip: true },
      { x: -250, y: 285, rotate: -160, scale: 0.86 },
    ],
  },
  {
    id: "exotic",
    word: "Exotic",
    bg: "#c1beff",
    word_color: "#4335a8",
    label: "/label-exotic.png",
    fruits: [
      { src: "/passion-big-l.png", x: 11, y: 27, width: 270, rotate: -10, float: 7.1, depth: 27 },
      { src: "/passion-half-tl.png", x: 89, y: 24, width: 230, rotate: 18, float: 6.2, depth: 33 },
      { src: "/passion-big-l.png", x: 52, y: -2, width: 180, rotate: -6, float: 8.0, depth: 17 },
      { src: "/passion-half-tl.png", x: 86, y: 87, width: 330, rotate: 14, blur: 5, front: true, float: 9.3, depth: 47 },
      { src: "/passion-big-l.png", x: 12, y: 85, width: 350, rotate: -18, blur: 6, front: true, float: 8.1, depth: 43 },
    ],
    leaves: [
      { x: -235, y: 265, rotate: -145, scale: 0.88 },
      { x: 225, y: -320, rotate: 22, scale: 1.0, flip: true },
    ],
  },
];

/** Índice é ilimitado (pode ser negativo ou > 2) — isso deixa o giro infinito. */
export const flavorAt = (index: number): Flavor =>
  FLAVORS[((index % FLAVORS.length) + FLAVORS.length) % FLAVORS.length];
