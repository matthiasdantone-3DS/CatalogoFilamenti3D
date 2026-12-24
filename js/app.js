/* Catalogo Filamenti 3D – logica dell'app (nessun dato personale, nessuna chiave) */
(function () {
  'use strict';

  var MATERIALI = window.MATERIALI || [];
  var byId = {};
  MATERIALI.forEach(function (m) { byId[m.id] = m; });

  var CATEGORIE = ['Tutte', 'Base', 'Ingegneria', 'Flessibile', 'Supporto'];
  // Priorità usate dal form di scelta e dal calcolo del punteggio
  var PRIORITA_LIST = [
    { key: 'calore', label: 'Resistere al calore' },
    { key: 'resistenza', label: 'Resistere a urti e carichi' },
    { key: 'flessibilita', label: 'Essere flessibile (si piega)' },
    { key: 'esterno', label: 'Stare all’aperto (sole e pioggia)' },
    { key: 'rigidita', label: 'Essere molto rigido' },
    { key: 'facilita', label: 'Stampare facile' },
    { key: 'economicita', label: 'Costare poco' }
  ];

  var state = {
    query: '',
    categoria: 'Tutte',
    confronto: [],
    priorita: {},
    senzaCamera: false
  };

  // Riferimenti agli elementi della pagina
  var el = {
    ricerca: document.getElementById('ricerca'),
    pulisciRicerca: document.getElementById('pulisci-ricerca'),
    filtri: document.getElementById('filtri-categoria'),
    conteggio: document.getElementById('risultati-conteggio'),
    griglia: document.getElementById('griglia'),
    vuoto: document.getElementById('vuoto'),
    resetFiltri: document.getElementById('reset-filtri'),
    statMateriali: document.getElementById('stat-materiali'),
    tabella: document.getElementById('tabella-confronto'),
    svuotaConfronto: document.getElementById('svuota-confronto'),
    compareBar: document.getElementById('compare-bar'),
    compareChips: document.getElementById('compare-chips'),
    apriConfronto: document.getElementById('apri-confronto'),
    formScelta: document.getElementById('form-scelta'),
    priorita: document.getElementById('priorita'),
    senzaCamera: document.getElementById('senza-camera'),
    resetScelta: document.getElementById('reset-scelta'),
    risultatoScelta: document.getElementById('risultato-scelta'),
    dettaglio: document.getElementById('dettaglio'),
    dettaglioTitolo: document.getElementById('dettaglio-titolo'),
    dettaglioCategoria: document.getElementById('dettaglio-categoria'),
    dettaglioCorpo: document.getElementById('dettaglio-corpo'),
    chiudiDettaglio: document.getElementById('chiudi-dettaglio'),
    toast: document.getElementById('toast')
  };

  // --- Utilità ---
  function esc(value) {
    return String(value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function normalizza(text) {
    return String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function range(arr, sep) {
    return arr[0] + (sep || '–') + arr[1] + ' °C';
  }

  function eta(diff) {
    if (diff === 1) return 'Molto facile';
    if (diff === 2) return 'Facile';
    if (diff === 3) return 'Media';
    if (diff === 4) return 'Difficile';
    return 'Per esperti';
  }

  var toastTimer = null;
  function mostraToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.hidden = true; }, 2600);
  }

  // --- Ricerca e filtri ---
  function materialiFiltrati() {
    var q = normalizza(state.query.trim());
    return MATERIALI.filter(function (m) {
      if (state.categoria !== 'Tutte' && m.categoria !== state.categoria) return false;
      if (!q) return true;
      var testo = normalizza([
        m.nome, m.sigla, m.categoria, m.sottotitolo, m.descrizione,
        m.usi.join(' '), m.quando.join(' '), m.pro.join(' '), m.contro.join(' ')
      ].join(' '));
      var parole = q.split(/\s+/);
      return parole.every(function (p) { return testo.indexOf(p) !== -1; });
    });
  }

  function renderFiltri() {
    el.filtri.innerHTML = CATEGORIE.map(function (c) {
      var n = c === 'Tutte' ? MATERIALI.length : MATERIALI.filter(function (m) { return m.categoria === c; }).length;
      return '<button type="button" class="chip" data-cat="' + esc(c) + '" aria-pressed="' +
        (state.categoria === c) + '">' + esc(c) + ' <span class="muted">(' + n + ')</span></button>';
    }).join('');
  }

  function renderCatalogo() {
    var lista = materialiFiltrati();
    var inConfronto = {};
    state.confronto.forEach(function (id) { inConfronto[id] = true; });

    el.conteggio.textContent = lista.length === 1
      ? '1 materiale trovato'
      : lista.length + ' materiali trovati' + (state.query ? ' per “' + state.query.trim() + '”' : '');

    el.griglia.innerHTML = lista.map(function (m) {
      var attivo = !!inConfronto[m.id];
      return '' +
        '<article class="card" data-id="' + esc(m.id) + '">' +
          '<button type="button" class="card-open" data-apri="' + esc(m.id) + '" aria-label="Apri la scheda di ' + esc(m.nome) + '">' +
            '<div class="card-top">' +
              '<span class="mat-dot" style="background:' + esc(m.colore) + '">' + esc(m.sigla) + '</span>' +
              '<span class="cat-tag">' + esc(m.categoria) + '</span>' +
            '</div>' +
            '<h3>' + esc(m.nome) + '</h3>' +
            '<p class="card-sub">' + esc(m.sottotitolo) + '</p>' +
            '<p class="card-desc">' + esc(m.descrizione) + '</p>' +
            '<div class="spec-row">' +
              '<div class="spec"><span>Ugello</span><strong>' + esc(range(m.ugello)) + '</strong></div>' +
              '<div class="spec"><span>Piano</span><strong>' + esc(range(m.piano)) + '</strong></div>' +
              '<div class="spec"><span>Calore max</span><strong>' + esc(m.hdt) + '</strong></div>' +
              '<div class="spec"><span>Difficoltà</span><strong>' + esc(eta(m.difficolta)) + '</strong></div>' +
            '</div>' +
            '<div class="card-tags">' +
              '<span class="tag">Camera: ' + esc(m.camera) + '</span>' +
              '<span class="tag">' + esc(m.costo) + '</span>' +
            '</div>' +
          '</button>' +
          '<div class="card-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm" data-apri="' + esc(m.id) + '">Scheda</button>' +
            '<button type="button" class="btn btn-ghost btn-sm btn-compare" data-confronta="' + esc(m.id) + '" aria-pressed="' + attivo + '">' +
              (attivo ? 'Nel confronto ✓' : 'Confronta') +
            '</button>' +
          '</div>' +
        '</article>';
    }).join('');

    el.vuoto.hidden = lista.length !== 0;
  }

  // --- Confronto ---
  function toggleConfronto(id) {
    if (!byId[id]) return;
    var i = state.confronto.indexOf(id);
    if (i !== -1) {
      state.confronto.splice(i, 1);
    } else {
      if (state.confronto.length >= 3) {
        var rimosso = state.confronto.shift();
        mostraToast('Puoi confrontare al massimo 3 filamenti: ho tolto ' + byId[rimosso].nome + '.');
      }
      state.confronto.push(id);
    }
    renderConfronto();
    renderCatalogo();
  }

  function renderConfronto() {
    var ids = state.confronto;

    // Barra in basso
    if (ids.length === 0) {
      el.compareBar.hidden = true;
      document.body.classList.remove('has-compare');
    } else {
      el.compareBar.hidden = false;
      document.body.classList.add('has-compare');
      el.compareChips.innerHTML = ids.map(function (id) {
        var m = byId[id];
        return '<span class="compare-chip">' + esc(m.nome) +
          '<button type="button" data-rimuovi="' + esc(id) + '" aria-label="Togli ' + esc(m.nome) + ' dal confronto">×</button></span>';
      }).join('');
      el.apriConfronto.disabled = ids.length < 2;
      el.apriConfronto.textContent = ids.length < 2 ? 'Scegline almeno 2' : 'Confronta (' + ids.length + ')';
    }

    el.svuotaConfronto.hidden = ids.length === 0;

    // Tabella
    if (ids.length === 0) {
      el.tabella.innerHTML = '<div class="compare-empty"><strong>Nessun materiale selezionato.</strong><br>' +
        'Apri il catalogo e premi “Confronta” su 2 o 3 schede: qui comparirà la tabella di confronto.</div>';
      return;
    }

    var mats = ids.map(function (id) { return byId[id]; });

    function riga(titolo, fn, bestFn) {
      var valori = mats.map(fn);
      var best = -1;
      if (bestFn) {
        var punteggi = mats.map(bestFn);
        var max = Math.max.apply(null, punteggi);
        if (max > 0) best = punteggi.indexOf(max);
      }
      return '<tr><th scope="row">' + esc(titolo) + '</th>' + valori.map(function (v, i) {
        return '<td' + (i === best ? ' class="best"' : '') + '>' + esc(v) + '</td>';
      }).join('') + '</tr>';
    }

    function pallini(n) {
      var pieni = '●'.repeat(n);
      var vuoti = '○'.repeat(5 - n);
      return pieni + vuoti + ' ' + n + '/5';
    }

    var html = '<table class="compare-table"><thead><tr><th scope="col">Caratteristica</th>' +
      mats.map(function (m) {
        return '<th scope="col"><span class="col-head"><span class="mat-dot" style="background:' + esc(m.colore) + ';width:26px;height:26px;font-size:.68rem">' +
          esc(m.sigla) + '</span>' + esc(m.nome) + '</span></th>';
      }).join('') + '</tr></thead><tbody>' +
      riga('Categoria', function (m) { return m.categoria; }) +
      riga('Temperatura ugello', function (m) { return range(m.ugello); }) +
      riga('Temperatura piano', function (m) { return range(m.piano); }) +
      riga('Ventola pezzo', function (m) { return m.ventola; }) +
      riga('Camera chiusa', function (m) { return m.camera; }) +
      riga('Velocità', function (m) { return m.velocita; }) +
      riga('Resistenza al calore', function (m) { return m.hdt; }, function (m) { return m.punteggi.calore; }) +
      riga('Resistenza a urti e carichi', function (m) { return m.punteggi.resistenza + '/5 – ' + m.urti; }, function (m) { return m.punteggi.resistenza; }) +
      riga('Flessibilità', function (m) { return pallini(m.punteggi.flessibilita); }, function (m) { return m.punteggi.flessibilita; }) +
      riga('Resistenza all’aperto (UV)', function (m) { return m.uv; }, function (m) { return m.punteggi.esterno; }) +
      riga('Rigidità', function (m) { return pallini(m.punteggi.rigidita); }, function (m) { return m.punteggi.rigidita; }) +
      riga('Facilità di stampa', function (m) { return eta(m.difficolta); }, function (m) { return m.punteggi.facilita; }) +
      riga('Prezzo indicativo', function (m) { return m.costo; }, function (m) { return m.punteggi.economicita; }) +
      riga('Ugello consigliato', function (m) { return m.ugelloTipo; }) +
      riga('Essiccazione', function (m) { return m.essiccazione; }) +
      '</tbody></table>';

    if (mats.length === 1) {
      html += '<p class="result-count" style="margin-top:.8rem">Hai scelto un solo materiale: aggiungine almeno un altro per vedere le differenze evidenziate in verde.</p>';
    } else {
      html += '<p class="result-count" style="margin-top:.8rem">In verde il valore migliore della riga. Valori tipici: controlla sempre la scheda tecnica del produttore.</p>';
    }
    el.tabella.innerHTML = html;
  }

  // --- Dettaglio (scheda materiale) ---
  function apriDettaglio(id) {
    var m = byId[id];
    if (!m) return;

    el.dettaglioTitolo.textContent = m.nome;
    el.dettaglioCategoria.textContent = m.categoria + ' · ' + m.sottotitolo;

    var bars = PRIORITA_LIST.map(function (p) {
      var v = m.punteggi[p.key] || 0;
      return '<div class="bar-row"><span>' + esc(p.label.split(' (')[0].replace('Essere ', '').replace('Resistere a ', '').replace('Resistere al ', '')) + '</span>' +
        '<div class="bar"><i style="width:' + (v * 20) + '%"></i></div>' +
        '<span class="bar-val">' + v + '/5</span></div>';
    }).join('');

    var nelConfronto = state.confronto.indexOf(m.id) !== -1;

    el.dettaglioCorpo.innerHTML = '' +
      '<p class="modal-lead">' + esc(m.descrizione) + '</p>' +

      '<div class="modal-grid">' +
        '<div class="modal-block">' +
          '<h3>Temperature e stampa</h3>' +
          '<div class="temp-grid">' +
            '<div class="temp-cell"><span>Ugello</span><strong>' + esc(range(m.ugello)) + '</strong></div>' +
            '<div class="temp-cell"><span>Piano</span><strong>' + esc(range(m.piano)) + '</strong></div>' +
            '<div class="temp-cell"><span>Ventola</span><strong>' + esc(m.ventola) + '</strong></div>' +
            '<div class="temp-cell"><span>Camera</span><strong>' + esc(m.camera) + '</strong></div>' +
            '<div class="temp-cell"><span>Velocità</span><strong>' + esc(m.velocita) + '</strong></div>' +
            '<div class="temp-cell"><span>Ugello</span><strong>' + esc(m.ugelloTipo) + '</strong></div>' +
          '</div>' +
          '<p style="font-size:.84rem;margin:.7rem 0 0"><strong>Essiccazione:</strong> ' + esc(m.essiccazione) + '</p>' +
        '</div>' +
        '<div class="modal-block">' +
          '<h3>Resistenza e comportamento</h3>' +
          '<div class="temp-grid">' +
            '<div class="temp-cell"><span>Calore max (HDT)</span><strong>' + esc(m.hdt) + '</strong></div>' +
            '<div class="temp-cell"><span>Carico di rottura</span><strong>' + esc(m.trazione) + '</strong></div>' +
            '<div class="temp-cell"><span>Allungamento</span><strong>' + esc(m.allungamento) + '</strong></div>' +
            '<div class="temp-cell"><span>Prezzo</span><strong>' + esc(m.costo) + '</strong></div>' +
          '</div>' +
          '<p style="font-size:.84rem;margin:.7rem 0 0"><strong>Sole/UV:</strong> ' + esc(m.uv) + '<br>' +
          '<strong>Chimici:</strong> ' + esc(m.chimica) + '<br><strong>Urti:</strong> ' + esc(m.urti) + '</p>' +
        '</div>' +
      '</div>' +

      '<div class="modal-grid">' +
        '<div class="modal-block">' +
          '<h3>A cosa serve</h3>' +
          '<ul>' + m.usi.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul>' +
        '</div>' +
        '<div class="modal-block">' +
          '<h3>Quando sceglierlo</h3>' +
          '<ul>' + m.quando.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul>' +
        '</div>' +
      '</div>' +

      '<div class="modal-grid">' +
        '<div class="modal-block">' +
          '<h3>Punti di forza</h3>' +
          '<ul class="pro-list">' + m.pro.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul>' +
        '</div>' +
        '<div class="modal-block">' +
          '<h3>Limiti</h3>' +
          '<ul class="con-list">' + m.contro.map(function (u) { return '<li>' + esc(u) + '</li>'; }).join('') + '</ul>' +
        '</div>' +
      '</div>' +

      '<div class="modal-block" style="margin-top:1rem">' +
        '<h3>Punteggio rapido</h3>' +
        '<div class="bars">' + bars + '</div>' +
      '</div>' +

      '<div class="modal-actions">' +
        '<button type="button" class="btn btn-primary" data-confronta="' + esc(m.id) + '">' +
          (nelConfronto ? 'Togli dal confronto' : 'Aggiungi al confronto') + '</button>' +
        '<button type="button" class="btn btn-ghost" data-chiudi="1">Chiudi</button>' +
      '</div>';

    if (typeof el.dettaglio.showModal === 'function') {
      if (!el.dettaglio.open) el.dettaglio.showModal();
    } else {
      el.dettaglio.setAttribute('open', '');
    }
    el.dettaglioCorpo.scrollTop = 0;
  }

  function chiudiDettaglio() {
    if (typeof el.dettaglio.close === 'function' && el.dettaglio.open) {
      el.dettaglio.close();
    } else {
      el.dettaglio.removeAttribute('open');
    }
  }

  // --- Scelta guidata ---
  function renderPriorita() {
    el.priorita.innerHTML = PRIORITA_LIST.map(function (p) {
      return '<label class="choice"><input type="checkbox" name="priorita" value="' + esc(p.key) + '"' +
        (state.priorita[p.key] ? ' checked' : '') + '><span>' + esc(p.label) + '</span></label>';
    }).join('');
  }

  function calcolaScelta() {
    var scelte = PRIORITA_LIST.filter(function (p) { return state.priorita[p.key]; });
    var box = el.risultatoScelta;

    if (scelte.length === 0) {
      box.innerHTML = '<div class="result-hint"><strong>Scegli almeno una priorità</strong> e premi “Trova i filamenti adatti”.<br>' +
        'In alternativa, apri il catalogo e guarda le schede una per una.</div>';
      return;
    }

    var risultati = MATERIALI.map(function (m) {
      var punteggio = 0;
      scelte.forEach(function (p) { punteggio += m.punteggi[p.key] || 0; });
      var penalita = 0;
      if (state.senzaCamera && m.camera.indexOf('Necessaria') === 0) penalita = 4;
      return { m: m, punteggio: punteggio - penalita, grezzo: punteggio };
    }).filter(function (r) { return r.punteggio > 0; });

    risultati.sort(function (a, b) {
      if (b.punteggio !== a.punteggio) return b.punteggio - a.punteggio;
      return a.m.difficolta - b.m.difficolta;
    });

    var top = risultati.slice(0, 3);
    var maxPossibile = scelte.length * 5;

    if (top.length === 0) {
      box.innerHTML = '<div class="result-hint">Con questi requisiti nessun materiale va bene. Prova a togliere qualche priorità o la spunta sulla camera chiusa.</div>';
      return;
    }

    box.innerHTML = top.map(function (r, index) {
      var m = r.m;
      var pct = Math.max(5, Math.round((r.punteggio / maxPossibile) * 100));
      var medaglia = index === 0 ? 'Scelta migliore' : index === 1 ? 'Buona alternativa' : 'Terza opzione';
      var motivi = scelte.map(function (p) {
        var v = m.punteggi[p.key];
        var cls = v >= 4 ? 'buono' : v === 3 ? 'ok' : 'scarso';
        var giudizio = v >= 4 ? 'ottimo' : v === 3 ? 'buono' : 'scarso';
        return '<span class="reason ' + cls + '">' + esc(p.label) + ': ' + giudizio + '</span>';
      }).join('');
      var avviso = (state.senzaCamera && m.camera.indexOf('Necessaria') === 0)
        ? '<p class="rec-temps" style="color:var(--warn)"><strong>Attenzione:</strong> richiede la camera chiusa.</p>' : '';
      return '<div class="rec">' +
        '<div class="rec-head"><h3>' + esc(m.nome) + '</h3><span class="rec-badge">' + medaglia + ' · ' + pct + '%</span></div>' +
        '<p class="rec-temps">Ugello ' + esc(range(m.ugello)) + ' · Piano ' + esc(range(m.piano)) + ' · Camera: ' + esc(m.camera) + '</p>' +
        '<p class="rec-temps">' + esc(m.sottotitolo) + ' — ' + esc(m.quando[0]) + '.</p>' +
        '<div class="rec-reasons">' + motivi + '</div>' + avviso +
        '<div class="rec-actions">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-apri="' + esc(m.id) + '">Apri scheda</button>' +
          '<button type="button" class="btn btn-ghost btn-sm btn-compare" data-confronta="' + esc(m.id) + '">' +
            (state.confronto.indexOf(m.id) !== -1 ? 'Nel confronto ✓' : 'Confronta') + '</button>' +
        '</div>' +
      '</div>';
    }).join('') + '<p class="result-count" style="margin:.2rem 0 0">Punteggio calcolato sulle priorità scelte. I valori sono tipici: verifica sempre la scheda del produttore.</p>';
  }

  // --- Eventi ---
  el.ricerca.addEventListener('input', function () {
    state.query = el.ricerca.value;
    el.pulisciRicerca.hidden = state.query.length === 0;
    renderCatalogo();
  });

  el.pulisciRicerca.addEventListener('click', function () {
    el.ricerca.value = '';
    state.query = '';
    el.pulisciRicerca.hidden = true;
    renderCatalogo();
    el.ricerca.focus();
  });

  el.filtri.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-cat]');
    if (!btn) return;
    state.categoria = btn.getAttribute('data-cat');
    renderFiltri();
    renderCatalogo();
  });

  el.resetFiltri.addEventListener('click', function () {
    state.query = '';
    state.categoria = 'Tutte';
    el.ricerca.value = '';
    el.pulisciRicerca.hidden = true;
    renderFiltri();
    renderCatalogo();
  });

  document.addEventListener('click', function (e) {
    var apri = e.target.closest('[data-apri]');
    if (apri) {
      apriDettaglio(apri.getAttribute('data-apri'));
      return;
    }
    var conf = e.target.closest('[data-confronta]');
    if (conf) {
      var id = conf.getAttribute('data-confronta');
      toggleConfronto(id);
      if (el.dettaglio.open) apriDettaglio(id);
      return;
    }
    var rimuovi = e.target.closest('[data-rimuovi]');
    if (rimuovi) {
      toggleConfronto(rimuovi.getAttribute('data-rimuovi'));
      return;
    }
    if (e.target.closest('[data-chiudi]')) chiudiDettaglio();
  });

  el.svuotaConfronto.addEventListener('click', function () {
    state.confronto = [];
    renderConfronto();
    renderCatalogo();
    if (el.dettaglio.open) el.dettaglio.close();
  });

  el.apriConfronto.addEventListener('click', function () {
    if (state.confronto.length < 2) return;
    document.getElementById('confronto').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  el.chiudiDettaglio.addEventListener('click', chiudiDettaglio);
  el.dettaglio.addEventListener('click', function (e) {
    if (e.target === el.dettaglio) chiudiDettaglio(); // clic sullo sfondo
  });

  el.priorita.addEventListener('change', function (e) {
    if (e.target && e.target.name === 'priorita') {
      state.priorita[e.target.value] = e.target.checked;
      if (!e.target.checked) delete state.priorita[e.target.value];
    }
  });

  el.senzaCamera.addEventListener('change', function () {
    state.senzaCamera = el.senzaCamera.checked;
  });

  el.formScelta.addEventListener('submit', function (e) {
    e.preventDefault();
    state.priorita = {};
    Array.prototype.forEach.call(el.priorita.querySelectorAll('input[name="priorita"]'), function (inp) {
      if (inp.checked) state.priorita[inp.value] = true;
    });
    state.senzaCamera = el.senzaCamera.checked;
    calcolaScelta();
    el.risultatoScelta.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  el.resetScelta.addEventListener('click', function () {
    state.priorita = {};
    state.senzaCamera = false;
    el.senzaCamera.checked = false;
    renderPriorita();
    calcolaScelta();
  });

  // --- Avvio ---
  el.statMateriali.textContent = MATERIALI.length;
  renderFiltri();
  renderPriorita();
  renderCatalogo();
  renderConfronto();
  calcolaScelta();
})();
