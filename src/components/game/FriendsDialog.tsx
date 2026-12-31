import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AccountPanel } from "@/components/account/AccountPanel";
import {
  adicionar,
  conversa,
  enviar,
  juntaMensagens,
  limpaCodigo,
  linkConvite,
  listaAmigos,
  meuPerfil,
  remover,
  textoConvite,
  type Amigo,
  type Mensagem,
  type Perfil,
} from "@/lib/amigos";
import { GameClose, HIDE_DEFAULT_CLOSE } from "./GameClose";

const BTN =
  "glossy rounded-lg border-2 border-ink/40 px-2 py-1 font-display text-xs font-extrabold disabled:opacity-50";
const FIELD =
  "min-w-0 flex-1 rounded-lg border-2 border-wood-dark/50 bg-white px-2 py-1.5 font-body text-sm font-bold";
const LIST_EVERY_MS = 60_000;
const CHAT_EVERY_MS = 4_000;

/** Endereço que vai no convite: o do Sítio, mesmo jogando na prévia do Lovable. */
function origem(): string {
  const host = window.location.hostname;
  return host.endsWith("sitiopedevento.online")
    ? "https://sitiopedevento.online"
    : window.location.origin;
}

/** Perfil e lista de amigos de quem está na conta, relidos a cada minuto. */
export function useAmigos(logado: boolean) {
  // undefined: ainda lendo; null: ainda não escolheu o nome.
  const [perfil, setPerfil] = useState<Perfil | null | undefined>(undefined);
  const [amigos, setAmigos] = useState<Amigo[]>([]);

  const recarregar = useCallback(async () => {
    if (!logado) return;
    try {
      const p = await meuPerfil();
      setPerfil(p);
      setAmigos(p ? await listaAmigos() : []);
    } catch {
      // Sem conexão: fica a lista que já estava.
    }
  }, [logado]);

  useEffect(() => {
    if (!logado) return;
    void recarregar();
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") void recarregar();
    }, LIST_EVERY_MS);
    return () => window.clearInterval(t);
  }, [logado, recarregar]);

  return { perfil, setPerfil, amigos, recarregar };
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  logado: boolean;
  amigos: ReturnType<typeof useAmigos>;
  /** Código que veio no link de convite, para já aparecer no campo. */
  codigoInicial?: string | null;
  /** Conversa aberta (id do amigo) ou null para a lista. */
  chatId: string | null;
  onChat: (id: string | null) => void;
  onVisit: (amigo: Amigo) => void;
}

/** Janela dos amigos: meu código e convite, adicionar por código, pedidos, lista e conversa. */
export function FriendsDialog(props: Props) {
  const { open, onOpenChange, logado, chatId } = props;
  const { perfil, amigos } = props.amigos;
  const chatCom = chatId ? amigos.find((a) => a.id === chatId && a.estado === "amigo") : undefined;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`max-h-[90dvh] max-w-md overflow-y-auto rounded-3xl border-4 border-wood-dark bg-card p-4 pt-10 sm:p-6 sm:pt-12 ${HIDE_DEFAULT_CLOSE}`}
      >
        <GameClose className="absolute right-3 top-3 z-10" />
        <div className="awning" aria-hidden="true" />
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-extrabold">
            {chatCom ? chatCom.nome : "Amigos"}
          </DialogTitle>
          <DialogDescription className="font-bold">
            {chatCom
              ? "Conversa só entre vocês dois. Palavrão vira ***."
              : "Adicione pelo código, visite a fazenda e converse com quem também te adicionou."}
          </DialogDescription>
        </DialogHeader>
        {!logado ? (
          <div className="grid gap-2">
            <p className="text-sm font-bold">
              Para ter amigos, entre na sua conta. Sua fazenda continua igual.
            </p>
            <AccountPanel site="sitio" onSignedIn={() => window.location.reload()} />
          </div>
        ) : perfil === undefined ? (
          <p className="text-sm font-bold text-muted-foreground">Carregando…</p>
        ) : perfil === null ? (
          <EscolheNome amigos={props.amigos} />
        ) : chatCom ? (
          <Conversa amigo={chatCom} onVoltar={() => props.onChat(null)} amigos={props.amigos} />
        ) : (
          <Lista {...props} perfil={perfil} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function EscolheNome({ amigos }: { amigos: ReturnType<typeof useAmigos> }) {
  const [nome, setNome] = useState("");
  const [busy, setBusy] = useState(false);
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      amigos.setPerfil(await meuPerfil(nome));
      await amigos.recarregar();
    } catch (err) {
      toast.error((err as Error).message, { id: "amigos" });
    }
    setBusy(false);
  };
  return (
    <form onSubmit={salvar} className="grid gap-2">
      <label className="grid gap-1 text-sm font-extrabold">
        Seu nome de fazendeiro (é o que seus amigos vão ver)
        <div className="flex gap-2">
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={16}
            required
            minLength={2}
            placeholder="Ex.: Gui da Roça"
            className={FIELD}
          />
          <button
            type="submit"
            disabled={busy}
            className={`${BTN} bg-primary text-primary-foreground`}
          >
            Salvar
          </button>
        </div>
      </label>
      <p className="text-xs font-bold text-muted-foreground">
        Não use seu nome completo nem seu e-mail.
      </p>
    </form>
  );
}

function Lista(props: Props & { perfil: Perfil }) {
  const { perfil, onVisit, onChat } = props;
  const { amigos, recarregar } = props.amigos;
  const [codigo, setCodigo] = useState(props.codigoInicial ?? "");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (props.codigoInicial) setCodigo(props.codigoInicial);
  }, [props.codigoInicial]);

  const link = linkConvite(perfil.codigo, origem());
  const whats = `https://wa.me/?text=${encodeURIComponent(textoConvite(perfil.nome, perfil.codigo, origem()))}`;

  const add = async (texto: string) => {
    const c = limpaCodigo(texto);
    if (!c) {
      toast.error("O código tem 6 letras e números, como o seu.", { id: "amigos" });
      return;
    }
    setBusy(true);
    try {
      const nome = await adicionar(c);
      setCodigo("");
      await recarregar();
      toast.success(`Pronto! ${nome} foi adicionado.`, { id: "amigos" });
    } catch (err) {
      toast.error((err as Error).message, { id: "amigos" });
    }
    setBusy(false);
  };

  const tirar = async (a: Amigo, bloquear: boolean) => {
    const pergunta = bloquear
      ? `Bloquear ${a.nome}? Vocês deixam de ser amigos e ${a.nome} não aparece mais para você.`
      : `Tirar ${a.nome} dos seus amigos?`;
    if (!window.confirm(pergunta)) return;
    try {
      await remover(a.id, bloquear);
      await recarregar();
    } catch (err) {
      toast.error((err as Error).message, { id: "amigos" });
    }
  };

  const pedidos = amigos.filter((a) => a.estado === "pedido");
  const deVerdade = amigos.filter((a) => a.estado === "amigo");
  const enviados = amigos.filter((a) => a.estado === "enviado");

  return (
    <div className="grid gap-3">
      <section className="rounded-2xl border-2 border-gold-deep bg-gold/40 p-3 text-center">
        <div className="text-xs font-extrabold">Seu código de amigo, {perfil.nome}</div>
        <div className="font-display text-3xl font-extrabold tracking-[0.2em]">{perfil.codigo}</div>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <a
            href={whats}
            target="_blank"
            rel="noreferrer"
            className={`${BTN} bg-[#25d366] text-white`}
          >
            Convidar pelo WhatsApp
          </a>
          <button
            type="button"
            className={`${BTN} bg-secondary text-secondary-foreground`}
            onClick={() =>
              navigator.clipboard?.writeText(link).then(
                () => toast.success("Link copiado!", { id: "amigos" }),
                () => toast(link, { id: "amigos" }),
              )
            }
          >
            Copiar link
          </button>
        </div>
      </section>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void add(codigo);
        }}
        className="flex gap-2"
      >
        <input
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          placeholder="Código do amigo"
          aria-label="Código do amigo"
          maxLength={12}
          autoCapitalize="characters"
          className={`${FIELD} uppercase`}
        />
        <button
          type="submit"
          disabled={busy}
          className={`${BTN} bg-primary text-primary-foreground`}
        >
          Adicionar
        </button>
      </form>

      {pedidos.length > 0 && (
        <section>
          <h3 className="font-display text-sm font-extrabold">Querem ser seus amigos</h3>
          <ul className="grid gap-1">
            {pedidos.map((a) => (
              <li
                key={a.id}
                className="flex items-center gap-2 rounded-xl bg-secondary px-2 py-1.5"
              >
                <span className="min-w-0 flex-1 truncate text-sm font-extrabold">{a.nome}</span>
                <button
                  type="button"
                  onClick={() => void add(a.codigo)}
                  className={`${BTN} bg-primary text-primary-foreground`}
                >
                  Aceitar
                </button>
                <button
                  type="button"
                  onClick={() => void tirar(a, false)}
                  className={`${BTN} bg-card`}
                >
                  Recusar
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3 className="font-display text-sm font-extrabold">Seus amigos</h3>
        {deVerdade.length === 0 ? (
          <p className="text-xs font-bold text-muted-foreground">
            Ninguém ainda. Mande seu código para alguém e adicione o código da pessoa.
          </p>
        ) : (
          <ul className="grid gap-1">
            {deVerdade.map((a) => (
              <li
                key={a.id}
                className="flex items-center gap-1.5 rounded-xl bg-secondary px-2 py-1.5"
              >
                <span className="min-w-0 flex-1 truncate text-sm font-extrabold">
                  {a.nome}
                  <span className="ml-1 text-xs font-bold text-muted-foreground">
                    Nv {a.nivel ?? 1}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onVisit(a)}
                  className={`${BTN} bg-accent text-accent-foreground`}
                >
                  Visitar
                </button>
                <button
                  type="button"
                  onClick={() => onChat(a.id)}
                  className={`${BTN} relative bg-primary text-primary-foreground`}
                >
                  Conversar
                  {a.naoLidas > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 rounded-full bg-destructive px-1 text-[10px] text-white">
                      {a.naoLidas}
                    </span>
                  )}
                </button>
                <details className="relative">
                  <summary
                    className={`${BTN} cursor-pointer list-none bg-card`}
                    aria-label={`Mais opções para ${a.nome}`}
                  >
                    ⋯
                  </summary>
                  <div className="absolute right-0 z-10 mt-1 grid w-28 gap-1 rounded-xl border-2 border-wood-dark bg-card p-1 shadow-lg">
                    <button
                      type="button"
                      onClick={() => void tirar(a, false)}
                      className={`${BTN} bg-secondary`}
                    >
                      Remover
                    </button>
                    <button
                      type="button"
                      onClick={() => void tirar(a, true)}
                      className={`${BTN} bg-destructive text-white`}
                    >
                      Bloquear
                    </button>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>

      {enviados.length > 0 && (
        <p className="text-xs font-bold text-muted-foreground">
          Esperando adicionarem você de volta: {enviados.map((a) => a.nome).join(", ")}.
        </p>
      )}
    </div>
  );
}

function Conversa({
  amigo,
  onVoltar,
  amigos,
}: {
  amigo: Amigo;
  onVoltar: () => void;
  amigos: ReturnType<typeof useAmigos>;
}) {
  const [msgs, setMsgs] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const [busy, setBusy] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const ultimo = useRef(0);

  useEffect(() => {
    let vivo = true;
    ultimo.current = 0;
    setMsgs([]);
    const busca = async () => {
      try {
        const novas = await conversa(amigo.id, ultimo.current);
        if (!vivo || novas.length === 0) return;
        ultimo.current = novas[novas.length - 1]!.id;
        setMsgs((m) => juntaMensagens(m, novas));
      } catch {
        // Tenta de novo na próxima volta.
      }
    };
    void busca().then(() => vivo && void amigos.recarregar());
    const t = window.setInterval(busca, CHAT_EVERY_MS);
    return () => {
      vivo = false;
      window.clearInterval(t);
    };
    // amigos.recarregar só para zerar o selinho ao abrir a conversa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amigo.id]);

  // A conversa desce até a última mensagem (sem rolar a página inteira).
  useEffect(() => {
    const el = caixa.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs.length]);

  const manda = async (e: FormEvent) => {
    e.preventDefault();
    if (!texto.trim()) return;
    setBusy(true);
    try {
      const m = await enviar(amigo.id, texto);
      setTexto("");
      setMsgs((old) => juntaMensagens(old, [m]));
    } catch (err) {
      toast.error((err as Error).message, { id: "amigos" });
    }
    setBusy(false);
  };

  return (
    <div className="grid gap-2">
      <div
        ref={caixa}
        className="flex h-72 flex-col gap-1 overflow-y-auto rounded-2xl bg-secondary p-2"
      >
        {msgs.length === 0 && (
          <p className="m-auto text-center text-xs font-bold text-muted-foreground">
            Mande um oi para {amigo.nome}!
          </p>
        )}
        {msgs.map((m) => (
          <div
            key={m.id}
            className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-1.5 text-sm font-bold ${m.minha ? "self-end bg-primary text-primary-foreground" : "self-start bg-card"}`}
          >
            {m.texto}
          </div>
        ))}
      </div>
      <form onSubmit={manda} className="flex gap-2">
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={200}
          placeholder="Escreva uma mensagem"
          aria-label="Mensagem"
          className={FIELD}
        />
        <button
          type="submit"
          disabled={busy}
          className={`${BTN} bg-primary text-primary-foreground`}
        >
          Enviar
        </button>
      </form>
      <button type="button" onClick={onVoltar} className={`${BTN} bg-card`}>
        Voltar para os amigos
      </button>
    </div>
  );
}
