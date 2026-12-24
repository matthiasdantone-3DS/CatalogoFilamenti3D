# Catalogo Filamenti 3D

App web per scegliere il filamento giusto per la propria stampante 3D. È in italiano e funziona su telefono e computer.

Progetto di Matthias Dantone, Istituto Tecnico Buonarroti di Trento.

## Cosa contiene

- **Catalogo** con 12 materiali: PLA, PLA+, PETG, ABS, ASA, TPU 95A, Nylon (PA), PC, HIPS, PVA, PLA-CF, PA-CF.
- **Schede** con: a cosa serve, temperature (ugello, piano, ventola, camera), resistenza (calore, trazione, allungamento, UV, chimici, urti), quando sceglierlo, punti di forza, limiti e punteggi.
- **Ricerca** per nome o uso (per esempio “esterno”, “flessibile”, “ingranaggi”) e filtri per categoria.
- **Confronto rapido** tra 2 o 3 materiali, con il valore migliore di ogni riga evidenziato in verde.
- **Scelta guidata**: scegli cosa deve fare il pezzo e l'app propone i 3 filamenti più adatti.

## Struttura

```
index.html        pagina unica
css/style.css     stile responsive
js/data.js        dati dei materiali (valori tipici da schede tecniche pubbliche)
js/app.js         ricerca, filtri, confronto, scelta guidata
```

## Sicurezza

Il sito è statico: non ci sono account, non salva password e non contiene chiavi o segreti. Non invia dati a nessun server.

## Come aprirlo

Apri `index.html` nel browser, oppure visita il sito pubblicato con GitHub Pages.

## Nota sui dati

I valori sono tipici e indicativi (schede tecniche di produttori come Bambu Lab, Prusa e Polymaker, e tabelle di confronto pubbliche). Ogni produttore può variare: segui sempre la scheda del filamento che usi.
