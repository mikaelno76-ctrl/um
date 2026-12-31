# Till den som ändrar i koden

- Källkoden ligger i `src/`. Ändra där, aldrig i `app/src/main/assets/spel/index.html`, som skrivs över av `python3 bygg.py`.
- Läs `experter/mobilexpert.md` innan du ändrar knappar, text eller layout. Kör `python3 test/mobilkoll.py 360 640` och `python3 test/fingrar.py 412 820` efteråt.
- Webbsidan byggs med `python3 bygg.py --sida mapp` och läggs i grenen `webbsida` av `.github/workflows/webb.yml`. GitHub visar den grenen som webbsida. Ändra aldrig direkt i den, den skrivs över. Vill du prova något först, använd grenen `prov`, då körs också provet i iPhone-simulatorn.
- Webbsidan skickar besökaren vidare till det korta spelet i repot `ua`, om det ligger på plats (se `vidare` i `bygg.py`). Med `?lang` sist i adressen visas alltid det här spelet, och så öppnar proven sidan.
- Prova även låga skärmar, `375 553` och `667 331`. Så lite blir kvar i Safari på en liten iPhone.
- Gotlandsbanans regler ska vara orörda: `node test/reg.js | diff - test/reg-bas.txt` ska inte skriva ut något.
- AI-chefernas sätt att svara (i `src/65-order.js`) ska inte ändras.
- All text i spelet är på svenska. Mobil-layouten ligger i `src/page.html` under `<style id="mobil">`, fingrarna i `src/58-finger.js`.
