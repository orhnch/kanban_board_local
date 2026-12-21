'use strict';

/* =====================================================================
   Yerel Kanban — arayüz
   Veriler sunucuda (data/board.json) tutulur. Bu dosya arayüzü çizer,
   değişiklikleri state.data üzerinde yapar ve kısa bir gecikmeyle
   sunucuya kaydeder.
   ===================================================================== */

// ================================================================ Sabitler
const LS_BOARD = 'kanban.boardId';
const LS_THEME = 'kanban.theme';
const LS_LANG = 'kanban.lang';
const SAVE_DELAY_MS = 400;
const RETRY_DELAY_MS = 3000;

// ================================================================ Dil
// Arayüzdeki bütün metinler burada. Yeni bir metin eklerken iki dile de ekleyin.
const LANGS = ['tr', 'en'];
const plural = (n, one, many) => (n === 1 ? one : many);
const cardsEn = (n) => `${n} ${plural(n, 'card', 'cards')}`;

const I18N = {
  tr: {
    // Sabit metinler (index.html)
    selectBoard: 'Pano seç',
    boardActions: 'Pano işlemleri',
    searchPlaceholder: 'Kartlarda ara  ( / )',
    searchCards: 'Kartlarda ara',
    filterPriority: 'Önceliğe göre filtrele',
    allPriorities: 'Tüm öncelikler',
    noPriority: 'Önceliksiz',
    filterDue: 'Bitiş tarihine göre filtrele',
    allDates: 'Tüm tarihler',
    overdue: 'Gecikmiş',
    today: 'Bugün',
    tomorrow: 'Yarın',
    yesterday: 'Dün',
    next7Days: '7 gün içinde',
    noDueDate: 'Tarihsiz',
    filterLabel: 'Etikete göre filtrele',
    allLabels: 'Tüm etiketler',
    clearFilters: 'Filtreleri temizle',
    archive: 'Arşiv',
    toggleTheme: 'Temayı değiştir',
    toLight: 'Açık temaya geç',
    toDark: 'Koyu temaya geç',
    changeLanguage: 'Dili değiştir',
    langTitle: 'Dil: Türkçe · Switch to English',
    boardRegion: 'Kanban panosu',
    cardTitle: 'Kart başlığı',
    close: 'Kapat',
    closeEsc: 'Kapat (Esc)',
    titleRequired: 'Kart başlığı boş olamaz.',
    description: 'Açıklama',
    descriptionPlaceholder: 'Ayrıntılar, notlar, bağlantılar…',
    checklist: 'Kontrol listesi',
    addItemPlaceholder: '+ Madde ekle (Enter)',
    newChecklistItem: 'Yeni kontrol listesi maddesi',
    column: 'Sütun',
    priority: 'Öncelik',
    dueDate: 'Bitiş tarihi',
    labels: 'Etiketler',
    addLabel: 'Etiket ekle',
    archiveCard: 'Arşivle',
    delete: 'Sil',
    saveHint: 'Ctrl + Enter ile kaydedilir',
    cancel: 'İptal',
    save: 'Kaydet',
    emptyArchive: 'Arşivi boşalt',
    searchArchivePlaceholder: 'Arşivde ara…',
    searchArchive: 'Arşivde ara',
    dismiss: 'Vazgeç',
    ok: 'Tamam',
    'prio.urgent': 'Acil',
    'prio.high': 'Yüksek',
    'prio.medium': 'Orta',
    'prio.low': 'Düşük',
    'prio.none': 'Yok',

    // İlk açılışta oluşturulan pano ve bozuk kayıtlar için yedek adlar
    'default.board': 'İşlerim',
    'default.todo': 'Yapılacaklar',
    'default.doing': 'Devam Ediyor',
    'default.done': 'Tamamlandı',
    'fallback.board': 'Pano',
    'fallback.column': 'Sütun',

    // Bitiş tarihi
    dueOn: (d) => `Bitiş: ${d}`,
    dueOverdue: (d, n) => `Bitiş: ${d} · ${n} gün gecikti`,
    dueToday: (d) => `Bitiş: bugün (${d})`,
    dueLeft: (d, n) => `Bitiş: ${d} · ${n} gün kaldı`,

    // Kayıt
    staleData: 'Veriler başka bir sekmede değişmiş. Güncel hâli yüklendi; son değişikliğiniz uygulanmadı.',
    saved: 'Kaydedildi',
    lastSaved: (s) => `Son kayıt: ${s}`,
    saving: 'Kaydediliyor…',
    saveFailed: '⚠ Kaydedilemedi',
    saveFailedTitle: 'Sunucuya ulaşılamıyor. Kanban penceresi kapanmış olabilir. Değişiklikler birkaç saniyede bir yeniden denenecek.',
    fatalTitle: 'Sunucuya bağlanılamadı',
    fatalText: 'Uygulamayı proje klasöründeki Kanban.bat dosyasıyla başlatın, ardından bu sayfayı yenileyin.',
    retry: 'Yeniden dene',
    undo: 'Geri al',

    // Pano ve sütunlar
    statCards: (n) => `${n} kart`,
    statOverdue: (n) => `${n} gecikmiş`,
    statDone: (n) => `${n} tamamlandı`,
    showOverdue: 'Gecikmiş kartları göster',
    addColumn: 'Sütun ekle',
    renameHint: (name) => `${name} (yeniden adlandırmak için çift tıklayın)`,
    columnActions: 'Sütun işlemleri',
    columnActionsFor: (name) => `${name} sütun işlemleri`,
    countTitle: (n, limit, over) => `${n} kart${limit ? ` · limit ${limit}` : ''}${over ? ' (limit aşıldı)' : ''}`,
    dragColumn: 'Sütunu taşımak için sürükleyin',
    doneColumn: 'Tamamlanan işler sütunu',
    noMatches: 'Filtreye uyan kart yok',
    addCard: 'Kart ekle',
    untitled: 'Başlıksız kart',
    hasDescription: 'Açıklaması var',
    cardArchived: 'Kart arşivlendi',
    cardDeleted: 'Kart silindi',
    newColumn: 'Yeni sütun',
    columnName: 'Sütun adı',
    columnNameExample: 'Örn. Beklemede',
    add: 'Ekle',
    renameColumn: 'Sütunu yeniden adlandır',
    wipTitle: 'Kart limiti (WIP)',
    wipMessage: 'Bu sütunda aynı anda en fazla kaç kart bulunsun? Limit aşılınca sütun kırmızıyla işaretlenir. Limiti kaldırmak için boş bırakın.',
    wipLabel: 'En fazla kart',
    nowDoneColumn: (name) => `“${name}” artık tamamlanan işler sütunu: buradaki kartlar gecikmiş sayılmaz ve tamamlanma tarihi kaydedilir.`,
    nowRegularColumn: (name) => `“${name}” artık normal bir sütun.`,
    sortedByPriority: 'Sütun önceliğe göre sıralandı',
    sortedByDue: 'Sütun bitiş tarihine göre sıralandı',
    cardsArchived: (n) => `${n} kart arşivlendi`,
    deleteColumnTitle: 'Sütun silinsin mi?',
    deleteColumnMessage: (name, n) => `“${name}” sütunu silinecek. İçindeki ${n} kart arşive taşınacak.`,
    deleteColumn: 'Sütunu sil',
    columnDeleted: (name) => `“${name}” sütunu silindi`,
    rename: 'Yeniden adlandır',
    wipCurrent: (n) => `Kart limiti: ${n}`,
    wipSet: 'Kart limiti (WIP) koy',
    sortByPriority: 'Önceliğe göre sırala',
    sortByDue: 'Bitiş tarihine göre sırala',
    moveLeft: 'Sola taşı',
    moveRight: 'Sağa taşı',
    archiveAll: 'Tüm kartları arşivle',
    newBoard: 'Yeni pano',
    boardName: 'Pano adı',
    boardNameExample: 'Örn. Ev işleri',
    create: 'Oluştur',
    renameBoard: 'Panoyu yeniden adlandır',
    lastBoard: 'Son pano silinemez. Önce yeni bir pano oluşturun.',
    deleteBoardTitle: 'Pano silinsin mi?',
    deleteBoardMessage: (name, n) => `“${name}” panosu, arşivi dahil ${n} kartıyla birlikte silinecek.`,
    deleteBoard: 'Panoyu sil',
    boardDeleted: (name) => `“${name}” panosu silindi`,
    backupFileName: (d) => `kanban-yedek-${d}.json`,
    importNotJson: 'Dosya okunamadı: geçerli bir JSON dosyası değil.',
    importNotBackup: 'Bu dosya bir Kanban yedeğine benzemiyor.',
    importTitle: 'Yedekten geri yüklensin mi?',
    importMessage: (n) => `Şu anki tüm panolar, dosyadaki ${n} panoyla değiştirilecek.`,
    restore: 'Geri yükle',
    importDone: 'Yedek geri yüklendi',
    downloadBackup: 'Yedeği indir (JSON)',
    restoreBackup: 'Yedekten geri yükle…',

    // Kart penceresi
    newCard: 'Yeni kart',
    cardDetails: 'Kart ayrıntısı',
    cardGone: 'Bu kart başka bir pencerede silinmiş ya da arşivlenmiş; değişiklikler kaydedilemedi.',
    discardNewTitle: 'Kart eklenmeden kapatılsın mı?',
    discardEditTitle: 'Değişiklikler kaydedilmeden kapatılsın mı?',
    discardNewMessage: 'Girdiğiniz bilgiler kaybolacak.',
    discardEditMessage: 'Bu kartta yaptığınız değişiklikler kaybolacak.',
    discard: 'Kaydetmeden kapat',
    removeLabel: 'Etiketi kaldır',
    removeLabelNamed: (name) => `${name} etiketini kaldır`,
    markDone: 'Tamamlandı olarak işaretle',
    itemText: 'Madde metni',
    deleteItem: 'Maddeyi sil',
    created: (s) => `Oluşturuldu: ${s}`,
    updated: (s) => `Güncellendi: ${s}`,
    completed: (s) => `Tamamlandı: ${s}`,

    // Arşiv
    archiveOf: (name) => `Arşiv · ${name}`,
    archiveNoMatches: 'Aramaya uyan kart yok.',
    archiveEmpty: 'Arşiv boş. Bitmiş işleri panodan kaldırmak için kartı ya da bütün sütunu arşivleyebilirsiniz.',
    archivedFrom: (name, s) => (name ? `${name} sütunundan · ${s}` : `Bilinmeyen bir sütundan · ${s}`),
    deletePermanently: 'Kalıcı olarak sil',
    restoreNeedsColumn: 'Kartı geri yüklemek için önce bir sütun ekleyin.',
    restoredTo: (name) => `Kart “${name}” sütununa geri yüklendi.`,
    deleteArchivedTitle: 'Kart kalıcı olarak silinsin mi?',
    deleteArchivedMessage: (title) => `“${title}” silinecek. Bu işlem geri alınamaz.`,
    emptyArchiveTitle: 'Arşiv boşaltılsın mı?',
    emptyArchiveMessage: (n) => `Arşivdeki ${n} kart kalıcı olarak silinecek. Bu işlem geri alınamaz.`,
  },

  en: {
    selectBoard: 'Select board',
    boardActions: 'Board actions',
    searchPlaceholder: 'Search cards  ( / )',
    searchCards: 'Search cards',
    filterPriority: 'Filter by priority',
    allPriorities: 'All priorities',
    noPriority: 'No priority',
    filterDue: 'Filter by due date',
    allDates: 'All dates',
    overdue: 'Overdue',
    today: 'Today',
    tomorrow: 'Tomorrow',
    yesterday: 'Yesterday',
    next7Days: 'Next 7 days',
    noDueDate: 'No due date',
    filterLabel: 'Filter by label',
    allLabels: 'All labels',
    clearFilters: 'Clear filters',
    archive: 'Archive',
    toggleTheme: 'Toggle theme',
    toLight: 'Switch to light theme',
    toDark: 'Switch to dark theme',
    changeLanguage: 'Change language',
    langTitle: "Language: English · Türkçe'ye geç",
    boardRegion: 'Kanban board',
    cardTitle: 'Card title',
    close: 'Close',
    closeEsc: 'Close (Esc)',
    titleRequired: 'The card title cannot be empty.',
    description: 'Description',
    descriptionPlaceholder: 'Details, notes, links…',
    checklist: 'Checklist',
    addItemPlaceholder: '+ Add item (Enter)',
    newChecklistItem: 'New checklist item',
    column: 'Column',
    priority: 'Priority',
    dueDate: 'Due date',
    labels: 'Labels',
    addLabel: 'Add label',
    archiveCard: 'Archive',
    delete: 'Delete',
    saveHint: 'Ctrl + Enter to save',
    cancel: 'Cancel',
    save: 'Save',
    emptyArchive: 'Empty archive',
    searchArchivePlaceholder: 'Search archive…',
    searchArchive: 'Search archive',
    dismiss: 'Cancel',
    ok: 'OK',
    'prio.urgent': 'Urgent',
    'prio.high': 'High',
    'prio.medium': 'Medium',
    'prio.low': 'Low',
    'prio.none': 'None',

    'default.board': 'My Work',
    'default.todo': 'To Do',
    'default.doing': 'In Progress',
    'default.done': 'Done',
    'fallback.board': 'Board',
    'fallback.column': 'Column',

    dueOn: (d) => `Due ${d}`,
    dueOverdue: (d, n) => `Due ${d} · ${n} ${plural(n, 'day', 'days')} overdue`,
    dueToday: (d) => `Due today (${d})`,
    dueLeft: (d, n) => `Due ${d} · ${n} ${plural(n, 'day', 'days')} left`,

    staleData: 'The data was changed in another tab. The latest version has been loaded and your last change was not applied.',
    saved: 'Saved',
    lastSaved: (s) => `Last saved: ${s}`,
    saving: 'Saving…',
    saveFailed: '⚠ Not saved',
    saveFailedTitle: 'The server cannot be reached. The Kanban window may have been closed. Saving will be retried every few seconds.',
    fatalTitle: 'Could not connect to the server',
    fatalText: 'Start the app with Kanban.bat in the project folder, then reload this page.',
    retry: 'Try again',
    undo: 'Undo',

    statCards: (n) => cardsEn(n),
    statOverdue: (n) => `${n} overdue`,
    statDone: (n) => `${n} done`,
    showOverdue: 'Show overdue cards',
    addColumn: 'Add column',
    renameHint: (name) => `${name} (double-click to rename)`,
    columnActions: 'Column actions',
    columnActionsFor: (name) => `${name} column actions`,
    countTitle: (n, limit, over) => `${cardsEn(n)}${limit ? ` · limit ${limit}` : ''}${over ? ' (over the limit)' : ''}`,
    dragColumn: 'Drag to move the column',
    doneColumn: 'Done column',
    noMatches: 'No cards match the filters',
    addCard: 'Add card',
    untitled: 'Untitled card',
    hasDescription: 'Has a description',
    cardArchived: 'Card archived',
    cardDeleted: 'Card deleted',
    newColumn: 'New column',
    columnName: 'Column name',
    columnNameExample: 'e.g. On Hold',
    add: 'Add',
    renameColumn: 'Rename column',
    wipTitle: 'Card limit (WIP)',
    wipMessage: 'How many cards can this column hold at once? The column turns red when the limit is exceeded. Leave empty to remove the limit.',
    wipLabel: 'Maximum cards',
    nowDoneColumn: (name) => `“${name}” is now a done column: its cards never count as overdue, and their completion date is recorded.`,
    nowRegularColumn: (name) => `“${name}” is now a regular column.`,
    sortedByPriority: 'Column sorted by priority',
    sortedByDue: 'Column sorted by due date',
    cardsArchived: (n) => `${cardsEn(n)} archived`,
    deleteColumnTitle: 'Delete this column?',
    deleteColumnMessage: (name, n) => `The “${name}” column will be deleted. Its ${cardsEn(n)} will be moved to the archive.`,
    deleteColumn: 'Delete column',
    columnDeleted: (name) => `Column “${name}” deleted`,
    rename: 'Rename',
    wipCurrent: (n) => `Card limit: ${n}`,
    wipSet: 'Set card limit (WIP)',
    sortByPriority: 'Sort by priority',
    sortByDue: 'Sort by due date',
    moveLeft: 'Move left',
    moveRight: 'Move right',
    archiveAll: 'Archive all cards',
    newBoard: 'New board',
    boardName: 'Board name',
    boardNameExample: 'e.g. Home',
    create: 'Create',
    renameBoard: 'Rename board',
    lastBoard: 'The last board cannot be deleted. Create a new board first.',
    deleteBoardTitle: 'Delete this board?',
    deleteBoardMessage: (name, n) => `The “${name}” board will be deleted together with its ${cardsEn(n)}, archived ones included.`,
    deleteBoard: 'Delete board',
    boardDeleted: (name) => `Board “${name}” deleted`,
    backupFileName: (d) => `kanban-backup-${d}.json`,
    importNotJson: 'Could not read the file: it is not a valid JSON file.',
    importNotBackup: 'This file does not look like a Kanban backup.',
    importTitle: 'Restore from backup?',
    importMessage: (n) => `All current boards will be replaced with the ${n} ${plural(n, 'board', 'boards')} in the file.`,
    restore: 'Restore',
    importDone: 'Backup restored',
    downloadBackup: 'Download backup (JSON)',
    restoreBackup: 'Restore from backup…',

    newCard: 'New card',
    cardDetails: 'Card details',
    cardGone: 'This card was deleted or archived in another window, so your changes could not be saved.',
    discardNewTitle: 'Close without adding the card?',
    discardEditTitle: 'Close without saving your changes?',
    discardNewMessage: 'What you entered will be lost.',
    discardEditMessage: 'Your changes to this card will be lost.',
    discard: 'Close without saving',
    removeLabel: 'Remove label',
    removeLabelNamed: (name) => `Remove label ${name}`,
    markDone: 'Mark as done',
    itemText: 'Item text',
    deleteItem: 'Delete item',
    created: (s) => `Created: ${s}`,
    updated: (s) => `Updated: ${s}`,
    completed: (s) => `Completed: ${s}`,

    archiveOf: (name) => `Archive · ${name}`,
    archiveNoMatches: 'No cards match your search.',
    archiveEmpty: 'The archive is empty. Archive a card or a whole column to clear finished work off the board.',
    archivedFrom: (name, s) => (name ? `From “${name}” · ${s}` : `From an unknown column · ${s}`),
    deletePermanently: 'Delete permanently',
    restoreNeedsColumn: 'Add a column first, then restore the card.',
    restoredTo: (name) => `Card restored to “${name}”.`,
    deleteArchivedTitle: 'Delete this card permanently?',
    deleteArchivedMessage: (title) => `“${title}” will be deleted. This cannot be undone.`,
    emptyArchiveTitle: 'Empty the archive?',
    emptyArchiveMessage: (n) => `${n} archived ${plural(n, 'card', 'cards')} will be permanently deleted. This cannot be undone.`,
  },
};

/** Kayıtlı tercih yoksa tarayıcının (masaüstünde Windows'un) diline göre seçer. */
function detectLang() {
  const saved = readLocal(LS_LANG);
  if (LANGS.includes(saved)) return saved;
  const preferred = navigator.languages?.[0] || navigator.language || '';
  return preferred.toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

function localeFor(language) {
  if (language === 'tr') return 'tr-TR';
  const nav = navigator.language || '';
  return nav.toLowerCase().startsWith('en') ? nav : 'en-US';
}

let lang = detectLang();
let LOCALE = localeFor(lang);

/** Çeviri: metin ya da metni üreten işlev; işleve verilen değerler args ile gelir. */
function t(key, ...args) {
  const value = I18N[lang][key] ?? I18N.tr[key] ?? key;
  return typeof value === 'function' ? value(...args) : value;
}

const PRIORITY_RANK = { urgent: 0, high: 1, medium: 2, low: 3, '': 4 };
const priorityLabel = (id) => (id ? t(`prio.${id}`) : '');

const LABEL_HUES = [212, 152, 32, 276, 352, 186, 96, 318, 246, 12];

const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  dots: '<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  checklist: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1.2"/><path d="M5 9v9.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.5A1.5 1.5 0 0 0 8.5 21h7a1.5 1.5 0 0 0 1.5-1.5L18 7M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z"/>',
  edit: '<path d="M4 20h4L19 9a2.1 2.1 0 0 0-4-4L4 16v4zM13.5 6.5l4 4"/>',
  left: '<path d="m14.5 18-6-6 6-6"/>',
  right: '<path d="m9.5 18 6-6-6-6"/>',
  limit: '<path d="M4 19a8 8 0 1 1 16 0"/><path d="m12 15 4-5"/>',
  sortPriority: '<path d="M4 6h10M4 12h7M4 18h4M17 5v14m0 0-3-3m3 3 3-3"/>',
  download: '<path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M4.5 20h15"/>',
  upload: '<path d="M12 20V9m0 0-4.5 4.5M12 9l4.5 4.5M4.5 4h15"/>',
  restore: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>',
  done: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>',
  board: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9.2 4.5v15M14.8 4.5v15"/>',
};

// ================================================================ Durum
const state = {
  data: null,
  rev: 0,
  savedAt: null,
  boardId: readLocal(LS_BOARD),
  filters: { text: '', priority: '', due: '', label: '' },
};

const ui = {
  scrollToEndColumnId: null,
  menuAnchor: null,
  skipMenuFor: null,
  saveKind: null,
};

const saver = { timer: null, inFlight: false, dirty: false, failing: false };

/** Sürüklenen öğe: { type: 'card' | 'column', id, el, placeholder } */
let drag = null;

// ================================================================ Yardımcılar
const $ = (selector, root = document) => root.querySelector(selector);

/** Küçük DOM oluşturucu. Kullanıcı metni her zaman metin düğümü olarak eklenir. */
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
    else if (key === 'value') el.value = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

function icon(name, extraClass = '') {
  const span = document.createElement('span');
  span.className = `icon ${extraClass}`.trim();
  span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  return span;
}

function uid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function readLocal(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function writeLocal(key, value) {
  try { localStorage.setItem(key, value); } catch { /* yoksay */ }
}

const lower = (s) => String(s).toLocaleLowerCase(LOCALE);
const nowIso = () => new Date().toISOString();
const pad = (n) => String(n).padStart(2, '0');
const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function todayStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return toDateStr(d);
}
function parseDateStr(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
const daysBetween = (a, b) => Math.round((parseDateStr(b) - parseDateStr(a)) / 86400000);

let fmtShort, fmtShortYear, fmtLong, fmtStamp;
function buildFormatters() {
  fmtShort = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' });
  fmtShortYear = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' });
  fmtLong = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
  fmtStamp = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' });
}
buildFormatters();

const formatStamp = (iso) => (iso ? fmtStamp.format(new Date(iso)) : '—');

function dueText(due) {
  if (due === todayStr()) return t('today');
  if (due === todayStr(1)) return t('tomorrow');
  if (due === todayStr(-1)) return t('yesterday');
  const d = parseDateStr(due);
  return (d.getFullYear() === new Date().getFullYear() ? fmtShort : fmtShortYear).format(d);
}

/** Kartın bitiş tarihine göre durumu: overdue | today | soon | later | done | '' */
function dueState(card, column) {
  if (!card.due) return '';
  if (column?.done) return 'done';
  const today = todayStr();
  if (card.due < today) return 'overdue';
  if (card.due === today) return 'today';
  if (card.due <= todayStr(2)) return 'soon';
  return 'later';
}

function dueTitle(due, ds) {
  const full = fmtLong.format(parseDateStr(due));
  if (ds === 'done') return t('dueOn', full);
  const diff = daysBetween(todayStr(), due);
  if (diff < 0) return t('dueOverdue', full, -diff);
  if (diff === 0) return t('dueToday', full);
  return t('dueLeft', full, diff);
}

function labelHue(name) {
  let hash = 0;
  // Dil değişince etiket renkleri değişmesin diye küçük harfe hep aynı kurala göre çevrilir.
  for (const ch of String(name).toLocaleLowerCase('tr')) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return LABEL_HUES[hash % LABEL_HUES.length];
}
const labelChip = (name, ...extra) => h('span', { class: 'label', style: `--h:${labelHue(name)}` }, name, extra);

function autosize(textarea) {
  textarea.style.height = 'auto';
  textarea.style.height = `${textarea.scrollHeight + 2}px`;
}

// ================================================================ Veri modeli
function makeColumn(name, done = false) {
  return { id: uid(), name, wipLimit: null, done, cards: [] };
}

function makeBoard(name) {
  return {
    id: uid(),
    name,
    createdAt: nowIso(),
    columns: [makeColumn(t('default.todo')), makeColumn(t('default.doing')), makeColumn(t('default.done'), true)],
    archive: [],
  };
}

function makeCard(title, column) {
  const now = nowIso();
  return {
    id: uid(),
    title,
    description: '',
    priority: '',
    due: '',
    labels: [],
    checklist: [],
    createdAt: now,
    updatedAt: now,
    completedAt: column.done ? now : null,
  };
}

/** Eksik alanları tamamlar; eski ya da elle düzenlenmiş dosyalarda arayüzün bozulmaması için. */
function normalizeData(data) {
  data.boards = Array.isArray(data.boards) ? data.boards.filter((b) => b && typeof b === 'object') : [];
  for (const board of data.boards) {
    board.id ||= uid();
    board.name = String(board.name || t('fallback.board'));
    board.columns = Array.isArray(board.columns) ? board.columns.filter((c) => c && typeof c === 'object') : [];
    board.archive = Array.isArray(board.archive) ? board.archive.filter((c) => c && typeof c === 'object') : [];
    for (const col of board.columns) {
      col.id ||= uid();
      col.name = String(col.name || t('fallback.column'));
      col.wipLimit = Number.isInteger(col.wipLimit) && col.wipLimit > 0 ? col.wipLimit : null;
      col.done = Boolean(col.done);
      col.cards = Array.isArray(col.cards) ? col.cards.filter((c) => c && typeof c === 'object') : [];
      col.cards.forEach(normalizeCard);
    }
    board.archive.forEach(normalizeCard);
  }
  if (!data.boards.length) data.boards.push(makeBoard(t('default.board')));
  return data;
}

function normalizeCard(card) {
  card.id ||= uid();
  card.title = String(card.title ?? '');
  card.description = String(card.description ?? '');
  card.priority = card.priority in PRIORITY_RANK ? card.priority : '';
  card.due = /^\d{4}-\d{2}-\d{2}$/.test(card.due || '') ? card.due : '';
  card.labels = Array.isArray(card.labels) ? card.labels.map(String).filter(Boolean) : [];
  card.checklist = Array.isArray(card.checklist)
    ? card.checklist
        .filter((i) => i && typeof i === 'object')
        .map((i) => ({ id: i.id || uid(), text: String(i.text ?? ''), done: Boolean(i.done) }))
    : [];
  card.createdAt ||= nowIso();
  card.updatedAt ||= card.createdAt;
  card.completedAt ||= null;
}

function currentBoard() {
  const boards = state.data.boards;
  let board = boards.find((b) => b.id === state.boardId);
  if (!board) {
    board = boards[0];
    state.boardId = board.id;
  }
  return board;
}

const findColumn = (columnId, board = currentBoard()) => board.columns.find((c) => c.id === columnId);

function findCard(cardId, board = currentBoard()) {
  for (const column of board.columns) {
    const index = column.cards.findIndex((c) => c.id === cardId);
    if (index >= 0) return { column, index, card: column.cards[index] };
  }
  return null;
}

/** Panodaki tüm etiketler (büyük/küçük harf farkı gözetmeden tekilleştirilmiş). */
function allLabels(board = currentBoard()) {
  const map = new Map();
  for (const col of board.columns) for (const card of col.cards) for (const l of card.labels) map.set(lower(l), l);
  return [...map.values()].sort((a, b) => a.localeCompare(b, LOCALE));
}

function setCompletion(card, column) {
  if (column.done) card.completedAt ||= nowIso();
  else card.completedAt = null;
}

// ================================================================ Kayıt
function commit() {
  scheduleSave();
  render();
}

function scheduleSave(delay = SAVE_DELAY_MS) {
  saver.dirty = true;
  if (!saver.failing) setSaveStatus('saving');
  clearTimeout(saver.timer);
  saver.timer = setTimeout(flushSave, delay);
}

async function flushSave() {
  if (saver.inFlight || !saver.dirty) return;
  saver.inFlight = true;
  saver.dirty = false;
  let nextDelay = 0;
  try {
    const res = await fetch('/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rev: state.rev, data: state.data }),
      keepalive: true,
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 409) {
      // Başka bir sekme ya da pencere daha önce kaydetmiş: güncel veriyi al.
      saver.dirty = false;
      applyServerState(body);
      toast(t('staleData'));
    } else if (!res.ok) {
      throw new Error(body.error || `HTTP ${res.status}`);
    } else {
      state.rev = body.rev;
      state.savedAt = body.savedAt;
    }
    saver.failing = false;
  } catch (err) {
    console.error('Kayıt başarısız:', err);
    saver.dirty = true;
    saver.failing = true;
    nextDelay = RETRY_DELAY_MS;
  } finally {
    saver.inFlight = false;
    if (saver.dirty) {
      clearTimeout(saver.timer);
      saver.timer = setTimeout(flushSave, nextDelay || 50);
    }
    setSaveStatus(saver.failing ? 'error' : saver.dirty ? 'saving' : 'saved');
  }
}

/*
 * Masaüstü uygulaması kapanırken açık kart penceresine bakar: kaydedilmemiş bir
 * şey varsa kullanıcıya sorar, cevaba göre taslağı kaydeder ya da bırakır.
 */
window.kanbanUnsavedCard = () => (isDraftDirty() ? editor.mode : '');
window.kanbanLang = () => lang;
window.kanbanSaveCard = () => saveCardDialog();
window.kanbanDiscardCard = () => {
  closeCardDialog();
  return true;
};

/**
 * Masaüstü uygulaması pencereyi kapatmadan hemen önce bunu çağırır. Bekleyen
 * değişikliği eşzamanlı (sayfa kapanmadan bitecek şekilde) kaydeder.
 */
window.kanbanFlushSync = function kanbanFlushSync() {
  if (!state.data || (!saver.dirty && !saver.inFlight)) return 'bekleyen değişiklik yok';
  clearTimeout(saver.timer);
  const send = (rev) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', '/api/state', false);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.send(JSON.stringify({ rev, data: state.data }));
    return xhr;
  };
  try {
    let xhr = send(state.rev);
    // Yarıda kalan normal kayıt araya girdiyse güncel sürümle bir kez daha dene.
    if (xhr.status === 409) xhr = send(JSON.parse(xhr.responseText).rev);
    if (xhr.status === 200) {
      state.rev = JSON.parse(xhr.responseText).rev;
      saver.dirty = false;
      return 'kaydedildi';
    }
    return `kaydedilemedi (HTTP ${xhr.status})`;
  } catch (err) {
    console.error('Kapanışta kayıt başarısız:', err);
    return `kaydedilemedi (${err})`;
  }
};

function setSaveStatus(kind) {
  ui.saveKind = kind;
  const el = $('#saveStatus');
  el.className = `save-status ${kind}`;
  if (kind === 'saved') {
    el.replaceChildren(icon('check'), t('saved'));
    el.title = t('lastSaved', formatStamp(state.savedAt));
  } else if (kind === 'saving') {
    el.replaceChildren(t('saving'));
    el.title = '';
  } else {
    el.replaceChildren(t('saveFailed'));
    el.title = t('saveFailedTitle');
  }
}

function applyServerState(snapshot) {
  state.data = normalizeData(snapshot.data);
  state.rev = snapshot.rev;
  state.savedAt = snapshot.savedAt;
  render();
  // Açık kart penceresindeki taslağa dokunma; yalnızca sütun listesini güncelle.
  if (editor.draft) fillColumnOptions();
  if ($('#archiveDialog').open) renderArchive();
}

async function loadInitial() {
  try {
    const res = await fetch('/api/state', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    applyServerState(await res.json());
    if (localizeUntouchedDefaults()) render();
    setSaveStatus(saver.dirty ? 'saving' : 'saved');
  } catch (err) {
    console.error(err);
    showFatal();
  }
}

/** Sekmeye geri dönüldüğünde başka bir sekmenin yaptığı değişiklikleri alır. */
async function refreshFromServer() {
  if (!state.data || saver.dirty || saver.inFlight || drag) return;
  try {
    const res = await fetch('/api/state', { cache: 'no-store' });
    if (!res.ok) return;
    const snapshot = await res.json();
    if (snapshot.rev !== state.rev && !saver.dirty && !saver.inFlight) applyServerState(snapshot);
  } catch { /* sunucu kapalıysa sessizce geç */ }
}

function showFatal() {
  $('#board').replaceChildren(
    h('div', { class: 'fatal' },
      h('h2', {}, t('fatalTitle')),
      h('p', {}, t('fatalText')),
      h('button', { type: 'button', class: 'btn primary', onclick: () => location.reload() }, t('retry')),
    ),
  );
}

/** Değişikliği uygular ve "Geri al" seçeneği olan bir bildirim gösterir. */
function withUndo(message, mutate) {
  const snapshot = structuredClone(state.data);
  const boardId = state.boardId;
  mutate();
  commit();
  toast(message, {
    actionLabel: t('undo'),
    onAction: () => {
      state.data = snapshot;
      state.boardId = boardId;
      writeLocal(LS_BOARD, boardId);
      commit();
    },
  });
}

// ================================================================ Çizim
function render() {
  if (!state.data) return;
  renderHeader();
  renderBoard();
}

function anyFilter() {
  const f = state.filters;
  return Boolean(f.text || f.priority || f.due || f.label);
}

function renderHeader() {
  const board = currentBoard();
  document.title = `${board.name} · Kanban`;

  const select = $('#boardSelect');
  select.replaceChildren(...state.data.boards.map((b) => h('option', { value: b.id }, b.name)));
  select.value = board.id;

  let total = 0;
  let overdue = 0;
  let done = 0;
  for (const col of board.columns) {
    for (const card of col.cards) {
      total += 1;
      if (col.done) done += 1;
      else if (dueState(card, col) === 'overdue') overdue += 1;
    }
  }
  $('#boardStats').replaceChildren(...[
    h('span', {}, t('statCards', total)),
    overdue
      ? h('button', { type: 'button', class: 'stat-overdue', title: t('showOverdue'), onclick: () => setFilter('due', 'overdue') }, t('statOverdue', overdue))
      : null,
    done ? h('span', {}, t('statDone', done)) : null,
  ].filter(Boolean));

  const labels = allLabels(board);
  if (state.filters.label && !labels.includes(state.filters.label)) state.filters.label = '';
  const labelFilter = $('#labelFilter');
  labelFilter.replaceChildren(h('option', { value: '' }, t('allLabels')), ...labels.map((l) => h('option', { value: l }, l)));
  labelFilter.value = state.filters.label;
  labelFilter.hidden = labels.length === 0;

  const search = $('#search');
  if (search.value !== state.filters.text) search.value = state.filters.text;
  $('#priorityFilter').value = state.filters.priority;
  $('#dueFilter').value = state.filters.due;
  search.classList.toggle('active', Boolean(state.filters.text));
  $('#priorityFilter').classList.toggle('active', Boolean(state.filters.priority));
  $('#dueFilter').classList.toggle('active', Boolean(state.filters.due));
  labelFilter.classList.toggle('active', Boolean(state.filters.label));
  $('#clearFilters').hidden = !anyFilter();

  $('#archiveCount').textContent = board.archive.length || '';
}

function renderBoard() {
  const board = currentBoard();
  const boardEl = $('#board');

  // Yeniden çizimde kaydırma konumlarını ve odağı koru.
  const scrollLeft = boardEl.scrollLeft;
  const scrollTops = {};
  for (const colEl of boardEl.querySelectorAll('.column')) {
    scrollTops[colEl.dataset.id] = colEl.querySelector('.col-body')?.scrollTop ?? 0;
  }
  const active = document.activeElement;
  const focusedCardId = active?.classList?.contains('card') ? active.dataset.id : null;

  const nodes = board.columns.map((col) => renderColumn(col));
  nodes.push(h('button', { type: 'button', class: 'add-column', onclick: addColumn }, icon('plus'), t('addColumn')));
  boardEl.replaceChildren(...nodes);

  boardEl.scrollLeft = scrollLeft;
  for (const colEl of boardEl.querySelectorAll('.column')) {
    const body = colEl.querySelector('.col-body');
    body.scrollTop = colEl.dataset.id === ui.scrollToEndColumnId ? body.scrollHeight : scrollTops[colEl.dataset.id] ?? 0;
  }
  ui.scrollToEndColumnId = null;

  if (focusedCardId) boardEl.querySelector(`.card[data-id="${CSS.escape(focusedCardId)}"]`)?.focus();
}

function renderColumn(col) {
  const visible = col.cards.filter((card) => matchesFilters(card, col));
  const count = col.cards.length;
  const over = col.wipLimit != null && count > col.wipLimit;
  const atLimit = col.wipLimit != null && count === col.wipLimit;

  const title = h('h2', { class: 'col-title', title: t('renameHint', col.name) }, col.name);
  title.addEventListener('dblclick', () => startInlineRename(title, col.id));

  const menuBtn = h('button', {
    type: 'button',
    class: 'icon-btn',
    title: t('columnActions'),
    'aria-label': t('columnActionsFor', col.name),
    'aria-haspopup': 'menu',
  }, icon('dots'));
  menuBtn.addEventListener('click', () => openColumnMenu(menuBtn, col.id));

  const countTitle = t('countTitle', count, col.wipLimit, over);

  const header = h('header', { class: 'col-header', draggable: 'true', title: t('dragColumn') },
    col.done ? h('span', { class: 'col-done-icon', title: t('doneColumn') }, icon('done')) : null,
    title,
    h('span', { class: `count-pill col-count${over ? ' over' : atLimit ? ' at-limit' : ''}`, title: countTitle },
      col.wipLimit ? `${count}/${col.wipLimit}` : String(count)),
    menuBtn,
  );

  const body = h('div', { class: 'col-body' }, visible.map((card) => renderCard(card, col)));
  if (!visible.length && count) body.append(h('div', { class: 'col-empty' }, t('noMatches')));

  const footer = h('footer', { class: 'col-footer' },
    h('button', { type: 'button', class: 'add-card-btn', onclick: () => openNewCard(col.id) }, icon('plus'), t('addCard')),
  );

  return h('section', {
    class: `column${over ? ' over-limit' : ''}${col.done ? ' is-done' : ''}`,
    dataset: { id: col.id },
    'aria-label': col.name,
  }, header, body, footer);
}

function renderCard(card, col) {
  const el = h('article', {
    class: `card${card.priority ? ` prio-${card.priority}` : ''}`,
    draggable: 'true',
    tabindex: '0',
    dataset: { id: card.id },
  });
  el.addEventListener('click', () => openCard(card.id));
  el.addEventListener('keydown', (e) => onCardKeydown(e, card.id));

  if (card.labels.length) el.append(h('div', { class: 'card-labels' }, card.labels.map((l) => labelChip(l))));
  el.append(h('div', { class: 'card-title' }, card.title || t('untitled')));

  const meta = [];
  if (card.priority) {
    meta.push(h('span', { class: `badge prio-${card.priority}`, title: t('priority') }, h('span', { class: 'prio-dot' }), priorityLabel(card.priority)));
  }
  if (card.due) {
    const ds = dueState(card, col);
    meta.push(h('span', { class: `badge due ${ds}`, title: dueTitle(card.due, ds) }, icon('calendar'), dueText(card.due)));
  }
  if (card.checklist.length) {
    const doneCount = card.checklist.filter((i) => i.done).length;
    const complete = doneCount === card.checklist.length;
    meta.push(h('span', { class: `badge${complete ? ' complete' : ''}`, title: t('checklist') }, icon('checklist'), `${doneCount}/${card.checklist.length}`));
  }
  if (card.description.trim()) meta.push(h('span', { class: 'badge', title: t('hasDescription') }, icon('text')));
  if (meta.length) el.append(h('div', { class: 'card-meta' }, meta));
  return el;
}

function matchesFilters(card, col) {
  const f = state.filters;
  if (f.text) {
    const haystack = lower([card.title, card.description, ...card.labels, ...card.checklist.map((i) => i.text)].join('\n'));
    const words = lower(f.text).split(/\s+/).filter(Boolean);
    if (!words.every((w) => haystack.includes(w))) return false;
  }
  if (f.priority) {
    if (f.priority === 'none' ? card.priority : card.priority !== f.priority) return false;
  }
  if (f.label && !card.labels.includes(f.label)) return false;
  if (f.due) {
    const today = todayStr();
    if (f.due === 'none' && card.due) return false;
    if (f.due === 'overdue' && !(card.due && card.due < today && !col.done)) return false;
    if (f.due === 'today' && card.due !== today) return false;
    if (f.due === 'week' && !(card.due && card.due >= today && card.due <= todayStr(7))) return false;
  }
  return true;
}

function setFilter(key, value) {
  state.filters[key] = value;
  render();
}

// ================================================================ Kart işlemleri
function moveCard(cardId, toColumnId, beforeCardId) {
  const board = currentBoard();
  const from = findCard(cardId, board);
  const to = findColumn(toColumnId, board);
  if (!from || !to) return;
  from.column.cards.splice(from.index, 1);
  let index = beforeCardId ? to.cards.findIndex((c) => c.id === beforeCardId) : -1;
  if (index < 0) index = to.cards.length;
  to.cards.splice(index, 0, from.card);
  if (from.column !== to) {
    from.card.updatedAt = nowIso();
    setCompletion(from.card, to);
  }
  commit();
}

/** Ctrl + ok tuşlarıyla kartı klavyeden taşır. */
function onCardKeydown(e, cardId) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openCard(cardId);
    return;
  }
  if (!e.ctrlKey || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  const board = currentBoard();
  const found = findCard(cardId, board);
  if (!found) return;
  const colIndex = board.columns.indexOf(found.column);
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const target = board.columns[colIndex + (e.key === 'ArrowLeft' ? -1 : 1)];
    if (!target) return;
    const before = target.cards[Math.min(found.index, target.cards.length)]?.id ?? null;
    moveCard(cardId, target.id, before);
  } else {
    const cards = found.column.cards;
    const newIndex = found.index + (e.key === 'ArrowUp' ? -1 : 1);
    if (newIndex < 0 || newIndex >= cards.length) return;
    [cards[found.index], cards[newIndex]] = [cards[newIndex], cards[found.index]];
    commit();
  }
}

function archiveCardData(board, found) {
  found.column.cards.splice(found.index, 1);
  board.archive.unshift({
    ...found.card,
    archivedAt: nowIso(),
    archivedFrom: found.column.id,
    archivedFromName: found.column.name,
  });
}

function archiveCard(cardId) {
  const board = currentBoard();
  const found = findCard(cardId, board);
  if (!found) return;
  withUndo(t('cardArchived'), () => archiveCardData(board, found));
}

function deleteCard(cardId) {
  const found = findCard(cardId);
  if (!found) return;
  withUndo(t('cardDeleted'), () => found.column.cards.splice(found.index, 1));
}

// ================================================================ Sütun işlemleri
async function addColumn() {
  const name = await askText({ title: t('newColumn'), label: t('columnName'), placeholder: t('columnNameExample'), okText: t('add') });
  if (!name?.trim()) return;
  currentBoard().columns.push(makeColumn(name.trim().slice(0, 80)));
  commit();
  const boardEl = $('#board');
  boardEl.scrollLeft = boardEl.scrollWidth;
}

function startInlineRename(titleEl, columnId) {
  const col = findColumn(columnId);
  if (!col) return;
  const header = titleEl.parentElement;
  header.draggable = false;
  const input = h('input', { class: 'control col-title-input', value: col.name, maxlength: '80', 'aria-label': t('columnName') });
  titleEl.replaceWith(input);
  input.focus();
  input.select();
  let finished = false;
  const finish = (save) => {
    if (finished) return;
    finished = true;
    const c = findColumn(columnId);
    const name = input.value.trim();
    if (save && c && name && name !== c.name) {
      c.name = name;
      commit();
    } else {
      renderBoard();
    }
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') finish(true);
    else if (e.key === 'Escape') finish(false);
  });
  input.addEventListener('blur', () => finish(true));
}

async function renameColumn(columnId) {
  const col = findColumn(columnId);
  if (!col) return;
  const name = await askText({ title: t('renameColumn'), label: t('columnName'), value: col.name, okText: t('save') });
  const c = findColumn(columnId);
  if (!c || !name?.trim()) return;
  c.name = name.trim().slice(0, 80);
  commit();
}

async function setWipLimit(columnId) {
  const col = findColumn(columnId);
  if (!col) return;
  const value = await askText({
    title: t('wipTitle'),
    message: t('wipMessage'),
    label: t('wipLabel'),
    value: col.wipLimit ?? '',
    type: 'number',
    okText: t('save'),
  });
  const c = findColumn(columnId);
  if (value == null || !c) return;
  const n = parseInt(value, 10);
  c.wipLimit = Number.isInteger(n) && n > 0 ? n : null;
  commit();
}

function toggleDoneColumn(columnId) {
  const col = findColumn(columnId);
  if (!col) return;
  col.done = !col.done;
  for (const card of col.cards) setCompletion(card, col);
  commit();
  toast(col.done ? t('nowDoneColumn', col.name) : t('nowRegularColumn', col.name));
}

function sortColumn(columnId, by) {
  const col = findColumn(columnId);
  if (!col) return;
  const dueKey = (c) => c.due || '9999-99-99';
  const compare = by === 'priority'
    ? (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || dueKey(a).localeCompare(dueKey(b))
    : (a, b) => dueKey(a).localeCompare(dueKey(b)) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  withUndo(by === 'priority' ? t('sortedByPriority') : t('sortedByDue'), () => col.cards.sort(compare));
}

function moveColumn(columnId, delta) {
  const columns = currentBoard().columns;
  const i = columns.findIndex((c) => c.id === columnId);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= columns.length) return;
  [columns[i], columns[j]] = [columns[j], columns[i]];
  commit();
}

function archiveAllInColumn(columnId) {
  const board = currentBoard();
  const col = findColumn(columnId, board);
  if (!col?.cards.length) return;
  const n = col.cards.length;
  withUndo(t('cardsArchived', n), () => {
    while (col.cards.length) archiveCardData(board, { column: col, index: col.cards.length - 1, card: col.cards[col.cards.length - 1] });
  });
}

async function deleteColumn(columnId) {
  const board = currentBoard();
  const col = findColumn(columnId, board);
  if (!col) return;
  const n = col.cards.length;
  if (n) {
    const ok = await confirmBox({
      title: t('deleteColumnTitle'),
      message: t('deleteColumnMessage', col.name, n),
      okText: t('deleteColumn'),
      danger: true,
    });
    if (!ok) return;
  }
  withUndo(t('columnDeleted', col.name), () => {
    const c = findColumn(columnId, board);
    if (!c) return;
    while (c.cards.length) archiveCardData(board, { column: c, index: c.cards.length - 1, card: c.cards[c.cards.length - 1] });
    board.columns.splice(board.columns.indexOf(c), 1);
  });
}

function openColumnMenu(anchor, columnId) {
  const board = currentBoard();
  const col = findColumn(columnId, board);
  if (!col) return;
  const index = board.columns.indexOf(col);
  openMenu(anchor, [
    { label: t('addCard'), icon: 'plus', onClick: () => openNewCard(col.id) },
    { label: t('rename'), icon: 'edit', onClick: () => renameColumn(col.id) },
    { label: col.wipLimit ? t('wipCurrent', col.wipLimit) : t('wipSet'), icon: 'limit', onClick: () => setWipLimit(col.id) },
    { label: t('doneColumn'), icon: 'done', checked: col.done, onClick: () => toggleDoneColumn(col.id) },
    '-',
    { label: t('sortByPriority'), icon: 'sortPriority', disabled: col.cards.length < 2, onClick: () => sortColumn(col.id, 'priority') },
    { label: t('sortByDue'), icon: 'calendar', disabled: col.cards.length < 2, onClick: () => sortColumn(col.id, 'due') },
    '-',
    { label: t('moveLeft'), icon: 'left', disabled: index === 0, onClick: () => moveColumn(col.id, -1) },
    { label: t('moveRight'), icon: 'right', disabled: index === board.columns.length - 1, onClick: () => moveColumn(col.id, 1) },
    '-',
    { label: t('archiveAll'), icon: 'archive', disabled: !col.cards.length, onClick: () => archiveAllInColumn(col.id) },
    { label: t('deleteColumn'), icon: 'trash', danger: true, onClick: () => deleteColumn(col.id) },
  ]);
}

// ================================================================ Pano işlemleri
function switchBoard(boardId) {
  state.boardId = boardId;
  writeLocal(LS_BOARD, boardId);
  state.filters.label = '';
  render();
  $('#board').scrollLeft = 0;
}

async function createBoard() {
  const name = await askText({ title: t('newBoard'), label: t('boardName'), placeholder: t('boardNameExample'), okText: t('create') });
  if (!name?.trim()) return;
  const board = makeBoard(name.trim().slice(0, 80));
  state.data.boards.push(board);
  state.boardId = board.id;
  writeLocal(LS_BOARD, board.id);
  commit();
}

async function renameBoard() {
  const board = currentBoard();
  const name = await askText({ title: t('renameBoard'), label: t('boardName'), value: board.name, okText: t('save') });
  if (!name?.trim()) return;
  board.name = name.trim().slice(0, 80);
  commit();
}

async function deleteBoard() {
  const boards = state.data.boards;
  if (boards.length < 2) {
    toast(t('lastBoard'));
    return;
  }
  const board = currentBoard();
  const cardCount = board.columns.reduce((n, c) => n + c.cards.length, 0) + board.archive.length;
  const ok = await confirmBox({
    title: t('deleteBoardTitle'),
    message: t('deleteBoardMessage', board.name, cardCount),
    okText: t('deleteBoard'),
    danger: true,
  });
  if (!ok) return;
  withUndo(t('boardDeleted', board.name), () => {
    boards.splice(boards.indexOf(board), 1);
    state.boardId = boards[0].id;
    writeLocal(LS_BOARD, state.boardId);
  });
}

function exportData() {
  const payload = { app: 'yerel-kanban', schema: 1, exportedAt: nowIso(), data: state.data };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: t('backupFileName', todayStr()) });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function importData(file) {
  let parsed;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    toast(t('importNotJson'));
    return;
  }
  const data = parsed?.data?.boards ? parsed.data : parsed;
  const valid = Array.isArray(data?.boards) && data.boards.length > 0
    && data.boards.every((b) => b && Array.isArray(b.columns) && b.columns.every((c) => c && Array.isArray(c.cards)));
  if (!valid) {
    toast(t('importNotBackup'));
    return;
  }
  const ok = await confirmBox({
    title: t('importTitle'),
    message: t('importMessage', data.boards.length),
    okText: t('restore'),
    danger: true,
  });
  if (!ok) return;
  withUndo(t('importDone'), () => {
    state.data = normalizeData(structuredClone(data));
    state.boardId = state.data.boards[0].id;
    writeLocal(LS_BOARD, state.boardId);
  });
}

function openBoardMenu(anchor) {
  openMenu(anchor, [
    { label: t('newBoard'), icon: 'plus', onClick: createBoard },
    { label: t('renameBoard'), icon: 'edit', onClick: renameBoard },
    { label: t('deleteBoard'), icon: 'trash', danger: true, disabled: state.data.boards.length < 2, onClick: deleteBoard },
    '-',
    { label: t('downloadBackup'), icon: 'download', onClick: exportData },
    { label: t('restoreBackup'), icon: 'upload', onClick: () => $('#importFile').click() },
  ]);
}

// ================================================================ Kart penceresi
// Pencere kartın bir kopyası (taslak) üzerinde çalışır. Değişiklikler ancak
// Kaydet'e basılınca panoya işlenir; İptal ile kapatılırsa hiçbiri uygulanmaz.
const cd = {
  dialog: $('#cardDialog'),
  title: $('#cdTitle'),
  titleError: $('#cdTitleError'),
  desc: $('#cdDesc'),
  column: $('#cdColumn'),
  priority: $('#cdPriority'),
  due: $('#cdDue'),
  labels: $('#cdLabels'),
  labelInput: $('#cdLabelInput'),
  labelOptions: $('#labelOptions'),
  checklist: $('#cdChecklist'),
  clNew: $('#cdClNew'),
  clCount: $('#cdClCount'),
  clBar: $('#cdClBar'),
  meta: $('#cdMeta'),
  archive: $('#cdArchive'),
  remove: $('#cdDelete'),
};

/** Açık kart penceresi. mode: 'new' (henüz eklenmemiş kart) ya da 'edit' (panodaki bir kart). */
const editor = { mode: null, cardId: null, columnId: null, draft: null, baseline: '', focusCardId: null };

const draftSnapshot = () => JSON.stringify([editor.columnId, editor.draft]);

function openNewCard(columnId) {
  const col = findColumn(columnId) ?? currentBoard().columns[0];
  if (!col) return;
  showCardDialog({ mode: 'new', cardId: null, columnId: col.id, draft: makeCard('', col) });
}

function openCard(cardId) {
  const found = findCard(cardId);
  if (!found) return;
  showCardDialog({ mode: 'edit', cardId, columnId: found.column.id, draft: structuredClone(found.card) });
}

function showCardDialog({ mode, cardId, columnId, draft }) {
  if (cd.dialog.open) return;
  Object.assign(editor, { mode, cardId, columnId, draft, focusCardId: null });
  editor.baseline = draftSnapshot();
  const isNew = mode === 'new';
  cd.dialog.setAttribute('aria-label', isNew ? t('newCard') : t('cardDetails'));
  // Arşivle ve Sil yalnızca panoya kaydedilmiş bir kart için anlamlı.
  cd.archive.hidden = isNew;
  cd.remove.hidden = isNew;
  cd.meta.hidden = isNew;
  cd.labelInput.value = '';
  cd.clNew.value = '';
  setTitleError(false);
  fillCardDialog();
  cd.dialog.showModal();
  cd.dialog.scrollTop = 0;
  if (isNew) cd.title.focus();
  else cd.dialog.focus();
  autosize(cd.title);
}

function fillColumnOptions() {
  const board = currentBoard();
  if (!findColumn(editor.columnId, board)) editor.columnId = board.columns[0]?.id ?? null;
  cd.column.replaceChildren(...board.columns.map((c) => h('option', { value: c.id }, c.name)));
  cd.column.value = editor.columnId;
}

function fillCardDialog() {
  const card = editor.draft;
  if (!card) return;
  if (cd.title.value !== card.title) cd.title.value = card.title;
  autosize(cd.title);
  if (cd.desc.value !== card.description) cd.desc.value = card.description;
  fillColumnOptions();
  cd.priority.value = card.priority;
  cd.due.value = card.due;
  renderCardLabels(card);
  renderChecklist(card);
  renderCardMeta(card);
}

/** Taslakta bir alanı değiştirir. Panoya ancak Kaydet'e basılınca işlenir. */
function editDraft(mutate, { refreshDialog = false } = {}) {
  if (!editor.draft) return;
  mutate(editor.draft);
  if (refreshDialog) fillCardDialog();
}

/** Kaydedilmemiş değişiklik var mı? Yazılıp henüz eklenmemiş etiket ve madde de sayılır. */
function isDraftDirty() {
  if (!editor.draft) return false;
  return draftSnapshot() !== editor.baseline || Boolean(cd.labelInput.value.trim() || cd.clNew.value.trim());
}

function setTitleError(show) {
  cd.titleError.hidden = !show;
  cd.title.classList.toggle('invalid', show);
  cd.title.setAttribute('aria-invalid', String(show));
}

function addChecklistItemFromInput() {
  const text = cd.clNew.value.trim();
  cd.clNew.value = '';
  if (!text) return;
  editDraft((c) => { c.checklist.push({ id: uid(), text: text.slice(0, 300), done: false }); }, { refreshDialog: true });
}

/** Taslağı panoya işler ve pencereyi kapatır. Başlık boşsa kaydetmez ve false döner. */
function saveCardDialog() {
  if (!editor.draft) return false;
  addLabelsFromInput({ keepFocus: false });
  addChecklistItemFromInput();
  const card = editor.draft;
  card.title = card.title.replace(/\s+/g, ' ').trim();
  if (!card.title) {
    cd.title.value = '';
    setTitleError(true);
    cd.title.focus();
    return false;
  }
  card.checklist = card.checklist.filter((item) => item.text.trim());

  const board = currentBoard();
  const target = findColumn(editor.columnId, board) ?? board.columns[0];
  if (editor.mode === 'new') {
    card.createdAt = nowIso();
    card.updatedAt = card.createdAt;
    setCompletion(card, target);
    target.cards.push(card);
    ui.scrollToEndColumnId = target.id;
    editor.focusCardId = card.id;
    commit();
  } else if (draftSnapshot() !== editor.baseline) {
    const found = findCard(editor.cardId, board);
    if (!found) {
      toast(t('cardGone'));
      closeCardDialog();
      return true;
    }
    card.updatedAt = nowIso();
    if (found.column === target) {
      found.column.cards[found.index] = card;
    } else {
      found.column.cards.splice(found.index, 1);
      target.cards.push(card);
      setCompletion(card, target);
    }
    commit();
  }
  closeCardDialog();
  return true;
}

function closeCardDialog() {
  if (cd.dialog.open) cd.dialog.close();
}

/** İptal, Esc, kapat düğmesi ya da pencere dışına tıklama: kaydedilmemiş değişiklik varsa önce sorar. */
async function requestCloseCardDialog() {
  if ($('#promptDialog').open) return;
  if (isDraftDirty()) {
    const isNew = editor.mode === 'new';
    const discard = await confirmBox({
      title: isNew ? t('discardNewTitle') : t('discardEditTitle'),
      message: isNew ? t('discardNewMessage') : t('discardEditMessage'),
      okText: t('discard'),
      danger: true,
    });
    if (!discard) return;
  }
  closeCardDialog();
}

function renderCardLabels(card) {
  cd.labels.querySelectorAll('.label').forEach((n) => n.remove());
  const chips = card.labels.map((name) => labelChip(name,
    h('button', {
      type: 'button',
      class: 'label-remove',
      title: t('removeLabel'),
      'aria-label': t('removeLabelNamed', name),
      onclick: () => editDraft((c) => { c.labels = c.labels.filter((l) => l !== name); }, { refreshDialog: true }),
    }, '×')));
  cd.labelInput.before(...chips);
  const used = new Set(card.labels.map(lower));
  cd.labelOptions.replaceChildren(...allLabels().filter((l) => !used.has(lower(l))).map((l) => h('option', { value: l })));
}

function addLabelsFromInput({ keepFocus = true } = {}) {
  const parts = cd.labelInput.value.split(',').map((s) => s.trim()).filter(Boolean);
  cd.labelInput.value = '';
  if (!parts.length) return;
  const known = allLabels();
  editDraft((card) => {
    for (const part of parts) {
      const name = (known.find((l) => lower(l) === lower(part)) ?? part).slice(0, 40);
      if (!card.labels.some((l) => lower(l) === lower(name))) card.labels.push(name);
    }
  }, { refreshDialog: true });
  if (keepFocus) cd.labelInput.focus();
}

function renderChecklist(card) {
  const items = card.checklist;
  const doneCount = items.filter((i) => i.done).length;
  cd.clCount.textContent = items.length ? `${doneCount}/${items.length}` : '';
  cd.clBar.parentElement.hidden = !items.length;
  cd.clBar.style.width = items.length ? `${(doneCount / items.length) * 100}%` : '0';
  cd.clBar.classList.toggle('complete', items.length > 0 && doneCount === items.length);

  const updateItem = (itemId, fn, refreshDialog) => editDraft((c) => {
    const item = c.checklist.find((i) => i.id === itemId);
    if (item) fn(item, c);
  }, { refreshDialog });

  cd.checklist.replaceChildren(...items.map((item) => h('li', { class: `cl-item${item.done ? ' done' : ''}` },
    h('input', {
      type: 'checkbox',
      checked: item.done,
      'aria-label': t('markDone'),
      onchange: (e) => updateItem(item.id, (it) => { it.done = e.target.checked; }, true),
    }),
    h('input', {
      class: 'cl-text',
      value: item.text,
      'aria-label': t('itemText'),
      oninput: (e) => updateItem(item.id, (it) => { it.text = e.target.value; }, false),
      onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); cd.clNew.focus(); } },
      onblur: (e) => {
        if (!e.target.value.trim()) {
          editDraft((c) => { c.checklist = c.checklist.filter((i) => i.id !== item.id); }, { refreshDialog: true });
        }
      },
    }),
    h('button', {
      type: 'button',
      class: 'icon-btn',
      title: t('deleteItem'),
      'aria-label': t('deleteItem'),
      onclick: () => editDraft((c) => { c.checklist = c.checklist.filter((i) => i.id !== item.id); }, { refreshDialog: true }),
    }, icon('x')),
  )));
}

function renderCardMeta(card) {
  cd.meta.replaceChildren(...[
    h('div', {}, t('created', formatStamp(card.createdAt))),
    h('div', {}, t('updated', formatStamp(card.updatedAt))),
    card.completedAt ? h('div', {}, t('completed', formatStamp(card.completedAt))) : null,
  ].filter(Boolean));
}

function bindCardDialog() {
  cd.title.addEventListener('input', () => {
    autosize(cd.title);
    setTitleError(false);
    editDraft((c) => { c.title = cd.title.value.replace(/\s*\n\s*/g, ' '); });
  });
  cd.title.addEventListener('keydown', (e) => {
    // Başlıkta Enter alt satır açmaz, açıklamaya geçer.
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.isComposing) {
      e.preventDefault();
      cd.desc.focus();
    }
  });
  cd.desc.addEventListener('input', () => editDraft((c) => { c.description = cd.desc.value; }));
  cd.priority.addEventListener('change', () => editDraft((c) => { c.priority = cd.priority.value; }));
  cd.due.addEventListener('change', () => editDraft((c) => { c.due = cd.due.value; }));
  cd.column.addEventListener('change', () => { editor.columnId = cd.column.value; });

  cd.labels.addEventListener('click', (e) => { if (e.target === cd.labels) cd.labelInput.focus(); });
  cd.labelInput.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) return; // Ctrl + Enter kaydeder; bekleyen etiket kayıtta eklenir.
    if ((e.key === 'Enter' || e.key === ',') && !e.isComposing) {
      e.preventDefault();
      addLabelsFromInput();
    } else if (e.key === 'Backspace' && !cd.labelInput.value && editor.draft?.labels.length) {
      editDraft((c) => { c.labels.pop(); }, { refreshDialog: true });
      cd.labelInput.focus();
    }
  });
  cd.labelInput.addEventListener('input', (e) => {
    // Öneri listesinden seçim yapıldığında hemen ekle.
    if (e.inputType === 'insertReplacementText' || e.inputType === undefined) addLabelsFromInput();
  });
  cd.labelInput.addEventListener('blur', () => addLabelsFromInput({ keepFocus: false }));

  cd.clNew.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.isComposing) return;
    e.preventDefault();
    addChecklistItemFromInput();
  });

  $('#cdSave').addEventListener('click', () => saveCardDialog());
  $('#cdCancel').addEventListener('click', () => requestCloseCardDialog());
  cd.archive.addEventListener('click', () => {
    const id = editor.cardId;
    // Arşivlemeden önce penceredeki kaydedilmemiş değişiklikler karta işlenir.
    if (isDraftDirty() && !saveCardDialog()) return;
    closeCardDialog();
    archiveCard(id);
  });
  cd.remove.addEventListener('click', () => {
    const id = editor.cardId;
    closeCardDialog();
    deleteCard(id);
  });

  cd.dialog.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      saveCardDialog();
    } else if (e.key === 'Escape') {
      // Tarayıcının pencereyi doğrudan kapatmasını engelle; önce kaydedilmemiş değişikliği sor.
      e.preventDefault();
      requestCloseCardDialog();
    }
  });
  cd.dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    requestCloseCardDialog();
  });

  cd.dialog.addEventListener('close', () => {
    const focusId = editor.focusCardId ?? editor.cardId;
    Object.assign(editor, { mode: null, cardId: null, columnId: null, draft: null, baseline: '', focusCardId: null });
    setTitleError(false);
    if (focusId) $(`#board .card[data-id="${CSS.escape(focusId)}"]`)?.focus();
  });
}

// ================================================================ Arşiv penceresi
function openArchive() {
  $('#arSearch').value = '';
  renderArchive();
  $('#archiveDialog').showModal();
}

function renderArchive() {
  const board = currentBoard();
  const q = lower($('#arSearch').value.trim());
  const items = board.archive.filter((c) => !q || lower([c.title, c.description, ...c.labels].join(' ')).includes(q));
  $('#arTitle').textContent = t('archiveOf', board.name);
  $('#arClear').hidden = !board.archive.length;
  const list = $('#arList');
  if (!items.length) {
    list.replaceChildren(h('li', { class: 'ar-empty' }, board.archive.length ? t('archiveNoMatches') : t('archiveEmpty')));
    return;
  }
  list.replaceChildren(...items.map((card) => h('li', { class: 'ar-item' },
    h('div', { class: 'ar-info' },
      h('div', { class: 'ar-title' }, card.title || t('untitled')),
      h('div', { class: 'ar-sub' }, t('archivedFrom', card.archivedFromName, formatStamp(card.archivedAt))),
      card.labels.length ? h('div', { class: 'card-labels' }, card.labels.map((l) => labelChip(l))) : null,
    ),
    h('button', { type: 'button', class: 'btn small', onclick: () => restoreCard(card.id) }, icon('restore'), t('restore')),
    h('button', { type: 'button', class: 'icon-btn danger', title: t('deletePermanently'), 'aria-label': t('deletePermanently'), onclick: () => deleteArchived(card.id) }, icon('trash')),
  )));
}

function restoreCard(cardId) {
  const board = currentBoard();
  const index = board.archive.findIndex((c) => c.id === cardId);
  if (index < 0) return;
  if (!board.columns.length) {
    toast(t('restoreNeedsColumn'));
    return;
  }
  const [archived] = board.archive.splice(index, 1);
  const { archivedAt, archivedFrom, archivedFromName, ...card } = archived;
  const col = findColumn(archivedFrom, board) || board.columns[0];
  setCompletion(card, col);
  col.cards.push(card);
  commit();
  renderArchive();
  toast(t('restoredTo', col.name));
}

async function deleteArchived(cardId) {
  const board = currentBoard();
  const card = board.archive.find((c) => c.id === cardId);
  if (!card) return;
  const ok = await confirmBox({
    title: t('deleteArchivedTitle'),
    message: t('deleteArchivedMessage', card.title || t('untitled')),
    okText: t('deletePermanently'),
    danger: true,
  });
  if (!ok) return;
  const i = board.archive.findIndex((c) => c.id === cardId);
  if (i >= 0) board.archive.splice(i, 1);
  commit();
  renderArchive();
}

async function clearArchive() {
  const board = currentBoard();
  const n = board.archive.length;
  if (!n) return;
  const ok = await confirmBox({
    title: t('emptyArchiveTitle'),
    message: t('emptyArchiveMessage', n),
    okText: t('emptyArchive'),
    danger: true,
  });
  if (!ok) return;
  board.archive = [];
  commit();
  renderArchive();
}

// ================================================================ Menü
function openMenu(anchor, items) {
  if (ui.skipMenuFor === anchor) {
    // Açık menünün düğmesine yeniden tıklandı: menüyü kapalı bırak.
    ui.skipMenuFor = null;
    return;
  }
  closeMenu();
  const menu = $('#menu');
  menu.replaceChildren(...items.map((item) => (item === '-'
    ? h('hr')
    : h('button', {
      type: 'button',
      role: 'menuitem',
      class: item.danger ? 'danger' : '',
      disabled: Boolean(item.disabled),
      onclick: () => { closeMenu(); item.onClick(); },
    }, icon(item.icon), h('span', { class: 'menu-label' }, item.label), item.checked ? icon('check', 'menu-check') : null))));
  menu.hidden = false;

  const rect = anchor.getBoundingClientRect();
  const left = Math.max(8, Math.min(rect.left, innerWidth - menu.offsetWidth - 8));
  let top = rect.bottom + 4;
  if (top + menu.offsetHeight > innerHeight - 8) top = Math.max(8, rect.top - menu.offsetHeight - 4);
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;

  ui.menuAnchor = anchor;
  anchor.setAttribute('aria-expanded', 'true');
  menu.querySelector('button:not(:disabled)')?.focus();
}

function closeMenu({ restoreFocus = false } = {}) {
  const menu = $('#menu');
  if (menu.hidden) return;
  menu.hidden = true;
  if (ui.menuAnchor) {
    ui.menuAnchor.setAttribute('aria-expanded', 'false');
    if (restoreFocus && ui.menuAnchor.isConnected) ui.menuAnchor.focus();
  }
  ui.menuAnchor = null;
}

function bindMenu() {
  const menu = $('#menu');
  document.addEventListener('mousedown', (e) => {
    if (menu.hidden || menu.contains(e.target)) return;
    if (ui.menuAnchor && ui.menuAnchor.contains(e.target)) ui.skipMenuFor = ui.menuAnchor;
    closeMenu();
  });
  document.addEventListener('mouseup', () => {
    // Fare düğmeden başka bir yerde bırakılırsa bayrağı temizle.
    setTimeout(() => { ui.skipMenuFor = null; }, 0);
  });
  menu.addEventListener('keydown', (e) => {
    const buttons = [...menu.querySelectorAll('button:not(:disabled)')];
    const i = buttons.indexOf(document.activeElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu({ restoreFocus: true });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      buttons[(i + 1) % buttons.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      buttons[(i - 1 + buttons.length) % buttons.length]?.focus();
    } else if (e.key === 'Tab') {
      closeMenu();
    }
  });
  window.addEventListener('resize', () => closeMenu());
  $('#board').addEventListener('scroll', () => closeMenu(), true);
}

// ================================================================ Soru / onay penceresi
function openPrompt({ title, message = '', input = null, okText = t('ok'), danger = false }) {
  const dialog = $('#promptDialog');
  const field = $('#pdInput');
  $('#pdTitle').textContent = title;
  $('#pdMessage').textContent = message;
  $('#pdMessage').hidden = !message;
  $('#pdField').hidden = !input;
  if (input) {
    $('#pdLabel').textContent = input.label || '';
    $('#pdLabel').hidden = !input.label;
    field.type = input.type || 'text';
    field.value = input.value ?? '';
    field.placeholder = input.placeholder || '';
    field.min = input.type === 'number' ? '0' : '';
  }
  const ok = $('#pdOk');
  ok.textContent = okText;
  ok.className = `btn ${danger ? 'danger-solid' : 'primary'}`;
  dialog.returnValue = '';
  dialog.showModal();
  if (input) {
    field.focus();
    field.select();
  } else {
    ok.focus();
  }
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      resolve(dialog.returnValue === 'ok' ? (input ? field.value : '') : null);
    }, { once: true });
  });
}

const askText = ({ title, message, label, value, placeholder, type, okText }) =>
  openPrompt({ title, message, input: { label, value, placeholder, type }, okText });

const confirmBox = ({ title, message, okText, danger }) =>
  openPrompt({ title, message, okText, danger }).then((v) => v !== null);

// ================================================================ Bildirim
let toastTimer = null;
const toastEl = $('#toast');
const popoverSupported = typeof toastEl.showPopover === 'function';
if (!popoverSupported) {
  toastEl.removeAttribute('popover');
  toastEl.hidden = true;
}

function toast(message, { actionLabel, onAction } = {}) {
  toastEl.replaceChildren(h('span', {}, message));
  if (actionLabel) {
    const btn = h('button', { type: 'button' }, actionLabel);
    btn.addEventListener('click', () => {
      hideToast();
      onAction();
    });
    toastEl.append(btn);
  }
  if (popoverSupported) {
    if (toastEl.matches(':popover-open')) toastEl.hidePopover();
    toastEl.showPopover();
  } else {
    toastEl.hidden = false;
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, actionLabel ? 7000 : 4500);
}

function hideToast() {
  clearTimeout(toastTimer);
  if (popoverSupported) {
    if (toastEl.matches(':popover-open')) toastEl.hidePopover();
  } else {
    toastEl.hidden = true;
  }
}

// ================================================================ Sürükle-bırak
function bindDragAndDrop() {
  const boardEl = $('#board');

  boardEl.addEventListener('dragstart', (e) => {
    const cardEl = e.target.closest?.('.card');
    const headerEl = !cardEl && e.target.closest?.('.col-header');
    if (!cardEl && !headerEl) return;
    closeMenu();
    const el = cardEl || headerEl.closest('.column');
    drag = {
      type: cardEl ? 'card' : 'column',
      id: el.dataset.id,
      el,
      placeholder: h('div', {
        class: cardEl ? 'card-placeholder' : 'column-placeholder',
        style: `height:${el.offsetHeight}px`,
      }),
    };
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', el.dataset.id);
    const current = drag;
    // Tarayıcı sürükleme görüntüsünü aldıktan sonra öğeyi gizle.
    setTimeout(() => {
      if (drag !== current) return;
      el.after(current.placeholder);
      el.classList.add('drag-source');
      document.body.classList.add('dragging');
    }, 0);
  });

  boardEl.addEventListener('dragover', (e) => {
    if (!drag) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (drag.type === 'card') {
      const colEl = e.target.closest?.('.column');
      if (!colEl) return;
      const body = colEl.querySelector('.col-body');
      const before = [...body.querySelectorAll('.card:not(.drag-source)')].find((c) => {
        const r = c.getBoundingClientRect();
        return e.clientY < r.top + r.height / 2;
      }) || null;
      if (drag.placeholder.parentNode !== body || drag.placeholder.nextElementSibling !== before) {
        body.insertBefore(drag.placeholder, before);
      }
    } else {
      const before = [...boardEl.querySelectorAll('.column:not(.drag-source)')].find((c) => {
        const r = c.getBoundingClientRect();
        return e.clientX < r.left + r.width / 2;
      }) || boardEl.querySelector('.add-column');
      if (drag.placeholder.nextElementSibling !== before) boardEl.insertBefore(drag.placeholder, before);
    }
  });

  boardEl.addEventListener('drop', (e) => {
    if (!drag) return;
    e.preventDefault();
    const { type, id, placeholder } = drag;
    if (!placeholder.isConnected) return;
    if (type === 'card') {
      const colEl = placeholder.closest('.column');
      let next = placeholder.nextElementSibling;
      while (next && (!next.classList.contains('card') || next.classList.contains('drag-source'))) next = next.nextElementSibling;
      cleanupDrag();
      moveCard(id, colEl.dataset.id, next?.dataset.id ?? null);
    } else {
      const order = [...boardEl.children]
        .map((el) => (el === placeholder ? id : el.classList.contains('column') && !el.classList.contains('drag-source') ? el.dataset.id : null))
        .filter(Boolean);
      cleanupDrag();
      const board = currentBoard();
      const reordered = order.map((colId) => findColumn(colId, board)).filter(Boolean);
      if (reordered.length === board.columns.length) {
        board.columns = reordered;
        commit();
      }
    }
  });

  boardEl.addEventListener('dragend', cleanupDrag);
}

function cleanupDrag() {
  if (!drag) return;
  drag.placeholder.remove();
  drag.el.classList.remove('drag-source');
  document.body.classList.remove('dragging');
  drag = null;
}

// ================================================================ Tema
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const btn = $('#themeBtn');
  btn.replaceChildren(icon(theme === 'dark' ? 'sun' : 'moon'));
  btn.title = theme === 'dark' ? t('toLight') : t('toDark');
}

// ================================================================ Dil seçimi
/** index.html'deki sabit metinleri (data-i18n ve data-i18n-attr) seçili dile göre doldurur. */
function applyStaticTexts() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-attr]')) {
    for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':');
      el.setAttribute(attr, t(key));
    }
  }
  const langBtn = $('#langBtn');
  langBtn.textContent = lang.toUpperCase();
  langBtn.title = t('langTitle');
  langBtn.setAttribute('aria-label', t('changeLanguage'));
}

/**
 * İlk açılışta oluşturulan pano hiç değiştirilmemişse adlarını seçili dile çevirir.
 * Kullanıcı bir ad değiştirdiyse, kart eklediyse ya da yeni pano açtıysa dokunmaz.
 */
function localizeUntouchedDefaults() {
  const boards = state.data?.boards;
  if (boards?.length !== 1) return false;
  const [board] = boards;
  const cols = board.columns;
  if (board.archive.length || cols.length !== 3) return false;
  if (cols.some((c, i) => c.cards.length || c.wipLimit != null || c.done !== (i === 2))) return false;
  const namesIn = (language) => ['default.board', 'default.todo', 'default.doing', 'default.done'].map((k) => I18N[language][k]);
  const current = [board.name, ...cols.map((c) => c.name)];
  const same = (a, b) => a.every((v, i) => v === b[i]);
  if (!LANGS.some((l) => same(namesIn(l), current))) return false;
  const wanted = namesIn(lang);
  if (same(wanted, current)) return false;
  board.name = wanted[0];
  cols.forEach((c, i) => { c.name = wanted[i + 1]; });
  scheduleSave();
  return true;
}

function setLanguage(next) {
  if (!LANGS.includes(next) || next === lang) return;
  lang = next;
  LOCALE = localeFor(lang);
  buildFormatters();
  writeLocal(LS_LANG, lang);
  applyStaticTexts();
  applyTheme(document.documentElement.dataset.theme);
  if (ui.saveKind) setSaveStatus(ui.saveKind);
  if (!state.data) return;
  localizeUntouchedDefaults();
  render();
}

// ================================================================ Başlangıç
function bindGlobal() {
  document.querySelectorAll('[data-icon]').forEach((el) => el.prepend(icon(el.dataset.icon)));
  document.querySelectorAll('[data-icon-only]').forEach((el) => el.replaceWith(icon(el.dataset.iconOnly)));

  $('#boardSelect').addEventListener('change', (e) => switchBoard(e.target.value));
  $('#boardMenuBtn').addEventListener('click', (e) => openBoardMenu(e.currentTarget));

  $('#search').addEventListener('input', (e) => setFilter('text', e.target.value));
  $('#search').addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setFilter('text', '');
      e.target.blur();
    }
  });
  $('#priorityFilter').addEventListener('change', (e) => setFilter('priority', e.target.value));
  $('#dueFilter').addEventListener('change', (e) => setFilter('due', e.target.value));
  $('#labelFilter').addEventListener('change', (e) => setFilter('label', e.target.value));
  $('#clearFilters').addEventListener('click', () => {
    state.filters = { text: '', priority: '', due: '', label: '' };
    render();
  });

  $('#archiveBtn').addEventListener('click', openArchive);
  $('#arSearch').addEventListener('input', renderArchive);
  $('#arClear').addEventListener('click', clearArchive);

  $('#themeBtn').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    writeLocal(LS_THEME, next);
    applyTheme(next);
  });
  $('#langBtn').addEventListener('click', () => setLanguage(lang === 'tr' ? 'en' : 'tr'));

  $('#importFile').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) importData(file);
  });

  $('#pdCancel').addEventListener('click', () => $('#promptDialog').close());

  // Kapat düğmeleri ve pencere dışına tıklama
  for (const dialog of document.querySelectorAll('dialog')) {
    // Kart penceresi kapanmadan önce kaydedilmemiş değişiklik olup olmadığını sorar.
    const requestClose = dialog === cd.dialog ? requestCloseCardDialog : () => dialog.close();
    dialog.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', () => requestClose()));
    let downOnBackdrop = false;
    dialog.addEventListener('mousedown', (e) => { downOnBackdrop = e.target === dialog; });
    dialog.addEventListener('click', (e) => {
      if (downOnBackdrop && e.target === dialog) requestClose();
      downOnBackdrop = false;
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape' && !$('#menu').hidden) {
      closeMenu({ restoreFocus: true });
      return;
    }
    const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '/') {
      e.preventDefault();
      $('#search').focus();
    } else if (e.key === 'n' || e.key === 'N') {
      const first = currentBoard()?.columns[0];
      if (first) {
        e.preventDefault();
        openNewCard(first.id);
      }
    }
  });

  window.addEventListener('focus', refreshFromServer);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshFromServer(); });
  window.addEventListener('beforeunload', (e) => {
    const savePending = saver.dirty || saver.inFlight;
    if (savePending) flushSave();
    // Kart penceresindeki kaydedilmemiş taslak için de tarayıcı "sayfadan ayrıl" diye sorar.
    if (savePending || isDraftDirty()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
  // Pencereden çıkılırken bekleme süresini atlayıp hemen kaydet.
  const saveNow = () => {
    if (!saver.dirty) return;
    clearTimeout(saver.timer);
    flushSave();
  };
  window.addEventListener('blur', saveNow);
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });

  // Gece yarısı geçince "Bugün/Gecikmiş" etiketleri güncellensin.
  let lastDay = todayStr();
  setInterval(() => {
    if (todayStr() !== lastDay) {
      lastDay = todayStr();
      render();
    }
  }, 60000);
}

applyStaticTexts();
applyTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
bindGlobal();
bindMenu();
bindCardDialog();
bindDragAndDrop();
loadInitial();
