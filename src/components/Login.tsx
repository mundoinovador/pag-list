import type { ReactNode } from "react";
import { useState } from "react";

import { loginGoogle, validarCliente, logout } from "@lib/auth";

export default function Login(): ReactNode {
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    try {
      setLoading(true);

      const resultado = await loginGoogle();

      const autorizado = await validarCliente(resultado.user);

      if (!autorizado) {
        await logout();

        alert("Usuário sem permissão");
        return;
      }

      window.location.href = "/dashboard";
    } catch (error) {
      console.error("Erro no login:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center md:p-6 sm:p-8">
      <section className="flex w-full max-w-155 flex-col items-center rounded-2xl border border-white/20 bg-white/10 md:px-6 md:py-10 text-center md:shadow-[0_12px_35px_rgba(0,0,0,.2)] backdrop-blur-md max-[480px]:px-4.5 max-[480px]:py-8">
        <img
          src="/logo-pag-list.jpg"
          alt="Logo da plataforma"
          className="
          w-40
        "
        />
        <h1 className="mb-1 text-[clamp(1.8rem,3vw,2rem)] font-bold leading-tight">
          Bem-vindo
          <br />
          administradores
        </h1>

        <p className="mb-6 text-base text-[#42464b] max-[480px]:text-[15px]">
          Gerencie seu catálogo com praticidade e segurança.
        </p>

        <button
          id="googleLogin"
          type="button"
          disabled={loading}
          onClick={handleLogin}
          className="
                flex items-center justify-center gap-2
                rounded-full
                border border-[#242424]
                px-8 py-3
                font-bold
                text-[#0d1017]
                transition-transform
                hover:-translate-y-0.5

                sm:px-12
                md:px-20
                cursor-pointer
            "
        >
          {loading ? "Entrando..." : "Continuar com Google"}
          <img src="google-logo.png" alt="" className="h-7.5 w-7.5" />
        </button>
      </section>
    </main>
  );
}
