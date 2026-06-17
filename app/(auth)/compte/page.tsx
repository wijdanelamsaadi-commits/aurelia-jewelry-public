"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Heart,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  PackageCheck,
  UserRound,
} from "lucide-react";
import {
  createClient,
  fetchCommandesByClient,
  fetchProduitById,
  updateClient,
} from "@/lib/api";
import type { Client, Commande, Produit, StatutCommande } from "@/types";
import { clearStoredClientId, setStoredClientId } from "@/lib/client-storage";
import { FAVORITES_STORAGE_KEY } from "@/lib/favorites";
import { cn } from "@/lib/utils";
import { formatEuro } from "@/lib/format";
import { productImageUrl, shouldUnoptimizeImage } from "@/lib/product-images";
import { safeJsonParse } from "@/lib/safe-json";

const CLIENT_INFO_KEY = "clientInfo";
const LEGACY_CLIENT_INFO_KEY = "aurelia_client_info";
const FAVORITES_KEY = "favorites";

type Panel = "dashboard" | "commandes" | "adresses" | "favoris" | "profil";

type ProfileForm = {
  nom: string;
  email: string;
  telephone: string;
  ville: string;
};

const emptyProfile: ProfileForm = {
  nom: "",
  email: "",
  telephone: "",
  ville: "",
};

const navItems: Array<{
  id: Panel;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "dashboard", label: "TABLEAU DE BORD", icon: LayoutDashboard },
  { id: "commandes", label: "MES COMMANDES", icon: PackageCheck },
  { id: "adresses", label: "MES ADRESSES", icon: MapPin },
  { id: "favoris", label: "MES FAVORIS", icon: Heart },
  { id: "profil", label: "INFORMATIONS PERSONNELLES", icon: UserRound },
];

const statusMeta: Record<
  StatutCommande,
  { label: string; className: string }
> = {
  EN_PREPARATION: {
    label: "En préparation",
    className: "border-orange-400/35 bg-orange-500/10 text-orange-500",
  },
  EXPEDIEE: {
    label: "Expédiée",
    className: "border-blue-400/35 bg-blue-500/10 text-blue-500",
  },
  LIVREE: {
    label: "Livrée",
    className: "border-green-400/35 bg-green-500/10 text-green-500",
  },
  ANNULEE: {
    label: "Annulée",
    className: "border-red-400/35 bg-red-500/10 text-red-500",
  },
};

function readStoredClient(): Client | null {
  if (typeof window === "undefined") return null;

  for (const key of [CLIENT_INFO_KEY, LEGACY_CLIENT_INFO_KEY]) {
    const parsed = safeJsonParse<Partial<Client> | null>(
      localStorage.getItem(key),
      null,
    );
    if (!parsed?.id || !parsed.nom || !parsed.email) continue;
    return {
      id: Number(parsed.id),
      nom: String(parsed.nom),
      email: String(parsed.email),
      telephone: parsed.telephone ? String(parsed.telephone) : undefined,
      ville: parsed.ville ? String(parsed.ville) : undefined,
    };
  }

  return null;
}

function persistClient(client: Client) {
  localStorage.setItem(CLIENT_INFO_KEY, JSON.stringify(client));
  localStorage.setItem(LEGACY_CLIENT_INFO_KEY, JSON.stringify(client));
  setStoredClientId(client.id);
}

function readFavoriteIds(): number[] {
  if (typeof window === "undefined") return [];

  for (const key of [FAVORITES_KEY, FAVORITES_STORAGE_KEY]) {
    const parsed = safeJsonParse<unknown>(localStorage.getItem(key), []);
    if (!Array.isArray(parsed)) continue;
    return parsed.map(Number).filter(Number.isFinite);
  }

  return [];
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function sortCommandes(commandes: Commande[]) {
  return [...commandes].sort(
    (a, b) =>
      new Date(b.dateCreation).getTime() - new Date(a.dateCreation).getTime(),
  );
}

export default function ComptePage() {
  const [activePanel, setActivePanel] = useState<Panel>("dashboard");
  const [clientInfo, setClientInfo] = useState<Client | null>(null);
  const [profileForm, setProfileForm] = useState<ProfileForm>(emptyProfile);
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [favoriteProducts, setFavoriteProducts] = useState<Produit[]>([]);
  const [loadingClient, setLoadingClient] = useState(false);
  const [loadingCommandes, setLoadingCommandes] = useState(false);
  const [loadingFavorites, setLoadingFavorites] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const stored = readStoredClient();
    setClientInfo(stored);
    setFavoriteIds(readFavoriteIds());
    if (stored) {
      setProfileForm({
        nom: stored.nom,
        email: stored.email,
        telephone: stored.telephone ?? "",
        ville: stored.ville ?? "",
      });
    }
  }, []);

  useEffect(() => {
    if (!clientInfo?.id) {
      setCommandes([]);
      return;
    }

    let cancelled = false;
    setLoadingCommandes(true);

    fetchCommandesByClient(clientInfo.id)
      .then((data) => {
        if (!cancelled) setCommandes(sortCommandes(Array.isArray(data) ? data : []));
      })
      .catch(() => {
        if (!cancelled) {
          setCommandes([]);
          setMessage("Impossible de charger vos commandes.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingCommandes(false);
      });

    return () => {
      cancelled = true;
    };
  }, [clientInfo?.id]);

  useEffect(() => {
    if (!favoriteIds.length) {
      setFavoriteProducts([]);
      return;
    }

    let cancelled = false;
    setLoadingFavorites(true);

    Promise.allSettled(favoriteIds.map((id) => fetchProduitById(id)))
      .then((results) => {
        if (cancelled) return;
        setFavoriteProducts(
          results
            .filter(
              (result): result is PromiseFulfilledResult<Produit> =>
                result.status === "fulfilled",
            )
            .map((result) => result.value),
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingFavorites(false);
      });

    return () => {
      cancelled = true;
    };
  }, [favoriteIds]);

  const lastOrder = useMemo(() => commandes[0] ?? null, [commandes]);

  async function onAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoadingClient(true);
    setMessage(null);

    try {
      const created = await createClient({
        nom: profileForm.nom.trim(),
        email: profileForm.email.trim(),
        telephone: profileForm.telephone.trim() || undefined,
        ville: profileForm.ville.trim() || undefined,
      });
      persistClient(created);
      setClientInfo(created);
      setProfileForm({
        nom: created.nom,
        email: created.email,
        telephone: created.telephone ?? "",
        ville: created.ville ?? "",
      });
      setMessage("Bienvenue chez Aurélia. Votre espace est prêt.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible de créer votre espace client.",
      );
    } finally {
      setLoadingClient(false);
    }
  }

  async function onProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!clientInfo) return;

    setLoadingClient(true);
    setMessage(null);

    try {
      const updated = await updateClient(clientInfo.id, {
        nom: profileForm.nom.trim(),
        email: profileForm.email.trim(),
        telephone: profileForm.telephone.trim() || undefined,
        ville: profileForm.ville.trim() || undefined,
      });
      persistClient(updated);
      setClientInfo(updated);
      setMessage("Vos informations personnelles ont été mises à jour.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Mise à jour impossible.");
    } finally {
      setLoadingClient(false);
    }
  }

  function logout() {
    localStorage.removeItem(CLIENT_INFO_KEY);
    localStorage.removeItem(LEGACY_CLIENT_INFO_KEY);
    clearStoredClientId();
    setClientInfo(null);
    setCommandes([]);
    setFavoriteProducts([]);
    setProfileForm(emptyProfile);
    setActivePanel("dashboard");
    setMessage(null);
  }

  if (!clientInfo) {
    return (
      <div className="mx-auto flex min-h-[62vh] max-w-2xl items-center px-4 py-16">
        <section className="w-full border border-[color:var(--gold)]/15 bg-[rgb(var(--surface)/0.78)] p-7 shadow-[0_18px_60px_rgba(0,0,0,0.06)] sm:p-9">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[color:var(--gold)]">
            Mon compte
          </p>
          <h1 className="mt-3 font-heading text-4xl text-[rgb(var(--foreground))]">
            Connexion / inscription
          </h1>
          <p className="mt-3 text-sm leading-6 text-[rgb(var(--muted))]">
            Créez votre espace client pour suivre vos commandes, retrouver vos
            favoris et conserver vos informations de livraison.
          </p>
          <ProfileFormView
            form={profileForm}
            loading={loadingClient}
            submitLabel="CRÉER MON ESPACE"
            onSubmit={onAuthSubmit}
            onChange={(field, value) =>
              setProfileForm((current) => ({ ...current, [field]: value }))
            }
          />
          {message ? <p className="mt-5 text-sm text-[color:var(--gold)]">{message}</p> : null}
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="border border-[color:var(--gold)]/15 bg-[rgb(var(--surface)/0.72)] p-3 lg:sticky lg:top-28 lg:self-start">
          <nav className="space-y-1" aria-label="Navigation du compte">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActivePanel(id)}
                className={cn(
                  "flex w-full items-center gap-3 px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em] transition",
                  activePanel === id
                    ? "bg-[color:var(--gold)]/12 text-[color:var(--gold)]"
                    : "text-[rgb(var(--muted))] hover:bg-[color:var(--gold)]/8 hover:text-[rgb(var(--foreground))]",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.45} />
                <span>{label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center gap-3 px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.18em] text-[rgb(var(--muted))] transition hover:bg-red-500/10 hover:text-red-500"
            >
              <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.45} />
              <span>DÉCONNEXION</span>
            </button>
          </nav>
        </aside>

        <main className="min-w-0 border border-[color:var(--gold)]/15 bg-[rgb(var(--surface)/0.74)] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.05)] sm:p-8">
          {activePanel === "dashboard" ? (
            <DashboardPanel
              clientInfo={clientInfo}
              commandes={commandes}
              lastOrder={lastOrder}
              favoritesCount={favoriteIds.length}
              loading={loadingCommandes}
            />
          ) : null}

          {activePanel === "commandes" ? (
            <CommandesPanel commandes={commandes} loading={loadingCommandes} />
          ) : null}

          {activePanel === "adresses" ? <AdressesPanel clientInfo={clientInfo} /> : null}

          {activePanel === "favoris" ? (
            <FavorisPanel products={favoriteProducts} loading={loadingFavorites} />
          ) : null}

          {activePanel === "profil" ? (
            <section>
              <PanelTitle
                eyebrow="Compte"
                title="Informations personnelles"
                text="Mettez à jour les coordonnées associées à votre espace Aurélia."
              />
              <div className="max-w-xl">
                <ProfileFormView
                  form={profileForm}
                  loading={loadingClient}
                  submitLabel="METTRE À JOUR"
                  onSubmit={onProfileSubmit}
                  onChange={(field, value) =>
                    setProfileForm((current) => ({ ...current, [field]: value }))
                  }
                />
              </div>
              {message ? (
                <p className="mt-5 text-sm text-[color:var(--gold)]">{message}</p>
              ) : null}
            </section>
          ) : null}
        </main>
      </div>
    </div>
  );
}

function DashboardPanel({
  clientInfo,
  commandes,
  lastOrder,
  favoritesCount,
  loading,
}: {
  clientInfo: Client;
  commandes: Commande[];
  lastOrder: Commande | null;
  favoritesCount: number;
  loading: boolean;
}) {
  return (
    <section>
      <PanelTitle
        eyebrow="Tableau de bord"
        title={`Bonjour, ${clientInfo.nom}`}
        text="Bienvenue dans votre espace personnel."
      />

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Commandes" value={loading ? "..." : String(commandes.length)} />
        <StatCard label="Favoris" value={String(favoritesCount)} />
        <StatCard label="Adresses" value="1" />
      </div>

      <section className="mt-10">
        <h2 className="font-heading text-2xl text-[rgb(var(--foreground))]">
          Dernière commande
        </h2>
        {loading ? (
          <LoadingLine label="Chargement de vos commandes..." />
        ) : lastOrder ? (
          <div className="mt-5 grid gap-5 border border-[color:var(--gold)]/15 bg-[rgb(var(--surface-muted)/0.35)] p-5 sm:grid-cols-[96px_1fr_auto] sm:items-center">
            <div className="relative h-24 w-24 overflow-hidden border border-[color:var(--gold)]/15 bg-black/20">
              <Image
                src={
                  lastOrder.lignes[0]
                    ? productImageUrl(lastOrder.lignes[0].produit)
                    : "/images/placeholder-jewelry.jpg"
                }
                alt=""
                fill
                className="object-cover"
                sizes="96px"
                unoptimized={
                  lastOrder.lignes[0]
                    ? shouldUnoptimizeImage(
                        productImageUrl(lastOrder.lignes[0].produit),
                      )
                    : false
                }
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-medium text-[rgb(var(--foreground))]">
                  Commande #{lastOrder.id}
                </p>
                <StatusBadge status={lastOrder.statut} />
              </div>
              <p className="mt-1 text-sm text-[rgb(var(--muted))]">
                {formatDate(lastOrder.dateCreation)}
              </p>
              <p className="mt-2 font-heading text-2xl text-[color:var(--gold)]">
                {formatEuro(lastOrder.total)}
              </p>
            </div>
            <Link
              href={`/compte?commande=${lastOrder.id}`}
              className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--gold)] hover:underline"
            >
              VOIR MA COMMANDE
            </Link>
          </div>
        ) : (
          <EmptyPanel text="Aucune commande pour le moment." />
        )}
      </section>
    </section>
  );
}

function CommandesPanel({
  commandes,
  loading,
}: {
  commandes: Commande[];
  loading: boolean;
}) {
  return (
    <section>
      <PanelTitle
        eyebrow="Historique"
        title="Mes commandes"
        text="Retrouvez ici toutes les commandes enregistrées avec votre compte."
      />

      {loading ? (
        <LoadingLine label="Chargement de vos commandes..." />
      ) : commandes.length ? (
        <div className="mt-8 overflow-x-auto border border-[color:var(--gold)]/15">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-[color:var(--gold)]/15 text-[10px] font-semibold uppercase tracking-[0.22em] text-[rgb(var(--muted))]">
              <tr>
                <th className="px-4 py-4">ID</th>
                <th className="px-4 py-4">Date</th>
                <th className="px-4 py-4">Statut</th>
                <th className="px-4 py-4 text-right">Total</th>
                <th className="px-4 py-4 text-right">Détail</th>
              </tr>
            </thead>
            <tbody>
              {commandes.map((commande) => (
                <tr
                  key={commande.id}
                  className="border-b border-[color:var(--gold)]/10 last:border-0"
                >
                  <td className="px-4 py-4 text-[rgb(var(--foreground))]">
                    #{commande.id}
                  </td>
                  <td className="px-4 py-4 text-[rgb(var(--muted))]">
                    {formatDate(commande.dateCreation)}
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge status={commande.statut} />
                  </td>
                  <td className="px-4 py-4 text-right font-medium text-[rgb(var(--foreground))]">
                    {formatEuro(commande.total)}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <Link
                      href={`/compte?commande=${commande.id}`}
                      className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--gold)] hover:underline"
                    >
                      VOIR DÉTAIL
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyPanel text="Vous n'avez pas encore passé de commande." />
      )}
    </section>
  );
}

function FavorisPanel({
  products,
  loading,
}: {
  products: Produit[];
  loading: boolean;
}) {
  return (
    <section>
      <PanelTitle
        eyebrow="Sélection"
        title="Mes favoris"
        text="Les pièces que vous avez gardées près de vous."
      />

      {loading ? (
        <LoadingLine label="Chargement de vos favoris..." />
      ) : products.length ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <Link
              key={product.id}
              href={`/produit/${product.id}`}
              className="group border border-[color:var(--gold)]/15 bg-[rgb(var(--surface-muted)/0.3)] p-3 transition hover:border-[color:var(--gold)]/45"
            >
              <div className="relative aspect-square overflow-hidden bg-black/20">
                <Image
                  src={productImageUrl(product)}
                  alt={product.nom}
                  fill
                  className="object-cover transition duration-500 group-hover:scale-105"
                  sizes="(max-width:640px) 100vw, 33vw"
                  unoptimized={shouldUnoptimizeImage(productImageUrl(product))}
                />
              </div>
              <p className="mt-4 font-heading text-xl text-[rgb(var(--foreground))]">
                {product.nom}
              </p>
              <p className="mt-1 text-xs text-[rgb(var(--muted))]">
                {product.matiere}
              </p>
              <p className="mt-2 text-sm font-medium text-[color:var(--gold)]">
                {formatEuro(product.prix)}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyPanel text="Aucun favori enregistré pour le moment." />
      )}
    </section>
  );
}

function AdressesPanel({ clientInfo }: { clientInfo: Client }) {
  return (
    <section>
      <PanelTitle
        eyebrow="Livraison"
        title="Mes adresses"
        text="Adresse principale enregistrée pour vos prochaines commandes."
      />
      <div className="mt-8 max-w-xl border border-[color:var(--gold)]/15 bg-[rgb(var(--surface-muted)/0.32)] p-6">
        <p className="font-medium text-[rgb(var(--foreground))]">{clientInfo.nom}</p>
        <p className="mt-2 text-sm text-[rgb(var(--muted))]">
          {clientInfo.ville || "Ville non renseignée"}
        </p>
        <p className="mt-1 text-sm text-[rgb(var(--muted))]">
          {clientInfo.telephone || "Téléphone non renseigné"}
        </p>
      </div>
    </section>
  );
}

function ProfileFormView({
  form,
  loading,
  submitLabel,
  onSubmit,
  onChange,
}: {
  form: ProfileForm;
  loading: boolean;
  submitLabel: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onChange: (field: keyof ProfileForm, value: string) => void;
}) {
  const fields: Array<{
    id: keyof ProfileForm;
    label: string;
    type?: string;
    required?: boolean;
  }> = [
    { id: "nom", label: "Nom complet", required: true },
    { id: "email", label: "Email", type: "email", required: true },
    { id: "telephone", label: "Téléphone" },
    { id: "ville", label: "Ville", required: true },
  ];

  return (
    <form onSubmit={onSubmit} className="mt-7 grid gap-5 sm:grid-cols-2">
      {fields.map((field) => (
        <label key={field.id} className="block">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[rgb(var(--muted))]">
            {field.label}
          </span>
          <input
            type={field.type ?? "text"}
            required={field.required}
            value={form[field.id]}
            onChange={(event) => onChange(field.id, event.target.value)}
            className="mt-2 w-full border border-[color:var(--gold)]/25 bg-[rgb(var(--surface-muted)/0.38)] px-4 py-3 text-sm text-[rgb(var(--foreground))] outline-none transition focus:border-[color:var(--gold)]"
          />
        </label>
      ))}
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 border border-[color:var(--gold)] bg-[color:var(--gold)] px-6 py-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#0A0A0A] transition hover:bg-[color:var(--gold)]/90 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

function PanelTitle({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text: string;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[color:var(--gold)]">
        {eyebrow}
      </p>
      <h1 className="mt-3 font-heading text-4xl text-[rgb(var(--foreground))]">
        {title}
      </h1>
      <p className="mt-2 text-sm text-[rgb(var(--muted))]">{text}</p>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-[color:var(--gold)]/15 bg-[rgb(var(--surface-muted)/0.34)] p-6 text-center">
      <p className="font-heading text-4xl text-[color:var(--gold)]">{value}</p>
      <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[rgb(var(--muted))]">
        {label}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: StatutCommande }) {
  const meta = statusMeta[status] ?? {
    label: status,
    className: "border-[color:var(--gold)]/25 bg-[color:var(--gold)]/10 text-[color:var(--gold)]",
  };

  return (
    <span
      className={cn(
        "inline-flex border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em]",
        meta.className,
      )}
    >
      {meta.label}
    </span>
  );
}

function LoadingLine({ label }: { label: string }) {
  return (
    <p className="mt-6 inline-flex items-center gap-2 text-sm text-[rgb(var(--muted))]">
      <Loader2 className="h-4 w-4 animate-spin text-[color:var(--gold)]" />
      {label}
    </p>
  );
}

function EmptyPanel({ text }: { text: string }) {
  return (
    <div className="mt-8 border border-[color:var(--gold)]/15 bg-[rgb(var(--surface-muted)/0.24)] p-6 text-sm text-[rgb(var(--muted))]">
      {text}
    </div>
  );
}
