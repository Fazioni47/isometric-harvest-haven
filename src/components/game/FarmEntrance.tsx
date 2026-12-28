import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, MapPin, Pause, Play, ShieldCheck } from "lucide-react";
import { approximateRegion, type RegionPoint } from "@/lib/journey";
import { JourneyGlobe } from "./JourneyGlobe";
import { FarmGame } from "./FarmGame";

const START: RegionPoint = { latitude: 5, longitude: -45 };
const FICTIONAL: RegionPoint = { latitude: -20, longitude: -45 };
const DURATION = 6400;

export function FarmEntrance({
  engine = "dom",
  itemFx = false,
  classicHud = false,
}: { engine?: "dom" | "phaser"; itemFx?: boolean; classicHud?: boolean } = {}) {
  const [entered, setEntered] = useState(false);
  const [phase, setPhase] = useState<"ready" | "locating" | "travelling">("ready");
  const [destination, setDestination] = useState(FICTIONAL);
  const [regional, setRegional] = useState(false);
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [ready, setReady] = useState(false);
  const request = useRef(0);
  const elapsed = useRef(0);
  const enterButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update(); setReady(true);
    media.addEventListener("change", update);
    return () => { request.current += 1; media.removeEventListener("change", update); };
  }, []);

  const enter = useCallback(() => { request.current += 1; setEntered(true); }, []);
  const begin = (point: RegionPoint, isRegional: boolean, note: string) => {
    setDestination(point); setRegional(isRegional); setMessage(note);
    elapsed.current = 0; setProgress(0); setPaused(false); setPhase("travelling");
  };

  const locate = () => {
    const id = ++request.current;
    setPhase("locating"); setMessage("Aguardando a permissão do seu navegador…");
    if (!navigator.geolocation) {
      begin(FICTIONAL, false, "Este navegador não oferece localização. Vamos a um cantinho imaginário!");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (request.current !== id) return;
        begin(approximateRegion(coords.latitude, coords.longitude), true, "Destino encontrado! Sua posição exata não aparece na viagem.");
      },
      (error) => {
        if (request.current !== id) return;
        begin(FICTIONAL, false, error.code === 1
          ? "Tudo bem não compartilhar. Vamos a um cantinho imaginário!"
          : "Não conseguimos localizar você. Vamos a um cantinho imaginário!");
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    );
  };

  useEffect(() => {
    if (phase !== "travelling" || paused || reduced || entered) return;
    let frame = 0;
    let previous: number | null = null;
    const tick = (time: number) => {
      if (previous !== null) elapsed.current += Math.min(time - previous, 100);
      previous = time;
      const next = Math.min(1, elapsed.current / DURATION);
      setProgress(next);
      if (next >= 1) enter(); else frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [phase, paused, reduced, entered, enter]);

  useEffect(() => {
    if (phase === "travelling") enterButton.current?.focus();
  }, [phase]);

  if (entered) return <FarmGame engine={engine} itemFx={itemFx} classicHud={classicHud} />;
  const eased = Math.min(1, progress / .65);
  const smooth = eased * eased * (3 - 2 * eased);
  let delta = destination.longitude - START.longitude;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  const center = reduced && phase === "travelling" ? destination : {
    latitude: START.latitude + (destination.latitude - START.latitude) * smooth,
    longitude: START.longitude + delta * smooth,
  };
  const zoom = reduced ? 1 : 1 + 2.5 * Math.max(0, (progress - .38) / .62) ** 2;
  const arriving = progress > .78;

  return (
    <main className={`journey-screen ${arriving ? "journey-arriving" : ""}`}>
      <div className="journey-stars" aria-hidden="true" />
      <div className="journey-topline"><span>SÍTIO PÉ DE VENTO</span><span>Uma pequena viagem. Um novo começo.</span></div>
      <div className="journey-content">
        <div className="journey-eyebrow"><span /> SUA FAZENDA ESTÁ ESPERANDO</div>
        <h1>{phase === "travelling" ? arriving ? "Bem-vindo ao seu sítio." : "Estamos chegando…" : <>Um pedacinho da Terra.<br />Um mundo só seu.</>}</h1>
        <p className="journey-subtitle">{phase === "travelling"
          ? regional ? "Do planeta até a sua região. Da sua região até a sua fazenda." : "Nosso destino é um cantinho imaginário cheio de vida."
          : "Siga o vento, atravesse as nuvens e encontre seu lugar para plantar."}</p>
        <div className="journey-planet-window" aria-hidden="false">
          <div className="journey-planet" style={{ transform: `scale(${zoom})` }}>
            <JourneyGlobe center={center} destination={destination} travelling={phase === "travelling"} />
          </div>
          <span className="journey-orbit-label">{phase === "travelling" ? regional ? "SUA REGIÃO · DESTINO APROXIMADO" : "DESTINO IMAGINÁRIO" : "PRÓXIMA PARADA: SUA FAZENDA"}</span>
        </div>
        <div className="journey-controls">
          {phase === "ready" && <>
            <button type="button" disabled={!ready} className="journey-primary" onClick={locate}><MapPin size={18} /> Viajar até minha região <ArrowRight size={18} /></button>
            <button type="button" className="journey-secondary" onClick={() => begin(FICTIONAL, false, "Uma viagem sem compartilhar sua localização.")}>Viajar sem localização</button>
          </>}
          {phase === "locating" && <div role="status" className="journey-status">{message}</div>}
          {phase === "travelling" && <>
            <div role="status" className="journey-status">{message}</div>
            {!reduced && <>
              <div role="progressbar" aria-label="Viagem até a fazenda" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} className="journey-progress"><span style={{ width: `${progress * 100}%` }} /></div>
              <button type="button" className="journey-secondary" onClick={() => setPaused((value) => !value)}>{paused ? <Play size={15} /> : <Pause size={15} />}{paused ? "Continuar viagem" : "Pausar viagem"}</button>
            </>}
            {reduced && <p className="journey-status">Viagem sem animação, respeitando sua preferência de movimento.</p>}
            <button ref={enterButton} type="button" className="journey-secondary" onClick={enter}>Entrar na fazenda <ArrowRight size={16} /></button>
          </>}
          <button type="button" className="journey-skip" onClick={enter}>Pular introdução</button>
        </div>
        <p className="journey-privacy"><ShieldCheck size={14} /> Localização opcional, usada só nesta viagem. Não guardamos suas coordenadas.</p>
      </div>
      <div className="journey-clouds" aria-hidden="true" style={{ opacity: reduced ? 0 : Math.max(0, (progress - .8) / .2) }} />
    </main>
  );
}
