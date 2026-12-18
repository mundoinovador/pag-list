import { useEffect, useMemo, useState } from "react";
import { doc, getDoc } from "firebase/firestore";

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

interface ItemCarrinho {
  id: string;
  nome: string;
  preco: string;
  imagem: string | null;
  quantidade: number;
  lojaId?: string;
}

interface ConfigWhatsappLoja {
  nomeLoja: string;
  whatsapp: string;
  receberPedidosWhatsapp: boolean;
}

interface Props {
  lojaId: string;
  configInicial?: CatalogoConfigData;
}

const REGEX_WHATSAPP_BR = /^(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?\d{4,5}-?\d{4}$/;

function normalizarWhatsappE164BR(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || !REGEX_WHATSAPP_BR.test(trimmed)) {
    return null;
  }

  let digitos = trimmed.replace(/\D/g, "");
  if (digitos.startsWith("55") && digitos.length >= 12) {
    digitos = digitos.slice(2);
  }

  if (digitos.length !== 10 && digitos.length !== 11) {
    return null;
  }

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

export default function Carrinho({ lojaId, configInicial }: Props) {
  const [itens, setItens] = useState<ItemCarrinho[]>([]);
  const [pedidos, setPedidos] = useState<PedidoCliente[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [clienteId, setClienteId] = useState("");
  const [clienteNome, setClienteNome] = useState("Cliente anônimo");
  const [configCatalogo, setConfigCatalogo] = useState<CatalogoConfigData>(
    () => configInicial ?? lerCacheCatalogo(lojaId) ?? { ...CATALOGO_PADRAO },
  );
  const [configWhatsapp, setConfigWhatsapp] = useState<ConfigWhatsappLoja>({
    nomeLoja: "",
    whatsapp: "",
    receberPedidosWhatsapp: false,
  });

  function atualizarCarrinho() {
    setItens(obterCarrinho());
  }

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

  function validarItensDaLoja(): string | null {
    if (itens.length === 0) {
      return "Seu carrinho está vazio.";
    }

    if (!lojaId) {
      return "Não foi possível identificar a loja para este pedido.";
    }

    const lojaInconsistente = itens.some(
      (item) => item.lojaId && item.lojaId !== lojaId,
    );

    if (lojaInconsistente) {
      return "Seu carrinho possui itens de outra loja. Limpe o carrinho e tente novamente.";
    }

    return null;
  }

  function montarMensagemWhatsapp(
    idCliente: string,
    numeroPedido?: string | number,
  ): string {
    const linhas: string[] = [];

    if (numeroPedido) {
      linhas.push(`*Pedido #${numeroPedido}*`);
    } else {
      linhas.push("*Novo pedido*");
    }

    if (configWhatsapp.nomeLoja.trim()) {
      linhas.push(`Loja: ${configWhatsapp.nomeLoja.trim()}`);
    }

    linhas.push("", "*Itens:*");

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
    const erroValidacao = validarItensDaLoja();
    if (erroValidacao) {
      if (itens.length > 0) setMensagem(erroValidacao);
      return;
    }

    const idCliente = obterOuCriarClienteId();
    if (!idCliente) {
      setMensagem("Não foi possível criar sua identificação de pedido.");
      return;
    }

    setClienteId(idCliente);

    try {
      setEnviando(true);
      setMensagem("Enviando pedido...");

      const resposta = await enviarPedido({
        lojaId,
        clienteId: idCliente,
        cliente: clienteNome,
        itens: itens.map((item) => ({
          nome: item.nome,
          quantidade: item.quantidade,
        })),
        total,
      });

      if (!resposta.numeroPedido) {
        throw new Error("Número do pedido ausente na resposta.");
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
    const erroValidacao = validarItensDaLoja();
    if (erroValidacao) {
      setMensagem(erroValidacao);
      return;
    }

    if (!whatsappDestino) {
      setMensagem(
        "Esta loja não está configurada para receber pedidos no WhatsApp.",
      );
      return;
    }

    const idCliente = obterOuCriarClienteId() || clienteId;
    const texto = montarMensagemWhatsapp(idCliente);
    const url = `https://wa.me/${whatsappDestino}?text=${encodeURIComponent(texto)}`;

    window.open(url, "_blank", "noopener,noreferrer");
  }

  useEffect(() => {
    atualizarCarrinho();
    window.addEventListener("carrinhoAtualizado", atualizarCarrinho);

    const cancelarPedidos = ouvirPedidosCliente((lista) => {
      setPedidos(lista.filter((pedido) => pedido.status !== "pago"));
    });

    const idCliente = obterOuCriarClienteId();
    setClienteId(idCliente);
    setClienteNome("Cliente anônimo");

    return () => {
      window.removeEventListener("carrinhoAtualizado", atualizarCarrinho);
      cancelarPedidos();
    };
  }, []);

  useEffect(() => {
    const cache = configInicial ?? lerCacheCatalogo(lojaId);
    if (cache) {
      setConfigCatalogo(cache);
    }

    const cancelar = ouvirConfigCatalogo(lojaId, (novaConfig) => {
      setConfigCatalogo(novaConfig);
    });

    return () => {
      cancelar();
    };
  }, [lojaId, configInicial]);

  useEffect(() => {
    let ativo = true;

    async function carregarConfigLoja() {
      const local = lerConfigLocalFallback();

      if (!lojaId) {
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
        const snap = await getDoc(doc(db, "lojas", lojaId));
        if (!ativo) return;

        if (snap.exists()) {
          const data = snap.data();
          setConfigWhatsapp({
            nomeLoja:
              typeof data.nome === "string"
                ? data.nome
                : (local.nomeLoja ?? ""),
            whatsapp:
              typeof data.whatsapp === "string"
                ? data.whatsapp
                : (local.whatsapp ?? ""),
            receberPedidosWhatsapp:
              typeof data.receberPedidosWhatsapp === "boolean"
                ? data.receberPedidosWhatsapp
                : Boolean(local.receberPedidosWhatsapp),
          });
          return;
        }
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
  }, [lojaId]);

  function remover(id: string) {
    removerDoCarrinho(id);
    atualizarCarrinho();
  }

  function textoStatus(status: PedidoCliente["status"]) {
    if (status === "novo") return "Recebido";
    if (status === "pronto") return "Pronto para retirada";
    return "Pago";
  }

  function corStatus(status: PedidoCliente["status"]) {
    if (status === "pronto") return "bg-green-100 text-green-700";
    if (status === "pago") return "bg-blue-100 text-blue-700";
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
              {pedidos.map((pedido) => (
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
                  <p className="mt-3 text-sm text-slate-600">
                    Total: {formatarMoedaBRL(pedido.total)}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        {itens.length > 0 ? (
          <section className="flex flex-col gap-4">
            {itens.map((item) => (
              <article
                key={item.id}
                className="flex items-center justify-between rounded-3xl bg-white p-5 shadow-sm"
              >
                <div>
                  <h2 className="font-semibold">{item.nome}</h2>
                  <p>Quantidade: {item.quantidade}</p>
                </div>

                <button
                  onClick={() => remover(item.id)}
                  className="text-red-600"
                >
                  Remover
                </button>
              </article>
            ))}

            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <strong className="text-2xl">{formatarMoedaBRL(total)}</strong>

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
