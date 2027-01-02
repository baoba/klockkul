# Maskoten

Lägg tre bilder här, med exakt dessa namn:

| Fil | Används när |
|---|---|
| `staende.png` | Spelvyn, väntar på att barnet ska ställa klockan |
| `neutral.png` | Kakans maskeradbutik |
| `glad.png` | Rätt svar (studsar) och på start- och slutskärmen |
| `fundersam.png` | Fel svar (lutar på huvudet, uppmuntrande – inte ledsen) |
| `tummeupp_glad.png` | Rätt på andra försöket |
| `tummeupp_cool.png` | Rätt efter hjälp |
| `hoppar.png` | Omgången klar |
| `flagga.png` | Träna fritt |

Bilderna i den här mappen är förminskade och beskurna. Fullstora original ligger i `original/`
(de första, platta bilderna i `original/v1-platt/`).

Så fort alla tre finns ersätter de den gula platshållaren automatiskt.

## Tips för Nano Banana

- **Genomskinlig bakgrund** (PNG). Om verktyget inte klarar det: be om helt vit bakgrund och ta bort den efteråt (t.ex. Förhandsvisning → Ta bort bakgrund på Macen).
- **Kvadratiskt format**, minst 512 × 512 px, figuren centrerad med lite luft runt om.
- **Skapa först en bild du gillar**, och be sedan om de andra två med den som referens ("same character, same style, now happy / now thinking"), så ser det ut som samma figur.
- Uttrycket ska synas även när bilden är liten (ca 120 px): stora ögon, tydlig mun.

Exempel på prompt:

> A cute, round, friendly cartoon mascot for a kids' app that teaches how to read a clock. Soft rounded shapes, bright cheerful colors, big expressive eyes, simple flat illustration style, thick soft outlines. Full body, centered, transparent background, no text. Expression: neutral and friendly, smiling slightly.

Byt sista meningen för de andra två:
- glad: *"Expression: overjoyed, jumping with arms up, huge smile."*
- fundersam: *"Expression: curious and thoughtful, head tilted, one hand on chin, encouraging — not sad."*

## Flygturen

`miso_flyger.png` visas när Miso flyger till nästa värld. Beskuren och förminskad från `original/miso_flyger.png`.
Myntet, jetpacken och guldstjärnan ligger i mappen `bilder/ikoner/`.

## Vännerna

Varje värld har en vän som ska med till maskeraden. Två bilder var: `NAMN-….png` när man kommer dit och `NAMN.png`
i maskeraddräkten när världen är klar. Beskurna och förminskade från `original/`. Kakan: `kakan-matt.png` och `kakan.png`. Blixten: `blixten-vaken.png` och `blixten.png`.

Introts bilder ligger i `bilder/intro/` och raketens byggsteg i `bilder/raket/`.

## Utstyrslar (till salu i Kakans maskeradbutik)

Utstyrslarna hör till varsin värld, låses upp med silver eller guldstjärna på banor där och köps för Kattpengar (KP).
Miso har på sig den valda utstyrseln i hela appen. Namn, pris och krav står i `OUTFITS` i `app.js`.

| Utstyrsel | Filer |
|---|---|
| keps | `neutral_keps.png`, `fundersam_keps.png`, `tummeupp_keps.png` |
| rymd | `neutral_rymd.png`, `fundersam_rymd.png`, `tummeupp_rymd.png` |
| fotboll, rosa, minecraft, dracula, darth_vader, julgran, ufo, astrobot, klattrare, ninja, punkare, turtle | `neutral_NAMN.png`, `staende_NAMN.png` (en enda bild i alla lägen) |

`neutral_` visas när Miso väntar på svar, `fundersam_` vid fel svar och `tummeupp_`
vid rätt svar och när omgången är klar.

**Ny utstyrsel:** lägg tre bilder i samma format (1728×2304, genomskinlig bakgrund) i
`original/` med namnen `neutral_NAMN.png`, `fundersam_NAMN.png` och `tummeupp_NAMN.png`,
och be Claude lägga in dem. Det går också med en enda kvadratisk bild i stående pose, `original/NAMN.png`.
