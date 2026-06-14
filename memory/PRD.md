# Parcelize — PRD (auto-généré)

## Problem Statement
Application web complète mettant en relation **voyageurs** (transportant des colis contre rémunération entre pays) et **expéditeurs**. Cible: diaspora France/UE ↔ Afrique de l'Ouest.

## Tech Stack
- Backend: FastAPI + MongoDB (Motor)
- Frontend: React 19 + Tailwind + Shadcn UI
- Auth: JWT (cookie httpOnly + Bearer fallback)
- Paiement: simulation (Carte, Orange Money, MTN, Wave) — séquestre logique côté backend
- Photos: Base64 compressé côté client (max 1280px, JPEG 0.78)

## Personas
1. **Voyageur** publie un voyage (route, dates, capacité, prix/kg)
2. **Expéditeur** trouve un voyage, crée une demande de colis, paie, suit, confirme livraison, note

## Core Features (v1 — done Feb 2026)
- Auth complet (register, login, logout, me) avec JWT cookie
- Publier un voyage, lister & filtrer les voyages
- Créer un colis (formulaire + estimation coût + identité dynamique + photo + consentements)
- Avertissement légal modal (armes, drogues, espèces >1000€)
- Identité adaptative par pays (UE→passeport, Afrique de l'Ouest→CNI, hors UE→titre de séjour)
- Numéros d'identité masqués dans les réponses API (XYZ***)
- Flou optionnel sur photo
- Workflow mission: pending_payment → paid → accepted → in_transit → delivered → completed
- Paiement bloqué (séquestre) libéré uniquement après confirmation de livraison
- Messagerie 1:1 expéditeur ↔ voyageur (polling 4s)
- Notation 1–5★ post-livraison + agrégat sur profil voyageur
- Dashboard avec onglets (Mes envois, Demandes reçues, Mes voyages)
- Mode sombre/clair (toggle dans header)
- Comptes démo seedés au démarrage

## Backlog
### P1
- Intégration Stripe réelle (test mode) + webhooks pour vrai escrow
- Object Storage Emergent pour photos (au lieu de base64 en DB)
- Google Auth (Emergent-managed) en alternative
- Notifications push / email (Resend / SendGrid)

### P2
- Filtres avancés (date range, prix max, note min)
- Pagination, recherche full-text
- Profil public voyageur avec historique anonymisé
- KYC réel (vérification automatique de pièce d'identité)
- Multi-langue (EN/FR/ES)
- Mobile app (React Native)

## Demo Accounts
Voir `/app/memory/test_credentials.md`
