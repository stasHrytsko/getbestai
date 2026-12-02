/* ─────────────────────────────────────────────────────────────
   UI strings: English and Ukrainian.
   Units come in two forms: `one` (per one, "за розмову") and
   `many` (counts, "розмов на день").
───────────────────────────────────────────────────────────── */

export const UI_LANGS = [
  { id: 'en', label: 'EN', locale: 'en-US' },
  { id: 'uk', label: 'UA', locale: 'uk-UA' },
];

const cap = s => s[0].toUpperCase() + s.slice(1);

const en = {
  pageTitle: 'GetBestAI — AI agent vs people cost calculator',
  units: {
    conversation: { one: 'conversation', many: 'conversations' },
    call:         { one: 'call',         many: 'calls' },
    document:     { one: 'document',     many: 'documents' },
    report:       { one: 'report',       many: 'reports' },
    text:         { one: 'text',         many: 'texts' },
    task:         { one: 'task',         many: 'tasks' },
  },

  heroEyebrow: 'AI agent vs people · cost calculator',
  heroTitle: 'Should an AI agent do this work?',
  heroTitle2: 'And if so, which one.',
  heroLead: "Describe the work in a few numbers. You get a straight answer: how much an AI agent saves each month and which one to use, or why it doesn't pay off. The staff time an agent still needs for handoffs and checks is counted too.",
  ctaDescribe: 'Describe the work',
  ctaAnswer: 'See the answer',

  step: 'Step',
  s1: 'Describe the work',
  typeOfWork: 'Type of work', typeOfWorkHint: 'fills in sensible defaults',
  perDay: m => `${cap(m)} per day`,
  staffCost: 'Staff cost per hour', staffCostHint: 'with taxes',
  minutesPer: u => `Minutes per ${u}`, minutesPerHint: 'for a person',
  refineOpen: 'Refine the estimate', refineClose: 'Hide the details',
  refineHint: 'Message length, instructions, which AI, checks and fixed costs. The defaults already fit the type of work.',

  s2: 'Details of the work',
  howWork: 'How the work happens',
  shapeDialog: 'Conversation', shapeDialogHint: 'back-and-forth with a customer',
  shapeSingle: 'One-off task', shapeSingleHint: 'one document in, one result out',
  textLang: 'Language', textLangHint: 'others cost a bit more',
  days: 'Working days a month',
  turns: 'Customer messages per conversation', turnsHint: 'the AI replies to each',
  msgLen: 'Typical message length',
  docSize: 'Size of each document',
  resSize: 'Size of each result',
  instr: "How detailed the AI's instructions are", instrHint: 'rules, tone, steps',
  ref: 'Info the AI looks up for each answer', refHint: 'price list, policies',

  s3: 'Which AI',
  modeAuto: 'Let the calculator pick', modeAutoHint: 'the best option for the task',
  modeManual: 'Pick models myself', modeManualHint: 'up to three',
  hard: 'How hard is the task?', hardHint: 'harder tasks need a stronger AI',

  includesTitle: 'What this covers',
  presetInfo: {
    chat_support: [
      'Common questions: hours, delivery, prices',
      'Order and delivery status',
      'Returns and exchanges by the rules',
      'Handing complex cases to a person',
    ],
    booking_sales: [
      'Booking and rescheduling appointments',
      'Helping pick a product or service',
      'Price and availability questions',
      'Collecting contact details and leads',
    ],
    call_analysis: [
      'Checking calls against a script or checklist',
      'Scoring the operator',
      'Flagging complaints and risks',
      'A short verdict per call',
    ],
    documents: [
      'Invoices, receipts, contracts, forms',
      'Pulling out amounts, dates, details',
      'Checking against rules, spotting errors',
      'Entering the data into CRM or accounting',
    ],
    reports: [
      'Summaries of meetings and calls',
      'Weekly and monthly reports from data and notes',
      'Document analysis with conclusions',
      'Every report checked by a person',
    ],
    translation: [
      'Documents, emails, product cards',
      'Keeping terminology and tone',
      'Spot checks by a person',
    ],
    custom: [
      'Any task not listed above',
      'Set the details under "Refine the estimate"',
    ],
  },
  modelN: i => `Model ${i}: choose…`,

  s4: 'Reality check',
  resToday: 'Results today', resTodayHint: 'sale, booking, solved',
  resAi: 'Results with AI',
  handoff: 'Passed to a person',
  checked: 'Checked by a person',
  checkMin: 'Minutes per check',
  redo: 'Extra for redos', redoHint: "AI's second tries",
  fixed: 'Fixed costs',
  sfxHour: '$/h', sfxMin: 'min', sfxMonth: '$/mo',

  answerEyebrow: 'The answer',
  answerTitle: 'AI agent or people?',
  loading: 'Loading AI prices…',
  chooseOne: 'Choose at least one model.',
  noneStrong: 'No AI with a known price is strong enough for this task.',
  worth: 'Worth it', notWorth: 'Not worth it yet',
  optionsCompared: 'The options compared',
  peopleToday: 'People only · today',
  perMonth: '/ month',
  perUnit: u => `Per ${u}`,
  perResult: 'Per successful result',
  unitsPerMonth: m => `${cap(m)} per month`,
  staffNeeded: 'People needed (7 h/day)',
  staffVal: n => n <= 0 ? '0' : `${Math.ceil(n - 1e-9)} (${n.toFixed(1)} FTE)`,
  roles: {
    best:      'Best for this task',
    manual:    'Your pick',
  },
  recommended: 'Recommended',
  tiers: {
    top:     'Top-tier quality',
    strong:  'Strong quality',
    routine: 'Good for routine work',
    basic:   'Basic, simple tasks only',
  },
  saves: 'Saves per month', costsMore: 'Costs more per month',
  aiBillPer: u => `AI bill per ${u}`,
  perUnitStaff: u => `Per ${u}, incl. staff time`,
  aiBillMonth: 'AI service bill / month',
  staffTime: n => `Staff with AI: ${n} ${n === 1 ? 'person' : 'people'}, handoffs & checks`,
  totalAi: 'Total with AI / month',
  resultsVsToday: 'Results vs today',
  perMoShort: '/ mo',

  priceTiers: { budget: 'budget price', mid: 'mid price', premium: 'premium price' },
  costTitle: 'Where the money with AI goes',
  costFor: total => `${total} a month in total`,
  costParts: { model: 'AI model bill', people: 'Staff time: handoffs and checks', fixed: 'Fixed costs' },
  costAdvice: {
    people: 'Most of it is staff time on handoffs and checks, not the AI. Fewer cases handed to people, or lighter checks, move the number most.',
    fixed:  'Most of it is fixed costs. More volume through the same setup, or a cheaper platform, move the number most.',
    model:  'Most of it is the AI bill itself.',
  },
  nextTitle: 'Next step',
  ctaDiscuss: 'Discuss implementation',
  ctaShare: 'Copy link to this estimate',
  ctaCopied: 'Link copied',
  shareHint: 'The link opens the calculator with your numbers, e.g. to send to a partner or your accountant.',

  adviceDialog: 'On every reply the AI re-reads its instructions, the looked-up info and the whole conversation so far.',
  advice: {
    instructions: 'Instructions are the biggest part. Shorter instructions, or prompt caching (ask your developer, most AI providers support it), cut this part a lot.',
    reference:    'Looked-up info is the biggest part. Giving the AI only the relevant snippet instead of whole documents cuts it.',
    conversation: 'The conversation or document itself is the biggest part. Shorter dialogs, or sending only the relevant pages, move the number most.',
    output:       "The AI's answers are the biggest part. Asking for shorter answers, or using a cheaper model for long texts, helps.",
  },

  notMoney: 'Not in the money, but real',
  fast: 'Customers get answers in seconds, not hours.',
  nights: 'Works nights, weekends and busy peaks without extra hires.',
  disclaimer: 'Estimates only, based on typical message and document sizes. AI prices come from Artificial Analysis. Test on real conversations before committing.',

  pricesCache: d => `Live prices are unavailable right now. Showing prices saved on ${d}.`,
  pricesSnapshot: d => `Live prices are unavailable. Showing approximate reference prices from ${d}; current prices may differ.`,

  vSavesTitle: m => `AI saves about ${m} a month`,
  sModel: 'Model',
  sCheaper: 'Cheaper',
  sCostsMore: 'More expensive',
  sPaysOff: 'Worth it from',
  sPaysOffSub: (m, have) => `${m}/day · you have ${have}`,
  sPeopleDay: 'People per day',
  sPeopleSub: 'today → with AI',
  sPeopleMonth: 'People on staff',
  sPeopleMonthSub: 'today → with AI',
  sPayback: 'Pays back in',
  sMonths: 'mo',
  paybackGood: 'good: up to 6 months',
  paybackOk: 'acceptable: 6–12 months',
  paybackBad: 'too long: over a year',
  sYear: 'Net in year one',
  sYearSub: 'after paying for setup',
  sSlack: 'Spare staff time',
  sHours: 'h/mo',
  sSlackSub: v => `≈ ${v}, can go to other work`,
  vSlowTitle: m => `AI pays back only in ${m} months`,
  vReasonSlow: g => `That's over a year. Simplify the process or find a cheaper setup first; a good target is up to ${g} months.`,
  vReasonHeads: n => `With AI you still need ${n === 1 ? 'the same person' : `the same ${n} people`} for handoffs and checks, so no salary goes away.`,
  assumeTitle: 'What the answer rests on',
  assumeHint: 'Defaults for this type of work. Change them here.',
  fixedShort: 'Fixed costs',
  limitLine: n => `Pays off while people get less than ${n}% of cases.`,
  limitAll: 'Pays off even if people get every case.',
  limitNone: "Doesn't pay off even if no case goes to people.",
  missed: 'Lost today', missedHint: 'nobody answered in time',
  value: 'Revenue per result', valueHint: 'average order or visit',
  missedTitle: 'Missed requests',
  missedLead: 'Requests nobody answered in time and that never came back. The agent answers every one, so they go through it at its success rate.',
  missedPerDay: u => `Lost ${u} per day`,
  lostResultsDay: 'Of them would have become a result',
  lostRevenue: 'Lost revenue today / month',
  recoveredResults: 'Won back with AI / month',
  recoveredRevenue: 'Revenue won back / month',
  missedNote: 'This is revenue, not profit, so it is shown apart from the savings and is not in the payback.',
  sRecovered: 'Revenue won back',
  sRecoveredSub: 'from missed requests, / mo',
  vRecoveredLine: v => `On costs alone it doesn't pay, but the agent would also win back about ${v} of revenue a month from missed requests. Compare that with your margin.`,
  setup: 'Setup, one-off', setupHint: 'integrations, set-up, testing',
  vNotTitle: "At these numbers AI doesn't pay off",
  vReasonAi: (name, a, h, u) => `Even with ${name}, the AI bill is ${a} per ${u}, more than the ${h} a person costs. Shorter instructions or less looked-up info would change that.`,
  vReasonStaff: (x, h, u) => `Staff would still spend too much time on handoffs and checks: ${x} per ${u} with AI against ${h} done by hand. Fewer handoffs or lighter checks would make it pay.`,
  vReasonVolume: (f, n, m, have) => `The volume is too small to cover ${f} a month of fixed costs. It pays off from ${n} ${m} a day; you have ${have}.`,

  options: {},
};

const uk = {
  pageTitle: 'GetBestAI — калькулятор: AI-агент чи люди',
  units: {
    conversation: { one: 'розмову',  many: 'розмов' },
    call:         { one: 'дзвінок',  many: 'дзвінків' },
    document:     { one: 'документ', many: 'документів' },
    report:       { one: 'звіт',     many: 'звітів' },
    text:         { one: 'текст',    many: 'текстів' },
    task:         { one: 'задачу',   many: 'задач' },
  },

  heroEyebrow: 'AI-агент чи люди · калькулятор вартості',
  heroTitle: 'Чи варто доручити цю роботу AI-агенту?',
  heroTitle2: 'І якщо так, то якому.',
  heroLead: 'Опишіть роботу кількома числами. Отримаєте пряму відповідь: скільки AI-агент заощадить щомісяця і який саме обрати, або чому він не окупиться. Час людей, потрібний агенту на передачі та перевірки, теж враховано.',
  ctaDescribe: 'Описати роботу',
  ctaAnswer: 'Побачити відповідь',

  step: 'Крок',
  s1: 'Опишіть роботу',
  typeOfWork: 'Тип роботи', typeOfWorkHint: 'підставить типові значення',
  perDay: m => `${cap(m)} на день`,
  staffCost: 'Година співробітника', staffCostHint: 'з податками',
  minutesPer: u => `Хвилин на ${u}`, minutesPerHint: 'для людини',
  refineOpen: 'Уточнити розрахунок', refineClose: 'Сховати деталі',
  refineHint: 'Довжина повідомлень, інструкції, яка модель, перевірки та фіксовані витрати. Типові значення вже підібрані під тип роботи.',

  s2: 'Деталі роботи',
  howWork: 'Як відбувається робота',
  shapeDialog: 'Розмова', shapeDialogHint: 'листування з клієнтом',
  shapeSingle: 'Разова задача', shapeSingleHint: 'документ на вході, результат на виході',
  textLang: 'Мова текстів', textLangHint: 'не англійська трохи дорожча',
  days: 'Робочих днів на місяць',
  turns: 'Повідомлень клієнта в розмові', turnsHint: 'AI відповідає на кожне',
  msgLen: 'Типова довжина повідомлення',
  docSize: 'Розмір документа',
  resSize: 'Розмір результату',
  instr: 'Наскільки детальні інструкції для AI', instrHint: 'правила, тон, кроки',
  ref: 'Довідкова інформація на кожну відповідь', refHint: 'прайс, правила',

  s3: 'Яка модель',
  modeAuto: 'Підібрати автоматично', modeAutoHint: 'найкращий варіант під задачу',
  modeManual: 'Обрати самостійно', modeManualHint: 'до трьох',
  hard: 'Наскільки складна задача?', hardHint: 'складнішим потрібна сильніша модель',

  includesTitle: 'Що сюди входить',
  presetInfo: {
    chat_support: [
      'Типові питання: графік, доставка, ціни',
      'Статус замовлення і доставки',
      'Повернення та обмін за правилами',
      'Передача складних випадків людині',
    ],
    booking_sales: [
      'Запис і перенесення візитів',
      'Допомога з вибором товару чи послуги',
      'Питання про ціни та наявність',
      'Збір контактів і заявок',
    ],
    call_analysis: [
      'Перевірка дзвінків за скриптом або чек-листом',
      'Оцінка роботи оператора',
      'Пошук скарг і ризиків',
      'Короткий висновок по кожному дзвінку',
    ],
    documents: [
      'Рахунки, чеки, договори, анкети',
      'Витяг сум, дат, реквізитів',
      'Перевірка за правилами, пошук помилок',
      'Внесення даних у CRM чи облік',
    ],
    reports: [
      'Підсумки зустрічей і дзвінків',
      'Тижневі й місячні звіти з даних і нотаток',
      'Аналіз документів із висновками',
      'Кожен звіт перевіряє людина',
    ],
    translation: [
      'Документи, листи, картки товарів',
      'Збереження термінології і тону',
      'Вибіркова перевірка людиною',
    ],
    custom: [
      'Будь-яка задача, якої немає в списку',
      'Деталі задайте в «Уточнити оцінку»',
    ],
  },
  modelN: i => `Модель ${i}: оберіть…`,

  s4: 'Реальні умови',
  resToday: 'Результат зараз', resTodayHint: 'продаж, запис, вирішено',
  resAi: 'Результат з AI',
  handoff: 'Передано людині',
  checked: 'Перевіряє людина',
  checkMin: 'Хвилин на перевірку',
  redo: 'Запас на повтори', redoHint: 'друга спроба AI',
  fixed: 'Фіксовані витрати',
  sfxHour: '$/год', sfxMin: 'хв', sfxMonth: '$/міс',

  answerEyebrow: 'Відповідь',
  answerTitle: 'AI-агент чи люди?',
  loading: 'Завантажуємо ціни на AI…',
  chooseOne: 'Оберіть хоча б одну модель.',
  noneStrong: 'Немає моделі з відомою ціною, достатньо сильної для цієї задачі.',
  worth: 'Вигідно', notWorth: 'Поки невигідно',
  optionsCompared: 'Порівняння варіантів',
  peopleToday: 'Тільки люди · зараз',
  perMonth: '/ міс',
  perUnit: u => `За ${u}`,
  perResult: 'За успішний результат',
  unitsPerMonth: m => `${cap(m)} на місяць`,
  staffNeeded: 'Потрібно людей (7 год/день)',
  staffVal: n => n <= 0 ? '0' : `${Math.ceil(n - 1e-9)} (${n.toFixed(1).replace('.', ',')} ставки)`,
  roles: {
    best:      'Найкраща для цієї задачі',
    manual:    'Ваш вибір',
  },
  recommended: 'Рекомендуємо',
  tiers: {
    top:     'Найвища якість',
    strong:  'Висока якість',
    routine: 'Для рутинної роботи',
    basic:   'Базова, лише прості задачі',
  },
  saves: 'Економія на місяць', costsMore: 'Дорожче на місяць',
  aiBillPer: u => `Рахунок за AI за ${u}`,
  perUnitStaff: u => `За ${u}, з часом людей`,
  aiBillMonth: 'Рахунок за AI / міс',
  staffTime: n => `Люди з AI: ${n} ${n === 1 ? 'людина' : n < 5 && n > 0 ? 'людини' : 'людей'}, передачі й перевірки`,
  totalAi: 'Разом з AI / міс',
  resultsVsToday: 'Результатів порівняно з зараз',
  perMoShort: '/ міс',

  priceTiers: { budget: 'бюджетна ціна', mid: 'середня ціна', premium: 'преміальна ціна' },
  costTitle: 'Куди йдуть гроші з AI',
  costFor: total => `Разом ${total} на місяць`,
  costParts: { model: 'Рахунок за модель AI', people: 'Час людей: передачі й перевірки', fixed: 'Фіксовані витрати' },
  costAdvice: {
    people: 'Найбільше — час людей на передачі й перевірки, а не сам AI. Менше випадків для людей або легші перевірки змінять цифру найсильніше.',
    fixed:  'Найбільше — фіксовані витрати. Більший обсяг через ту саму систему або дешевша платформа змінять цифру найсильніше.',
    model:  'Найбільше — сам рахунок за AI.',
  },
  nextTitle: 'Що далі',
  ctaDiscuss: 'Обговорити впровадження',
  ctaShare: 'Скопіювати посилання на розрахунок',
  ctaCopied: 'Посилання скопійовано',
  shareHint: 'Посилання відкриє калькулятор з вашими цифрами — наприклад, щоб надіслати партнеру чи бухгалтеру.',

  adviceDialog: 'На кожну відповідь AI заново читає інструкції, довідкову інформацію та всю розмову з початку.',
  advice: {
    instructions: 'Найбільша частина — інструкції. Коротші інструкції або кешування промптів (запитайте розробника, більшість провайдерів це підтримує) помітно її зменшать.',
    reference:    'Найбільша частина — довідкова інформація. Давайте AI лише потрібний фрагмент, а не цілі документи.',
    conversation: 'Найбільша частина — сама розмова чи документ. Найбільше допоможуть коротші діалоги або лише потрібні сторінки.',
    output:       'Найбільша частина — відповіді AI. Допоможуть коротші відповіді або дешевша модель для довгих текстів.',
  },

  notMoney: 'Не в грошах, але важливо',
  fast: 'Клієнти отримують відповідь за секунди, а не години.',
  nights: 'Працює вночі, у вихідні та в пікові години без додаткового найму.',
  disclaimer: 'Це оцінка на основі типових розмірів повідомлень і документів. Ціни на AI — з Artificial Analysis. Перевірте на реальних розмовах, перш ніж ухвалювати рішення.',

  pricesCache: d => `Живі ціни зараз недоступні. Показуємо ціни, збережені ${d}.`,
  pricesSnapshot: d => `Живі ціни недоступні. Показуємо орієнтовні ціни станом на ${d}; актуальні можуть відрізнятися.`,

  vSavesTitle: m => `AI заощадить близько ${m} на місяць`,
  sModel: 'Модель',
  sCheaper: 'Дешевше',
  sCostsMore: 'Дорожче',
  sPaysOff: 'Вигідно від',
  sPaysOffSub: (m, have) => `${m}/день · у вас ${have}`,
  sPeopleDay: 'Людей на день',
  sPeopleSub: 'зараз → з AI',
  sPeopleMonth: 'Людей у штаті',
  sPeopleMonthSub: 'зараз → з AI',
  sPayback: 'Окупиться за',
  sMonths: 'міс',
  paybackGood: 'добре: до 6 міс',
  paybackOk: 'прийнятно: 6–12 міс',
  paybackBad: 'задовго: понад рік',
  sYear: 'Чистими за рік',
  sYearSub: 'після оплати впровадження',
  sSlack: 'Вільний час людей',
  sHours: 'год/міс',
  sSlackSub: v => `≈ ${v}, можна дати іншу роботу`,
  vSlowTitle: m => `AI окупиться лише за ${m} міс`,
  vReasonSlow: g => `Це довше за рік. Спершу спростіть процес або знайдіть дешевше впровадження; добрий орієнтир — до ${g} міс.`,
  vReasonHeads: n => `З AI все одно потрібна ${n === 1 ? 'та сама людина' : `та сама кількість людей (${n})`} на передачі й перевірки, тож жодна зарплата не зникає.`,
  assumeTitle: 'На чому тримається розрахунок',
  assumeHint: 'Типові значення для цього типу роботи. Змініть тут.',
  fixedShort: 'Фіксовані',
  limitLine: n => `Вигідно, поки людям передається менше ніж ${n}% випадків.`,
  limitAll: 'Вигідно, навіть якщо людям передається кожен випадок.',
  limitNone: 'Не вигідно, навіть якщо людям не передається жоден випадок.',
  missed: 'Губиться зараз', missedHint: 'ніхто не відповів вчасно',
  value: 'Виручка з одного результату', valueHint: 'середній чек або візит',
  missedTitle: 'Упущені заявки',
  missedLead: 'Запити, на які ніхто не відповів вчасно і які вже не повернулися. Агент відповідає на кожен, тож вони проходять через нього з його часткою успіху.',
  missedPerDay: u => `Губиться ${u} на день`,
  lostResultsDay: 'З них стали б результатом',
  lostRevenue: 'Втрачена виручка зараз / міс',
  recoveredResults: 'Повертає AI / міс',
  recoveredRevenue: 'Повернена виручка / міс',
  missedNote: 'Це виручка, а не прибуток, тому вона показана окремо від економії й не входить в окупність.',
  sRecovered: 'Повернена виручка',
  sRecoveredSub: 'з упущених заявок, / міс',
  vRecoveredLine: v => `Лише на витратах не окупається, але агент ще поверне близько ${v} виручки на місяць з упущених заявок. Порівняйте це зі своєю маржею.`,
  setup: 'Впровадження, разово', setupHint: 'інтеграції, налаштування, тести',
  vNotTitle: 'За цих умов AI не окупається',
  vReasonAi: (name, a, h, u) => `Навіть з ${name} рахунок за AI — ${a} за ${u}, більше ніж ${h}, які коштує людина. Це змінять коротші інструкції або менше довідкової інформації.`,
  vReasonStaff: (x, h, u) => `Людям усе одно доведеться витрачати забагато часу на передачі й перевірки: ${x} за ${u} з AI проти ${h} вручну. Менше передач або легші перевірки зроблять це вигідним.`,
  vReasonVolume: (f, n, m, have) => `Обсяг замалий, щоб покрити ${f} фіксованих витрат на місяць. Окупається від ${n} ${m} на день, у вас ${have}.`,

  // Labels for the option lists in costModel.js, by list and id
  options: {
    presets: {
      chat_support:  'Підтримка в чаті',
      booking_sales: 'Запис і продажі',
      call_analysis: 'Аналіз якості дзвінків',
      documents:     'Обробка документів і рахунків',
      reports:       'Звіти та підсумки',
      translation:   'Переклад',
      custom:        'Своя задача',
    },
    languages: {
      en: 'Англійська', uk: 'Українська', ru: 'Російська',
      pl: 'Польська', es: 'Іспанська', de: 'Німецька',
    },
    instructions: {
      short:    ['Короткі', '~1 сторінка'],
      medium:   ['Середні', '~3 сторінки'],
      detailed: ['Детальні', '~6 сторінок'],
    },
    reference: {
      none:   ['Немає', 'без довідок'],
      small:  ['Мало', 'фрагмент прайсу'],
      medium: ['Середньо', '~3 сторінки на відповідь'],
      large:  ['Багато', '~8 сторінок на відповідь'],
    },
    messages: {
      short:     ['Коротке', 'як у чаті'],
      paragraph: ['Абзац', 'кілька речень'],
      long:      ['Довге', 'детальний лист'],
    },
    inputs: {
      small:  ['Малий', '5 хв дзвінка / 1 сторінка'],
      medium: ['Середній', '15 хв дзвінка / 5 сторінок'],
      large:  ['Великий', 'година дзвінка / 25 сторінок'],
    },
    outputs: {
      short:   ['Короткий', 'висновок і кілька рядків'],
      medium:  ['Середній', 'структуроване резюме'],
      long:    ['Довгий', 'повний звіт'],
      asInput: ['Як вхідний', 'переклад, переписування'],
    },
    complexity: {
      simple:  ['Проста', 'FAQ, сортування запитів, форми'],
      medium:  ['Середня', 'запис, підтримка за правилами'],
      complex: ['Складна', 'аналіз, судження, нюанси'],
    },
  },
};

export const STRINGS = { en, uk };

/** Translate an option list from costModel.js; falls back to the English label/hint */
export function translateOptions(t, group, list) {
  const map = t.options[group];
  if (!map) return list;
  return list.map(o => {
    const v = map[o.id];
    if (v == null) return o;
    return Array.isArray(v) ? { ...o, label: v[0], hint: v[1] } : { ...o, label: v };
  });
}

export function initialLang() {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'uk' || q === 'ua') return 'uk';
    if (q === 'en') return 'en';
    const saved = localStorage.getItem('getbestai.lang');
    if (saved === 'en' || saved === 'uk') return saved;
  } catch { /* ignore */ }
  const nav = (typeof navigator !== 'undefined' && navigator.language) || '';
  return /^(uk|ru)/i.test(nav) ? 'uk' : 'en';
}

export function saveLang(lang) {
  try { localStorage.setItem('getbestai.lang', lang); } catch { /* ignore */ }
}
