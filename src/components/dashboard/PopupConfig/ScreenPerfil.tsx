import { useEffect, useMemo, useState, type ReactNode } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@lib/firebase";
import {
  buscarPerfilUsuario,
  carregarPerfilLocalStorage,
  DIAS_SEMANA,
  PERFIL_INICIAL,
  REGEX_DOIS_NOMES,
  REGEX_WHATSAPP_BR,
  salvarPerfilLocalStorage,
  salvarPerfilUsuario,
  type DiaSemanaChave,
  type HorarioDia,
  type PerfilConfigData,
} from "@lib/perfil";

export const PERFIL_UPDATED_EVENT = "perfilAtualizado";

const HORARIO_DIA_PADRAO: HorarioDia = {
  aberto: false,
  abre: "08:00",
  fecha: "18:00",
};

function normalizarHorarios(
  fonte?: PerfilConfigData["horarios"] | null,
): Record<DiaSemanaChave, HorarioDia> {
  return DIAS_SEMANA.reduce(
    (acc, { chave }) => {
      const base = PERFIL_INICIAL.horarios?.[chave] ?? HORARIO_DIA_PADRAO;
      const bruto = fonte?.[chave];
      acc[chave] = {
        aberto: typeof bruto?.aberto === "boolean" ? bruto.aberto : base.aberto,
        abre:
          typeof bruto?.abre === "string" && bruto.abre.trim()
            ? bruto.abre
            : base.abre,
        fecha:
          typeof bruto?.fecha === "string" && bruto.fecha.trim()
            ? bruto.fecha
            : base.fecha,
      };
      return acc;
    },
    {} as Record<DiaSemanaChave, HorarioDia>,
  );
}

function normalizarPerfil(
  dados?: Partial<PerfilConfigData> | null,
): PerfilConfigData {
  return {
    ...PERFIL_INICIAL,
    ...dados,
    nome: typeof dados?.nome === "string" ? dados.nome : PERFIL_INICIAL.nome,
    whatsapp:
      typeof dados?.whatsapp === "string"
        ? dados.whatsapp
        : PERFIL_INICIAL.whatsapp,
    receberPedidosWhatsapp: Boolean(dados?.receberPedidosWhatsapp),
    horarios: normalizarHorarios(dados?.horarios),
  };
}

function notificarPerfilAtualizado(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PERFIL_UPDATED_EVENT));
  }
}

export default function ScreenPerfil(): ReactNode {
  const [form, setForm] = useState<PerfilConfigData>(() =>
    normalizarPerfil(PERFIL_INICIAL),
  );
  const [salvando, setSalvando] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [usarHorarioAtendimento, setUsarHorarioAtendimento] =
    useState<boolean>(false);

  useEffect(() => {
    const local = normalizarPerfil(carregarPerfilLocalStorage());
    setForm(local);
    setUsarHorarioAtendimento(
      Object.values(local.horarios ?? {}).some((h) => Boolean(h?.aberto)),
    );

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) return;
      void buscarPerfilUsuario(user.uid)
        .then((dados) => {
          const normalizado = normalizarPerfil(dados);
          setForm(normalizado);
          salvarPerfilLocalStorage(normalizado);
          setUsarHorarioAtendimento(
            Object.values(normalizado.horarios ?? {}).some((h) =>
              Boolean(h?.aberto),
            ),
          );
          notificarPerfilAtualizado();
        })
        .catch((error) => console.error("Erro ao carregar perfil:", error));
    });

    return () => unsubscribe();
  }, []);

  const validacoes = useMemo(() => {
    const nomeTrim = form.nome.trim();
    const whatsTrim = form.whatsapp.trim();

    const nomeValido = nomeTrim.length === 0 || REGEX_DOIS_NOMES.test(nomeTrim);
    const whatsappValido =
      whatsTrim.length > 0 && REGEX_WHATSAPP_BR.test(whatsTrim);

    return {
      nomeErro:
        nomeTrim.length > 0 && !REGEX_DOIS_NOMES.test(nomeTrim)
          ? "Informe pelo menos dois nomes (nome e sobrenome)."
          : "",
      whatsappErro:
        whatsTrim.length > 0 && !whatsappValido
          ? "Digite um número de WhatsApp válido (ex.: (11) 99999-9999)."
          : "",
      podeAtivarWhatsapp: whatsappValido,
      formularioValido:
        nomeValido && (whatsTrim.length === 0 || whatsappValido),
    };
  }, [form]);

  function atualizarCampo<K extends keyof PerfilConfigData>(
    campo: K,
    valor: PerfilConfigData[K],
  ): void {
    setStatusMsg("");
    setForm((prev) => {
      const proximo: PerfilConfigData = { ...prev, [campo]: valor };

      if (campo === "whatsapp") {
        const valido = REGEX_WHATSAPP_BR.test(String(valor).trim());
        if (!valido) {
          proximo.receberPedidosWhatsapp = false;
        }
      }

      salvarPerfilLocalStorage(proximo);
      notificarPerfilAtualizado();
      return proximo;
    });
  }

  function alternarHorarioAtendimento(ativo: boolean): void {
    setStatusMsg("");
    setUsarHorarioAtendimento(ativo);

    if (!ativo) {
      setForm((prev) => {
        const horariosZerados = DIAS_SEMANA.reduce(
          (acc, { chave }) => {
            const atual = prev.horarios?.[chave] ?? HORARIO_DIA_PADRAO;
            acc[chave] = { ...atual, aberto: false };
            return acc;
          },
          {} as Record<DiaSemanaChave, HorarioDia>,
        );

        const proximo: PerfilConfigData = {
          ...prev,
          horarios: horariosZerados,
        };
        salvarPerfilLocalStorage(proximo);
        return proximo;
      });
    }
  }

  function atualizarHorario(
    dia: DiaSemanaChave,
    campo: keyof HorarioDia,
    valor: boolean | string,
  ): void {
    setStatusMsg("");
    setForm((prev) => {
      const atual = prev.horarios?.[dia] ?? HORARIO_DIA_PADRAO;
      const proximo: PerfilConfigData = {
        ...prev,
        horarios: {
          ...prev.horarios,
          [dia]: {
            ...atual,
            [campo]: valor,
          },
        },
      };

      salvarPerfilLocalStorage(proximo);
      return proximo;
    });
  }

  async function handleSalvarBanco(payload: PerfilConfigData): Promise<void> {
    try {
      setSalvando(true);
      setStatusMsg("");
      const salvo = normalizarPerfil(await salvarPerfilUsuario(payload));
      setForm(salvo);
      salvarPerfilLocalStorage(salvo);
      notificarPerfilAtualizado();
      setStatusMsg("Alterações salvas.");
    } catch (error) {
      console.error("Erro ao salvar perfil:", error);
      setStatusMsg("Erro ao salvar perfil.");
    } finally {
      setSalvando(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const payload = normalizarPerfil(form);
    salvarPerfilLocalStorage(payload);
    notificarPerfilAtualizado();
    void handleSalvarBanco(payload);
  }

  return (
    <div className="flex flex-col w-full p-6">
      <h2 className="text-lg text-gray-500 border-b border-b-gray-300 pb-2 mb-4">
        Configuração do perfil
      </h2>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-6 w-full overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-400"
      >
        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Identidade
          </h3>

          <div className="flex flex-col gap-1">
            <label htmlFor="nomeUsuario" className="text-sm text-gray-700">
              Seu nome completo
            </label>
            <input
              id="nomeUsuario"
              type="text"
              value={form.nome}
              onChange={(e) => atualizarCampo("nome", e.target.value)}
              placeholder="Ex.: Ana Silva"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500"
            />
            {validacoes.nomeErro ? (
              <span className="text-xs text-red-500">
                {validacoes.nomeErro}
              </span>
            ) : null}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Atendimento e WhatsApp
          </h3>

          <div className="flex flex-col gap-1">
            <label htmlFor="whatsappLoja" className="text-sm text-gray-700">
              Seu whatsapp
              <br />
              <span className="text-xs font-semibold tracking-wider text-gray-400">
                Apenas para comunicação B2B
              </span>
            </label>
            <input
              id="whatsappLoja"
              type="tel"
              value={form.whatsapp}
              onChange={(e) => atualizarCampo("whatsapp", e.target.value)}
              placeholder="(11) 99999-9999"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500"
            />
            {validacoes.whatsappErro ? (
              <span className="text-xs text-red-500">
                {validacoes.whatsappErro}
              </span>
            ) : null}
          </div>

          <label
            htmlFor="receberPedidosWhatsapp"
            className={`flex items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm ${
              validacoes.podeAtivarWhatsapp
                ? "cursor-pointer text-gray-700"
                : "cursor-not-allowed opacity-50 text-gray-400"
            }`}
          >
            <div className="flex flex-col">
              <span>Receber pedidos pelo WhatsApp</span>
              <span className="text-xs text-gray-400">
                {validacoes.podeAtivarWhatsapp
                  ? "Pedidos serão direcionados para o número informado"
                  : "Preencha um WhatsApp válido para habilitar"}
              </span>
            </div>

            <input
              id="receberPedidosWhatsapp"
              type="checkbox"
              disabled={!validacoes.podeAtivarWhatsapp}
              checked={form.receberPedidosWhatsapp}
              onChange={(e) =>
                atualizarCampo("receberPedidosWhatsapp", e.target.checked)
              }
              className="h-4 w-4 accent-black disabled:cursor-not-allowed"
            />
          </label>
        </section>

        {/* Opções de horário de funcionamento por semana */}
        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Operação
          </h3>

          <label
            htmlFor="usarHorarioAtendimento"
            className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 cursor-pointer"
          >
            <div className="flex flex-col">
              <span>Definir horário de atendimento (opcional)</span>
              <span className="text-xs text-gray-400">
                Configure abertura e fechamento para cada dia da semana
              </span>
            </div>

            <input
              id="usarHorarioAtendimento"
              type="checkbox"
              checked={usarHorarioAtendimento}
              onChange={(e) => alternarHorarioAtendimento(e.target.checked)}
              className="h-4 w-4 accent-black"
            />
          </label>

          {usarHorarioAtendimento ? (
            <div className="flex flex-col gap-2">
              {DIAS_SEMANA.map(({ chave, label }) => {
                const dia = form.horarios?.[chave] ?? HORARIO_DIA_PADRAO;

                return (
                  <div
                    key={chave}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm ${
                      dia.aberto ? "text-gray-700" : "opacity-60 text-gray-400"
                    }`}
                  >
                    <label className="flex items-center gap-2 min-w-28 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dia.aberto}
                        onChange={(e) =>
                          atualizarHorario(chave, "aberto", e.target.checked)
                        }
                        className="h-4 w-4 accent-black"
                      />
                      <span>{label}</span>
                    </label>

                    {dia.aberto ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="time"
                          aria-label={`Horário de abertura de ${label}`}
                          value={dia.abre}
                          onChange={(e) =>
                            atualizarHorario(chave, "abre", e.target.value)
                          }
                          className="rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-800 outline-none focus:border-gray-500"
                        />
                        <span className="text-xs text-gray-400">às</span>
                        <input
                          type="time"
                          aria-label={`Horário de fechamento de ${label}`}
                          value={dia.fecha}
                          onChange={(e) =>
                            atualizarHorario(chave, "fecha", e.target.value)
                          }
                          className="rounded-md border border-gray-300 px-2 py-1 text-xs text-gray-800 outline-none focus:border-gray-500"
                        />
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">Fechado</span>
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}
        </section>

        <div className="flex items-center justify-end gap-3 pt-1">
          {statusMsg ? (
            <span className="text-xs text-gray-500">{statusMsg}</span>
          ) : null}
          <button
            type="submit"
            disabled={!validacoes.formularioValido || salvando}
            className="rounded-lg bg-black px-5 py-2 text-sm text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            {salvando ? "Salvando..." : "Salvar alterações"}
          </button>
        </div>
      </form>
    </div>
  );
}
