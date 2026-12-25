import { useEffect, useMemo, useRef, useState } from "react";
import { collection, doc, onSnapshot } from "firebase/firestore";

import { quantidadeCarrinho } from "@lib/carrinho";
import {
  CATALOGO_PADRAO,
  lerCacheCatalogo,
  obterClassesGridCatalogo,
  obterEstilosCatalogo,
  ouvirConfigCatalogo,
  type CatalogoConfigData,
} from "@lib/catalogo";
import { db } from "@lib/firebase";
import CategoriaCard from "./CategoriaCard";
import type { ProdutoType } from "@type/produtoType";
import CatalogoHeader from "./CatalogoHeader";

export interface DiaHorarioAtendimento {
  ativo: boolean;
  abertura: string; // "HH:MM"
  fechamento: string; // "HH:MM"
}

export type HorarioAtendimentoConfig = Partial<
  Record<0 | 1 | 2 | 3 | 4 | 5 | 6, DiaHorarioAtendimento>
>;

interface HorarioPerfilDia {
  aberto?: boolean;
  abre?: string;
  fecha?: string;
}

interface Props {
  loja: string;
  lojaId: string;
  produtos: ProdutoType[];
  configInicial?: CatalogoConfigData;
  horarioAtendimento?: HorarioAtendimentoConfig;
  bloquearComprasForaHorario?: boolean;
}

const DIAS_SEMANA = [
  "domingo",
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
] as const;

const MAPA_PERFIL_PARA_INDICE: Record<string, 0 | 1 | 2 | 3 | 4 | 5 | 6> = {
  dom: 0,
  domingo: 0,
  "0": 0,
  seg: 1,
  segunda: 1,
  "1": 1,
  ter: 2,
  terca: 2,
  terça: 2,
  "2": 2,
  qua: 3,
  quarta: 3,
  "3": 3,
  qui: 4,
  quinta: 4,
  "4": 4,
  sex: 5,
  sexta: 5,
  "5": 5,
  sab: 6,
  sabado: 6,
  sábado: 6,
  "6": 6,
};

function minutosDesdeMeiaNoite(hora: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hora.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function normalizarHoraPerfil(hora: unknown, fallback: string): string {
  if (typeof hora !== "string") return fallback;
  const limpo = hora.trim();
  return minutosDesdeMeiaNoite(limpo) !== null ? limpo : fallback;
}

function converterHorariosPerfil(
  data?: Record<string, unknown> | null,
): HorarioAtendimentoConfig | undefined {
  if (!data) return undefined;

  const fonte =
    data.horarios && typeof data.horarios === "object"
      ? (data.horarios as Record<string, unknown>)
      : data;

  const resultado: HorarioAtendimentoConfig = {};
  let encontrouDia = false;

  for (const [chaveBruta, valor] of Object.entries(fonte)) {
    const chave = chaveBruta.trim().toLowerCase();
    const indice = MAPA_PERFIL_PARA_INDICE[chave];
    if (indice === undefined || !valor || typeof valor !== "object") continue;

    const dia = valor as HorarioPerfilDia;
    encontrouDia = true;
    resultado[indice] = {
      ativo: Boolean(dia.aberto),
      abertura: normalizarHoraPerfil(dia.abre, "08:00"),
      fechamento: normalizarHoraPerfil(dia.fecha, "18:00"),
    };
  }

  return encontrouDia ? resultado : undefined;
}

function temAlgumDiaAtivo(horario?: HorarioAtendimentoConfig): boolean {
  if (!horario) return false;
  return Object.values(horario).some((dia) => Boolean(dia?.ativo));
}

function avaliarStatusLoja(
  agora: Date,
  horario?: HorarioAtendimentoConfig,
): { aberta: boolean; resumo: string } {
  if (!temAlgumDiaAtivo(horario)) {
    return { aberta: true, resumo: "" };
  }

  const diaAtual = agora.getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  const minutosAgora = agora.getHours() * 60 + agora.getMinutes();

  // Verifica se o dia anterior teve turno que atravessa meia-noite (ex.: 18:00 -> 02:00)
  const diaAnterior = ((diaAtual + 6) % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  const cfgAnterior = horario?.[diaAnterior];
  if (cfgAnterior?.ativo) {
    const iniAnt = minutosDesdeMeiaNoite(cfgAnterior.abertura);
    const fimAnt = minutosDesdeMeiaNoite(cfgAnterior.fechamento);
    if (iniAnt !== null && fimAnt !== null && fimAnt < iniAnt) {
      if (minutosAgora < fimAnt) {
        return {
          aberta: true,
          resumo: `Aberta até ${cfgAnterior.fechamento}`,
        };
      }
    }
  }

  const cfgHoje = horario?.[diaAtual];
  if (cfgHoje?.ativo) {
    const ini = minutosDesdeMeiaNoite(cfgHoje.abertura);
    const fim = minutosDesdeMeiaNoite(cfgHoje.fechamento);
    if (ini !== null && fim !== null) {
      const dentroDoTurno =
        fim >= ini
          ? minutosAgora >= ini && minutosAgora < fim
          : minutosAgora >= ini;

      if (dentroDoTurno) {
        return {
          aberta: true,
          resumo: `Aberta até ${cfgHoje.fechamento}`,
        };
      }

      if (minutosAgora < ini) {
        return {
          aberta: false,
          resumo: `Abre hoje às ${cfgHoje.abertura}`,
        };
      }
    }
  }

  for (let offset = 1; offset <= 7; offset++) {
    const proximoDia = ((diaAtual + offset) % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
    const cfgProx = horario?.[proximoDia];
    if (cfgProx?.ativo && minutosDesdeMeiaNoite(cfgProx.abertura) !== null) {
      const labelDia = offset === 1 ? "amanhã" : DIAS_SEMANA[proximoDia];
      return {
        aberta: false,
        resumo: `Abre ${labelDia} às ${cfgProx.abertura}`,
      };
    }
  }

  return {
    aberta: true,
    resumo: "",
  };
}

function normalizarPrecoTexto(valor: unknown): string {
  if (typeof valor === "number") {
    return Number.isFinite(valor) && valor >= 0 ? valor.toFixed(2) : "0.00";
  }
  if (typeof valor === "string") {
    const limpo = valor
      .trim()
      .replace(/^R\$\s*/i, "")
      .replace(",", ".");
    const num = Number(limpo);
    return Number.isFinite(num) && num >= 0 ? num.toFixed(2) : "0.00";
  }
  return "0.00";
}

export default function CatalogoProdutos({
  loja,
  lojaId,
  produtos,
  configInicial,
  horarioAtendimento,
  bloquearComprasForaHorario = true,
}: Props) {
  const [quantidade, setQuantidade] = useState(0);
  const [mostrarAviso, setMostrarAviso] = useState(false);
  const [montado, setMontado] = useState(false);
  const [agora, setAgora] = useState<Date | null>(null);
  const [produtosLista, setProdutosLista] = useState<ProdutoType[]>(produtos);
  const [horarioPerfil, setHorarioPerfil] = useState<
    HorarioAtendimentoConfig | undefined
  >(undefined);
  const [config, setConfig] = useState<CatalogoConfigData>(
    () => configInicial ?? { ...CATALOGO_PADRAO },
  );
  const timerAvisoRef = useRef<number | null>(null);
  const configInicialRef = useRef(configInicial);
  configInicialRef.current = configInicial;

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

  const hrefCarrinho = lojaIdEfetivo
    ? `/catalogo/${encodeURIComponent(lojaIdEfetivo)}/carrinho`
    : "#";

  useEffect(() => {
    setProdutosLista(produtos);
  }, [produtos]);

  useEffect(() => {
    if (configInicial) {
      setConfig(configInicial);
    }
  }, [configInicial]);

  useEffect(() => {
    setMontado(true);
    setAgora(new Date());

    const intervalo = window.setInterval(() => {
      setAgora(new Date());
    }, 60_000);

    return () => {
      window.clearInterval(intervalo);
    };
  }, []);

  useEffect(() => {
    function atualizarCarrinho() {
      if (typeof window === "undefined") {
        return;
      }

      setQuantidade(quantidadeCarrinho());
    }

    atualizarCarrinho();
    window.addEventListener("carrinhoAtualizado", atualizarCarrinho);

    return () => {
      window.removeEventListener("carrinhoAtualizado", atualizarCarrinho);
    };
  }, []);

  useEffect(() => {
    function mostrarProdutoAdicionado() {
      setMostrarAviso(true);

      if (timerAvisoRef.current !== null) {
        window.clearTimeout(timerAvisoRef.current);
      }

      timerAvisoRef.current = window.setTimeout(() => {
        setMostrarAviso(false);
        timerAvisoRef.current = null;
      }, 3500);
    }

    window.addEventListener("produtoAdicionado", mostrarProdutoAdicionado);

    return () => {
      window.removeEventListener("produtoAdicionado", mostrarProdutoAdicionado);

      if (timerAvisoRef.current !== null) {
        window.clearTimeout(timerAvisoRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!lojaIdEfetivo) {
      if (configInicialRef.current) {
        setConfig(configInicialRef.current);
      }
      setHorarioPerfil(undefined);
      return;
    }

    const cache = lerCacheCatalogo(lojaIdEfetivo) ?? configInicialRef.current;
    if (cache) {
      setConfig(cache);
    }

    const cancelarConfig = ouvirConfigCatalogo(
      lojaIdEfetivo,
      (novaConfig) => {
        setConfig(novaConfig);
      },
      (erro) => {
        console.error("Erro ao ouvir config do catálogo:", erro);
      },
    );

    const refPerfil = doc(db, "lojas", lojaIdEfetivo, "perfil", "geral");
    const cancelarPerfil = onSnapshot(
      refPerfil,
      (snap) => {
        if (!snap.exists()) {
          setHorarioPerfil(undefined);
          return;
        }
        setHorarioPerfil(
          converterHorariosPerfil(snap.data() as Record<string, unknown>),
        );
      },
      (erro) => {
        console.error("Erro ao ouvir horário do perfil:", erro);
      },
    );

    const refProdutos = collection(db, "lojas", lojaIdEfetivo, "produtos");
    const cancelarProdutos = onSnapshot(
      refProdutos,
      (snap) => {
        const itens: ProdutoType[] = snap.docs
          .map((docSnap) => {
            const data = docSnap.data();
            return {
              id: docSnap.id,
              nome: String(data.nome ?? ""),
              preco: normalizarPrecoTexto(data.preco),
              descricao: String(data.descricao ?? ""),
              imagem: typeof data.imagem === "string" ? data.imagem : null,
              tempoPreparoMinutos:
                typeof data.tempoPreparoMinutos === "number" &&
                data.tempoPreparoMinutos > 0
                  ? Math.round(data.tempoPreparoMinutos)
                  : null,
              oculto: Boolean(data.oculto),
            };
          })
          .filter((item) => !item.oculto);

        setProdutosLista(itens);
      },
      (erro) => {
        console.error("Erro ao ouvir produtos públicos:", erro);
      },
    );

    return () => {
      cancelarConfig();
      cancelarPerfil();
      cancelarProdutos();
    };
  }, [lojaIdEfetivo]);

  const horarioEfetivo =
    horarioAtendimento ?? horarioPerfil ?? config.horarioAtendimento;
  const horarioAtivoConfigurado = temAlgumDiaAtivo(horarioEfetivo);

  const statusLoja = useMemo(() => {
    if (!montado || !agora) {
      return { aberta: true, resumo: "" };
    }
    if (config.fechadoManualmente) {
      return {
        aberta: false,
        resumo: "Fechada temporariamente pela loja",
      };
    }
    if (!horarioAtivoConfigurado) {
      return { aberta: true, resumo: "" };
    }
    return avaliarStatusLoja(agora, horarioEfetivo);
  }, [
    montado,
    agora,
    config.fechadoManualmente,
    horarioAtivoConfigurado,
    horarioEfetivo,
  ]);

  const lojaFechada =
    montado &&
    (config.fechadoManualmente || horarioAtivoConfigurado) &&
    !statusLoja.aberta;
  const estilos = obterEstilosCatalogo(config);
  const corDestaque =
    config.corDestaque?.trim() || CATALOGO_PADRAO.corDestaque || "#2563eb";
  const classesGrid = obterClassesGridCatalogo(config.colunasDesktop);

  return (
    <main
      className="
        min-h-screen
        bg-[#f8f9fb]
        px-5
        pb-16
      "
    >
      <CatalogoHeader
        lojaId={lojaIdEfetivo}
        quantidade={quantidade}
        loja={config.tituloTopo.trim() || loja}
        config={config}
      />

      <div
        className={`
          fixed
          bottom-6
          left-1/2
          z-50
          flex
          w-[calc(100%-40px)]
          max-w-md
          -translate-x-1/2
          items-center
          justify-between
          gap-4
          rounded-3xl
          bg-slate-950
          px-5
          py-4
          text-white
          shadow-[0_20px_60px_rgba(0,0,0,0.25)]
          transition-all
          duration-500

          ${
            mostrarAviso && !lojaFechada
              ? "translate-y-0 opacity-100 scale-100"
              : "pointer-events-none translate-y-10 opacity-0 scale-95"
          }
        `}
      >
        <div>
          <p className="text-sm font-semibold">Produto adicionado</p>
          <span className="text-xs text-slate-300">
            {quantidade} item(ns) no carrinho
          </span>
        </div>

        <a
          href={hrefCarrinho}
          className="
            rounded-xl
            bg-white
            px-4
            py-2
            text-sm
            font-medium
            text-slate-950
            transition
            hover:bg-slate-100
          "
        >
          Abrir carrinho
        </a>
      </div>

      <div className="mx-auto max-w-7xl">
        {lojaFechada && (
          <section
            role="status"
            aria-live="polite"
            className="
              mb-8
              flex
              flex-col
              gap-4
              rounded-3xl
              border
              border-slate-200
              bg-white
              p-6
              shadow-[0_12px_35px_rgba(15,23,42,0.06)]
              sm:flex-row
              sm:items-center
              sm:justify-between
              sm:p-8
            "
          >
            <div className="flex items-start gap-4">
              <span
                style={{ backgroundColor: corDestaque }}
                className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                aria-hidden="true"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Loja fechada
                  </span>
                  {statusLoja.resumo && (
                    <span className="text-sm font-medium text-slate-600">
                      {statusLoja.resumo}
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
                  Estamos fora do horário de atendimento
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {bloquearComprasForaHorario
                    ? "Você pode navegar pelo cardápio, mas os pedidos voltam a ser aceitos quando reabrirmos."
                    : "Pedidos enviados agora serão processados no próximo expediente."}
                </p>
              </div>
            </div>

            {quantidade > 0 && (
              <a
                href={hrefCarrinho}
                style={{
                  borderColor: corDestaque,
                  color: corDestaque,
                }}
                className="
                  shrink-0
                  rounded-2xl
                  border
                  px-5
                  py-3
                  text-center
                  text-sm
                  font-medium
                  transition
                  hover:opacity-80
                "
              >
                Ver carrinho ({quantidade})
              </a>
            )}
          </section>
        )}

        {config.exibirBanner && (
          <section
            style={estilos.banner}
            className="
              mb-12
              rounded-3xl
              p-8
              sm:p-12
            "
          >
            <h2
              className="
                max-w-xl
                text-3xl
                font-semibold
                tracking-tight
                sm:text-5xl
              "
            >
              {config.bannerTitulo || CATALOGO_PADRAO.bannerTitulo}
            </h2>

            <p className="mt-4 max-w-lg opacity-90">{config.bannerSubtitulo}</p>
          </section>
        )}

        <div className="relative">
          <section
            id="produtos"
            aria-disabled={lojaFechada && bloquearComprasForaHorario}
            className={`
              ${classesGrid}
              ${
                lojaFechada && bloquearComprasForaHorario
                  ? "pointer-events-none select-none opacity-55 grayscale-[25%] transition duration-300"
                  : "transition duration-300"
              }
            `}
          >
            {produtosLista.map((produto) => (
              <CategoriaCard
                key={produto.id}
                produto={produto}
                lojaId={lojaIdEfetivo}
                config={config}
              />
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
