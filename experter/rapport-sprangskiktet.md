# Majkens rapport: Språngskiktet

Spelet mättes och provades på fyra skärmar: 360 × 640, 412 × 820, 740 × 360 och 915 × 412. Alla fem banorna, menyerna, genomgångarna och de stora kartorna ingick.

![Före och efter](../bilder/fore-och-efter.jpg)

## Före och efter i siffror

Antal anmärkningar från `test/mobilkoll.py`:

| Skärm | För små knappar | För tätt mellan knappar | För liten text | Summa före | Summa efter |
|---|---|---|---|---|---|
| 360 × 640 | 80 | 60 | 94 | 234 | 0 |
| 412 × 820 | 83 | 40 | 94 | 217 | 0 |
| 740 × 360 | 68 | 41 | 93 | 202 | 0 |
| 915 × 412 | 70 | 38 | 96 | 204 | 0 |

Samma knapp räknas en gång för varje skärm den syns på. Fartskenan räknas efteråt som ett enda reglage, eftersom man kan dra i den.

## Det viktigaste som var fel

- **Högertummen var död när man styrde.** Webbläsaren skickar inget klick när ett annat finger redan ligger på skärmen, så det gick inte att öppna kartan eller pausa med tummen på spaken.
- **På bredden låg knapparna över ubåtens sjökort.**
- Fem fartspakar var 34 bildpunkter höga och låg tre från varandra.
- På små skärmar hamnade startknappen nedanför kanten.
- Mitt i striden ritades logg, målnamn och riskvarning ovanpå varandra.
- Radioanropet kunde dyka upp under tummen, så att man tog befälet av misstag.
- I landstigningen låg målet man sköt på ofta bakom soldatraden.

## Det som ändrades

**Styrningen**
- Spaken och rattarna flyttar sig dit tummen landar.
- Farten är en bred skena att trycka på eller dra i.
- Tryck på ljudbilden, så blir den stor och man drar båten till det djup man vill ha. Risken för skrovet visas medan man drar.
- Tung och lätt torped är två tydliga val i stället för en knapp som växlar.
- Mål väljs genom att trycka på fartyget, på sjökortet eller på kompassen.
- Landstigningen har en stor knapp, "Gå hit", och ett tryck strax bredvid en ruta räknas till närmaste ruta.
- Kameran backar när man siktar, så att både skytten och målet syns.

**Skärmen**
- Allt man trycker på är minst 48 bildpunkter och all text minst 16. Text i kartor och mätare är minst 15,5.
- Stående och liggande har var sin layout. Kameran ramar in båten i den yta som är fri.
- Skrovet visas bara när det är skadat. Ljudet ligger i pausmenyn.
- Startknappen, "Lägg undan tidningen" och "Tillbaka" syns alltid.

**Nytt i pausmenyn:** ljud, vibration, vänsterhänt läge och helskärm.

**Dessutom:** kort vibration vid tryck, träffar och sonarljud på nära håll, och skärmen slocknar inte medan man ligger tyst.

## Tillägg: webbsidan

I en webbläsare tar adressfältet plats, så på en liten iPhone blir bara 375 × 553 kvar. Där går djupmätaren ner bredvid instrumenten, och sjökort och ljudbild viker undan när man tittar i periskopet. På bredden får soldatraden och fartskenan mer plats. Bakåtgesten pausar i stället för att lämna spelet.

## Det som inte ändrades

Reglerna, svårigheten och stämningen. Provet `test/reg.js` spelar igenom Gotland och ger exakt samma resultat som före ombyggnaden. Datorversionen med mus och tangentbord ser ut som förut, men har också fått den stora ljudbilden och pausmenyns inställningar.

## Inte provat

- **En riktig telefon.** Allt är provat i Chrome med simulerade fingrar, även två samtidigt. Appen är provad i en Android-emulator och webbsidan i Safari i en iPhone-simulator.
- Hur ljudet låter och hur mjukt spelet flyter på en äldre mobil.
- Hur vibrationerna känns.
- På den allra minsta skärmen, 360 × 640, är det fortfarande trångt mellan kompassen och instrumenten när mycket händer på en gång.
