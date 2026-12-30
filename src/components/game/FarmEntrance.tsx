import { CloudGate } from "@/components/account/CloudGate";
import { DoorArrival, SitioCover } from "./SitioCover";
import { FarmGame } from "./FarmGame";

/**
 * Entrada do Sítio: sem `through`, mostra a capa do celeiro (com login e cadastro); `through`
 * quer dizer que o jogador já passou pela porta, então a conta é trazida (`CloudGate`) e a
 * fazenda abre com a luz do celeiro se apagando. O `CloudGate` só monta depois da capa, para
 * que um login feito na capa já valha ao buscar o progresso da conta.
 */
export function FarmEntrance({
  engine = "dom",
  itemFx = false,
  classicHud = false,
  through = false,
  onEnter,
}: {
  engine?: "dom" | "phaser";
  itemFx?: boolean;
  classicHud?: boolean;
  through?: boolean;
  onEnter: () => void;
}) {
  if (!through) return <SitioCover onEnter={onEnter} />;
  return (
    <>
      <CloudGate game="sitio">
        <FarmGame engine={engine} itemFx={itemFx} classicHud={classicHud} />
      </CloudGate>
      <DoorArrival />
    </>
  );
}
