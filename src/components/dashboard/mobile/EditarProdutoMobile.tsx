import { useEffect, useRef, useState, type ChangeEvent } from "react";

import {
  atualizarProduto,
  excluirProduto,
  buscarProdutoPorId,
  type Produto,
} from "@lib/products";

import { auth } from "@lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

function lerLojaId(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return window.localStorage.getItem("lojaId")?.trim() || undefined;
}

export default function EditarProdutoMobile() {
  const [produto, setProduto] = useState<Produto | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [nome, setNome] = useState("");
  const [preco, setPreco] = useState("");
  const [descricao, setDescricao] = useState("");
  const [tempoPreparo, setTempoPreparo] = useState("");
  const [imagem, setImagem] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);

  function definirPreview(novaUrl: string | null) {
    if (previewRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(previewRef.current);
    }
    previewRef.current = novaUrl;
    setPreview(novaUrl);
  }

  async function carregarProduto() {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) {
      setCarregando(false);
      setErro("Produto não informado.");
      return;
    }

    const lojaId = lerLojaId();
    if (!lojaId) {
      setCarregando(false);
      setErro("Loja não identificada.");
      return;
    }

    try {
      setCarregando(true);
      setErro(null);
      const resultado = await buscarProdutoPorId(id, lojaId);

      if (!resultado) {
        setErro("Produto não encontrado.");
        return;
      }

      setProduto(resultado);
      setNome(resultado.nome);
      setPreco(resultado.preco);
      setDescricao(resultado.descricao);
      setTempoPreparo(
        typeof resultado.tempoPreparoMinutos === "number" &&
          resultado.tempoPreparoMinutos > 0
          ? String(resultado.tempoPreparoMinutos)
          : "",
      );
      setImagem(null);
      definirPreview(resultado.imagem);
    } catch (error) {
      console.error("Erro ao carregar produto:", error);
      setErro("Erro ao carregar produto.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setCarregando(false);
        setProduto(null);
        return;
      }
      void carregarProduto();
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    return () => {
      if (previewRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(previewRef.current);
      }
    };
  }, []);

  function handleImagem(event: ChangeEvent<HTMLInputElement>) {
    const arquivo = event.target.files?.[0];
    event.target.value = "";

    if (!arquivo) {
      setImagem(null);
      return;
    }

    setImagem(arquivo);
    definirPreview(URL.createObjectURL(arquivo));
  }

  async function handleSalvar() {
    if (!produto || ocupado) return;

    const lojaId = lerLojaId();
    if (!lojaId) {
      setErro("Loja não identificada.");
      return;
    }

    try {
      setOcupado(true);
      setErro(null);

      const textoTempo = tempoPreparo.trim();
      const minutos = textoTempo ? Number(textoTempo) : null;
      const tempoPreparoMinutos =
        minutos !== null && Number.isFinite(minutos) && minutos > 0
          ? Math.round(minutos)
          : null;

      await atualizarProduto({
        produtoId: produto.id,
        nome,
        preco,
        descricao,
        imagem,
        tempoPreparoMinutos,
        lojaId,
      });

      window.location.href = "/dashboard/produtos";
    } catch (error) {
      console.error("Erro ao atualizar produto:", error);
      setErro(
        error instanceof Error ? error.message : "Erro ao atualizar produto.",
      );
    } finally {
      setOcupado(false);
    }
  }

  async function handleExcluir() {
    if (!produto || ocupado) return;

    const lojaId = lerLojaId();
    if (!lojaId) {
      setErro("Loja não identificada.");
      return;
    }

    try {
      setOcupado(true);
      setErro(null);
      await excluirProduto(produto.id, lojaId);
      window.location.href = "/dashboard/produtos";
    } catch (error) {
      console.error("Erro ao excluir produto:", error);
      setErro(
        error instanceof Error ? error.message : "Erro ao excluir produto.",
      );
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="card flex flex-col w-full h-[85vh] bg-white border border-[#cbced3] rounded-2xl p-5 max-[600px]:p-3.75 overflow-hidden">
      <h2 className="text-lg font-semibold mb-2.5 shrink-0">Editar produto</h2>

      {carregando ? (
        <p className="text-sm text-slate-500">Carregando produto...</p>
      ) : (
        <form className="flex flex-col gap-2.5 overflow-y-auto pr-1 pb-2">
          <label htmlFor="nomeProduto" className="text-[13px] text-slate-600">
            Nome do produto
          </label>

          <input
            id="nomeProduto"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="w-full border border-slate-200 rounded-[10px] p-3 text-sm outline-none"
          />

          <label htmlFor="precoProduto" className="text-[13px] text-slate-600">
            Preço
          </label>

          <input
            id="precoProduto"
            value={preco}
            onChange={(e) => setPreco(e.target.value)}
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
            inputMode="numeric"
            value={tempoPreparo}
            onChange={(e) => setTempoPreparo(e.target.value)}
            placeholder="Ex: 25 (deixe vazio para remover)"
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
            className="w-full min-h-25 resize-y border border-slate-200 rounded-[10px] p-3 text-sm outline-none"
          />

          <label
            htmlFor="imagemEditarProduto"
            className="w-full min-h-36 h-36 shrink-0 border-2 border-dashed border-[#ccc] rounded-[15px] flex justify-center items-center bg-[#fafafa] text-[#777] overflow-hidden cursor-pointer"
          >
            {preview ? (
              <img
                src={preview}
                alt="Preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <span>📷 Clique para adicionar imagem</span>
            )}
          </label>

          <input
            id="imagemEditarProduto"
            type="file"
            accept="image/*"
            hidden
            onChange={handleImagem}
          />

          {erro && <p className="text-sm text-red-600">{erro}</p>}

          <button
            type="button"
            disabled={ocupado || !produto}
            onClick={() => void handleSalvar()}
            className="w-full shrink-0 bg-blue-600 text-white rounded-[10px] p-3.25 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {ocupado ? "Salvando..." : "Salvar produto"}
          </button>

          <button
            type="button"
            disabled={ocupado || !produto}
            onClick={() => void handleExcluir()}
            className="w-full shrink-0 bg-red-600 text-white rounded-[10px] p-3.25 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Excluir produto
          </button>
        </form>
      )}
    </section>
  );
}
