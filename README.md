# Språngskiktet

Ett svenskt ubåts- och marinspel i 3D, ombyggt för mobilen. Fem banor: smyg ensam under språngskikten vid Gotland, led en hel styrka i skärgården, landstig med kustjägare, göm en Visbykorvett bakom öarna och led en stab under tio oroliga dygn.

![Före och efter mobilombyggnaden](bilder/fore-och-efter.jpg)

## Spela direkt i webbläsaren

**[mikaelno76-ctrl.github.io/um](https://mikaelno76-ctrl.github.io/um/)** fungerar i iPhone, Android och datorn. Inget att installera, inget konto och inget som sparas om den som spelar, utom framstegen i den egna telefonen.

Till taxin finns en skylt med QR-kod att skriva ut i A6: [`bilder/qr-skylt.png`](bilder/qr-skylt.png).

<details><summary>Slå på webbsidan (behövs bara en gång)</summary>

Öppna [Settings → Pages](../../settings/pages). Välj **Deploy from a branch**, grenen **gh-pages** och mappen **/ (root)**, och tryck på **Save**. Efter en minut eller två finns sidan på adressen ovan. Sedan uppdateras den av sig själv.
</details>

## Installera på en Android-telefon

1. Öppna den här länken på telefonen: **[Ladda ner Sprangskiktet.apk](../../releases/download/senaste/Sprangskiktet.apk)**
2. Öppna filen när den är nerladdad.
3. Telefonen frågar om du vill tillåta appar från webbläsaren. Säg ja, och tryck på Installera.

Spelet fungerar helt utan internet, och nya versioner kan installeras ovanpå den gamla.

## Så styr man

- **Vänster tumme** styr. Sätt den var som helst nere till vänster, så kommer spaken dit.
- **Höger tumme** skjuter, byter torped och höjer periskopet.
- **Farten** är en skena att trycka på eller dra i.
- **Djupet:** tryck på ljudbilden och dra båten dit det är mörkt.
- **Vänsterhänt?** Tryck på paus och slå på *Vänsterhänt*.

## AI:n finns bara i Claude

På webbsidan och i appen tolkas order till korvetter och kustjägare av en enklare tolk som letar efter nyckelord, och tidningen och telefonsamtalen är färdigskrivna. Spelar man inne i Claude är det AI:n som tolkar order, svarar i telefon och skriver tidningen.

## Mobilexperten

[`experter/mobilexpert.md`](experter/mobilexpert.md) är en rollfil för Majken Tumba, som gör om datorspel till mobilspel. Den går att ge till vilken AI som helst och använda på andra spel. Vad hon kom fram till här står i [`experter/rapport-sprangskiktet.md`](experter/rapport-sprangskiktet.md).

## Var saker finns

| Mapp eller fil | Innehåll |
|---|---|
| `src/` | Spelets källkod: `page.html` (sidan och utseendet) och numrerade JavaScript-filer |
| `src/58-finger.js` | Spakar, skenor, vibration och vänsterhänt läge |
| `bygg.py` | Sätter ihop källkoden till det färdiga spelet |
| `app/` | Android-appen. Det färdiga spelet ligger i `app/src/main/assets/spel/` |
| `experter/` | Mobilexperten och hennes rapport |
| `webb/` | Ikoner och förhandsbild till webbsidan |
| `test/` | Mätning av knappar och text, fingerprov och provkörningarna i Android, Safari och Chrome |

## Bygga själv

**GitHub:** varje ändring på `main` bygger en ny APK och en ny webbsida, provkör dem och lägger upp dem på länkarna ovan.

**Android Studio:** kör `python3 bygg.py`, öppna mappen och tryck på ▶.

`app/testnyckel.jks` är en öppen testnyckel, så att nya versioner kan läggas ovanpå gamla. Byt till en egen hemlig nyckel om spelet ska till Play Butik.

3D-motorn är [three.js](https://threejs.org) (MIT). Kustlinjen kommer från GSHHG av Wessel och Smith (LGPL). Typsnitten är Barlow Condensed och Frank Ruhl Libre (SIL Open Font License). Licenserna ligger i `app/src/main/assets/spel/lib/LICENSER.txt`.

Människorna, tidningen och händelserna är påhittade.
