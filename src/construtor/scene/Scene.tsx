import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, OrthographicCamera } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { itemDoCatalogo } from "../catalog";
import { tamanhoGirado } from "../placement";
import { lerAresta } from "../walls";
import type { ArestaId, Cena, Rotacao } from "../types";

/** O que a cena manda para cima a cada toque ou clique: ponto no chão e, se houver, o objeto tocado. */
export interface Toque {
  tipo: "down" | "move" | "up";
  x: number;
  z: number;
  objId: string | null;
  pointerType: string;
  clientX: number;
  clientY: number;
}

export interface Fantasma {
  itemId: string;
  x: number;
  y: number;
  rot: Rotacao;
  ok: boolean;
}

interface Props {
  cena: Cena;
  selecionado: string | null;
  fantasma: Fantasma | null;
  traco: { a: [number, number]; b: [number, number] } | null;
  paredesBaixas: boolean;
  modoApagar: boolean;
  /** Um dedo ou o botão esquerdo desenham ou arrastam: a câmera gira com o botão direito ou dois dedos. */
  travarRotacao: boolean;
  /** Quantas voltas de 90° a câmera deu pelos botões. */
  voltas: number;
  onToque: (t: Toque) => void;
  controlesRef: React.MutableRefObject<{ enabled: boolean } | null>;
}

const ALTURA_PAREDE = 2.6;
const ESPESSURA = 0.12;
const COR_ZONA = {
  externo: ["#9ccc65", "#93c25d"],
  salao: ["#e9dcc3", "#dfd0b4"],
  camara_fria: ["#cfe6f5", "#bcd9ec"],
};

function Piso({ cena }: { cena: Cena }) {
  const g = cena.grade;
  return (
    <group>
      {g.celulas.map((c, i) => {
        const x = i % g.largura,
          y = Math.floor(i / g.largura);
        const cor = COR_ZONA[c.zona][(x + y) % 2]!;
        return (
          <mesh
            key={i}
            position={[x + 0.5, 0, y + 0.5]}
            rotation-x={-Math.PI / 2}
            raycast={() => null}
          >
            <planeGeometry args={[1, 1]} />
            <meshLambertMaterial color={cor} />
          </mesh>
        );
      })}
    </group>
  );
}

function Parede({ id, baixa, apagar }: { id: ArestaId; baixa: boolean; apagar: boolean }) {
  const { tipo, x, y } = lerAresta(id);
  const h = baixa ? 0.35 : ALTURA_PAREDE;
  const pos: [number, number, number] = tipo === "h" ? [x + 0.5, h / 2, y] : [x, h / 2, y + 0.5];
  const tam: [number, number, number] =
    tipo === "h" ? [1 + ESPESSURA, h, ESPESSURA] : [ESPESSURA, h, 1 + ESPESSURA];
  return (
    <mesh position={pos} castShadow raycast={() => null}>
      <boxGeometry args={tam} />
      <meshLambertMaterial color={apagar ? "#e57373" : "#f4efe6"} />
    </mesh>
  );
}

function CaixaDoItem({
  itemId,
  x,
  y,
  rot,
  cor,
  opacidade = 1,
  destaque = false,
  objId = null,
  onToque,
}: {
  itemId: string;
  x: number;
  y: number;
  rot: Rotacao;
  cor?: string | undefined;
  opacidade?: number;
  destaque?: boolean;
  objId?: string | null;
  onToque?: (e: ThreeEvent<PointerEvent>, tipo: Toque["tipo"], objId: string | null) => void;
}) {
  const item = itemDoCatalogo(itemId);
  const [w, d] = tamanhoGirado(item, rot);
  const h = item.alturaM;
  const transparente = opacidade < 1;
  // faixa escura na frente: rotação 0 tem a frente para o sul (+z)
  const frente: Record<Rotacao, [number, number, number, number, number]> = {
    0: [0, d / 2 - 0.04, w * 0.9, 0.06, 0],
    1: [-w / 2 + 0.04, 0, 0.06, d * 0.9, 0],
    2: [0, -d / 2 + 0.04, w * 0.9, 0.06, 0],
    3: [w / 2 - 0.04, 0, 0.06, d * 0.9, 0],
  };
  const [fx, fz, fw, fd] = frente[rot];
  const handlers = onToque
    ? {
        onPointerDown: (e: ThreeEvent<PointerEvent>) => onToque(e, "down", objId),
        onPointerUp: (e: ThreeEvent<PointerEvent>) => onToque(e, "up", objId),
      }
    : { raycast: () => null };
  return (
    <group position={[x + w / 2, 0, y + d / 2]}>
      <mesh position={[0, h / 2, 0]} castShadow={!transparente} {...handlers}>
        <boxGeometry args={[w * 0.94, h, d * 0.94]} />
        <meshLambertMaterial
          color={cor ?? item.cor}
          transparent={transparente}
          opacity={opacidade}
          emissive={destaque ? "#7c4dd8" : "#000000"}
          emissiveIntensity={destaque ? 0.35 : 0}
        />
      </mesh>
      {!transparente && (
        <mesh position={[fx, h * 0.55, fz]} raycast={() => null}>
          <boxGeometry args={[fw, h * 0.7, fd]} />
          <meshLambertMaterial color="#20262c" />
        </mesh>
      )}
      {destaque && (
        <lineSegments position={[0, h / 2, 0]} raycast={() => null}>
          <edgesGeometry args={[new THREE.BoxGeometry(w * 0.98, h + 0.04, d * 0.98)]} />
          <lineBasicMaterial color="#7c4dd8" />
        </lineSegments>
      )}
    </group>
  );
}

/** Zoom que mostra o terreno inteiro na tela, no celular e no computador. */
function AjusteDeZoom({ lado }: { lado: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    // a grade em vista isométrica ocupa ~1,42 lados de largura e ~1,1 de altura (com as paredes)
    const z = Math.min(size.width / (lado * 1.5), (size.height * 0.72) / (lado * 1.15));
    camera.zoom = Math.max(8, Math.min(60, z));
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height, lado]);
  return null;
}

/** Botões de girar a câmera: cada volta é 90° em torno do centro, mantendo a altura e o zoom. */
function GiroDaCamera({ voltas, centro }: { voltas: number; centro: [number, number, number] }) {
  const { camera, controls } = useThree();
  const anterior = useRef(voltas);
  const [cx, cy, cz] = centro;
  useEffect(() => {
    const passo = voltas - anterior.current;
    anterior.current = voltas;
    if (!passo) return;
    const c = new THREE.Vector3(cx, cy, cz);
    const off = camera.position.clone().sub(c);
    off.applyAxisAngle(new THREE.Vector3(0, 1, 0), (passo * Math.PI) / 2);
    camera.position.copy(c.add(off));
    camera.lookAt(cx, cy, cz);
    (controls as unknown as { update?: () => void } | null)?.update?.();
  }, [voltas, camera, controls, cx, cy, cz]);
  return null;
}

export function Scene({
  cena,
  selecionado,
  fantasma,
  traco,
  paredesBaixas,
  modoApagar,
  travarRotacao,
  voltas,
  onToque,
  controlesRef,
}: Props) {
  const g = cena.grade;
  const centro: [number, number, number] = [g.largura / 2, 0, g.altura / 2];
  const ultimo = useRef<Toque | null>(null);

  const repassar = (e: ThreeEvent<PointerEvent>, tipo: Toque["tipo"], objId: string | null) => {
    // o ponto no chão vem do raio, mesmo quando o toque foi num móvel alto
    const p = new THREE.Vector3();
    e.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p);
    const t: Toque = {
      tipo,
      x: p.x,
      z: p.z,
      objId,
      pointerType: e.nativeEvent.pointerType,
      clientX: e.nativeEvent.clientX,
      clientY: e.nativeEvent.clientY,
    };
    if (objId) e.stopPropagation();
    ultimo.current = t;
    onToque(t);
  };

  const tracoLinha = useMemo(() => {
    if (!traco) return null;
    const pts = [
      new THREE.Vector3(traco.a[0], 0.05, traco.a[1]),
      new THREE.Vector3(traco.b[0], 0.05, traco.b[1]),
    ];
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [traco]);

  return (
    <Canvas shadows dpr={[1, 2]} style={{ touchAction: "none" }}>
      <color attach="background" args={["#bfe3f2"]} />
      <OrthographicCamera
        makeDefault
        position={[centro[0] + 18, 20, centro[2] + 18]}
        zoom={28}
        near={-100}
        far={300}
      />
      <OrbitControls
        ref={controlesRef as never}
        makeDefault
        target={centro}
        enableDamping={false}
        minZoom={10}
        maxZoom={120}
        maxPolarAngle={Math.PI / 2.4}
        minPolarAngle={0.2}
        mouseButtons={{
          LEFT: travarRotacao ? (-1 as THREE.MOUSE) : THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: travarRotacao ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN,
        }}
        touches={{
          ONE: travarRotacao ? (-1 as THREE.TOUCH) : THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN,
        }}
      />
      <GiroDaCamera voltas={voltas} centro={centro} />
      <AjusteDeZoom lado={Math.max(g.largura, g.altura)} />
      <ambientLight intensity={0.75} />
      <directionalLight
        position={[12, 25, 8]}
        intensity={1.1}
        castShadow
        shadow-mapSize={[1024, 1024]}
      >
        <orthographicCamera attach="shadow-camera" args={[-16, 16, 16, -16, 1, 80]} />
      </directionalLight>

      <Piso cena={cena} />
      {/* plano que recebe toques no chão */}
      <mesh
        position={[g.largura / 2, 0.01, g.altura / 2]}
        rotation-x={-Math.PI / 2}
        onPointerDown={(e) => repassar(e, "down", null)}
        onPointerMove={(e) => repassar(e, "move", null)}
        onPointerUp={(e) => repassar(e, "up", null)}
      >
        <planeGeometry args={[g.largura + 8, g.altura + 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <gridHelper
        args={[g.largura, g.largura, "#8a7a5a", "#b9aa8a"]}
        position={[centro[0], 0.012, centro[2]]}
      />

      {cena.paredes.map((id) => (
        <Parede key={id} id={id} baixa={paredesBaixas} apagar={modoApagar} />
      ))}
      {cena.objetos.map((o) => (
        <CaixaDoItem
          key={o.id}
          itemId={o.itemId}
          x={o.x}
          y={o.y}
          rot={o.rot}
          objId={o.id}
          destaque={o.id === selecionado}
          cor={modoApagar ? "#e57373" : undefined}
          onToque={repassar}
        />
      ))}
      {fantasma && (
        <CaixaDoItem
          itemId={fantasma.itemId}
          x={fantasma.x}
          y={fantasma.y}
          rot={fantasma.rot}
          cor={fantasma.ok ? "#43c35a" : "#e53935"}
          opacidade={0.55}
        />
      )}
      {tracoLinha && (
        <line>
          <primitive object={tracoLinha} attach="geometry" />
          <lineBasicMaterial color="#7c4dd8" linewidth={3} />
        </line>
      )}
    </Canvas>
  );
}
