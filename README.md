# AmicoVivo — Avatar Assistente Android e Accessibilità

**Ideato e progettato da Giunta Francesco Santo**  
Progetto gratuito pensato per aiutare anziani, bambini, famiglie e persone con disabilità motorie, visive, uditive o cognitive nell’uso quotidiano dello smartphone.

## Funzionalità principali

- **Avatar animato parlante (60fps con lip-sync)** su sfondo personalizzabile (Spiaggia, Parco, Salotto, foto personale o creazione vocale da zero).
- **Inizializzazione proprietario e blocco amministratore principale**: verifica iniziale, profilo minorenne protetto con PIN dell’amministratore e blocco permanente delle transazioni finanziarie.
- **Scanner permessi con consenso esplicito (Sì / No)** e finestra di conferma a 3 pulsanti (**Procedo / Torna indietro / Annulla**) per tutte le azioni delicate.
- **Motore AI ibrido (Locale / Ibrida / Esterna)**: i comandi rapidi e i blocchi di sicurezza funzionano subito sul dispositivo; quando una richiesta è complessa è possibile passare con un tocco all’AI esterna.
- **Lettura schermo, guida visiva e sicurezza**: barra di lettura contesto, **Scudo Privacy** che oscura password, OTP e IBAN, pulsante rosso **Ferma tutto** (anche vocale), modalità **Guida visiva / Conferma / Automatica**, **WhatsApp** e **YouTube Sicuro**.
- **Lingua dei segni (LIS)** tramite fotocamera frontale e posteriore con trascrizione e voce.
- **Centro Accessibilità completo**:
  - **Motoria**: Head/Eye Tracking, Switch Control (scansione automatica), Macro gestuali.
  - **Visiva**: descrittore fotocamera per medicinali e documenti, alto contrasto, lente 125%–150%, riassunto vocale.
  - **Udito e Parola**: sottotitoli in tempo reale, avvisi sonori visivi, riconoscimento vocale adattivo e lavagna TTS istantanea.
  - **Cognitiva e CAA**: modalità Zero Distrazioni, tabella simboli CAA e Modalità Calma automatica contro il sovraccarico sensoriale.
- **Pannello Famiglia e Tutore**: SOS con posizione, controlli orari bambini, limiti per singola app, profili di accessibilità e tele-assistenza sicura.

## Avvio in locale

1. Installa le dipendenze:
   ```bash
   npm install
   ```
2. Copia `.env.example` in `.env` e imposta la tua chiave privata **solo lato server**:
   ```env
   GEMINI_API_KEY=la_tua_chiave_privata
   ```
   *(Non inserire mai chiavi segrete nel repository GitHub o nel codice frontend.)*
3. Avvia il server di sviluppo:
   ```bash
   npm run dev
   ```
4. Per la build di produzione:
   ```bash
   npm run build
   ```

## Licenza

Distribuito gratuitamente con licenza **MIT** — vedi il file [LICENSE](LICENSE).  
Copyright © 2026 **Giunta Francesco Santo**.
