import { useEffect, useState, type ChangeEvent } from "react";

import {
  atualizarProduto,
  excluirProduto,
  buscarProdutoPorId,
  type Produto,
} from "@lib/products";

import { auth } from "@lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

export default function EditarProdutoMobile() {
  const [produto, setProduto] = useState<Produto | null>(null);

  const [nome, setNome] = useState("");
  const [preco, setPreco] = useState("");
  const [descricao, setDescricao] = useState("");
  const [imagem, setImagem] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  async function carregarProduto() {
    const id = new URLSearchParams(window.location.search).get("id");

    if (!id) {
      return;
    }

    try {
      const resultado = await buscarProdutoPorId(id);

      if (!resultado) {
        return;
      }

      setProduto(resultado);
      setNome(resultado.nome);
      setPreco(resultado.preco);
      setDescricao(resultado.descricao);
      setImagem(null);
      setPreview(resultado.imagem);
    } catch (error) {
      console.error("Erro ao carregar produto:", error);
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, () => {
      carregarProduto();
    });

    return () => unsubscribe();
  }, []);

  function handleImagem(event: ChangeEvent<HTMLInputElement>) {
    const arquivo = event.target.files?.[0];

    if (!arquivo) {
      setImagem(null);
      return;
    }

    setImagem(arquivo);
    setPreview(URL.createObjectURL(arquivo));
  }

  async function handleSalvar() {
    if (!produto) {
      return;
    }

    try {
      await atualizarProduto({
        produtoId: produto.id,
        nome,
        preco,
        descricao,
        imagem,
      });

      window.location.href = "/dashboard/produtos";
    } catch (error) {
      console.error("Erro ao atualizar produto:", error);
    }
  }

  async function handleExcluir() {
    if (!produto) {
      return;
    }

    try {
      await excluirProduto(produto.id);

      window.location.href = "/dashboard/produtos";
    } catch (error) {
      console.error("Erro ao excluir produto:", error);
    }
  }

  return (
    <section className="card flex flex-col w-full h-[85vh] bg-white border border-[#cbced3] rounded-2xl p-5 max-[600px]:p-3.75">
      <h2 className="text-lg font-semibold mb-2.5">Editar produto</h2>

      <form className="flex flex-col gap-2.5">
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
          htmlFor="imagemProduto"
          className="w-full h-45 border-2 border-dashed border-[#ccc] rounded-[15px] flex justify-center items-center bg-[#fafafa] text-[#777] overflow-hidden cursor-pointer"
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
          id="imagemProduto"
          type="file"
          accept="image/*"
          hidden
          onChange={handleImagem}
        />

        <button
          type="button"
          onClick={handleSalvar}
          className="w-full bg-blue-600 text-white rounded-[10px] p-3.25"
        >
          Salvar produto
        </button>

        <button
          type="button"
          onClick={handleExcluir}
          className="w-full bg-red-600 text-white rounded-[10px] p-3.25"
        >
          Excluir produto
        </button>
      </form>
    </section>
  );
}
