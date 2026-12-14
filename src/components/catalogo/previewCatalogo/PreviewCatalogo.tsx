import HeaderDashboard from "@components/HeaderDashboard";
import { logoutDashboard } from "@lib/dashboard";
import type { ReactNode } from "react";

export default function PreviewCatalogo({
  children,
}: {
  children: ReactNode;
}): ReactNode {
  async function logoutEvent(): Promise<void> {
    await logoutDashboard();
  }

  return (
    <div className="flex flex-col">
      <HeaderDashboard logoutEvent={logoutEvent} />

      <div className="flex px-8 gap-24">
        <div className="w-[60%]">
          <h2>Preview</h2>

          <div className="flex border rounded">{children}</div>
        </div>

        <div className="w-[50%]">
          <h2>Alterar propriedades</h2>

          <div className="w-full h-screen border rounded"></div>
        </div>
      </div>
    </div>
  );
}
