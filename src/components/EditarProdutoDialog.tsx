import { useEffect, useState, type ChangeEvent } from "react";

import { atualizarProduto, excluirProduto, type Produto } from "@lib/products";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@components/ui/dialog";

interface EditarProdutoDialogProps {
  produto: Produto | null;
  aberto: boolean;
  fechar: () => void;
  atualizarLista?: () => void;
}

export default function EditarProdutoDialog({
  produto,
  aberto,
  fechar,
  atualizarLista,
}: EditarProdutoDialogProps) {
  const [nome, setNome] = useState("");
  const [preco, setPreco] = useState("");
  const [descricao, setDescricao] = useState("");
  const [imagem, setImagem] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!produto) {
      return;
    }

    setNome(produto.nome);
    setPreco(produto.preco);
    setDescricao(produto.descricao);
    setImagem(null);
    setPreview(produto.imagem);
  }, [produto]);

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

    const alterouDados =
      nome.trim() !== produto.nome ||
      preco.trim() !== produto.preco ||
      descricao.trim() !== produto.descricao ||
      imagem !== null;

    if (!alterouDados) {
      fechar();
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

      atualizarLista?.();

      fechar();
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

      atualizarLista?.();

      fechar();
    } catch (error) {
      console.error("Erro ao excluir produto:", error);
    }
  }

  return (
    <Dialog
      open={aberto}
      onOpenChange={(estado) => {
        if (!estado) {
          fechar();
        }
      }}
    >
      <DialogContent
        className="
          max-w-xl
          p-0
          overflow-hidden
          rounded-2xl
        "
      >
        <div
          className="
            flex
            flex-col
            bg-white
            p-5
          "
        >
          <DialogHeader>
            <DialogTitle
              className="
                text-lg
                font-semibold
                mb-2.5
              "
            >
              Editar produto
            </DialogTitle>
          </DialogHeader>

          <form
            className="
              flex
              flex-col
              gap-2.5
            "
          >
            <label className="text-[13px] text-slate-600">
              Nome do produto
            </label>

            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Pizza Portuguesa"
              className="
                w-full
                border
                border-slate-200
                rounded-[10px]
                p-3
                text-sm
                outline-none
              "
            />

            <label className="text-[13px] text-slate-600">Preço</label>

            <input
              value={preco}
              onChange={(e) => setPreco(e.target.value)}
              placeholder="R$ 0,00"
              className="
                w-full
                border
                border-slate-200
                rounded-[10px]
                p-3
                text-sm
                outline-none
              "
            />

            <label className="text-[13px] text-slate-600">Descrição</label>

            <textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Descrição do produto"
              className="
                w-full
                min-h-25
                resize-y
                border
                border-slate-200
                rounded-[10px]
                p-3
                text-sm
                outline-none
              "
            />

            <label
              htmlFor="imagemProduto"
              className="
                w-full
                h-45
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
                  alt="Preview"
                  className="
                    w-full
                    h-full
                    object-cover
                  "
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
              className="
                w-full
                rounded-[10px]
                bg-blue-600
                text-white
                p-3.25
                cursor-pointer
              "
            >
              Salvar produto
            </button>

            <button
              type="button"
              onClick={handleExcluir}
              className="
                w-full
                rounded-[10px]
                bg-red-600
                text-white
                p-3
                cursor-pointer
              "
            >
              Excluir produto
            </button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
