# svenska.dev

Den här versionen är ansluten till SvenskaDev. Databasen och exempeltexterna finns redan. Börja vid steg 3 under Supabase för att skapa redaktörer. Ändringar i redaktionen på localhost gäller också den anslutna databasen. För ett isolerat demo, töm url och key i en separat kopia av public/config.js.


## Prova lokalt

Öppna public/index.html eller kör följande i projektmappen.

```sh
python3 -m http.server 8794 -b 127.0.0.1 -d public
```

Besök [startsidan](http://127.0.0.1:8794/) och tryck på pennan uppe till höger för att öppna [redaktionen](http://127.0.0.1:8794/#redaktion). Använd helst webbservern så att webbläsaren kan spara utkast konsekvent.

Med tom konfiguration lagras ändringar bara i den lokala webbläsaren under nyckeln svenskaPosts. Spara egna texter separat innan du går över till Supabase. Demot synkas aldrig. På en publik webbplats med tom konfiguration visas exemplen med redaktionen låst.

## Välj inläggstyp

Öppna ett inlägg i redaktionen och välj **Kort** eller **Långt** i fältet Inläggstyp. Formatet gäller båda språken och kan ändras även efter publicering. Inläggets länk är densamma.

- **Kort** öppnas i ett fönster över den sida du läser. Ingressen visas med stora bokstäver. Rulla ned eller tryck på nedåtpilen för att läsa brödtexten. Verktygsraden ändrar bara din egen läsvy. Stäng via den röda knappen, Esc eller ett klick utanför fönstret.
- **Långt** har en egen helsidesvy med ett bokuppslag på svart bakgrund. Vänstersidan visar inläggsbilden i gråskala. Högersidan visar rubrik, ingress och text. Om texten fortsätter, använd pilarna under uppslaget eller tangentbordets vänster- och högerpil. På smala skärmar läser du sidorna uppifrån och ned. Stäng med krysset eller Esc.

Exemplet *Är det de eller dem?* är kort och *Varifrån kommer vore?* är långt. Nya inlägg börjar som korta. Formatet lagras i data.format i befintlig JSON. Du behöver inte köra setup.sql igen när du uppdaterar en tidigare installation. Gamla exempel utan format får sitt standardformat från public/posts.js. Övriga befintliga inlägg utan format visas som korta tills redaktionen väljer något annat. Befintliga texter skrivs aldrig över av uppdateringen.

## Redigera

Öppna **Nytt inlägg** eller välj ett befintligt. Du kommer direkt till läsvyn. Klicka på rubriken, ingressen eller brödtexten för att skriva. I korta inlägg sitter rubriken i fönstrets titelrad. Rulla ned eller tryck på pilen för att nå brödtexten. Växla mellan **SV** och **EN**. Texten finns kvar under arbetet när du växlar språk eller vy. Spara som utkast innan du lämnar sidan.

**Förhandsgranska** döljer redigeringsverktygen och visar den aktuella texten utan att spara eller publicera den. Byt språk i själva läsvyn. Återgå med Esc, den röda stängningsknappen eller **Redigera** i bokvyn.

**Inställningar & kolumner** öppnar formuläret med bild, ämne, val för högerspalten och båda språken sida vid sida. Du kan också förhandsgranska direkt från respektive språkknapp där. Använd * runt ett ord i formuläret för kursiv stil och en tom rad före ett nytt stycke. I läsvyn kan du markera ett ord och trycka på ⌘I eller Ctrl+I.

För långa inlägg flödar texten automatiskt till fler sidor på datorn. Bara första uppslaget har en bild. Med **+ Ny sida** lägger du till en manuell sidbrytning sist i den aktuella språkversionen. **− Sista sidan** tar bort sista manuella avsnittet på det språket. I kolumnerna motsvarar tre bindestreck på en egen rad en sidbrytning. På mobil läser du texten löpande och manuella sidbrytningar skiljer avsnitten åt.

Svensk rubrik räcker för ett utkast. Vid publicering behövs båda språkens rubrik, ingress och brödtext. Fyll i eller ta bort tomma sidor innan publicering. För redan publicerade inlägg sparas dina ändringar först med **Uppdatera**. **Avpublicera** flyttar hela inlägget till utkast.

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

Testa den tilldelade netlify.app-adressen. Lägg sedan till svenska.dev i domäninställningarna om du äger domänen. Följ DNS-anvisningarna och kontrollera att HTTPS är aktivt. Ange den slutliga adressen som Site URL i Supabase Authentication. Testa inloggning, språkbyte och publicering på domänen.

## Filer och källor

HTML, CSS och vanlig JavaScript utan byggsteg. Supabase JS 2.121.0 och Outfit från Fontsource 5.3.1 ligger lokalt. Licenser och bildlänkar finns i public/assets. Bilderna är WebP-versioner av äldre verk från Wikimedia Commons. Huvudbilden är Anders Zorns Midsommardans.

För vidare läsning om [de och dem hos Språkrådet](https://www.isof.se/svenska-spraket/pa-gang/nyheter/nyheter-svenska/2023-03-23-de-och-dem-fortsatt-norm-for-standardsvenskan) och [svenska ordböcker](https://svenska.se/).
