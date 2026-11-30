/* ═══ FICHES DE PANNES HYPER MÉGA BASE (Corrélation stricte Code Moteur / Modèle) ═══ */
var F_NEW = [
  /* --- GROUPE VAG EA888 GEN4 (Golf GTI/R, Octavia RS, Leon Cupra, A3/S3) --- */
  ["EA888 Gen4 - Consommation huile et PCV", "known", "high", 2020, 2027, 
    ["Volkswagen","Skoda","Audi","Seat","Cupra"], 
    ["DNFC","DAZA","DPBA","DGFA","EA888-GEN4"], [],
    "Fumée bleue à l'échappement, niveau huile qui baisse vite, bougies encrassées, voyant moteur parfois.",
    ["Segmentation piston incomplète sur certains lots","PCV (reniflard) saturé","Turbocompresseur jeu axe"],
    ["Mesurer conso huile sur 1000 km","Inspecter PCV (bruit sifflement)","Test compression cylindre par cylindre","Remplacement kit pistons/segments si >0.5L/1000km","MAJ logiciel injection"],
    ["P0521","P0300","P0171"], ["Moteur","PCV","Turbo"], ["TSB Volkswagen/Audi"], ""],
  
  ["DSG DQ381/DQ500 - Mécatronique et embrayages humides", "tsb", "high", 2019, 2027,
    ["Volkswagen","Skoda","Audi","Seat","Cupra"],
    ["DQ381","DQ500"], [],
    "A-coups démarrage, patinage montée côte, bruit 'clac' passage vitesse, voyant boîte.",
    ["Accumulateur pression mecatronique faible","Embrayages usés prématurément","Huile boîte dégradée"],
    ["Lecture adaptations embrayages valise","Contrôle pression ligne hydraulique","Vidange huile DSG + filtre (obligatoire 60k km)","Apprentissage complet boîte","Remplacement mécatronique si erreur interne"],
    ["P0700","P17BF","P189C"], ["Boîte","Mécatronique","Embrayages"], ["TSB VAG DSG Humide"], "60 000 km"],

  /* --- GROUPE MERCEDES OM654 / OM656 / M254 (Classe C/E/S/GLE/GLS) --- */
  ["OM654/OM656 Diesel - Vanne EGR et refroidisseur fuyard", "campaign", "high", 2016, 2027,
    ["Mercedes-Benz"],
    ["OM654","OM656","B47","N47"], [],
    "Perte puissance bas régime, fumée noire, consommation LDR qui baisse sans fuite visible, voyant moteur.",
    ["Refroidisseur EGR fissuré (glycol passe dans admission)","Vanne EGR bloquée calamine","Capteur NOx dérivé"],
    ["Test CO2 dans gaz échappement (présence glycol)","Dépose inspection refroidisseur EGR","Nettoyage vanne EGR ou remplacement","Remplacement refroidisseur EGR (pièce courante)","Reset apprentissages SCR"],
    ["P0401","P0402","P20EE"], ["EGR","Refroidisseur","Admission"], ["Campagne Mercedes"], ""],

  ["M254 / M264 Essence 48V - Alterno-démarreur ISG et batterie 48V", "recall", "critical", 2018, 2027,
    ["Mercedes-Benz"],
    ["M254","M264","ISG-48V"], [],
    "Non-redémarrage après arrêt court, voyant système 48V, Stop&Start inopérant, perte de puissance.",
    ["Batterie 48V Li-ion défaillante","ISG (alterno-démarreur) grippé","DC-DC 48->12V instable"],
    ["Lecture tension 48V au repos et charge","Test courant ISG (consommation anormale)","Remplacement batterie 48V (campagne)","MAJ logiciel gestion énergie","Contrôle DC-DC"],
    ["P0A7F","P0562","U0111"], ["Système 48V","ISG","Batterie"], ["Rappel Mercedes 48V"], ""],

  /* --- GROUPE ELECTRIQUE MEB / SSP / SEA / AMPR (ID Series, Enyaq, Elroq, Ariya, R4, Zoe, Spring) --- */
  ["MEB / SSP - Décharge Batterie 12V Lithium Ion", "campaign", "high", 2020, 2027,
    ["Volkswagen","Skoda","Audi","Cupra","Renault","Alpine","Dacia"],
    ["MEB","SSP-Small","SSP-Medium","AmpR-S","AmpR-M","EV-SPRING"], [],
    "Véhicule non démarrant après quelques jours d'immobilisation, écrans noirs, portes ne débloquent pas.",
    ["Veille excessive calculateurs (ICAS/BMS)","Batterie 12V sous-capacité","Logiciel de sommeil imparfait"],
    ["Mesure courant de repos (<50mA cible)","MAJ Logiciel ICAS/BMS (obligatoire)","Remplacement batterie 12V si vieillissante","Procédure réveil constructeur","Conseil branchement secteur si immobilisé >1 semaine"],
    ["P0562","U0111"], ["Batterie 12V","ICAS","Logiciel"], ["Campagne VAG/Renault EV"], ""],

  ["Ariya / CMF-EV - Erreur Communication BMS / Charge DC", "tsb", "medium", 2022, 2027,
    ["Nissan"],
    ["CMF-EV","EM57"], [],
    "Charge rapide refusée ou interrompue, message 'Erreur Système', limitation puissance.",
    ["Interférence CAN entre BMS et VCU","Connecteur charge oxydé","Logiciel BMS bug"],
    ["Nettoyage contacts connecteur CCS","MAJ Logiciel BMS Nissan","Test isolement HV","Scan réseau CAN erreurs trames"],
    ["P0D11","U0111","P0AA6"], ["BMS","Connecteur Charge","CAN"], ["TSB Nissan Ariya"], ""],

  /* --- GROUPE CHINOIS EV (BYD e-Platform3, Zeekr SEA, XPeng Edward, NIO NT2) --- */
  ["BYD Blade Battery - Isolement HV et Thermique Hiver", "known", "medium", 2022, 2027,
    ["BYD"],
    ["e-Platform3","Blade-PHEV"], [],
    "Chute autonomie brutale <0°C, charge bridée froid, alerte température pack occasionnelle.",
    ["Chimie LFP sensible froid","Absence pré-conditionnement actif efficace","Thermistance pack lente"],
    ["Activer pré-conditionnement via App avant départ","Éviter charge DC quand pack <10°C","Controle SOH annuel","Inspection thermistances pack"],
    ["P0AA6","P0C00"], ["Pack HV","Thermique","BMS"], ["Retour Terrain BYD"], ""],

  ["Zeekr / Geely SEA Platform - Software OTA & Écran Figé", "campaign", "low", 2023, 2027,
    ["Zeekr","Geely","Smart","Volvo","Polestar","Lynk & Co"],
    ["SEA","SPA2","CMA"], [],
    "Écran central figé, caméra recul noire, fonctionnalité ADAS indisponible après mise à jour.",
    ["Bug firmware unité centrale","Surcharge mémoire RAM embarquée","Incompatibilité module caméra"],
    ["Redémarrage forcé (combinaison touches constructeur)","MAJ Firmware usine (rollback si nécessaire)","Remplacement module caméra si hardware HS","Reset paramètres usine"],
    ["U0101","U0121"], ["Multimédia","ADAS","Software"], ["Support Zeekr/Polestar"], ""],

  /* --- GROUPE TESLA (Model 3/Y Highland/Juniper, S/X Plaid) --- */
  ["Tesla HW3/HW4 - Capteurs Caméra et Radar Fantôme", "tsb", "high", 2019, 2027,
    ["Tesla"],
    ["HW3","HW4","Autopilot"], [],
    "Freinages intempestifs (Phantom Braking), désengagement ACC, alertes collision fausses.",
    ["Salissure lentilles caméra pare-brise","Calibration radar/caméra décalée (après choc/vitrage)","Bug logiciel Autopilot/FSD"],
    ["Nettoyage minutieux zone capteurs avant","Recalibration caméra/radar atelier agréé","MAJ Logiciel Tesla récente","Test route conditions normales"],
    ["U0121","C1A00"], ["ADAS","Caméras","Radar"], ["NHTSA Tesla Recall"], ""],

  ["Tesla Model 3/Y - Roulements Avant Bruit/Vibration", "known", "medium", 2017, 2027,
    ["Tesla"],
    ["LR-AWD","LFP-RWD"], [],
    "Ronflement roue avant augmentant avec vitesse, vibration volant, usure pneu irrégulière.",
    ["Qualité roulements fournisseur variant","Couple serrage écrous moyeu","Géométrie suspension sortie usine"],
    ["Écoute roue levée (rotation main)","Contrôle jeu radial/axial","Remplacement roulement avant (kit)","Alignement 4 roues géométrie","Rotation pneus"],
    ["C0035","C0040"], ["Roulements","Suspension","Pneus"], ["Forum Tesla / Retour Client"], ""],

  /* --- GROUPE TOYOTA / LEXUS (Hybride THS II / e-TNGA) --- */
  ["Toyota Hybrid - Onduleur Pompe Eau et Ventilateur HV", "tsb", "high", 2016, 2027,
    ["Toyota","Lexus"],
    ["THS-II","e-TNGA","A25A-FXS","M20A-FXS"], [],
    "Surchauffe hybride, mode dégradé, ventilateur HV bruyant ou silencieux à tort, 12V faible.",
    ["Pompe eau onduleur grippée/débit réduit","Ventilateur refroidissement batterie HV encrassé/bloc","Batterie 12V AGM sulfatée"],
    ["Contrôle circulation LDR onduleur (test débit)","Nettoyage filtre ventilation batterie HV (banquette arrière)","Test capacité 12V AGM","MAJ Logiciel PCM/HVM","Remplacement pompe si bruit/anomalie"],
    ["P0A93","P0A7A","P0562"], ["Onduleur","Batterie HV","12V"], ["TSB Toyota Hybride"], "Filtre HV: 15 000 km"],

  /* --- GROUPE GENERAL MOTORS / CHEVROLET (Ultium / Bolt Legacy) --- */
  ["GM Ultium / BEV2 - Modules Batterie Incendie (Legacy)", "recall", "critical", 2017, 2023,
    ["Chevrolet","Cadillac","GMC"],
    ["BEV2","Ultium"], [],
    "Alerte chaleur cellule, risque incendie pack haute tension, limitation charge urgente.",
    ["Défaut séparation anode/cathode cellules LG","Soudures internes modules"],
    ["Ne pas charger au-delà 90%","Stationner extérieur si possible","Application MAJ BMS restrictive","Remplacement modules/pack selon campagne VIN"],
    ["P0AA6","P0AFA"], ["Pack HV","Cellules","BMS"], ["NHTSA GM Recall"], ""],

  /* --- GROUPE HYUNDAI / KIA (E-GMP ICCU) --- */
  ["E-GMP ICCU - Fusible HV et DC-DC", "recall", "critical", 2021, 2027,
    ["Hyundai","Kia","Genesis"],
    ["E-GMP","ICCU"], [],
    "Perte totale propulsion, 12V plat immédiat, impossibilité recharge AC/DC, immobilisation soudaine.",
    ["Court-circuit interne ICCU (Inverse Current Control Unit)","Fusible pyrotechnique HV déclenchement prématuré"],
    ["Diagnostic DTC P1B77 spécifique","Remplacement kit ICCU + fusibles HV","MAJ Logiciel protection ICCU","Test isolation circuits orange"],
    ["P1B77","P0AA6","U0111"], ["ICCU","Fusible HV","DC-DC"], ["Rappel Hyundai/Kia Global"], ""],

  /* --- GROUPE STELLANTIS PURETECH EB2 (Rappel Critique Courroie) --- */
  ["PureTech EB2 - Courroie Bain Huile Délitage", "recall", "critical", 2013, 2024,
    ["Peugeot","Citroen","DS Automobiles","Opel"],
    ["EB2","EB2DT","EB2ADT","EB2ADTD","EB2LTEDH"], [],
    "Bruit claquant à froid, voyant pression huile, odeur brûlé, casse turbo/moteur possible.",
    ["Courroie caoutchouc imprégnée huile/additifs","Colmatage crépine pompe huile par débris"],
    ["Inspection visuelle courroie (gabarit)","Dépose carter inférieur contrôle crépine","Remplacement courroie + rinçage circuit huiles","Remplacement turbo si jeu axial excessif","Vidange immédiate filtre neuf"],
    ["P0521","P0087","P0016"], ["Distribution","Pompe Huile","Turbo"], ["Rappel Conso Stellantis"], "100 000 km / 6 ans"]
];

/* Fusion des fiches anciennes (si présentes) et nouvelles */
window.KEV_FUSION_DATA.faults = (window.KEV_FUSION_DATA.faults || []).concat(F_NEW.map(function(f,i){
  return {
    id:"hyper-"+i, title:f[0], type:f[1], severity:f[2], yearStart:f[3], yearEnd:f[4],
    brands:f[5]||[], engineCodes:f[6]||[], models:f[7]||[], symptoms:f[8], causes:f[9]||[], steps:f[10]||[], dtcs:f[11]||[], organs:f[12]||[], sources:f[13]||[], interval:f[14]||"", domains:[]
  };
}));
