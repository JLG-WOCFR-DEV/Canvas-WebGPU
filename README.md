<!-- readme-explicatif-fr -->

# Canvas WebGPU · Onze interfaces sur un canvas

Explorer des interfaces métier, dont un calendrier continu, un tableur de dépendances et un studio de panneaux ajourés.

*Version documentée sur la branche `main`, révision `77db745b`.*

![Vue bureau du calendrier à l’échelle de la semaine](docs/readme/01-apercu.webp)

*Vue bureau du calendrier à l’échelle de la semaine* [Source](https://github.com/JLG-WOCFR-DEV/Canvas-WebGPU/blob/77db745b1c36c8386f166404b8e497a7ca9ffc3b/calendar/captures/semaine-bureau.png)

![Scène du studio de perforation](docs/readme/02-apercu.webp)

*Scène du studio de perforation* [Source](https://github.com/JLG-WOCFR-DEV/Canvas-WebGPU/blob/77db745b1c36c8386f166404b8e497a7ca9ffc3b/perfo/captures/p16-studio.png)

## L’idée centrale

Le moteur conserve la scène et la caméra. Le calendrier change le niveau de détail des tuiles dans un espace continu et garde le repère du zoom.

## Suivre le code

- [`index.html`](https://github.com/JLG-WOCFR-DEV/Canvas-WebGPU/blob/77db745b1c36c8386f166404b8e497a7ca9ffc3b/index.html)
- [`demos/grid.html`](https://github.com/JLG-WOCFR-DEV/Canvas-WebGPU/blob/77db745b1c36c8386f166404b8e497a7ca9ffc3b/demos/grid.html)
- [`demos/perfo.html`](https://github.com/JLG-WOCFR-DEV/Canvas-WebGPU/blob/77db745b1c36c8386f166404b8e497a7ca9ffc3b/demos/perfo.html)
- [`demos/compare.html`](https://github.com/JLG-WOCFR-DEV/Canvas-WebGPU/blob/77db745b1c36c8386f166404b8e497a7ca9ffc3b/demos/compare.html)

## Stack technique

HTML autonome, JavaScript, WebGPU et WGSL, accompagné de bancs Node/Playwright.

## Une caméra pour passer de l’année au jour

Le calendrier a un repère unique. Quand on zoome, la caméra change d’échelle autour du point regardé. Les tuiles peuvent alors porter une autre densité de détails. Déplacer le pointeur sur un jour avant de zoomer permet de vérifier si ce jour reste sous le pointeur pendant la transition.

Dans la démo tableur, chaque formule dépend de cellules en amont et peut servir à d’autres formules en aval. Le diagnostic met en évidence le trajet du recalcul. Une modification peut donc toucher une formule à plusieurs liens de la cellule saisie.

## Essayer

Ouvrir le menu sous `localhost`, puis zoomer de l’année au jour dans le calendrier. Dans le tableur, changer une cellule et suivre la propagation du recalcul.

Servir le dossier et ouvrir la page du menu dans un navigateur compatible WebGPU.

```sh
python -m http.server 8000
```

## Pour aller plus loin

- [Guide d’origine](README-GUIDE.md)
- [Tutoriel Nodevember de yapitw, modèle éditorial](https://github.com/yapitw/nodevember/blob/main/2026/day02-furniture-v3-corner/tutorial/README.md)
