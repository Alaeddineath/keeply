/* Keeply translations: English, French and Arabic. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KeeplyI18n = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LANGS = {
    en: { name: 'English', dir: 'ltr', locale: 'en-GB' },
    fr: { name: 'Français', dir: 'ltr', locale: 'fr-FR' },
    ar: { name: 'العربية', dir: 'rtl', locale: 'ar-DZ' }
  };

  var STRINGS = {
    en: {
      pageTitle: 'Keeply: receipts, returns and warranties',
      tagline: 'Receipts, returns and warranties',
      skipLink: 'Skip to content', sections: 'Sections', language: 'Language', toggleTheme: 'Switch light or dark', settings: 'Settings',
      close: 'Close', cancel: 'Cancel', undo: 'Undo', undone: 'Undone', save: 'Save', saveFailed: 'Could not save on this device',
      edit: 'Edit', delete: 'Delete', tabThings: 'Things', tabComing: 'Coming up', tabStats: 'Stats', newItem: 'Add a purchase',

      welcomeTitle: 'Never lose a warranty again',
      welcomeHint: 'Note what you buy in a few seconds and snap the receipt. Keeply tells you when a return window is about to close or a warranty is running out, and writes the claim for you when something breaks.',
      pitch1: 'Last return days and warranty ends, with what needs you at the top',
      pitch2: 'Receipt photos kept with each thing, ready to show at the counter',
      pitch3: 'A clear claim message for the shop or the maker, in English, French or Arabic',
      pitch4: 'Repairs, what warranties saved you and what each thing really costs',
      addFirst: 'Add your first purchase', trySample: 'Try with examples',
      privacyNote: 'Everything, receipts included, stays on this device. No account, no tracking.',
      sampleLoaded: 'Examples added',

      homeTitle: 'Your things', thingsN: { one: '1 thing', other: '{n} things' }, archivedN: { one: '1 let go', other: '{n} let go' },
      tileAct: 'need you soon', tileCovered: 'under warranty', tileCoveredValue: 'worth of covered things', tileReturns: 'can still go back',
      search: 'Search', searchPh: 'Search a name, brand, serial, store or room', room: 'Room', allRooms: 'All rooms', category: 'Category', allCats: 'All',
      group_act: 'Needs you soon', group_return: 'Can still be returned', group_covered: 'Under warranty', group_expired: 'Warranty over', group_none: 'No warranty',
      noMatch: 'Nothing matches.', allArchived: 'Nothing here: everything you added has been let go.',
      photosN: { one: '1 receipt photo', other: '{n} receipt photos' },
      pill_returnToday: 'Last day to return', pill_returnBy: 'Return by {date}', pill_endsToday: 'Warranty ends today', pill_endsIn: 'Ends in {left}',
      pill_covered: '{left} left', pill_ended: 'Ended {date}',
      lifetime: 'Lifetime warranty', noWarranty: 'No warranty', today: 'today', tomorrow: 'tomorrow',
      yearsN: { one: '1 year', other: '{n} years' }, monthsN: { one: '1 month', other: '{n} months' }, daysN: { one: '1 day', other: '{n} days' },

      back: 'Your things', backArchive: 'Let go',
      boughtAtOn: 'Bought at {store} on {date}', boughtOn: 'Bought on {date}',
      line_archived: '{why} on {date}.',
      line_returnToday: 'Today is the last day to take it back.', line_return: 'You can take it back until {date} ({left} left).',
      line_none: 'No warranty on this one.', line_lifetime: 'Covered for life.', line_expired: 'The warranty ended on {date}, {ago} ago.',
      line_endsToday: 'The warranty ends today.', line_covered: 'Covered until {date}, {left} left.',
      line_onExtended: 'The maker’s warranty is over, so the extended warranty covers it now.', makerUntil: 'maker until {date}',
      addPhoto: 'Add receipt photo', claimHelp: 'Something broke', logRepair: 'Log a repair', bringBack: 'Bring it back',
      receipts: 'Receipts and photos', addAnother: 'Add', openPhotoN: 'Open photo {n}', photoMissing: 'Photo not found on this device',
      noPhotos: 'No receipt yet. Snap it now: shops usually ask for it before they look at anything.',
      photosMemoryOnly: 'This browser cannot keep pictures, so they will be gone when you close the page. Save a backup to keep them.',
      brand: 'Brand', model: 'Model', serial: 'Serial number', store: 'Store', bought: 'Bought on', price: 'Price',
      returnWindow: 'Return window', returnUntil: { one: '1 day, until {date}', other: '{n} days, until {date}' },
      warranty: 'Warranty', warrantyUntil: '{len}, until {date}', extended: 'Extended warranty',
      ownCost: 'Cost of owning', ownCostLine: '{total} in all, about {month} a month', saved: 'Saved by the warranty', details: 'Details',
      copySerial: 'Copy the serial number', serialCopied: 'Serial number copied',
      historyTitle: 'Repairs and claims', addEntry: 'Add', ev_bought: 'Bought', ev_boughtAt: 'Bought at {store}',
      ev_repair: 'Repair', ev_claim: 'Claim', ev_note: 'Note', ev_covered: '{amount} covered', ev_coveredFree: 'covered', ev_paid: '{amount} paid',
      removeEntry: 'Remove this entry', letGo: 'Let it go', deleteItem: 'Delete',

      comingTitle: 'Coming up', comingHint: 'Last return days and warranty ends over the next 12 months.', exportICS: 'Add to calendar',
      endingChart: 'Warranties ending each month', endsN: { one: '1 ends', other: '{n} end' }, nothingComing: 'Nothing ends in the next 12 months.',
      tl_return: 'Last day to return', tl_warranty: 'Warranty ends', tl_baseEnds: 'Maker’s warranty ends, the extended one takes over', tl_extraEnds: 'Extended warranty ends',
      inDays: { one: 'in 1 day', other: 'in {n} days' },

      statsTitle: 'Stats', statsHint: 'What you own, how well it is covered and what repairs have cost.',
      tileAll: 'things added', tileValue: 'spent on what you still have', tileSaved: 'saved by warranties', tileRepairs: 'paid for repairs',
      mixTitle: 'How your things are covered', mix_covered: 'Covered', mix_endingSoon: 'Ending soon', mix_lifetime: 'Lifetime', mix_expired: 'Over', mix_none: 'None',
      avgWarranty: 'Average warranty: {len}.', spentByYear: 'Spent each year ({cur})', otherCurrencies: 'Purchases in other currencies are left out of this chart.',
      byCategory: 'By category', repairsTitle: 'Repairs', repairsLine: '{r} and {c} so far.',
      repairsN: { one: '1 repair', other: '{n} repairs' }, claimsN: { one: '1 claim', other: '{n} claims' },
      seeArchive: { one: 'See the 1 thing you let go', other: 'See the {n} things you let go' },
      archiveTitle: 'Let go', archiveHint: 'Things you sold, gave away or threw out. Their receipts and history are kept.', archiveEmpty: 'Nothing here yet.',

      nameLabel: 'What did you buy?', namePh: 'Washing machine, phone, sofa…', storePh: 'Where you bought it', roomPh: 'Kitchen, living room…',
      pickNone: 'None', daysShort: '{n} days', days: 'days', months: 'months', returnDaysAria: 'Return window in days', monthsAria: 'Warranty in months',
      yearsShort: { one: '1 year', other: '{n} years' }, monthsShort: '{n} months',
      extendedQ: 'Extended warranty', extraMonths: 'Extra months', extraBy: 'Sold by', extraByPh: 'Store or insurer',
      prevReturn: 'Returns until {date}', prevCover: 'covered until {date}',
      serialPh: 'On the sticker or the box', notes: 'Notes', notesPh: 'Colour, where the box is, what the seller promised…',
      photoNext: 'Take a photo of the receipt next', addItem: 'Add', newItemTitle: 'Add a purchase', editItemTitle: 'Edit', guessed: 'guessed',
      currency: 'Currency', added: '{name} added', itemSaved: 'Saved',

      logTitle: 'History of {name}', kind_repair: 'Repair', kind_claim: 'Claim', kind_note: 'Note',
      logWhatRepair: 'What was fixed?', logWhatClaim: 'What did you ask for?', logWhatNote: 'Note', date: 'Date', costLabel: 'Cost ({cur})',
      coveredQ: 'Covered by the warranty', byWhom: 'Who did it', entryAdded: 'Added to the history', entryRemoved: 'Entry removed',
      letGoTitle: 'Let go of {name}', letGoHint: 'It leaves your list but keeps its receipts and history. You can bring it back.',
      why_sold: 'Sold', why_gave: 'Given away', why_threw: 'Thrown out', why_lost: 'Lost', why_replaced: 'Replaced',
      archived: '{name} let go', broughtBack: '{name} is back on your list',

      claimTitle: 'Claim for {name}',
      claimReturnOpen: 'You can still return it until {date}. Asking for a refund or an exchange is often the quickest way.',
      claimExpired: 'The warranty ended on {date}. You can still ask: some shops and makers help anyway.',
      claimNone: 'No warranty is noted for this one. You can still ask the shop.',
      problemLabel: 'What is wrong?', problemPh: 'It stopped charging after a week.', askLabel: 'What you would like',
      ask_repair: 'Repair', ask_replace: 'Replacement', ask_refund: 'Refund', msgLang: 'Message language', includeSerial: 'Include the serial number',
      logClaim: 'Note this claim in the history', attachHint: 'Remember to attach the receipt photo when you send it.',
      copy: 'Copy', share: 'Share', claimCopied: 'Claim message copied', claimShared: 'Claim message shared',
      claimHello: 'Hello,', claimBought: 'On {date} I bought {item}.', claimBoughtAt: 'On {date} I bought {item} at {store}.', claimPrice: 'I paid {price}.',
      claimSerial: 'Serial number: {serial}.', claimCover: 'It is under warranty until {date}.', claimLifetime: 'It has a lifetime warranty.',
      claimProblem: 'The problem: {problem}', claimProblemPh: '[describe the problem]',
      claimAsk_repair: 'Could you please repair it?', claimAsk_replace: 'Could you please replace it?', claimAsk_refund: 'Could you please refund it or offer an exchange?',
      claimReceipt: 'The receipt is attached.', claimThanks: 'Thank you for your help. I look forward to your reply.',

      photoLimit: 'Up to {n} photos per thing', photoSaveFailed: 'Could not keep this photo on this device', photoAdded: 'Receipt photo added',
      photoRemoved: 'Photo removed', photoBad: 'That file is not a picture this browser can read', photoTooBig: 'That picture is too large',
      receiptOf: 'Receipt for {name}', prev: 'Previous', next: 'Next', savePhoto: 'Save a copy', removePhoto: 'Remove', photoNofM: 'Photo {n} of {m}',

      theme: 'Look', theme_system: 'Like my device', theme_light: 'Light', theme_dark: 'Dark',
      mainCurrency: 'Main currency', currencyHint: 'Used for new purchases and the examples.',
      soonLabel: 'Warn me when a warranty ends within', soonHint: 'Things then move to “Needs you soon”.', returnSoonLabel: 'Warn me when a return window closes within',
      dataTitle: 'Your data', exportData: 'Save a backup', importData: 'Restore a backup', exportCSV: 'Export to spreadsheet', eraseAll: 'Erase everything',
      backupHint: 'The backup holds your receipt photos too, so it can move everything to another device.',
      keysHint: 'Keys: N add, H things, C coming up, S stats, / search, Z undo.',
      importBad: 'That file is not a Keeply backup', importDone: { one: '1 thing restored', other: '{n} things restored' },
      noDates: 'No dates coming up to add', icsDone: { one: '1 date saved for your calendar', other: '{n} dates saved for your calendar' },
      ics_return: 'Last day to return {name}', ics_warranty: 'Warranty ends: {name}', ics_baseEnds: 'Maker’s warranty ends: {name}', ics_extraEnds: 'Extended warranty ends: {name}',
      eraseQ: 'Erase everything?', eraseHint: 'All your things, receipts and history leave this device. You can undo right after.', erased: 'Everything erased',
      deleteQ: 'Delete {name}?', deleteHint: 'Its receipts and history go too. To keep them, let it go instead.', deleted: '{name} deleted',

      needName: 'Give it a name', badDate: 'Check this date', dateFuture: 'This date is in the future', badPrice: 'Check the price',
      badMonths: 'Check the number of months', extraLifetime: 'A lifetime warranty needs no extension', badDays: 'Between 0 and 365 days',
      afterLog: 'The history has an entry before this date', needText: 'Write a few words', badCost: 'Check the cost', beforeBought: 'This is before you bought it',

      cat_phone: 'Phone & tablet', cat_computer: 'Computer', cat_tv: 'TV & screen', cat_appliance: 'Appliance', cat_kitchen: 'Kitchen', cat_audio: 'Audio',
      cat_camera: 'Camera', cat_gaming: 'Gaming', cat_furniture: 'Furniture', cat_tools: 'Tools', cat_clothes: 'Clothes & bags', cat_watch: 'Watch & jewellery',
      cat_bike: 'Bike & scooter', cat_baby: 'Baby', cat_sport: 'Sport', cat_other: 'Other'
    },

    fr: {
      pageTitle: 'Keeply : tickets, retours et garanties',
      tagline: 'Tickets, retours et garanties',
      skipLink: 'Aller au contenu', sections: 'Rubriques', language: 'Langue', toggleTheme: 'Passer en clair ou en sombre', settings: 'Réglages',
      close: 'Fermer', cancel: 'Annuler', undo: 'Annuler', undone: 'Annulé', save: 'Enregistrer', saveFailed: 'Impossible d’enregistrer sur cet appareil',
      edit: 'Modifier', delete: 'Supprimer', tabThings: 'Achats', tabComing: 'À venir', tabStats: 'Bilan', newItem: 'Ajouter un achat',

      welcomeTitle: 'Ne perdez plus jamais une garantie',
      welcomeHint: 'Notez vos achats en quelques secondes et photographiez le ticket. Keeply vous prévient quand le délai de retour va se fermer ou qu’une garantie arrive à sa fin, et rédige la réclamation pour vous quand quelque chose tombe en panne.',
      pitch1: 'Derniers jours de retour et fins de garantie, avec en haut ce qui vous attend',
      pitch2: 'La photo du ticket rangée avec chaque achat, prête à montrer au comptoir',
      pitch3: 'Un message de réclamation clair pour le magasin ou la marque, en français, en anglais ou en arabe',
      pitch4: 'Réparations, ce que les garanties vous ont fait économiser et ce que chaque achat coûte vraiment',
      addFirst: 'Ajouter mon premier achat', trySample: 'Essayer avec des exemples',
      privacyNote: 'Tout reste sur cet appareil, tickets compris. Pas de compte, pas de pistage.',
      sampleLoaded: 'Exemples ajoutés',

      homeTitle: 'Vos achats', thingsN: { one: '{n} achat', other: '{n} achats' }, archivedN: { one: '{n} parti', other: '{n} partis' },
      tileAct: 'à voir bientôt', tileCovered: 'sous garantie', tileCoveredValue: 'd’achats couverts', tileReturns: 'encore retournables',
      search: 'Rechercher', searchPh: 'Un nom, une marque, un numéro de série, un magasin ou une pièce', room: 'Pièce', allRooms: 'Toutes les pièces', category: 'Catégorie', allCats: 'Tout',
      group_act: 'À voir bientôt', group_return: 'Encore retournable', group_covered: 'Sous garantie', group_expired: 'Garantie terminée', group_none: 'Sans garantie',
      noMatch: 'Aucun résultat.', allArchived: 'Rien ici : tout ce que vous avez ajouté est parti.',
      photosN: { one: '{n} photo de ticket', other: '{n} photos de ticket' },
      pill_returnToday: 'Dernier jour de retour', pill_returnBy: 'Retour avant le {date}', pill_endsToday: 'Fin de garantie aujourd’hui', pill_endsIn: 'Fin dans {left}',
      pill_covered: 'encore {left}', pill_ended: 'Finie le {date}',
      lifetime: 'Garantie à vie', noWarranty: 'Sans garantie', today: 'aujourd’hui', tomorrow: 'demain',
      yearsN: { one: '{n} an', other: '{n} ans' }, monthsN: { one: '{n} mois', other: '{n} mois' }, daysN: { one: '{n} jour', other: '{n} jours' },

      back: 'Vos achats', backArchive: 'Partis',
      boughtAtOn: 'Acheté chez {store} le {date}', boughtOn: 'Acheté le {date}',
      line_archived: '{why} le {date}.',
      line_returnToday: 'C’est le dernier jour pour le rapporter.', line_return: 'Vous pouvez le rapporter jusqu’au {date} (encore {left}).',
      line_none: 'Pas de garantie pour celui-ci.', line_lifetime: 'Couvert à vie.', line_expired: 'La garantie a pris fin le {date}, il y a {ago}.',
      line_endsToday: 'La garantie se termine aujourd’hui.', line_covered: 'Couvert jusqu’au {date}, encore {left}.',
      line_onExtended: 'La garantie du fabricant est finie : c’est l’extension de garantie qui le couvre maintenant.', makerUntil: 'fabricant jusqu’au {date}',
      addPhoto: 'Photo du ticket', claimHelp: 'Une panne ?', logRepair: 'Noter une réparation', bringBack: 'Le remettre dans la liste',
      receipts: 'Tickets et photos', addAnother: 'Ajouter', openPhotoN: 'Ouvrir la photo {n}', photoMissing: 'Photo introuvable sur cet appareil',
      noPhotos: 'Pas encore de ticket. Prenez-le en photo maintenant : les magasins le demandent presque toujours.',
      photosMemoryOnly: 'Ce navigateur ne peut pas garder les photos : elles disparaîtront à la fermeture de la page. Enregistrez une sauvegarde pour les garder.',
      brand: 'Marque', model: 'Modèle', serial: 'Numéro de série', store: 'Magasin', bought: 'Acheté le', price: 'Prix',
      returnWindow: 'Délai de retour', returnUntil: { one: '{n} jour, jusqu’au {date}', other: '{n} jours, jusqu’au {date}' },
      warranty: 'Garantie', warrantyUntil: '{len}, jusqu’au {date}', extended: 'Extension de garantie',
      ownCost: 'Coût réel', ownCostLine: '{total} en tout, environ {month} par mois', saved: 'Économisé grâce à la garantie', details: 'Détails',
      copySerial: 'Copier le numéro de série', serialCopied: 'Numéro de série copié',
      historyTitle: 'Réparations et réclamations', addEntry: 'Ajouter', ev_bought: 'Acheté', ev_boughtAt: 'Acheté chez {store}',
      ev_repair: 'Réparation', ev_claim: 'Réclamation', ev_note: 'Note', ev_covered: '{amount} pris en charge', ev_coveredFree: 'pris en charge', ev_paid: '{amount} payés',
      removeEntry: 'Retirer cette ligne', letGo: 'Il est parti', deleteItem: 'Supprimer',

      comingTitle: 'À venir', comingHint: 'Derniers jours de retour et fins de garantie sur les 12 prochains mois.', exportICS: 'Ajouter à l’agenda',
      endingChart: 'Garanties qui se terminent chaque mois', endsN: { one: '{n} se termine', other: '{n} se terminent' }, nothingComing: 'Rien ne se termine dans les 12 prochains mois.',
      tl_return: 'Dernier jour de retour', tl_warranty: 'Fin de garantie', tl_baseEnds: 'Fin de la garantie fabricant, l’extension prend le relais', tl_extraEnds: 'Fin de l’extension de garantie',
      inDays: { one: 'dans {n} jour', other: 'dans {n} jours' },

      statsTitle: 'Bilan', statsHint: 'Ce que vous possédez, comment c’est couvert et ce que les réparations ont coûté.',
      tileAll: 'achats notés', tileValue: 'dépensés pour ce que vous avez encore', tileSaved: 'économisés grâce aux garanties', tileRepairs: 'payés en réparations',
      mixTitle: 'Comment vos achats sont couverts', mix_covered: 'Couverts', mix_endingSoon: 'Bientôt finies', mix_lifetime: 'À vie', mix_expired: 'Terminées', mix_none: 'Aucune',
      avgWarranty: 'Garantie moyenne : {len}.', spentByYear: 'Dépenses par année ({cur})', otherCurrencies: 'Les achats dans d’autres devises ne sont pas dans ce graphique.',
      byCategory: 'Par catégorie', repairsTitle: 'Réparations', repairsLine: '{r} et {c} jusqu’ici.',
      repairsN: { one: '{n} réparation', other: '{n} réparations' }, claimsN: { one: '{n} réclamation', other: '{n} réclamations' },
      seeArchive: { one: 'Voir l’achat parti', other: 'Voir les {n} achats partis' },
      archiveTitle: 'Partis', archiveHint: 'Ce que vous avez vendu, donné ou jeté. Les tickets et l’historique sont gardés.', archiveEmpty: 'Rien ici pour l’instant.',

      nameLabel: 'Qu’avez-vous acheté ?', namePh: 'Machine à laver, téléphone, canapé…', storePh: 'Où vous l’avez acheté', roomPh: 'Cuisine, salon…',
      pickNone: 'Aucun', daysShort: '{n} jours', days: 'jours', months: 'mois', returnDaysAria: 'Délai de retour en jours', monthsAria: 'Garantie en mois',
      yearsShort: { one: '{n} an', other: '{n} ans' }, monthsShort: '{n} mois',
      extendedQ: 'Extension de garantie', extraMonths: 'Mois en plus', extraBy: 'Vendue par', extraByPh: 'Magasin ou assureur',
      prevReturn: 'Retour jusqu’au {date}', prevCover: 'couvert jusqu’au {date}',
      serialPh: 'Sur l’étiquette ou la boîte', notes: 'Notes', notesPh: 'Couleur, où est la boîte, ce que le vendeur a promis…',
      photoNext: 'Prendre le ticket en photo juste après', addItem: 'Ajouter', newItemTitle: 'Ajouter un achat', editItemTitle: 'Modifier', guessed: 'deviné',
      currency: 'Devise', added: '{name} ajouté', itemSaved: 'Enregistré',

      logTitle: 'Historique : {name}', kind_repair: 'Réparation', kind_claim: 'Réclamation', kind_note: 'Note',
      logWhatRepair: 'Qu’est-ce qui a été réparé ?', logWhatClaim: 'Qu’avez-vous demandé ?', logWhatNote: 'Note', date: 'Date', costLabel: 'Coût ({cur})',
      coveredQ: 'Pris en charge par la garantie', byWhom: 'Par qui', entryAdded: 'Ajouté à l’historique', entryRemoved: 'Ligne retirée',
      letGoTitle: '{name} est parti', letGoHint: 'Il quitte la liste mais garde ses tickets et son historique. Vous pourrez le remettre.',
      why_sold: 'Vendu', why_gave: 'Donné', why_threw: 'Jeté', why_lost: 'Perdu', why_replaced: 'Remplacé',
      archived: '{name} est parti', broughtBack: '{name} est de retour dans la liste',

      claimTitle: 'Réclamation : {name}',
      claimReturnOpen: 'Vous pouvez encore le rapporter jusqu’au {date}. Demander un remboursement ou un échange est souvent le plus rapide.',
      claimExpired: 'La garantie a pris fin le {date}. Vous pouvez quand même demander : certains magasins et marques aident malgré tout.',
      claimNone: 'Aucune garantie n’est notée pour celui-ci. Vous pouvez quand même demander au magasin.',
      problemLabel: 'Quel est le problème ?', problemPh: 'Il ne charge plus depuis une semaine.', askLabel: 'Ce que vous demandez',
      ask_repair: 'Réparation', ask_replace: 'Remplacement', ask_refund: 'Remboursement', msgLang: 'Langue du message', includeSerial: 'Mettre le numéro de série',
      logClaim: 'Noter cette réclamation dans l’historique', attachHint: 'Pensez à joindre la photo du ticket en l’envoyant.',
      copy: 'Copier', share: 'Partager', claimCopied: 'Message de réclamation copié', claimShared: 'Message de réclamation partagé',
      claimHello: 'Bonjour,', claimBought: 'Le {date}, j’ai acheté : {item}.', claimBoughtAt: 'Le {date}, j’ai acheté chez {store} : {item}.', claimPrice: 'Je l’ai payé {price}.',
      claimSerial: 'Numéro de série : {serial}.', claimCover: 'Il est sous garantie jusqu’au {date}.', claimLifetime: 'Il bénéficie d’une garantie à vie.',
      claimProblem: 'Le problème : {problem}', claimProblemPh: '[décrivez le problème]',
      claimAsk_repair: 'Pourriez-vous le réparer, s’il vous plaît ?', claimAsk_replace: 'Pourriez-vous le remplacer, s’il vous plaît ?', claimAsk_refund: 'Pourriez-vous me le rembourser ou me proposer un échange, s’il vous plaît ?',
      claimReceipt: 'Vous trouverez le ticket de caisse en pièce jointe.', claimThanks: 'Merci pour votre aide. Dans l’attente de votre réponse, je vous souhaite une bonne journée.',

      photoLimit: 'Jusqu’à {n} photos par achat', photoSaveFailed: 'Impossible de garder cette photo sur cet appareil', photoAdded: 'Photo du ticket ajoutée',
      photoRemoved: 'Photo retirée', photoBad: 'Ce fichier n’est pas une image lisible par ce navigateur', photoTooBig: 'Cette image est trop lourde',
      receiptOf: 'Ticket de {name}', prev: 'Précédente', next: 'Suivante', savePhoto: 'Enregistrer une copie', removePhoto: 'Retirer', photoNofM: 'Photo {n} sur {m}',

      theme: 'Apparence', theme_system: 'Comme l’appareil', theme_light: 'Clair', theme_dark: 'Sombre',
      mainCurrency: 'Devise principale', currencyHint: 'Utilisée pour les nouveaux achats et les exemples.',
      soonLabel: 'Me prévenir quand une garantie finit dans', soonHint: 'L’achat passe alors dans « À voir bientôt ».', returnSoonLabel: 'Me prévenir quand le délai de retour finit dans',
      dataTitle: 'Vos données', exportData: 'Enregistrer une sauvegarde', importData: 'Restaurer une sauvegarde', exportCSV: 'Exporter en tableur', eraseAll: 'Tout effacer',
      backupHint: 'La sauvegarde contient aussi les photos des tickets : elle permet de tout passer sur un autre appareil.',
      keysHint: 'Touches : N ajouter, H achats, C à venir, S bilan, / rechercher, Z annuler.',
      importBad: 'Ce fichier n’est pas une sauvegarde Keeply', importDone: { one: '{n} achat restauré', other: '{n} achats restaurés' },
      noDates: 'Aucune date à venir à ajouter', icsDone: { one: '{n} date enregistrée pour votre agenda', other: '{n} dates enregistrées pour votre agenda' },
      ics_return: 'Dernier jour pour rapporter : {name}', ics_warranty: 'Fin de garantie : {name}', ics_baseEnds: 'Fin de la garantie fabricant : {name}', ics_extraEnds: 'Fin de l’extension de garantie : {name}',
      eraseQ: 'Tout effacer ?', eraseHint: 'Tous vos achats, tickets et historiques quittent cet appareil. Vous pourrez annuler juste après.', erased: 'Tout est effacé',
      deleteQ: 'Supprimer {name} ?', deleteHint: 'Ses tickets et son historique partent aussi. Pour les garder, indiquez plutôt qu’il est parti.', deleted: '{name} supprimé',

      needName: 'Donnez-lui un nom', badDate: 'Vérifiez cette date', dateFuture: 'Cette date est dans le futur', badPrice: 'Vérifiez le prix',
      badMonths: 'Vérifiez le nombre de mois', extraLifetime: 'Une garantie à vie n’a pas besoin d’extension', badDays: 'Entre 0 et 365 jours',
      afterLog: 'L’historique a une ligne avant cette date', needText: 'Écrivez quelques mots', badCost: 'Vérifiez le coût', beforeBought: 'C’est avant la date d’achat',

      cat_phone: 'Téléphone et tablette', cat_computer: 'Ordinateur', cat_tv: 'TV et écran', cat_appliance: 'Électroménager', cat_kitchen: 'Cuisine', cat_audio: 'Audio',
      cat_camera: 'Photo', cat_gaming: 'Jeux vidéo', cat_furniture: 'Meubles', cat_tools: 'Outils', cat_clothes: 'Vêtements et sacs', cat_watch: 'Montres et bijoux',
      cat_bike: 'Vélo et trottinette', cat_baby: 'Bébé', cat_sport: 'Sport', cat_other: 'Autre'
    },

    ar: {
      pageTitle: 'Keeply: الفواتير والإرجاع والضمانات',
      tagline: 'الفواتير والإرجاع والضمانات',
      skipLink: 'انتقل إلى المحتوى', sections: 'الأقسام', language: 'اللغة', toggleTheme: 'التبديل بين الفاتح والداكن', settings: 'الإعدادات',
      close: 'إغلاق', cancel: 'إلغاء', undo: 'تراجع', undone: 'تم التراجع', save: 'حفظ', saveFailed: 'تعذّر الحفظ على هذا الجهاز',
      edit: 'تعديل', delete: 'حذف', tabThings: 'مشترياتي', tabComing: 'القادم', tabStats: 'الحصيلة', newItem: 'أضف مشترى',

      welcomeTitle: 'لا تضيّع أي ضمان بعد اليوم',
      welcomeHint: 'سجّل ما تشتريه في ثوانٍ والتقط صورة الفاتورة. ينبّهك Keeply حين تقترب مهلة الإرجاع من نهايتها أو حين يوشك الضمان أن ينتهي، ويكتب لك رسالة المطالبة حين يتعطّل شيء.',
      pitch1: 'آخر أيام الإرجاع ونهايات الضمان، وما يحتاجك في الأعلى',
      pitch2: 'صورة الفاتورة محفوظة مع كل مشترى، جاهزة لتعرضها في المتجر',
      pitch3: 'رسالة مطالبة واضحة للمتجر أو للشركة المصنّعة، بالعربية أو الفرنسية أو الإنجليزية',
      pitch4: 'الإصلاحات، وما وفّرته لك الضمانات، والتكلفة الحقيقية لكل شيء',
      addFirst: 'أضف أول مشترى', trySample: 'جرّب بأمثلة',
      privacyNote: 'كل شيء يبقى على هذا الجهاز، بما فيه الفواتير. لا حساب ولا تتبّع.',
      sampleLoaded: 'أُضيفت الأمثلة',

      homeTitle: 'مشترياتك',
      thingsN: { zero: 'لا شيء', one: 'مشترى واحد', two: 'مشتريان', few: '{n} مشتريات', many: '{n} مشترى', other: '{n} مشترى' },
      archivedN: { zero: 'لا شيء خرج', one: 'واحد خرج', two: 'اثنان خرجا', few: '{n} خرجت', many: '{n} خرجت', other: '{n} خرجت' },
      tileAct: 'تحتاجك قريبًا', tileCovered: 'تحت الضمان', tileCoveredValue: 'قيمة ما هو مضمون', tileReturns: 'ما زال إرجاعها ممكنًا',
      search: 'بحث', searchPh: 'ابحث باسم أو علامة أو رقم تسلسلي أو متجر أو غرفة', room: 'الغرفة', allRooms: 'كل الغرف', category: 'الفئة', allCats: 'الكل',
      group_act: 'تحتاجك قريبًا', group_return: 'ما زال إرجاعها ممكنًا', group_covered: 'تحت الضمان', group_expired: 'انتهى الضمان', group_none: 'بلا ضمان',
      noMatch: 'لا توجد نتائج.', allArchived: 'لا شيء هنا: كل ما أضفته خرج من القائمة.',
      photosN: { zero: 'لا صور', one: 'صورة فاتورة واحدة', two: 'صورتا فاتورة', few: '{n} صور فواتير', many: '{n} صورة فاتورة', other: '{n} صورة فاتورة' },
      pill_returnToday: 'آخر يوم للإرجاع', pill_returnBy: 'الإرجاع قبل {date}', pill_endsToday: 'ينتهي الضمان اليوم', pill_endsIn: 'ينتهي بعد {left}',
      pill_covered: 'باقٍ {left}', pill_ended: 'انتهى في {date}',
      lifetime: 'ضمان مدى الحياة', noWarranty: 'بلا ضمان', today: 'اليوم', tomorrow: 'غدًا',
      yearsN: { zero: '0 سنة', one: 'سنة', two: 'سنتان', few: '{n} سنوات', many: '{n} سنة', other: '{n} سنة' },
      monthsN: { zero: '0 شهر', one: 'شهر', two: 'شهران', few: '{n} أشهر', many: '{n} شهرًا', other: '{n} شهر' },
      daysN: { zero: '0 يوم', one: 'يوم', two: 'يومان', few: '{n} أيام', many: '{n} يومًا', other: '{n} يوم' },

      back: 'مشترياتك', backArchive: 'ما خرج',
      boughtAtOn: 'اشتُري من {store} في {date}', boughtOn: 'اشتُري في {date}',
      line_archived: '{why} في {date}.',
      line_returnToday: 'اليوم آخر يوم لإرجاعه.', line_return: 'يمكنك إرجاعه حتى {date} (باقٍ {left}).',
      line_none: 'لا ضمان على هذا.', line_lifetime: 'مضمون مدى الحياة.', line_expired: 'انتهى الضمان في {date}، منذ {ago}.',
      line_endsToday: 'ينتهي الضمان اليوم.', line_covered: 'مضمون حتى {date}، باقٍ {left}.',
      line_onExtended: 'انتهى ضمان المصنّع، والضمان الممدّد هو الذي يغطّيه الآن.', makerUntil: 'المصنّع حتى {date}',
      addPhoto: 'صورة الفاتورة', claimHelp: 'تعطّل شيء؟', logRepair: 'سجّل إصلاحًا', bringBack: 'أعده إلى القائمة',
      receipts: 'الفواتير والصور', addAnother: 'إضافة', openPhotoN: 'افتح الصورة {n}', photoMissing: 'الصورة غير موجودة على هذا الجهاز',
      noPhotos: 'لا فاتورة بعد. صوّرها الآن: المتاجر تطلبها غالبًا قبل أي شيء.',
      photosMemoryOnly: 'هذا المتصفّح لا يحتفظ بالصور، فستختفي عند إغلاق الصفحة. احفظ نسخة احتياطية لتبقى.',
      brand: 'العلامة', model: 'الطراز', serial: 'الرقم التسلسلي', store: 'المتجر', bought: 'تاريخ الشراء', price: 'السعر',
      returnWindow: 'مهلة الإرجاع',
      returnUntil: { zero: '0 يوم، حتى {date}', one: 'يوم واحد، حتى {date}', two: 'يومان، حتى {date}', few: '{n} أيام، حتى {date}', many: '{n} يومًا، حتى {date}', other: '{n} يوم، حتى {date}' },
      warranty: 'الضمان', warrantyUntil: '{len}، حتى {date}', extended: 'ضمان ممدّد',
      ownCost: 'التكلفة الحقيقية', ownCostLine: '{total} في المجموع، أي نحو {month} في الشهر', saved: 'ما وفّره الضمان', details: 'التفاصيل',
      copySerial: 'انسخ الرقم التسلسلي', serialCopied: 'نُسخ الرقم التسلسلي',
      historyTitle: 'الإصلاحات والمطالبات', addEntry: 'إضافة', ev_bought: 'الشراء', ev_boughtAt: 'الشراء من {store}',
      ev_repair: 'إصلاح', ev_claim: 'مطالبة', ev_note: 'ملاحظة', ev_covered: '{amount} على الضمان', ev_coveredFree: 'على الضمان', ev_paid: 'دفعتَ {amount}',
      removeEntry: 'احذف هذا السطر', letGo: 'خرج من عندي', deleteItem: 'حذف',

      comingTitle: 'القادم', comingHint: 'آخر أيام الإرجاع ونهايات الضمان خلال الأشهر الاثني عشر القادمة.', exportICS: 'أضف إلى التقويم',
      endingChart: 'الضمانات التي تنتهي كل شهر',
      endsN: { zero: 'لا شيء ينتهي', one: 'واحد ينتهي', two: 'اثنان ينتهيان', few: '{n} تنتهي', many: '{n} تنتهي', other: '{n} تنتهي' },
      nothingComing: 'لا شيء ينتهي خلال الأشهر الاثني عشر القادمة.',
      tl_return: 'آخر يوم للإرجاع', tl_warranty: 'نهاية الضمان', tl_baseEnds: 'نهاية ضمان المصنّع، ويبدأ الضمان الممدّد', tl_extraEnds: 'نهاية الضمان الممدّد',
      inDays: { zero: 'اليوم', one: 'بعد يوم', two: 'بعد يومين', few: 'بعد {n} أيام', many: 'بعد {n} يومًا', other: 'بعد {n} يوم' },

      statsTitle: 'الحصيلة', statsHint: 'ما تملكه، ومدى تغطيته، وما كلّفته الإصلاحات.',
      tileAll: 'مشتريات مسجّلة', tileValue: 'أنفقتها على ما زال عندك', tileSaved: 'وفّرتها الضمانات', tileRepairs: 'دفعتها في الإصلاحات',
      mixTitle: 'كيف تُغطّى مشترياتك', mix_covered: 'مضمونة', mix_endingSoon: 'تنتهي قريبًا', mix_lifetime: 'مدى الحياة', mix_expired: 'منتهية', mix_none: 'بلا ضمان',
      avgWarranty: 'متوسط الضمان: {len}.', spentByYear: 'الإنفاق في كل سنة ({cur})', otherCurrencies: 'المشتريات بعملات أخرى ليست في هذا الرسم.',
      byCategory: 'حسب الفئة', repairsTitle: 'الإصلاحات', repairsLine: '{r} و{c} حتى الآن.',
      repairsN: { zero: 'لا إصلاحات', one: 'إصلاح واحد', two: 'إصلاحان', few: '{n} إصلاحات', many: '{n} إصلاحًا', other: '{n} إصلاح' },
      claimsN: { zero: 'لا مطالبات', one: 'مطالبة واحدة', two: 'مطالبتان', few: '{n} مطالبات', many: '{n} مطالبة', other: '{n} مطالبة' },
      seeArchive: { zero: 'ما خرج', one: 'اعرض ما خرج (واحد)', two: 'اعرض ما خرج (اثنان)', few: 'اعرض ما خرج ({n})', many: 'اعرض ما خرج ({n})', other: 'اعرض ما خرج ({n})' },
      archiveTitle: 'ما خرج', archiveHint: 'ما بعته أو أهديته أو رميته. فواتيره وسجلّه محفوظة.', archiveEmpty: 'لا شيء هنا بعد.',

      nameLabel: 'ماذا اشتريت؟', namePh: 'غسالة، هاتف، أريكة…', storePh: 'من أين اشتريته', roomPh: 'المطبخ، الصالون…',
      pickNone: 'بلا', daysShort: '{n} يوم', days: 'يوم', months: 'شهر', returnDaysAria: 'مهلة الإرجاع بالأيام', monthsAria: 'الضمان بالأشهر',
      yearsShort: { zero: '0 سنة', one: 'سنة', two: 'سنتان', few: '{n} سنوات', many: '{n} سنة', other: '{n} سنة' }, monthsShort: '{n} شهر',
      extendedQ: 'ضمان ممدّد', extraMonths: 'أشهر إضافية', extraBy: 'من باعه', extraByPh: 'المتجر أو شركة التأمين',
      prevReturn: 'الإرجاع حتى {date}', prevCover: 'مضمون حتى {date}',
      serialPh: 'على الملصق أو العلبة', notes: 'ملاحظات', notesPh: 'اللون، مكان العلبة، ما وعد به البائع…',
      photoNext: 'صوّر الفاتورة بعد ذلك مباشرة', addItem: 'إضافة', newItemTitle: 'أضف مشترى', editItemTitle: 'تعديل', guessed: 'مقترحة',
      currency: 'العملة', added: 'أُضيف {name}', itemSaved: 'تم الحفظ',

      logTitle: 'سجلّ {name}', kind_repair: 'إصلاح', kind_claim: 'مطالبة', kind_note: 'ملاحظة',
      logWhatRepair: 'ما الذي أُصلح؟', logWhatClaim: 'ماذا طلبت؟', logWhatNote: 'الملاحظة', date: 'التاريخ', costLabel: 'التكلفة ({cur})',
      coveredQ: 'على حساب الضمان', byWhom: 'من قام به', entryAdded: 'أُضيف إلى السجلّ', entryRemoved: 'حُذف السطر',
      letGoTitle: 'خروج {name}', letGoHint: 'يخرج من القائمة ويحتفظ بفواتيره وسجلّه. يمكنك إعادته لاحقًا.',
      why_sold: 'بِيع', why_gave: 'أُهدي', why_threw: 'رُمي', why_lost: 'ضاع', why_replaced: 'استُبدل',
      archived: 'خرج {name} من القائمة', broughtBack: 'عاد {name} إلى القائمة',

      claimTitle: 'مطالبة بخصوص {name}',
      claimReturnOpen: 'ما زال بإمكانك إرجاعه حتى {date}. طلب الاسترداد أو الاستبدال هو غالبًا أسرع طريق.',
      claimExpired: 'انتهى الضمان في {date}. يمكنك أن تطلب مع ذلك: بعض المتاجر والشركات تساعد رغم ذلك.',
      claimNone: 'لا ضمان مسجّل لهذا. يمكنك أن تسأل المتجر مع ذلك.',
      problemLabel: 'ما المشكلة؟', problemPh: 'توقّف عن الشحن بعد أسبوع.', askLabel: 'ما تطلبه',
      ask_repair: 'إصلاح', ask_replace: 'استبدال', ask_refund: 'استرداد المبلغ', msgLang: 'لغة الرسالة', includeSerial: 'أضف الرقم التسلسلي',
      logClaim: 'سجّل هذه المطالبة في السجلّ', attachHint: 'لا تنسَ إرفاق صورة الفاتورة عند الإرسال.',
      copy: 'نسخ', share: 'مشاركة', claimCopied: 'نُسخت رسالة المطالبة', claimShared: 'شُوركت رسالة المطالبة',
      claimHello: 'السلام عليكم،', claimBought: 'اشتريت بتاريخ {date}: {item}.', claimBoughtAt: 'اشتريت من {store} بتاريخ {date}: {item}.', claimPrice: 'دفعت {price}.',
      claimSerial: 'الرقم التسلسلي: {serial}.', claimCover: 'وهو تحت الضمان حتى {date}.', claimLifetime: 'وعليه ضمان مدى الحياة.',
      claimProblem: 'المشكلة: {problem}', claimProblemPh: '[صف المشكلة]',
      claimAsk_repair: 'أرجو منكم إصلاحه.', claimAsk_replace: 'أرجو منكم استبداله.', claimAsk_refund: 'أرجو منكم استرداد المبلغ أو استبداله.',
      claimReceipt: 'تجدون صورة الفاتورة مرفقة.', claimThanks: 'شكرًا على مساعدتكم، وفي انتظار ردّكم.',

      photoLimit: 'حتى {n} صورة لكل مشترى', photoSaveFailed: 'تعذّر حفظ هذه الصورة على هذا الجهاز', photoAdded: 'أُضيفت صورة الفاتورة',
      photoRemoved: 'حُذفت الصورة', photoBad: 'هذا الملف ليس صورة يقرؤها هذا المتصفّح', photoTooBig: 'هذه الصورة كبيرة جدًا',
      receiptOf: 'فاتورة {name}', prev: 'السابقة', next: 'التالية', savePhoto: 'احفظ نسخة', removePhoto: 'احذف', photoNofM: 'الصورة {n} من {m}',

      theme: 'المظهر', theme_system: 'مثل الجهاز', theme_light: 'فاتح', theme_dark: 'داكن',
      mainCurrency: 'العملة الرئيسية', currencyHint: 'تُستعمل للمشتريات الجديدة وللأمثلة.',
      soonLabel: 'نبّهني حين ينتهي الضمان خلال', soonHint: 'ينتقل المشترى حينها إلى «تحتاجك قريبًا».', returnSoonLabel: 'نبّهني حين تنتهي مهلة الإرجاع خلال',
      dataTitle: 'بياناتك', exportData: 'احفظ نسخة احتياطية', importData: 'استرجع نسخة احتياطية', exportCSV: 'صدّر إلى جدول', eraseAll: 'امسح كل شيء',
      backupHint: 'النسخة الاحتياطية تحوي صور الفواتير أيضًا، فيمكنك نقل كل شيء إلى جهاز آخر.',
      keysHint: 'المفاتيح: N إضافة، H المشتريات، C القادم، S الحصيلة، / بحث، Z تراجع.',
      importBad: 'هذا الملف ليس نسخة احتياطية من Keeply',
      importDone: { zero: 'لم يُسترجع شيء', one: 'استُرجع مشترى واحد', two: 'استُرجع مشتريان', few: 'استُرجعت {n} مشتريات', many: 'استُرجع {n} مشترى', other: 'استُرجع {n} مشترى' },
      noDates: 'لا تواريخ قادمة لإضافتها',
      icsDone: { zero: 'لا تواريخ', one: 'حُفظ تاريخ واحد لتقويمك', two: 'حُفظ تاريخان لتقويمك', few: 'حُفظت {n} تواريخ لتقويمك', many: 'حُفظ {n} تاريخًا لتقويمك', other: 'حُفظ {n} تاريخ لتقويمك' },
      ics_return: 'آخر يوم لإرجاع {name}', ics_warranty: 'نهاية ضمان {name}', ics_baseEnds: 'نهاية ضمان المصنّع: {name}', ics_extraEnds: 'نهاية الضمان الممدّد: {name}',
      eraseQ: 'أتمسح كل شيء؟', eraseHint: 'تُمسح كل مشترياتك وفواتيرك وسجلّاتها من هذا الجهاز. يمكنك التراجع بعدها مباشرة.', erased: 'مُسح كل شيء',
      deleteQ: 'أتحذف {name}؟', deleteHint: 'تُحذف فواتيره وسجلّه أيضًا. لتحتفظ بها، اختر «خرج من عندي» بدلًا من الحذف.', deleted: 'حُذف {name}',

      needName: 'أعطه اسمًا', badDate: 'تحقّق من هذا التاريخ', dateFuture: 'هذا التاريخ في المستقبل', badPrice: 'تحقّق من السعر',
      badMonths: 'تحقّق من عدد الأشهر', extraLifetime: 'ضمان مدى الحياة لا يحتاج إلى تمديد', badDays: 'بين 0 و365 يومًا',
      afterLog: 'في السجلّ سطر قبل هذا التاريخ', needText: 'اكتب بضع كلمات', badCost: 'تحقّق من التكلفة', beforeBought: 'هذا قبل تاريخ الشراء',

      cat_phone: 'هاتف ولوحي', cat_computer: 'حاسوب', cat_tv: 'تلفاز وشاشة', cat_appliance: 'أجهزة منزلية', cat_kitchen: 'مطبخ', cat_audio: 'صوتيات',
      cat_camera: 'تصوير', cat_gaming: 'ألعاب', cat_furniture: 'أثاث', cat_tools: 'أدوات', cat_clothes: 'ملابس وحقائب', cat_watch: 'ساعات ومجوهرات',
      cat_bike: 'دراجة وسكوتر', cat_baby: 'رضّع', cat_sport: 'رياضة', cat_other: 'أخرى'
    }
  };

  // Rooms offered while typing, and examples, so the app can be tried before adding your own.
  var ROOMS = {
    en: ['Living room', 'Kitchen', 'Office', 'Garage', 'Bedroom', 'Bathroom'],
    fr: ['Salon', 'Cuisine', 'Bureau', 'Garage', 'Chambre', 'Salle de bain'],
    ar: ['الصالون', 'المطبخ', 'المكتب', 'المرآب', 'غرفة النوم', 'الحمّام']
  };
  var SHOPS = { store1: 'TechCity', store2: 'Maison Électro', store3: 'SoundBox', store4: 'Casa Home', store5: 'Brico Pro' };
  var SAMPLE = {
    en: { phone: 'Phone', washer: 'Washing machine', headphones: 'Wireless headphones', laptop: 'Laptop', fridge: 'Fridge', pan: 'Frying pan', sofa: 'Corner sofa',
      drill: 'Cordless drill', oldPhone: 'Old phone', service: 'Repair shop', washerNote: 'The box is in the storage room.', washerClaim: 'The drum makes a loud noise',
      washerFix: 'Drum bearing replaced', fridgeFix: 'Door seal replaced', receiptWarranty: 'Warranty: see conditions in store', receiptTotal: 'TOTAL', receiptThanks: 'Thank you for your visit' },
    fr: { phone: 'Téléphone', washer: 'Machine à laver', headphones: 'Casque sans fil', laptop: 'Ordinateur portable', fridge: 'Réfrigérateur', pan: 'Poêle', sofa: 'Canapé d’angle',
      drill: 'Perceuse sans fil', oldPhone: 'Ancien téléphone', service: 'Réparateur', washerNote: 'La boîte est dans le débarras.', washerClaim: 'Le tambour fait un bruit fort',
      washerFix: 'Roulement du tambour changé', fridgeFix: 'Joint de porte changé', receiptWarranty: 'Garantie : voir conditions en magasin', receiptTotal: 'TOTAL', receiptThanks: 'Merci de votre visite' },
    ar: { phone: 'هاتف', washer: 'غسالة', headphones: 'سماعات لاسلكية', laptop: 'حاسوب محمول', fridge: 'ثلاجة', pan: 'مقلاة', sofa: 'أريكة زاوية',
      drill: 'مثقاب لاسلكي', oldPhone: 'الهاتف القديم', service: 'محلّ التصليح', washerNote: 'العلبة في المخزن.', washerClaim: 'الحوض يُصدر صوتًا عاليًا',
      washerFix: 'تبديل محمل الحوض', fridgeFix: 'تبديل مطاط الباب', receiptWarranty: 'الضمان: انظر الشروط في المتجر', receiptTotal: 'المجموع', receiptThanks: 'شكرًا لزيارتكم' }
  };

  var rules = {};
  function pluralForm(lang, n) {
    var loc = (LANGS[lang] || LANGS.en).locale;
    if (!rules[loc]) {
      try { rules[loc] = new Intl.PluralRules(loc); } catch (e) { rules[loc] = { select: function (x) { return x === 1 ? 'one' : 'other'; } }; }
    }
    return rules[loc].select(n);
  }

  function t(lang, key, vars) {
    var table = STRINGS[lang] || STRINGS.en;
    var v = key in table ? table[key] : STRINGS.en[key];
    if (v === undefined) return key;
    if (typeof v === 'object') {
      var n = vars && typeof vars.n === 'number' ? vars.n : 0;
      v = v[pluralForm(lang in STRINGS ? lang : 'en', n)] || v.other;
    }
    if (vars) v = v.replace(/\{(\w+)\}/g, function (m, k) { return k in vars ? vars[k] : m; });
    return v;
  }

  function detect(list) {
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i] || '').slice(0, 2).toLowerCase();
      if (LANGS[code]) return code;
    }
    return 'en';
  }

  function sample(lang) { return Object.assign({ rooms: ROOMS[lang] || ROOMS.en }, SHOPS, SAMPLE[lang] || SAMPLE.en); }
  function rooms(lang) { return (ROOMS[lang] || ROOMS.en).slice(); }

  return { LANGS: LANGS, STRINGS: STRINGS, t: t, detect: detect, sample: sample, rooms: rooms };
});
