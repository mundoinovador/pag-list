import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  buscarConfigCatalogo,
  CATALOGO_PADRAO,
  salvarConfigCatalogo,
  type CatalogoConfigData,
} from "@lib/catalogo";

const STORAGE_KEY_CATALOGO = "catalogoConfig";
const STORAGE_KEY_PHOTO_PROFILE = "photoProfile";
const REGEX_HEX = /^#[0-9A-Fa-f]{6}$/;

function lerPhotoProfileLocalStorage(): string {
  if (typeof window === "undefined") return "";
  try {
    return (localStorage.getItem(STORAGE_KEY_PHOTO_PROFILE) ?? "").trim();
  } catch {
    return "";
  }
}

function carregarCatalogoLocalStorage(): CatalogoConfigData {
  const raw = localStorage.getItem(STORAGE_KEY_CATALOGO);
  if (!raw) {
    return { ...CATALOGO_PADRAO, exibirLogo: true };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<CatalogoConfigData>;
    return {
      ...CATALOGO_PADRAO,
      ...parsed,
      exibirLogo: parsed.exibirLogo ?? true,
      colunasDesktop:
        parsed.colunasDesktop === "2" ||
        parsed.colunasDesktop === "3" ||
        parsed.colunasDesktop === "4"
          ? parsed.colunasDesktop
          : CATALOGO_PADRAO.colunasDesktop,
    };
  } catch {
    return { ...CATALOGO_PADRAO, exibirLogo: true };
  }
}

function salvarCatalogoLocalStorage(dados: CatalogoConfigData): void {
  localStorage.setItem(STORAGE_KEY_CATALOGO, JSON.stringify(dados));
}

export default function ScreenCatalogo(): ReactNode {
  const [form, setForm] = useState<CatalogoConfigData>(CATALOGO_PADRAO);
  const [lojaId, setLojaId] = useState<string>("");
  const [photoProfile, setPhotoProfile] = useState<string>("");
  const [erroLogo, setErroLogo] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    const id = localStorage.getItem("lojaId") ?? "";
    setLojaId(id);
    setPhotoProfile(lerPhotoProfileLocalStorage());
    setForm(carregarCatalogoLocalStorage());

    if (!id) return;

    void buscarConfigCatalogo(id)
      .then((dadosBanco) => {
        setForm((prev) => {
          const mesclado: CatalogoConfigData = {
            ...dadosBanco,
            exibirLogo: dadosBanco.exibirLogo ?? prev.exibirLogo ?? true,
          };
          salvarCatalogoLocalStorage(mesclado);
          return mesclado;
        });
      })
      .catch((error) => {
        console.error("Erro ao buscar configuração do catálogo:", error);
      });
  }, []);

  const mostrarLogoNoCabecalho =
    (form.exibirLogo ?? true) && Boolean(photoProfile) && !erroLogo;

  const validacoes = useMemo(() => {
    const tituloValido = form.tituloTopo.trim().length <= 60;
    const botaoValido =
      form.textoBotaoVer.trim().length > 0 &&
      form.textoBotaoVer.trim().length <= 20;
    const bannerTituloValido =
      !form.exibirBanner ||
      (form.bannerTitulo.trim().length > 0 &&
        form.bannerTitulo.trim().length <= 80);
    const bannerSubtituloValido = form.bannerSubtitulo.trim().length <= 160;
    const corDestaqueValida = REGEX_HEX.test(form.corDestaque.trim());
    const corTextoBannerValida = REGEX_HEX.test(form.corTextoBanner.trim());

    return {
      corDestaqueErro: !corDestaqueValida
        ? "Use um hex válido (ex.: #1252e6)."
        : "",
      corTextoBannerErro: !corTextoBannerValida
        ? "Use um hex válido (ex.: #ffffff)."
        : "",
      bannerTituloErro: !bannerTituloValido
        ? "Informe um título para o banner (até 80 caracteres)."
        : "",
      formularioValido:
        tituloValido &&
        botaoValido &&
        bannerTituloValido &&
        bannerSubtituloValido &&
        corDestaqueValida &&
        corTextoBannerValida,
    };
  }, [form]);

  function atualizarCampo<K extends keyof CatalogoConfigData>(
    campo: K,
    valor: CatalogoConfigData[K],
  ): void {
    if (campo === "exibirLogo") {
      setErroLogo(false);
    }
    setForm((prev) => {
      const proximo: CatalogoConfigData = { ...prev, [campo]: valor };
      salvarCatalogoLocalStorage(proximo);
      return proximo;
    });
  }

  async function handleSalvarBanco(): Promise<void> {
    if (!lojaId) return;

    try {
      setSalvando(true);
      const salvo = await salvarConfigCatalogo(form, lojaId);
      setForm(salvo);
      salvarCatalogoLocalStorage(salvo);

      window.dispatchEvent(new Event("catalogoAtualizado"));
    } catch (error) {
      console.error("Erro ao salvar configuração do catálogo:", error);
    } finally {
      setSalvando(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    salvarCatalogoLocalStorage(form);
    void handleSalvarBanco();
  }

  return (
    <div className="flex flex-col w-full p-6">
      <h2 className="text-lg text-gray-500 border-b border-b-gray-300 pb-2 mb-4">
        Configuração do catálogo
      </h2>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-6 w-full overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-400"
      >
        {/* Categoria: Identidade do catálogo */}
        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Identidade do catálogo
          </h3>

          <label className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 cursor-pointer">
            <span>Exibir logo no cabeçalho do catálogo</span>
            <input
              type="checkbox"
              checked={form.exibirLogo ?? true}
              onChange={(e) => atualizarCampo("exibirLogo", e.target.checked)}
              className="h-4 w-4 accent-black"
            />
          </label>

          <div className="flex items-center gap-3.5 rounded-lg border border-gray-200 bg-white p-3">
            {mostrarLogoNoCabecalho ? (
              <img
                src={photoProfile}
                alt={form.tituloTopo.trim() || "Logo do catálogo"}
                onError={() => setErroLogo(true)}
                className="h-12 w-12 shrink-0 rounded-full object-cover"
              />
            ) : null}

            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-slate-900">
                {form.tituloTopo.trim() || "Comida com amor"}
              </p>
              <p className="truncate text-sm text-slate-500">
                {form.subtituloTopo.trim() || "Catálogo oficial"}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="tituloTopo" className="text-sm text-gray-700">
              Título do cabeçalho
            </label>
            <input
              id="tituloTopo"
              type="text"
              maxLength={60}
              value={form.tituloTopo}
              onChange={(e) => atualizarCampo("tituloTopo", e.target.value)}
              placeholder="Ex.: Nicolas Emiliano"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="subtituloTopo" className="text-sm text-gray-700">
              Subtítulo do cabeçalho
            </label>
            <input
              id="subtituloTopo"
              type="text"
              maxLength={80}
              value={form.subtituloTopo}
              onChange={(e) => atualizarCampo("subtituloTopo", e.target.value)}
              placeholder="Ex.: Catálogo oficial"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="textoBotaoVer" className="text-sm text-gray-700">
              Texto do botão nos cards
            </label>
            <input
              id="textoBotaoVer"
              type="text"
              maxLength={20}
              value={form.textoBotaoVer}
              onChange={(e) => atualizarCampo("textoBotaoVer", e.target.value)}
              placeholder="Ex.: Ver"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500"
            />
          </div>
        </section>

        {/* Categoria: Banner principal */}
        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Banner principal
          </h3>

          <label className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 cursor-pointer">
            <span>Exibir banner no topo da vitrine</span>
            <input
              type="checkbox"
              checked={form.exibirBanner}
              onChange={(e) => atualizarCampo("exibirBanner", e.target.checked)}
              className="h-4 w-4 accent-black"
            />
          </label>

          <div className="flex flex-col gap-1">
            <label htmlFor="bannerTitulo" className="text-sm text-gray-700">
              Título do banner
            </label>
            <input
              id="bannerTitulo"
              type="text"
              maxLength={80}
              disabled={!form.exibirBanner}
              value={form.bannerTitulo}
              onChange={(e) => atualizarCampo("bannerTitulo", e.target.value)}
              placeholder="Ex.: Encontre produtos incríveis"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500 disabled:opacity-50"
            />
            {validacoes.bannerTituloErro ? (
              <span className="text-xs text-red-500">
                {validacoes.bannerTituloErro}
              </span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="bannerSubtitulo" className="text-sm text-gray-700">
              Subtítulo do banner
            </label>
            <textarea
              id="bannerSubtitulo"
              rows={2}
              maxLength={160}
              disabled={!form.exibirBanner}
              value={form.bannerSubtitulo}
              onChange={(e) =>
                atualizarCampo("bannerSubtitulo", e.target.value)
              }
              placeholder="Escolha seus produtos favoritos e faça seu pedido rapidamente."
              className="w-full resize-none rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500 disabled:opacity-50"
            />
          </div>
        </section>

        {/* Categoria: Aparência */}
        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Aparência
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="corDestaque" className="text-sm text-gray-700">
                Cor de destaque (banner e botões)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Seletor de cor de destaque"
                  value={
                    REGEX_HEX.test(form.corDestaque)
                      ? form.corDestaque
                      : "#1252e6"
                  }
                  onChange={(e) =>
                    atualizarCampo("corDestaque", e.target.value)
                  }
                  className="h-9 w-11 cursor-pointer rounded border border-gray-300 bg-white p-0.5"
                />
                <input
                  id="corDestaque"
                  type="text"
                  value={form.corDestaque}
                  onChange={(e) =>
                    atualizarCampo("corDestaque", e.target.value)
                  }
                  placeholder="#1252e6"
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500"
                />
              </div>
              {validacoes.corDestaqueErro ? (
                <span className="text-xs text-red-500">
                  {validacoes.corDestaqueErro}
                </span>
              ) : null}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="corTextoBanner" className="text-sm text-gray-700">
                Cor do texto do banner
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Seletor de cor do texto do banner"
                  value={
                    REGEX_HEX.test(form.corTextoBanner)
                      ? form.corTextoBanner
                      : "#ffffff"
                  }
                  onChange={(e) =>
                    atualizarCampo("corTextoBanner", e.target.value)
                  }
                  className="h-9 w-11 cursor-pointer rounded border border-gray-300 bg-white p-0.5"
                />
                <input
                  id="corTextoBanner"
                  type="text"
                  value={form.corTextoBanner}
                  onChange={(e) =>
                    atualizarCampo("corTextoBanner", e.target.value)
                  }
                  placeholder="#ffffff"
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500"
                />
              </div>
              {validacoes.corTextoBannerErro ? (
                <span className="text-xs text-red-500">
                  {validacoes.corTextoBannerErro}
                </span>
              ) : null}
            </div>
          </div>
        </section>

        {/* Categoria: Vitrine e cards */}
        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Vitrine e cards
          </h3>

          <div className="flex flex-col gap-1">
            <label htmlFor="colunasDesktop" className="text-sm text-gray-700">
              Colunas no desktop
            </label>
            <select
              id="colunasDesktop"
              value={form.colunasDesktop}
              onChange={(e) =>
                atualizarCampo(
                  "colunasDesktop",
                  e.target.value as CatalogoConfigData["colunasDesktop"],
                )
              }
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:border-gray-500"
            >
              <option value="2">2 colunas</option>
              <option value="3">3 colunas</option>
              <option value="4">4 colunas</option>
            </select>
          </div>

          <label className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 cursor-pointer">
            <span>Mostrar descrição nos cards</span>
            <input
              type="checkbox"
              checked={form.mostrarDescricao}
              onChange={(e) =>
                atualizarCampo("mostrarDescricao", e.target.checked)
              }
              className="h-4 w-4 accent-black"
            />
          </label>

          <label className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 cursor-pointer">
            <span>Mostrar carrinho no cabeçalho</span>
            <input
              type="checkbox"
              checked={form.mostrarCarrinho}
              onChange={(e) =>
                atualizarCampo("mostrarCarrinho", e.target.checked)
              }
              className="h-4 w-4 accent-black"
            />
          </label>
        </section>

        <div className="w-full flex items-center gap-4 justify-end">
          <a
            className="flex items-center gap-2 p-2 text-sm border rounded-lg cursor-pointer"
            href={lojaId ? `/catalogo/${lojaId}` : "#"}
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              src="https://iconmonstr.com/wp-content/releases/preview/2018/240/iconmonstr-link-thin.png"
              alt="Clips representando o link do catalogo"
              className="w-6"
            />
            Catalogo
          </a>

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
