/* Every word the visitor reads, apart from short labels that live next to their button. */
export const HABIT = {
  cig: { name: 'سجائر', the: 'السجائر', pay: 'للدخان' },
  vape: { name: 'فيب', the: 'الفيب', pay: 'للدخان' },
  shisha: { name: 'شيشة', the: 'الشيشة', pay: 'للدخان' },
  dzrt: { name: 'دزرت', the: 'دزرت', pay: 'لدزرت' },
  soda: { name: 'مشروبات غازية', the: 'المشروبات الغازية', pay: 'للمشروبات الغازية' },
};
export const REASON = { health: 'الصحة', money: 'الفلوس', family: 'الأهل', fitness: 'اللياقة', freedom: 'الحرية' };
export const TRIGGER = { stress: 'توتر', meal: 'بعد القهوة أو الأكل', bored: 'ملل', friends: 'جلسة شباب' };

/* the moment of craving */
export const HUSH = {
  in: 'خذ نفس', out: 'طلّعه بهدوء', how: 'خذ نفس أربع ثواني، وطلّعه ست ثواني.', passed: 'عدّت الرغبة', ask: 'وش كان سببها؟',
  ways: { breathe: 'نتنفّس', do: 'أشغل نفسي', play: 'ألعب', tell: 'أكلّم صاحبي' },
  tell: habit => `السلام عليكم. جاتني رغبة في ${HABIT[habit].the} الحين، كلّمني شوي لين تعدّي.`,
  most: { stress: 'وقت التوتر', meal: 'بعد القهوة أو الأكل', bored: 'وقت الملل', friends: 'في جلسات الشباب' },
};
/* one list for a craving with no known cause: the first ideas of every cause, each idea once */
export const anyIdea = habit => { const out = []; for (let i = 0; i < 6; i++) for (const k of ['stress', 'bored', 'meal', 'friends']) { const x = SWAP[k][habit][i]; if (x && !out.some(o => o[0] === x[0])) out.push(x); } return out; };

/* the small game */
const few = n => { const m = n % 100; return m >= 3 && m <= 10; };
export const GAME = {
  lead: 'كل ما طلعت لك رغبة، نط فوقها. لعبة خفيفة تشغل يدك وبالك لين تعدّي.', how: 'كل ما طلعت لك وحدة منها، نط فوقها.', tap: 'اضغط في أي مكان وابدأ. وطوّل الضغطة لو كانت عالية.',
  unit: n => few(n) ? 'رغبات عدّيتها' : 'رغبة عدّيتها', cheer: ['عشر رغبات وراك', 'عشرين، والجو بدا يصفى', 'ثلاثين، نفسك طويل', 'أربعين، ما أحد يلحقك', 'كمّل، الطريق لك'],
};
export const passedText = n => n === 0 ? 'أول محاولة، عادي' : n === 1 ? 'عدّيت رغبة وحدة' : n === 2 ? 'عدّيت رغبتين' : `عدّيت ${n} ${few(n) ? 'رغبات' : 'رغبة'}`;
export const stoppedText = by => by ? `${by === 'vape' || by === 'dzrt' ? 'وقفك' : 'وقفتك'} ${HABIT[by].the}.` : '';
/* what helps with that habit outside the game, taken from the same list as the craving screen */
export const tryText = (by, r = Math.random()) => { const list = by ? anyIdea(by).filter(o => o[0] !== PLAY[0]).slice(0, 8) : []; return list.length ? `ولو جاتك صدق: ${list[Math.floor(r * list.length)][0]}` : ''; };

/* the six people */
export const FACE = { fahd: 'فهد', turki: 'تركي', saad: 'سعد', majed: 'ماجد', yaser: 'ياسر', saleh: 'صالح' };

/* what a year of it would buy: [price, thing, drawing]. Checked December 2026, sources in docs/المصادر.md:
   phone 1,400 to 1,900 and 3,799, laptop 4,999, PS5 about 2,800 to 3,030, a year at a gym 2,996, Abha (return flight about 640, room about 250 a night),
   Georgia with flight from 2,500, Istanbul (return flight 1,250 to 2,100, room about 250 a night), domestic Hajj 8,092 to 10,366 before transport, cheapest new car 37,375 */
const THINGS = [[1650, 'جوال متوسط جديد', 'phone'], [1900, 'سفرة لأبها مع الأصدقاء', 'peaks'], [3000, 'اشتراك نادي لسنة كاملة', 'weights'], [3030, 'بلايستيشن 5 جديد', 'game'], [3300, 'سفرة لجورجيا مع الأصدقاء', 'plane'], [3790, 'جوال جديد من الفئة العالية', 'phone'],
  [4300, 'سفرة لإسطنبول مع الأصدقاء', 'plane'], [5000, 'لابتوب جديد', 'laptop'], [6700, 'بلايستيشن وجوال من الفئة العالية', 'game'], [8000, 'لابتوب وبلايستيشن جديدين', 'laptop'], [8600, 'سفرتين لإسطنبول مع الأصدقاء', 'plane'], [8700, 'جوال ولابتوب جديدين', 'phone'], [9000, 'دفعة أولى لسيارة جديدة', 'car'],
  [11000, 'حجة من داخل المملكة', 'kaaba'], [12600, 'جوالين ولابتوب، كلها جديدة', 'laptop'], [12900, 'سفرة لإسطنبول لثلاثة من الأهل', 'plane'], [17200, 'سفرة لإسطنبول لأربعة من الأهل', 'plane'], [20000, 'دفعة أولى لسيارة عائلية', 'car'],
  [22000, 'حجة من الداخل لك ولأمك أو أبوك', 'kaaba'], [25800, 'سفرة لإسطنبول لستة من الأهل', 'plane'], [33000, 'حجة من الداخل لك ولأمك وأبوك', 'kaaba'], [37400, 'سيارة اقتصادية جديدة', 'car']];
/* the nearest prices first, and a first investment always fits (government savings sukuk start at 1,000) */
export const covers = year => {
  const near = THINGS.filter(t => t[0] <= year * 1.04 && t[0] >= year * .58).sort((a, b) => b[0] - a[0]).slice(0, 5).map(t => t.slice(1));
  near.splice(Math.min(2, near.length), 0, ['بداية استثمار باسمك', 'growth']); return near;
};

/* things to do when a craving comes: [words, drawing]. Six for every reason and habit, shown one at a time */
const BREATH = ['خذ نفس من خشمك، وطلّعه من فمك على مهلك. خمس مرات.', 'wind'], WATER = ['صب لك كاس موية باردة، واشربه رشفة رشفة.', 'glass'], GUM = ['امضغ علك بدون سكر.', 'gum'], SQUAT = ['قم وسو عشر سكوات. دقيقة وترجع.', 'weights'],
  WRITE = ['اكتب وش مضايقك في سطرين.', 'pen'], FIST = ['شد قبضة يدك بقوة، وبعدها ارخها. خمس مرات.', 'weights'], CALL = ['اتصل على واحد ترتاح له، وقل له وش صاير.', 'phone'], WASH = ['غسّل وجهك بموية باردة، وغيّر المكان.', 'wave'],
  BRUSH = ['فرّش أسنانك على طول بعد الأكل.', 'brush'], WALK = ['امش عشر دقايق بعد الأكل.', 'shoe'], DATE = ['اختم أكلك بتمرة أو فاكهة، وقم من المكان.', 'fruit'], DISHES = ['قم غسّل الصحون، وخل يدك مشغولة.', 'dishes'],
  TIDY = ['رتّب شي صغير قدامك: درج، مكتب، أو السيارة.', 'drawer'], PLAY = ['العب لعبة قصيرة في جوالك لين تعدّي.', 'game'], LEARN = ['تعلّم شي صغير: طبخة، كلمة بلغة ثانية، أو تمرين.', 'book'], OLD = ['اتصل على أحد ما كلمته من زمان.', 'phone'],
  HOLD = ['خل في يدك كاس موية أو شاي طول الجلسة.', 'glass'], BUDDY = ['اتفق مع واحد منهم يوقف معك الليلة.', 'friends'], ASIDE = ['قم شوي: كلّم أهلك، أو جب الموية للشباب.', 'shoe'], LEAVE = ['لو زاد الدخان، غيّر مكانك أو روّح بدري.', 'car'];
export const SWAP = {
  stress: {
    cig: [['اطلع مكان ثاني وامش دقيقتين، وخل الولاعة وراك.', 'shoe'], BREATH, WATER, CALL, WRITE, FIST],
    vape: [['حط الجهاز في غرفة ثانية، وامش دقيقتين بعيد عنه.', 'shoe'], BREATH, ['امسك قلم أو مسبحة، وخل يدك مشغولة فيها.', 'beads'], CALL, ['اطلع للهوا، وعد عشر أشياء تشوفها حولك.', 'birds'], WASH],
    shisha: [['اتصل على واحد ترتاح له، وخلوا السالفة بدون شيشة.', 'phone'], BREATH, WASH, ['امش في الحي لين تهدى.', 'shoe'], WRITE, FIST],
    dzrt: [['خل العلبة في غرفة ثانية، وامش دقيقتين.', 'shoe'], BREATH, WATER, CALL, FIST, WRITE],
    soda: [['امش دقيقتين قبل ما تفتح الثلاجة.', 'shoe'], BREATH, ['صب لك موية فوّارة بالليمون. نفس الفقاعات بدون سكر.', 'glass'], ['سو لك كاس شاي أو نعناع، واشربه على مهلك.', 'meal'], WRITE, CALL],
  },
  meal: {
    cig: [['قم من السفرة على طول، وفرّش أسنانك.', 'brush'], ['بدّل قهوتك هاليومين بشاي أو نعناع.', 'meal'], ['غيّر مكان القهوة المعتاد، وامسك الفنجال بيدك الثانية.', 'meal'], WALK, DATE, GUM],
    vape: [BRUSH, GUM, ['خل الجهاز بعيد، واشرب قهوتك في مكان جديد.', 'meal'], WALK, DATE, DISHES],
    shisha: [['اطلب شاي بدالها، واقعد في قسم ما فيه تدخين.', 'meal'], WALK, DATE, BRUSH, ['اختر مطعم ما فيه شيشة من البداية.', 'home'], GUM],
    dzrt: [['فرّش أسنانك بدل ما تحط كيس.', 'brush'], GUM, DATE, WALK, ['اشرب كاس شاي أو نعناع على مهلك.', 'meal'], DISHES],
    soda: [['حط موية باردة على السفرة قبل ما تبدأ أكل.', 'glass'], ['جرّب موية فوّارة مع ليمون أو نعناع.', 'glass'], ['اشرب لبن مع الأكل بدالها.', 'glass'], ['كل برتقالة أو بطيخ بارد لو نفسك في شي حالي.', 'fruit'], ['اطلب وجبتك بدون المشروب من البداية.', 'dishes'], BRUSH],
  },
  bored: {
    cig: [TIDY, SQUAT, OLD, PLAY, ['اطلع اشتر لك شي بسيط مشي، بدون سيارة.', 'shoe'], LEARN],
    vape: [['شغّل يدك بقلم أو مسبحة أو كورة صغيرة.', 'beads'], SQUAT, PLAY, TIDY, ['كلّم واحد من الشباب، ورتبوا طلعة.', 'friends'], LEARN],
    shisha: [['جهّز طلعة ثانية: بادل، مشي، أو كوفي بدون شيشة.', 'shoe'], ['شف حلقة كنت مأجّلها.', 'laptop'], SQUAT, ['العب مع أهلك أو أصحابك: بلوت، أونو، أو كيرم.', 'cards'], TIDY, LEARN],
    dzrt: [['كل حفنة مكسرات، أو امضغ علك بدون سكر.', 'bowl'], SQUAT, TIDY, PLAY, OLD, LEARN],
    soda: [['اشرب موية أول، وانتظر شوي قبل ما تقرر.', 'glass'], ['سو لك شاي بارد بدون سكر.', 'glass'], ['اطلع من المطبخ، وشغّل يدك بشي ثاني.', 'beads'], SQUAT, PLAY, TIDY],
  },
  friends: {
    cig: [['اقعد جنب اللي ما يدخن، وإذا طلعوا يدخنون خلك جوا.', 'friends'], ['قل لهم: أنا موقف هالفترة، لا تعزمون علي.', 'friends'], HOLD, BUDDY, ASIDE, LEAVE],
    vape: [['خل جهازك في السيارة قبل ما تدخل.', 'car'], ['قل لهم: أنا موقف هالفترة، لا تعطوني جهازكم.', 'friends'], HOLD, BUDDY, ['اقعد جنب اللي ما يدخن.', 'friends'], LEAVE],
    shisha: [['اقترح عليهم مكان بدون شيشة.', 'home'], ['اقعد بعيد عنها، وقل: أنا اليوم شاي بس.', 'meal'], ['اطلب لك شي تمسكه بيدك قبل ما توصل الشيشة.', 'glass'], ['اقترح عليهم بلوت أو مباراة بدالها.', 'cards'], BUDDY, LEAVE],
    dzrt: [['قل لهم: لا، أنا موقف. كلمة وحدة تكفي.', 'friends'], ['خل العلبة في السيارة قبل ما تدخل.', 'car'], ['خل معك علك بدون سكر طول الجلسة.', 'gum'], HOLD, BUDDY, ASIDE],
    soda: [['اطلب موية فوّارة أول واحد، قبل ما يوصلك الدور.', 'glass'], ['قل لهم: الموية تكفيني اليوم.', 'friends'], ['اطلب شاي أو قهوة بدون سكر.', 'meal'], ['املأ كاسك موية قبل ما توصل المشروبات.', 'glass'], ['اطلب ليمون ونعناع بدون سكر.', 'fruit'], BUDDY],
  },
};

/* what to get ready before the first two weeks. Each step: t = title, x = why, go = the button, ok = after it is done */
const TELL = { t: 'خبّر واحد تثق فيه', x: 'صديق أو أحد من أهلك، يسأل عنك ويوقف معك وقت الرغبة. وهذي رسالة جاهزة:', go: 'أرسل الرسالة', ok: 'فيه واحد يعرف، ويسأل عنك.' };
export const steps = habit => ({
  away: habit === 'soda'
    ? { t: 'خلها بعيدة عن يدك', x: 'لا تخزّنها في البيت ولا في السيارة. اللي مو قدامك أسهل تقول له لا.', go: 'أبعدتها', ok: 'مو قدامك، ولا في ثلاجتك.' }
    : { t: habit === 'dzrt' ? 'خل العلبة بعيدة عن يدك' : 'خلها بعيدة عن يدك', x: 'طلّعها من البيت والسيارة والجيب. اللي مو قدامك أسهل تقول له لا.', go: 'أبعدتها', ok: 'مو في جيبك، ولا قدامك.' },
  ease: habit === 'soda'
    ? { t: 'جهّز بديلك من بدري', x: 'موية فوّارة بالليمون أو شاي بارد بدون سكر. حطها قدامك وقت الأكل، لأن القريب من يدك هو اللي بتشربه.', go: 'جهّزته', ok: 'بديلك جاهز قدامك.' }
    : { t: 'خل الموية قدامك', x: 'أول الأيام أصعبها، وبعدها تخف. اشرب موية، ونم بدري، وأجّل المشاوير الثقيلة.', go: 'جهّزتها', ok: 'كاسك قدامك.' },
  tell: TELL,
});
const LEAVE_IT = { cig: 'أتركها', vape: 'أتركه', shisha: 'أتركها', dzrt: 'أتركه', soda: 'أتركها' };
export const letter = (habit, slow) => `السلام عليكم. قررت ${slow ? `أخفف ${HABIT[habit].the} لين ${LEAVE_IT[habit]}` : `أترك ${HABIT[habit].the}`}. أبيك تسأل عني أول أسبوعين، ولو شفتني متضايق كلّمني.`;
export const readyWord = n => n === 0 ? 'ثلاث أشياء تسويها مرة وحدة قبل ما تبدأ.' : n === 1 ? 'باقي لك شيئين.' : n === 2 ? 'باقي لك شي واحد.' : 'كذا أنت جاهز لأول أسبوعين.';

export const STAGE = {
  m20: ['بعد 20 دقيقة', 'نبض القلب وضغط الدم ينزلون.'], h12: ['بعد 12 ساعة', 'أول أكسيد الكربون في الدم يرجع طبيعي.'],
  w2: ['بعد 2 إلى 12 أسبوع', 'الدورة الدموية ووظائف الرئة تتحسن.'], mo1: ['بعد 1 إلى 9 شهور', 'الكحة وضيق النفس يقلّون.'], y1: ['بعد سنة', 'خطر أمراض القلب ينزل للنص تقريباً.'],
};

/* sources: cochrane.org/CD013183, NHS withdrawal page, NHS and WHO on vaping (links in docs/المصادر.md) */
/* «صح ولا غلط؟»: sayings people repeat, each with the page its answer comes from (all listed in docs/المصادر.md). [saying, true or not, why, source, page] */
const CDC = 'مركز مكافحة الأمراض الأمريكي', NHS = 'هيئة الصحة البريطانية', WHO = 'منظمة الصحة العالمية', COCHRANE = 'مراجعات كوكرين', BMJ = 'المجلة الطبية البريطانية';
const SAID = {
  one: ['وحدة في اليوم ما تضر.', 0, 'مراجعة 141 دراسة لقت إن زيادة خطر القلب على الرجّال اللي يدخن وحدة قريبة من نص اللي على مدخن علبة كاملة.', BMJ, 'https://www.bmj.com/content/360/bmj.j5855'],
  again: ['أغلب اللي تركوا التدخين جرّبوا أكثر من مرة.', 1, 'فلو رجعت له مرة، ما ضاع تعبك. كل محاولة تعرّفك وش يناسبك.', CDC, 'https://www.cdc.gov/tobacco/hcp/patient-care/'],
  calm: ['السيجارة تهدّي الأعصاب.', 0, 'تهدّي نقص النيكوتين اللي سببته هي، ويرجع بعد شوي. ومراجعة 102 دراسة لقت القلق والتوتر يخف أكثر عند اللي يتركون.', COCHRANE, 'https://www.cochrane.org/CD013522'],
  late: ['لو تركته وعمرك 40، تكسب حول 9 سنين.', 1, 'هذا الفرق في متوسط العمر المتوقع عن اللي يكمّل. وفي الثلاثين حول 10، وحتى في الستين 3.', WHO, 'https://www.who.int/news-room/questions-and-answers/item/tobacco-health-benefits-of-smoking-cessation'],
  vapour: ['اللي يطلع من الفيب بخار موية بس.', 0, 'ممكن يكون فيه نيكوتين ومواد تسبب السرطان ومعادن مثل النيكل والرصاص، وتوصل عمق الرئة.', CDC, 'https://www.cdc.gov/tobacco/e-cigarettes/about.html'],
  less: ['الفيب أخف ضرر من السجائر.', 1, 'ضرره أقل، بس ما يخلو منه. ولو ما تدخن أصلاً، لا تبدأ فيه.', NHS, 'https://www.nhs.uk/better-health/quit-smoking/ready-to-quit-smoking/vaping-to-quit-smoking/vaping-myths-and-the-facts/'],
  young: ['المراهق يتحمّل النيكوتين أحسن من الكبير.', 0, 'بالعكس، مخ المراهق لسا ينمو، والنيكوتين يضر هالنمو.', CDC, 'https://www.cdc.gov/tobacco/e-cigarettes/about.html'],
  taper: ['تقدر تترك الفيب شوي شوي.', 1, 'نزّل تركيز النيكوتين وباعد بين المرات. ولو كنت تدخن قبله، خفف وأنت واثق إنك ما ترجع للسجائر.', NHS, 'https://www.nhs.uk/better-health/quit-smoking/ready-to-quit-smoking/vaping-to-quit-smoking/how-to-quit-vaping/'],
  hour: ['جلسة شيشة أخف من سيجارة.', 0, 'في ساعة وحدة تسحب حول 90 لتر دخان. السيجارة كلها نص لتر تقريباً.', CDC, 'https://www.cdc.gov/tobacco/other-tobacco-products/hookahs.html'],
  near: ['اللي جالس معهم وما يشيّش ممكن يضره دخانها.', 1, 'دخان الجلسة يجي من المعسل ومن الفحم مع بعض، والاثنين فيهم مواد تضر.', CDC, 'https://www.cdc.gov/tobacco/other-tobacco-products/hookahs.html'],
  water: ['موية الشيشة تنظّف الدخان.', 0, 'حتى بعد ما يمر الدخان على الموية، تبقى فيه مواد سامة بنسبة عالية.', CDC, 'https://www.cdc.gov/tobacco/other-tobacco-products/hookahs.html'],
  pouch: ['أكياس النيكوتين تسبب إدمان حتى بدون ورق تبغ.', 1, 'لأن اللي يسبب الإدمان هو النيكوتين نفسه، وهو موجود فيها.', CDC, 'https://www.cdc.gov/tobacco/nicotine-pouches/index.html'],
  cure: ['أكياس النيكوتين علاج معتمد لترك التدخين.', 0, 'هيئة الغذاء والدواء الأمريكية ما اعتمدتها. المعتمد عندها 7 أدوية، منها لصقات وعلكة النيكوتين. اسأل الصيدلي عنها.', CDC, 'https://www.cdc.gov/tobacco/nicotine-pouches/index.html'],
  can: ['علبة كولا وحدة تعدّي حد السكر ليومك كله.', 1, 'فيها 35 غرام سكر، والحد 30 غرام في اليوم.', NHS, 'https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/how-to-cut-down-on-sugar-in-your-diet/'],
  juice: ['العصير الطبيعي ما ينحسب من السكر.', 0, 'سكره يدخل في نفس الحد، حتى لو ما أضفت له شي. الفاكهة وهي كاملة ما تنحسب.', NHS, 'https://www.nhs.uk/live-well/eat-well/food-types/how-does-sugar-in-our-diet-affect-our-health/'],
};
export const TRUTH = { cig: ['one', 'late', 'calm', 'again'], vape: ['vapour', 'less', 'young', 'taper'], shisha: ['hour', 'near', 'water', 'again'], dzrt: ['cure', 'pouch', 'young'], soda: ['juice', 'can'] };
export const sayings = habit => TRUTH[habit].map(k => SAID[k]);

export const SCENES = [
  ['عادة وحدة، وتتركها على راحتك', 'سجائر، فيب، شيشة، دزرت، أو مشروبات غازية.'],
  ['تعرف وين تروح فلوسك', 'تحط مصروفك اليومي، وتشوف كم يصير في الشهر والسنة.'],
  ['تختار طريقتك', 'توقف مرة وحدة، أو تنزل شوي شوي لين الصفر.'],
  ['تختم كل يوم التزمت فيه', 'ضغطة وحدة في اليوم. ولو زلّيت، تكمّل من بكرة.'],
  ['تجيك رغبة؟ عندك حل', 'تقول لنا وش السبب، ونعطيك بديل تسويه على طول.'],
  ['وتشوف الفرق بعينك', 'كم وفّرت، وكم يوم التزمت، ووين وصلت.'],
];

/* ---------- dates and counting words ---------- */
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const dayMonth = t => { const d = new Date(t); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
export const dayName = t => DAYS[new Date(t).getDay()];
export const dateText = t => { const d = new Date(t); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
export const timeText = t => { const d = new Date(t), h = d.getHours(), m = d.getMinutes(); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'صباحاً' : 'مساءً'}`; };
/* "20 إلى 26 ديسمبر", or both months when the week crosses into the next one */
export const rangeText = (a, b) => { const x = new Date(a), y = new Date(b); return x.getMonth() === y.getMonth() ? `${x.getDate()} إلى ${y.getDate()} ${MONTHS[y.getMonth()]}` : `${x.getDate()} ${MONTHS[x.getMonth()]} إلى ${y.getDate()} ${MONTHS[y.getMonth()]}`; };
export const weekName = n => n === 0 ? 'هذا الأسبوع' : n === 1 ? 'الأسبوع الماضي' : n === 2 ? 'قبل أسبوعين' : n <= 10 ? `قبل ${n} أسابيع` : `قبل ${n} أسبوع`;
export const countWeek = (kept, open) => kept === 0 ? 'الجدول ينتظر أول ختم.' : kept === open ? `ملتزم بكل يوم إلى الآن: ${daysWord(kept)}.` : `التزمت ${daysWord(kept)} من ${open}.`;
export const yearWord = n => n === 1 ? 'سنة وحدة' : n === 2 ? 'سنتين' : n <= 10 ? `${n} سنين` : `${n} سنة`;
export const daysWord = n => n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n >= 3 && n <= 10 ? `${n} أيام` : `${n} يوم`;
export const andList = a => a.length < 2 ? a.join('') : a.length === 2 ? `${a[0]} و${a[1]}` : `${a[0]} و${a[1]} و${a[2]}`;
export const fmt = n => Math.round(n).toLocaleString('en-US');
/* the changing line on the receipt, in the words receipts use */
export const NOTES = body => [`لا يوجد استرجاع على ${body}`, 'احتفظ بصحتك بدل الفاتورة', 'لا يوجد استرجاع على الوقت', 'الباقي لك', 'شكراً لاختيارك نفسك'];
export const goalWord = p => p >= 1 ? 'وصلت له. مبروك عليك!' : p >= .8 ? 'قرّبت توصل' : p >= .6 ? 'عدّيت النص' : p >= .4 ? 'نص الطريق' : p >= .2 ? 'ربع الطريق' : 'بديت الطريق';

/* the thirteen lines people liked in version 1. " / " splits the two halves of a verse */
export const WORDS = [
  ['العادة عادة، لا يرميها أحدٌ من النافذة، بل يُنزلها على الدرج خطوةً خطوة.', 'مارك توين', 'روائي أمريكي'],
  ['لا شيء عظيم يولد فجأة.', 'إبكتيتوس', 'فيلسوف رواقي'],
  ['رحلة الألف ميل تبدأ بخطوة واحدة.', 'لاو تسو', 'حكيم صيني'],
  ['مجدُنا الأعظم ليس في ألّا نسقط أبدًا، بل في أن ننهض كلما سقطنا.', 'أوليفر غولدسميث', 'أديب أيرلندي'],
  ['ليس لأن الأمور صعبة لا نجرؤ، بل لأننا لا نجرؤ تصير صعبة.', 'سينيكا', 'فيلسوف روماني'],
  ['نحن ما نفعله مرارًا. فالتميّز ليس فعلًا، بل عادة.', 'ويل ديورانت', 'مؤرخ أمريكي يلخّص فكر أرسطو'],
  ['اسقط سبع مرات، وانهض ثماني.', 'مثل ياباني'],
  ['على قدرِ أهلِ العزمِ تأتي العزائمُ / وتأتي على قدرِ الكرامِ المكارمُ', 'المتنبي', 'شاعر عربي'],
  ['لا تستسلم أبدًا، أبدًا، أبدًا.', 'ونستون تشرشل', 'رئيس وزراء بريطانيا'],
  ['فشلتُ مرةً بعد مرةٍ بعد مرة في حياتي، ولهذا أنجح.', 'مايكل جوردن', 'أسطورة كرة السلة'],
  ['كل يوم، ومن كل ناحية، أنا أتحسّن أكثر فأكثر.', 'إميل كويه', 'صيدلاني وعالم نفس فرنسي'],
  ['شيئًا فشيئًا، تصل بعيدًا.', 'مثل إسباني'],
  ['الصبر مفتاح الفرج.', 'مثل عربي'],
];

/* the moving strip under the first screen: what comes back to you [drawing, word] */
export const BACK = [['heart', 'صحتك'], ['coin', 'فلوسك'], ['home', 'أهلك'], ['wind', 'نَفَسك'], ['shoe', 'لياقتك'], ['clock', 'وقتك'], ['moon', 'نومك'], ['birds', 'حريتك'], ['wave', 'راحة بالك']];

/* what the character says when it is touched, or once when the page opens */
export const ACTS = { start: 'ابدأ خطتي', mark: 'أسجّل يومي', play: 'ألعب «عدّها»', me: 'أغيّر شخصيتي' };
export const talk = (s, t, today) => {
  const p = s.plan, m = s.marks[today];
  if (!p) return ['وش رايك نبدأ؟ ثلاث أسئلة وتطلع لك خطتك.', ['start', 'play', 'me']];
  if (t < p.start) return [`خطتك تبدأ ${dateText(p.start)}.`, ['play', 'me']];
  if (!m) return ['كيف كان يومك؟', ['mark', 'play', 'me']];
  return [m === 'ok' ? 'يومك مسجّل، كفو عليك.' : 'بكرة يوم جديد، وأنا معك.', ['play', 'me']];
};
export const hail = (name, t) => `${new Date(t).getHours() < 12 ? 'صباح الخير' : 'مساء الخير'}${name ? ' يا ' + name : ''}.`;
