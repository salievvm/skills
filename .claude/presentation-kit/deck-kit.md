# Deck-kit — движок сборки презентаций в Figma

Переиспользуемый «движок» для скилла [`design-presentation-drawer`](../skills/design-presentation-drawer/SKILL.md)
и одноимённого [агента](../agents/design-presentation-drawer.md): библиотека JS-хелперов для
`use_figma`, каталог архетипов слайдов, воркфлоу сборки, бренд-детект и граблики. Формат вывода —
**design-фреймы 1920×1080** на отдельной странице Figma (не Slides). Тема и контент — любые
(источник-агностично).

Принцип: каждый `use_figma`-вызов **самодостаточен** (контекст между вызовами не сохраняется) — в
начало каждого скрипта вставляй блок «Ядро» + нужные архетип-функции, грузи шрифты, резолви страницу.

---

## 1. Параметры и палитра

- Холст слайда: **1920×1080**, padding 120/90/120/84, itemSpacing 36.
- Тема — тёмная (дефолт); единственный «цвет смысла» — **бренд-акцент** (детект см. §2).
- Шрифт — **Inter** (есть во всех средах). Грузить стили в каждом вызове.
- Раскладка страницы: слайды в ряд, `x = 200 + (idx-1)*2080`, `y = 200`.

```js
// ── ЯДРО: вставлять в начало каждого use_figma ──
for (const st of ['Regular','Medium','Semi Bold','Bold','Extra Bold']) await figma.loadFontAsync({family:'Inter',style:st});
const KICKER='<ВЕРХНИЙ КОЛОНТИТУЛ>';   // из meta.kicker — напр. "БРЕНД · ТЕМА"
const TOTAL=16;                         // всего слайдов (meta.total)
const P={bg:{r:0.078,g:0.086,b:0.106},stripe:{r:0.094,g:0.103,b:0.125},surface:{r:0.118,g:0.133,b:0.188},accent:{r:1,g:0.8,b:0.2},dark:{r:0.06,g:0.05,b:0.02},white:{r:1,g:1,b:1},sec:{r:0.604,g:0.639,b:0.678},line:{r:0.165,g:0.18,b:0.216}};
function solid(c,o){return {type:'SOLID',color:c,opacity:o==null?1:o};}
function T(chars,o){o=o||{};const t=figma.createText();t.fontName={family:'Inter',style:o.style||'Regular'};t.characters=chars;t.fontSize=o.size||28;t.fills=[solid(o.color||P.white,o.op)];if(o.lh)t.lineHeight={unit:'PERCENT',value:o.lh};if(o.ls)t.letterSpacing={unit:'PERCENT',value:o.ls};return t;}
function header(s,idx){const h=figma.createAutoLayout('HORIZONTAL');h.fills=[];s.appendChild(h);h.layoutSizingHorizontal='FILL';h.counterAxisAlignItems='CENTER';h.primaryAxisAlignItems='SPACE_BETWEEN';const k=T(KICKER,{size:22,style:'Semi Bold',color:P.accent,ls:6});h.appendChild(k);k.layoutSizingHorizontal='HUG';const n=T(String(idx).padStart(2,'0')+' / '+String(TOTAL).padStart(2,'0'),{size:22,style:'Medium',color:P.sec});h.appendChild(n);n.layoutSizingHorizontal='HUG';}
function slide(idx){const s=figma.createAutoLayout('VERTICAL');s.name='Slide '+String(idx).padStart(2,'0');s.fills=[solid(P.bg)];s.clipsContent=true;s.resize(1920,1080);s.paddingTop=90;s.paddingBottom=84;s.paddingLeft=120;s.paddingRight=120;s.itemSpacing=36;s.x=200+(idx-1)*2080;s.y=200;return s;}
function titleBlock(s,title,size){const tb=figma.createAutoLayout('VERTICAL');tb.fills=[];s.appendChild(tb);tb.layoutSizingHorizontal='FILL';tb.itemSpacing=18;const r=figma.createRectangle();r.resize(72,6);r.cornerRadius=3;r.fills=[solid(P.accent)];tb.appendChild(r);r.layoutSizingHorizontal='FIXED';const tt=T(title,{size:size||60,style:'Bold',color:P.white,lh:112});tb.appendChild(tt);tt.layoutSizingHorizontal='FILL';tt.textAutoResize='HEIGHT';return tb;}
function body(s){const b=figma.createAutoLayout('VERTICAL');b.fills=[];s.appendChild(b);b.layoutSizingHorizontal='FILL';b.layoutSizingVertical='FILL';b.itemSpacing=24;return b;}
function bullet(parent,txt,size){const row=figma.createAutoLayout('HORIZONTAL');row.fills=[];row.itemSpacing=16;row.counterAxisAlignItems='MIN';parent.appendChild(row);row.layoutSizingHorizontal='FILL';const m=T('•',{size:size||30,style:'Bold',color:P.accent,lh:142});row.appendChild(m);m.layoutSizingHorizontal='HUG';const t=figma.createText();t.fontName={family:'Inter',style:'Regular'};t.characters=txt;t.fontSize=size||30;t.lineHeight={unit:'PERCENT',value:142};t.fills=[solid(P.sec)];row.appendChild(t);t.layoutSizingHorizontal='FILL';t.textAutoResize='HEIGHT';const sep=txt.indexOf(' — ');if(sep>0){t.setRangeFontName(0,sep,{family:'Inter',style:'Semi Bold'});t.setRangeFills(0,sep,[solid(P.white)]);}return row;}
function card(parent,title,desc){const c=figma.createAutoLayout('VERTICAL');c.fills=[solid(P.surface)];c.cornerRadius=20;c.paddingTop=36;c.paddingBottom=36;c.paddingLeft=30;c.paddingRight=30;c.itemSpacing=14;parent.appendChild(c);c.layoutSizingHorizontal='FILL';c.layoutSizingVertical='FILL';const bar=figma.createRectangle();bar.resize(48,6);bar.cornerRadius=3;bar.fills=[solid(P.accent)];c.appendChild(bar);bar.layoutSizingHorizontal='FIXED';const ct=T(title,{size:30,style:'Bold',color:P.white,lh:122});c.appendChild(ct);ct.layoutSizingHorizontal='FILL';ct.textAutoResize='HEIGHT';const cd=T(desc,{size:26,style:'Regular',color:P.sec,lh:140});c.appendChild(cd);cd.layoutSizingHorizontal='FILL';cd.textAutoResize='HEIGHT';return c;}
// Резолв страницы (для 2-го и далее вызовов):
// const page=figma.root.children.find(p=>p.name===DECK_PAGE); await figma.setCurrentPageAsync(page);
```

`bullet()` автоматически выделяет белым жирным ведущий термин до ` — ` (тире с пробелами) — используй
для пунктов «Термин — пояснение».

---

## 2. Бренд-детект (акцентный цвет)

Сэмплируй насыщенные сплошные заливки с любого существующего экрана файла → самый частый = бренд.
Подставь результат в `P.accent` (значения 0–1). Если экранов нет — спроси цвет или используй дефолт.

```js
figma.skipInvisibleInstanceChildren = true;
const page = figma.root.children.find(p=>/главн|landing|home|app|brand/i.test(p.name)) || figma.root.children[0];
await figma.setCurrentPageAsync(page);
const counts=new Map(); const to=x=>Math.round(x*255);
for(const n of page.findAll(()=>true)){const f=n.fills; if(!Array.isArray(f))continue;
  for(const p of f){ if(p.type!=='SOLID'||p.visible===false)continue; const {r,g,b}=p.color;
    if(Math.max(r,g,b)-Math.min(r,g,b)<0.18)continue; // пропустить серое
    const k=`${to(r)},${to(g)},${to(b)}`; counts.set(k,(counts.get(k)||0)+1);}}
return [...counts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8);
```

---

## 3. Воркфлоу сборки

1. **Инспекция.** Список страниц, доступность Inter, локальные переменные (read-only `use_figma`).
2. **Бренд-детект** (§2) → задать `P.accent` (если `meta.accent: auto`).
3. **Страница.** `const page=figma.createPage(); page.name=DECK_PAGE; await figma.setCurrentPageAsync(page);`
   (`createPage` работает только в `/design/`-файле). Не трогать чужие страницы.
4. **Сборка по 1–2 слайда за вызов** из архетипов (§4). Возвращать ID созданных нод.
5. **Верификация** после каждого вызова: `await frame.screenshot()` инлайн (дёшево) **или**
   `get_screenshot` по nodeId. Ловить: обрезанный текст, переносы в фикс-колонках, наложения.
6. **Картинки.** Нет PNG-ассета — **пересобрать визуал нативно** (список, дерево, бейджи). Есть PNG —
   `upload_assets` (§6).
7. **Финал.** Скриншот всей колоды/ключевых слайдов; вернуть ссылку на страницу.

> Лимит ~10 логических операций на вызов. Слайд = ~10–15 нод; безопасно строить 1–2 слайда за раз.

---

## 4. Каталог архетипов

Каждый слайд начинается с `const s=slide(n); page.appendChild(s); header(s,n);` затем `titleBlock` и
контент. Ниже — добавочные функции (вставлять рядом с «Ядром» по необходимости).

- **title** — обложка: eyebrow + крупный H1 (`Extra Bold`, 110–128) + подзаголовок (акцент) +
  футер (автор/дата). `spacer` = `body(s)` с пустым FILL для распределения.
- **bullets** — `titleBlock` + `body`, далее `bullet(b, '...')` по пунктам.
- **two-col** — `body` → горизонтальный AutoLayout с двумя вертикальными колонками (`FILL`), в каждой `bullet`.
- **cards / result** — ряд карточек `card(grid, title, desc)` (для result — с галочкой `T('✓',{color:P.accent})`).
- **closing** — `titleBlock` + `body`-spacer + крупная акцентная строка (46, Bold, accent) + подстрочник.

```js
// before/after + pivot (для слайдов-разворотов)
function pivotPill(s,no,title){const th=figma.createAutoLayout('VERTICAL');th.fills=[];s.appendChild(th);th.layoutSizingHorizontal='FILL';th.itemSpacing=22;const pill=figma.createAutoLayout('HORIZONTAL');pill.fills=[solid(P.accent)];pill.cornerRadius=100;pill.paddingTop=12;pill.paddingBottom=12;pill.paddingLeft=26;pill.paddingRight=26;th.appendChild(pill);pill.layoutSizingHorizontal='HUG';pill.appendChild(T('PIVOT №'+no,{size:24,style:'Bold',color:P.dark,ls:2}));const tt=T(title,{size:66,style:'Bold',color:P.white,lh:112});th.appendChild(tt);tt.layoutSizingHorizontal='FILL';tt.textAutoResize='HEIGHT';return th;}
function baCard(parent,label,text,hot){const c=figma.createAutoLayout('VERTICAL');c.fills=[solid(P.surface)];c.cornerRadius=20;c.paddingTop=40;c.paddingBottom=40;c.paddingLeft=40;c.paddingRight=40;c.itemSpacing=18;parent.appendChild(c);c.layoutSizingHorizontal='FILL';c.layoutSizingVertical='FILL';if(hot){c.strokes=[solid(P.accent)];c.strokeWeight=2;}const l=T(label,{size:22,style:'Bold',color:hot?P.accent:P.sec,ls:4});c.appendChild(l);l.layoutSizingHorizontal='FILL';const t=T(text,{size:34,style:hot?'Semi Bold':'Regular',color:hot?P.white:P.sec,lh:138});c.appendChild(t);t.layoutSizingHorizontal='FILL';t.textAutoResize='HEIGHT';return c;}
function beforeAfter(parent,before,after){const ba=figma.createAutoLayout('HORIZONTAL');ba.fills=[];parent.appendChild(ba);ba.layoutSizingHorizontal='FILL';ba.itemSpacing=28;ba.counterAxisAlignItems='CENTER';ba.layoutSizingVertical='HUG';baCard(ba,'БЫЛО',before,false);const ar=T('→',{size:72,style:'Bold',color:P.accent});ba.appendChild(ar);ar.layoutSizingHorizontal='HUG';baCard(ba,'СТАЛО',after,true);return ba;}
```

```js
// table — сравнительная таблица (Аспект | Было | Стало и т.п.)
function buildTable(s,cols,rows,col1w){const table=figma.createAutoLayout('VERTICAL');table.fills=[];s.appendChild(table);table.layoutSizingHorizontal='FILL';table.itemSpacing=0;table.cornerRadius=16;table.clipsContent=true;table.strokes=[solid(P.line)];table.strokeWeight=1;
function cell(row,txt,o){o=o||{};const c=figma.createAutoLayout('VERTICAL');c.fills=[];c.paddingTop=14;c.paddingBottom=14;c.paddingLeft=26;c.paddingRight=26;row.appendChild(c);if(o.w){c.layoutSizingHorizontal='FIXED';c.resize(o.w,10);}else c.layoutSizingHorizontal='FILL';const t=T(txt,{size:o.size||23,style:o.style||'Regular',color:o.color||P.sec,lh:128,ls:o.ls});c.appendChild(t);t.layoutSizingHorizontal='FILL';t.textAutoResize='HEIGHT';c.layoutSizingVertical='FILL';}
function mkRow(vals,kind){const r=figma.createAutoLayout('HORIZONTAL');r.counterAxisAlignItems='MIN';table.appendChild(r);r.layoutSizingHorizontal='FILL';r.fills=[solid(kind==='head'?P.surface:(kind%2===1?P.stripe:P.bg))];if(kind!=='head'){r.strokeTopWeight=1;r.strokes=[solid(P.line)];}const head=kind==='head';
vals.forEach((v,i)=>cell(r,v,{w:i===0?col1w:undefined,style:head?'Bold':(i===0?'Semi Bold':(i===vals.length-1?'Medium':'Regular')),color:head?P.sec:(i===0?P.white:(i===vals.length-1?P.white:P.sec)),size:head?18:23,ls:head?4:undefined}));}
mkRow(cols,'head'); rows.forEach((rw,i)=>mkRow(rw,i)); return table;}
// На 1080: ≤9 строк данных + заголовок помещаются при size 23 / padding 14.
```

```js
// timeline — вехи по периодам с активными глаголами (вклад автора виден)
// months = [['Период',[['Глагол',' остаток фразы'],['Глагол',' …']]], ...]
function buildTimeline(parent,months){const tl=figma.createAutoLayout('VERTICAL');tl.fills=[];parent.appendChild(tl);tl.layoutSizingHorizontal='FILL';tl.itemSpacing=0;
months.forEach((m,i)=>{const e=figma.createAutoLayout('HORIZONTAL');e.fills=[];tl.appendChild(e);e.layoutSizingHorizontal='FILL';e.itemSpacing=30;e.counterAxisAlignItems='MIN';e.paddingTop=i===0?6:22;e.paddingBottom=22;if(i>0){e.strokeTopWeight=1;e.strokes=[solid(P.line)];}
const ml=T(m[0],{size:38,style:'Bold',color:P.accent,lh:120});e.appendChild(ml);ml.layoutSizingHorizontal='FIXED';ml.resize(200,ml.height);
const col=figma.createAutoLayout('VERTICAL');col.fills=[];e.appendChild(col);col.layoutSizingHorizontal='FILL';col.itemSpacing=12;
m[1].forEach(([v,r])=>{const row=figma.createAutoLayout('HORIZONTAL');row.fills=[];row.itemSpacing=14;row.counterAxisAlignItems='MIN';col.appendChild(row);row.layoutSizingHorizontal='FILL';row.appendChild(T('•',{size:26,style:'Bold',color:P.accent,lh:138})).layoutSizingHorizontal='HUG';const t=figma.createText();t.fontName={family:'Inter',style:'Regular'};t.characters=v+r;t.fontSize=26;t.lineHeight={unit:'PERCENT',value:138};t.fills=[solid(P.sec)];row.appendChild(t);t.layoutSizingHorizontal='FILL';t.textAutoResize='HEIGHT';t.setRangeFontName(0,v.length,{family:'Inter',style:'Bold'});t.setRangeFills(0,v.length,[solid(P.white)]);});});return tl;}
```

```js
// matrix — мини-хитмап "профиль" (группы × уровни), читается как заполненность
// groups = [['Группа',3],['Группа',2], ...]  (число = достигнутый уровень из levels)
function buildMatrix(parent,title,groups,levels){const mc=figma.createAutoLayout('VERTICAL');mc.fills=[solid(P.surface)];mc.cornerRadius=18;mc.paddingTop=30;mc.paddingBottom=30;mc.paddingLeft=30;mc.paddingRight=30;mc.itemSpacing=16;parent.appendChild(mc);mc.layoutSizingHorizontal='FIXED';mc.resize(640,10);mc.layoutSizingVertical='HUG';mc.appendChild(T(title,{size:24,style:'Semi Bold',color:P.white})).layoutSizingHorizontal='FILL';
const g=figma.createAutoLayout('VERTICAL');g.fills=[];mc.appendChild(g);g.itemSpacing=8;const LW=270,CW=56,CH=34;
const hr=figma.createAutoLayout('HORIZONTAL');hr.fills=[];g.appendChild(hr);hr.itemSpacing=8;hr.counterAxisAlignItems='CENTER';const corner=figma.createFrame();corner.resize(LW,CH);corner.fills=[];hr.appendChild(corner);for(let l=1;l<=levels;l++){const cf=figma.createAutoLayout('VERTICAL');cf.fills=[];cf.resize(CW,CH);cf.primaryAxisAlignItems='CENTER';cf.counterAxisAlignItems='CENTER';hr.appendChild(cf);cf.appendChild(T('У'+l,{size:20,style:'Medium',color:P.sec}));}
for(const [name,lvl] of groups){const r=figma.createAutoLayout('HORIZONTAL');r.fills=[];g.appendChild(r);r.itemSpacing=8;r.counterAxisAlignItems='CENTER';const gl=figma.createAutoLayout('VERTICAL');gl.fills=[];gl.resize(LW,CH);gl.primaryAxisAlignItems='CENTER';gl.counterAxisAlignItems='MAX';r.appendChild(gl);gl.appendChild(T(name,{size:22,style:'Medium',color:P.white}));for(let i=1;i<=levels;i++){const cell=figma.createRectangle();cell.resize(CW,CH);cell.cornerRadius=7;cell.fills=[i<=lvl?solid(P.accent,0.35+0.13*i):solid(P.line)];r.appendChild(cell);}}return mc;}
```

```js
// panel — боковая карточка-список (нативная пересборка скриншота: пункты, дерево, KPI)
function listPanel(parent,title,rows,w){const p=figma.createAutoLayout('VERTICAL');p.fills=[solid(P.surface)];p.cornerRadius=16;p.paddingTop=28;p.paddingBottom=28;p.paddingLeft=28;p.paddingRight=28;p.itemSpacing=12;parent.appendChild(p);p.layoutSizingHorizontal='FIXED';p.resize(w||440,10);p.layoutSizingVertical='HUG';p.appendChild(T(title,{size:20,style:'Bold',color:P.accent,ls:5})).layoutSizingHorizontal='FILL';
// rows = [{text, done?, indent?}]
for(const it of rows){const r=figma.createAutoLayout('HORIZONTAL');r.fills=[];r.itemSpacing=12;r.counterAxisAlignItems='CENTER';p.appendChild(r);r.layoutSizingHorizontal='FILL';if(it.indent)r.paddingLeft=24;const mk=figma.createEllipse();mk.resize(20,20);if(it.done){mk.fills=[solid(P.accent)];}else{mk.fills=[];mk.strokes=[solid(P.sec)];mk.strokeWeight=2;}r.appendChild(mk);mk.layoutSizingHorizontal='FIXED';const t=T(it.text,{size:23,style:it.done?'Medium':'Regular',color:it.done?P.white:P.sec});r.appendChild(t);t.layoutSizingHorizontal='FILL';t.textAutoResize='HEIGHT';}return p;}
```

- **planner** — нумерованные шаги: ряд `[badge n] + (title/meta)`; бейдж = AutoLayout `P.accent`,
  радиус 10, 44×44, по центру `T(n,{color:P.dark,Bold})`.
- **doc-grid** — сетка карточек 4×N: `card`-подобные с номером (`accent`) + названием.
- **compare** — две `baCard`-подобные колонки с тегами «ВЫБРАН»/«ПОЗЖЕ»; «hot» — обводка `accent`.

---

## 5. Скриншот-верификация (Windows)

Предпочтительно — инлайн в `use_figma`: `return await frame.screenshot();` (без выгрузки во вне).
Если используешь `get_screenshot` (отдаёт URL) — качай **через PowerShell**, не Bash (у Bash другая ФС):

```powershell
& curl.exe -s -o "C:\…\out.png" "<image_url>"
```

затем `Read` PNG. Временные PNG удаляй после просмотра.

---

## 6. Загрузка реальных картинок (если PNG есть)

`upload_assets` с `nodeId` целевого фрейма + `scaleMode` (`FIT` для скриншотов, `FILL` для фото) →
вернёт `submitUrl` → POST байтов **через PowerShell** (`curl.exe -F "file=@C:\…\img.png;type=image/png"`).
SVG не поддерживается — для иконок `figma.createNodeFromSvg(svg)`; `currentColor` импортируется чёрным,
цвет задать после импорта.

---

## 7. Граблики

- **Шрифты** грузить в каждом `use_figma` (контекст не сохраняется между вызовами).
- `layoutSizingHorizontal='FILL'` ставить **после** `appendChild`. Для текста, который переносится:
  `FILL` (или `FIXED`+`resize`) **и** `textAutoResize='HEIGHT'`.
- Фикс-ширина под подпись (напр. период на таймлайне) — давать запас (≥200), иначе перенос.
- `resize()` сбрасывает sizing-режимы в FIXED — звать **до** установки `layoutSizing*`.
- `createPage` — только в `/design/`. Слайд-ноды есть только в `/slides/`.
- Цвета 0–1 (не 0–255). Заливки переприсваивать новым массивом, не мутировать.
- На ошибке `use_figma` скрипт **атомарен** (ничего не создалось) — читать ошибку, чинить, повторять.
- Возвращать ID созданных нод из каждого вызова.
