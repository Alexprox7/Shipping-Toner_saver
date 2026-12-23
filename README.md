# Shipping-Toner_saver

![Two shipping labels on one A4 sheet](docs/desktop-a4.png)

<img src="docs/phone-10x15.png" alt="App Android, formato 10×15 / Android app, 10×15 format" width="280">

_Etichette fittizie / Fictitious labels._

> 🇮🇹 [Italiano](#italiano) · 🇬🇧 [English](#english)

---

## Italiano

### Descrizione

Uno strumento web per risparmiare inchiostro quando si stampano le lettere di vettura InPost generate da Vinted (e corrieri simili).

I PDF di spedizione contengono spesso una sezione di istruzioni che occupa metà foglio — inutile per chi sa già come imbucare un pacco. Questo tool riconosce automaticamente l'etichetta e sbianca tutto il resto, lasciando intatta solo la vera etichetta con i codici a barre.

Tutto avviene nel browser: nessun file viene caricato su server, nessun dato esce dal dispositivo.

### Come si usa

1. Apri `index.html` nel browser (o usa la [versione online](https://alexprox7.github.io/Shipping-Toner_saver/))
2. Trascina uno o più PDF oppure tocca la zona di caricamento
3. L'etichetta viene **rilevata automaticamente**: il riquadro verde ("Da stampare") contiene la parte importante, tutto il resto verrà sbiancato
4. Se serve, sposta o ridimensiona il riquadro verde (anche col dito su smartphone), aggiungi altre aree o zone bianche
5. Scegli il **formato di stampa** (originale, A4 con più etichette, 10×15 cm…)
6. Premi **Stampa** (o **Scarica PDF**) e stampa a **dimensione effettiva / 100%**

### Come funziona il rilevamento

Ogni pagina viene renderizzata fuori schermo a ~180 dpi solo per l'analisi:

- **Codici**: codici a barre 1D e QR/DataMatrix sono riconosciuti dalla tessitura dei pixel (densità e direzione dei bordi), quindi funziona anche su PDF scansionati senza testo
- **Cornici e linee di taglio**: linee lunghe continue o tratteggiate; se i codici stanno in un riquadro chiuso con l'esterno "pulito", l'area è quel riquadro
- **Contesto testuale**: il testo del PDF distingue i blocchi dell'etichetta (mittente, destinatario, tracking) da quelli di istruzioni (passaggi numerati, "piega", "ritaglia", "stampa"…, in IT/EN/PL/FR/ES/DE/NL); senza cornice l'area cresce dai codici verso i blocchi vicini senza mai inglobare le istruzioni
- Nei PDF a più pagine, le pagine senza etichetta (solo istruzioni) vengono escluse dalla stampa (si possono reincludere)

### Qualità di stampa

Il PDF prodotto **non è un'immagine**: è il PDF originale a cui vengono aggiunti rettangoli bianchi vettoriali sopra le zone da nascondere. Testo, codici a barre e immagini restano esattamente come nell'originale (nessuna rasterizzazione, nessuna compressione). Le zone sbiancate non consumano toner.

> Nota: il contenuto coperto resta presente nel file sotto i rettangoli bianchi (non è una cancellazione/redazione): serve a non stamparlo, non a renderlo illeggibile digitalmente.

### Funzionalità

- Rilevamento automatico context-aware dell'etichetta
- Pannello "Da stampare" trascinabile e ridimensionabile (mouse, touch, tastiera: frecce per spostare, Alt+frecce per ridimensionare, Canc per eliminare)
- Zone bianche aggiuntive, preset InPost/Vinted come ripiego
- Anteprima di stampa, supporto multi-pagina e pagine ruotate
- Esportazione PDF vettoriale a qualità originale
- Interfaccia in italiano e inglese

### Più etichette per foglio e stampanti termiche

Carica più PDF insieme, oppure usa **+ Aggiungi PDF**, poi scegli il formato. L'anteprima mostra i fogli finali e la scala usata.

| Formato | Cosa fa |
|---|---|
| **Originale** | Le pagine restano come nel PDF |
| **A4 / Letter** | Dispone più etichette per foglio, ruotandole se serve, con 4 mm per il taglio |
| **10×15 cm / 4×6″** | Una etichetta per pagina, per stampanti termiche, nell'ordine di caricamento |

- Su A4 e Letter la scala è 100%. Con **Riduci fino al 90%** le etichette si rimpiccioliscono solo se si risparmia almeno un foglio: per esempio quattro etichette 10×15 stanno su un A4 al 94%.
- Un'etichetta da mezzo A4 su carta 10×15 viene ridotta a circa il 75%: l'app avvisa, prova a leggere i codici col telefono prima di spedire.
- Ogni riquadro verde conta come un'etichetta.
- Sulle termiche il nero resta al 100%: non usano inchiostro e non sanno stampare i grigi.
- I PDF protetti da password o restrizioni si possono stampare solo nel formato originale, uno alla volta.

### Risparmio inchiostro e modalità Smart 🍃

- Il cursore **Inchiostro** regola quanto nero viene stampato: 100% = nessuna modifica, 0% = pagina bianca. Nel mezzo il nero diventa grigio (velo bianco vettoriale, nessuna perdita di definizione) e la stampante usa meno toner. Sotto il cursore compare il risparmio stimato sulla pagina.
- **Smart** sceglie la percentuale e **lascia codici a barre e QR al 100% di nero**, schiarendo solo testo, loghi e riquadri pieni. Motivo: i lettori dei corrieri misurano il contrasto del simbolo (ISO/IEC 15416); un codice grigio perde contrasto e il retino della stampante ne sfrangia le barre. Percentuali scelte:
  - 50% con codici protetti e testo normale;
  - 60% se c'è testo piccolo (< 8 pt) o il PDF è una scansione;
  - 75% se non sono stati trovati codici da proteggere (così anche il codice resta sopra ~60% di contrasto).
- La scelta viene ricordata per le stampe successive.

### App Android

**Download:** [ultima release](https://github.com/Alexprox7/Shipping-Toner_saver/releases/latest) (scarica l'APK dal telefono e installalo).

La cartella `android/` contiene un'app nativa che include la stessa web app e funziona **offline**:

- compare in **Condividi** e **Apri con** per i PDF, anche più di uno: condividi l'etichetta da Vinted o dal browser e si apre già analizzata; se ce ne sono altre aperte puoi aggiungerla
- **Salva PDF** (scegli dove), **Condividi** il PDF modificato, **Stampa** con il servizio di stampa di Android (qualità vettoriale originale)
- Android 8.0 o superiore

Compilazione (JDK 17+ e Android SDK):

```bash
cd android
./gradlew assembleRelease   # APK in app/build/outputs/apk/release/
```

Per firmare con la tua chiave crea `android/keystore.properties` (non versionato) con `storeFile`, `storePassword`, `keyAlias`, `keyPassword`; senza, viene usata la chiave di debug.

#### Release automatiche e verifica

Il workflow `.github/workflows/android-release.yml` compila l'APK firmato quando viene pubblicato un tag `vX.Y` (uguale a `versionName`) e crea la release con:

- **SHA-256** dell'APK (`SHA256SUMS.txt`) e impronta del certificato di firma;
- **attestazione di provenienza** GitHub: `gh attestation verify TonerSaver-X.Y.apk --repo Alexprox7/Shipping-Toner_saver` dimostra che il file è stato compilato da quel commit da GitHub Actions;
- controllo automatico che il codice web dentro l'APK sia identico a quello della repo (`tools/verify-apk.sh`, eseguibile da chiunque).

Segreti richiesti (Settings → Secrets and variables → Actions): `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Le build in `dist/` riportano hash e commit sorgente in `dist/SHA256SUMS.txt`; il commit è visibile anche in fondo all'app. La build è riproducibile: stesso commit, stessa chiave e stessi strumenti (JDK, Android SDK) producono un APK identico byte per byte.

### Tecnologie

- HTML + CSS + JavaScript vanilla
- [PDF.js](https://mozilla.github.io/pdf.js/) (Mozilla) — rendering e analisi lato client
- [pdf-lib](https://pdf-lib.js.org/) — modifica del PDF originale senza perdita di qualità

### Utilizzo locale

Nessuna installazione richiesta. Basta aprire `index.html` in un browser moderno.

> Nota: alcuni browser limitano l'accesso ai file locali. In caso di problemi, usa un server locale semplice:
> ```bash
> python3 -m http.server 8080
> ```
> poi apri `http://localhost:8080`.

### Test

```bash
node --test tests/*.test.js     # impaginazione (solo Node 22+)
node tests/e2e.js /tmp/out      # app completa nel browser (richiede Playwright)
```

---

## English

### Description

A browser-based tool to save printer ink when printing InPost shipping labels generated by Vinted (and similar couriers).

Shipping PDFs often include an instructions section that fills half the page — useless if you already know how to ship a parcel. This tool automatically detects the label and whitens everything else, keeping only the actual label with barcodes.

Everything runs in the browser: no files are uploaded to any server, no data leaves the device.

### How to use

1. Open `index.html` in your browser (or use the [online version](https://alexprox7.github.io/Shipping-Toner_saver/))
2. Drop one or more PDFs onto the page or tap the upload area
3. The label is **detected automatically**: the green "Printed" panel holds the important part, everything else gets whitened
4. If needed, move or resize the green panel (touch works too), add more keep areas or white zones
5. Pick the **print format** (original, A4 with several labels, 10×15 cm…)
6. Press **Print** (or **Download PDF**) and print at **actual size / 100%**

### How detection works

Each page is rendered off-screen at ~180 dpi for analysis only:

- **Codes**: 1D barcodes and QR/DataMatrix codes are recognised from pixel texture (density and edge direction), so scanned PDFs without a text layer work too
- **Frames and cut lines**: long solid or dashed lines; if the codes sit in a closed box with clean surroundings, that box is the label
- **Text context**: the PDF text layer separates label blocks (sender, recipient, tracking) from instruction blocks (numbered steps, "fold", "cut", "print"…, in IT/EN/PL/FR/ES/DE/NL); without a frame the area grows from the codes to nearby blocks without ever swallowing instructions
- In multi-page PDFs, pages without a label (instructions only) are left out of the print (they can be included again)

### Print quality

The output is **not an image**: it is the original PDF with vector white rectangles added over the hidden areas. Text, barcodes and images stay exactly as in the original (no rasterisation, no compression). Whitened areas use no toner.

> Note: covered content is still present in the file underneath the white rectangles (this is not redaction): it is meant to not be printed, not to be made digitally unreadable.

### Features

- Context-aware automatic label detection
- Draggable, resizable "Printed" panel (mouse, touch, keyboard: arrows move, Alt+arrows resize, Delete removes)
- Extra white zones, InPost/Vinted preset as a fallback
- Print preview, multi-page and rotated page support
- Vector PDF export at original quality
- UI in Italian and English

### Several labels per sheet and thermal printers

Load several PDFs at once, or use **+ Add PDF**, then pick a format. The preview shows the final sheets and the scale used.

| Format | What it does |
|---|---|
| **Original** | Pages stay as they are in the PDF |
| **A4 / Letter** | Places several labels per sheet, turning them if needed, with 4 mm between them for cutting |
| **10×15 cm / 4×6″** | One label per page for thermal printers, in the order they were loaded |

- On A4 and Letter the scale is 100%. With **Shrink down to 90%** labels get smaller only if that saves at least one sheet: four 10×15 labels, for example, fit one A4 at 94%.
- A half-A4 label on 10×15 paper is reduced to about 75%: the app warns you, so try scanning the codes with your phone before shipping.
- Each green panel counts as one label.
- On thermal formats black stays at 100%: these printers use no ink and cannot print grey.
- PDFs with a password or restrictions can only be printed in the original format, one at a time.

### Ink saving and Smart mode 🍃

- The **Ink** slider sets how much black is printed: 100% = unchanged, 0% = blank page. In between black becomes grey (vector white veil, no loss of sharpness) and the printer uses less toner. The estimated saving for the page is shown below the slider.
- **Smart** picks the level and **keeps barcodes and QR codes at 100% black**, lightening only text, logos and solid boxes. Why: courier scanners measure symbol contrast (ISO/IEC 15416); a grey code loses contrast and the printer's halftone frays its bars. Levels:
  - 50% with protected codes and normal text;
  - 60% with small text (< 8 pt) or a scanned PDF;
  - 75% when no codes could be found to protect (so codes keep ~60% contrast).
- The choice is remembered.

### Android app

**Download:** [latest release](https://github.com/Alexprox7/Shipping-Toner_saver/releases/latest) (download the APK on your phone and install it).

The `android/` folder holds a native app that bundles the same web app and works **offline**:

- shows up in **Share** and **Open with** for one or more PDFs: share the label from Vinted or the browser and it opens already analysed; if others are open you can add it to them
- **Save PDF** (pick a location), **Share** the processed PDF, **Print** through Android's print service (original vector quality)
- Android 8.0 or newer

Build (JDK 17+ and Android SDK):

```bash
cd android
./gradlew assembleRelease   # APK in app/build/outputs/apk/release/
```

To sign with your own key create `android/keystore.properties` (not committed) with `storeFile`, `storePassword`, `keyAlias`, `keyPassword`; otherwise the debug key is used.

#### Automated releases and verification

`.github/workflows/android-release.yml` builds the signed APK when a `vX.Y` tag (matching `versionName`) is pushed and creates a release with:

- the APK **SHA-256** (`SHA256SUMS.txt`) and the signing certificate fingerprint;
- a GitHub **build provenance attestation**: `gh attestation verify TonerSaver-X.Y.apk --repo Alexprox7/Shipping-Toner_saver` proves the file was built from that commit by GitHub Actions;
- an automatic check that the web code inside the APK is identical to the repository (`tools/verify-apk.sh`, runnable by anyone).

Required secrets (Settings → Secrets and variables → Actions): `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Builds in `dist/` list hash and source commit in `dist/SHA256SUMS.txt`; the commit is also shown at the bottom of the app. The build is reproducible: same commit, key and toolchain (JDK, Android SDK) give a byte-identical APK.

### Technologies

- Vanilla HTML + CSS + JavaScript
- [PDF.js](https://mozilla.github.io/pdf.js/) (Mozilla) — client-side rendering and analysis
- [pdf-lib](https://pdf-lib.js.org/) — lossless editing of the original PDF

### Local usage

No installation required. Just open `index.html` in a modern browser.

> Note: some browsers restrict local file access. If you run into issues, use a simple local server:
> ```bash
> python3 -m http.server 8080
> ```
> then open `http://localhost:8080`.

### Tests

```bash
node --test tests/*.test.js     # sheet layout (Node 22+ only)
node tests/e2e.js /tmp/out      # whole app in a browser (needs Playwright)
```

---

## License

[MIT](LICENSE)
