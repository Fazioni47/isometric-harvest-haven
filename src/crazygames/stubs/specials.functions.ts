// Versão para o CrazyGames: sem itens pagos pelo Pix (o portal só aceita compras pelo Xsolla).
const off = async (): Promise<never> => {
  throw new Error("Indisponível nesta versão.");
};
export const getSpecials = off;
export const startPix = off;
export const checkPix = off;
