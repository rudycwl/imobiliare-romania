import { esteAdmin } from "@/lib/fondatori";
import { MeniuCont } from "./MeniuCont";

/** Așază meniul contului lângă conținutul paginii. */
export function CadruCont({ u, children }: { u: { tip: string; email: string | null; agentieConfirmata?: boolean }; children: React.ReactNode }) {
  return (
    <div className="cadru-cont">
      <MeniuCont agentie={u.tip === "agentie" && u.agentieConfirmata !== false} dezvoltator={u.tip === "dezvoltator"} admin={esteAdmin(u.email)} />
      <div className="continut-cont">{children}</div>
    </div>
  );
}
