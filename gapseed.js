/* KEV FUSION 2026 v3.7 - GAP SEED ASCII
   Referentiel atelier 2024-2027 avec correlations reelles */
(function(){
"use strict";
function E(b,m,y1,y2,d,cc,p,code,en){return{brand:b,model:m,y1:y1,y2:y2,displacement:d,capacity:cc,power:p,kw:Math.round(p*0.7355),code:code,energy:en};}
function M(b,m){return{brand:b,name:m};}
function B(b,o){return{name:b,origin:o};}
function F(t,ty,sv,a,z,br,co,mo,sy,ca,st,dt,og,so,iv){return{id:"seed-"+Math.random().toString(36).slice(2,9),title:t,type:ty,severity:sv,yearStart:a,yearEnd:z,brands:br||[],engineCodes:co||[],models:mo||[],symptoms:sy,causes:ca||[],steps:st||[],dtcs:dt||[],organs:og||[],sources:so||["Reference atelier KEV"],interval:iv||"",domains:[]};}

window.KEV_GAP_SEED={
 brands:[
  B("Cupra","EU"),B("Polestar","EU"),B("Zeekr","CN"),B("Leapmotor","CN"),B("XPeng","CN"),
  B("NIO","CN"),B("Seres","CN"),B("Voyah","CN"),B("Smart","EU"),B("Denza","CN"),
  B("Omoda","CN"),B("Jaecoo","CN"),B("GWM Tank","CN"),B("Deepal","CN"),B("Avatr","CN"),
  B("Renault","FR"),B("Skoda","EU"),B("Peugeot","FR"),B("Citroen","FR"),B("DS Automobiles","FR"),
  B("Volkswagen","EU"),B("Audi","EU"),B("BMW","EU"),B("Mercedes-Benz","EU"),B("Toyota","AS"),
  B("Hyundai","AS"),B("Kia","AS"),B("BYD","CN"),B("MG","CN"),B("Tesla","US")
 ],
 models:[
  /* SKODA 2024-2027 */
  M("Skoda","Elroq"),M("Skoda","Epiq"),M("Skoda","Enyaq"),M("Skoda","Octavia 4"),M("Skoda","Superb 4"),
  /* RENAULT 2024-2027 */
  M("Renault","R4 E-Tech"),M("Renault","Symbioz"),M("Renault","5 E-Tech"),M("Renault","Scenic E-Tech"),
  M("Renault","Austral"),M("Renault","Arkana"),M("Renault","Megane E-Tech"),M("Renault","Rafale"),
  /* PEUGEOT/CITROEN/DS 2024-2027 */
  M("Peugeot","3008 P74"),M("Peugeot","e-3008"),M("Peugeot","408"),M("Peugeot","e-408"),M("Peugeot","208 P21"),M("Peugeot","e-208"),
  M("Citroen","C3 CC21"),M("Citroen","ë-C3"),M("Citroen","C4 C41"),M("Citroen","e-C4"),
  M("DS Automobiles","DS 8"),M("DS Automobiles","DS 7"),M("DS Automobiles","DS 4"),
  /* VAG 2024-2027 */
  M("Volkswagen","ID.7"),M("Volkswagen","Tiguan 3"),M("Volkswagen","ID.4"),M("Volkswagen","ID.3"),
  M("Audi","Q6 e-tron"),M("Audi","A6 e-tron"),M("Audi","Q4 e-tron"),
  /* BMW/MERCEDES 2024-2027 */
  M("BMW","iX1"),M("BMW","iX2"),M("BMW","i5"),M("BMW","i7"),M("BMW","X2 U10"),
  M("Mercedes-Benz","EQE"),M("Mercedes-Benz","EQS"),M("Mercedes-Benz","EQB"),M("Mercedes-Benz","CLE"),
  /* ASIE 2024-2027 */
  M("Toyota","bZ4X"),M("Toyota","Corolla Cross"),M("Toyota","Yaris Cross"),M("Toyota","C-HR+"),
  M("Hyundai","IONIQ 5"),M("Hyundai","IONIQ 6"),M("Hyundai","IONIQ 9"),M("Hyundai","Kona SX2"),M("Hyundai","Tucson NX4"),
  M("Kia","EV6"),M("Kia","EV9"),M("Kia","EV3"),M("Kia","EV5"),M("Kia","Sportage NQ5"),
  M("BYD","Atto 3"),M("BYD","Seal"),M("BYD","Dolphin"),M("BYD","Seal U"),M("BYD","Sealion 7"),
  M("MG","MG4"),M("MG","MG5"),M("MG","ZS EV"),M("MG","Cyberster"),M("MG","S5 EV"),
  M("Tesla","Model 3"),M("Tesla","Model Y"),M("Tesla","Cybertruck")
 ],
 engines:[
  /* ═══ SKODA ELROQ (100% ELECTRIQUE - 4 VERSIONS REELLES) ═══ */
  E("Skoda","Elroq",2024,2027,"Electrique 55 kWh",55,170,"ELROQ-50","Electrique"),
  E("Skoda","Elroq",2024,2027,"Electrique 63 kWh",63,204,"ELROQ-60","Electrique"),
  E("Skoda","Elroq",2024,2027,"Electrique 82 kWh",82,286,"ELROQ-85","Electrique"),
  E("Skoda","Elroq",2025,2027,"Electrique 82 kWh 4x4",82,299,"ELROQ-85X","Electrique"),
  
  /* ═══ SKODA EPIQ (NOUVEAU 2025 - ELECTRIQUE) ═══ */
  E("Skoda","Epiq",2025,2027,"Electrique 55 kWh",55,170,"EPIQ-50","Electrique"),
  E("Skoda","Epiq",2025,2027,"Electrique 77 kWh",77,231,"EPIQ-80","Electrique"),
  
  /* ═══ RENAULT R4 E-TECH (NOUVEAU 2024 - ELECTRIQUE) ═══ */
  E("Renault","R4 E-Tech",2024,2027,"Electrique 40 kWh",40,120,"R4-40","Electrique"),
  E("Renault","R4 E-Tech",2024,2027,"Electrique 52 kWh",52,150,"R4-52","Electrique"),
  
  /* ═══ RENAULT SYMBIOZ (NOUVEAU 2024 - HYBRIDE) ═══ */
  E("Renault","Symbioz",2024,2027,"1.6 E-Tech Full Hybrid",1598,145,"SYMBIOZ-EH","Hybride"),
  E("Renault","Symbioz",2024,2027,"1.3 TCe Mild Hybrid",1332,140,"SYMBIOZ-MH","Hybride"),
  
  /* ═══ RENAULT 5 E-TECH (2024-2027) ═══ */
  E("Renault","5 E-Tech",2024,2027,"Electrique 40 kWh",40,120,"R5-40","Electrique"),
  E("Renault","5 E-Tech",2024,2027,"Electrique 52 kWh",52,150,"R5-52","Electrique"),
  
  /* ═══ RENAULT SCENIC E-TECH (2024-2027) ═══ */
  E("Renault","Scenic E-Tech",2024,2027,"Electrique 60 kWh",60,170,"SCENIC-60","Electrique"),
  E("Renault","Scenic E-Tech",2024,2027,"Electrique 87 kWh",87,220,"SCENIC-87","Electrique"),
  
  /* ═══ PEUGEOT 3008 P74 / e-3008 (2024-2027) ═══ */
  E("Peugeot","3008 P74",2024,2027,"1.2 Hybrid",1199,136,"EB2LTEDH","Hybride"),
  E("Peugeot","e-3008",2024,2027,"Electrique 73 kWh",73,210,"STLA-M-73","Electrique"),
  E("Peugeot","e-3008",2024,2027,"Electrique 98 kWh",98,230,"STLA-M-98","Electrique"),
  E("Peugeot","e-3008",2025,2027,"Electrique 73 kWh 4x4",73,320,"STLA-M-4WD","Electrique"),
  
  /* ═══ PEUGEOT 408 / e-408 (2024-2027) ═══ */
  E("Peugeot","408",2024,2027,"1.2 Hybrid",1199,136,"EB2LTEDH","Hybride"),
  E("Peugeot","408",2024,2027,"1.6 PHEV",1598,180,"EP6FDTX-PHEV","PHEV"),
  E("Peugeot","e-408",2024,2027,"Electrique 58 kWh",58,210,"e-CMP2-58","Electrique"),
  
  /* ═══ CITROEN C3 / ë-C3 (2024-2027) ═══ */
  E("Citroen","C3 CC21",2024,2027,"1.2 Hybrid",1199,100,"EB2LTEDH","Hybride"),
  E("Citroen","ë-C3",2024,2027,"Electrique 44 kWh",44,113,"SmartCar-44","Electrique"),
  
  /* ═══ DS 8 (2025-2027) ═══ */
  E("DS Automobiles","DS 8",2025,2027,"1.6 PHEV",1598,240,"EP6FDTX-PHEV","PHEV"),
  E("DS Automobiles","DS 8",2025,2027,"Electrique 73 kWh",73,230,"STLA-M-73","Electrique"),
  
  /* ═══ VOLKSWAGEN ID.7 / TIGUAN 3 (2024-2027) ═══ */
  E("Volkswagen","ID.7",2024,2027,"Electrique 77 kWh",77,286,"MEB-77","Electrique"),
  E("Volkswagen","ID.7",2024,2027,"Electrique 91 kWh",91,340,"MEB-91","Electrique"),
  E("Volkswagen","Tiguan 3",2024,2027,"1.5 eTSI",1498,150,"DPBA","Hybride"),
  E("Volkswagen","Tiguan 3",2024,2027,"2.0 TDI",1968,150,"DSUA","Diesel"),
  E("Volkswagen","Tiguan 3",2024,2027,"2.0 TSI",1984,204,"DNFB","Essence"),
  
  /* ═══ AUDI Q6 e-tron / A6 e-tron (2024-2027) ═══ */
  E("Audi","Q6 e-tron",2024,2027,"Electrique 100 kWh",100,387,"PPE-100","Electrique"),
  E("Audi","Q6 e-tron",2024,2027,"Electrique 100 kWh Performance",100,517,"PPE-PERF","Electrique"),
  E("Audi","A6 e-tron",2024,2027,"Electrique 100 kWh",100,456,"PPE-A6","Electrique"),
  
  /* ═══ BMW iX1 / i5 / X2 (2024-2027) ═══ */
  E("BMW","iX1",2024,2027,"Electrique 66 kWh",66,313,"FAAR-66","Electrique"),
  E("BMW","i5",2024,2027,"Electrique 84 kWh",84,517,"Gen5-84","Electrique"),
  E("BMW","X2 U10",2024,2027,"2.0 TDI",1995,150,"B47","Diesel"),
  E("BMW","X2 U10",2024,2027,"2.0 TSI",1998,204,"B48","Essence"),
  
  /* ═══ MERCEDES EQE / EQS / CLE (2024-2027) ═══ */
  E("Mercedes-Benz","EQE",2024,2027,"Electrique 90 kWh",90,292,"EVA2-90","Electrique"),
  E("Mercedes-Benz","EQS",2024,2027,"Electrique 108 kWh",108,536,"EVA1-108","Electrique"),
  E("Mercedes-Benz","CLE",2024,2027,"2.0 mild-hybrid",1999,204,"M254","Hybride"),
  
  /* ═══ TOYOTA bZ4X / COROLLA CROSS (2024-2027) ═══ */
  E("Toyota","bZ4X",2024,2027,"Electrique 71 kWh",71,204,"e-TNGA-71","Electrique"),
  E("Toyota","bZ4X",2024,2027,"Electrique 71 kWh AWD",71,218,"e-TNGA-AWD","Electrique"),
  E("Toyota","Corolla Cross",2024,2027,"1.8 Hybrid",1798,140,"2ZR-FXE","Hybride"),
  E("Toyota","Corolla Cross",2024,2027,"2.0 Hybrid",1987,197,"M20A-FXS","Hybride"),
  
  /* ═══ HYUNDAI IONIQ 5/6/9 / KONA (2024-2027) ═══ */
  E("Hyundai","IONIQ 5",2024,2027,"Electrique 77 kWh",77,325,"E-GMP-77","Electrique"),
  E("Hyundai","IONIQ 6",2024,2027,"Electrique 77 kWh",77,325,"E-GMP-77","Electrique"),
  E("Hyundai","IONIQ 9",2025,2027,"Electrique 110 kWh",110,429,"E-GMP-110","Electrique"),
  E("Hyundai","Kona SX2",2024,2027,"Electrique 65 kWh",65,218,"E-GMP-S-65","Electrique"),
  E("Hyundai","Tucson NX4",2024,2027,"1.6 T-GDi HEV",1598,215,"G4LP","Hybride"),
  
  /* ═══ KIA EV6/EV9/EV3/EV5 (2024-2027) ═══ */
  E("Kia","EV6",2024,2027,"Electrique 77 kWh",77,325,"E-GMP-77","Electrique"),
  E("Kia","EV9",2024,2027,"Electrique 99 kWh",99,384,"E-GMP-99","Electrique"),
  E("Kia","EV3",2024,2027,"Electrique 58 kWh",58,204,"E-GMP-S-58","Electrique"),
  E("Kia","EV5",2024,2027,"Electrique 88 kWh",88,217,"E-GMP-88","Electrique"),
  
  /* ═══ BYD ATTO 3 / SEAL / DOLPHIN (2024-2027) ═══ */
  E("BYD","Atto 3",2024,2027,"Electrique 60 kWh",60,204,"e-Platform3-60","Electrique"),
  E("BYD","Seal",2024,2027,"Electrique 82 kWh",82,313,"e-Platform3-82","Electrique"),
  E("BYD","Dolphin",2024,2027,"Electrique 60 kWh",60,204,"e-Platform3-60","Electrique"),
  E("BYD","Seal U",2024,2027,"Electrique 87 kWh",87,313,"e-Platform3-87","Electrique"),
  E("BYD","Sealion 7",2025,2027,"Electrique 95 kWh",95,390,"e-Platform3-95","Electrique"),
  
  /* ═══ MG MG4 / S5 EV (2024-2027) ═══ */
  E("MG","MG4",2024,2027,"Electrique 64 kWh",64,204,"MSP-64","Electrique"),
  E("MG","MG4",2024,2027,"Electrique 77 kWh XPower",77,435,"MSP-X","Electrique"),
  E("MG","S5 EV",2024,2027,"Electrique 77 kWh",77,316,"MSP-77","Electrique"),
  
  /* ═══ TESLA MODEL 3/Y/CYBERTRUCK (2024-2027) ═══ */
  E("Tesla","Model 3",2024,2027,"Electrique 60 kWh LFP",60,283,"LFP-RWD","Electrique"),
  E("Tesla","Model 3",2024,2027,"Electrique 75 kWh Long Range",75,351,"LR-AWD","Electrique"),
  E("Tesla","Model Y",2024,2027,"Electrique 75 kWh",75,393,"LR-AWD","Electrique"),
  E("Tesla","Cybertruck",2024,2027,"Electrique 123 kWh",123,845,"CYBER-123","Electrique")
 ],
 faults:[
  F("Skoda Elroq - Mise a jour logiciel BMS charge rapide","campaign","high",2024,2027,["Skoda"],["ELROQ-50","ELROQ-60","ELROQ-85","ELROQ-85X"],["Elroq"],"Charge DC bridee apres 80%, alerte temperature pack","Calibration BMS, equilibre cellules","Mise a jour OTA logiciel BMS, controle SOH",["P0AA6","P0C00"],["Pack HV","BMS"],["Campagne Skoda Elroq"],""),
  F("Renault R4 E-Tech - Connecteur charge AC echauffement","recall","critical",2024,2027,["Renault"],["R4-40","R4-52"],["R4 E-Tech"],"Odeur chaud prise Type 2, charge interrompue, broches noircies","Defaut connecteur, serrage insuffisant","Remplacement connecteur vehicule selon campagne VIN, controle couple",["P0D11","P0C00"],["Connecteur Type 2","OBC"],["Rappel Conso Renault R4"],""),
  F("Renault Symbioz - Logiciel hybridation bascule thermique/electrique","tsb","medium",2024,2027,["Renault"],["SYMBIOZ-EH","SYMBIOZ-MH"],["Symbioz"],"A-coups lors bascule mode, temoin hybride clignote","Calibration onduleur, logiciel gestion energie","Mise a jour calculateur hybride, apprentissage pedalier",["P0A7A","P0A93"],["Onduleur","Logiciel"],["TSB Renault Symbioz"],""),
  F("Peugeot e-3008 STLA Medium - Verrou trappe charge et OBC","campaign","high",2024,2027,["Peugeot","Citroen","DS Automobiles","Opel"],["STLA-M-73","STLA-M-98","STLA-M-4WD"],["e-3008","e-408","DS 8"],"Charge AC interrompue, trappe non verrouillee, eau dans prise","Logiciel OBC, verrou trappe, joint","MAJ OBC campagne, controle verrou + joint, test charge complete",["P0D11","B1000","P0C00","P0AA6"],["OBC","Verrou trappe"],["Campagne Stellantis STLA"],""),
  F("VW ID.7 / Tiguan 3 - ICAS 12V lithium et poignes affleurantes","campaign","high",2024,2027,["Volkswagen","Audi","Skoda","Cupra"],["MEB-77","MEB-91","DPBA","DSUA","DNFB"],["ID.7","Tiguan 3","ID.4","ID.3"],"Non demarrable apres immobilisation, ecrans redemarrent, porte ne s'ouvre plus","Veille ICAS, 12V lithium, module poigne","MAJ logiciel ICAS, controle courant repos, remplacement 12V/module poigne campagne",["U0111","P0562","P0AA6","U0101","B1000"],["12V lithium","ICAS","Module poigne"],["Campagne VAG MEB"],""),
  F("BMW iX1 / i5 / X2 - Gen5 onduleur et refroidissement HV","tsb","high",2024,2027,["BMW"],["FAAR-66","Gen5-84","B47","B48"],["iX1","i5","X2 U10"],"Alerte temperature HV, limitation puissance, pompe LDR onduleur","Pompe refroidissement onduleur, capteur","Controle circulation LDR onduleur, lecture temperatures, remplacement pompe si defaut",["P0AA6","P0A93","P0C00"],["Onduleur","Pompe LDR","Capteur"],["TSB BMW Gen5"],""),
  F("Mercedes EQE / EQS / CLE - Camera recul logiciel et ADAS","recall","high",2024,2027,["Mercedes-Benz"],["EVA2-90","EVA1-108","M254"],["EQE","EQS","CLE"],"Image de recul absente ou retardee au demarrage, ACC inoperant","Defaut logiciel calculateur camera, radar decalibre","Mise a jour OTA / atelier du logiciel camera, calibration radar/camera",["U0101","U0121","C1A00"],["Camera recul","Calculateur","Radar"],["NHTSA / Mercedes"],""),
  F("Toyota bZ4X / Corolla Cross - Pompe LDR onduleur et 12V","tsb","high",2024,2027,["Toyota","Lexus","Subaru"],["e-TNGA-71","e-TNGA-AWD","2ZR-FXE","M20A-FXS"],["bZ4X","Corolla Cross","Yaris Cross"],"Surchauffe onduleur, non READY, 12V faible","Pompe LDR onduleur, 12V, filtre ventilation pack","Controle pompe LDR onduleur, test 12V, nettoyage filtre HV, lecture Techstream",["P0A93","P0AA6","P0562"],["Onduleur","Pompe LDR","12V"],["TSB Toyota e-TNGA"],""),
  F("Hyundai/Kia E-GMP - ICCU et DC-DC (suite Ioniq/EV6/EV9)","recall","critical",2024,2027,["Hyundai","Kia"],["E-GMP-77","E-GMP-110","E-GMP-S-65","E-GMP-S-58","E-GMP-88","E-GMP-99"],["IONIQ 5","IONIQ 6","IONIQ 9","Kona SX2","EV6","EV9","EV3","EV5"],"Non-charge AC/DC, 12V a plat, immobilisation","Defaut ICCU, fusible HV","Remplacement ICCU + fusible selon campagne, MAJ logiciel",["P1B77","P0AA6","U0111","P0562"],["ICCU","DC-DC"],["NHTSA Hyundai Kia"],""),
  F("BYD e-Platform3 - Cellules Blade / equilibre et charge froid","known","high",2024,2027,["BYD"],["e-Platform3-60","e-Platform3-82","e-Platform3-87","e-Platform3-95"],["Atto 3","Seal","Dolphin","Seal U","Sealion 7"],"Perte autonomie hivernale, charge bridee froid, jauge","LFP sensible froid, calibration BMS","Lecture SOH + temperature pack, pre-conditionnement, controle equilibre cellules",["P0AA6","P0C00"],["Pack HV","BMS"],["Reference atelier KEV"],""),
  F("Tesla Model 3/Y/Cybertruck - Logiciel autosteer / freinage fantome","campaign","high",2024,2027,["Tesla"],["LFP-RWD","LR-AWD","CYBER-123"],["Model 3","Model Y","Cybertruck"],"Freinages intempestifs, desengagement Autosteer","Faux positifs vision/radar, logiciel","MAJ OTA, nettoyage cameras, calibration",["U0121","U0101","C1A00"],["Cameras","ADAS"],["NHTSA Tesla"],"")
 ],
 revisions:[
  {brands:["Skoda","Volkswagen","Audi","Seat","Cupra"],family:"MEB|PPE|ELROQ|EPIQ",organe:"Controle SOH + equilibre cellules",oldKm:0,newKm:40000,oldMonths:0,newMonths:24,source:"Reference atelier KEV",motif:"Surveillance pack EV recent"},
  {brands:["Renault","Peugeot","Citroen","DS Automobiles","Opel"],family:"STLA|CMF-EV|AmpR|SmartCar|R4|R5|SCENIC|SYMBIOZ",organe:"Controle connecteur Type 2 + OBC",oldKm:0,newKm:20000,oldMonths:0,newMonths:12,source:"Campagne Stellantis/Renault",motif:"Echauffement prise charge"},
  {brands:["BMW","Mercedes-Benz"],family:"Gen5|FAAR|EVA1|EVA2|M254",organe:"Pompe LDR onduleur + capteurs",oldKm:0,newKm:60000,oldMonths:0,newMonths:36,source:"TSB Premium EV",motif:"Surchauffe electronique puissance"},
  {brands:["Hyundai","Kia"],family:"E-GMP",organe:"ICCU + Fusible HV",oldKm:0,newKm:30000,oldMonths:0,newMonths:18,source:"Rappel NHTSA",motif:"Defaut chargeur integre"},
  {brands:["Toyota","Lexus","Subaru"],family:"e-TNGA|2ZR|FXE|M20A",organe:"Filtre ventilation pack HV",oldKm:0,newKm:40000,oldMonths:0,newMonths:24,source:"TSB Toyota",motif:"Encrassement refroidissement batterie"}
 ]
};
})();
