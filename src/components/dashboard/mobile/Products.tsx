import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged } from "firebase/auth";
import { collection, onSnapshot, type DocumentData } from "firebase/firestore";
import { auth, db } from "@lib/firebase";
import {
  alternarOcultoProduto,
  EVENTO_PRODUTOS_ATUALIZADOS,
  listarProdutos,
  normalizarPrecoProduto,
  type Produto,
} from "@lib/products";
import EditarProdutoDialog from "../EditarProdutoDialog";

interface ProdutosProps {
  atualizar?: number;
}

function lerLojaId(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return window.localStorage.getItem("lojaId")?.trim() || undefined;
}

function mapearProdutoSnapshot(id: string, data: DocumentData): Produto {
  let precoFormatado = "0.00";
  try {
    precoFormatado = normalizarPrecoProduto(data.preco);
  } catch {
    precoFormatado = "0.00";
  }

  return {
    id,
    nome: String(data.nome ?? ""),
    preco: precoFormatado,
    descricao: String(data.descricao ?? ""),
    imagem: typeof data.imagem === "string" ? data.imagem : null,
    tempoPreparoMinutos:
      typeof data.tempoPreparoMinutos === "number" &&
      data.tempoPreparoMinutos > 0
        ? Math.round(data.tempoPreparoMinutos)
        : null,
    oculto: Boolean(data.oculto),
  };
}

export default function Produtos({ atualizar = 0 }: ProdutosProps): ReactNode {
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [produtoSelecionado, setProdutoSelecionado] = useState<Produto | null>(
    null,
  );
  const [dialogAberto, setDialogAberto] = useState(false);

  const reqSeqRef = useRef(0);
  const autenticadoRef = useRef(false);

  const carregarProdutos = useCallback(
    async (
      temUsuario = autenticadoRef.current,
      exibirLoading = true,
    ): Promise<void> => {
      const seq = ++reqSeqRef.current;

      if (!temUsuario) {
        setProdutos([]);
        setErro(null);
        setCarregando(false);
        return;
      }

      const lojaId = lerLojaId() ?? auth.currentUser?.uid;
      if (!lojaId) {
        setProdutos([]);
        setErro("Loja não identificada.");
        setCarregando(false);
        return;
      }

      try {
        if (exibirLoading) setCarregando(true);
        setErro(null);
        const resultado = await listarProdutos(lojaId);
        if (seq !== reqSeqRef.current) return;
        setProdutos(resultado);
      } catch (error) {
        if (seq !== reqSeqRef.current) return;
        console.error("Erro ao carregar produtos:", error);
        setErro("Não foi possível carregar os produtos.");
      } finally {
        if (seq === reqSeqRef.current) {
          setCarregando(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    let cancelarSnapshot: (() => void) | undefined;

    const pararSnapshot = () => {
      cancelarSnapshot?.();
      cancelarSnapshot = undefined;
    };

    const iniciarSnapshot = (lojaId: string) => {
      pararSnapshot();
      const ref = collection(db, "lojas", lojaId, "produtos");

      cancelarSnapshot = onSnapshot(
        ref,
        (snap) => {
          reqSeqRef.current += 1;
          setErro(null);
          setProdutos(
            snap.docs.map((d) => mapearProdutoSnapshot(d.id, d.data())),
          );
          setCarregando(false);
        },
        (error) => {
          console.error("Erro no listener de produtos:", error);
          void carregarProdutos(true, false);
        },
      );
    };

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      const logado = Boolean(user);
      autenticadoRef.current = logado;

      if (!logado) {
        pararSnapshot();
        reqSeqRef.current += 1;
        setProdutos([]);
        setErro(null);
        setCarregando(false);
        return;
      }

      const lojaId = lerLojaId() ?? user?.uid;
      if (!lojaId) {
        void carregarProdutos(true, true);
        return;
      }

      setCarregando(true);
      iniciarSnapshot(lojaId);
    });

    const onProdutosAtualizados = () => {
      if (!autenticadoRef.current) return;
      const lojaId = lerLojaId() ?? auth.currentUser?.uid;
      if (lojaId) iniciarSnapshot(lojaId);
      void carregarProdutos(true, false);
    };

    const onVisibilidade = () => {
      if (document.visibilityState === "visible" && autenticadoRef.current) {
        void carregarProdutos(true, false);
      }
    };

    window.addEventListener(EVENTO_PRODUTOS_ATUALIZADOS, onProdutosAtualizados);
    window.addEventListener("pageshow", onProdutosAtualizados);
    document.addEventListener("visibilitychange", onVisibilidade);

    return () => {
      pararSnapshot();
      reqSeqRef.current += 1;
      unsubscribeAuth();
      window.removeEventListener(
        EVENTO_PRODUTOS_ATUALIZADOS,
        onProdutosAtualizados,
      );
      window.removeEventListener("pageshow", onProdutosAtualizados);
      document.removeEventListener("visibilitychange", onVisibilidade);
    };
  }, [carregarProdutos]);

  useEffect(() => {
    if (atualizar > 0) {
      void carregarProdutos(undefined, false);
    }
  }, [atualizar, carregarProdutos]);

  async function handleAlternarOculto(
    event: React.MouseEvent<HTMLButtonElement>,
    produto: Produto,
  ): Promise<void> {
    event.stopPropagation();
    const proximoEstado = !produto.oculto;
    const lojaId = lerLojaId();

    try {
      await alternarOcultoProduto(produto.id, proximoEstado, lojaId);
      setProdutos((prev) =>
        prev.map((item) =>
          item.id === produto.id ? { ...item, oculto: proximoEstado } : item,
        ),
      );
    } catch (error) {
      console.error("Erro ao alterar visibilidade:", error);
    }
  }

  function handleEditar(produto: Produto): void {
    if (window.innerWidth <= 601) {
      window.location.href = `/dashboard/editar-produto?id=${produto.id}`;
      return;
    }

    setProdutoSelecionado(produto);
    setDialogAberto(true);
  }

  return (
    <section className="card flex flex-col w-full h-screen bg-white md:border md:border-[#cbced3] rounded-2xl p-5 max-[600px]:p-3.75">
      <div className="card-header flex flex-col mb-4">
        <h2 className="text-lg font-semibold mb-2.5">Produtos</h2>
        <span className="counter w-fit rounded-full bg-slate-100 text-slate-500 text-xs px-2.5 py-1.25">
          {produtos.length} itens
        </span>
      </div>

      <div className="list flex flex-col gap-3 w-full overflow-y-auto">
        {carregando && (
          <div className="order flex justify-between items-center gap-4 border border-[#cbced3] rounded-xl p-3.5 w-full">
            <strong>Carregando produtos...</strong>
          </div>
        )}

        {!carregando && erro && (
          <div className="order flex justify-between items-center gap-4 border border-red-200 bg-red-50/40 rounded-xl p-3.5 w-full">
            <strong className="text-red-700">{erro}</strong>
          </div>
        )}

        {!carregando && !erro && produtos.length === 0 && (
          <div className="order flex justify-between items-center gap-4 border border-[#cbced3] rounded-xl p-3.5 w-full max-[380px]:flex-col max-[380px]:items-start">
            <div className="desc-order flex flex-col gap-[0.4rem] min-w-0 overflow-hidden">
              <strong>Nenhum produto cadastrado</strong>
              <small>Adicione um produto para começar.</small>
            </div>
          </div>
        )}

        {!carregando &&
          !erro &&
          produtos.map((produto) => (
            <div
              key={produto.id}
              onClick={() => handleEditar(produto)}
              className={`
                order
                flex
                justify-between
                items-center
                gap-4
                border
                border-[#cbced3]
                rounded-xl
                p-3.5
                w-full
                cursor-pointer
                hover:bg-slate-50
                transition-colors
                ${produto.oculto ? "opacity-60" : ""}
              `}
            >
              <div className="desc-order flex flex-col gap-[0.4rem] min-w-0 overflow-hidden">
                <strong>{produto.nome}</strong>
                <small>
                  {Number(produto.preco).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  })}
                </small>
              </div>

              <button
                type="button"
                onClick={(event) => void handleAlternarOculto(event, produto)}
                className="shrink-0 rounded-lg border border-[#cbced3] px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 transition-colors"
              >
                {produto.oculto ? "Mostrar" : "Ocultar"}
              </button>
            </div>
          ))}
      </div>

      <EditarProdutoDialog
        produto={produtoSelecionado}
        aberto={dialogAberto}
        fechar={() => {
          setDialogAberto(false);
          setProdutoSelecionado(null);
        }}
        atualizarLista={() => void carregarProdutos(undefined, false)}
      />
    </section>
  );
}
