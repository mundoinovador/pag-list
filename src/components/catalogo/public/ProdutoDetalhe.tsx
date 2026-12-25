import { useEffect, useRef, useState, type ReactNode } from "react";
import { doc, getDoc } from "firebase/firestore";

import { db } from "@lib/firebase";
import { adicionarAoCarrinho } from "@lib/carrinho";
import {
  CATALOGO_PADRAO,
  lerCacheCatalogo,
  obterEstilosCatalogo,
  ouvirConfigCatalogo,
  type CatalogoConfigData,
} from "@lib/catalogo";

interface Produto {
  id: string;
  nome: string;
  descricao: string;
  preco: string;
  imagem: string | null;
  tempoPreparoMinutos?: number | null;
}

interface Props {
  produto: Produto;
  loja: string;
  lojaId: string;
  configInicial?: CatalogoConfigData;
}

const PERFIL_UPDATED_EVENT = "perfilAtualizado";

function lerNomeLojaPreferencial(lojaFallback: string): string {
  if (typeof window === "undefined") return lojaFallback;

  try {
    const nomeLoja = window.localStorage.getItem("perfilNomeLoja")?.trim();
    if (nomeLoja) return nomeLoja;

    const nomeUsuario = window.localStorage.getItem("perfilNome")?.trim();
    if (nomeUsuario) return nomeUsuario;
  } catch {
    // Ignora falhas de acesso ao storage
  }

  return lojaFallback;
}

export default function ProdutoDetalhe({
  produto,
  loja,
  lojaId,
  configInicial,
}: Props): ReactNode {
  const [adicionado, setAdicionado] = useState(false);
  const [montado, setMontado] = useState(false);
  const [config, setConfig] = useState<CatalogoConfigData>(
    () => configInicial ?? { ...CATALOGO_PADRAO },
  );
  const [nomePerfil, setNomePerfil] = useState<string>(loja);
  const timerRef = useRef<number | null>(null);
  const configInicialRef = useRef(configInicial);
  configInicialRef.current = configInicial;

  useEffect(() => {
    setMontado(true);

    if (!lojaId) {
      if (configInicialRef.current) {
        setConfig(configInicialRef.current);
      }
      return;
    }

    const cache = lerCacheCatalogo(lojaId) ?? configInicialRef.current;
    if (cache) {
      setConfig(cache);
    }

    const cancelar = ouvirConfigCatalogo(lojaId, (novaConfig) => {
      setConfig(novaConfig);
    });

    return () => {
      cancelar();
    };
  }, [lojaId]);

  useEffect(() => {
    let ativo = true;

    async function buscarNomePerfilFirestore() {
      if (!lojaId) return;
      try {
        const snap = await getDoc(doc(db, "lojas", lojaId, "perfil", "geral"));
        if (!ativo || !snap.exists()) return;
        const data = snap.data();
        const nomeFirestore =
          typeof data.nomeLoja === "string" && data.nomeLoja.trim()
            ? data.nomeLoja.trim()
            : typeof data.nome === "string" && data.nome.trim()
              ? data.nome.trim()
              : "";
        if (nomeFirestore) {
          setNomePerfil(nomeFirestore);
        }
      } catch {
        // Mantém fallback local/prop
      }
    }

    const sincronizar = () => {
      setNomePerfil(lerNomeLojaPreferencial(loja));
      void buscarNomePerfilFirestore();
    };

    sincronizar();

    window.addEventListener(PERFIL_UPDATED_EVENT, sincronizar);
    window.addEventListener("storage", sincronizar);

    return () => {
      ativo = false;
      window.removeEventListener(PERFIL_UPDATED_EVENT, sincronizar);
      window.removeEventListener("storage", sincronizar);

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [loja, lojaId]);

  function adicionar() {
    adicionarAoCarrinho(
      {
        id: produto.id,
        nome: produto.nome,
        preco: produto.preco,
        imagem: produto.imagem,
        tempoPreparoMinutos: produto.tempoPreparoMinutos ?? null,
      },
      lojaId,
    );

    window.dispatchEvent(new Event("carrinhoAtualizado"));
    window.dispatchEvent(new Event("produtoAdicionado"));

    setAdicionado(true);

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      setAdicionado(false);
      timerRef.current = null;
    }, 2000);
  }

  const configAtiva = montado ? config : (configInicial ?? CATALOGO_PADRAO);
  const estilos = obterEstilosCatalogo(configAtiva);
  const corDestaque =
    configAtiva.corDestaque?.trim() || CATALOGO_PADRAO.corDestaque || "#2563eb";

  const nomeExibido = montado
    ? configAtiva.tituloTopo.trim() || nomePerfil || loja
    : configInicial?.tituloTopo?.trim() || loja;

  const hrefCarrinho = lojaId
    ? `/catalogo/${encodeURIComponent(lojaId)}/carrinho`
    : "#";

  return (
    <main
      className="
        min-h-screen
        bg-[#fafafa]
        px-5
        py-10
        sm:px-8
      "
    >
      <div
        className="
          mx-auto
          grid
          max-w-6xl
          gap-10
          rounded-3xl
          bg-white
          p-6
          shadow-[0_20px_50px_rgba(0,0,0,0.06)]
          md:grid-cols-2
          md:p-10
        "
      >
        <div
          className="
            overflow-hidden
            rounded-3xl
            bg-slate-100
          "
        >
          {produto.imagem ? (
            <img
              src={produto.imagem}
              alt={produto.nome}
              className="
                h-full
                min-h-80
                w-full
                object-cover
              "
            />
          ) : (
            <div
              className="
                flex
                min-h-80
                items-center
                justify-center
                text-slate-400
              "
            >
              Sem imagem
            </div>
          )}
        </div>

        <section
          className="
            flex
            flex-col
            justify-center
          "
        >
          <span
            style={{ color: corDestaque }}
            className="
              mb-4
              text-sm
              font-medium
            "
          >
            {nomeExibido}
          </span>

          <h1
            className="
              text-4xl
              font-semibold
              tracking-tight
              text-slate-950
            "
          >
            {produto.nome}
          </h1>

          {configAtiva.mostrarDescricao && produto.descricao ? (
            <p
              className="
                mt-6
                text-base
                leading-relaxed
                text-slate-500
              "
            >
              {produto.descricao}
            </p>
          ) : null}

          <strong
            className="
              mt-8
              text-3xl
              font-semibold
              text-slate-950
            "
          >
            {Number(produto.preco).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </strong>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={adicionar}
              style={{
                ...estilos.botaoAcao,
                backgroundColor: corDestaque,
                color: "#ffffff",
              }}
              className="
                flex-1
                cursor-pointer
                rounded-2xl
                px-6
                py-4
                text-sm
                font-medium
                transition
                hover:opacity-90
                active:scale-95
              "
            >
              {adicionado
                ? "Adicionado ao carrinho ✓"
                : "Adicionar ao carrinho"}
            </button>

            {configAtiva.mostrarCarrinho && (
              <a
                href={hrefCarrinho}
                style={{
                  borderColor: corDestaque,
                  color: corDestaque,
                }}
                className="
                  rounded-2xl
                  border
                  px-6
                  py-4
                  text-sm
                  font-medium
                  transition
                  hover:opacity-80
                "
              >
                Ver carrinho
              </a>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
