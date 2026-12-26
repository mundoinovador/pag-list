import { useEffect, useMemo, useState } from "react";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";

import { db } from "@lib/firebase";
import {
  CATALOGO_PADRAO,
  lerCacheCatalogo,
  obterEstilosCatalogo,
  ouvirConfigCatalogo,
  type CatalogoConfigData,
} from "@lib/catalogo";
import {
  obterCarrinho,
  removerDoCarrinho,
  limparCarrinho,
  enviarPedido,
  ouvirPedidosCliente,
  obterOuCriarClienteId,
  type PedidoCliente,
} from "@lib/carrinho";
import {
  formatarTempoPreparo,
  lerPreparoLocal,
  normalizarMinutosPreparo,
  resolverAlvoPreparo,
  salvarPreparoLocal,
  segundosRestantes,
  type PrazoPreparo,
} from "@lib/preparo";

interface ItemCarrinho {
  id: string;
  nome: string;
  preco: string;
  imagem: string | null;
  quantidade: number;
  lojaId?: string;
  tempoPreparoMinutos?: number | null;
}

interface ConfigWhatsappLoja {
  nomeLoja: string;
  whatsapp: string;
  receberPedidosWhatsapp: boolean;
}

interface Props {
  lojaId: string;
  configInicial?: CatalogoConfigData;
  temposPreparoPorProduto?: Record<string, number>;
}

const REGEX_WHATSAPP_BR = /^(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?\d{4,5}-?\d{4}$/;

function normalizarNome(nome: string): string {
  return nome.trim().toLowerCase().replace(/\s+/g, " ");
}

function normalizarWhatsappE164BR(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || !REGEX_WHATSAPP_BR.test(trimmed)) return null;

  let digitos = trimmed.replace(/\D/g, "");
  if (digitos.startsWith("55") && digitos.length >= 12) {
    digitos = digitos.slice(2);
  }
  if (digitos.length !== 10 && digitos.length !== 11) return null;
  return `55${digitos}`;
}

function formatarMoedaBRL(valor: number): string {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function lerConfigLocalFallback(): Partial<ConfigWhatsappLoja> {
  if (typeof window === "undefined") return {};
  try {
    return {
      nomeLoja: window.localStorage.getItem("perfilNomeLoja") ?? "",
      whatsapp: window.localStorage.getItem("perfilWhatsapp") ?? "",
      receberPedidosWhatsapp:
        window.localStorage.getItem("perfilReceberPedidosWhatsapp") === "true",
    };
  } catch {
    return {};
  }
}

export default function Carrinho({
  lojaId,
  configInicial,
  temposPreparoPorProduto,
}: Props) {
  const [itens, setItens] = useState<ItemCarrinho[]>([]);
  const [pedidos, setPedidos] = useState<PedidoCliente[]>([]);
  const [temposPorId, setTemposPorId] = useState<Record<string, number>>({});
  const [temposPorNome, setTemposPorNome] = useState<Record<string, number>>(
    {},
  );
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [clienteNome] = useState("Cliente anônimo");
  const [prazoLocal, setPrazoLocal] = useState<PrazoPreparo | null>(null);
  const [agoraMs, setAgoraMs] = useState<number>(() => Date.now());
  const [configCatalogo, setConfigCatalogo] = useState<CatalogoConfigData>(
    () => configInicial ?? lerCacheCatalogo(lojaId) ?? { ...CATALOGO_PADRAO },
  );
  const [configWhatsapp, setConfigWhatsapp] = useState<ConfigWhatsappLoja>({
    nomeLoja: "",
    whatsapp: "",
    receberPedidosWhatsapp: false,
  });

  const lojaIdEfetivo = useMemo(() => {
    const direto = lojaId?.trim();
    if (direto) return direto;
    if (typeof window === "undefined") return "";
    try {
      return window.localStorage.getItem("lojaId")?.trim() || "";
    } catch {
      return "";
    }
  }, [lojaId]);

  function atualizarCarrinho() {
    setItens(obterCarrinho());
  }

  function tempoItem(item: ItemCarrinho): number {
    return (
      normalizarMinutosPreparo(temposPreparoPorProduto?.[item.id]) ||
      normalizarMinutosPreparo(temposPorId[item.id]) ||
      normalizarMinutosPreparo(temposPorNome[normalizarNome(item.nome)]) ||
      normalizarMinutosPreparo(item.tempoPreparoMinutos)
    );
  }

  const tempoEstimadoMinutos = useMemo(() => {
    let maior = 0;
    for (const item of itens) {
      const t = tempoItem(item);
      if (t > maior) maior = t;
    }
    return maior;
  }, [itens, temposPreparoPorProduto, temposPorId, temposPorNome]);

  const total = useMemo(
    () =>
      itens.reduce(
        (valor, item) => valor + Number(item.preco) * item.quantidade,
        0,
      ),
    [itens],
  );

  const whatsappDestino = useMemo(() => {
    if (!configWhatsapp.receberPedidosWhatsapp) return null;
    return normalizarWhatsappE164BR(configWhatsapp.whatsapp);
  }, [configWhatsapp]);

  const podeEnviarWhatsapp = Boolean(whatsappDestino) && itens.length > 0;

  useEffect(() => {
    if (!lojaIdEfetivo) return;
    let ativo = true;

    async function carregarTempos() {
      try {
        const snap = await getDocs(
          collection(db, "lojas", lojaIdEfetivo, "produtos"),
        );
        if (!ativo) return;

        const porId: Record<string, number> = {};
        const porNome: Record<string, number> = {};
        for (const d of snap.docs) {
          const data = d.data();
          const min = normalizarMinutosPreparo(data.tempoPreparoMinutos);
          if (min > 0) {
            porId[d.id] = min;
            if (typeof data.nome === "string") {
              porNome[normalizarNome(data.nome)] = min;
            }
          }
        }
        setTemposPorId(porId);
        setTemposPorNome(porNome);
      } catch {
        // Mantém fallback local
      }
    }

    void carregarTempos();
    return () => {
      ativo = false;
    };
  }, [lojaIdEfetivo]);

  useEffect(() => {
    setPrazoLocal(lerPreparoLocal(lojaIdEfetivo));
  }, [lojaIdEfetivo, pedidos]);

  useEffect(() => {
    atualizarCarrinho();
    window.addEventListener("carrinhoAtualizado", atualizarCarrinho);

    const cancelarPedidos = ouvirPedidosCliente((lista) => {
      setPedidos(lista);
    }, lojaIdEfetivo || undefined);

    return () => {
      window.removeEventListener("carrinhoAtualizado", atualizarCarrinho);
      cancelarPedidos();
    };
  }, [lojaIdEfetivo]);

  useEffect(() => {
    const possuiPrazo =
      prazoLocal !== null ||
      pedidos.some(
        (pedido) => resolverAlvoPreparo(pedido, prazoLocal) !== null,
      );

    if (!possuiPrazo) return;

    const id = window.setInterval(() => setAgoraMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [pedidos, prazoLocal]);

  useEffect(() => {
    const cache = configInicial ?? lerCacheCatalogo(lojaIdEfetivo);
    if (cache) setConfigCatalogo(cache);
    if (!lojaIdEfetivo) return;
    return ouvirConfigCatalogo(lojaIdEfetivo, setConfigCatalogo);
  }, [lojaIdEfetivo, configInicial]);

  useEffect(() => {
    let ativo = true;
    async function carregarConfigLoja() {
      const local = lerConfigLocalFallback();
      if (!lojaIdEfetivo) {
        if (ativo) {
          setConfigWhatsapp({
            nomeLoja: local.nomeLoja ?? "",
            whatsapp: local.whatsapp ?? "",
            receberPedidosWhatsapp: Boolean(local.receberPedidosWhatsapp),
          });
        }
        return;
      }

      try {
        const [perfilSnap, lojaSnap] = await Promise.all([
          getDoc(doc(db, "lojas", lojaIdEfetivo, "perfil", "geral")),
          getDoc(doc(db, "lojas", lojaIdEfetivo)),
        ]);
        if (!ativo) return;

        const perfilData = perfilSnap.exists() ? perfilSnap.data() : {};
        const lojaData = lojaSnap.exists() ? lojaSnap.data() : {};

        setConfigWhatsapp({
          nomeLoja:
            typeof perfilData.nomeLoja === "string"
              ? perfilData.nomeLoja
              : typeof lojaData.nome === "string"
                ? lojaData.nome
                : (local.nomeLoja ?? ""),
          whatsapp:
            typeof perfilData.whatsapp === "string"
              ? perfilData.whatsapp
              : typeof lojaData.whatsapp === "string"
                ? lojaData.whatsapp
                : (local.whatsapp ?? ""),
          receberPedidosWhatsapp:
            typeof perfilData.receberPedidosWhatsapp === "boolean"
              ? perfilData.receberPedidosWhatsapp
              : typeof lojaData.receberPedidosWhatsapp === "boolean"
                ? lojaData.receberPedidosWhatsapp
                : Boolean(local.receberPedidosWhatsapp),
        });
        return;
      } catch (error) {
        console.error(
          "Erro ao carregar configuração de WhatsApp da loja:",
          error,
        );
      }

      if (ativo) {
        setConfigWhatsapp({
          nomeLoja: local.nomeLoja ?? "",
          whatsapp: local.whatsapp ?? "",
          receberPedidosWhatsapp: Boolean(local.receberPedidosWhatsapp),
        });
      }
    }

    void carregarConfigLoja();
    return () => {
      ativo = false;
    };
  }, [lojaIdEfetivo]);

  function validarItensDaLoja(): string | null {
    if (itens.length === 0) return "Seu carrinho está vazio.";
    if (!lojaIdEfetivo) {
      return "Não foi possível identificar a loja para este pedido.";
    }
    if (itens.some((item) => item.lojaId && item.lojaId !== lojaIdEfetivo)) {
      return "Seu carrinho possui itens de outra loja. Limpe o carrinho e tente novamente.";
    }
    return null;
  }

  function montarMensagemWhatsapp(numeroPedido?: string | number): string {
    const linhas: string[] = [
      numeroPedido ? `*Pedido #${numeroPedido}*` : "*Pedido*",
      "",
    ];
    for (const item of itens) {
      const subtotal = Number(item.preco) * item.quantidade;
      linhas.push(
        `• ${item.quantidade}x ${item.nome} — ${formatarMoedaBRL(subtotal)}`,
      );
    }
    linhas.push("", `*Total: ${formatarMoedaBRL(total)}*`);
    return linhas.join("\n");
  }

  async function pedirNaLoja() {
    const erro = validarItensDaLoja();
    if (erro) {
      if (itens.length > 0) setMensagem(erro);
      return;
    }

    const idCliente = obterOuCriarClienteId();
    if (!idCliente) {
      setMensagem("Não foi possível criar sua identificação de pedido.");
      return;
    }

    try {
      setEnviando(true);
      setMensagem("Enviando pedido...");

      const minutos = tempoEstimadoMinutos;
      const agora = Date.now();
      const alvoMs = minutos > 0 ? agora + minutos * 60_000 : null;

      const resposta = await enviarPedido({
        lojaId: lojaIdEfetivo,
        clienteId: idCliente,
        cliente: clienteNome,
        itens: itens.map((item) => ({
          nome: item.nome,
          quantidade: item.quantidade,
        })),
        total,
        tempoPreparoMinutos: minutos > 0 ? minutos : null,
        preparoAteMs: alvoMs,
      });

      if (!resposta.numeroPedido) {
        throw new Error("Número do pedido ausente na resposta.");
      }

      if (minutos > 0 && alvoMs) {
        const novoPrazo: PrazoPreparo = {
          numeroPedido: resposta.numeroPedido,
          duracaoMinutos: minutos,
          alvoMs,
        };
        setAgoraMs(agora);
        setPrazoLocal(novoPrazo);
        salvarPreparoLocal(lojaIdEfetivo, novoPrazo);
      }

      limparCarrinho();
      setItens([]);
      setMensagem(`Pedido #${resposta.numeroPedido} enviado com sucesso!`);
    } catch (error) {
      console.error("Erro ao enviar pedido:", error);
      setMensagem(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar o pedido.",
      );
    } finally {
      setEnviando(false);
    }
  }

  async function pedirNoWhatsapp() {
    const erro = validarItensDaLoja();
    if (erro) {
      setMensagem(erro);
      return;
    }
    if (!whatsappDestino) {
      setMensagem(
        "Esta loja não está configurada para receber pedidos no WhatsApp.",
      );
      return;
    }
    const texto = montarMensagemWhatsapp();
    window.open(
      `https://wa.me/${whatsappDestino}?text=${encodeURIComponent(texto)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  function remover(id: string) {
    removerDoCarrinho(id);
    atualizarCarrinho();
  }

  function statusNormalizado(status: PedidoCliente["status"]): string {
    return String(status ?? "")
      .trim()
      .toLowerCase();
  }

  function textoStatus(status: PedidoCliente["status"]) {
    const s = statusNormalizado(status);
    if (s === "novo") return "Recebido";
    if (s === "em_preparo" || s === "preparando" || s === "preparo") {
      return "Em preparo";
    }
    if (s === "pronto") return "Pronto para retirada";
    return "Pago";
  }

  function corStatus(status: PedidoCliente["status"]) {
    const s = statusNormalizado(status);
    if (s === "pronto") return "bg-green-100 text-green-700";
    if (s === "em_preparo" || s === "preparando" || s === "preparo") {
      return "bg-amber-100 text-amber-700";
    }
    if (s === "pago") return "bg-blue-100 text-blue-700";
    return "bg-slate-100 text-slate-700";
  }

  const estilos = obterEstilosCatalogo(configCatalogo);
  const corDestaque =
    configCatalogo.corDestaque?.trim() ||
    CATALOGO_PADRAO.corDestaque ||
    "#2563eb";

  return (
    <main className="min-h-screen bg-[#f8f9fb] px-5 py-10">
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header>
          <h1 className="text-3xl font-semibold text-slate-950">
            Seu carrinho
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Confira seus produtos antes de finalizar.
          </p>
        </header>

        {mensagem && (
          <div
            style={{ backgroundColor: corDestaque }}
            className="rounded-2xl p-4 text-white"
          >
            {mensagem}
          </div>
        )}

        {pedidos.length > 0 && (
          <section className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-semibold">Pedidos recentes</h2>

            <div className="flex flex-col gap-3">
              {pedidos.map((pedido) => {
                const alvo = resolverAlvoPreparo(pedido, prazoLocal);
                const seg = alvo
                  ? segundosRestantes(alvo.alvoMs, agoraMs)
                  : null;
                const s = statusNormalizado(pedido.status);
                const mostrarContagem =
                  seg !== null &&
                  (s === "novo" ||
                    s === "em_preparo" ||
                    s === "preparando" ||
                    s === "preparo");

                return (
                  <article
                    key={pedido.id}
                    className="rounded-2xl bg-slate-50 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <strong>Pedido #{pedido.numeroPedido}</strong>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${corStatus(pedido.status)}`}
                      >
                        {textoStatus(pedido.status)}
                      </span>
                    </div>

                    {mostrarContagem && (
                      <div
                        role="status"
                        aria-live="polite"
                        className="mt-2 flex items-center justify-end text-sm"
                      >
                        {seg === 0 ? (
                          <span className="font-medium text-slate-700">
                            Seu pedido pode estar pronto
                          </span>
                        ) : (
                          <span className="font-mono font-semibold text-slate-900">
                            {formatarTempoPreparo(seg)}
                          </span>
                        )}
                      </div>
                    )}

                    <p className="mt-3 text-sm text-slate-600">
                      Total: {formatarMoedaBRL(pedido.total)}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {itens.length > 0 ? (
          <section className="flex flex-col gap-4">
            {itens.map((item) => {
              const tItem = tempoItem(item);
              return (
                <article
                  key={item.id}
                  className="flex items-center justify-between rounded-3xl bg-white p-5 shadow-sm"
                >
                  <div>
                    <h2 className="font-semibold">{item.nome}</h2>
                    <p>Quantidade: {item.quantidade}</p>
                    {tItem > 0 && (
                      <p className="mt-1 text-xs text-slate-500">
                        Tempo médio de preparo: {tItem} min
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => remover(item.id)}
                    className="text-red-600"
                  >
                    Remover
                  </button>
                </article>
              );
            })}

            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <strong className="text-2xl">{formatarMoedaBRL(total)}</strong>
                {tempoEstimadoMinutos > 0 && (
                  <span className="text-sm text-slate-500">
                    Preparo estimado: ~{tempoEstimadoMinutos} min
                  </span>
                )}
              </div>

              <div
                className={`mt-6 grid gap-3 ${
                  whatsappDestino ? "sm:grid-cols-2" : "sm:grid-cols-1"
                }`}
              >
                <button
                  onClick={pedirNaLoja}
                  disabled={enviando}
                  style={{
                    ...estilos.botaoAcao,
                    backgroundColor: "transparent",
                    borderColor: corDestaque,
                    color: corDestaque,
                  }}
                  className="rounded-2xl border px-5 py-4 transition hover:opacity-80 disabled:opacity-50"
                >
                  {enviando ? "Enviando..." : "Retirar na loja"}
                </button>

                {whatsappDestino && (
                  <button
                    type="button"
                    onClick={pedirNoWhatsapp}
                    disabled={!podeEnviarWhatsapp || enviando}
                    className="rounded-2xl bg-green-600 px-5 py-4 text-white transition hover:bg-green-700 disabled:opacity-50"
                  >
                    Continuar no WhatsApp
                  </button>
                )}
              </div>
            </div>
          </section>
        ) : (
          <section className="rounded-3xl bg-white p-10 text-center">
            <p className="text-slate-500">Seu carrinho está vazio.</p>
          </section>
        )}
      </section>
    </main>
  );
}
