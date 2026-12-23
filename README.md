# svenska.dev

Den här versionen är ansluten till SvenskaDev. Databasen och exempeltexterna finns redan. Börja vid steg 3 under Supabase för att skapa redaktörer. Ändringar i redaktionen på localhost gäller också den anslutna databasen. För ett isolerat demo, töm url och key i en separat kopia av public/config.js.


## Prova lokalt

Öppna public/index.html eller kör följande i projektmappen.

```sh
python3 -m http.server 8794 -b 127.0.0.1 -d public
```

Besök [startsidan](http://127.0.0.1:8794/) och tryck på pennan uppe till höger för att öppna [redaktionen](http://127.0.0.1:8794/#redaktion). Använd helst webbservern så att webbläsaren kan spara utkast konsekvent.

Med tom konfiguration lagras ändringar bara i den lokala webbläsaren under nyckeln svenskaPosts. Spara egna texter separat innan du går över till Supabase. Demot synkas aldrig. På en publik webbplats med tom konfiguration visas exemplen med redaktionen låst.

## Redigera ett inlägg

Välj **Nytt inlägg** eller öppna en befintlig text. Allt skrivs och visas på svenska. Äldre översättningar ligger kvar i de befintliga posterna. För att spara ett nytt utkast räcker det med rubrik. För att publicera fyller du även i ingress och brödtext.

- **Kort** öppnas i ett fönster. Skriv rubriken i titelraden och ingressen i det stora textfältet. Rulla ned eller tryck på pilen för att nå brödtexten.
- **Långt** öppnas som ett bokuppslag. På vänstersidan finns inläggsbilden, ämnet, ingressen och ett valfritt fält för mer text under bilden. Längre vänstertexter kan rullas. De två små bilderna är gemensamma för alla inlägg och följer läsarens inställning för minskad rörelse. På högersidan finns rubriken och brödtexten i två spalter.
- **+ Ny sida** påbörjar en ny textsida. Brödtexten flödar också vidare automatiskt på dator. **− Sista sidan** tar bort sista manuella avsnittet. Bläddra med pilarna under uppslaget. På mobil läser du sidorna uppifrån och ned.
- **Förhandsgranska** visar texten utan att spara eller publicera den. Återgå med Esc, den röda stängningsknappen eller **Redigera** i bokvyn. Spara innan du lämnar redaktionen.

### Verktyg

Markera text eller placera markören i dokumentet innan du väljer verktyg till höger. På mindre skärmar finns verktygen i en rullbar rad längst ned.

- Använd fetstil, kursiv, understrykning, länkar och färgmarkeringar. För att göra en länk klickbar anger du en webbadress som börjar med https:// eller http://.
- I brödtext och under bilden kan du även välja H1, H2, H3, vanligt stycke, citat, punktlista och tabell. Klicka i en tabell och välj tabellknappen igen för att ändra rader och kolumner.
- Bokmärket öppnar **Uppmärksammade verk** för långa inlägg. Skriv en titel per rad, till exempel *Från person till person*. Lägg till en valfri länk efter ett lodstreck. Lämna fältet tomt för att dölja rubriken.
- **Inställningar** innehåller ämne, bild, val för högerspalten och verk. Direktredigera formaterad rubrik och ingress i läsvyn. Om du ersätter dem i inställningarnas rena textfält återställs deras formatering.

**Uppdatera** sparar ändringar i en publicerad artikel. **Avpublicera** flyttar hela inlägget till utkast. Ändringar i det anslutna projektet gäller alla besökare.

Välj bild ur listan genom att tömma bildfältet, eller klistra in en publik direktlänk via HTTPS. För egna bilder kan du lägga filer i public/assets i GitHub och sedan ange hela bildadressen på webbplatsen. Redaktionens bildfält laddar inte upp filer. Använd bilder du har rätt att publicera. Kontrollera utsnittet på mobil och dator.

Senaste publicering får huvudytan. Publiceringstid används internt för sortering och visas inte. Uppdatering behåller placeringen. Avpublicering tar bort inlägget från startsidan och gör det till utkast. Vid ny publicering hamnar det överst. Utvalda inlägg visas även i högerspalten. Besökare ser ändringar vid nästa sidladdning utan ny Netlify-publicering.

## 1. Supabase

1. Skapa ett tomt projekt. Kör hela setup.sql en gång i SQL Editor. Det skapar posts och editors med [radbaserade åtkomstregler](https://supabase.com/docs/guides/database/postgres/row-level-security). Kontrollera att Data API är aktiverat för public.
2. För en fylld startsida kör även examples.sql. Hoppa över detta för att börja med en tom publikation. Exemplen har fiktiva publiceringsdatum och bör språkgranskas inför publicering.
3. Stäng av öppen registrering under Authentication. Skapa din användare under Authentication → Users med e-post och lösenord. Bekräfta e-postadressen. Kopiera användarens UUID.
4. Ersätt UUID i följande SQL och kör i SQL Editor. Varje redaktör kan ändra alla inlägg.

```sql
insert into public.editors (id) values ('DITT-UUID');
```

5. Hämta Project URL och Publishable key från Supabase Connect. Ändra public/config.js och behåll variabelnamnet.

```js
const config = { url: 'https://PROJEKTID.supabase.co', key: 'sb_publishable_ERSÄTT' }
```

Använd enbart publik nyckel. Lägg aldrig in lösenord, secret eller service_role i filerna. För att dra in behörighet tar du bort användarens rad i editors.

6. Ladda om lokalt och logga in med pennan. Kontrollera att ett utkast bara syns i redaktionen och att en publicering syns i ett privat webbläsarfönster. Ansluten lokal redaktion skriver till samma databas som sajten.

## 2. GitHub

Skapa ett nytt tomt arkiv. Lägg projektmappens innehåll direkt i roten så att netlify.toml ligger bredvid public. Du kan använda GitHub Desktop eller ladda upp via GitHubs webbgränssnitt. Kontrollera att public/assets kom med. SQL-filerna innehåller inga kontouppgifter. Lägg inga privata utkast i GitHub.

## 3. Netlify

Importera ett befintligt projekt från GitHub och välj arkivet. Använd roten som bas, lämna byggkommandot tomt och välj public som publiceringsmapp. Inställningen finns i netlify.toml. Se [Netlifys bygginställningar](https://docs.netlify.com/build/configure-builds/overview/).

Testa den tilldelade netlify.app-adressen. Lägg sedan till svenska.dev i domäninställningarna om du äger domänen. Följ DNS-anvisningarna och kontrollera att HTTPS är aktivt. Ange den slutliga adressen som Site URL i Supabase Authentication. Testa inloggning, redigering och publicering på domänen.

## Filer och källor

HTML, CSS och vanlig JavaScript utan byggsteg. DOMPurify 3.5.2, Supabase JS 2.121.0 och Outfit från Fontsource 5.3.1 ligger lokalt. Licenser och bildlänkar finns i public/assets. Bilderna är WebP-versioner av äldre verk från Wikimedia Commons. Huvudbilden är Anders Zorns Midsommardans.

För vidare läsning om [de och dem hos Språkrådet](https://www.isof.se/svenska-spraket/pa-gang/nyheter/nyheter-svenska/2023-03-23-de-och-dem-fortsatt-norm-for-standardsvenskan) och [svenska ordböcker](https://svenska.se/).
