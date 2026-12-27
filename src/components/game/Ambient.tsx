/** Vida em volta da fazenda: nuvens e borboletas. (O balão com moedas saiu a pedido do Guilherme.) */
export function Ambient() {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      <div aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`farm-cloud farm-cloud-${i}`} />
        ))}
        {[0, 1, 2].map((i) => (
          <div key={i} className={`farm-butterfly farm-butterfly-${i}`}>
            <span />
            <span />
          </div>
        ))}
      </div>
    </div>
  );
}
