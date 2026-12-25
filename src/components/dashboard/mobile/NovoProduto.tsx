import { useEffect, useRef, useState, type ChangeEvent } from "react";

import { salvarProduto } from "@lib/products";

function lerLojaId(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return window.localStorage.getItem("lojaId")?.trim() || undefined;
}

export default function NovoProduto() {
  const [nome, setNome] = useState("");
  const [preco, setPreco] = useState("");
  const [descricao, setDescricao] = useState("");
  const [tempoPreparo, setTempoPreparo] = useState("");
  const [imagem, setImagem] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState<{
    tipo: "ok" | "erro";
    texto: string;
  } | null>(null);

  const previewRef = useRef<string | null>(null);

  function definirPreview(novaUrl: string | null) {
    if (previewRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(previewRef.current);
    }
    previewRef.current = novaUrl;
    setPreview(novaUrl);
  }

  function handleImagem(event: ChangeEvent<HTMLInputElement>) {
    const arquivo = event.target.files?.[0];
    event.target.value = "";

    if (!arquivo) {
      setImagem(null);
      definirPreview(null);
      return;
    }

    setImagem(arquivo);
    definirPreview(URL.createObjectURL(arquivo));
  }

  useEffect(() => {
    return () => {
      if (previewRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(previewRef.current);
      }
    };
  }, []);

  async function handleSalvar() {
    if (salvando) return;

    setFeedback(null);

    if (!nome.trim() || !preco.trim()) {
      setFeedback({
        tipo: "erro",
        texto: "Preencha nome e preço do produto.",
      });
      return;
    }

    const lojaId = lerLojaId();
    if (!lojaId) {
      setFeedback({
        tipo: "erro",
        texto: "Loja não identificada. Faça login novamente.",
      });
      return;
    }

    const minutos = tempoPreparo.trim() ? Number(tempoPreparo) : null;
    const tempoPreparoMinutos =
      minutos !== null && Number.isFinite(minutos) && minutos > 0
        ? Math.round(minutos)
        : null;

    try {
      setSalvando(true);
      await salvarProduto({
        nome,
        preco,
        descricao,
        imagem,
        tempoPreparoMinutos,
        lojaId,
      });

      setNome("");
      setPreco("");
      setDescricao("");
      setTempoPreparo("");
      setImagem(null);
      definirPreview(null);
      setFeedback({ tipo: "ok", texto: "Produto salvo com sucesso." });
    } catch (error) {
      console.error(error);
      setFeedback({
        tipo: "erro",
        texto:
          error instanceof Error ? error.message : "Erro ao salvar produto.",
      });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="card flex flex-col min-h-screen w-full bg-white border border-[#cbced3] rounded-2xl p-5 max-[600px]:p-3.75">
      <h2 className="text-lg font-semibold mb-2.5">Novo produto</h2>

      <form className="flex flex-col gap-2.5">
        <label htmlFor="nomeProduto" className="text-[13px] text-slate-600">
          Nome do produto
        </label>

        <input
          id="nomeProduto"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Ex: Pizza Portuguesa"
          className="w-full border border-slate-200 rounded-[10px] p-3 text-sm outline-none"
        />

        <label htmlFor="precoProduto" className="text-[13px] text-slate-600">
          Preço
        </label>

        <input
          id="precoProduto"
          value={preco}
          onChange={(e) => setPreco(e.target.value)}
          placeholder="R$ 0,00"
          className="w-full border border-slate-200 rounded-[10px] p-3 text-sm outline-none"
        />

        <label
          htmlFor="tempoPreparoProduto"
          className="text-[13px] text-slate-600"
        >
          Tempo médio de preparo em minutos (opcional)
        </label>

        <input
          id="tempoPreparoProduto"
          type="number"
          min={1}
          step={1}
          value={tempoPreparo}
          onChange={(e) => setTempoPreparo(e.target.value)}
          placeholder="Ex: 25"
          className="w-full border border-slate-200 rounded-[10px] p-3 text-sm outline-none"
        />

        <label
          htmlFor="descricaoProduto"
          className="text-[13px] text-slate-600"
        >
          Descrição
        </label>

        <textarea
          id="descricaoProduto"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Descrição do produto"
          className="w-full min-h-25 resize-y border border-slate-200 rounded-[10px] p-3 text-sm outline-none"
        />

        <label
          htmlFor="imagemNovoProduto"
          className="
            upload-box
            w-full
            h-45
            max-[600px]:h-37.5
            border-2
            border-dashed
            border-[#ccc]
            rounded-[15px]
            flex
            justify-center
            items-center
            bg-[#fafafa]
            text-[#777]
            overflow-hidden
            cursor-pointer
          "
        >
          {preview ? (
            <img
              src={preview}
              alt="Pré-visualização"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-base">📷 Clique para adicionar imagem</span>
          )}
        </label>

        <input
          id="imagemNovoProduto"
          type="file"
          accept="image/*"
          hidden
          onChange={handleImagem}
        />

        {feedback && (
          <p
            className={`text-sm ${
              feedback.tipo === "ok" ? "text-emerald-700" : "text-red-600"
            }`}
          >
            {feedback.texto}
          </p>
        )}

        <button
          type="button"
          disabled={salvando}
          onClick={() => void handleSalvar()}
          className="w-full border border-[#cbced3] rounded-[10px] bg-blue-600 text-white p-3.25 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {salvando ? "Salvando..." : "Salvar produto"}
        </button>
      </form>
    </section>
  );
}
