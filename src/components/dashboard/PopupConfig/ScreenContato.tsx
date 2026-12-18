import { useEffect, useMemo, useState, type ReactNode } from "react";

export interface ContatoConfigData {
  whatsappContato: string;
  instagram: string;
  tiktok: string;
  facebook: string;
  suporte: string;
}

const STORAGE_KEYS = {
  whatsappContato: "contatoWhatsapp",
  instagram: "contatoInstagram",
  tiktok: "contatoTiktok",
  facebook: "contatoFacebook",
  suporte: "contatoSuporte",
  // Chave compartilhada com ScreenPerfil
  receberPedidosWhatsapp: "perfilReceberPedidosWhatsapp",
} as const;

const CONTATO_INICIAL: ContatoConfigData = {
  whatsappContato: "",
  instagram: "",
  tiktok: "",
  facebook: "",
  suporte: "",
};

const REGEX_WHATSAPP_BR = /^(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?\d{4,5}-?\d{4}$/;
const REGEX_URL = /^https?:\/\/.+\..+/i;

function carregarContatoLocalStorage(): ContatoConfigData {
  return {
    whatsappContato: localStorage.getItem(STORAGE_KEYS.whatsappContato) ?? "",
    instagram: localStorage.getItem(STORAGE_KEYS.instagram) ?? "",
    tiktok: localStorage.getItem(STORAGE_KEYS.tiktok) ?? "",
    facebook: localStorage.getItem(STORAGE_KEYS.facebook) ?? "",
    suporte: localStorage.getItem(STORAGE_KEYS.suporte) ?? "",
  };
}

function salvarContatoLocalStorage(dados: ContatoConfigData): void {
  localStorage.setItem(STORAGE_KEYS.whatsappContato, dados.whatsappContato);
  localStorage.setItem(STORAGE_KEYS.instagram, dados.instagram);
  localStorage.setItem(STORAGE_KEYS.tiktok, dados.tiktok);
  localStorage.setItem(STORAGE_KEYS.facebook, dados.facebook);
  localStorage.setItem(STORAGE_KEYS.suporte, dados.suporte);
}

// Ícones leves inline para não adicionar dependências externas
function IconWhatsApp() {
  return (
    <svg
      className="h-4 w-4 text-emerald-600"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
      <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
    </svg>
  );
}

function IconInstagram() {
  return (
    <svg
      className="h-4 w-4 text-pink-600"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function IconTikTok() {
  return (
    <svg
      className="h-4 w-4 text-gray-800"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

function IconFacebook() {
  return (
    <svg
      className="h-4 w-4 text-blue-600"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function IconSuporte() {
  return (
    <svg
      className="h-4 w-4 text-indigo-600"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
      <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
    </svg>
  );
}

export default function ScreenContato(): ReactNode {
  const [form, setForm] = useState<ContatoConfigData>(CONTATO_INICIAL);
  const [whatsappHabilitado, setWhatsappHabilitado] = useState(false);

  useEffect(() => {
    setForm(carregarContatoLocalStorage());
    const permitido =
      localStorage.getItem(STORAGE_KEYS.receberPedidosWhatsapp) === "true";
    setWhatsappHabilitado(permitido);
  }, []);

  const validacoes = useMemo(() => {
    const whatsTrim = form.whatsappContato.trim();
    const instaTrim = form.instagram.trim();
    const tiktokTrim = form.tiktok.trim();
    const faceTrim = form.facebook.trim();
    const suporteTrim = form.suporte.trim();

    const whatsappValido =
      !whatsappHabilitado ||
      whatsTrim.length === 0 ||
      REGEX_WHATSAPP_BR.test(whatsTrim);

    const instagramValido = instaTrim.length === 0 || REGEX_URL.test(instaTrim);
    const tiktokValido = tiktokTrim.length === 0 || REGEX_URL.test(tiktokTrim);
    const facebookValido = faceTrim.length === 0 || REGEX_URL.test(faceTrim);
    const suporteValido =
      suporteTrim.length === 0 || REGEX_URL.test(suporteTrim);

    return {
      whatsappErro:
        whatsappHabilitado && whatsTrim.length > 0 && !whatsappValido
          ? "Digite um número de WhatsApp válido (ex.: (11) 99999-9999)."
          : "",
      instagramErro: !instagramValido
        ? "Informe um link completo iniciando com https://"
        : "",
      tiktokErro: !tiktokValido
        ? "Informe um link completo iniciando com https://"
        : "",
      facebookErro: !facebookValido
        ? "Informe um link completo iniciando com https://"
        : "",
      suporteErro: !suporteValido
        ? "Informe um link completo iniciando com https://"
        : "",
      formularioValido:
        whatsappValido &&
        instagramValido &&
        tiktokValido &&
        facebookValido &&
        suporteValido,
    };
  }, [form, whatsappHabilitado]);

  function atualizarCampo<K extends keyof ContatoConfigData>(
    campo: K,
    valor: ContatoConfigData[K],
  ): void {
    setForm((prev) => {
      const proximo: ContatoConfigData = { ...prev, [campo]: valor };
      salvarContatoLocalStorage(proximo);
      return proximo;
    });
  }

  async function handleSalvarBanco(): Promise<void> {
    // Handler vazio por enquanto: integrar persistência no Firestore (clientes / lojas)
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    salvarContatoLocalStorage(form);
    void handleSalvarBanco();
  }

  return (
    <div className="flex flex-col w-full p-6">
      <h2 className="text-lg text-gray-500 border-b border-b-gray-300 pb-2 mb-4">
        Configuração de contato
      </h2>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-6 w-full overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-400"
      >
        {/* Categoria: Atendimento Direto */}
        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Atendimento direto
          </h3>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="whatsappContato"
              className="flex items-center gap-2 text-sm text-gray-700"
            >
              <IconWhatsApp />
              <span>WhatsApp de contato</span>
            </label>
            <input
              id="whatsappContato"
              type="tel"
              disabled={!whatsappHabilitado}
              value={form.whatsappContato}
              onChange={(e) =>
                atualizarCampo("whatsappContato", e.target.value)
              }
              placeholder={
                whatsappHabilitado
                  ? "(11) 99999-9999"
                  : "Ative o WhatsApp na aba Perfil para liberar"
              }
              className={`w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500 ${
                !whatsappHabilitado
                  ? "cursor-not-allowed opacity-60 bg-gray-50"
                  : ""
              }`}
            />
            {!whatsappHabilitado ? (
              <span className="text-xs text-gray-400">
                Para editar, marque "Receber pedidos pelo WhatsApp" em{" "}
                <strong className="font-medium text-gray-500">Perfil</strong>.
              </span>
            ) : validacoes.whatsappErro ? (
              <span className="text-xs text-red-500">
                {validacoes.whatsappErro}
              </span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="linkSuporte"
              className="flex items-center gap-2 text-sm text-gray-700"
            >
              <IconSuporte />
              <span>Link de suporte</span>
              <span className="text-xs text-gray-400">(opcional)</span>
            </label>
            <input
              id="linkSuporte"
              type="url"
              value={form.suporte}
              onChange={(e) => atualizarCampo("suporte", e.target.value)}
              placeholder="https://suporte.sualoja.com"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500"
            />
            {validacoes.suporteErro ? (
              <span className="text-xs text-red-500">
                {validacoes.suporteErro}
              </span>
            ) : null}
          </div>
        </section>

        {/* Categoria: Redes Sociais */}
        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Redes sociais
          </h3>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="linkInstagram"
              className="flex items-center gap-2 text-sm text-gray-700"
            >
              <IconInstagram />
              <span>Instagram</span>
              <span className="text-xs text-gray-400">(opcional)</span>
            </label>
            <input
              id="linkInstagram"
              type="url"
              value={form.instagram}
              onChange={(e) => atualizarCampo("instagram", e.target.value)}
              placeholder="https://instagram.com/sualoja"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500"
            />
            {validacoes.instagramErro ? (
              <span className="text-xs text-red-500">
                {validacoes.instagramErro}
              </span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="linkTikTok"
              className="flex items-center gap-2 text-sm text-gray-700"
            >
              <IconTikTok />
              <span>TikTok</span>
              <span className="text-xs text-gray-400">(opcional)</span>
            </label>
            <input
              id="linkTikTok"
              type="url"
              value={form.tiktok}
              onChange={(e) => atualizarCampo("tiktok", e.target.value)}
              placeholder="https://tiktok.com/@sualoja"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500"
            />
            {validacoes.tiktokErro ? (
              <span className="text-xs text-red-500">
                {validacoes.tiktokErro}
              </span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="linkFacebook"
              className="flex items-center gap-2 text-sm text-gray-700"
            >
              <IconFacebook />
              <span>Facebook</span>
              <span className="text-xs text-gray-400">(opcional)</span>
            </label>
            <input
              id="linkFacebook"
              type="url"
              value={form.facebook}
              onChange={(e) => atualizarCampo("facebook", e.target.value)}
              placeholder="https://facebook.com/sualoja"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500"
            />
            {validacoes.facebookErro ? (
              <span className="text-xs text-red-500">
                {validacoes.facebookErro}
              </span>
            ) : null}
          </div>
        </section>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={!validacoes.formularioValido}
            className="rounded-lg bg-black px-5 py-2 text-sm text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
          >
            Salvar alterações
          </button>
        </div>
      </form>
    </div>
  );
}
