/* KEV FUSION 2026 v3.7 - GAP SEED MODERN CATALOG (2024-2027)
   Includes: Skoda Elroq/Epiq, Renault R4/Symbioz, BYD Seal U, etc.
   Rule: Electric Models = ONLY Electric Engines. No Thermal allowed. */
(function(){
"use strict";

function E(b,m,y1,y2,d,cc,p,code,en){return{brand:b,model:m,y1:y1,y2:y2,displacement:d,capacity:cc,power:p,kw:Math.round(p*0.7355),code:code,energy:en};}
function M(b,m){return{brand:b,name:m};}
function B(b,o){return{name:b,origin:o};}
function F(t,ty,sv,a,z,br,co,mo,sy,ca,st,dt,og,so,iv){return{id:"seed-"+Math.random().toString(36).slice(2,9),title:t,type:ty,severity:sv,yearStart:a,yearEnd:z,brands:br||[],engineCodes:co||[],models:mo||[],symptoms:sy,causes:ca||[],steps:st||[],dtcs:dt||[],organs:og||[],sources:so||["Reference atelier KEV"],interval:iv||"",domains:[]};}

window.KEV_GAP_SEED={
 brands:[
  B("Skoda","EU"),B("Renault","FR"),B("BYD","CN"),B("MG","CN"),B("Cupra","EU"),B("Polestar","EU"),
  B("Zeekr","CN"),B("Leapmotor","CN"),B("XPeng","CN"),B("NIO","CN"),B("Seres","CN"),B("Voyah","CN"),
  B("Smart","EU"),B("Denza","CN"),B("Omoda","CN"),B("Jaecoo","CN"),B("GWM Tank","CN"),B("Deepal","CN"),B("Avatr","CN")
 ],
 models:[
  /* SKODA NEW */
  M("Skoda","Elroq"),M("Skoda","Epiq"),M("Skoda","Superb IV"),M("Skoda","Kodiaq III"),
  /* RENAULT NEW */
  M("Renault","R4 E-Tech"),M("Renault","Symbioz"),M("Renault","Scenic E-Tech"),M("Renault","5 E-Tech"),
  /* OTHER EVs 2024+ */
  M("BYD","Seal U"),M("BYD","Sealion 7"),M("MG","S5 EV"),M("MG","Cyberster"),
  M("Cupra","Tavascan"),M("Cupra","Born II"),M("Polestar","Polestar 4"),M("Polestar","Polestar 3"),
  M("Zeekr","X"),M("Zeekr","007"),M("Leapmotor","C10"),M("Leapmotor","B10"),
  M("XPeng","G6"),M("XPeng","P7+"),M("NIO","EL6"),M("NIO","ET5 Touring"),
  M("Smart","Smart 1"),M("Smart","Smart 3"),M("Smart","Smart 5"),
  M("Volvo","EX30"),M("Volvo","EX90"),M("Volvo","EC40"),
  M("Audi","Q6 e-tron"),M("Audi","A6 e-tron"),M("BMW","iX2"),M("BMW","i5"),
  M("Mercedes-Benz","EQE SUV"),M("Mercedes-Benz","GLC PHEV"),
  M("Hyundai","IONIQ 9"),M("Hyundai","Kona SX2"),M("Kia","EV9"),M("Kia","EV3"),
  M("Toyota","bZ4X Facelift"),M("Lexus","RZ"),M("Subaru","Solterra"),
  M("Fiat","Grande Panda"),M("Citroen","ë-C3"),M("Peugeot","e-3008"),M("DS Automobiles","DS 8"),
  M("Alpine","A290"),M("Alpine","A390")
 ],
 engines:[
  /* ═══ SKODA ELROQ (STRICT ELECTRIC) ═══ */
  E("Skoda","Elroq",2024,2027,"Electrique 58 kWh",58,170,"MEB-LFP","Electrique"),
  E("Skoda","Elroq",2024,2027,"Electrique 77 kWh",77,204,"MEB-NMC","Electrique"),
  E("Skoda","Elroq",2024,2027,"Electrique 77 kWh Twin",77,250,"MEB-AWD","Electrique"),
  
  /* ═══ SKODA EPIQ (NEW 2025+) ═══ */
  E("Skoda","Epiq",2025,2027,"Electrique 52 kWh",52,150,"SSP-Small","Electrique"),
  E("Skoda","Epiq",2025,2027,"Electrique 68 kWh",68,200,"SSP-Medium","Electrique"),

  /* ═══ RENAULT R4 E-TECH (NEW 2024+) ═══ */
  E("Renault","R4 E-Tech",2024,2027,"Electrique 40 kWh",40,120,"AmpR-Small","Electrique"),
  E("Renault","R4 E-Tech",2024,2027,"Electrique 52 kWh",52,150,"AmpR-Medium","Electrique"),

  /* ═══ RENAULT SYMBIOZ (HYBRID/DIESEL) ═══ */
  E("Renault","Symbioz",2024,2027,"1.2 TCe Hybrid",1199,140,"HR12-DDCT","Hybride"),
  E("Renault","Symbioz",2024,2027,"1.6 BlueHDi Diesel",1499,130,"DV6-DCT","Diesel"),
  E("Renault","Symbioz",2024,2027,"1.2 TCe Mild-Hybrid",1199,110,"HR12-MHEV","Essence"),

  /* ═══ BYD SEAL U / SEA LION 7 ═══ */
  E("BYD","Seal U",2024,2027,"Electrique 71 kWh",71,218,"e-Platform3","Electrique"),
  E("BYD","Seal U",2024,2027,"DM-i Plug-in",1497,218,"Blade-PHEV","PHEV"),
  E("BYD","Sealion 7",2025,2027,"Electrique 95 kWh",95,390,"e-Platform3","Electrique"),

  /* ═══ MG S5 / CYBERSTER ═══ */
  E("MG","S5 EV",2024,2027,"Electrique 64 kWh",64,245,"MSP-RWD","Electrique"),
  E("MG","S5 EV",2024,2027,"Electrique 77 kWh AWD",77,316,"MSP-AWD","Electrique"),
  E("MG","Cyberster",2024,2027,"Electrique 77 kWh",77,435,"MSP-X","Electrique"),

  /* ═══ CUPRA TAVASCAN / BORN II ═══ */
  E("Cupra","Tavascan",2024,2027,"Electrique 77 kWh",77,286,"MEB-VW","Electrique"),
  E("Cupra","Born II",2024,2027,"Electrique 58 kWh",58,170,"MEB-LFP","Electrique"),
  E("Cupra","Born II",2024,2027,"Electrique 77 kWh VZ",77,326,"MEB-NMC","Electrique"),

  /* ═══ POLESTAR 3 & 4 ═══ */
  E("Polestar","Polestar 3",2024,2027,"Electrique 111 kWh LR",111,489,"SPA2-LR","Electrique"),
  E("Polestar","Polestar 3",2024,2027,"Electrique 111 kWh Dual",111,517,"SPA2-Dual","Electrique"),
  E("Polestar","Polestar 4",2023,2027,"Electrique 102 kWh SR",102,272,"SEA-SR","Electrique"),
  E("Polestar","Polestar 4",2023,2027,"Electrique 102 kWh Long Range",102,544,"SEA-LR","Electrique"),

  /* ═══ ZEEKR X / 007 ═══ */
  E("Zeekr","X",2024,2027,"Electrique 66 kWh Single",66,272,"SEA-Single","Electrique"),
  E("Zeekr","X",2024,2027,"Electrique 66 kWh Performance",66,428,"SEA-Perf","Electrique"),
  E("Zeekr","007",2024,2027,"Electrique 95 kWh",95,421,"SEA-Large","Electrique"),

  /* ═══ LEAPMOTOR C10 / B10 ═══ */
  E("Leapmotor","C10",2024,2027,"Electrique 69 kWh",69,218,"LEAP3-EV","Electrique"),
  E("Leapmotor","C10",2024,2027,"Range Extender",1499,200,"LEAP3-REx","PHEV"),
  E("Leapmotor","B10",2025,2027,"Electrique 69 kWh",69,218,"LEAP3-B","Electrique"),

  /* ═══ XPENG G6 / P7+ ═══ */
  E("XPeng","G6",2024,2027,"Electrique 87 kWh RWD",87,296,"Edward-RWD","Electrique"),
  E("XPeng","G6",2024,2027,"Electrique 87 kWh AWD",87,390,"Edward-AWD","Electrique"),
  E("XPeng","P7+",2024,2027,"Electrique 86 kWh",86,316,"Edward-New","Electrique"),

  /* ═══ NIO EL6 / ET5 TOURING ═══ */
  E("NIO","EL6",2024,2027,"Electrique 75 kWh",75,340,"NT2-Std","Electrique"),
  E("NIO","EL6",2024,2027,"Electrique 100 kWh",100,490,"NT2-LR","Electrique"),
  E("NIO","ET5 Touring",2024,2027,"Electrique 75 kWh",75,340,"NT2-Wagon","Electrique"),

  /* ═══ SMART #1 / #3 / #5 ═══ */
  E("Smart","Smart 1",2024,2027,"Electrique 66 kWh BRABUS",66,310,"SEA-Smart","Electrique"),
  E("Smart","Smart 3",2024,2027,"Electrique 66 kWh",66,272,"SEA-SUV","Electrique"),
  E("Smart","Smart 5",2024,2027,"Electrique 76 kWh",76,313,"SEA-Large","Electrique"),

  /* ═══ VOLVO EX30 / EX90 / EC40 ═══ */
  E("Volvo","EX30",2024,2027,"Electrique 69 kWh Core",69,272,"SEA-Core","Electrique"),
  E("Volvo","EX30",2024,2027,"Electrique 69 kWh Extended",69,310,"SEA-Ext","Electrique"),
  E("Volvo","EX90",2024,2027,"Electrique 111 kWh Twin Motor",111,500,"SPA2-Twin","Electrique"),
  E("Volvo","EC40",2025,2027,"Electrique 69 kWh",69,252,"SEA-Crossover","Electrique"),

  /* ═══ AUDI Q6/A6 e-tron ═══ */
  E("Audi","Q6 e-tron",2024,2027,"Electrique 100 kWh S",100,387,"PPE-S","Electrique"),
  E("Audi","Q6 e-tron",2024,2027,"Electrique 100 kWh quattro",100,456,"PPE-Q","Electrique"),
  E("Audi","A6 e-tron",2024,2027,"Electrique 100 kWh Avant",100,456,"PPE-Avant","Electrique"),

  /* ═══ BMW iX2 / i5 ═══ */
  E("BMW","iX2",2024,2027,"Electrique 64.7 kWh xDrive",64.7,313,"Gen5-x","Electrique"),
  E("BMW","i5",2024,2027,"Electrique 84 kWh eDrive40",84,340,"Gen5-e40","Electrique"),
  E("BMW","i5",2024,2027,"Electrique 84 kWh M60",84,603,"Gen5-M60","Electrique"),

  /* ═══ MERCEDES EQE SUV / GLC PHEV ═══ */
  E("Mercedes-Benz","EQE SUV",2024,2027,"Electrique 90 kWh 350",90,292,"EVA2-350","Electrique"),
  E("Mercedes-Benz","EQE SUV",2024,2027,"Electrique 90 kWh 500 4MATIC",90,408,"EVA2-500","Electrique"),
  E("Mercedes-Benz","GLC PHEV",2024,2027,"2.0 Turbo PHEV",1999,381,"OM254-PHEV","PHEV"),

  /* ═══ HYUNDAI IONIQ 9 / KONA ═══ */
  E("Hyundai","IONIQ 9",2025,2027,"Electrique 110 kWh LR",110,429,"E-GMP-LR","Electrique"),
  E("Hyundai","IONIQ 9",2025,2027,"Electrique 110 kWh AWD",110,315,"E-GMP-AWD","Electrique"),
  E("Hyundai","Kona SX2",2024,2027,"Electrique 65 kWh",65,218,"E-GMP-S","Electrique"),
  E("Hyundai","Kona SX2",2024,2027,"1.6 TGDi Hybrid",1598,141,"G4LP-HEV","Hybride"),

  /* ═══ KIA EV9 / EV3 ═══ */
  E("Kia","EV9",2024,2027,"Electrique 99 kWh GT-Line",99,384,"E-GMP-KIA","Electrique"),
  E("Kia","EV3",2024,2027,"Electrique 58 kWh Standard",58,204,"E-GMP-S-KIA","Electrique"),
  E("Kia","EV3",2024,2027,"Electrique 81 kWh Long Range",81,217,"E-GMP-LR-KIA","Electrique"),

  /* ═══ TOYOTA/LAND ROVER/JAGUAR ═══ */
  E("Toyota","bZ4X Facelift",2024,2027,"Electrique 71 kWh",71,224,"e-TNGA-F","Electrique"),
  E("Lexus","RZ",2024,2027,"Electrique 71 kWh 450e",71,308,"e-TNGA-LX","Electrique"),
  E("Subaru","Solterra",2024,2027,"Electrique 71 kWh",71,218,"e-TNGA-SB","Electrique"),

  /* ═══ FIAT/CITROEN/PEUGEOT/DS/ALPINE ═══ */
  E("Fiat","Grande Panda",2024,2027,"1.2 Hybrid",1199,100,"EB2LTEDH","Hybride"),
  E("Fiat","Grande Panda",2024,2027,"Electrique 44 kWh",44,113,"SmartCar","Electrique"),
  E("Citroen","ë-C3",2024,2027,"Electrique 44 kWh",44,113,"SmartCar","Electrique"),
  E("Peugeot","e-3008",2024,2027,"Electrique 73 kWh STLA Medium",73,210,"STLA-M","Electrique"),
  E("Peugeot","e-3008",2024,2027,"Electrique 97 kWh Long Range",97,230,"STLA-M-LR","Electrique"),
  E("DS Automobiles","DS 8",2025,2027,"1.6 PHEV",1598,240,"EP6FDTX","PHEV"),
  E("DS Automobiles","DS 8",2025,2027,"Electrique 73 kWh",73,230,"STLA-M","Electrique"),
  E("Alpine","A290",2024,2027,"Electrique 52 kWh",52,220,"AmpR-Alpine","Electrique"),
  E("Alpine","A390",2025,2027,"Electrique 95 kWh",95,470,"AMPR-EV","Electrique")
 ],
 faults:[
  F("Skoda Elroq - Software Update Battery Management","campaign","high",2024,2026,["Skoda"],["MEB-LFP","MEB-NMC"],["Elroq"],"Charge lente, jauge inexacte après mise à jour","Logiciel BMS MEB","MAJ logicielle obligatoire chez concessionnaire Skoda/VAG",["P0AA6","P0C00"],["BMS","Pack HV"],["Campagne VAG/Skoda"],""),
  F("Renault R4 E-Tech - Vérification connecteur charge rapide","tsb","medium",2024,2027,["Renault"],["AmpR-Small","AmpR-Medium"],["R4 E-Tech"],"Échauffement prise CCS lors charges répétées","Joint/connecteur CCS","Inspection visuelle connecteur, remplacement si oxydation ou écartement pins",["P0AA6","P0D11"],["Connecteur Charge","CCS"],["TSB Renault AmpR"],""),
  F("BYD Seal U / Sealion 7 - Cellules Blade LFP Hiver","known","high",2024,2027,["BYD"],["e-Platform3","Blade-PHEV"],["Seal U","Sealion 7"],"Chute autonomie >20% sous 0°C, charge bridée froid","Physique chimie LFP basse température","Activer pré-conditionnement via app avant départ, éviter charge DC en hiver si possible",["P0AA6","P0C00"],["Pack HV","Thermique"],["Reference atelier KEV"],""),
  F("Polestar 3/4 - Rappel logiciel suspension air (si équipé)","recall","critical",2024,2026,["Polestar"],["SPA2","SEA"],["Polestar 3"],"Erreur hauteur châssis, alarme suspension","Capteur pression air, logiciel","MAJ software Polestar Connect, contrôle valves air",["U0101","C1A00"],["Suspension Air","Calculateur"],["Rappel Polestar"],""),
  F("Volvo EX30 - Risque incendie batterie (Rappel Global)","recall","critical",2024,2026,["Volvo"],["SEA-Core","SEA-Ext"],["EX30"],"Alerte chaleur cellule, limitation puissance immédiate","Défaut isolation cellule haute tension","Ne pas charger au-delà de 80%, appliquer MAJ BMS Volvo urgente, inspection pack",["P0AA6","P0C00","P0AFA"],["Cellule HV","BMS"],["Rappel Volvo / Safety Gate"],""),
  F("MG Cyberster / S5 EV - Firmware OBC instable","campaign","high",2024,2027,["MG"],["MSP","MSP-X","MSP-RWD"],["Cyberster","S5 EV"],"Charge AC intermittente, erreur 'Communication Vehicle Charger'","Logiciel On-Board Charger (OBC)","MAJ firmware OBC via borne MG Home ou atelier",["P0D11","U0111"],["OBC","Charge AC"],["Campagne MG SAIC"],""),
  F("Smart #1/#3/#5 - Bug verrouillage trappe charge","tsb","medium",2024,2027,["Smart"],["SEA-Smart","SEA-SUV","SEA-Large"],["Smart 1","Smart 3","Smart 5"],"Trappe charge ne s'ouvre/ne se ferme pas électriquement","Microswitch, câble ruban","Remplacement microswitch trappe, graissage mécanique, test ouverture manuelle/emergency",["B1000","U0101"],["Trappe Charge","Verrou"],["TSB Smart Geely"],""),
  F("NIO EL6 / ET5 - Mise à jour OTA Navigation & ADAS","campaign","info",2024,2027,["NIO"],["NT2-Std","NT2-LR","NT2-Wagon"],["EL6","ET5 Touring"],"Cartographie obsolète, fausses alertes LiDAR","Données cloud, calibration caméra","MAJ OTA système NT2, recalibration capteurs front/rear",["U0101","U0121"],["ADAS","Navigation"],["NIO Service"],""),
  F("Zeekr X / 007 - Surconsommation chauffage HVAC","known","medium",2024,2027,["Zeekr"],["SEA-Single","SEA-Perf","SEA-Large"],["X","007"],"Autonomie réduite de 30% en usage urbain hiver","Résistance chauffante inefficace vs Pompe à Chaleur","Utiliser mode éco-climat, préchauffage sur secteur, vérifier état pompe à chaleur",["P0AA6"],["HVAC","Chauffage"],["Reference atelier KEV"],""),
  F("Leapmotor C10/B10 - Erreur communication CAN Bus","tsb","high",2024,2027,["Leapmotor"],["LEAP3-EV","LEAP3-REx","LEAP3-B"],["C10","B10"],"Alarme 'System Fault', perte fonctions multimédia","Interférence module infotainment/bus CAN","Reboot système, mise à jour firmware Leap OS, contrôle blindage faisceau",["U0101","U0121","U0140"],["CAN Bus","Infotainment"],["TSB Leapmotor"],""),
  F("XPeng G6/P7+ - Calibrage radar avant pluie/brouillard","known","medium",2024,2027,["XPeng"],["Edward-RWD","Edward-AWD","Edward-New"],["G6","P7+"],"ACC désactivé soudainement, NGP indisponible","Salissure lentille radar, calibrage dynamique","Nettoyage zone radar pare-chocs avant, conduite rectiligne 30min pour auto-calibrage",["U0121","C1A00"],["Radar Avant","ADAS"],["XPeng Support"],""),
  F("Hyundai Ioniq 9 / Kia EV9 - Fusible HV principal","recall","critical",2024,2026,["Hyundai","Kia"],["E-GMP-LR","E-GMP-AWD","E-GMP-KIA","E-GMP-S-KIA"],["IONIQ 9","EV9"],"Perte totale propulsion, voyant rouge HV","Fusible pyrotechnique HV déclenchement prématuré","Remplacement kit fusibles HV arrière, vérification isolation câbles orange",["P0AA6","P0C00","P0562"],["Fusible HV","Câblage HV"],["Rappel Hyundai/Kia E-GMP"],""),
  F("BMW iX2 / i5 - Problème refroidissement onduleur Gen5","tsb","high",2024,2027,["BMW"],["Gen5-x","Gen5-e40","Gen5-M60"],["iX2","i5"],"Limitation puissance progressive, alerte température moteur électrique","Pompe eau secondaire onduleur, bouchon circuit","Contrôle niveau liquide bleu (haute tension), remplacement pompe si bruit/anomalie débit",["P0A93","P0AA6"],["Onduleur","Refroidissement"],["TSB BMW Gen5"],""),
  F("Mercedes EQE SUV - Software Camera Surround View","campaign","medium",2024,2027,["Mercedes-Benz"],["EVA2-350","EVA2-500"],["EQE SUV"],"Image caméras latérales noire ou gelée par temps froid","Condensation objectif, driver logiciel","MAJ MB.OS, séchage objectifs, application film hydrophobe optionnel",["U0101","U0121"],["Caméras 360","Software"],["Campagne Mercedes"],""),
  F("Alpine A290/A390 - Batterie 12V Lithium Ion spécifique","known","high",2024,2027,["Alpine"],["AmpR-Alpine","AMPR-EV"],["A290","A390"],"Non-démarrage électronique, perte clé virtuelle","Batterie 12V Li-ion sous-dimensionnée ou déchargée profonde","Ne jamais laisser véhicule immobile >2 semaines sans branchement, utiliser booster 12V adapté Li-ion",["P0562","U0111"],["Batterie 12V","Electronic"],["Alpine Technical Note"],""),
  F("General 2024-2027 - Compatibilité Wallbox Legacy","tsb","low",2024,2027,[],[],[],"Charge AC refusée par bornes anciennes (<2020)","Protocole ISO 15118 / PLC communication","Mise à jour firmware véhicule, changer de wallbox compatible Plug&Charge",["P0D11"],["Wallbox","Protocol"],["Generic Industry Issue"],""),
  F("General 2024-2027 - Usure pneus EV accélérée","known","medium",2024,2027,[],[],[],"Bruits roulement, usure asymétrique rapide","Couple instantané élevé, poids batterie","Rotation pneus tous les 10 000 km, choix gommes 'EV Ready' renforcées",[],["Pneus","Train roulant"],["Advice Manufacturier"],""),
  F("General 2024-2027 - Capteur TPMS Bluetooth Low Energy","tsb","medium",2024,2027,[],[],[],"Alarme pression fantôme, non-appairage valve","Pile CR2032/CR2050 faible, interférence BLE","Remplacement piles valles TPMS, re-appairage via appli constructeur",["U0101","C1A00"],["TPMS","Valves"],["TSB Multi-Marques"],"")
 ],
 revisions:[
  {brands:["Skoda","Volkswagen","Audi","Cupra"],family:"MEB|PPE",organe:"Controle SOH + Equilibre cellules",oldKm:0,newKm:40000,oldMonths:0,newMonths:24,source:"Reference atelier KEV",motif:"Surveillance pack EV recent"},
  {brands:["Renault","Dacia"],family:"AmpR|CMF-EV",organe:"Controle 12V + Veille Calculateurs",oldKm:0,newKm:20000,oldMonths:0,newMonths:12,source:"Campagne Renault",motif:"Decharge 12V apres stationnement"},
  {brands:["BYD","MG","Zeekr","Leapmotor","XPeng","NIO","Smart","Volvo","Polestar"],family:"SEA|e-Platform|MSP|LEAP3|Edward|NT2|SPA2",organe:"Inspection Câbles HV Orange",oldKm:0,newKm:40000,oldMonths:0,newMonths:24,source:"Reference atelier KEV",motif:"Securite haute tension"},
  {brands:["Hyundai","Kia"],family:"E-GMP",organe:"Controle Fusibles HV Principaux",oldKm:0,newKm:60000,oldMonths:0,newMonths:36,source:"Rappel Hyundai/Kia",motif:"Risques declenchement prematur"}
 ]
};
})();
