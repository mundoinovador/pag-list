import { observarUsuario, validarCliente, logout } from "@lib/auth";

export function observarLargura(setWidth: (width: number) => void): () => void {
  function handleResize() {
    setWidth(window.innerWidth);
  }

  handleResize();

  window.addEventListener("resize", handleResize);

  return () => {
    window.removeEventListener("resize", handleResize);
  };
}

export function isDesktop(width: number): boolean {
  return width >= 700;
}

export function iniciarDashboard() {
  return observarUsuario(async (user) => {
    if (!user) {
      window.location.href = "/";
      return;
    }

    const autorizado = await validarCliente(user);

    if (!autorizado) {
      await logout();

      window.location.href = "/";

      return;
    }

    console.log("Usuário autorizado:", user.email);
  });
}

export async function logoutDashboard(): Promise<void> {
  await logout();

  window.location.href = "/";
}
