import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const reset = vi.fn(async (_email: string, _opts?: unknown) => ({ error: null }));
const update = vi.fn(async () => ({ error: null }));
const setSession = vi.fn(async () => ({ error: null }));
const link = vi.hoisted(() => ({ value: null as unknown }));

vi.mock("@/lib/cloud", async (orig) => ({
  ...(await orig<typeof import("@/lib/cloud")>()),
  cloudConfigured: true,
  useSession: () => ({ ready: true, session: null }),
  cloud: () => ({
    auth: {
      resetPasswordForEmail: reset,
      updateUser: update,
      setSession,
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    },
  }),
}));
vi.mock("@/lib/recovery", () => ({
  get recoveryAtLoad() {
    return link.value;
  },
}));

import { AccountPanel } from "@/components/account/AccountPanel";
import { PasswordRecovery } from "@/components/account/PasswordRecovery";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  link.value = null;
});

describe("esqueci minha senha", () => {
  it("manda o link de senha nova para o e-mail, sem pedir a senha", async () => {
    render(<AccountPanel site="sitio" look="capa" />);
    fireEvent.click(screen.getByRole("button", { name: "Esqueci minha senha" }));
    expect(screen.queryByLabelText("Senha")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: " ana@exemplo.com " } });
    fireEvent.click(screen.getByRole("button", { name: "Mandar o link" }));
    await waitFor(() => expect(reset).toHaveBeenCalledTimes(1));
    expect(reset.mock.calls[0]?.[0]).toBe("ana@exemplo.com");
    expect(await screen.findByRole("status")).toHaveTextContent(/chega um link/);
    fireEvent.click(screen.getByRole("button", { name: "Voltar para Entrar" }));
    expect(screen.getByLabelText("Senha")).toBeInTheDocument();
  });

  it("quem volta pelo link cria a senha nova", async () => {
    link.value = { kind: "ok", access: "a", refresh: "r" };
    render(<PasswordRecovery />);
    await waitFor(() =>
      expect(setSession).toHaveBeenCalledWith({ access_token: "a", refresh_token: "r" }),
    );
    fireEvent.change(await screen.findByLabelText("Senha nova"), { target: { value: "abcdef" } });
    fireEvent.change(screen.getByLabelText("Repita a senha"), { target: { value: "abcdeX" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar senha nova" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("não são iguais");
    expect(update).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Repita a senha"), { target: { value: "abcdef" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar senha nova" }));
    await waitFor(() => expect(update).toHaveBeenCalledWith({ password: "abcdef" }));
    expect(await screen.findByText("Senha trocada!")).toBeInTheDocument();
  });

  it("link vencido mostra o aviso e não abre a conta", async () => {
    link.value = { kind: "erro", expired: true };
    render(<PasswordRecovery />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/expirou/);
    expect(setSession).not.toHaveBeenCalled();
  });
});
