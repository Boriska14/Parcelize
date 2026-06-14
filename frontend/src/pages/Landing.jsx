import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Plane, PackageCheck, ShieldCheck, MessagesSquare, Star, ArrowRight, Globe2 } from "lucide-react";

const HERO_IMG =
  "https://images.unsplash.com/photo-1504150558240-0b4fd8946624?crop=entropy&cs=srgb&fm=jpg&q=85&w=1400";
const PARCEL_IMG =
  "https://images.unsplash.com/photo-1541544181051-e46607bc22a4?crop=entropy&cs=srgb&fm=jpg&q=85&w=900";
const CITY_IMG =
  "https://images.unsplash.com/photo-1765475467677-579353b25ce0?crop=entropy&cs=srgb&fm=jpg&q=85&w=900";

export default function Landing() {
  return (
    <div className="pt-16">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-secondary/40" />
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24 grid grid-cols-12 gap-6">
          <div className="col-span-12 lg:col-span-7 space-y-7">
            <Badge variant="secondary" className="rounded-full uppercase tracking-[0.2em] text-[10px] py-1">
              co-shipping de confiance
            </Badge>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black leading-[0.95] tracking-tight">
              Vos colis voyagent <br />
              <span className="text-accent">avec de vrais voyageurs.</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-xl leading-relaxed">
              Parcelize met en relation des voyageurs et des expéditeurs entre la France, l'Europe et l'Afrique
              de l'Ouest. Paiement bloqué jusqu'à livraison. Identités vérifiées.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full px-6" data-testid="hero-cta-send">
                <Link to="/trips">
                  Envoyer un colis <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-full px-6" data-testid="hero-cta-travel">
                <Link to="/publish">Devenir voyageur</Link>
              </Button>
            </div>
            <div className="flex items-center gap-6 pt-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-accent" /> Paiement sous séquestre
              </span>
              <span className="inline-flex items-center gap-2">
                <Star className="w-4 h-4 text-accent" /> Notation 1–5 ★
              </span>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-5 relative">
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden border border-border shadow-xl">
              <img src={HERO_IMG} alt="Voyageur" className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <div className="text-xs uppercase tracking-widest opacity-80">Aujourd'hui</div>
                <div className="font-display text-2xl font-bold">Paris → Dakar</div>
                <div className="text-sm opacity-90">12 kg disponibles • 8 €/kg</div>
              </div>
            </div>
            <div className="absolute -bottom-4 -left-4 hidden sm:block bg-card border border-border rounded-2xl p-3 shadow-lg w-48">
              <div className="flex items-center gap-2">
                <PackageCheck className="w-5 h-5 text-accent" />
                <div>
                  <div className="text-sm font-semibold">Livré en sécurité</div>
                  <div className="text-[11px] text-muted-foreground">avec photo &amp; ID masqués</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-4">
            <Badge variant="outline" className="rounded-full uppercase tracking-[0.2em] text-[10px]">
              Comment ça marche
            </Badge>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-3 leading-tight">
              Trois étapes simples. <br />Zéro mauvaise surprise.
            </h2>
          </div>
          <div className="col-span-12 md:col-span-8 grid sm:grid-cols-3 gap-4">
            {[
              { n: "01", t: "Publiez ou cherchez", d: "Voyageurs : annoncez votre trajet. Expéditeurs : trouvez le bon vol.", i: Plane },
              { n: "02", t: "Réservez & payez", d: "Le montant est bloqué — votre voyageur n'est payé qu'à la livraison.", i: ShieldCheck },
              { n: "03", t: "Livraison & note", d: "Le destinataire confirme, la mission se clôt avec une note 1–5 ★.", i: Star },
            ].map(({ n, t, d, i: I }) => (
              <div key={n} className="rounded-2xl border border-border bg-card p-5 hover:border-accent/60 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-muted-foreground">{n}</span>
                  <I className="w-5 h-5 text-accent" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold">{t}</h3>
                <p className="text-sm text-muted-foreground mt-1">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BENTO FEATURES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 md:col-span-7 rounded-3xl overflow-hidden border border-border relative min-h-[280px]">
            <img src={CITY_IMG} alt="Ville africaine" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-tr from-black/70 via-black/30 to-transparent" />
            <div className="relative p-8 sm:p-10 h-full flex flex-col justify-end text-white max-w-md">
              <Globe2 className="w-6 h-6 mb-3 opacity-90" />
              <h3 className="font-display text-2xl sm:text-3xl font-bold">De la France à Dakar, Abidjan, Bamako.</h3>
              <p className="text-sm opacity-90 mt-2">Une diaspora connectée, des colis qui arrivent vite — sans intermédiaire opaque.</p>
            </div>
          </div>
          <div className="col-span-12 md:col-span-5 grid grid-rows-2 gap-4">
            <div className="rounded-3xl border border-border bg-card p-6">
              <MessagesSquare className="w-6 h-6 text-accent" />
              <h3 className="font-display text-xl font-bold mt-3">Chat intégré</h3>
              <p className="text-sm text-muted-foreground mt-1">Discutez avec votre voyageur ou expéditeur, sans partager vos contacts.</p>
            </div>
            <div className="rounded-3xl border border-border bg-card p-6 relative overflow-hidden">
              <img src={PARCEL_IMG} alt="Colis" className="absolute right-0 bottom-0 w-32 h-32 object-cover rounded-tl-3xl opacity-90" />
              <ShieldCheck className="w-6 h-6 text-accent" />
              <h3 className="font-display text-xl font-bold mt-3">Identité vérifiée</h3>
              <p className="text-sm text-muted-foreground mt-1">Passeport, CNI ou titre de séjour — selon votre pays. Numéros masqués.</p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="h-7 w-7 rounded-lg bg-primary text-primary-foreground grid place-items-center font-display font-black">P</span>
            <span>© {new Date().getFullYear()} Parcelize</span>
          </div>
          <div className="text-xs">Démo : paiements simulés. Aucune transaction réelle.</div>
        </div>
      </footer>
    </div>
  );
}
