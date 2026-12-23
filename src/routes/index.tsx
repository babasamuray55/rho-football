import { createFileRoute } from "@tanstack/react-router";
import { Desk } from "@/components/desk";
import { getDesk } from "@/lib/football/desk";

export const Route = createFileRoute("/")({
  loader: () => getDesk(),
  component: Home,
  pendingComponent: Pending,
});

function Pending() {
  return (
    <main className="grid min-h-screen place-items-center bg-bg px-6 text-center">
      <p className="font-mono text-sm tracking-widest text-muted">RHO masayı kuruyor</p>
    </main>
  );
}

function Home() {
  const data = Route.useLoaderData();
  return <Desk data={data} />;
}
