# Guide d'utilisation du site FCB Constructions

Ce guide explique comment faire vivre le site sans développeur. Le site est fait de simples fichiers (HTML pour les pages, `styles.css` pour l'apparence, `main.js` pour les comportements). On les modifie directement sur GitHub : ouvrez le fichier, cliquez sur le crayon (« Edit »), faites la modification, puis « Commit changes ». Le site en ligne se met à jour en une à deux minutes.

## 1. Les trois réglages à faire avant la mise en ligne

### a. Relier le formulaire de devis (Formspree)
1. Créez un compte gratuit sur [formspree.io](https://formspree.io) avec l'adresse **contact@fcbconstructions.fr** et validez l'e-mail reçu.
2. Créez un formulaire (« New form »), nommé par exemple « Devis site FCB ». Formspree affiche une adresse du type `https://formspree.io/f/abcd1234`.
3. Dans `index.html`, cherchez `VOTRE_ID_FORMSPREE` et remplacez-le par votre identifiant (`abcd1234` dans l'exemple).
4. Faites un essai depuis le site : la première demande arrive dans la boîte de réception, à confirmer une fois.

Tant que ce réglage n'est pas fait, le formulaire affiche un message invitant le visiteur à appeler ou à écrire.
La formule gratuite de Formspree accepte un nombre limité d'envois par mois (environ 50, à vérifier sur leur site), largement suffisant pour des demandes de devis.

### b. Activer Google Analytics
1. Sur [analytics.google.com](https://analytics.google.com), créez une propriété « FCB Constructions » puis un flux de données « Web » avec l'adresse du site.
2. Copiez l'**ID de mesure**, qui commence par `G-`.
3. Dans `main.js`, tout en haut, remplacez `G-XXXXXXXXXX` par cet ID.

Dès que l'ID est en place, le bandeau cookies s'affiche aux visiteurs. Google Analytics ne se charge que s'ils cliquent sur « Accepter » ; « Refuser » a exactement le même poids, comme le demande la CNIL. Le lien « Gestion des cookies » apparaît alors en bas de chaque page.

### c. Brancher le nom de domaine fcbconstructions.fr
1. Chez le registraire du domaine (IONOS si le domaine y est enregistré), dans la zone DNS :
   - enregistrement **CNAME** : `www` → `samohtclavier-oss.github.io`
   - enregistrements **A** pour le domaine nu (`@`) : `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
2. Sur GitHub : dépôt `site-FCB` → Settings → Pages → Custom domain : saisissez `www.fcbconstructions.fr`, enregistrez, puis cochez **Enforce HTTPS** quand la case devient disponible (jusqu'à 24 h).
3. Ne faites cette étape qu'une fois la zone DNS modifiée : sinon le site devient inaccessible le temps de la propagation.

Attention : si les e-mails `@fcbconstructions.fr` passent par IONOS, ne touchez pas aux enregistrements **MX** : ils gèrent la messagerie.

Si le domaine choisi est finalement différent, remplacez `https://www.fcbconstructions.fr` partout (recherche dans tous les fichiers), y compris dans `sitemap.xml` et `robots.txt`.

## 2. Modifier un texte
Ouvrez la page concernée (par exemple `entreprise.html` pour « L'entreprise »), repérez la phrase et modifiez-la entre les balises, sans toucher aux signes `<` et `>`.
Les coordonnées (téléphone, e-mail, adresse) apparaissent sur plusieurs pages : utilisez la recherche du dépôt (touche `t` ou la loupe) pour toutes les retrouver.

## 3. Ajouter une réalisation
1. Dupliquez une page existante, par exemple `realisation-arques.html`, sous un nouveau nom : `realisation-nom-du-chantier.html` (minuscules, tirets, sans accents).
2. Dans le nouveau fichier, changez :
   - le titre de l'onglet (`<title>`, 60 caractères maximum) et la description (`<meta name="description">`, 155 caractères maximum), ainsi que les lignes `og:` qui les répètent ;
   - l'adresse dans `canonical` et `og:url` ;
   - le titre de la page, le type, la commune et le texte ;
   - l'illustration du haut de page (`<figure class="page-illus">`) : choisissez un fichier du dossier `illustrations/` ou une photo (voir la partie 4).
3. Sur l'accueil (`index.html`), dans la section « Réalisations récentes », copiez un bloc `<li class="rail-carte">…</li>` et adaptez le lien, l'illustration et les textes.
4. Ajoutez la page dans `sitemap.xml` (copiez une ligne `<url>`).

## 4. Illustrations et photos
Le site utilise des illustrations dessinées (dossier `illustrations/`, une par type de projet) à la place des photos. Pour mettre une vraie photo de chantier :
1. Déposez l'image dans un dossier `photos/` du dépôt (« Add file » → « Upload files »), au format JPG, environ 1 600 px de large et moins de 400 Ko.
2. Dans la page, remplacez `illustrations/nom.svg` par `photos/nom-de-la-photo.jpg` et décrivez la photo dans l'attribut `alt`.
Les photos doivent appartenir à FCB ou être utilisées avec l'accord de leur auteur.

L'image affichée quand on partage le site sur les réseaux est `og-image.png` (1200 × 630 px) : remplacez-la par une photo du même format si vous le souhaitez.

## 5. Suivre le référencement
- Déclarez le site dans [Google Search Console](https://search.google.com/search-console) (propriété « Domaine » fcbconstructions.fr, validation par un enregistrement DNS TXT), puis envoyez `https://www.fcbconstructions.fr/sitemap.xml`.
- Créez ou mettez à jour la fiche Google Business Profile de l'entreprise avec la même adresse et le même téléphone que le site.
- Une page ajoutée doit figurer dans `sitemap.xml` ; `robots.txt` autorise déjà tout le site.

## 6. Ce qu'il ne faut pas modifier sans précaution
- `main.js` en dehors du bloc « RÉGLAGES DU SITE » en haut du fichier.
- Les numéros `?v=…` après `styles.css` et `main.js` : augmentez-les de 1 sur toutes les pages si vous modifiez ces fichiers, pour que les visiteurs reçoivent la nouvelle version.
- Les pages `mentions-legales.html` et `politique-confidentialite.html` : à mettre à jour si l'hébergeur, le président, le capital ou les outils (formulaire, mesure d'audience) changent.
