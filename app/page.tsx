"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "framer-motion";
import {
  CAN_NATURAL,
  FLAVORS,
  LEAF_NATURAL,
  PANEL_WIDTH,
  SPRING,
  SPRING_MOUSE,
  SPRING_SLOW,
  flavorAt,
  type Fruit as FruitData,
} from "./flavors";

/* ------------------------------------------------------------------ *
 * Canvas: a faixa contínua de rótulos, desenhada em fatias
 * ------------------------------------------------------------------ */

const SLICE = 4; // largura de cada fatia desenhada, em px
const EDGE_FADE = 30; // fade nas bordas esquerda/direita do canvas
const CURVE = 0.16; // 0 = plano, 1 = cilindro total. Comprime as bordas.
const STRIP_LEFT = (CAN_NATURAL.width - PANEL_WIDTH) / 2;
const STRIP_TOP = 16;
const STRIP_HEIGHT = 1164;
const TOTAL_WIDTH = PANEL_WIDTH * FLAVORS.length;

/** Projeção cilíndrica: dest x uniforme -> source x comprimido nas bordas. */
function mapCylinder(destX: number) {
  const u = Math.max(-1, Math.min(1, (destX / PANEL_WIDTH) * 2 - 1));
  const arc = Math.asin(u) / (Math.PI / 2);
  const mapped = u * (1 - CURVE) + arc * CURVE;
  return ((mapped + 1) / 2) * PANEL_WIDTH;
}

const smoothstep = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

/** Pré-compõe os 3 rótulos numa única faixa offscreen de 1908px. */
function useLabelStrip() {
  const [strip, setStrip] = useState<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all(
      FLAVORS.map(
        (flavor) =>
          new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = flavor.label;
          }),
      ),
    )
      .then((images) => {
        if (cancelled) return;
        const canvas = document.createElement("canvas");
        canvas.width = TOTAL_WIDTH;
        canvas.height = images[0].naturalHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        images.forEach((img, i) => {
          ctx.drawImage(img, i * PANEL_WIDTH, 0, PANEL_WIDTH, canvas.height);
        });
        setStrip(canvas);
      })
      .catch(() => {
        /* asset ausente — a lata continua branca */
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return strip;
}

function drawStrip(
  ctx: CanvasRenderingContext2D,
  strip: HTMLCanvasElement,
  slideX: number,
) {
  ctx.clearRect(0, 0, CAN_NATURAL.width, CAN_NATURAL.height);

  const srcHeight = strip.height;

  for (let destX = 0; destX < PANEL_WIDTH; destX += SLICE) {
    const destW = Math.min(SLICE, PANEL_WIDTH - destX);

    // Fade nas duas bordas: sem isso o rótulo vizinho aparece como uma
    // barra chapada bem na curva da lata.
    const alpha = Math.min(
      smoothstep(destX / EDGE_FADE),
      smoothstep((PANEL_WIDTH - (destX + destW)) / EDGE_FADE),
    );
    if (alpha <= 0.002) continue;

    const from = mapCylinder(destX);
    const srcW = Math.min(mapCylinder(destX + destW) - from, SLICE * 8);
    const srcX = (((from - slideX) % TOTAL_WIDTH) + TOTAL_WIDTH) % TOTAL_WIDTH;

    ctx.globalAlpha = alpha;

    // A faixa dá a volta: no ponto de emenda a fatia vira dois drawImage.
    const head = Math.min(srcW, TOTAL_WIDTH - srcX);
    const headW = destW * (head / srcW);
    ctx.drawImage(
      strip,
      srcX,
      0,
      head,
      srcHeight,
      STRIP_LEFT + destX,
      STRIP_TOP,
      headW,
      STRIP_HEIGHT,
    );

    if (head < srcW) {
      const tail = srcW - head;
      ctx.drawImage(
        strip,
        0,
        0,
        tail,
        srcHeight,
        STRIP_LEFT + destX + headW,
        STRIP_TOP,
        destW * (tail / srcW),
        STRIP_HEIGHT,
      );
    }
  }

  ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------------ *
 * Fruta: parallax -> entrada/saída -> float infinito (3 camadas)
 * ------------------------------------------------------------------ */

function Fruit({
  data,
  direction,
  travel,
  scale,
  delay,
  mouseX,
  mouseY,
}: {
  data: FruitData;
  direction: number;
  travel: number;
  scale: number;
  delay: number;
  mouseX: MotionValue<number>;
  mouseY: MotionValue<number>;
}) {
  const px = useTransform(mouseX, (v) => v * data.depth);
  const py = useTransform(mouseY, (v) => v * data.depth * 0.6);

  const floatY = data.floatY ?? 13;
  const floatRotate = data.floatRotate ?? 2.5;
  const base = data.rotate ?? 0;

  return (
    <div
      className="absolute"
      style={{
        left: `${data.x}%`,
        top: `${data.y}%`,
        width: data.width * scale,
        transform: "translate(-50%, -50%)",
      }}
    >
      {/* 1. parallax de mouse */}
      <motion.div style={{ x: px, y: py }}>
        {/* 2. entrada/saída na troca de sabor */}
        <motion.div
          custom={direction}
          variants={{
            enter: (d: number) => ({ y: -d * travel, opacity: 0 }),
            center: { y: 0, opacity: 1 },
            exit: (d: number) => ({ y: d * travel, opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ ...SPRING, delay }}
        >
          {/* 3. float infinito */}
          <motion.img
            src={data.src}
            alt=""
            draggable={false}
            className="w-full select-none"
            style={{
              filter: data.blur ? `blur(${data.blur}px)` : undefined,
              willChange: "transform",
            }}
            animate={{
              y: [0, -floatY, 0],
              rotate: [base, base + floatRotate, base],
            }}
            transition={{
              duration: data.float,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        </motion.div>
      </motion.div>
    </div>
  );
}

function FruitLayer({
  flavorId,
  fruits,
  direction,
  travel,
  scale,
  mouseX,
  mouseY,
  className,
}: {
  flavorId: string;
  fruits: FruitData[];
  direction: number;
  travel: number;
  scale: number;
  mouseX: MotionValue<number>;
  mouseY: MotionValue<number>;
  className: string;
}) {
  return (
    <div className={className}>
      <AnimatePresence initial={false} custom={direction}>
        {fruits.map((fruit, i) => (
          <Fruit
            key={`${flavorId}-${i}`}
            data={fruit}
            direction={direction}
            travel={travel}
            scale={scale}
            delay={i * 0.045}
            mouseX={mouseX}
            mouseY={mouseY}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Página
 * ------------------------------------------------------------------ */

export default function Home() {
  const [index, setIndex] = useState(0); // ilimitado: gira infinito nos dois sentidos
  const [direction, setDirection] = useState(1);
  const [viewport, setViewport] = useState({ width: 1440, height: 900 });
  const [canHeight, setCanHeight] = useState(0);
  const [canWidth, setCanWidth] = useState(1);

  const indexRef = useRef(0);
  const controls = useRef<AnimationPlaybackControls | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canRef = useRef<HTMLDivElement | null>(null);

  const strip = useLabelStrip();
  const flavor = flavorAt(index);

  /** Posição contínua em "painéis". 0 = pear, 1 = apple, 2 = exotic, 3 = pear... */
  const progress = useMotionValue(0);

  /* --- medidas ------------------------------------------------------ */

  useLayoutEffect(() => {
    const measure = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      const box = canRef.current?.getBoundingClientRect();
      if (box) {
        setCanHeight(box.height);
        setCanWidth(box.width);
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const canScale = canHeight / CAN_NATURAL.height;
  const fruitScale = Math.max(0.5, Math.min(1.15, viewport.width / 1440));

  /* --- navegação ---------------------------------------------------- */

  const goTo = useCallback(
    (target: number) => {
      const current = indexRef.current;
      console.log("[fruity] goTo", target, "current", current);
      if (target === current) {
        // Arrasto que não trocou de sabor: só volta pro lugar.
        controls.current?.stop();
        controls.current = animate(progress, target, SPRING);
        return;
      }
      indexRef.current = target;
      setDirection(target > current ? 1 : -1);
      setIndex(target);
    },
    [progress],
  );

  const go = useCallback(
    (delta: number) => goTo(indexRef.current + delta),
    [goTo],
  );

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__dbg = {
      index,
      before: progress.get(),
      animateType: typeof animate,
      log: [] as string[],
    };
    controls.current?.stop();
    try {
      controls.current = animate(progress, index, SPRING);
    } catch (err) {
      (w.__dbg as Record<string, unknown>).error = String(err);
    }
    const unsub = progress.on("change", (v) => {
      const d = w.__dbg as { log: string[] };
      if (d.log.length < 200) d.log.push(v.toFixed(3));
    });
    return () => {
      unsub();
      controls.current?.stop();
    };
  }, [index, progress]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  /* --- canvas ------------------------------------------------------- */

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !strip) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawStrip(ctx, strip, -progress.get() * PANEL_WIDTH);
  }, [strip, progress]);

  useEffect(() => {
    render();
  }, [render]);

  useMotionValueEvent(progress, "change", render);

  /* --- parallax de mouse -------------------------------------------- */

  const pointerX = useMotionValue(0); // -1 .. 1
  const pointerY = useMotionValue(0);

  const mouseX = useSpring(pointerX, SPRING_MOUSE);
  const mouseY = useSpring(pointerY, SPRING_MOUSE);

  // A lata contra-move: sentido oposto, mais devagar, amplitude menor.
  const canX = useSpring(
    useTransform(pointerX, (v) => v * -24),
    SPRING_SLOW,
  );
  const canY = useSpring(
    useTransform(pointerY, (v) => v * -14),
    SPRING_SLOW,
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointerX.set((e.clientX / window.innerWidth) * 2 - 1);
      pointerY.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [pointerX, pointerY]);

  /* --- arraste ------------------------------------------------------ */

  const drag = useRef<{
    id: number;
    startClientX: number;
    startProgress: number;
    moved: number;
    onCan: boolean;
  } | null>(null);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    controls.current?.stop();
    drag.current = {
      id: e.pointerId,
      startClientX: e.clientX,
      startProgress: progress.get(),
      moved: 0,
      onCan: !!canRef.current?.contains(e.target as Node),
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.startClientX;
    d.moved = Math.max(d.moved, Math.abs(dx));
    // Arrastar a largura da lata = exatamente um painel.
    progress.set(d.startProgress - dx / Math.max(1, canWidth));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;

    const dx = e.clientX - d.startClientX;

    if (d.moved < 6) {
      if (d.onCan) go(1); // clique na lata = gira um painel
      else goTo(indexRef.current);
      return;
    }

    const from = Math.round(d.startProgress);
    const flicked = Math.abs(dx) > canWidth * 0.18;
    goTo(flicked ? from - Math.sign(dx) : Math.round(progress.get()));
  };

  /* --- faixas que deslizam (fundo + palavra) ------------------------ */

  const stripX = useTransform(progress, (p) => `${-p * 100}%`);
  const panels = useMemo(
    () => [-2, -1, 0, 1, 2].map((offset) => index + offset),
    [index],
  );

  const travel = viewport.height * 1.15;

  return (
    <main
      className="relative h-[100dvh] w-screen touch-none overflow-hidden select-none"
      style={{ cursor: "grab" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {/* cor de base — transiciona mesmo durante o overshoot da spring */}
      <motion.div
        className="absolute inset-0"
        animate={{ backgroundColor: flavor.bg }}
        transition={SPRING}
      />

      {/* fundo em painéis deslizantes */}
      <motion.div className="absolute inset-0" style={{ x: stripX }}>
        {panels.map((i) => (
          <div
            key={i}
            className="absolute top-0 h-full w-full"
            style={{ left: `${i * 100}%`, backgroundColor: flavorAt(i).bg }}
          />
        ))}
      </motion.div>

      {/* palavra gigante, deslizando na mesma proporção */}
      <motion.div
        className="pointer-events-none absolute inset-0"
        style={{ x: stripX }}
      >
        {panels.map((i) => {
          const f = flavorAt(i);
          return (
            <div
              key={i}
              className="absolute top-0 flex h-full w-full items-center justify-center"
              style={{ left: `${i * 100}%` }}
            >
              <span
                className="font-[family-name:var(--font-display)] leading-none whitespace-nowrap"
                style={{
                  fontSize: "clamp(96px, 25vw, 420px)",
                  color: f.word_color,
                  letterSpacing: "-0.03em",
                }}
              >
                {f.word}
              </span>
            </div>
          );
        })}
      </motion.div>

      {/* frutas atrás da lata */}
      <FruitLayer
        className="pointer-events-none absolute inset-0"
        flavorId={flavor.id}
        fruits={flavor.fruits.filter((f) => !f.front)}
        direction={direction}
        travel={travel}
        scale={fruitScale}
        mouseX={mouseX}
        mouseY={mouseY}
      />

      {/* lata */}
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.div
          ref={canRef}
          className="relative"
          style={{
            x: canX,
            y: canY,
            height: "68dvh",
            aspectRatio: `${CAN_NATURAL.width} / ${CAN_NATURAL.height}`,
            cursor: "pointer",
          }}
        >
          {/* isolate: o multiply mistura só com a foto da lata, não com o fundo */}
          <div className="absolute inset-0" style={{ isolation: "isolate" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/can-photo.png"
              alt="Lata de cidra"
              draggable={false}
              className="absolute inset-0 h-full w-full select-none"
            />
            <canvas
              ref={canvasRef}
              width={CAN_NATURAL.width}
              height={CAN_NATURAL.height}
              className="absolute inset-0 h-full w-full"
              style={{
                // recorta o canvas na silhueta da lata (canal alpha do PNG)
                maskImage: "url(/can-photo.png)",
                WebkitMaskImage: "url(/can-photo.png)",
                maskSize: "100% 100%",
                WebkitMaskSize: "100% 100%",
                maskRepeat: "no-repeat",
                WebkitMaskRepeat: "no-repeat",
                // preserva o brilho metálico e as gotas por baixo do rótulo
                mixBlendMode: "multiply",
              }}
            />
          </div>

          {/* folhas: smart-animate, nunca sai da tela */}
          {flavor.leaves.map((leaf, i) => (
            <motion.img
              key={i}
              src="/leaf.png"
              alt=""
              draggable={false}
              className="pointer-events-none absolute top-1/2 left-1/2 select-none"
              style={{
                width: LEAF_NATURAL.width,
                marginLeft: -LEAF_NATURAL.width / 2,
                marginTop: -LEAF_NATURAL.height / 2,
              }}
              animate={{
                x: leaf.x * canScale,
                y: leaf.y * canScale,
                rotate: leaf.rotate,
                scaleX: (leaf.flip ? -1 : 1) * leaf.scale * canScale,
                scaleY: leaf.scale * canScale,
              }}
              transition={SPRING}
            />
          ))}
        </motion.div>
      </div>

      {/* frutas na frente da lata (desfocadas) */}
      <FruitLayer
        className="pointer-events-none absolute inset-0"
        flavorId={flavor.id}
        fruits={flavor.fruits.filter((f) => f.front)}
        direction={direction}
        travel={travel}
        scale={fruitScale}
        mouseX={mouseX}
        mouseY={mouseY}
      />

      {/* chrome */}
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-6 md:p-10">
        <motion.span
          className="font-[family-name:var(--font-display)] text-xl tracking-tight md:text-2xl"
          animate={{ color: flavor.word_color }}
          transition={SPRING}
        >
          FRUITY
        </motion.span>

        <div className="flex items-end justify-between">
          <motion.span
            className="max-w-52 text-xs leading-relaxed font-medium md:text-sm"
            animate={{ color: flavor.word_color }}
            transition={SPRING}
          >
            Sidre demi-sec · 330ml · Alc. 5%
            <br />
            Made with 100% natural fruit.
          </motion.span>

          <div className="pointer-events-auto flex items-center gap-2">
            {FLAVORS.map((f, i) => {
              const active = flavor.id === f.id;
              return (
                <button
                  key={f.id}
                  aria-label={f.word}
                  onClick={() => {
                    // caminho mais curto até esse sabor, mantendo o giro infinito
                    const current = indexRef.current;
                    const mod = (n: number) =>
                      ((n % FLAVORS.length) + FLAVORS.length) % FLAVORS.length;
                    const forward = mod(i - current);
                    goTo(current + (forward > 1 ? forward - FLAVORS.length : forward));
                  }}
                  className="h-2.5 rounded-full transition-all duration-300"
                  style={{
                    width: active ? 28 : 10,
                    backgroundColor: flavor.word_color,
                    opacity: active ? 1 : 0.35,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}
