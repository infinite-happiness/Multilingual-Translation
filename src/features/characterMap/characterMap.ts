/**
 * The character map, shared by search and audiobooks.
 *
 * char: the standard form.
 * matches: what search treats as equal to char. A string lists single characters, a list holds whole words or phrases.
 * speech: what audiobooks say or write instead of char and matches. An entry without it only affects search.
 * amb: the replacement is ambiguous and needs a manual check, always or when the surrounding text passes the pattern.
 */
export type CharacterEntry = {
  char: string
  matches?: string | string[]
  speech?: string
  amb?: boolean | RegExp
}

type CharacterList = Record<string, CharacterEntry>

const punctuation: CharacterList = {
  apostrophe: { char: "'", matches: '’´`′ʼ', speech: "'" },
  singleQuote: { char: "'", matches: '‘‚‛‹›', speech: "'" },
  doubleQuote: { char: '"', matches: '“”„‟«»″', speech: '' },
  dash: { char: '-', matches: '—‐‑‒―−', speech: '-', amb: /^([^\p{L}]-.*|.*-[^\p{L}])$/u },
  enDash: { char: '-', matches: '–', speech: ',', amb: true },
  ellipsis: { char: '...', matches: '…', speech: '.' },
  space: { char: ' ', matches: '\u00A0\u2009\u202F', speech: ' ' },
  // Soft hyphen and zero width space, written as codes because they cannot be seen
  invisible: { char: '', matches: '\u00AD\u200B', speech: '' },
  doubleSpace: { char: '  ', speech: ' ' },
  excl: { char: '!', speech: '.' },
  lpar: { char: '(', speech: ',' },
  rpar: { char: ')', speech: ',' },
  plus: { char: '+', speech: 'plus', amb: true },
  comma: { char: ',', speech: ',' },
  period: { char: '.', speech: '.' },
  colon: { char: ':', speech: ',' },
  semi: { char: ';', speech: ',' },
  equals: { char: '=', speech: ' equals ', amb: true },
  quest: { char: '?', speech: '?' },
  lsqb: { char: '[', speech: ',' },
  rsqb: { char: ']', speech: ',' },
  lowbar: { char: '_', speech: ' ' },
  // Kept, to be turned into silence breaks
  tilde: { char: '~', speech: '~' },
  percnt: { char: '%', speech: ' per cent', amb: true },
  amp: { char: '&', speech: ' and ', amb: true },
  ast: { char: '*', speech: '', amb: true },
  sol: { char: '/', speech: ' ', amb: true },
  rdquoEntity: { char: '&rdquo;', speech: '' },
}

const letters: CharacterList = {
  // Precomposed letter to letter followed by the combining accent
  Aacute: { char: 'Á', speech: 'Á' },
  aacute: { char: 'á', speech: 'á' },
  uacute: { char: 'ú', speech: 'ú' },
  racute: { char: 'ŕ', speech: 'ŕ' },
  // Combining marks, written as codes because they cannot be seen on their own
  uci: { char: '\u0301', speech: '\u0301' },
  nici: { char: '\u032D', speech: '\u032D' },
}

const abbreviations: CharacterList = {
  acarya: { char: 'Ác.', matches: ['Ácárya'], speech: 'Ácárya' },
  answer: { char: 'Ans.', matches: ['answer'], speech: 'Answer.', amb: true },
  circa: { char: 'c.', speech: 'c.', amb: true },
  forExample: { char: 'e.g.', matches: ['for example'], speech: 'for example, ' },
  etCetera: { char: 'etc.', matches: ['et cetera'], speech: 'et cetera, ' },
  thatIs: { char: 'i.e.', matches: ['that is'], speech: 'that is, ' },
  north: { char: 'N.', matches: ['north'], speech: 'North', amb: true },
  notAvailableUpper: { char: 'N/A', matches: ['not available'], speech: 'not available' },
  notAvailableLower: { char: 'n/a', matches: ['not available'], speech: 'not available' },
  question: { char: 'Q.', matches: ['question'], speech: 'question', amb: true },
  plural: { char: 'pl.', matches: ['plural'], speech: 'plural' },
  postMeridiem: { char: 'P. M.', matches: ['PM'], speech: 'PM' },
  versus: { char: 'vs.', matches: ['versus'], speech: 'versus' },
  doctor: { char: 'Dr.', matches: ['doctor'], speech: 'doctor' },
}

const wordsAndPhrases: CharacterList = {
  ananda: { char: 'Ananda', speech: 'Ánanda' },
  anandaMarga: { char: 'Ananda Marga', speech: 'Ánanda-Márga' },
  anandaMargaAccented: { char: 'Ánanda Márga', speech: 'Ánanda-Márga' },
  anandaMargii: { char: 'Ananda Margii', speech: 'Ánanda-Márgii' },
  anandaMargiiAccented: { char: 'Ánanda Márgii', speech: 'Ánanda-Márgii' },
  anandaMargiis: { char: 'Ananda Margiis', speech: 'Ánanda-Márgiis' },
  anandaMargiisAccented: { char: 'Ánanda Márgiis', speech: 'Ánanda-Márgiis' },
  anandamurti: { char: 'Anandamurti', speech: 'Ánandamúrti' },
  anandamurtijii: { char: 'Anandamurtijii', speech: 'Ánandamúrtijii' },
  anandamurtiRdquo: { char: 'Ánandamúrti&rdquo;', speech: 'Ánandamúrti' },
  bolsterRdquo: { char: 'bolster&rdquo;', speech: 'bolster' },
  dosAndDonts: { char: 'dos and don’ts', speech: 'doos and donts', amb: true },
  dosAndDontsQuoted: { char: 'dos&rdquo; and “don’ts', speech: 'doos and donts', amb: true },
  krsna: { char: 'Krsna', speech: 'Krśńa' },
  ksatriya: { char: 'ksatriya', speech: 'kśatriya' },
  mahabharataLower: { char: 'mahabharata', speech: 'mahábhárata' },
  mahabharata: { char: 'Mahabharata', speech: 'Mahábhárata' },
  sarkar: { char: 'Prabhat Ranjan Sarkar', speech: 'Prabhát-Raiṋjan-Sarkár' },
  sarkarAccented: { char: 'Prabhát Raiṋjan Sarkár', speech: 'Prabhát-Raiṋjan-Sarkár' },
  shriiKrsna: { char: 'Shrii Krśńa', speech: 'Shrii-Krśńa' },
  shriiSarkar: { char: 'Shrii Prabhat Ranjan Sarkar', speech: 'Shrii-Prabhát-Raiṋjan-Sarkár' },
  shriiSarkarAccented: { char: 'Shrii Prabhát Raiṋjan Sarkár', speech: 'Shrii-Prabhát-Raiṋjan-Sarkár' },
  shriiAnandamurti: { char: 'Shrii Shrii Anandamurti', speech: 'Shrii-Shrii-Ánandamúrti' },
  shriiAnandamurtiAccented: { char: 'Shrii Shrii Ánandamúrti', speech: 'Shrii-Shrii-Ánandamúrti' },
  shriiAnandamurtijii: { char: 'Shrii Shrii Anandamurtijii', speech: 'Shrii-Shrii-Ánandamúrtijii' },
  shriiAnandamurtijiiAccented: { char: 'Shrii Shrii Ánandamúrtijii', speech: 'Shrii-Shrii-Ánandamúrtijii' },
  tattvika: { char: 'tattvika', speech: 'táttvika' },
  tattvikaUpper: { char: 'Tattvika', speech: 'Táttvika' },
  tattvikas: { char: 'tattvikas', speech: 'táttvikas' },
  tattvikasUpper: { char: 'Tattvikas', speech: 'Táttvikas' },
  tattvikasRdquo: { char: 'Táttvikas&rdquo;', speech: 'Táttvikas' },
}

const numbers: CharacterList = {
  one: { char: '1', matches: ['one'] },
  two: { char: '2', matches: ['two'] },
  three: { char: '3', matches: ['three'] },
  four: { char: '4', matches: ['four'] },
  five: { char: '5', matches: ['five'] },
  six: { char: '6', matches: ['six'] },
  seven: { char: '7', matches: ['seven'] },
  eight: { char: '8', matches: ['eight'] },
  nine: { char: '9', matches: ['nine'] },
  ten: { char: '10', matches: ['ten'] },
  eleven: { char: '11', matches: ['eleven'] },
  twelve: { char: '12', matches: ['twelve'] },
  thirteen: { char: '13', matches: ['thirteen'] },
  fourteen: { char: '14', matches: ['fourteen'] },
  fifteen: { char: '15', matches: ['fifteen'] },
  sixteen: { char: '16', matches: ['sixteen'] },
  seventeen: { char: '17', matches: ['seventeen'] },
  eighteen: { char: '18', matches: ['eighteen'] },
  nineteen: { char: '19', matches: ['nineteen'] },
  twenty: { char: '20', matches: ['twenty'] },
  thirty: { char: '30', matches: ['thirty'] },
  forty: { char: '40', matches: ['forty'] },
  fifty: { char: '50', matches: ['fifty'] },
  sixty: { char: '60', matches: ['sixty'] },
  seventy: { char: '70', matches: ['seventy'] },
  eighty: { char: '80', matches: ['eighty'] },
  ninety: { char: '90', matches: ['ninety'] },
  hundred: { char: '100', matches: ['one hundred', 'hundred'] },
  thousand: { char: '1000', matches: ['one thousand', 'thousand', '1,000', '1 000', '1, 000'] },

  first: { char: '1st', matches: ['first'], speech: 'first' },
  second: { char: '2nd', matches: ['second'], speech: 'second' },
  third: { char: '3rd', matches: ['third'], speech: 'third' },
  fourth: { char: '4th', matches: ['fourth'], speech: 'fourth' },
  fifth: { char: '5th', matches: ['fifth'], speech: 'fifth' },
  sixth: { char: '6th', matches: ['sixth'], speech: 'sixth' },
  seventh: { char: '7th', matches: ['seventh'], speech: 'seventh' },
  eighth: { char: '8th', matches: ['eighth'], speech: 'eighth' },
  ninth: { char: '9th', matches: ['ninth'], speech: 'ninth' },
  tenth: { char: '10th', matches: ['tenth'], speech: 'tenth' },
  eleventh: { char: '11th', matches: ['eleventh'], speech: 'eleventh' },
  twelfth: { char: '12th', matches: ['twelfth'], speech: 'twelfth' },
  thirteenth: { char: '13th', matches: ['thirteenth'] },
  fourteenth: { char: '14th', matches: ['fourteenth'] },
  fifteenth: { char: '15th', matches: ['fifteenth'] },
  sixteenth: { char: '16th', matches: ['sixteenth'], speech: 'sixteenth' },
  seventeenth: { char: '17th', matches: ['seventeenth'] },
  eighteenth: { char: '18th', matches: ['eighteenth'] },
  nineteenth: { char: '19th', matches: ['nineteenth'] },
  twentieth: { char: '20th', matches: ['twentieth'] },
  twentyFirst: { char: '21st', matches: ['twenty first', 'twenty-first'], speech: 'twenty first' },
  thirtieth: { char: '30th', matches: ['thirtieth'] },
  fortieth: { char: '40th', matches: ['fortieth'] },
  fiftieth: { char: '50th', matches: ['fiftieth'] },
  sixtieth: { char: '60th', matches: ['sixtieth'] },
  seventieth: { char: '70th', matches: ['seventieth'] },
  eightieth: { char: '80th', matches: ['eightieth'] },
  ninetieth: { char: '90th', matches: ['ninetieth'] },
  hundredth: { char: '100th', matches: ['hundredth'] },

  thousandSuffix: { char: ', 000', speech: ' thousand', amb: true },
  // Numbers such as 1,200 often need to be fixed manually
  doubleZero: { char: '00', speech: '00', amb: true },

  // Footnote numbers
  footnote1: { char: '( 1 )', speech: '' },
  footnote2: { char: '( 2 )', speech: '' },
  footnote3: { char: '( 3 )', speech: '' },
  footnote4: { char: '( 4 )', speech: '' },
  footnote5: { char: '( 5 )', speech: '' },
  footnote6: { char: '( 6 )', speech: '' },
  footnote7: { char: '( 7 )', speech: '' },
  footnote8: { char: '( 8 )', speech: '' },
  footnote9: { char: '( 9 )', speech: '' },
  footnote10: { char: '( 10 )', speech: '' },
  footnote11: { char: '( 11 )', speech: '' },
  footnote12: { char: '( 12 )', speech: '' },
  footnote13: { char: '( 13 )', speech: '' },
  footnote14: { char: '( 14 )', speech: '' },
  footnote15: { char: '( 15 )', speech: '' },
  footnote16: { char: '( 16 )', speech: '' },
  footnote17: { char: '( 17 )', speech: '' },
  footnote18: { char: '( 18 )', speech: '' },
  footnote19: { char: '( 19 )', speech: '' },
  footnote20: { char: '( 20 )', speech: '' },

  // Verse numbers in Ananda Sutram
  sutra1: { char: '1-', speech: '1 ' },
  sutra2: { char: '2-', speech: '2 ' },
  sutra3: { char: '3-', speech: '3 ' },
  sutra4: { char: '4-', speech: '4 ' },
  sutra5: { char: '5-', speech: '5 ' },
}

/**
 * Accents are combining marks in every replacement, and in every char except those of the letters list, which are single
 * characters. Set here, since the two forms look the same and editors may turn one into the other.
 */
const withAccentForm = (list: CharacterList, charForm: 'NFC' | 'NFD'): CharacterEntry[] =>
  Object.values(list).map((entry) => ({
    ...entry,
    char: entry.char.normalize(charForm),
    speech: entry.speech?.normalize('NFD'),
  }))

export const characterEntries: CharacterEntry[] = [
  ...withAccentForm(punctuation, 'NFD'),
  ...withAccentForm(letters, 'NFC'),
  ...withAccentForm(abbreviations, 'NFD'),
  ...withAccentForm(wordsAndPhrases, 'NFD'),
  ...withAccentForm(numbers, 'NFD'),
]
