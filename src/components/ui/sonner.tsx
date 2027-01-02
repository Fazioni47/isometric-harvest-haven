import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

/**
 * Onde os avisos aparecem. Até 600 px de largura o sonner usa o mobileOffset e ignora o offset;
 * sem ele o aviso ficava a 16 px do topo, por baixo do relógio do iPhone no app instalado
 * (01/01/2027). No jogo do Sítio o aviso desce até abaixo das Missões e deixa livre a coluna
 * de botões azuis da direita (a margem vale dos dois lados no sonner).
 */
const SAFE_TOP = "env(safe-area-inset-top)";
export const GAME_TOASTS = {
  position: "top-center",
  offset: 84,
  mobileOffset: { top: `calc(${SAFE_TOP} + 100px)`, left: 52, right: 52 },
} satisfies ToasterProps;
export const PAGE_TOASTS = {
  position: "top-center",
  offset: 84,
  mobileOffset: { top: `calc(${SAFE_TOP} + 12px)` },
} satisfies ToasterProps;

export { Toaster };
