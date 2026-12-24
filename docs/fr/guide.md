# Guide d’utilisation de Version Helper

[繁體中文](../guide.md) · [简体中文](../zh-CN/guide.md) · [English](../en/guide.md) · [日本語](../ja/guide.md) · [한국어](../ko/guide.md) · [Deutsch](../de/guide.md) · [Español](../es/guide.md) · **Français** · [Italiano](../it/guide.md) · [Português (Brasil)](../pt-BR/guide.md) · [Русский](../ru/guide.md) · [Tiếng Việt](../vi/guide.md) · [ไทย](../th/guide.md) · [Bahasa Indonesia](../id/guide.md) <!-- languages -->

Ce guide s’adresse aux personnes qui utilisent Version Helper pour la première fois. Pas besoin de savoir programmer ni de connaître Git : tout se fait à la souris.

Les textes comme **« Enregistrer cette version »** sont des boutons ou des mots que vous verrez à l’écran. Sous Windows, l’écran est presque identique aux images de ce guide.

> **L’essentiel vous suffit pour l’instant ?** Lisez les chapitres 1 à 4 et vous pourrez commencer. Gardez la suite pour le jour où vous en aurez besoin.

1. [À quoi ça sert](#1-à-quoi-ça-sert)
2. [Installation](#2-installation)
3. [La première fois](#3-la-première-fois)
4. [Au quotidien](#4-au-quotidien)
5. [Revenir dans le passé](#5-revenir-dans-le-passé)
6. [En cas d’erreur](#6-en-cas-derreur)
7. [Essayer autre chose](#7-essayer-autre-chose)
8. [Sauvegarder dans le cloud](#8-sauvegarder-dans-le-cloud)
9. [Questions fréquentes](#9-questions-fréquentes)
10. [Tout sur une page](#10-tout-sur-une-page)

## 1. À quoi ça sert

Votre dossier contient-il lui aussi un « Rapport », un « Rapport final », un « Rapport final 2 » et un « Rapport vraiment final » ?

Avec Version Helper, un seul fichier suffit. Chaque fois que vous terminez une étape, cliquez sur **« Enregistrer cette version »** : l’état de tout le dossier à ce moment-là est conservé. Si quelque chose tourne mal ou si vous changez d’avis, vous pouvez revenir en arrière à tout moment.

C’est comme un point de sauvegarde dans un jeu vidéo : une fois la partie sauvegardée, vous pouvez tout essayer sans crainte.

| Mots que vous verrez | Ce qu’ils veulent dire |
| --- | --- |
| Dossier | L’endroit où se trouvent vos fichiers. Version Helper s’occupe de tous ceux qu’il contient. |
| Version, aussi appelée commit | Un point de sauvegarde : l’état de tout le dossier à ce moment-là. |
| Branche (Branch) | Un chemin à part pour le même contenu, où vous pouvez faire des essais sans risque. Vous n’en aurez besoin qu’au chapitre 7. |

**Quelle différence avec l’enregistrement habituel ?** Quand vous enregistrez dans Word, seul le dernier état est gardé. Quand vous enregistrez une version dans Version Helper, tous les états sont gardés. Faites donc les deux : enregistrez d’abord dans Word, puis enregistrez une version dans Version Helper.

## 2. Installation

Allez sur la [page de téléchargement](https://github.com/boatman3132/version-helper-for-git/blob/main/docs/fr/README.md#téléchargement) et téléchargez le fichier d’installation qui correspond à votre ordinateur.

### Mac

Il faut une puce M1 ou plus récente et macOS 13 ou ultérieur. En cas de doute, ouvrez le menu Pomme en haut à gauche de l’écran, puis « À propos de ce Mac ». Si vous voyez « Puce », c’est bon. Si vous voyez « Processeur », ce Mac n’est pas pris en charge pour le moment.

1. Ouvrez le fichier téléchargé et faites glisser « Version Helper for Git » dans « Applications ».
2. Ouvrez-la depuis « Applications ». Le Mac indique que l’app n’a pas été ouverte. Cliquez sur **« OK »**, pas sur « Placer dans la corbeille ».
3. Ouvrez « Réglages Système », puis « Confidentialité et sécurité », descendez jusqu’à « Sécurité » et cliquez sur **« Ouvrir quand même »**. Si la question est posée à nouveau, cliquez encore sur **« Ouvrir quand même »** et saisissez le mot de passe de ce Mac.

### Windows 10 ou 11

1. Double-cliquez sur le fichier téléchargé. L’app s’installe et s’ouvre toute seule. Si le navigateur signale que ce fichier est rarement téléchargé, choisissez de le conserver.
2. Si un écran de protection bleu apparaît, cliquez sur **« Informations complémentaires »**, puis sur **« Exécuter quand même »**. Si **« Exécuter quand même »** n’apparaît pas, les paramètres de cet ordinateur ne l’autorisent pas et l’installation est impossible pour le moment.

> **Pourquoi un avertissement de sécurité ?** Seuls les logiciels dont l’éditeur a payé une signature Apple et Microsoft s’ouvrent sans avertissement. Cette version de test gratuite n’est pas encore signée, il faut donc le faire à chaque installation. Téléchargez-la uniquement depuis la page indiquée ci-dessus.

## 3. La première fois

Essayez d’abord avec un dossier d’entraînement. Une fois à l’aise, passez à vos fichiers importants.

### Étape 1 : choisir un dossier

Ouvrez Version Helper et cliquez sur **« Choisir un dossier »**, ou faites glisser un dossier dans la fenêtre.

<img src="guide/start.webp" width="760" alt="L’écran de départ, avec « Choisir un dossier » au centre">

> Choisissez un dossier consacré à un seul projet, comme un carnet de voyage. Ne prenez pas tout le dossier « Documents » ni tout le « Bureau ».

### Étape 2 : commencer

Cliquez sur **« Commencer »**. Cette étape ne modifie aucun de vos fichiers.

<img src="guide/begin.webp" width="405" alt="La question qui demande si vous voulez commencer, avec « Commencer » en bas à droite">

### Étape 3 : enregistrer la première version

Vous voyez maintenant cet écran. Suivez les numéros de l’image :

<img src="guide/first.webp" width="760" alt="L’écran pour enregistrer une version, avec la liste des fichiers, le champ de description et « Enregistrer cette version » signalés">

- ① Tous les fichiers du dossier sont affichés ici et déjà cochés.
- ② Écrivez une courte description. Vous pouvez aussi laisser le champ vide, il sera rempli automatiquement.
- ③ Cliquez sur **« Enregistrer cette version »**.

La première fois, on vous demande votre nom, pour savoir qui a enregistré chaque version. Vous pouvez laisser l’adresse e-mail vide. Cliquez sur **« OK »** et c’est terminé. On ne vous le redemandera plus, et vous pourrez changer ce nom dans les **« Réglages »**.

Vous avez maintenant votre premier point de sauvegarde.

## 4. Au quotidien

Il n’y a que trois choses à faire à chaque fois :

1. Ouvrez un fichier comme d’habitude, modifiez-le et enregistrez-le.
2. Revenez dans Version Helper. Les fichiers modifiés s’affichent tout seuls.
3. Écrivez une courte description et cliquez sur **« Enregistrer cette version »**.

<img src="guide/save.webp" width="760" alt="L’écran après la modification de fichiers, avec les fichiers modifiés, les changements, le champ de description et « Enregistrer cette version » signalés">

- ① Les fichiers modifiés. Décochez ceux que vous ne voulez pas inclure cette fois.
- ② Ce qui a changé. Le vert a été ajouté, le rouge a été supprimé.
- ③ Décrivez ce que vous avez changé. Plus c’est clair, plus la version sera facile à retrouver.
- ④ Cliquez ici et vous avez un nouveau point de sauvegarde. Si vous avez décoché des fichiers, le bouton affiche plutôt quelque chose comme **« Enregistrer 1 fichier sélectionné »**. Cliquez dessus de la même façon.

**Vous voyez aussi ce qui a changé dans les fichiers Word, Excel et PDF.** Dans Word, les mots modifiés sont surlignés :

<img src="guide/word.webp" width="464" alt="Changements dans projet.docx : le prix passe de 5650 NT$ à 5450 NT$ et un paragraphe sur l’inscription a été ajouté">

Dans Excel, les cellules modifiées sont signalées. Vous n’avez pas modifié les cellules grises vous-même : ce sont des résultats de formules qui ont changé en conséquence :

<img src="guide/excel.webp" width="464" alt="Changements dans budget.xlsx : le prix de l’hébergement passe de 3600 à 3200 et une ligne pour l’assurance a été ajoutée">

Dans les PDF, les mots modifiés sont surlignés eux aussi, avec le numéro de la page :

<img src="guide/pdf.webp" width="464" alt="Changements à la page 2 de informations.pdf : le rendez-vous passe de 7:30 à 7:10 et un rappel sur la carte Vitale a été ajouté">

Seuls le texte et les nombres sont comparés. Si vous n’avez changé que la police, les couleurs ou la mise en page, vous verrez **« Le texte n’a pas changé »**.

Si vous ajoutez une page au début d’un fichier Word ou PDF, tous les numéros de page de la table des matières se décalent. Si vous ajoutez une référence, un [3] placé plus loin devient [4]. Ce n’est pas vous qui avez changé ces numéros : ils ne sont donc pas signalés un par un. Une seule ligne l’indique tout en haut, par exemple **« 5 numéros de page de la table des matières ont été décalés. »**

Pour certains fichiers, on ne peut pas encore voir ce qui a changé, mais ils sont tout de même enregistrés en entier : les anciens fichiers .doc et .xls, les fichiers protégés par un mot de passe et les PDF issus d’un scan ou de photos (chaque page est une seule image, sans texte).

**Quand enregistrer une version ?** Quand une partie est terminée, avant un gros changement, avant de remettre votre travail à quelqu’un et à la fin de la journée. Enregistrer trop souvent ne pose aucun problème.

**Faut-il le laisser ouvert ?** Non, ouvrez-le quand vous voulez enregistrer une version. Cliquez sur votre dossier dans **« Récents »** pour le retrouver.

## 5. Revenir dans le passé

Cliquez sur **« Historique »** à gauche. Toutes vos versions sont là, la plus récente en haut. Cliquez sur une version pour voir à droite les fichiers qu’elle a modifiés. Cliquez sur le nom d’un fichier pour voir les changements :

<img src="guide/history.webp" width="760" alt="L’écran de l’historique, avec « Aller à cette version » et « Enregistrer une copie » signalés">

- Pour voir tout le dossier tel qu’il était, cliquez sur ① **« Aller à cette version »**.
- Pour récupérer un seul fichier, cliquez d’abord sur son nom, puis sur ② **« Enregistrer une copie »**. Le fichier de l’époque est enregistré à part et le fichier actuel ne change pas.

> **Avant d’aller à une autre version**, enregistrez et fermez les fichiers sur lesquels vous travaillez. S’il reste des modifications qui ne sont pas encore dans une version, Version Helper vous demande d’abord ce que vous voulez en faire.

### Regarder d’abord, décider ensuite

Tout le dossier redevient temporairement ce qu’il était. Ouvrez les fichiers et prenez votre temps. Ensuite, choisissez l’une de ces trois possibilités :

<img src="guide/travel.webp" width="760" alt="L’écran après être allé à une ancienne version, avec « Revenir à la dernière version », « Restaurer cette version » et « Créer une branche ici » signalés">

| Vous voulez | Cliquez sur | Ce qui se passe |
| --- | --- | --- |
| Revenir au présent, vous avez fini de regarder | ① **« Revenir à la dernière version »** | Le dossier retrouve son état le plus récent. |
| Reprendre le contenu de l’époque | ② **« Restaurer cette version »** | Le dossier reprend le contenu de l’époque, enregistré comme une nouvelle version. |
| Partir de là pour faire autre chose | ③ **« Créer une branche ici »** | Vous obtenez un nouveau chemin, sans effet sur le contenu d’origine. Le chapitre 7 explique les branches. |

Aucun de ces trois choix ne fait perdre les versions suivantes. Vous pouvez essayer sans crainte.

### Trouver la bonne version

Même avec beaucoup de versions, inutile de tout faire défiler. Dans l’historique, tapez dans le champ de recherche ① un mot dont vous vous souvenez : les versions correspondantes s’affichent. Cliquez sur l’une d’elles ②, et le fichier s’ouvre à droite avec le mot surligné :

<img src="guide/find.webp" width="760" alt="Recherche de « Taroko », avec le champ de recherche et une version trouvée signalés">

- **Que peut-on chercher ?** Les étiquettes, les descriptions, les noms de fichiers, la personne qui a enregistré la version et le texte ajouté ou supprimé dans chaque version, y compris dans les fichiers Word, Excel et PDF.
- **Vous ne vous souvenez que de la date ?** Tapez « 24/12 », « décembre » ou « la semaine dernière ».
- **Trop de résultats ?** Ajoutez un autre mot après un espace. Seules les versions qui correspondent à tout s’affichent.

Pour les images, les PDF scannés, les présentations et les anciens fichiers .doc et .xls, cherchez par nom de fichier.

### Étiqueter les versions importantes

Une étiquette (Tag) est comme un marque-page : elle permet de repérer une version importante d’un coup d’œil. Après l’enregistrement, cliquez sur la version tout en haut de l’historique, puis sur ① **« Ajouter une étiquette »**. Donnez un nom, comme « pour-la-prof », puis cliquez sur **« Ajouter l’étiquette »**.

<img src="guide/tag.webp" width="307" alt="Une version avec une étiquette, avec « Ajouter une étiquette » et, à droite de l’étiquette, « Supprimer » signalés">

Pour étiqueter une version plus ancienne, cliquez d’abord sur **« Aller à cette version »**. Vous verrez alors **« Ajouter une étiquette »**.

Plus tard, vous la retrouverez en tapant le nom de l’étiquette dans le champ de recherche, ou en choisissant **« Versions avec étiquette »** à côté de **« Afficher »**.

Une étiquette ne sert plus ? Cliquez sur ② **« Supprimer »**. Seule l’étiquette disparaît : la version et vos fichiers ne changent pas.

## 6. En cas d’erreur

Version Helper demande une confirmation avant chacune des actions ci-dessous. Vous ne risquez donc rien en cas de mauvais clic.

### Retrouver un fichier tel qu’il était au dernier enregistrement

Cliquez sur **« Enregistrer des versions »** à gauche. À droite du fichier, cliquez sur ① **« ⋯ »**, puis sur ② **« Abandonner les modifications de ce fichier… »**.

<img src="guide/undo.webp" width="443" alt="Le menu qui s’ouvre avec « ⋯ » à droite d’un fichier, avec « Abandonner les modifications de ce fichier… »">

Le contenu abandonné va d’abord dans la corbeille : vous pouvez le récupérer si vous changez d’avis.

### Vous avez supprimé un fichier par erreur

Procédez de la même façon. Le fichier supprimé porte la mention **« Supprimé »**. Cliquez sur **« ⋯ »**, puis sur **« Abandonner les modifications de ce fichier… »**, et le fichier revient.

### La version que vous venez d’enregistrer est mauvaise

Cliquez sur **« Historique »** à gauche, sur la version tout en haut, puis sur **« Annuler cet enregistrement »**. Le contenu de vos fichiers est conservé. Corrigez ce qu’il faut, puis enregistrez à nouveau.

Une version déjà synchronisée avec le cloud ne peut pas être annulée ainsi. Allez plutôt à la version précédente comme au chapitre 5, puis cliquez sur **« Restaurer cette version »**.

## 7. Essayer autre chose

Vous voulez essayer une autre rédaction sans abîmer ce qui existe ? Créez une branche (Branch).

Imaginez une bifurcation. Le chemin d’origine s’appelle main. Quoi que vous changiez sur l’autre chemin, main reste tel quel. Si l’essai est réussi, vous ramenez le résultat. Sinon, vous revenez simplement à main.

### Créer une branche

Cliquez sur **« Nouvelle branche »** en haut à droite, donnez un nom, puis cliquez sur **« Créer et basculer dessus »**.

<img src="guide/branch.webp" width="405" alt="La fenêtre de nouvelle branche, avec le nom de la branche et « Créer et basculer dessus » signalés">

Ensuite, modifiez vos fichiers et enregistrez des versions comme d’habitude.

### Passer sur un autre chemin

Cliquez sur **« Branches »** à gauche, puis sur **« Basculer »** (Switch) pour la branche voulue.

Les fichiers du dossier prennent le contenu de cette branche. Si ce que vous venez d’écrire semble avoir disparu, regardez ce qu’affiche **« Branche actuelle »** en haut de la fenêtre. Revenez sur l’autre branche et tout réapparaît.

### Le résultat vous plaît ? Fusionnez-le

Cliquez sur **« Branches »** à gauche :

<img src="guide/merge.webp" width="760" alt="L’écran des branches, avec le sens de la fusion et « Fusionner » signalés">

- ① Vérifiez le sens : le travail de la nouvelle branche va dans main.
- ② Cliquez sur **« Fusionner »** (Merge).

### Les deux côtés ont modifié le même endroit

Version Helper vous demande alors lequel garder :

<img src="guide/conflict.webp" width="760" alt="L’écran pour choisir le contenu à garder, avec les deux contenus, « Appliquer ces choix » et « Terminer la fusion » signalés">

- ① Cliquez sur celui que vous voulez garder.
- ② Cliquez sur **« Appliquer ces choix »**.
- ③ Cliquez sur **« Terminer la fusion »**.

Vous hésitez ? Cliquez sur **« Abandonner la fusion et revenir à l’état d’avant »**. Le contenu des deux côtés est toujours là.

## 8. Sauvegarder dans le cloud

Vous pouvez garder ce chapitre pour plus tard. Avec une sauvegarde, vous retrouvez vos fichiers et toutes vos versions même si votre ordinateur tombe en panne.

1. Créez un compte gratuit sur [GitHub](https://github.com/signup).
2. Cliquez sur **« Sauvegarde dans le cloud »** à gauche, puis sur **« Sauvegarder avec GitHub »**.
3. Donnez un nom en lettres sans accent et cliquez sur **« Créer et envoyer »**. Connectez-vous ensuite à GitHub dans le navigateur qui s’ouvre.

<img src="guide/cloud.webp" width="760" alt="L’écran de sauvegarde dans le cloud, avec « Sauvegarder avec GitHub » signalé">

Par la suite, après avoir enregistré une version, ajouté ou supprimé une étiquette, cliquez sur **« Synchro »** en haut à droite pour mettre le cloud à jour.

> **Les autres peuvent-ils voir mes fichiers ?** Non, sauf si vous cochez **« Le rendre public pour tout le monde »**. Une fois le projet public, tout le monde peut voir toutes les anciennes versions, ainsi que les noms et adresses e-mail que vous avez saisis.

**Continuer sur un autre ordinateur :** installez Version Helper sur le nouvel ordinateur, cliquez sur **« Télécharger un projet depuis le cloud »** et collez l’adresse de votre projet. Si nécessaire, on vous demandera de vous connecter à GitHub. L’adresse se trouve dans **« Sauvegarde dans le cloud »**, sur l’ordinateur d’origine.

## 9. Questions fréquentes

### Mes fichiers sont-ils envoyés sur Internet ?

Non. Votre contenu n’est envoyé que si vous configurez vous-même une sauvegarde dans le cloud. L’app vérifie en ligne s’il existe une nouvelle version, mais elle ne lit que les informations de version et n’envoie jamais vos données.

### Comment passer à une nouvelle version ?

Quand une nouvelle version est disponible, l’app vous le propose à l’ouverture :

<img src="guide/update.webp" width="405" alt="Le message annonçant une nouvelle version, avec la case de mise à jour automatique et le bouton « Mettre à jour » signalés">

Cliquez sur ② **« Mettre à jour »**. Vous pouvez continuer à travailler pendant le téléchargement. Quand tout est prêt, cliquez sur **« Redémarrer et mettre à jour »** pour passer à la nouvelle version. Vos fichiers, vos versions et vos réglages ne changent pas.

Pour ne plus répondre à chaque fois, cochez ① avant de cliquer sur ② : l’app se mettra ensuite à jour toute seule. Pour changer d’avis ou chercher tout de suite une nouvelle version, allez à **« Mises à jour »**, tout en bas des **« Réglages »**.

Après une mise à jour sur Mac, on vous demandera peut-être à nouveau si l’app peut utiliser des dossiers comme « Documents ». Acceptez.

### Quels fichiers puis-je utiliser ?

Tous. Pour les fichiers texte, les images, Word, Excel et PDF, vous voyez les changements directement dans l’app. Les autres fichiers sont aussi enregistrés en entier. Les très gros fichiers, comme les vidéos, conviennent moins bien : chaque modification occupe à nouveau autant de place. De plus, les fichiers de plus de 100 Mo ne peuvent pas être sauvegardés sur GitHub.

### Puis-je renommer le dossier, le déplacer ou le copier sur une clé USB ?

Oui, toutes les versions le suivent. Il suffit ensuite de choisir à nouveau le dossier. Les versions sont rangées dans un dossier caché nommé « .git », à l’intérieur du vôtre. Ne le supprimez pas.

### Puis-je le mettre dans iCloud, OneDrive ou Dropbox ?

Mieux vaut éviter, surtout si vous l’utilisez sur deux ordinateurs. Ces services déplacent eux-mêmes des fichiers et abîment parfois l’historique des versions. Pour une sauvegarde, suivez plutôt le chapitre 8.

### Je me suis trompé de nom. Puis-je le changer ?

Oui. Cliquez sur **« Réglages »** en bas à gauche, corrigez **« Votre nom »**, puis cliquez sur **« Appliquer »**. Les prochaines versions porteront le nouveau nom. Les anciennes ne changent pas.

Si seule la dernière version est concernée, annulez-la avec **« Annuler cet enregistrement »**, comme au chapitre 6, puis enregistrez-la à nouveau. Elle portera alors le nouveau nom.

### Peut-on changer de langue ?

Oui : chinois traditionnel, chinois simplifié, anglais, japonais, coréen, allemand, espagnol, français, italien, portugais (Brésil), russe, vietnamien, thaï et indonésien. Cliquez sur **« Réglages »** en bas à gauche, choisissez une langue dans **« Langue »**, tout en haut, puis cliquez sur **« Appliquer »**. L’écran change aussitôt. Si vous n’avez pas encore choisi de dossier, vous pouvez aussi le faire en bas de l’écran de départ.

Seul le texte à l’écran change. Vos fichiers, vos étiquettes et les descriptions que vous avez écrites restent tels quels. Ce guide existe dans les mêmes langues : les liens se trouvent en haut de la version web.

### Qu’est-ce que le « Mode Git complet » ?

Il est destiné aux personnes qui connaissent Git et ajoute de nombreuses fonctions avancées. Si l’écran devient soudain compliqué, cliquez sur **« Réglages »** en bas à gauche, choisissez **« Mode simple »**, puis cliquez sur **« Appliquer »** pour revenir en arrière. Vos fichiers ne sont pas concernés.

### Et si je ne veux plus l’utiliser ?

Désinstallez simplement l’app. Tous vos fichiers restent à leur place.

### À qui demander de l’aide ?

Dites-nous sur la [page des signalements](https://github.com/boatman3132/version-helper-for-git/issues) ce que vous avez fait et quel message vous avez vu (il faut un compte GitHub).

## 10. Tout sur une page

| Je veux | Où | Cliquer sur | Dans Git |
| --- | --- | --- | --- |
| Garder l’état actuel | Enregistrer des versions | **« Enregistrer cette version »** | Commit |
| Voir un état ancien | Historique | **« Aller à cette version »** | Checkout |
| Revenir au présent | Le message jaune en haut | **« Revenir à la dernière version »** | Switch |
| Reprendre un ancien contenu | Historique, après être allé à cette version | **« Restaurer cette version »** | Restore |
| Partir d’une ancienne version | Historique, après être allé à cette version | **« Créer une branche ici »** | Branch |
| Récupérer un seul ancien fichier | Historique, après avoir cliqué sur son nom | **« Enregistrer une copie »** | Show |
| Récupérer un fichier abîmé ou supprimé | Enregistrer des versions, ⋯ à droite du fichier | **« Abandonner les modifications de ce fichier… »** | Restore |
| Annuler la version que je viens d’enregistrer | Historique, la version tout en haut | **« Annuler cet enregistrement »** | Undo |
| Trouver une version | Historique | Le champ de recherche en haut | Log |
| Nommer une version importante | Historique | **« Ajouter une étiquette »** | Tag |
| Retirer une étiquette | Historique, à droite de l’étiquette | **« Supprimer »** | Tag |
| Ouvrir un chemin pour essayer autre chose | En haut à droite | **« Nouvelle branche »** | Branch |
| Passer sur un autre chemin | Branches | **« Basculer »** | Switch |
| Ramener le résultat | Branches | **« Fusionner »** | Merge |
| Mettre à jour la sauvegarde dans le cloud | En haut à droite | **« Synchro »** | Sync |
| Changer mon nom ou la langue | En bas à gauche | **« Réglages »** | Config |
