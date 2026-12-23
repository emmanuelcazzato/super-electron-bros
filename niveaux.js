// Silicium : seize niveaux, dans l'ordre du cours d'architecture, une seule idée nouvelle par niveau.
// Chaque niveau : vivre le phénomène, le construire à l'atelier, le prédire aux portiques.
const REG = (w, x, k, txt) => [8, 4, 2, 1].forEach((p, i) => w.cube(x + i * 2.7, 3.5, p, k));
const CODE = (w, x, k) => [2, 1].forEach((p, i) => w.cube(x + i * 3.2, 3.5, p, k, i ? 'F0' : 'F1'));
const NIVEAUX = [
  { nom: 'La piste de cuivre', sous: '1 : le courant passe. 0 : il ne passe pas.', theme: 'vert', A: 0, B: 0, sig: 'A', fait(w) {
    w.sol0(-14, 27).note(0, 'Flèches pour rouler, Espace pour sauter.', 6).coinsRow(5, 1, 4).bloc(14, 3, 1, '103').capa(18.6, 1.1, 2.1, '470 µF').arc(12.6, 2.4, 6, 1.6).mini(21.5, 26);
    w.sol0(30.5, 55).arc(27.4, 2.2, 3, 1.3).check(33).note(33.5, 'Espace encore, en l’air : une figure !', 5).rail(38, 46, 1.5).coinsRow(38.6, 2.7, 5).note(49.5, 'Plus de piste. Touche A : je mets 1.', 6);
    w.pont(55, 63, 'A').coinsRow(56.6, 1, 4).sol0(63, 84).check(65).note(69, 'Ce mur existe quand A vaut 1.', 5).mur(74, 'A').coinsRow(76, 1, 3).pont(84, 90, 'A').arc(84.6, 1.4, 4, 1);
    w.sol0(90, 128).check(92).tremp(96).rail(100, 109, 4.2).coinsRow(101, 5.4, 6).mini(103, 108).fin(121); return 128; } },
  { nom: 'Le transistor', sous: 'Un interrupteur commandé par sa base.', theme: 'vert', A: 0, B: 0, sig: 'A', q: ['T'], fait(w) {
    w.sol0(-14, 14).note(1, 'Base à 1 : le courant passe.', 6).coinsRow(5, 1, 4).pont(14, 21, 'A').arc(15.4, 1.2, 4, 1.2).sol0(21, 30).check(23).mini(24, 29).pont(30, 35, 'A').sol0(35, 60).check(37).atelier(45, 'T').coinsRow(47, 1, 3).quiz(59);
    w.pont(60, 65, 'A').mur(67.2, 'A').sol0(65, 80).coinsRow(69.5, 1, 3).check(70).note(75.5, 'Le Bug ! Je passe, puis je coupe derrière moi.', 5); w.chase = { x: 77, v: 6.3 }; w.pont(80, 88, 'A').arc(81, 1.2, 5, 1.2).sol0(88, 118).note(89, 'Maintenant : A à 0 !', 7).check(98).rail(101, 109, 1.6).coinsRow(101.6, 2.8, 5).fin(113); return 118; } },
  { nom: 'En série', sous: 'Un transistor après l’autre.', theme: 'bleu', A: 0, B: 0, sig: 'AB', q: ['SER', 'T'], fait(w) {
    w.sol0(-14, 12).note(1, 'Deux canaux à la suite. Il me faut les deux.', 6).coinsRow(4, 1, 4).pont(12, 17, 'A').pont(17, 22, 'B').arc(14, 1.2, 5, 1.2).sol0(22, 44).check(24).atelier(32.5, 'SER').quiz(43.4);
    w.pont(44, 49, 'B').pont(49, 54, 'A').coinsRow(45.2, 1, 6, 1.3).sol0(54, 72).check(56).capa(61, 1.1, 2.1, '220 µF').mini(63, 70).pont(72, 79, 'ET').arc(73.4, 1.2, 4, 1.2).sol0(79, 112).check(81).tremp(84).rail(88, 95, 4.2).coinsRow(88.8, 5.4, 4).fin(106); return 112; } },
  { nom: 'En parallèle', sous: 'Deux chemins, un seul suffit.', theme: 'bleu', A: 0, B: 0, sig: 'AB', q: ['PAR', 'SER'], fait(w) {
    w.sol0(-14, 12).note(1, 'Un chemin en haut, un chemin en bas.', 6).coinsRow(4, 1, 4).mod(7.5, 11.5, 2.8, 'U2').pont(12, 20, 'A', 2.8).pont(12, 20, 'B').coinsRow(13.5, 4, 4).coinsRow(13.5, 1, 4).sol0(20, 44).check(22).atelier(30, 'PAR').quiz(41);
    w.mod(41.6, 43.8, 2.8, 'U3').sol0(50, 66).pont(44, 50, 'B', 2.8).pont(44, 50, 'A').coinsRow(45.2, 1, 3).check(52).mini(55, 60); w.chase = { x: 63, v: 6.2 }; w.pont(66, 73, 'OU').arc(67.4, 1.2, 4, 1.2).sol0(73, 108).check(75).rail(79, 87, 1.6).coinsRow(79.6, 2.8, 5).quiz(98).fin(103); return 108; } },
  { nom: 'L’inverseur', sous: 'La sortie dit toujours l’inverse.', theme: 'bleu', A: 0, B: 0, sig: 'A', q: ['INV', 'PAR', 'SER'], fait(w) {
    w.sol0(-14, 12).note(1, 'A vaut 0… et pourtant, ça passe ?', 6).coinsRow(4, 1, 4).pont(12, 19, 'NON').arc(13.4, 1.2, 4, 1.2).sol0(19, 40).check(21).atelier(28.5, 'NON').quiz(39.4);
    w.pont(40, 46, 'A').pont(46, 52, 'NON').coinsRow(41.4, 1, 3).coinsRow(47.4, 1, 3).sol0(52, 66).check(54).mini(55, 60).mur(63, 'NON').pont(66, 71, 'NON').pont(71, 76, 'A', 2.2).pont(76, 81, 'NON', 4.2).coinsRow(72, 3.4, 3).coinsRow(77, 5.4, 3);
    w.sol0(81, 94).check(83).capa(89, 1.1, 2, '220 µF'); w.chase = { x: 92, v: 6.4 }; w.pont(94, 99, 'A').pont(99, 104, 'NON').pont(104, 109, 'A').arc(95, 1.4, 4, .8).arc(105, 1.4, 4, .8).sol0(109, 142).check(111).quiz(127).fin(136); return 142; } },
  { nom: 'Combiner', sous: 'Série, parallèle et inverseur ensemble.', theme: 'noir', A: 0, B: 0, sig: 'ABr', nr: 'C', q: ['MIXT', 'INV', 'SER', 'PAR'], fait(w) {
    w.sol0(-14, 12).note(1, 'Quand est-ce que ça ne passe plus ?', 6).coinsRow(4, 1, 4).pont(12, 19, 'NAND').arc(13.4, 1.2, 4, 1.2).sol0(19, 43).check(21).atelier(33, 'NANDT').pont(43, 50, 'MIX').arc(44.4, 1.2, 4, 1.2);
    w.sol0(50, 74).check(52).mini(53, 57).atelier(62, 'MIX').quiz(73.4).pont(74, 80, 'NAND').pont(80, 86, 'MIX').arc(75, 1.4, 4, .8).arc(81, 1.4, 4, .8).sol0(86, 118).check(88).rail(92, 99, 1.6).coinsRow(92.6, 2.8, 4).atelier(107, 'EX3').fin(113); return 118; } },
  { nom: 'Des symboles', sous: 'Une porte cache un montage.', theme: 'vert', A: 0, B: 0, sig: 'AB', q: ['NAND', 'NOR', 'ET', 'OU'], fait(w) {
    w.sol0(-14, 24).note(1, 'Plus de transistors à dessiner : une porte suffit.', 6).coinsRow(4, 1, 4).atelier(18, 'NAND').pont(24, 31, 'NAND').arc(25.4, 1.2, 4, 1.2).sol0(31, 54).check(33).mini(34, 39).atelier(47, 'NOR').pont(54, 61, 'NOR').arc(55.4, 1.2, 4, 1.2);
    w.sol0(61, 78).check(63).quiz(76).asc(80.6, 3.4, 0, 5, 'NAND').mod(83.4, 88, 5, 'U7').coinsRow(84, 6, 3).pont(88, 94, 'NOR', 5).coinsRow(89, 6, 3).mod(94, 98, 5, 'U8').sol0(99, 134).check(101).tremp(103).rail(107, 115, 4.2).coinsRow(107.8, 5.4, 5).quiz(127).fin(131); return 134; } },
  { nom: 'La porte XOR', sous: '1 si A et B sont différents.', theme: 'bleu', A: 0, B: 0, sig: 'AB', q: ['XOR', 'NOR', 'NAND', 'OU'], fait(w) {
    w.sol0(-14, 12).note(1, 'Comme les deux interrupteurs d’un couloir.', 6).coinsRow(4, 1, 4).pont(12, 19, 'XOR').arc(13.4, 1.2, 4, 1.2).sol0(19, 43).check(21).mur(25, 'XOR').atelier(31.5, 'XOR').quiz(42.4);
    w.pont(43, 48, 'XOR').pont(48, 53, 'ET').pont(53, 58, 'XOR').coinsRow(44.2, 1, 3).coinsRow(54.2, 1, 3).sol0(58, 74).check(60).rail(62.5, 69, 1.6).coinsRow(63, 2.8, 4).asc(76.6, 3.2, 0, 5, 'XOR').coinsRow(75.8, 6.2, 2).mod(79.4, 84, 5, 'U4');
    w.sol0(85, 120).check(87).mini(89, 92).quiz(104).fin(114); return 120; } },
  { nom: 'Le registre', sous: 'Compter avec 8, 4, 2 et 1.', theme: 'noir', A: 0, B: 0, sig: '', bits: 1, q: ['XOR', 'ET', 'NOR'], fait(w) {
    w.sol0(-14, 32).note(1, 'Je tape sous un cube : 0 devient 1.', 7); REG(w, 8, 0); w.coinsRow(7.4, 1, 6, 1.7).porte(22, 5, '5', '4 + 1 = 5.').mini(24.5, 31); w.sol0(35.5, 62).arc(32.4, 2.2, 3, 1.3).check(37).mod(36.2, 38.8, 2.4, 'R0'); REG(w, 41, 1); w.porte(55, 10, '10', '8 + 2 = 10.').coinsRow(42, 6.2, 5, 1.7).mini(57, 61.5);
    w.mod(63.4, 67, 2.2, 'R1').mod(68.4, 72, 4.2, 'R2').coinsRow(64, 3.3, 3, 1.1).coinsRow(69, 5.3, 3, 1.1).sol0(73.4, 124).check(75); REG(w, 79, 2); w.porte(93, 13, '13', '8 + 4 + 1 = 13.').check(95).quiz(109).fin(118); return 124; } },
  { nom: 'Le demi-additionneur', sous: '1 + 1 = 10', theme: 'vert', A: 0, B: 0, sig: 'AB', q: ['SOM2', 'RET2', 'XOR', 'ET'], fait(w) {
    w.sol0(-14, 12).note(1, 'Deux canaux : la somme, puis la retenue.', 6).coinsRow(4, 1, 4).pont(12, 18, 'SOM2').sol0(18, 26).check(20).coinsRow(21, 1, 3).pont(26, 32, 'RET2').arc(27, 1.2, 4, 1.2).sol0(32, 56).check(34).atelier(44, 'DEMI').quiz(55.4);
    w.pont(56, 61, 'SOM2').pont(61, 66, 'RET2').coinsRow(57.2, 1, 3).coinsRow(62.2, 1, 3).sol0(66, 80).check(68).mini(71, 78); w.chase = { x: 77, v: 6.2 }; w.pont(80, 86, 'SOM2').pont(86, 92, 'RET2').arc(81, 1.4, 4, .8).sol0(92, 128).check(94).quiz(110).fin(121); return 128; } },
  { nom: 'Le full adder', sous: 'Trois bits à additionner.', theme: 'bleu', A: 0, B: 0, sig: 'ABr', q: ['SOM', 'RET', 'SOM2', 'RET2'], fait(w) {
    w.sol0(-14, 12).note(1, 'Un troisième bit arrive : la retenue Cin.', 6).coinsRow(4, 1, 4).pont(12, 18, 'SOM').sol0(18, 26).check(20).coinsRow(21, 1, 3).pont(26, 32, 'RET').arc(27, 1.2, 4, 1.2).sol0(32, 56).check(34).atelier(44, 'FULL').quiz(55.4);
    w.pont(56, 61, 'RET').pont(61, 66, 'SOM').coinsRow(57.2, 1, 3).coinsRow(62.2, 1, 3).sol0(66, 80).check(68).capa(75, 1.1, 2, '220 µF').asc(82.6, 3.2, 0, 5, 'RET').coinsRow(81.8, 6.2, 2).mod(85.4, 90, 5, 'U5').sol0(91, 130).check(92).tremp(94.4).rail(98.5, 105, 4.2).coinsRow(99, 5.4, 4).quiz(118).fin(126); return 130; } },
  { nom: 'Quatre bits', sous: 'La retenue passe à la colonne suivante.', theme: 'noir', A: 0, B: 0, sig: '', bits: 1, q: ['RET', 'SOM', 'XOR', 'SER'], fait(w) {
    w.sol0(-14, 18).note(1, 'Un full adder par colonne.', 6).coinsRow(3, 1, 5).atelier(13, 'ADD4').sol0(21.5, 50).arc(18.4, 2.2, 3, 1.3).check(23); REG(w, 27, 0); w.porte(41, 11, '5 + 6', 'Ça fait 11 : 8 + 2 + 1.').mini(43, 49);
    w.mod(51.4, 55, 2.2, 'R1').mod(56.4, 60, 4.2, 'R2').coinsRow(52, 3.3, 3, 1.1).coinsRow(57, 5.3, 3, 1.1).sol0(61.4, 114).check(63); REG(w, 67, 1); w.porte(81, 14, '9 + 5', 'Ça fait 14 : 8 + 4 + 2.').check(83).quiz(98).fin(108); return 114; } },
  { nom: 'La soustraction', sous: 'Soustraire, c’est ajouter l’inverse, plus 1.', theme: 'vert', A: 0, B: 0, sig: '', bits: 1, q: ['XOR', 'RET', 'NON', 'SOM'], fait(w) {
    w.sol0(-14, 18).note(1, 'Une seule machine pour + et −.', 6).coinsRow(3, 1, 5).atelier(13, 'ADDSUB').sol0(21.5, 50).arc(18.4, 2.2, 3, 1.3).check(23); REG(w, 27, 0); w.porte(41, 4, '9 − 5', 'Ça fait 4 : 0100.').rail(43.5, 49, 1.6).coinsRow(44, 2.8, 4);
    w.sol0(53.5, 106).arc(50.4, 2.2, 3, 1.3).check(55); REG(w, 59, 1); w.porte(73, 7, '12 − 5', 'Ça fait 7 : 4 + 2 + 1.').check(75).quiz(90).fin(100); return 106; } },
  { nom: 'L’aiguillage', sous: 'F choisit qui passe : A ou B.', theme: 'bleu', A: 0, B: 0, sig: 'ABr', nr: 'F', q: ['MUX', 'INV', 'RET'], fait(w) {
    w.sol0(-14, 12).note(1, 'F à 0 : A passe. F à 1 : B passe.', 6).coinsRow(4, 1, 4).pont(12, 19, 'MUX').arc(13.4, 1.2, 4, 1.2).sol0(19, 43).check(21).mur(25, 'MUX').atelier(31.5, 'MUX').quiz(42.4);
    w.pont(43, 48, 'MUX').pont(48, 53, 'A').pont(53, 58, 'MUX').coinsRow(44.2, 1, 3).coinsRow(54.2, 1, 3).sol0(58, 70).check(60); w.chase = { x: 67, v: 6.2 }; w.pont(70, 76, 'B').pont(76, 82, 'MUX').arc(71, 1.4, 4, .8).sol0(82, 118).check(84).quiz(100).fin(111); return 118; } },
  { nom: 'L’ALU', sous: 'Un code, un calcul.', theme: 'noir', A: 0, B: 0, sig: '', bits: 1, code: 1, q: ['MUX', 'XOR', 'RET', 'SOM', 'MIXT'], fait(w) {
    w.sol0(-14, 18).note(1, 'Tout ce que j’ai construit, dans une seule puce.', 7).coinsRow(3, 1, 5).atelier(13, 'ALU').sol0(21.5, 46).arc(18.4, 2.2, 3, 1.3).check(23); CODE(w, 28, 0); w.porte(38, 2, '6 ? 3 = 9', 'C’était plus : 10.').rail(40, 45, 1.6).coinsRow(40.6, 2.8, 3);
    w.sol0(49.5, 74).arc(46.4, 2.2, 3, 1.3).check(51); CODE(w, 56, 1); w.porte(66, 3, '9 ? 4 = 5', 'C’était moins : 11.').mini(68, 73.5).sol0(77.5, 126).arc(74.4, 2.2, 3, 1.3).check(79); CODE(w, 84, 2); w.porte(94, 1, '5 ? 2 = 7', 'Ici, 01 et 10 marchent tous les deux.', [1, 2]).check(96).quiz(110).fin(120); return 126; } },
  { nom: 'Le processeur', sous: 'Ton ALU contre le Bug.', theme: 'rouge', A: 0, B: 0, sig: '', bits: 1, code: 1, boss: 1, fait(w) {
    w.sol0(-8, 40); w.P('box', 15, .06, 0, 30, .16, 5, 2, [.62, .63, .65], [.30, .9, w.L('RENARD\nCORE 9')], { r: .06 }); w.cube(7, 3.6, 2, 0, 'F1').cube(13, 3.6, 1, 0, 'F0'); w.cube(21, 3.6, 0, 0, 'GO').mod(-3, .4, 2.3, 'GND').mod(29.6, 33, 2.3, 'VCC');
    w.note(3, 'Je règle F1 et F0, puis je tape GO.', 7); w.arene = [-7, 33.4]; w.boss = { x: 27 }; return 40; } }
];
