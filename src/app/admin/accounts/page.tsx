import { AccountsManager } from "@/components/accounts-manager";
import { getSession } from "@/lib/auth";
import { getAccountDirectory } from "@/lib/queries";
import { redirect } from "next/navigation";

export default async function AdminAccountsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/dashboard");

  const accounts = await getAccountDirectory();

  return <AccountsManager accounts={accounts} currentAdminId={session.id} />;
}
