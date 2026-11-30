/* V4.2 — Hors-plan : base d'aliments courants (sushis, plats maison belges, snacks, boissons),
 * analyse d'une phrase en langage naturel et conseiller « Que choisir à table ».
 * Valeurs = estimations moyennes par unité (pièce / portion / verre), arrondies. À ±15 % près.
 * Drapeaux : lac = riche en lactose · alm = amande · mush = champignons · nut = fruits à coque possibles
 */
/* [id, nom affiché, alias (séparés par |), unité, grammes par unité, kcal, P, G, L, catégorie, drapeaux] */
const OUT_DB_RAW = [
  // ——— Sushis & japonais (par pièce sauf mention) ———
  ['cal', 'California (surimi avocat)', 'california|california surimi|california avocat surimi|california roll', 'pièce', 30, 32, 1.1, 4.8, 0.9, 'sushi', ''],
  ['cal-thon', 'California thon avocat', 'california thon avocat|california thon|cali thon', 'pièce', 32, 36, 1.8, 4.6, 1.1, 'sushi', ''],
  ['cal-saumon', 'California saumon avocat', 'california saumon avocat|california saumon|cali saumon', 'pièce', 32, 37, 1.6, 4.6, 1.4, 'sushi', ''],
  ['cal-poulet', 'California poulet concombre', 'california poulet concombre|california poulet|cali poulet|california chicken', 'pièce', 32, 34, 1.8, 4.8, 0.8, 'sushi', ''],
  ['cal-cheese', 'California saumon cheese', 'california cheese|california saumon cheese|california philadelphia|cheese roll', 'pièce', 33, 42, 1.5, 4.6, 2, 'sushi', 'lac'],
  ['cal-crispy', 'California crispy / tempura', 'california crispy|crispy roll|tempura roll|california tempura|california crevette tempura|crispy chicken', 'pièce', 35, 48, 1.4, 5.6, 2.2, 'sushi', ''],
  ['dragon', 'Dragon roll', 'dragon roll|rainbow roll', 'pièce', 35, 50, 2, 6, 2.2, 'sushi', ''],
  ['maki-saumon', 'Maki saumon', 'maki saumon|makis saumon', 'pièce', 20, 22, 1.1, 3.6, 0.4, 'sushi', ''],
  ['maki-thon', 'Maki thon', 'maki thon', 'pièce', 20, 20, 1.2, 3.6, 0.1, 'sushi', ''],
  ['maki-concombre', 'Maki concombre', 'maki concombre|kappa maki', 'pièce', 18, 15, 0.3, 3.4, 0.05, 'sushi', ''],
  ['maki-avocat', 'Maki avocat', 'maki avocat', 'pièce', 19, 20, 0.3, 3.4, 0.7, 'sushi', ''],
  ['maki', 'Maki', 'maki|makis', 'pièce', 20, 20, 0.8, 3.6, 0.3, 'sushi', ''],
  ['futomaki', 'Futomaki', 'futomaki', 'pièce', 40, 45, 1.5, 7, 1.2, 'sushi', ''],
  ['nigiri-saumon', 'Nigiri / sushi saumon', 'nigiri saumon|sushi saumon', 'pièce', 35, 55, 3, 8, 1.4, 'sushi', ''],
  ['nigiri-thon', 'Nigiri / sushi thon', 'nigiri thon|sushi thon', 'pièce', 35, 48, 3.4, 8, 0.2, 'sushi', ''],
  ['nigiri-crevette', 'Nigiri / sushi crevette', 'nigiri crevette|sushi crevette|ebi', 'pièce', 33, 42, 2.6, 7.6, 0.1, 'sushi', ''],
  ['nigiri', 'Nigiri / sushi', 'nigiri|sushi', 'pièce', 35, 50, 3, 8, 0.9, 'sushi', ''],
  ['sashimi-saumon', 'Sashimi saumon (tranche)', 'sashimi saumon', 'tranche', 17, 35, 3.4, 0, 2.3, 'proteine', ''],
  ['sashimi-thon', 'Sashimi thon (tranche)', 'sashimi thon', 'tranche', 17, 22, 4, 0, 0.2, 'proteine', ''],
  ['sashimi', 'Sashimi (tranche)', 'sashimi', 'tranche', 17, 30, 3.6, 0, 1.6, 'proteine', ''],
  ['temaki', 'Temaki (cône)', 'temaki', 'pièce', 120, 150, 7, 22, 4, 'sushi', ''],
  ['chirashi', 'Chirashi saumon (bol)', 'chirashi', 'bol', 400, 620, 30, 90, 14, 'plat', ''],
  ['poke', 'Poke bowl saumon', 'poke|poke bowl|poké', 'bol', 450, 650, 30, 80, 22, 'plat', ''],
  ['gyoza', 'Gyoza', 'gyoza|gyozas|ravioli japonais', 'pièce', 22, 45, 2, 5, 1.8, 'entree', ''],
  ['nem', 'Nem / rouleau frit', 'nem|nems|rouleau frit|spring roll frit|egg roll', 'pièce', 45, 100, 3, 10, 5, 'entree', ''],
  ['rouleau-printemps', 'Rouleau de printemps (frais)', 'rouleau de printemps|rouleau printemps|spring roll', 'pièce', 90, 80, 4, 12, 1.5, 'entree', ''],
  ['edamame', 'Edamame (portion)', 'edamame|edamames', 'portion', 100, 120, 11, 9, 5, 'entree', ''],
  ['miso', 'Soupe miso', 'soupe miso|miso', 'bol', 250, 40, 3, 4, 1.3, 'entree', ''],
  ['salade-chou', 'Salade de chou / wakame', 'salade de chou|wakame|salade wakame', 'portion', 80, 70, 1, 9, 3, 'legume', ''],
  ['riz-sushi', 'Riz vinaigré (bol)', 'riz vinaigre|riz sushi|bol de riz', 'bol', 150, 210, 3.8, 46, 0.5, 'feculent', ''],
  ['soja-sauce', 'Sauce soja (c. à soupe)', 'sauce soja|soja', 'c. à soupe', 15, 10, 1, 1, 0, 'sauce', ''],
  ['sauce-sucree', 'Sauce sucrée / teriyaki (c. à soupe)', 'sauce sucree|sauce teriyaki|teriyaki|sauce yakitori', 'c. à soupe', 15, 35, 0.5, 8, 0, 'sauce', ''],
  ['mayo-epicee', 'Mayo épicée (c. à soupe)', 'mayo epicee|spicy mayo|sauce spicy', 'c. à soupe', 15, 95, 0.2, 0.5, 10, 'sauce', ''],
  // ——— Plats maison / belges (par assiette ou portion) ———
  ['bolo', 'Pâtes bolognaise', 'pates bolognaise|spaghetti bolognaise|spaghetti bolo|bolo|spag bolo|pates bolo|bolognaise', 'assiette', 380, 620, 30, 78, 18, 'plat', ''],
  ['carbonara', 'Pâtes carbonara', 'pates carbonara|carbonara', 'assiette', 350, 750, 28, 80, 32, 'plat', 'lac'],
  ['pates-tomate', 'Pâtes sauce tomate', 'pates sauce tomate|pates tomate|pates napolitaine', 'assiette', 350, 480, 15, 85, 8, 'plat', ''],
  ['pates-creme', 'Pâtes à la crème / au fromage', 'pates creme|pates fromage|pates a la creme|mac and cheese|pates 4 fromages', 'assiette', 350, 780, 26, 82, 38, 'plat', 'lac'],
  ['pates-pesto', 'Pâtes au pesto', 'pates pesto|pesto', 'assiette', 330, 650, 18, 80, 28, 'plat', 'nut'],
  ['lasagne', 'Lasagne', 'lasagne|lasagnes', 'part', 330, 450, 24, 38, 22, 'plat', 'lac'],
  ['risotto', 'Risotto', 'risotto', 'assiette', 350, 550, 14, 75, 20, 'plat', 'lac'],
  ['risotto-champ', 'Risotto aux champignons', 'risotto champignon|risotto aux champignons', 'assiette', 350, 560, 14, 75, 21, 'plat', 'lac mush'],
  ['pizza-part', 'Pizza (part)', 'part de pizza|pizza part|tranche de pizza', 'part', 110, 280, 12, 32, 11, 'plat', 'lac'],
  ['pizza', 'Pizza entière', 'pizza', 'pizza', 650, 1650, 70, 190, 65, 'plat', 'lac'],
  ['frites', 'Frites (cornet moyen)', 'frites|frite|cornet de frites|frites belges', 'cornet', 180, 520, 6, 62, 26, 'feculent', ''],
  ['mitraillette', 'Mitraillette', 'mitraillette', 'pièce', 450, 1000, 35, 100, 50, 'plat', ''],
  ['boulets', 'Boulet liégeois + sauce lapin', 'boulets|boulet|boulets liegeois|boulets a la liegeoise|boulettes sauce tomate|boulette', 'boulet', 150, 280, 17, 11, 18, 'proteine', ''],
  ['carbonnade', 'Carbonnade flamande', 'carbonnade|carbonnades|stoofvlees|carbonnade flamande', 'portion', 300, 480, 36, 18, 28, 'proteine', ''],
  ['stoemp', 'Stoemp', 'stoemp', 'portion', 250, 300, 6, 36, 14, 'feculent', 'lac'],
  ['vol-au-vent', 'Vol-au-vent', 'vol au vent|vol-au-vent|bouchee a la reine', 'portion', 300, 600, 30, 35, 36, 'plat', 'lac mush'],
  ['waterzooi', 'Waterzooi', 'waterzooi|waterzoi', 'assiette', 400, 480, 34, 22, 28, 'plat', 'lac'],
  ['chicon-gratin', 'Chicon au gratin', 'chicon au gratin|chicons au gratin|endive au jambon', 'chicon', 250, 300, 18, 12, 20, 'plat', 'lac'],
  ['moules-frites', 'Moules (casserole)', 'moules|moules marinieres|moules frites', 'casserole', 500, 350, 40, 14, 14, 'proteine', ''],
  ['croque', 'Croque-monsieur', 'croque monsieur|croque|croque-monsieur', 'pièce', 150, 380, 20, 30, 20, 'plat', 'lac'],
  ['burger', 'Hamburger maison', 'burger|hamburger|cheeseburger maison', 'pièce', 250, 550, 28, 40, 30, 'plat', ''],
  ['kebab', 'Kebab / durum', 'kebab|durum|dürüm|pita|pitta|gyros', 'pièce', 400, 750, 38, 70, 34, 'plat', ''],
  ['tacos', 'Tacos (french tacos)', 'tacos|french tacos', 'pièce', 450, 1000, 40, 95, 50, 'plat', 'lac'],
  ['quiche', 'Quiche lorraine', 'quiche|quiche lorraine', 'part', 150, 400, 14, 24, 28, 'plat', 'lac'],
  ['couscous-royal', 'Couscous royal', 'couscous royal', 'assiette', 450, 750, 40, 70, 32, 'plat', ''],
  ['riz-cantonais', 'Riz cantonais', 'riz cantonais|riz frit', 'assiette', 350, 550, 16, 80, 18, 'plat', ''],
  ['nouilles', 'Nouilles sautées', 'nouilles sautees|nouilles|wok|pad thai', 'assiette', 350, 600, 22, 80, 20, 'plat', 'nut'],
  ['curry-riz', 'Curry de poulet + riz', 'curry de poulet|poulet curry|curry', 'assiette', 400, 650, 35, 75, 22, 'plat', ''],
  ['chili', 'Chili con carne', 'chili|chili con carne', 'assiette', 350, 450, 30, 40, 16, 'plat', ''],
  ['hachis', 'Hachis parmentier', 'hachis parmentier|parmentier', 'part', 350, 500, 26, 38, 26, 'plat', 'lac'],
  ['gratin-dauph', 'Gratin dauphinois', 'gratin dauphinois|gratin de pommes de terre|gratin', 'portion', 200, 300, 7, 26, 18, 'feculent', 'lac'],
  ['salade-composee', 'Salade composée', 'salade composee|salade cesar|salade niçoise|salade nicoise|grande salade', 'assiette', 350, 420, 22, 20, 28, 'plat', ''],
  ['salade-verte', 'Salade verte + vinaigrette', 'salade verte|salade|crudites', 'portion', 100, 90, 1, 3, 8, 'legume', ''],
  ['soupe', 'Soupe de légumes', 'soupe|potage|veloute', 'bol', 300, 120, 3, 15, 5, 'entree', ''],
  ['tomate-crevettes', 'Tomate-crevettes', 'tomate crevette|tomates crevettes|tomate aux crevettes', 'pièce', 200, 260, 14, 6, 20, 'entree', ''],
  ['scampis', 'Scampis à l\'ail', 'scampis|scampi|scampis a l ail', 'portion', 150, 300, 22, 4, 22, 'entree', 'lac'],
  ['croquettes-fromage', 'Croquettes au fromage', 'croquettes au fromage|croquette fromage', 'pièce', 60, 180, 6, 12, 12, 'entree', 'lac'],
  ['croquettes-crevettes', 'Croquettes aux crevettes', 'croquettes aux crevettes|croquette crevette', 'pièce', 60, 160, 6, 12, 10, 'entree', 'lac'],
  ['charcuterie', 'Charcuterie (assiette)', 'charcuterie|jambon cru|salami|saucisson|planche', 'portion', 60, 220, 14, 1, 18, 'entree', ''],
  ['fromages', 'Plateau de fromages (portion)', 'plateau de fromages|fromages', 'portion', 60, 230, 14, 0, 19, 'dessert', ''],
  // ——— Protéines simples ———
  ['poulet-roti', 'Poulet rôti (cuisse)', 'poulet roti|cuisse de poulet|poulet', 'portion', 200, 300, 30, 0, 19, 'proteine', ''],
  ['blanc-poulet', 'Blanc de poulet grillé', 'blanc de poulet|filet de poulet|escalope de poulet|brochette de poulet|poulet grille', 'portion', 150, 230, 45, 0, 5, 'proteine', ''],
  ['dinde', 'Escalope de dinde', 'dinde|escalope de dinde', 'portion', 150, 210, 44, 0, 3, 'proteine', ''],
  ['steak', 'Steak / entrecôte', 'steak|entrecote|bavette|faux filet|boeuf', 'portion', 200, 420, 52, 0, 24, 'proteine', ''],
  ['steak-hache', 'Steak haché', 'steak hache|hamburger viande|hache', 'pièce', 125, 280, 25, 0, 20, 'proteine', ''],
  ['porc', 'Rôti / côte de porc', 'roti de porc|cote de porc|porc|filet de porc|cotelette', 'portion', 180, 380, 46, 0, 22, 'proteine', ''],
  ['saucisse', 'Saucisse', 'saucisse|saucisses|chipolata|merguez|boudin', 'pièce', 100, 300, 14, 2, 26, 'proteine', ''],
  ['saumon', 'Pavé de saumon', 'saumon|pave de saumon', 'portion', 150, 310, 31, 0, 20, 'proteine', ''],
  ['poisson-blanc', 'Poisson blanc', 'cabillaud|colin|merlu|poisson blanc|dos de cabillaud|lieu|poisson', 'portion', 150, 140, 30, 0, 1.5, 'proteine', ''],
  ['crevettes', 'Crevettes', 'crevettes|crevette|gambas', 'portion', 120, 120, 26, 0, 1.5, 'proteine', ''],
  ['oeuf', 'Œuf', 'oeuf|oeufs|œuf|œufs|oeuf dur', 'pièce', 55, 75, 6.3, 0.4, 5, 'proteine', ''],
  ['omelette', 'Omelette (2 œufs)', 'omelette', 'pièce', 130, 190, 13, 1, 15, 'proteine', ''],
  ['jambon', 'Jambon (tranche)', 'jambon|tranche de jambon', 'tranche', 30, 35, 6, 0.3, 1, 'proteine', ''],
  // ——— Accompagnements ———
  ['riz', 'Riz cuit', 'riz', 'portion', 150, 195, 4, 42, 0.5, 'feculent', ''],
  ['pates', 'Pâtes cuites (nature)', 'pates|spaghetti|penne|tagliatelles', 'portion', 200, 300, 11, 60, 2, 'feculent', ''],
  ['pdt', 'Pommes de terre cuites', 'pommes de terre|patates|pomme de terre|pommes vapeur|grenailles', 'portion', 200, 170, 4, 36, 0.2, 'feculent', ''],
  ['puree', 'Purée', 'puree|puree de pommes de terre', 'portion', 200, 220, 4, 30, 9, 'feculent', 'lac'],
  ['croquettes-pdt', 'Croquettes de pommes de terre', 'croquettes|croquettes de pommes de terre', 'pièce', 30, 60, 1, 7, 3, 'feculent', ''],
  ['legumes', 'Légumes cuits', 'legumes|legumes verts|haricots|brocoli|carottes|ratatouille|poelee de legumes|epinards|chou', 'portion', 150, 50, 2.5, 8, 0.5, 'legume', ''],
  ['pain', 'Pain (tranche)', 'pain|tranche de pain|tartine|toast', 'tranche', 30, 75, 2.6, 14, 0.8, 'feculent', ''],
  ['baguette', 'Baguette (¼)', 'baguette|morceau de baguette', 'morceau', 60, 160, 5, 32, 1, 'feculent', ''],
  ['pistolet', 'Pistolet', 'pistolet|petit pain', 'pièce', 50, 140, 4.5, 27, 1.2, 'feculent', ''],
  ['gruyere', 'Gruyère / fromage râpé', 'gruyere|fromage rape|emmental|parmesan|comte', 'portion (30 g)', 30, 120, 8, 0, 10, 'gras', ''],
  ['fromage', 'Fromage (part)', 'fromage|brie|camembert|gouda|cheddar|mozzarella', 'part (30 g)', 30, 110, 7, 0.3, 9, 'gras', ''],
  ['beurre', 'Beurre', 'beurre', 'noisette (10 g)', 10, 72, 0.1, 0, 8, 'gras', ''],
  // ——— Sauces ———
  ['mayo', 'Mayonnaise', 'mayonnaise|mayo', 'c. à soupe', 15, 95, 0.2, 0.5, 10.5, 'sauce', ''],
  ['sauce-frites', 'Sauce frites (andalouse, samouraï, américaine…)', 'andalouse|samourai|samouraï|americaine|sauce frites|sauce cocktail|tartare|sauce brazil|sauce pita', 'c. à soupe', 15, 85, 0.2, 2, 8.5, 'sauce', ''],
  ['ketchup', 'Ketchup', 'ketchup', 'c. à soupe', 15, 20, 0.2, 5, 0, 'sauce', ''],
  ['bearnaise', 'Béarnaise / sauce au beurre', 'bearnaise|sauce bearnaise|hollandaise', 'c. à soupe', 15, 85, 0.2, 0.2, 9.5, 'sauce', 'lac'],
  ['sauce-creme', 'Sauce crème / poivre', 'sauce creme|sauce au poivre|sauce poivre|sauce a la creme', 'portion (50 ml)', 50, 140, 1.5, 3, 14, 'sauce', 'lac'],
  ['sauce-champ', 'Sauce aux champignons', 'sauce champignon|sauce aux champignons|sauce forestiere', 'portion (50 ml)', 50, 120, 1.5, 3, 12, 'sauce', 'lac mush'],
  ['sauce-tomate', 'Sauce tomate', 'sauce tomate|coulis', 'portion (50 ml)', 50, 30, 1, 5, 1, 'sauce', ''],
  ['jus-viande', 'Jus de viande', 'jus de viande|jus|sauce brune', 'portion (50 ml)', 50, 30, 1, 3, 1.5, 'sauce', ''],
  ['vinaigrette', 'Vinaigrette', 'vinaigrette|sauce salade', 'c. à soupe', 15, 75, 0, 1, 8, 'sauce', ''],
  ['huile', 'Huile', 'huile|huile d olive', 'c. à soupe', 10, 90, 0, 0, 10, 'sauce', ''],
  // ——— Desserts & snacks ———
  ['tiramisu', 'Tiramisu', 'tiramisu', 'part', 120, 350, 6, 32, 22, 'dessert', 'lac'],
  ['mousse-choc', 'Mousse au chocolat', 'mousse au chocolat|mousse chocolat|mousse', 'pot', 100, 260, 5, 25, 16, 'dessert', 'lac'],
  ['glace', 'Glace (boule)', 'glace|boule de glace|creme glacee', 'boule', 60, 120, 2, 14, 6, 'dessert', 'lac'],
  ['sorbet', 'Sorbet (boule)', 'sorbet', 'boule', 60, 70, 0.2, 17, 0, 'dessert', ''],
  ['dame-blanche', 'Dame blanche', 'dame blanche', 'coupe', 200, 450, 6, 50, 25, 'dessert', 'lac'],
  ['tarte', 'Tarte (part)', 'tarte|tarte aux pommes|tarte au riz|tarte au sucre|tarte aux fruits', 'part', 130, 320, 5, 45, 13, 'dessert', 'lac'],
  ['gateau', 'Gâteau (part)', 'gateau|cake|gateau au chocolat|brownie|fondant', 'part', 100, 400, 5, 48, 20, 'dessert', 'lac'],
  ['frangipane', 'Frangipane / galette des rois', 'frangipane|galette des rois|macaron|massepain|amandes|amande|financier|nougat', 'part', 100, 430, 8, 45, 24, 'dessert', 'alm lac'],
  ['crepe', 'Crêpe au sucre', 'crepe|crepes|pannenkoek', 'pièce', 90, 190, 5, 28, 6, 'dessert', 'lac'],
  ['gaufre-liege', 'Gaufre de Liège', 'gaufre de liege|gaufre liege|gaufre', 'pièce', 90, 300, 5, 38, 14, 'dessert', 'lac'],
  ['gaufre-bxl', 'Gaufre de Bruxelles (sucre impalpable)', 'gaufre de bruxelles|gaufre bruxelles', 'pièce', 80, 200, 4, 24, 9, 'dessert', 'lac'],
  ['fruits', 'Fruit / salade de fruits', 'fruit|fruits|salade de fruits|pomme|banane|orange|poire|fraises', 'portion', 150, 80, 1, 18, 0.3, 'dessert', ''],
  ['croissant', 'Croissant', 'croissant', 'pièce', 55, 230, 4.5, 25, 12, 'snack', 'lac'],
  ['pain-choc', 'Pain au chocolat / couque', 'pain au chocolat|couque|couque suisse|chocolatine', 'pièce', 70, 290, 5, 33, 15, 'snack', 'lac'],
  ['speculoos', 'Speculoos', 'speculoos|spéculoos|biscuit', 'pièce', 7, 34, 0.4, 5, 1.3, 'snack', ''],
  ['cookie', 'Cookie', 'cookie|cookies', 'pièce', 40, 200, 2.5, 26, 10, 'snack', 'nut'],
  ['chocolat', 'Chocolat (carré)', 'chocolat|carre de chocolat|praline|pralines', 'carré', 10, 55, 0.7, 5.5, 3.3, 'snack', 'nut'],
  ['barre-choc', 'Barre chocolatée (Mars, Twix, Snickers…)', 'mars|twix|snickers|kitkat|kit kat|bounty|lion|barre chocolatee|leo', 'barre', 50, 240, 3, 31, 12, 'snack', 'nut'],
  ['chips', 'Chips (paquet 45 g)', 'chips|paquet de chips', 'paquet', 45, 240, 3, 23, 15, 'snack', ''],
  ['cacahuetes', 'Cacahuètes (poignée)', 'cacahuetes|cacahuete|arachides', 'poignée', 30, 180, 8, 4, 15, 'snack', 'nut'],
  ['bonbons', 'Bonbons (poignée)', 'bonbons|haribo|bonbon', 'poignée', 30, 100, 2, 23, 0, 'snack', ''],
  ['mms', 'M&M\'s (paquet)', 'm&m s|m&ms|mms|m and m', 'paquet', 45, 230, 2, 31, 10, 'snack', 'nut'],
  // ——— Fast-food ———
  ['bigmac', 'Big Mac', 'big mac|bigmac', 'pièce', 215, 503, 26, 42, 25, 'plat', 'lac'],
  ['mcchicken', 'McChicken / burger poulet', 'mcchicken|mc chicken|chicken burger|burger poulet', 'pièce', 190, 390, 17, 40, 17, 'plat', ''],
  ['cheeseburger', 'Cheeseburger (fast-food)', 'cheeseburger', 'pièce', 120, 300, 15, 31, 12, 'plat', 'lac'],
  ['nuggets', 'Nuggets', 'nuggets|nugget|chicken nuggets', 'pièce', 17, 45, 2.6, 2.7, 2.6, 'proteine', ''],
  ['frites-ff', 'Frites fast-food (moyennes)', 'frites mcdo|frites moyennes|frites quick', 'portion', 110, 330, 3.5, 42, 16, 'feculent', ''],
  ['sandwich', 'Sandwich jambon-fromage', 'sandwich|sandwich jambon fromage|club', 'pièce', 200, 450, 22, 45, 19, 'plat', 'lac'],
  ['sandwich-poulet', 'Sandwich poulet crudités', 'sandwich poulet|sandwich poulet crudites|sandwich dagobert', 'pièce', 220, 420, 25, 45, 14, 'plat', ''],
  ['sandwich-thon', 'Sandwich thon mayo', 'sandwich thon|thon mayo', 'pièce', 220, 480, 22, 45, 22, 'plat', ''],
  ['panini', 'Panini', 'panini', 'pièce', 220, 520, 24, 50, 24, 'plat', 'lac'],
  ['wrap', 'Wrap poulet', 'wrap|wraps', 'pièce', 220, 450, 25, 45, 17, 'plat', ''],
  // ——— Boissons ———
  ['eau', 'Eau', 'eau|eau plate|eau petillante|spa', 'verre', 250, 0, 0, 0, 0, 'boisson', ''],
  ['soda', 'Soda (Coca, Fanta…)', 'coca|coca cola|fanta|sprite|soda|limonade|orangina|schweppes|cola', 'canette 33 cl', 330, 139, 0, 35, 0, 'boisson', ''],
  ['soda-zero', 'Soda zéro / light', 'coca zero|zero|light|pepsi max|cola zero', 'canette 33 cl', 330, 1, 0, 0, 0, 'boisson', ''],
  ['icetea', 'Ice Tea', 'ice tea|icetea|the glace', 'canette 33 cl', 330, 90, 0, 22, 0, 'boisson', ''],
  ['jus', 'Jus d\'orange / de fruits', 'jus d orange|jus de fruits|jus', 'verre 20 cl', 200, 90, 1, 20, 0, 'boisson', ''],
  ['redbull', 'Boisson énergisante', 'red bull|redbull|monster|boisson energisante', 'canette 25 cl', 250, 112, 0, 27, 0, 'boisson', ''],
  ['biere', 'Bière pils (Jupiler, Stella…)', 'biere|jupiler|stella|pils|maes|cara|bière', 'verre 25 cl', 250, 105, 0.8, 8, 0, 'boisson', ''],
  ['biere-speciale', 'Bière spéciale (Leffe, Duvel, Chimay…)', 'leffe|duvel|chimay|kwak|karmeliet|westmalle|grimbergen|orval|biere speciale|triple|tripel|kriek', 'verre 33 cl', 330, 230, 1.5, 18, 0, 'boisson', ''],
  ['vin', 'Vin (verre)', 'vin|vin rouge|vin blanc|rose|champagne|cava|prosecco', 'verre 12,5 cl', 125, 90, 0.1, 3, 0, 'boisson', ''],
  ['cocktail', 'Cocktail (mojito, spritz…)', 'cocktail|mojito|spritz|pina colada|sex on the beach|caipirinha', 'verre', 200, 200, 0, 20, 0, 'boisson', ''],
  ['alcool-fort', 'Alcool fort (shot 4 cl)', 'vodka|whisky|rhum|gin|shot|tequila|jager|jagermeister', 'shot', 40, 95, 0, 0, 0, 'boisson', ''],
  ['gin-tonic', 'Gin tonic / soft + alcool', 'gin tonic|vodka redbull|whisky coca|rhum coca', 'verre', 250, 180, 0, 20, 0, 'boisson', ''],
  ['cafe', 'Café noir', 'cafe|espresso|cafe noir|americano', 'tasse', 100, 2, 0.1, 0, 0, 'boisson', ''],
  ['latte', 'Café au lait / latte', 'latte|cafe au lait|cappuccino|macchiato|flat white', 'tasse', 250, 120, 6, 10, 6, 'boisson', 'lac'],
  ['choco-chaud', 'Chocolat chaud', 'chocolat chaud|cecemel|chocomel', 'tasse', 250, 210, 8, 28, 7, 'boisson', 'lac'],
  ['smoothie', 'Smoothie', 'smoothie|milkshake', 'verre 25 cl', 250, 150, 2, 32, 1, 'boisson', '']
];
const OUT_DB = OUT_DB_RAW.map(r => ({ id: r[0], n: r[1], al: r[2].split('|'), u: r[3], g: r[4], kcal: r[5], p: r[6], c: r[7], f: r[8], cat: r[9], fl: r[10] ? r[10].split(' ') : [] }));

const OutParse = {
  norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/['’`]/g, ' ').replace(/[^a-z0-9&.,\s-]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim(); },
  STOP: new Set(['de', 'du', 'des', 'd', 'la', 'le', 'les', 'l', 'au', 'aux', 'a', 'en', 'un', 'une', 'mon', 'ma', 'mes', 'avec', 'sans', 'et', 'j', 'ai', 'mange', 'bu', 'pris', 'puis', 'aussi', 'maison', 'environ', 'peu', 'beaucoup', 'petit', 'petite', 'petits', 'petites', 'grand', 'grande', 'grands', 'grandes', 'gros', 'grosse', 'bonne', 'bon', 'demi', 'moitie', 'quelques', 'plusieurs']),
  NUM: { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, trente: 30, demi: 0.5, demie: 0.5, moitie: 0.5, quelques: 3, plusieurs: 3 },
  /* Unités de mesure : → grammes / ml (null = « portion » de l'aliment) */
  UNITS: [[/^(g|gr|gramme|grammes)$/, 1], [/^(kg|kilo|kilos)$/, 1000], [/^(ml)$/, 1], [/^(cl)$/, 10], [/^(dl)$/, 100], [/^(l|litre|litres)$/, 1000]],
  PORTION_WORDS: ['assiette', 'assiettes', 'bol', 'bols', 'part', 'parts', 'portion', 'portions', 'tranche', 'tranches', 'verre', 'verres', 'canette', 'canettes', 'bouteille', 'bouteilles', 'piece', 'pieces', 'morceau', 'morceaux', 'poignee', 'poignees', 'cuillere', 'cuilleres', 'cs', 'cuillere a soupe', 'boule', 'boules', 'barquette', 'box', 'paquet', 'paquets', 'tasse', 'tasses', 'pot', 'pots', 'cornet', 'cornets', 'shot', 'shots', 'pinte', 'pintes', 'demi', 'carre', 'carres', 'barre', 'barres', 'coupe'],
  tokens(s) { return OutParse.norm(s).split(' ').filter(Boolean).map(t => t.length > 4 && /s$/.test(t) && !/ss$/.test(t) ? t.slice(0, -1) : t); },
  lev(a, b) { if (Math.abs(a.length - b.length) > 1) return 2; let d = 0, i = 0, j = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } d++; if (d > 1) return 2; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return d + (a.length - i) + (b.length - j); },
  tokEq(a, b) { return a === b || (a.length >= 5 && b.length >= 5 && (a.startsWith(b) || b.startsWith(a) || OutParse.lev(a, b) <= 1)); },
  match(segTokens) {
    let best = null;
    OUT_DB.forEach(e => e.al.forEach(al => {
      const at = OutParse.tokens(al).filter(t => !OutParse.STOP.has(t)); if (!at.length) return;
      const hit = at.filter(t => segTokens.some(s => OutParse.tokEq(s, t))).length;
      if (!hit) return;
      const score = hit / at.length + hit * 0.08;
      if (hit / at.length >= 0.99 || (at.length >= 2 && hit / at.length >= 0.66)) { if (!best || score > best.score) best = { e, score, al }; }
    }));
    return best;
  },
  /* Découpe la phrase en éléments : « 8 California thon avocat et 8 California poulet concombre » */
  split(text) {
    return String(text || '').split(/\n|;|,(?!\d)|\+|\s+(?:et|avec|plus|puis|ainsi que)\s+/i).map(s => s.trim()).filter(Boolean);
  },
  qty(seg) {
    const n = OutParse.norm(seg); let q = null, grams = null, mult = 1, portionWord = null;
    const m = /(\d+(?:[.,]\d+)?)\s*(kg|kilos?|g|gr|grammes?|ml|cl|dl|l|litres?)\b/.exec(n);
    if (m) { const v = parseFloat(m[1].replace(',', '.')); const u = OutParse.UNITS.find(x => x[0].test(m[2])); grams = v * (u ? u[1] : 1); }
    const mn = /(^|\s)(\d+(?:[.,]\d+)?|½)(\s|$|x)/.exec(n);
    if (!m && mn) q = mn[2] === '½' ? 0.5 : parseFloat(mn[2].replace(',', '.'));
    if (q == null && !grams) { const w = n.split(' ').find(t => OutParse.NUM[t] != null); if (w) q = OutParse.NUM[w]; }
    if (/\bun peu\b|\bun petit peu\b|\bune pointe\b|\bune noisette\b/.test(n)) mult *= 0.5;
    if (/\bbeaucoup\b|\bgrosse? portion\b|\bresservi\b|\brab\b|\bdouble\b/.test(n)) mult *= 1.5;
    if (/\b(petite?s?)\b/.test(n)) mult *= 0.7;
    if (/\b(grande?s?|grosse?s?|gros)\b/.test(n)) mult *= 1.35;
    if (/\bdemi\b|\bmoitie\b/.test(n) && q == null) q = 0.5;
    portionWord = OutParse.PORTION_WORDS.find(w => new RegExp('\\b' + w + '\\b').test(n)) || null;
    if (/\bpinte\b/.test(n)) grams = 500;
    return { q, grams, mult, portionWord };
  },
  /* → [{ text, e (entrée de la base) | null, units, grams, kcal, p, c, f, flags }] */
  parse(text) {
    const out = [];
    OutParse.split(text).forEach(seg => {
      const tk = OutParse.tokens(seg).filter(t => !OutParse.STOP.has(t) && !/^\d/.test(t) && !OutParse.NUM[t]);
      const mt = OutParse.match(tk);
      const qd = OutParse.qty(seg);
      if (!mt) { out.push({ text: seg, e: null }); return; }
      const e = mt.e;
      let units = qd.grams ? qd.grams / e.g : (qd.q != null ? qd.q : 1);
      units *= qd.mult;
      units = Math.round(units * 100) / 100;
      out.push(OutParse.make(seg, e, units));
    });
    return out;
  },
  make(text, e, units) {
    return { text, e, id: e.id, name: e.n, units, unit: e.u, grams: Math.round(e.g * units), kcal: e.kcal * units, p: e.p * units, c: e.c * units, f: e.f * units, flags: e.fl.slice() };
  },
  total(items) { return items.filter(i => i.e).reduce((t, i) => ({ kcal: t.kcal + i.kcal, p: t.p + i.p, c: t.c + i.c, f: t.f + i.f }), { kcal: 0, p: 0, c: 0, f: 0 }); }
};

/* =====================================================================
 * Conseiller « Que choisir à table » : ce qu'il y a sur la table → assiette idéale
 * ===================================================================== */
const TABLE_CHOICES = {
  'Entrées': ['soupe', 'salade-verte', 'tomate-crevettes', 'scampis', 'croquettes-crevettes', 'croquettes-fromage', 'charcuterie', 'nem', 'rouleau-printemps'],
  'Protéines / plats': ['blanc-poulet', 'poulet-roti', 'dinde', 'poisson-blanc', 'saumon', 'crevettes', 'steak', 'porc', 'boulets', 'carbonnade', 'saucisse', 'moules-frites', 'lasagne', 'vol-au-vent', 'waterzooi', 'bolo', 'quiche', 'pizza-part'],
  'Accompagnements': ['legumes', 'salade-verte', 'pdt', 'riz', 'pates', 'frites', 'puree', 'croquettes-pdt', 'gratin-dauph', 'stoemp', 'pain', 'baguette'],
  'Sauces': ['jus-viande', 'sauce-tomate', 'vinaigrette', 'ketchup', 'mayo', 'sauce-frites', 'bearnaise', 'sauce-creme', 'sauce-champ'],
  'Desserts': ['fruits', 'sorbet', 'glace', 'mousse-choc', 'tarte', 'gateau', 'tiramisu', 'dame-blanche', 'crepe', 'fromages'],
  'Boissons': ['eau', 'soda-zero', 'vin', 'biere', 'biere-speciale', 'soda', 'jus', 'cocktail']
};
const OutAdvisor = {
  byId(id) { return OUT_DB.find(e => e.id === id); },
  /* budget : { kcal, p } disponibles pour ce repas */
  advise(ids, budget) {
    const E = ids.map(OutAdvisor.byId).filter(Boolean);
    const bad = E.filter(e => e.fl.indexOf('alm') >= 0 || e.fl.indexOf('mush') >= 0);
    const ok = E.filter(e => bad.indexOf(e) < 0);
    const dens = e => e.kcal / Math.max(1, e.g); const pd = e => e.kcal ? e.p * 4 / e.kcal : 0;
    const prots = ok.filter(e => e.cat === 'proteine' || (e.cat === 'plat' && pd(e) >= 0.22)).sort((a, b) => pd(b) - pd(a));
    const vegs = ok.filter(e => e.cat === 'legume');
    const starches = ok.filter(e => e.cat === 'feculent').sort((a, b) => dens(a) - dens(b));
    const sauces = ok.filter(e => e.cat === 'sauce').sort((a, b) => a.kcal - b.kcal);
    const desserts = ok.filter(e => e.cat === 'dessert').sort((a, b) => a.kcal - b.kcal);
    const drinks = ok.filter(e => e.cat === 'boisson').sort((a, b) => a.kcal - b.kcal);
    const entrees = ok.filter(e => e.cat === 'entree').sort((a, b) => a.kcal / Math.max(1, a.p) - b.kcal / Math.max(1, b.p));
    const plate = []; let kcal = 0, p = 0;
    const add = (e, units, why) => { units = Math.max(0.25, Math.round(units * 4) / 4); plate.push({ e, units, why, kcal: e.kcal * units, p: e.p * units }); kcal += e.kcal * units; p += e.p * units; };
    // 1) protéine maigre en premier, quantité pour couvrir le besoin
    if (prots.length) { const pr = prots[0]; add(pr, Math.min(1.75, Math.max(0.75, (budget.p || 35) / Math.max(5, pr.p))), 'ta source de protéines (la plus maigre)'); }
    // 2) légumes à volonté (½ assiette)
    if (vegs.length) add(vegs[0], 1.5, '½ assiette : volume, fibres, presque pas de calories');
    // 3) sauce : 1 c. à soupe de la plus légère
    if (sauces.length) add(sauces[0], sauces[0].u.indexOf('c. à soupe') >= 0 ? 1 : 0.5, 'la plus légère, 1 cuillère');
    // 4) féculent : ce qu'il reste dans le budget (garde 10 % de marge)
    const left = budget.kcal * 0.9 - kcal;
    if (starches.length && left > 60) { const st = starches[0]; add(st, Math.min(1, left / st.kcal), 'le plus léger : ¼ d\'assiette'); }
    const leftD = budget.kcal - kcal;
    // 5) dessert seulement s'il reste de la place
    let dessertTxt = null;
    if (desserts.length) {
      const d = desserts[0];
      if (leftD >= d.kcal * 0.8) add(d, Math.min(1, leftD / d.kcal), 'il te reste de la place');
      else dessertTxt = 'Dessert : goûte 2–3 cuillères de « ' + d.n + ' » (≈ ' + Math.round(d.kcal * 0.3) + ' kcal) ou prends un fruit / café.';
    }
    const drink = drinks.find(d => d.kcal < 5) || null;
    const verdict = e => {
      if (bad.indexOf(e) >= 0) return 'no';
      if (plate.some(x => x.e === e)) return 'yes';
      if (e.cat === 'sauce' && e.kcal >= 80) return 'limit';
      if (e.cat === 'feculent' && dens(e) > 2) return 'limit';
      if (e.cat === 'dessert' || e.cat === 'snack') return 'limit';
      if (e.cat === 'boisson') return e.kcal < 5 ? 'yes' : 'limit';
      if (e.cat === 'entree') return e === entrees[0] && e.kcal <= 150 ? 'ok' : 'limit';
      if (pd(e) < 0.18 && e.kcal > 400) return 'limit';
      return 'ok';
    };
    return {
      plate, kcal, p, drink, dessertTxt,
      yes: E.filter(e => verdict(e) === 'yes' || verdict(e) === 'ok'),
      limit: E.filter(e => verdict(e) === 'limit'),
      no: bad,
      lac: E.filter(e => e.fl.indexOf('lac') >= 0)
    };
  }
};

if (typeof module !== 'undefined') module.exports = { OUT_DB, OutParse, OutAdvisor, TABLE_CHOICES };
