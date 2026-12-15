/**
 * =========================================================================
 * GOOGLE APPS SCRIPT · BACKEND COMMENTI TECNICI + PRESENZE DINAMICA SPORT
 * =========================================================================
 * Questo script gratuito si collega al tuo Foglio Google per salvare e
 * sincronizzare in tempo reale:
 *  1) I commenti tecnici degli allenatori (scheda "Commenti")
 *  2) Il registro presenze allenamenti multi-coach (scheda "Presenze")
 *  3) I target settimanali e coach per gruppo (scheda "ImpostazioniPresenze")
 *  4) I PIN personali dei coach (scheda "CoachPin")
 *  5) I tempi obiettivo per atleta e vasca 25m/50m (scheda "Obiettivi")
 *  6) La bacheca trofei: premi coach + storico permanente (scheda "Trofei")
 *
 * COME AGGIORNARE LO SCRIPT ESISTENTE (60 secondi - stesso URL!):
 * 1. Apri il tuo Foglio Google "Dinamica Sport - Commenti Coach" su Google Drive.
 * 2. Menu in alto: Estensioni -> Apps Script.
 * 3. Seleziona tutto, cancella e incolla l'intero contenuto di questo file.
 * 4. Clicca Salva (icona dischetto).
 * 5. In alto a destra: Distribuisci -> Gestisci distribuzioni.
 * 6. Clicca l'icona matita (Modifica) sulla distribuzione attiva.
 * 7. Alla voce "Versione" scegli "Nuova versione", poi clicca "Distribuisci".
 *    (L'URL /exec rimane identico! Le schede "Presenze" e "ImpostazioniPresenze"
 *     vengono create in automatico al primo utilizzo.)
 * =========================================================================
 */

function setupSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Commenti') || ss.getActiveSheet();
  sheet.setName('Commenti');

  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'Id',
      'AtletaId',
      'Atleta',
      'Data',
      'Gara',
      'Commento',
      'Allenatore',
      'DataAggiornamento'
    ]);
    sheet.getRange(1, 1, 1, 8).setFontWeight('bold').setBackground('#e0f2fe');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function setupAttendanceSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var attSheet = ss.getSheetByName('Presenze');
  if (!attSheet) {
    attSheet = ss.insertSheet('Presenze');
  }
  if (attSheet.getLastRow() === 0) {
    attSheet.appendRow([
      'Chiave',
      'Data',
      'AtletaId',
      'Atleta',
      'Categoria',
      'Allenatore',
      'DataAggiornamento'
    ]);
    attSheet.getRange(1, 1, 1, 7).setFontWeight('bold').setBackground('#dcfce7');
    attSheet.setFrozenRows(1);
  }

  var cfgSheet = ss.getSheetByName('ImpostazioniPresenze');
  if (!cfgSheet) {
    cfgSheet = ss.insertSheet('ImpostazioniPresenze');
  }
  if (cfgSheet.getLastRow() === 0) {
    cfgSheet.appendRow([
      'Categoria',
      'MaxSettimana',
      'AllenatoreGruppo',
      'DataAggiornamento'
    ]);
    cfgSheet.getRange(1, 1, 1, 4).setFontWeight('bold').setBackground('#e0f2fe');
    cfgSheet.setFrozenRows(1);
  }

  return { attSheet: attSheet, cfgSheet: cfgSheet };
}

function setupCoachesSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('CoachPin');
  if (!sheet) {
    sheet = ss.insertSheet('CoachPin');
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'CoachId',
      'Nome',
      'NomeEsteso',
      'Ruolo',
      'PinHash',
      'DataAggiornamento'
    ]);
    sheet.getRange(1, 1, 1, 6).setFontWeight('bold').setBackground('#fef3c7');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function setupGoalsSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Obiettivi');
  if (!sheet) {
    sheet = ss.insertSheet('Obiettivi');
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'Id',
      'AtletaId',
      'Atleta',
      'Gara',
      'Vasca',
      'TempoObiettivo',
      'TempoCs',
      'ValidoDal',
      'Note',
      'Allenatore',
      'DataAggiornamento'
    ]);
    sheet.getRange(1, 1, 1, 11).setFontWeight('bold').setBackground('#dcfce7');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function normalizeGoalKey_(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function buildGoalsPayload_() {
  var sheet = setupGoalsSheet();
  var rows = sheet.getDataRange().getValues();
  var goals = [];
  for (var i = 1; i < rows.length; i++) {
    var r = rows[i];
    var id = String(r[0] || '').trim();
    var athleteId = String(r[1] || '').trim();
    var athleteName = String(r[2] || '').trim();
    var eventName = String(r[3] || '').trim();
    var pool = String(r[4] || '25m').trim();
    var targetFormatted = String(r[5] || '').trim();
    var targetCs = parseInt(r[6], 10);
    if (!eventName || isNaN(targetCs) || targetCs <= 0) continue;
    goals.push({
      id: id || ('g_' + i),
      athleteId: athleteId,
      athleteName: athleteName,
      event: eventName,
      pool: pool === '50m' ? '50m' : '25m',
      targetFormatted: targetFormatted,
      targetCs: targetCs,
      validFrom: formatSheetIsoDate_(r[7]),
      note: String(r[8] || '').trim(),
      author: String(r[9] || 'Coach').trim(),
      updatedAt: String(r[10] || '').trim()
    });
  }
  return { goals: goals };
}

function saveGoal_(sheet, goal) {
  if (!goal) return { success: false, message: 'Dati obiettivo mancanti' };
  var id = String(goal.id || '').trim();
  var athleteId = String(goal.athleteId || '').trim();
  var athleteName = String(goal.athleteName || '').trim();
  var eventName = String(goal.event || '').trim();
  var pool = String(goal.pool || '25m').trim() === '50m' ? '50m' : '25m';
  var targetFormatted = String(goal.targetFormatted || '').trim();
  var targetCs = parseInt(goal.targetCs, 10);
  var validFrom = formatSheetIsoDate_(goal.validFrom || new Date());
  var note = String(goal.note || '').trim();
  var author = String(goal.author || 'Coach').trim();
  var updatedAt = String(goal.updatedAt || new Date().toISOString());

  if (!eventName || isNaN(targetCs) || targetCs <= 0) {
    return { success: false, message: 'Gara o tempo obiettivo non validi' };
  }

  var rows = sheet.getDataRange().getValues();
  var foundRow = -1;
  var normEv = normalizeGoalKey_(eventName);
  for (var i = 1; i < rows.length; i++) {
    var rId = String(rows[i][0] || '').trim();
    var rAid = String(rows[i][1] || '').trim();
    var rEv = normalizeGoalKey_(rows[i][3]);
    var rPool = String(rows[i][4] || '25m').trim() === '50m' ? '50m' : '25m';
    if (id && rId === id) {
      foundRow = i + 1;
      break;
    }
    if (athleteId && rAid === athleteId && rEv === normEv && rPool === pool) {
      foundRow = i + 1;
      if (!id) id = rId;
      break;
    }
  }

  if (!id) {
    id = 'g_' + Utilities.getUuid().slice(0, 10);
  }

  var vals = [
    id,
    athleteId,
    athleteName,
    eventName,
    pool,
    "'" + targetFormatted,
    targetCs,
    "'" + validFrom,
    note,
    author,
    updatedAt
  ];

  if (foundRow > 0) {
    sheet.getRange(foundRow, 1, 1, 11).setValues([vals]);
  } else {
    sheet.appendRow(vals);
  }
  return { success: true, action: 'saved', id: id, updatedAt: updatedAt };
}

function deleteGoal_(sheet, goal) {
  if (!goal) return { success: false, message: 'Dati obiettivo mancanti' };
  var id = String(goal.id || '').trim();
  var athleteId = String(goal.athleteId || '').trim();
  var normEv = normalizeGoalKey_(goal.event);
  var pool = String(goal.pool || '25m').trim() === '50m' ? '50m' : '25m';

  var rows = sheet.getDataRange().getValues();
  for (var i = rows.length - 1; i >= 1; i--) {
    var rId = String(rows[i][0] || '').trim();
    var rAid = String(rows[i][1] || '').trim();
    var rEv = normalizeGoalKey_(rows[i][3]);
    var rPool = String(rows[i][4] || '25m').trim() === '50m' ? '50m' : '25m';
    if ((id && rId === id) || (athleteId && rAid === athleteId && normEv && rEv === normEv && rPool === pool)) {
      sheet.deleteRow(i + 1);
      return { success: true, action: 'deleted', id: rId || id };
    }
  }
  return { success: true, action: 'deleted', id: id };
}

function setupTrophiesSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Trofei');
  if (!sheet) {
    sheet = ss.insertSheet('Trofei');
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'Id',
      'AtletaId',
      'Atleta',
      'Tipo',
      'ChiaveTrofeo',
      'Categoria',
      'Livello',
      'Icona',
      'Titolo',
      'Descrizione',
      'Dedica',
      'DataSblocco',
      'MetaJson',
      'Allenatore',
      'DataAggiornamento'
    ]);
    sheet.getRange(1, 1, 1, 15).setFontWeight('bold').setBackground('#fef3c7');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function buildTrophiesPayload_() {
  var sheet = setupTrophiesSheet();
  var rows = sheet.getDataRange().getValues();
  var trophies = [];
  for (var i = 1; i < rows.length; i++) {
    var r = rows[i];
    var id = String(r[0] || '').trim();
    var athleteId = String(r[1] || '').trim();
    var title = String(r[8] || '').trim();
    var kind = String(r[3] || 'coach').trim();
    if (!athleteId || (!title && kind === 'coach')) continue;
    var metaObj = null;
    var metaRaw = String(r[12] || '').trim();
    if (metaRaw) {
      try { metaObj = JSON.parse(metaRaw); } catch (_) { metaObj = null; }
    }
    trophies.push({
      id: id || ('tr_' + i),
      athleteId: athleteId,
      athleteName: String(r[2] || '').trim(),
      kind: kind,
      trophyKey: String(r[4] || '').trim(),
      category: String(r[5] || 'coach').trim(),
      tier: String(r[6] || 'special').trim(),
      icon: String(r[7] || 'star').trim(),
      title: title,
      description: String(r[9] || '').trim(),
      dedication: String(r[10] || '').trim(),
      unlockedAt: formatSheetIsoDate_(r[11]),
      meta: metaObj,
      author: String(r[13] || 'Coach').trim(),
      updatedAt: String(r[14] || '').trim()
    });
  }
  return { trophies: trophies };
}

function saveTrophy_(sheet, trophy) {
  if (!trophy || !trophy.athleteId) return { success: false, message: 'Dati trofeo mancanti' };
  var id = String(trophy.id || '').trim();
  var athleteId = String(trophy.athleteId || '').trim();
  var athleteName = String(trophy.athleteName || '').trim();
  var kind = String(trophy.kind || 'coach').trim();
  var trophyKey = String(trophy.trophyKey || '').trim();
  var category = String(trophy.category || 'coach').trim();
  var tier = String(trophy.tier || 'special').trim();
  var icon = String(trophy.icon || 'star').trim();
  var title = String(trophy.title || '').trim();
  var description = String(trophy.description || '').trim();
  var dedication = String(trophy.dedication || '').trim();
  var unlockedAt = formatSheetIsoDate_(trophy.unlockedAt || new Date());
  var metaStr = trophy.meta ? JSON.stringify(trophy.meta) : '';
  var author = String(trophy.author || 'Coach').trim();
  var updatedAt = String(trophy.updatedAt || new Date().toISOString());

  var rows = sheet.getDataRange().getValues();
  var foundRow = -1;
  for (var i = 1; i < rows.length; i++) {
    var rId = String(rows[i][0] || '').trim();
    var rAid = String(rows[i][1] || '').trim();
    var rKind = String(rows[i][3] || '').trim();
    var rKey = String(rows[i][4] || '').trim();
    if (id && rId === id) {
      foundRow = i + 1;
      break;
    }
    if (trophyKey && rAid === athleteId && rKind === kind && rKey === trophyKey) {
      foundRow = i + 1;
      if (!id) id = rId;
      break;
    }
  }

  if (!id) {
    id = 'tr_' + Utilities.getUuid().slice(0, 10);
  }

  var vals = [
    id,
    athleteId,
    athleteName,
    kind,
    trophyKey,
    category,
    tier,
    icon,
    title,
    description,
    dedication,
    "'" + unlockedAt,
    metaStr,
    author,
    updatedAt
  ];

  if (foundRow > 0) {
    sheet.getRange(foundRow, 1, 1, 15).setValues([vals]);
  } else {
    sheet.appendRow(vals);
  }
  return { success: true, action: 'saved', id: id, updatedAt: updatedAt };
}

function deleteTrophy_(sheet, trophy) {
  if (!trophy) return { success: false, message: 'Dati trofeo mancanti' };
  var id = String(trophy.id || '').trim();
  var athleteId = String(trophy.athleteId || '').trim();
  var trophyKey = String(trophy.trophyKey || '').trim();

  var rows = sheet.getDataRange().getValues();
  for (var i = rows.length - 1; i >= 1; i--) {
    var rId = String(rows[i][0] || '').trim();
    var rAid = String(rows[i][1] || '').trim();
    var rKey = String(rows[i][4] || '').trim();
    if ((id && rId === id) || (athleteId && trophyKey && rAid === athleteId && rKey === trophyKey)) {
      sheet.deleteRow(i + 1);
      return { success: true, action: 'deleted', id: rId || id };
    }
  }
  return { success: true, action: 'deleted', id: id };
}

function buildCoachesPayload_() {
  var sheet = setupCoachesSheet();
  var rows = sheet.getDataRange().getValues();
  var coaches = [];
  for (var i = 1; i < rows.length; i++) {
    var r = rows[i];
    var id = String(r[0] || '').trim().toLowerCase();
    var pinHash = String(r[4] || '').trim().toLowerCase();
    if (!id || !pinHash) continue;
    coaches.push({
      id: id,
      name: String(r[1] || '').trim(),
      displayName: String(r[2] || '').trim(),
      role: String(r[3] || 'coach').trim().toLowerCase(),
      pinHash: pinHash,
      updatedAt: String(r[5] || '').trim()
    });
  }
  return { coaches: coaches };
}

function saveCoachPin_(sheet, coach) {
  if (!coach || !coach.id || !coach.pinHash) return false;
  var id = String(coach.id).trim().toLowerCase();
  var name = String(coach.name || id).trim();
  var displayName = String(coach.displayName || ('Coach ' + name)).trim();
  var role = String(coach.role || 'coach').trim().toLowerCase();
  var pinHash = String(coach.pinHash).trim().toLowerCase();
  var updatedAt = String(coach.updatedAt || new Date().toISOString());

  var rows = sheet.getDataRange().getValues();
  var foundRow = -1;
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim().toLowerCase() === id) {
      foundRow = i + 1;
      break;
    }
  }
  var vals = [id, name, displayName, role, pinHash, updatedAt];
  if (foundRow > 0) {
    sheet.getRange(foundRow, 1, 1, 6).setValues([vals]);
  } else {
    sheet.appendRow(vals);
  }
  return true;
}

function formatSheetIsoDate_(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  var s = String(val || '').trim();
  if (s.charAt(0) === "'") {
    s = s.substring(1);
  }
  var m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : s;
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function buildAttendancePayload_() {
  var sheets = setupAttendanceSheets();
  var attRows = sheets.attSheet.getDataRange().getValues();
  var cfgRows = sheets.cfgSheet.getDataRange().getValues();

  var records = {};
  var latestUpdated = '';

  for (var i = 1; i < attRows.length; i++) {
    var r = attRows[i];
    var isoDate = formatSheetIsoDate_(r[1]);
    var athleteId = String(r[2] || '').trim();
    if (!isoDate || !athleteId) continue;

    var coach = String(r[5] || '').trim();
    var updatedAt = String(r[6] || '').trim();
    if (updatedAt && updatedAt > latestUpdated) {
      latestUpdated = updatedAt;
    }

    if (!records[isoDate]) {
      records[isoDate] = {};
    }
    records[isoDate][athleteId] = {
      coach: coach,
      updatedAt: updatedAt
    };
  }

  var weeklyMaxByCategory = {};
  var coachByCategory = {};

  for (var j = 1; j < cfgRows.length; j++) {
    var cr = cfgRows[j];
    var cat = String(cr[0] || '').trim();
    if (!cat) continue;
    var maxW = parseInt(cr[1], 10);
    if (!isNaN(maxW) && maxW >= 1 && maxW <= 7) {
      weeklyMaxByCategory[cat] = maxW;
    }
    var gCoach = String(cr[2] || '').trim();
    if (gCoach) {
      coachByCategory[cat] = gCoach;
    }
    var cUpd = String(cr[3] || '').trim();
    if (cUpd && cUpd > latestUpdated) {
      latestUpdated = cUpd;
    }
  }

  return {
    attendance: {
      version: 1,
      updatedAt: latestUpdated || new Date().toISOString(),
      settings: {
        weeklyMaxByCategory: weeklyMaxByCategory,
        coachByCategory: coachByCategory
      },
      records: records
    }
  };
}

function applyAttendanceItems_(attSheet, items) {
  if (!items || !items.length) return;

  var rows = attSheet.getDataRange().getValues();
  var rowIndexByKey = {};
  for (var i = 1; i < rows.length; i++) {
    var k = String(rows[i][0] || '').trim();
    if (!k) {
      var dFallback = formatSheetIsoDate_(rows[i][1]);
      var aFallback = String(rows[i][2] || '').trim();
      if (dFallback && aFallback) k = dFallback + '|' + aFallback;
    }
    if (k) {
      rowIndexByKey[k] = i + 1; // 1-based sheet row
    }
  }

  var rowsToDelete = [];
  var rowsToAppend = [];

  for (var m = 0; m < items.length; m++) {
    var item = items[m] || {};
    var isoDate = formatSheetIsoDate_(item.date);
    var athleteId = String(item.athleteId || '').trim();
    if (!isoDate || !athleteId) continue;

    var key = isoDate + '|' + athleteId;
    var present = Boolean(item.present);
    var athleteName = String(item.athleteName || '').trim();
    var category = String(item.category || '').trim();
    var coach = String(item.coach || '').trim();
    var updatedAt = String(item.updatedAt || new Date().toISOString());
    var existingRow = rowIndexByKey[key] || 0;

    if (present) {
      var rowVals = [key, "'" + isoDate, athleteId, athleteName, category, coach, updatedAt];
      if (existingRow > 0) {
        attSheet.getRange(existingRow, 1, 1, 7).setValues([rowVals]);
      } else {
        rowsToAppend.push(rowVals);
        rowIndexByKey[key] = -1; // evita duplicati nello stesso batch
      }
    } else if (existingRow > 0) {
      rowsToDelete.push(existingRow);
      delete rowIndexByKey[key];
    }
  }

  // Elimina dal basso verso l'alto per non sfalsare gli indici
  if (rowsToDelete.length > 0) {
    rowsToDelete.sort(function (a, b) { return b - a; });
    var prev = -1;
    for (var d = 0; d < rowsToDelete.length; d++) {
      if (rowsToDelete[d] !== prev) {
        attSheet.deleteRow(rowsToDelete[d]);
        prev = rowsToDelete[d];
      }
    }
  }

  if (rowsToAppend.length > 0) {
    var startRow = attSheet.getLastRow() + 1;
    attSheet.getRange(startRow, 1, rowsToAppend.length, 7).setValues(rowsToAppend);
  }
}

function saveAttendanceSettings_(cfgSheet, settings) {
  if (!settings || typeof settings !== 'object') return;
  var weeklyMax = settings.weeklyMaxByCategory || {};
  var coachByCat = settings.coachByCategory || {};
  var catsMap = {};
  var k;
  for (k in weeklyMax) {
    if (weeklyMax.hasOwnProperty(k)) catsMap[k] = true;
  }
  for (k in coachByCat) {
    if (coachByCat.hasOwnProperty(k)) catsMap[k] = true;
  }

  var cats = Object.keys(catsMap).sort();
  var nowIso = new Date().toISOString();

  if (cfgSheet.getLastRow() > 1) {
    cfgSheet.getRange(2, 1, cfgSheet.getLastRow() - 1, 4).clearContent();
  }

  var outRows = [];
  for (var i = 0; i < cats.length; i++) {
    var cat = cats[i];
    var maxW = parseInt(weeklyMax[cat], 10);
    if (isNaN(maxW) || maxW < 1 || maxW > 7) maxW = 4;
    var gCoach = String(coachByCat[cat] || '').trim();
    outRows.push([cat, maxW, gCoach, nowIso]);
  }

  if (outRows.length > 0) {
    cfgSheet.getRange(2, 1, outRows.length, 4).setValues(outRows);
  }
}

function doGet(e) {
  try {
    var reqType = (e && e.parameter && e.parameter.type)
      ? String(e.parameter.type).toLowerCase().trim()
      : 'comments';

    if (reqType === 'attendance') {
      return jsonOut_(buildAttendancePayload_());
    }

    if (reqType === 'coaches') {
      return jsonOut_(buildCoachesPayload_());
    }

    if (reqType === 'goals') {
      return jsonOut_(buildGoalsPayload_());
    }

    if (reqType === 'trophies') {
      return jsonOut_(buildTrophiesPayload_());
    }

    var sheet = setupSheet();
    var rows = sheet.getDataRange().getValues();

    if (rows.length <= 1) {
      return jsonOut_({ comments: [] });
    }

    var headers = rows[0].map(function (h) {
      return String(h).toLowerCase().trim();
    });

    var colId = headers.indexOf('id');
    var colAid = headers.indexOf('atletaid');
    var colName = headers.indexOf('atleta');
    var colDate = headers.indexOf('data');
    var colEvent = headers.indexOf('gara');
    var colText = headers.indexOf('commento');
    var colAuthor = headers.indexOf('allenatore');
    var colUpdated = headers.indexOf('dataaggiornamento');

    var comments = [];
    for (var i = 1; i < rows.length; i++) {
      var r = rows[i];
      var text = colText >= 0 ? String(r[colText]).trim() : '';
      if (!text) continue;

      var isoDate = colDate >= 0 ? formatSheetIsoDate_(r[colDate]) : '';

      comments.push({
        id: colId >= 0 ? String(r[colId]) : 'c_' + i,
        athleteId: colAid >= 0 ? String(r[colAid]) : '',
        athleteName: colName >= 0 ? String(r[colName]) : '',
        date: isoDate,
        event: colEvent >= 0 ? String(r[colEvent]) : '',
        text: text,
        author: colAuthor >= 0 ? String(r[colAuthor]) : 'Coach',
        updatedAt: colUpdated >= 0 ? String(r[colUpdated]) : new Date().toISOString()
      });
    }

    return jsonOut_({ comments: comments });
  } catch (err) {
    return jsonOut_({ error: err.toString() });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(15000);

  try {
    var payload = {};
    if (e && e.postData && e.postData.contents) {
      payload = JSON.parse(e.postData.contents);
    } else if (e && e.parameter) {
      payload = e.parameter;
    }

    if (String(payload.type || '').toLowerCase() === 'trophies') {
      var trophiesSheet = setupTrophiesSheet();
      var trAction = String(payload.action || 'save').toLowerCase();
      var trObj = payload.trophy || payload;
      if (trAction === 'delete') {
        return jsonOut_(deleteTrophy_(trophiesSheet, trObj));
      }
      if (trAction === 'batch' && Array.isArray(payload.trophies)) {
        for (var tIdx = 0; tIdx < payload.trophies.length; tIdx++) {
          saveTrophy_(trophiesSheet, payload.trophies[tIdx]);
        }
        return jsonOut_({ success: true, action: 'batch', count: payload.trophies.length });
      }
      return jsonOut_(saveTrophy_(trophiesSheet, trObj));
    }

    if (String(payload.type || '').toLowerCase() === 'goals') {
      var goalsSheet = setupGoalsSheet();
      var goalAction = String(payload.action || 'save').toLowerCase();
      var goalObj = payload.goal || payload;
      if (goalAction === 'delete') {
        return jsonOut_(deleteGoal_(goalsSheet, goalObj));
      }
      return jsonOut_(saveGoal_(goalsSheet, goalObj));
    }

    if (String(payload.type || '').toLowerCase() === 'coaches') {
      var coachSheet = setupCoachesSheet();
      var coachAction = String(payload.action || 'save_pin').toLowerCase();
      if (coachAction === 'save_pin') {
        var ok = saveCoachPin_(coachSheet, payload.coach || payload);
        return jsonOut_({
          success: ok,
          type: 'coaches',
          action: coachAction,
          updatedAt: new Date().toISOString()
        });
      }
      return jsonOut_({ success: false, message: 'Azione non valida' });
    }

    if (String(payload.type || '').toLowerCase() === 'attendance') {
      var sheets = setupAttendanceSheets();
      var attAction = String(payload.action || 'toggle').toLowerCase();

      if (attAction === 'toggle') {
        applyAttendanceItems_(sheets.attSheet, [payload.item || payload]);
      } else if (attAction === 'batch') {
        applyAttendanceItems_(sheets.attSheet, payload.items || []);
        if (payload.settings) {
          saveAttendanceSettings_(sheets.cfgSheet, payload.settings);
        }
      } else if (attAction === 'save_settings') {
        saveAttendanceSettings_(sheets.cfgSheet, payload.settings || {});
      }

      return jsonOut_({
        success: true,
        type: 'attendance',
        action: attAction,
        updatedAt: new Date().toISOString()
      });
    }

    var sheet = setupSheet();
    var action = payload.action || 'save';
    var c = payload.comment || payload;
    if (!c || (!c.text && action !== 'delete')) {
      return jsonOut_({ success: false, message: 'Dati mancanti' });
    }

    var id = String(c.id || '');
    var athleteId = String(c.athleteId || '');
    var athleteName = String(c.athleteName || '');
    var date = String(c.date || '');
    var event = String(c.event || '');
    var text = String(c.text || '');
    var author = String(c.author || 'Coach');
    var updatedAt = String(c.updatedAt || new Date().toISOString());

    var rows = sheet.getDataRange().getValues();
    var foundRowIdx = -1;

    for (var i = 1; i < rows.length; i++) {
      var rId = String(rows[i][0]);
      var rAid = String(rows[i][1]);
      var rDate = formatSheetIsoDate_(rows[i][3]);
      var rEvent = String(rows[i][4]);

      if (id && rId === id) {
        foundRowIdx = i + 1;
        break;
      }
      if (athleteId && rAid === athleteId && date && rDate === date && event && rEvent === event) {
        foundRowIdx = i + 1;
        break;
      }
    }

    if (action === 'delete') {
      if (foundRowIdx > 0) {
        sheet.deleteRow(foundRowIdx);
      }
      return jsonOut_({ success: true, action: 'deleted' });
    }

    if (foundRowIdx > 0) {
      sheet.getRange(foundRowIdx, 1, 1, 8).setValues([[
        id,
        athleteId,
        athleteName,
        date,
        event,
        text,
        author,
        updatedAt
      ]]);
    } else {
      sheet.appendRow([
        id,
        athleteId,
        athleteName,
        date,
        event,
        text,
        author,
        updatedAt
      ]);
    }

    return jsonOut_({ success: true, action: 'saved', id: id });
  } catch (err) {
    return jsonOut_({ success: false, error: err.toString() });
  } finally {
    lock.releaseLock();
  }
}
