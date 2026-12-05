(() => {
  const readBase = new URL('../read/',document.currentScript.src);
  const titles = {
    "math-euclid": ["اقلیدس؛ آیا آخرین عدد اول وجود دارد؟","Euclid: is there a last prime?"],
    "math-khwarizmi": ["خوارزمی؛ چرا مربع را کامل می‌کنیم؟","Al-Khwarizmi: why complete a square?"],
    "math-khayyam": ["خیام؛ جواب یک معادله کجای شکل است؟","Khayyam: where in a drawing is a solution?"],
    "math-euler": ["اویلر؛ معمای هفت پل کونیگسبرگ","Euler: the puzzle of the seven bridges"],
    "math-mirzakhani": ["مریم میرزاخانی؛ شمارش راه‌های بسته روی یک سطح","Maryam Mirzakhani: counting loops on a surface"],
    "backrooms-camera": ["دوربین چه چیزی را به ما نمی‌گوید؟","What doesn’t the camera show us?"],
    "backrooms-door": ["دو در، دو پایان","Two doors, two endings"],
    "backrooms-forests": ["جنگل‌های اسرارآمیز","Enigmatic forests"],
    "backrooms-hat": ["مرد کلاه‌دار","The Hat Man"],
    "backrooms-houses": ["خانه‌های مرموز","Mysterious houses"],
    "backrooms-levels": ["طبقه، نقشه و اختلاف شاهدان","Levels, maps and disagreeing witnesses"],
    "backrooms-liminal": ["وقتی راهرو کارش را فراموش می‌کند","When a corridor forgets its purpose"],
    "backrooms-notebook": ["دفتر نگهبان: اتاقی که سه دقیقه عقب بود","The guard’s log: the room three minutes behind"],
    "backrooms-objects": ["اشیای مرموز","Mysterious objects"],
    "backrooms-shadows": ["سایه‌های ناشناس","Unidentified shadows"],
    "backrooms-ufos": ["اشیای پرنده ناشناس (UFO)","Unidentified flying objects (UFOs)"],
    "backrooms-yellow": ["اتاق زرد؛ شروع از وسط داستان","The yellow room: starting in the middle"],
    "geology-caves": ["غارها چگونه تشکیل می‌شوند؟","How do caves form?"],
    "geology-crystals": ["بزرگ‌ترین بلور طبیعی جهان","Giant natural crystals"],
    "geology-dinosaurs": ["دایناسورها","Dinosaurs"],
    "geology-earth": ["پیدایش زمین","How Earth formed"],
    "geology-fossils": ["فسیل‌ها؛ پنجره‌ای به گذشته","Fossils: a window into the past"],
    "geology-minerals": ["کانی‌ها","Minerals"],
    "geology-mountains": ["بلندترین کوه‌های زمین","Earth’s highest mountains"],
    "geology-planet": ["شگفتی‌های زمین","A changing planet"],
    "geology-plates": ["صفحات تکتونیکی","Tectonic plates"],
    "geology-rocks": ["سنگ‌ها چگونه تشکیل می‌شوند؟","How do rocks form?"],
    "geology-volcanoes": ["آتشفشان‌ها","Volcanoes"],
    "history-amir-kabir": ["امیرکبیر؛ از دفتر لشکر تا دارالفنون","Amir Kabir: From army ledgers to Dar al-Fonun"],
    "history-persepolis": ["مهمانان پلکان آپادانا","Guests on the Apadana stairway"],
    "history-rosetta": ["سه خط روی یک سنگ","Three scripts on one stone"],
    "history-shushtar": ["صدای گندم در آسیاب شوشتر","The sound of grain at the mills of Shushtar"],
    "history-silk": ["جاده‌ای که یک جاده نبود","The road that was not one road"],
    "history-tablets": ["یک مشت گِل، یک حساب ناتمام","A handful of clay, an unfinished account"],
    "nature-animals": ["تنوع زیستی","Biodiversity"],
    "nature-birds": ["پرندگان مهاجر","Migratory birds"],
    "nature-climate": ["تغییرات اقلیمی","Climate change"],
    "nature-flowers": ["گیاهان و نقش آن‌ها","Plants and their role"],
    "nature-forest": ["جنگل‌های زمین","Earth’s forests"],
    "nature-waterfalls": ["آبشارهای شگفت‌انگیز","Remarkable waterfalls"],
    "oceans-animals": ["موجودات اعماق دریا","Life in the deep sea"],
    "oceans-climate": ["نقش اقیانوس‌ها در آب‌وهوا","How oceans shape the climate"],
    "oceans-coral": ["صخره‌های مرجانی","Coral reefs"],
    "oceans-deep": ["عمیق‌ترین نقطه اقیانوس","The deepest point in the ocean"],
    "oceans-explore": ["اکتشاف اعماق اقیانوس","Exploring the deep ocean"],
    "oceans-oceans": ["اقیانوس‌های زمین","Earth’s oceans"],
    "physics-energy": ["انرژی اسکیت‌باز در تهِ کاسه کجاست؟","Where is the skater’s energy at the bottom of the bowl?"],
    "physics-induction": ["آهنربای ساکن چرا لامپ را روشن نگه نمی‌دارد؟","Why can’t a stationary magnet keep the bulb lit?"],
    "physics-light": ["چرا مداد در آب خمیده دیده می‌شود؟","Why does a pencil look bent in water?"],
    "physics-pendulum": ["راز ساعتِ بند و مهره","A clock made of string and a bead"],
    "physics-wave": ["موج سفر می‌کند؛ روبان چه؟","The wave travels. Does the ribbon?"],
    "space-black-holes": ["سیاه‌چاله‌ها","Black holes"],
    "space-exploration": ["آینده کاوش فضایی","The future of space exploration"],
    "space-galaxies": ["کهکشان‌ها","Galaxies"],
    "space-origin": ["آغاز جهان","The beginning of the universe"],
    "space-stars": ["ستارگان","Stars"],
    "space-what-is-space": ["فضا چیست؟","What is space?"],
    "supernatural-aliens": ["آیا موجودات فرازمینی وجود دارند؟","Is there life beyond Earth?"],
    "supernatural-aokigahara": ["جنگل آئوکیگاهارا","Aokigahara Forest"],
    "supernatural-atlantis": ["آتلانتیس؛ شهر گمشده","Atlantis: the lost city"],
    "supernatural-bermuda": ["مثلث برمودا","The Bermuda Triangle"],
    "supernatural-closing": ["جمع‌بندی","Taking stock"],
    "supernatural-dutchman": ["کشتی هلندی سرگردان","The Flying Dutchman"],
    "supernatural-files": ["بک‌رومز و پرونده‌های مرموز","The Backrooms and the mystery archive"],
    "supernatural-ghosts": ["ارواح؛ علم چه می‌گوید؟","Ghosts: what does science say?"],
    "supernatural-nostradamus": ["پیشگویی‌های نوستراداموس","The prophecies of Nostradamus"]
  };
  const connections = [
    ["math-khwarizmi","math-khayyam","اینجا یک شکل هندسی، این بار برای معادلهٔ درجهٔ سه، جواب را نشان می‌دهد.","See how a geometric intersection can solve a cubic as well."],
    ["math-euclid","math-euler","در هر دو مسئله، یک برهان کوتاه جای امتحان‌کردنِ حالت‌های بی‌شمار را می‌گیرد.","In both puzzles, one short proof replaces trial after trial."],
    ["math-euler","math-mirzakhani","دو جور مسیر را مقایسه کن: یکی روی شبکه‌ای از پل‌ها و دیگری روی یک سطح خمیده.","Compare a trail on a network of bridges with a loop on a curved surface."],
    ["space-what-is-space","space-exploration","برای شناخت فضای میان سیاره‌ها، ببین ابزارها چطور از زمین به آن‌جا می‌رسند.","See how instruments reach the space between planets."],
    ["space-origin","space-galaxies","تاریخ جهان را می‌شود در شکل‌گیری کهکشان‌ها هم دنبال کرد.","Follow the history of the universe through the formation of galaxies."],
    ["space-stars","space-black-holes","سرنوشت بعضی ستاره‌های پرجرم به پیدایش یک سیاه‌چاله می‌رسد.","Some massive stars end their lives by forming black holes."],
    ["geology-caves","geology-crystals","غار می‌تواند جای رشد بلور باشد؛ نایکا نمونه‌ای دیدنی است.","A cave can be a place for crystals to grow, as at Naica."],
    ["geology-dinosaurs","geology-fossils","ردپا و استخوان دو جور سرنخ برای شناخت دایناسورها هستند.","Tracks and bones offer two different clues to dinosaur life."],
    ["geology-earth","geology-planet","از ساخته‌شدن زمین تا دگرگونی چشم‌اندازهای امروز، تغییر ادامه داشته است.","Earth kept changing long after it first formed."],
    ["geology-minerals","geology-rocks","با شناخت کانی‌ها می‌توان مواد سازندهٔ بسیاری از سنگ‌ها را تشخیص داد.","Recognising minerals helps identify what many rocks are made of."],
    ["geology-mountains","geology-plates","برخورد صفحه‌ها پلی بین حرکت آهستهٔ پوسته و برآمدن یک رشته‌کوه است.","Colliding plates connect slow crustal movement to rising mountains."],
    ["geology-volcanoes","geology-rocks","گدازه پس از سرد شدن به سنگ آذرین تبدیل می‌شود.","Cooling lava provides a link between volcanoes and igneous rock."],
    ["nature-animals","oceans-coral","صخرهٔ مرجانی نمونه‌ای است که تنوع زیستی را در یک زیستگاه نشان می‌دهد.","A coral reef shows what biodiversity looks like within a single habitat."],
    ["nature-birds","geology-dinosaurs","پرندگان امروزی شاخه‌ای از دایناسورها هستند که زنده مانده است.","Modern birds belong to the surviving branch of the dinosaurs."],
    ["nature-climate","oceans-climate","جابه‌جایی گرما در دریاها به توضیح تفاوت اقلیم مناطق کمک می‌کند.","Heat moving through the oceans helps explain regional climate differences."],
    ["nature-flowers","nature-forest","از ریشهٔ یک گیاه تا پوشش یک جنگل، می‌توان نقش گیاهان در خاک را دنبال کرد.","Trace the role of plants in the soil from one root to a whole forest."],
    ["nature-waterfalls","history-shushtar","نیروی آبِ در حال سقوط را هم در آبشار می‌بینی، هم در آسیاب.","Falling water connects a natural waterfall to a working mill."],
    ["oceans-animals","oceans-deep","تاریکی اعماق روشن می‌کند چرا تولید نور برای بعضی جانداران سودمند است.","The darkness of deep water helps explain the value of making light."],
    ["oceans-explore","physics-wave","رفت‌وبرگشت موج صدا راهی برای اندازه‌گیری عمق دریاست.","A sound wave’s round trip can reveal the depth of the sea."],
    ["oceans-oceans","oceans-climate","اقیانوس‌ها به هم وصل‌اند و جریان‌ها گرما را بین نواحی جابه‌جا می‌کنند.","Ocean basins connect, allowing currents to carry heat between regions."],
    ["history-tablets","history-rosetta","روی لوح گِلی و سنگ روزتا، شکل نشانه‌ها نقطهٔ شروع خواندن گذشته است.","Marks on both clay and stone are starting points for reading the past."],
    ["history-persepolis","history-silk","پیشکش‌های نقش‌شده و کالاهای کاروانی دو پنجره به رفت‌وآمد مردم و کالاها هستند.","Carved gifts and caravan goods offer two views of how people and objects moved."],
    ["history-amir-kabir","history-tablets","دفتر لشکر و لوح انبار، هر دو نشان می‌دهند ادارهٔ یک نهاد به ثبت اطلاعات نیاز دارد.","An army ledger and a storehouse tablet both show why institutions keep records."],
    ["physics-energy","physics-pendulum","تاب‌خوردن آونگ و بالا رفتن اسکیت‌باز را با تبدیل انرژی حرکت به انرژی ارتفاع مقایسه کن.","Compare how motion trades places with gravitational potential energy in a pendulum and a skater."],
    ["physics-induction","physics-energy","برای روشن شدن چراغ یا حرکت اسکیت‌باز، ردّ انتقال و تبدیل انرژی را بگیر.","Trace energy transfers in a moving skater and a lamp powered by induction."],
    ["physics-light","oceans-explore","نور و صدا هر دو دربارهٔ محیط سرنخ می‌دهند: یکی با شکست، دیگری با پژواک.","Light and sound reveal their surroundings through refraction and echoes."],
    ["supernatural-aliens","backrooms-ufos","دیدن چیزی ناشناس با اثبات منشأ فرازمینی آن فرق دارد.","An unidentified sighting and evidence of an extraterrestrial origin are different things."],
    ["supernatural-aokigahara","backrooms-forests","ویژگی‌های واقعی جنگل را کنار داستان‌هایی بگذار که درباره‌اش گفته می‌شود.","Compare a forest’s physical features with the stories told about it."],
    ["supernatural-atlantis","history-rosetta","یک روایت ادبی و یک کتیبهٔ باقی‌مانده چه نوع شاهدی برای گذشته می‌دهند؟","Compare what a literary account and a surviving inscription can tell us."],
    ["supernatural-bermuda","supernatural-dutchman","یک منطقه و یک کشتی، دو نمونه از شکل‌گرفتن افسانه در دریا هستند.","A region and a ship show two ways legends take shape at sea."],
    ["supernatural-closing","supernatural-ghosts","یک صدای بی‌منبع مثال خوبی برای جدا کردن مشاهده از تفسیر است.","A sound with no obvious source helps separate observation from interpretation."],
    ["supernatural-files","backrooms-door","در پروندهٔ نگهبان، انتخاب در تعیین می‌کند کدام پایان را می‌خوانی.","The door you choose in the guard’s file determines which ending you read."],
    ["supernatural-nostradamus","backrooms-shadows","یک عبارت مبهم و یک شکل تاریک هر دو می‌توانند چند برداشت داشته باشند.","An ambiguous verse and a dark outline can each invite several interpretations."],
    ["backrooms-camera","backrooms-liminal","قاب دوربین و راهروی خالی هر یک بخشی از آنچه انتظار داریم ببینیم حذف می‌کنند.","A camera frame and an empty corridor both leave expected things out of view."],
    ["backrooms-yellow","backrooms-levels","اتاق زرد نقطهٔ آشنای داستان است؛ نقشهٔ طبقه‌ها میان روایت‌ها تغییر می‌کند.","The yellow room is familiar, while maps of the levels vary across stories."],
    ["backrooms-notebook","backrooms-door","یادداشت نگهبان را با نشانه‌های دو در کنار هم بخوان.","Read the guard’s observations alongside the clues at the two doors."],
    ["backrooms-hat","backrooms-shadows","از توصیف شکل دیده‌شده تا حدس دربارهٔ هویتش، کجا شاهد تمام می‌شود؟","Where does the evidence end between seeing a shape and identifying it?"],
    ["backrooms-houses","backrooms-objects","بازگویی ماجرا می‌تواند هم به یک خانه و هم به یک شیء معمولی شهرت بدهد.","Repeated stories can give both houses and ordinary objects a reputation."]
  ];
  const glossary = [
    ['افق رویداد','event horizon','مرزی پیرامون سیاه‌چاله که نور از درون آن به بیرون نمی‌رسد.','The boundary around a black hole from inside which light cannot escape.'],
    ['گرانش','gravity','کشش میان اجسامِ دارای جرم؛ همان کششی که چیزها را نزدیک سطح زمین به سوی زمین می‌کشاند.','The attraction between masses, such as the pull that makes objects fall towards Earth.'],
    ['آونگ','pendulum','وزنه‌ای آویزان که می‌تواند زیر اثر گرانش رفت‌وبرگشت کند.','A suspended weight that swings back and forth under gravity.'],
    ['شار مغناطیسی','magnetic flux','اندازه‌ای از میدان مغناطیسی که از یک سطح می‌گذرد؛ زاویهٔ سطح هم در آن اثر دارد.','A measure of the magnetic field passing through a surface; the surface orientation matters too.'],
    ['اصطکاک','friction','نیرویی در سطح تماس که با لغزش دو سطح روی هم یا آغاز آن مخالفت می‌کند.','A force at a contact surface that opposes sliding or the tendency to slide.'],
    ['انرژی جنبشی','kinetic energy','انرژی‌ای که جسم به دلیل حرکتش دارد.','The energy an object has because it is moving.'],
    ['انرژی پتانسیل گرانشی','gravitational potential energy','انرژی مربوط به جایگاه اجسام نسبت به هم در میدان گرانش؛ برای نمونه وقتی وزنه را بالا می‌بری، این انرژی بیشتر می‌شود.','Energy associated with position in a gravitational field. Raising a weight near Earth increases it.'],
    ['سونار','sonar','سامانه‌ای برای کاوش با صدا؛ در عمق‌سنجی، زمان برگشت پژواک نشان می‌دهد بستر چقدر دور است.','A system for sensing with sound. When sounding for depth, echo travel time tells us how far away the bottom is.'],
    ['زیست‌تابی','bioluminescence','نوری که جاندار با یک واکنش شیمیایی تولید می‌کند.','Light produced by a chemical reaction in a living organism.'],
    ['گازهای گلخانه‌ای','greenhouse gases','گازهایی مانند دی‌اکسید کربن که بخشی از تابش فروسرخ زمین را جذب و دوباره منتشر می‌کنند.','Gases such as carbon dioxide that absorb and re-emit some of Earth’s infrared radiation.'],
    ['هیروگلیف','hieroglyph','نشانه‌ای در یکی از شیوه‌های نوشتن مصر باستان که می‌توانست نمایندهٔ صدا یا معنا باشد.','A sign in an ancient Egyptian writing system that could represent sound or meaning.'],
    ['دموتیک','Demotic','نوعی خط پیوستهٔ مصری؛ متن میانی سنگ روزتا با این خط نوشته شده است.','A cursive Egyptian script used for the middle inscription on the Rosetta Stone.'],
    ['فسیل','fossil','بقایای یک جاندار یا رد فعالیتش که از گذشتهٔ زمین‌شناسی باقی مانده؛ مثل استخوان یا ردپا.','Remains or traces of past life preserved from geological time, such as a bone or footprint.'],
    ['آب‌های زیرزمینی','groundwater','آبی که در فضای خالی خاک و شکاف سنگ‌ها زیر سطح زمین وجود دارد.','Water below the ground in pore spaces and cracks in rock.']
  ];
  const language = () => document.documentElement.lang === 'en' ? 1 : 0;
  const node = (tag, css) => {
    const element = document.createElement(tag);
    if (css) element.className = css;
    return element;
  };
  function addGlossary(article, slug, lang) {
    for (const old of article.querySelectorAll('.term-trigger')) old.replaceWith(document.createTextNode(old.textContent));
    for (const old of article.querySelectorAll('.term-note')) old.remove();
    const used = new Set();
    for (const [index, paragraph] of Array.from(article.querySelectorAll('p[data-en]')).entries()) {
      const panel = node('aside','term-note');
      panel.id = 'term-' + slug + '-' + index; panel.hidden = true; panel.setAttribute('role','note');
      const close = node('button','term-close'); close.type = 'button'; close.textContent = ['بستن','Close'][lang];
      const definition = node('span'); panel.append(definition,close);
      let active = null;
      function dismiss(focus) {
        if (active) { active.setAttribute('aria-expanded','false'); if (focus) active.focus(); }
        active = null; panel.hidden = true;
      }
      close.addEventListener('click',() => dismiss(true));
      panel.addEventListener('keydown',event => { if (event.key === 'Escape') dismiss(true); });
      const walker = document.createTreeWalker(paragraph,NodeFilter.SHOW_TEXT);
      const texts = [];
      while (walker.nextNode()) {
        if (!walker.currentNode.parentElement.closest('a,button,code,script,style')) texts.push(walker.currentNode);
      }
      let marked = false;
      for (const original of texts) {
        const text = original.textContent, lower = text.toLowerCase(), fragment = document.createDocumentFragment();
        let offset = 0;
        while (offset < text.length) {
          let found, start = Infinity;
          for (const item of glossary) {
            if (used.has(item)) continue;
            const pos = lower.indexOf(item[lang].toLowerCase(),offset);
            if (pos >= 0 && (pos < start || (pos === start && item[lang].length > found[lang].length))) { found = item; start = pos; }
          }
          if (!found) break;
          let end = start + found[lang].length;
          if (lang) {
            while (end < text.length && /[a-z]/i.test(text[end])) end++;
          }
          const button = node('button','term-trigger'); button.type = 'button'; button.textContent = text.slice(start,end);
          button.setAttribute('aria-label',button.textContent + ['؛ یعنی چی؟',' — what does it mean?'][lang]);
          button.setAttribute('aria-expanded','false'); button.setAttribute('aria-controls',panel.id);
          const item = found;
          button.addEventListener('click',() => {
            const wasOpen = active === button; dismiss(false);
            if (wasOpen) return;
            active = button; button.setAttribute('aria-expanded','true');
            definition.textContent = item[lang] + ' — ' + item[lang+2]; panel.hidden = false;
          });
          button.addEventListener('keydown',event => { if (event.key === 'Escape') dismiss(true); });
          fragment.append(text.slice(offset,start),button); used.add(item); offset = end; marked = true;
        }
        if (offset) { fragment.append(text.slice(offset)); original.replaceWith(fragment); }
      }
      if (marked) paragraph.after(panel);
    }
  }
  for (const article of document.querySelectorAll('article.entry')) {
    const footer = article.querySelector('.article-tools'), permalink = footer?.querySelector('.permalink');
    if (!permalink) continue;
    const slug = new URL(permalink.href).pathname.split('/').pop().replace(/\.html$/,'');
    if (!Object.hasOwn(titles,slug)) continue;
    const related = node('aside','read-connections'), heading = node('h3'), links = node('ul');
    related.append(heading,links); footer.before(related);
    const report = node('details','reader-report'), summary = node('summary'), hint = node('p'), label = node('label');
    const select = node('select','control'), draft = node('a','text-link');
    select.id = 'report-category-' + slug; label.htmlFor = select.id;
    const kinds = [['محتوا یا تاریخ','Content or date'],['ترجمه یا نگارش','Translation or wording'],['پیوند خراب','Broken link']];
    for (const [index] of kinds.entries()) { const option = node('option'); option.value = String(index); select.append(option); }
    report.append(summary,hint,label,select,draft); footer.append(report);
    function updateDraft() {
      const lang = language(), kind = kinds[select.selectedIndex][lang], title = titles[slug][lang];
      const target = new URL('https://github.com/nedajavaherii2019-cmd/teax-ai/issues/new');
      const path = 'read/' + slug + '.html';
      target.searchParams.set('title',kind + ': ' + title);
      target.searchParams.set('body',[['مقاله: ','Article: '][lang] + title,path,['نوع گزارش: ','Category: '][lang]+kind,'',['چه چیزی نیاز به اصلاح دارد؟','What needs correcting?'][lang]].join('\n'));
      draft.href = target.href;
    }
    select.addEventListener('change',updateDraft);
    function render() {
      const lang = language(); links.replaceChildren(); heading.textContent = ['این دو مقاله چه ربطی دارن؟','How are these articles connected?'][lang];
      for (const [first,second,fa,en] of connections) {
        if (first !== slug && second !== slug) continue;
        const other = first === slug ? second : first, item = node('li'), anchor = node('a'), why = node('p');
        anchor.href = new URL(other + '.html',readBase).href; anchor.textContent = titles[other][lang]; why.textContent = [fa,en][lang];
        item.append(anchor,why); links.append(item);
      }
      related.hidden = !links.childElementCount;
      summary.textContent = ['اشتباهی دیدی؟','Spotted a mistake?'][lang];
      hint.textContent = ['عنوان مقاله همراه گزارش می‌آید. ثبت نهایی در گیت‌هاب، با حساب کاربری و به‌صورت عمومی انجام می‌شود.','The article title is included. You can review the draft before posting publicly with a GitHub account.'][lang];
      label.textContent = ['چه چیزی نیاز به اصلاح دارد؟','What needs correcting?'][lang];
      for (const [index,option] of Array.from(select.options).entries()) option.textContent = kinds[index][lang];
      draft.textContent = ['باز کردن پیش‌نویس در گیت‌هاب','Open draft on GitHub'][lang]; updateDraft(); addGlossary(article,slug,lang);
    }
    document.addEventListener('teax:language',render); render();
  }
})();
