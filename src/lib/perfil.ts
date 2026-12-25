import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  type DocumentData,
} from "firebase/firestore";
import { resolverLojaIdUsuario } from "@lib/auth";
import { auth, db } from "@lib/firebase";

export interface HorarioDia {
  aberto: boolean;
  abre: string;
  fecha: string;
}

export type DiaSemanaChave =
  "seg" | "ter" | "qua" | "qui" | "sex" | "sab" | "dom";

export type HorariosSemana = Record<DiaSemanaChave, HorarioDia>;

export interface PerfilConfigData {
  nome: string;
  nomeLoja: string;
  whatsapp: string;
  receberPedidosWhatsapp: boolean;
  horarios: HorariosSemana;
}

export const DIAS_SEMANA: { chave: DiaSemanaChave; label: string }[] = [
  { chave: "seg", label: "Segunda" },
  { chave: "ter", label: "Terça" },
  { chave: "qua", label: "Quarta" },
  { chave: "qui", label: "Quinta" },
  { chave: "sex", label: "Sexta" },
  { chave: "sab", label: "Sábado" },
  { chave: "dom", label: "Domingo" },
];

export const HORARIOS_PADRAO: HorariosSemana = {
  seg: { aberto: true, abre: "09:00", fecha: "18:00" },
  ter: { aberto: true, abre: "09:00", fecha: "18:00" },
  qua: { aberto: true, abre: "09:00", fecha: "18:00" },
  qui: { aberto: true, abre: "09:00", fecha: "18:00" },
  sex: { aberto: true, abre: "09:00", fecha: "18:00" },
  sab: { aberto: true, abre: "09:00", fecha: "13:00" },
  dom: { aberto: false, abre: "09:00", fecha: "13:00" },
};

export const PERFIL_INICIAL: PerfilConfigData = {
  nome: "",
  nomeLoja: "",
  whatsapp: "",
  receberPedidosWhatsapp: false,
  horarios: HORARIOS_PADRAO,
};

export const REGEX_DOIS_NOMES = /^\S+\s+\S+/;
export const REGEX_WHATSAPP_BR =
  /^(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?\d{4,5}-?\d{4}$/;

const STORAGE_KEYS = {
  nome: "perfilNome",
  nomeLoja: "perfilNomeLoja",
  whatsapp: "perfilWhatsapp",
  receberPedidosWhatsapp: "perfilReceberPedidosWhatsapp",
  horarioFuncionamento: "perfilHorarioFuncionamento",
  lojaId: "lojaId",
} as const;

// --- Helpers internos ---

function lerStorage(chave: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(chave);
  } catch {
    return null;
  }
}

function escreverStorage(chave: string, valor: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(chave, valor);
  } catch {
    // Ignora falhas de quota/privacidade
  }
}

function exigirUsuarioLogado() {
  const user = auth.currentUser;
  if (!user) throw new Error("Usuário não autenticado.");
  return user;
}

function normalizarHorarios(raw: unknown): HorariosSemana {
  let parsed: Partial<Record<DiaSemanaChave, Partial<HorarioDia>>> | undefined;

  if (typeof raw === "string" && raw) {
    try {
      parsed = JSON.parse(raw) as Partial<
        Record<DiaSemanaChave, Partial<HorarioDia>>
      >;
    } catch {
      parsed = undefined;
    }
  } else if (raw && typeof raw === "object") {
    parsed = raw as Partial<Record<DiaSemanaChave, Partial<HorarioDia>>>;
  }

  const resultado = {} as HorariosSemana;

  for (const { chave } of DIAS_SEMANA) {
    const padrao = HORARIOS_PADRAO[chave];
    const item = parsed?.[chave];

    resultado[chave] = {
      aberto: typeof item?.aberto === "boolean" ? item.aberto : padrao.aberto,
      abre:
        typeof item?.abre === "string" && item.abre ? item.abre : padrao.abre,
      fecha:
        typeof item?.fecha === "string" && item.fecha
          ? item.fecha
          : padrao.fecha,
    };
  }

  return resultado;
}

export function normalizarPerfil(
  fonte?: Partial<PerfilConfigData> | DocumentData | null,
): PerfilConfigData {
  const whatsapp = typeof fonte?.whatsapp === "string" ? fonte.whatsapp : "";
  const whatsValido = REGEX_WHATSAPP_BR.test(whatsapp.trim());

  return {
    nome: typeof fonte?.nome === "string" ? fonte.nome : "",
    nomeLoja:
      typeof fonte?.nomeLoja === "string"
        ? fonte.nomeLoja
        : typeof fonte?.nome === "string"
          ? ""
          : "",
    whatsapp,
    receberPedidosWhatsapp:
      whatsValido && Boolean(fonte?.receberPedidosWhatsapp),
    horarios: normalizarHorarios(fonte?.horarios),
  };
}

function mapearDocPerfil(data: DocumentData): PerfilConfigData {
  return normalizarPerfil({
    nome: data.nome ?? data.displayName ?? "",
    nomeLoja: data.nomeLoja ?? data.nome ?? "",
    whatsapp: data.whatsapp ?? "",
    receberPedidosWhatsapp: data.receberPedidosWhatsapp,
    horarios: data.horarios ?? data.horarioFuncionamento,
  });
}

// --- Cache local ---

export function carregarPerfilLocalStorage(): PerfilConfigData {
  return normalizarPerfil({
    nome: lerStorage(STORAGE_KEYS.nome) ?? "",
    nomeLoja: lerStorage(STORAGE_KEYS.nomeLoja) ?? "",
    whatsapp: lerStorage(STORAGE_KEYS.whatsapp) ?? "",
    receberPedidosWhatsapp:
      lerStorage(STORAGE_KEYS.receberPedidosWhatsapp) === "true",
    horarios: normalizarHorarios(lerStorage(STORAGE_KEYS.horarioFuncionamento)),
  });
}

export function salvarPerfilLocalStorage(dados: PerfilConfigData): void {
  const normalizado = normalizarPerfil(dados);
  escreverStorage(STORAGE_KEYS.nome, normalizado.nome);
  escreverStorage(STORAGE_KEYS.nomeLoja, normalizado.nomeLoja);
  escreverStorage(STORAGE_KEYS.whatsapp, normalizado.whatsapp);
  escreverStorage(
    STORAGE_KEYS.receberPedidosWhatsapp,
    String(normalizado.receberPedidosWhatsapp),
  );
  escreverStorage(
    STORAGE_KEYS.horarioFuncionamento,
    JSON.stringify(normalizado.horarios),
  );
}

// --- Firestore ---

export async function buscarPerfilUsuario(
  uid?: string,
): Promise<PerfilConfigData> {
  const alvoUid = (uid ?? auth.currentUser?.uid ?? "").trim();
  const lojaId =
    lerStorage(STORAGE_KEYS.lojaId)?.trim() ||
    (alvoUid ? await resolverLojaIdUsuario(alvoUid) : "");

  if (lojaId) {
    const perfilSnap = await getDoc(
      doc(db, "lojas", lojaId, "perfil", "geral"),
    );
    if (perfilSnap.exists()) {
      const perfil = mapearDocPerfil(perfilSnap.data());
      salvarPerfilLocalStorage(perfil);
      return perfil;
    }

    const lojaSnap = await getDoc(doc(db, "lojas", lojaId));
    if (lojaSnap.exists()) {
      const perfil = mapearDocPerfil(lojaSnap.data());
      salvarPerfilLocalStorage(perfil);
      return perfil;
    }
  }

  if (!alvoUid) return carregarPerfilLocalStorage();

  // Fallback único para contas antigas antes da migração
  const clienteSnap = await getDoc(doc(db, "clientes", alvoUid));
  if (!clienteSnap.exists()) return carregarPerfilLocalStorage();

  const perfil = mapearDocPerfil(clienteSnap.data());
  salvarPerfilLocalStorage(perfil);
  return perfil;
}

export async function salvarPerfilUsuario(
  dados: PerfilConfigData,
  lojaId?: string,
): Promise<PerfilConfigData> {
  const user = exigirUsuarioLogado();
  const payload = normalizarPerfil({
    ...dados,
    nome: dados.nome.trim(),
    nomeLoja: dados.nomeLoja.trim(),
    whatsapp: dados.whatsapp.trim(),
  });

  const idLoja =
    (lojaId ?? lerStorage(STORAGE_KEYS.lojaId) ?? "").trim() ||
    (await resolverLojaIdUsuario(user.uid)) ||
    user.uid;

  await Promise.all([
    setDoc(
      doc(db, "lojas", idLoja, "perfil", "geral"),
      {
        nome: payload.nome,
        nomeLoja: payload.nomeLoja,
        whatsapp: payload.whatsapp,
        receberPedidosWhatsapp: payload.receberPedidosWhatsapp,
        horarios: payload.horarios,
        atualizadoEm: serverTimestamp(),
        atualizadoPor: user.uid,
      },
      { merge: true },
    ),
    setDoc(
      doc(db, "lojas", idLoja),
      {
        nome: payload.nomeLoja || payload.nome || "Catálogo",
        whatsapp: payload.whatsapp,
        receberPedidosWhatsapp: payload.receberPedidosWhatsapp,
        atualizadoEm: serverTimestamp(),
        atualizadoPor: user.uid,
      },
      { merge: true },
    ),
  ]);

  escreverStorage(STORAGE_KEYS.lojaId, idLoja);
  salvarPerfilLocalStorage(payload);
  return payload;
}
