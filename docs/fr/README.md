# Version Helper for Git

[繁體中文](../../README.md) · [简体中文](../zh-CN/README.md) · [English](../en/README.md) · [日本語](../ja/README.md) · [한국어](../ko/README.md) · [Deutsch](../de/README.md) · [Español](../es/README.md) · **Français** · [Italiano](../it/README.md) · [Português (Brasil)](../pt-BR/README.md) · [Русский](../ru/README.md) · [Tiếng Việt](../vi/README.md) · [ไทย](../th/README.md) · [Bahasa Indonesia](../id/README.md) <!-- languages -->

Conservez toutes les versions de votre dossier et revenez dans le passé quand vous voulez. L’app est faite pour les personnes qui ne connaissent rien à la programmation : tout se fait à la souris, sans aucune commande à taper.

Fini les « final », « final 2 » et « vraiment final ». Si quelque chose tourne mal, vous retrouvez l’état d’avant. Et vous pouvez essayer autre chose sans abîmer les fichiers d’origine.

## Téléchargement

| Votre ordinateur | Fichier d’installation |
| --- | --- |
| Mac (puce Apple M1 ou plus récente, macOS 13 ou ultérieur) | **[Télécharger pour Mac](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-mac-arm64.dmg)** (185 Mo) |
| Windows 10 ou 11 (64 bits) | **[Télécharger pour Windows](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-win-x64.exe)** (153 Mo) |

L’app est gratuite et il n’est pas nécessaire d’installer Git à part. Les Mac à puce Intel ne sont pas pris en charge pour le moment.

L’app existe en 14 langues : 繁體中文, 简体中文, English, 日本語, 한국어, Deutsch, Español, Français, Italiano, Português (Brasil), Русский, Tiếng Việt, ไทย, Bahasa Indonesia. À la première ouverture, elle suit la langue de votre ordinateur. Vous pouvez ensuite la changer dans « Réglages ».

**C’est votre première fois ?** Suivez pas à pas le [guide illustré](guide.md), en commençant par l’installation. Vous pouvez aussi le [télécharger en PDF](https://github.com/boatman3132/version-helper-for-git/raw/main/docs/fr/VersionHelper-guide.pdf) pour l’imprimer ou le partager.

> **Ceci est une version de test.** Essayez-la d’abord avec un dossier d’entraînement. Sous Windows, l’installation et la mise à jour automatique ont été vérifiées sur un véritable ordinateur, mais les autres fonctions n’ont pas encore été entièrement testées. En cas de problème, [dites-le-nous](https://github.com/boatman3132/version-helper-for-git/issues).

![Historique : toutes les versions enregistrées sont là et vous pouvez revenir à chacune d’elles](history.webp)

### Installer sur un Mac

1. Ouvrez le fichier téléchargé et faites glisser « Version Helper for Git » dans « Applications ».
2. Ouvrez-la depuis « Applications ». Le Mac indique que l’app n’a pas été ouverte. Cliquez sur **« OK »**, pas sur « Placer dans la corbeille ».
3. Ouvrez « Réglages Système », puis « Confidentialité et sécurité », descendez jusqu’à « Sécurité » et cliquez sur **« Ouvrir quand même »**. Si la question est posée à nouveau, cliquez encore sur **« Ouvrir quand même »** et saisissez le mot de passe de ce Mac.

Ce n’est nécessaire qu’à la première ouverture après chaque installation.

### Installer sous Windows

1. Double-cliquez sur le fichier téléchargé. L’app s’installe et s’ouvre toute seule. Si le navigateur signale que ce fichier est rarement téléchargé, choisissez de le conserver.
2. Si un écran de protection bleu apparaît, cliquez sur **« Informations complémentaires »**, puis sur **« Exécuter quand même »**.
3. Par la suite, vous pouvez aussi faire un clic droit sur n’importe quel dossier et choisir « Ouvrir avec Version Helper » (sous Windows 11, cliquez d’abord sur le dernier élément du menu, qui affiche plus d’options).

Sur certains ordinateurs Windows 11, le contrôle intelligent des applications (Smart App Control) est activé. Il bloque complètement les logiciels non signés, sans proposer **« Exécuter quand même »**. L’app ne peut pas y être installée pour le moment.

### Pourquoi un avertissement de sécurité ?

Seuls les logiciels dont l’éditeur a payé une signature Apple et Microsoft s’ouvrent sans avertissement. Cette version de test gratuite n’est pas encore signée. Téléchargez-la uniquement depuis cette page. Tout le code est public ici : en cas de doute, demandez à une personne qui sait programmer d’y jeter un œil.

### Mises à jour

Quand une nouvelle version est disponible, l’app vous le propose à l’ouverture. Cliquez sur « Mettre à jour » : elle se télécharge et s’installe toute seule. Vos projets et vos réglages sont conservés. Vous pouvez aussi choisir de toujours mettre à jour automatiquement, ou désactiver la vérification dans « Réglages ».

La version 0.3.1 et les précédentes n’ont pas cette fonction. Téléchargez le nouveau fichier d’installation et installez l’app à nouveau.

## Premiers pas

1. Choisissez un dossier ou faites-le glisser dans la fenêtre, puis cliquez sur « Commencer ».
2. Après avoir modifié vos fichiers, regardez ce qui a changé dans « Enregistrer des versions », écrivez une courte description et cliquez sur « Enregistrer cette version ». La première fois, on vous demande votre nom, que vous pourrez changer dans « Réglages ».
3. Pour revenir dans le passé, choisissez une version dans « Historique » et cliquez sur « Aller à cette version » pour voir comment c’était. Vous pouvez ensuite revenir à la dernière version. Si vous voulez vraiment reprendre l’ancien contenu, cliquez sur « Restaurer cette version ».
4. Vous pouvez étiqueter les versions importantes. Quand il y en a beaucoup, utilisez la recherche dans « Historique » : elle trouve les étiquettes, les descriptions, les noms de fichiers, les dates et le texte modifié, y compris dans les fichiers Word, Excel et PDF.

Le [guide](guide.md) montre chaque étape en images et explique aussi les branches, l’annulation des changements et la sauvegarde dans le cloud.

![Enregistrer des versions : à gauche les fichiers modifiés, à droite les changements](save.webp)

Pour les fichiers texte, les images, Word (.docx), Excel (.xlsx) et PDF, vous voyez directement ce qui a changé. Dans Word et PDF, les mots modifiés sont surlignés. Dans Excel, vous voyez quelle cellule a changé, avec l’ancienne et la nouvelle valeur :

<img src="guide/excel.webp" width="464" alt="Changements dans budget.xlsx : le prix de l’hébergement passe de 3600 à 3200 et une ligne pour l’assurance a été ajoutée">

Vos fichiers restent sur votre ordinateur et l’app ne collecte aucune donnée. Le contenu n’est envoyé que si vous configurez vous-même la « Sauvegarde dans le cloud », et seulement à l’endroit que vous indiquez. L’app vérifie sur GitHub s’il existe une nouvelle version. Elle ne lit que les informations de version et vous pouvez désactiver cette vérification dans « Réglages ».

## Deux modes

Cliquez sur « Réglages » en bas à gauche pour changer de mode (raccourci : Commande + virgule sur Mac, Ctrl + virgule sous Windows). Les deux modes utilisent le même historique : vous pouvez changer à tout moment sans effet sur vos fichiers.

- **Mode simple** (par défaut) : seulement les fonctions les plus utiles, sans rien connaître à Git.
- **Mode Git complet** : tout ce qu’offre le mode simple, plus des fonctions avancées comme l’index, la mise de côté et le rebase, toujours à la souris.

![Réglages : changer de nom, choisir le mode et décider comment mettre à jour quand une nouvelle version est disponible](modes.webp)

<details>
<summary>Liste des fonctions (avec les termes Git)</summary>

Dans les deux modes :

| Dans l’app | Dans Git |
| --- | --- |
| Commencer (la branche principale s’appelle main) | init（主分支為 main） |
| Enregistrer cette version (vous pouvez choisir les fichiers) | add + commit |
| Abandonner les modifications (le contenu va d’abord dans la corbeille) | restore |
| Annuler le dernier enregistrement | reset --soft |
| Aller à cette version | checkout |
| Restaurer cette version (comme nouvelle version, sans effacer l’historique) | restore + commit |
| Créer, changer, renommer et supprimer des branches | branch / switch |
| Fusionner des branches et choisir, partie par partie, ce qu’il faut garder | merge |
| Historique sous forme de chronologie et de graphique | log --graph |
| Rechercher dans l’historique (étiquettes, descriptions, noms, dates, contenu modifié) | log --grep / -S |
| Enregistrer une copie d’un ancien fichier | show |
| Ajouter et supprimer des étiquettes (aussi dans le cloud lors de la synchronisation) | tag / tag -d |
| Ignorer des fichiers | .gitignore |
| Sauvegarde dans le cloud, synchronisation, téléchargement d’un projet | remote / fetch / merge / push / clone |

Seulement en mode Git complet :

| Dans l’app | Dans Git |
| --- | --- |
| Ajouter à l’index et en retirer (un fichier entier ou une partie) | stage / unstage / hunk |
| Ajouter au dernier commit | commit --amend |
| Mettre des modifications de côté et les remettre | stash |
| Choisir la façon de fusionner (y compris en un seul commit) | merge --no-ff / --ff / --squash |
| Rebase d’une branche | rebase |
| Ranger les commits : changer la description, l’ordre, regrouper, retirer | rebase -i |
| Appliquer à la branche actuelle | cherry-pick |
| Annuler ce commit | revert |
| Réinitialiser jusqu’ici (trois façons) | reset --soft / --mixed / --hard |
| Fetch, pull, push, forcer le push | fetch / pull / push / push --force-with-lease |
| Plusieurs dépôts distants, envoi des étiquettes, suppression de branches et d’étiquettes distantes | remote / push --tags / push --delete |
| Journal d’activité (retrouve des commits qui ne sont plus sur aucune branche) | reflog |
| Voir qui a modifié chaque ligne, historique d’un seul fichier | blame / log |

Non inclus : sous-modules (submodule), plusieurs dossiers de travail (worktree), recherche dichotomique (bisect), ajout à l’index ligne par ligne, fenêtre de commandes.

</details>

## Problèmes et suggestions

Sur la [page des signalements](https://github.com/boatman3132/version-helper-for-git/issues), cliquez sur « New issue » et décrivez ce que vous avez fait et le message que vous avez vu (il faut un compte GitHub). Avant de faire une capture d’écran, vérifiez qu’elle ne montre rien de privé.

## Licence

Le code est sous [licence MIT](../../LICENSE) : tout le monde peut l’utiliser, le modifier et le redistribuer. Git et les autres logiciels fournis avec l’installation ont leurs propres licences. Consultez les [licences des logiciels tiers](../../THIRD-PARTY-NOTICES.md).

Ce logiciel n’est pas un logiciel officiel de Git et n’a aucun lien avec le projet Git. Git and the Git logo are either registered trademarks or trademarks of Software Freedom Conservancy, Inc., corporate home of the Git Project, in the United States and/or other countries.

## Pour les développeurs

- `npm install`, `npm start` : mode développement (Electron est téléchargé automatiquement au premier démarrage)
- `npm test` : tests des fonctions principales
- `npm run test:ui` : tests qui pilotent la vraie fenêtre à la souris (définissez `APP` pour tester une app déjà empaquetée)
- `npm run test:random` : modifie des fichiers et utilise des fonctions au hasard, en vérifiant qu’aucun contenu ne disparaît et que rien ne se bloque
- `npm run docs` : suit le guide dans la vraie fenêtre dans les 14 langues, refait les images des README et des guides, puis crée les PDF. Ajoutez des codes de langue pour n’en traiter que certaines, par exemple `npm run docs -- en ja`
- Avec `LIKE_WINDOWS=1`, les trois tests ci-dessus utilisent les valeurs par défaut du Git fourni avec la version Windows
- `npm run test:update` : met réellement à jour une fois l’app Mac empaquetée (à empaqueter d’abord)
- `npm run build` : lance les tests, empaquette les versions Mac et Windows dans `dist/`, vérifie qu’elles contiennent le même code et exécute une mise à jour automatique (nécessite un Mac à puce Apple)
- Après un premier démarrage, vous pouvez double-cliquer sur `開啟測試版.command` sur Mac pour tester tout en modifiant. L’app se met à jour dès que le code change et revient au même dossier. Les dossiers ouverts sont réels, utilisez donc un dossier d’entraînement

`src/core` contient les opérations Git, la recherche et la mise à jour automatique, `src/main` les fenêtres et les fonctions du système, `src/renderer` les écrans. `src/lang` contient les traductions, un fichier par langue, avec l’original à gauche et la traduction à droite. Après une modification, lancez `npm test` pour vérifier qu’il ne manque rien. Les fichiers `full.js` de `core` et `renderer` contiennent les parties propres au mode Git complet. Les versions Mac et Windows partagent tout le code.
