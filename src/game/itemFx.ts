import { STRUCTURES } from "./data";
import {
  CROW_EVERY_MS,
  CROW_MAX,
  HOPPER_SIZE,
  MEDAL_EVERY,
  MEDAL_KINDS,
  MEDAL_PRIZE,
  SCARE_RADIUS,
  TANK_RADIUS,
  extrasOf,
  bumpCount,
  gap,
  itemFxOn,
  produceOf,
} from "./fx";
import { cropProgress, isWithered, sizeOf, water, type FarmObject, type GameState } from "./logic";
import { levelForXp } from "./data";

export interface TickEvent {
  kind: "corvo" | "cachorro" | "medalha" | "caixa";
  text: string;
}

const rect = (o: FarmObject) => ({ col: o.col, row: o.row, ...sizeOf(o.kind) });
const ripe = (o: FarmObject, now: number, state: GameState) =>
  o.kind === "plot" &&
  !!o.crop &&
  cropProgress(o, now) >= 1 &&
  !isWithered(o, now, state.witherSince);

/**
 * O que acontece sozinho com o tempo: itens que passam a produzir começam a contar, a
 * Caixa-d'água rega, os corvos chegam (e o cachorro espanta) e as medalhas do sítio saem.
 * `rand` é o sorteio (0 a 1) de quem chama. Devolve o mesmo estado quando nada mudou.
 */
export function tickExtras(
  state: GameState,
  now: number,
  rand: () => number = Math.random,
): { state: GameState; events: TickEvent[] } {
  const fx = itemFxOn();
  const events: TickEvent[] = [];
  let cur = state;
  let changed = false;

  // Itens que passaram a produzir (ou que vieram do /beta) começam a contar daqui.
  const customer = extrasOf(cur).customer;
  if (
    cur.objects.some(
      (o) =>
        o.kind !== "plot" &&
        o.lastCollect === null &&
        !!produceOf(o.kind) &&
        !(fx && (o.kind === "moinho" || (o.kind === "barraca_feira" && customer))),
    )
  ) {
    cur = {
      ...cur,
      objects: cur.objects.map((o) =>
        o.kind !== "plot" &&
        o.lastCollect === null &&
        produceOf(o.kind) &&
        !(fx && (o.kind === "moinho" || (o.kind === "barraca_feira" && customer)))
          ? { ...o, lastCollect: now }
          : o,
      ),
    };
    changed = true;
  }
  if (!fx) return { state: changed ? cur : state, events };

  // O Moinho só mói com os 5 trigos: se veio contando de antes, volta a esperar.
  if (
    extrasOf(cur).hopper < HOPPER_SIZE &&
    cur.objects.some((o) => o.kind === "moinho" && o.lastCollect !== null)
  ) {
    cur = {
      ...cur,
      objects: cur.objects.map((o) => (o.kind === "moinho" ? { ...o, lastCollect: null } : o)),
    };
    changed = true;
  }

  // Caixa-d'água: rega sozinha o que está crescendo sem água por perto.
  const tanks = cur.objects.filter((o) => o.kind === "caixa_dagua");
  if (tanks.length) {
    const dry = cur.objects.filter(
      (o) =>
        o.kind === "plot" &&
        !!o.crop &&
        !o.watered &&
        cropProgress(o, now) < 1 &&
        tanks.some((t) => gap(rect(t), rect(o)) <= TANK_RADIUS),
    );
    for (const o of dry) {
      const r = water(cur, o.id, now);
      if (r.ok) cur = r.state;
    }
    if (dry.length) {
      changed = true;
      events.push({
        kind: "caixa",
        text: `A caixa-d'água regou ${dry.length} ${dry.length === 1 ? "canteiro" : "canteiros"}.`,
      });
    }
  }

  // Corvos: só bicam plantas prontas; somem se a planta foi colhida.
  let ex = extrasOf(cur);
  const alive = ex.crows.filter((id) => {
    const o = cur.objects.find((x) => x.id === id);
    return !!o && ripe(o, now, cur);
  });
  if (alive.length !== ex.crows.length) {
    ex = { ...ex, crows: alive };
    changed = true;
  }
  if (cur.extras === undefined) {
    ex = { ...ex, crowAt: now };
    changed = true;
  } else if (now - ex.crowAt >= CROW_EVERY_MS) {
    ex = { ...ex, crowAt: now };
    changed = true;
    const scarecrows = cur.objects.filter((o) => o.kind === "espantalho");
    const targets = cur.objects.filter(
      (o) =>
        ripe(o, now, cur) &&
        !ex.crows.includes(o.id) &&
        !scarecrows.some((s) => gap(rect(s), rect(o)) <= SCARE_RADIUS),
    );
    if (targets.length && ex.crows.length < CROW_MAX) {
      const target = targets[Math.floor(rand() * targets.length) % targets.length]!;
      const crop = target.crop ? target.crop : "planta";
      if (cur.objects.some((o) => o.kind === "casinha_cachorro")) {
        ex = bumpCount(ex, "corvo");
        events.push({ kind: "cachorro", text: "O cachorro correu e espantou um corvo!" });
      } else {
        ex = { ...ex, crows: [...ex.crows, target.id] };
        events.push({
          kind: "corvo",
          text: `Um corvo pousou no ${crop}. Colha logo ou ele bica metade.`,
        });
      }
    }
  }

  // Medalhas do sítio: uma a cada 10 cercas, caminhos, pisos e pontes.
  const pieces = cur.objects.filter((o) => MEDAL_KINDS.includes(o.kind as never)).length;
  const earned = Math.floor(pieces / MEDAL_EVERY);
  let coins = 0;
  let xp = 0;
  if (earned > ex.medals) {
    const n = earned - ex.medals;
    coins = MEDAL_PRIZE.coins * n;
    xp = MEDAL_PRIZE.xp * n;
    ex = bumpCount({ ...ex, medals: earned }, "medalha", n);
    changed = true;
    events.push({
      kind: "medalha",
      text: `Medalha do sítio nº ${earned}! +${coins} moedas e +${xp} XP pelo capricho.`,
    });
  }
  if (!changed) return { state, events };
  const totalXp = cur.xp + xp;
  const level = Math.max(cur.level, levelForXp(totalXp));
  return {
    // Cada nível novo rende 1 Nota Verde, como nas outras recompensas.
    state: {
      ...cur,
      coins: cur.coins + coins,
      xp: totalXp,
      level,
      cash: cur.cash + (level - cur.level),
      extras: ex,
    },
    events,
  };
}

/** Para o balão: o que o item está fazendo agora, com as funções novas. */
export function fxStatus(state: GameState, obj: FarmObject): string | null {
  if (!itemFxOn() || obj.kind === "plot") return null;
  const ex = extrasOf(state);
  if (obj.kind === "moinho" && obj.lastCollect === null)
    return `Esperando trigo: ${ex.hopper} de 5.`;
  if (obj.kind === "barraca_feira" && ex.customer)
    return `Freguês quer ${ex.customer.need} de ${ex.customer.crop}: já levou ${ex.customer.have}.`;
  if (obj.kind === "silo") return `Guardado: ${ex.silo.trigo} trigo e ${ex.silo.milho} milho.`;
  if (obj.kind === "casa") return `Despensa: ${ex.pantry.farinha} farinha e ${ex.pantry.ovo} ovos.`;
  if (obj.kind === "porteira" || STRUCTURES[obj.kind].tab === "decoracoes") {
    if (MEDAL_KINDS.includes(obj.kind)) {
      const pieces = state.objects.filter((o) => MEDAL_KINDS.includes(o.kind as never)).length;
      return `${pieces % MEDAL_EVERY} de ${MEDAL_EVERY} para a próxima medalha.`;
    }
  }
  return null;
}
