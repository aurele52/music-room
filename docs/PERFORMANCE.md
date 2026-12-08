# Music Room - Rapport de performances

## Benchmark final

Date : 2026-11-27T12:34:18.551Z

## Environnement

Configuration du VPS documentee lors des tests :

- Linux x86_64
- AMD EPYC-Genoa
- 2 vCPU
- 3,7 Gio de RAM
- Node.js, Express, Prisma et PostgreSQL

Le JSON final ne contient pas de releve materiel distinct.

## Resultats

- Dernier palier stable : 500 clients
- Requetes executees : 42696
- Erreurs : 0
- Comptes crees : 500

| Service | Clients | Requetes | Erreurs | p50 (ms) | p95 (ms) | p99 (ms) | req/s |
|---|---:|---:|---:|---:|---:|---:|---:|
| vote | 1 | 12 | 0 | 7 | 45 | 45 | 102 |
| playlist | 1 | 12 | 0 | 6 | 9 | 9 | 169 |
| session | 1 | 12 | 0 | 5 | 7 | 7 | 199 |
| vote | 5 | 60 | 0 | 14 | 47 | 62 | 279 |
| playlist | 5 | 60 | 0 | 12 | 18 | 22 | 400 |
| session | 5 | 60 | 0 | 9 | 24 | 27 | 441 |
| vote | 10 | 120 | 0 | 18 | 28 | 30 | 482 |
| playlist | 10 | 120 | 0 | 24 | 40 | 44 | 382 |
| session | 10 | 120 | 0 | 20 | 42 | 51 | 441 |
| vote | 20 | 240 | 0 | 28 | 37 | 43 | 677 |
| playlist | 20 | 240 | 0 | 32 | 39 | 44 | 614 |
| session | 20 | 240 | 0 | 27 | 34 | 42 | 708 |
| vote | 50 | 600 | 0 | 76 | 107 | 115 | 633 |
| playlist | 50 | 600 | 0 | 87 | 166 | 179 | 526 |
| session | 50 | 600 | 0 | 65 | 88 | 91 | 738 |
| vote | 100 | 1200 | 0 | 127 | 157 | 173 | 771 |
| playlist | 100 | 1200 | 0 | 176 | 224 | 232 | 550 |
| session | 100 | 1200 | 0 | 153 | 269 | 290 | 605 |
| vote | 200 | 2400 | 0 | 304 | 406 | 428 | 631 |
| playlist | 200 | 2400 | 0 | 418 | 522 | 555 | 464 |
| session | 200 | 2400 | 0 | 329 | 397 | 406 | 604 |
| vote | 300 | 3600 | 0 | 473 | 550 | 564 | 623 |
| playlist | 300 | 3600 | 0 | 486 | 570 | 606 | 600 |
| session | 300 | 3600 | 0 | 438 | 509 | 521 | 676 |
| vote | 500 | 6000 | 0 | 716 | 852 | 925 | 675 |
| playlist | 500 | 6000 | 0 | 843 | 930 | 952 | 584 |
| session | 500 | 6000 | 0 | 715 | 853 | 905 | 698 |

## Ressources du processus API

- Echantillons : 350
- CPU moyen : 105.8 %
- CPU maximum : 130.4 %
- RAM moyenne : 272.5 Mio
- RAM maximum : 310.0 Mio

100 % CPU correspond a un coeur logique.

## Interpretation

Le dernier palier teste et stable est de 500 clients HTTP concurrents.

La latence p95 maximale est de 930 ms.

Ce benchmark ne demontre pas une capacite maximale
absolue ni une charge de production representative.
La consommation indiquee concerne le processus API
et non l'ensemble du systeme.

## Reproduction

- Script : `api/scripts/load-final.mjs`
- Resultats : `docs/benchmarks/final-load.json`

Utiliser exclusivement une base de test isolee.
