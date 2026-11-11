import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { validarSessao } from "@/lib/admin-auth";
import AdminDashboard from "./dashboard";

async function AdminContent() {
  await connection();

  const cookieStore = await cookies();
  const token = cookieStore.get("admin_session")?.value;

  if (!validarSessao(token)) {
    redirect("/admin/login");
  }

  return <AdminDashboard />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<p>Carregando painel administrativo...</p>}>
      <AdminContent />
    </Suspense>
  );
}