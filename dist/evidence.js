const plans = ['Edu', 'Personal'];
const skills = {
  'Numerical reasoning': 'คำนวณ',
  'Logic and scheduling': 'ตรรกะและจัดตาราง',
  'Interpreting data': 'ตีความข้อมูล',
  'University policy': 'ใช้ระเบียบมหาวิทยาลัย',
  'Evaluating evidence': 'ประเมินหลักฐาน',
  'Constrained writing': 'เขียนตามข้อกำหนด',
};

function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// The workbook contains equations copied as TeX. These are the commands present
// in the source. Unknown commands stay visible, and plain-text view keeps the original.
function equation(source) {
  const mathNS = 'http://www.w3.org/1998/Math/MathML';
  const mathNode = (tag, text) => {
    const child = document.createElementNS(mathNS, tag);
    if (text !== undefined) child.textContent = text;
    return child;
  };
  const math = mathNode('math');
  const symbols = {times: '×', cdot: '·', leq: '≤', mid: '∣', approx: '≈', ldots: '…'};
  const cleaned = source.replace(/\\(?:begin|end)\{aligned\}/g, '').replace(/&=/g, '=').replace(/\\{2,}/g, ' ');
  const tokens = cleaned.match(/\\[a-zA-Z]+|\\.|./gu) || [];
  let pos = 0;
  function atom() {
    const token = tokens[pos++];
    if (!token) return mathNode('mrow');
    if (token === '{') return sequence();
    if (token === '\\frac') {
      const frac = mathNode('mfrac');
      frac.append(atom(), atom());
      return frac;
    }
    if (['\\text','\\boxed','\\mathbf'].includes(token)) return atom();
    if (token.startsWith('\\')) return mathNode('mo', symbols[token.slice(1)] || token.replace(/^\\(?=[%,])/, ''));
    return mathNode(/[\d.]/.test(token) ? 'mn' : /[+×÷−=\/()|,<>-]/u.test(token) ? 'mo' : 'mtext', token);
  }
  function sequence() {
    const group = mathNode('mrow');
    while (pos < tokens.length && tokens[pos] !== '}') group.append(atom());
    if (tokens[pos] === '}') pos++;
    return group;
  }
  math.append(sequence());
  return math;
}

function richInline(parent, value) {
  // Plain text is inserted as DOM text nodes, including any HTML-looking evidence.
  const segments = value.split(/(\*\*[^\n]+?\*\*|\\{1,2}\([\s\S]*?\\{1,2}\)|\\{1,2}\[[\s\S]*?\\{1,2}\])/gu);
  for (const part of segments) {
    if (part.startsWith('**') && part.endsWith('**')) {
      const strong = el('strong'); richInline(strong, part.slice(2, -2)); parent.append(strong);
    } else if (/^\\{1,2}[(\[]/u.test(part)) {
      const source = part.replace(/^\\{1,2}[(\[]|\\{1,2}[)\]]$/gu, '');
      parent.append(equation(source));
    } else {
      parent.append(document.createTextNode(part.replace(/\\([.%*()])/g, '$1').replace(/\\$/gm, '')));
    }
  }
}

function tableBlock(rows, language) {
  const container = el('div', 'ev-scroll-table');
  container.setAttribute('role','region');
  container.setAttribute('aria-label','ตารางในคำตอบ');
  container.tabIndex = 0;
  const table = el('table');
  table.lang=language;
  const head = el('thead'), body = el('tbody');
  rows.forEach((row, i) => {
    const tr = el('tr');
    for (const cell of row) {
      const td = el(i === 0 ? 'th' : 'td');
      if (i === 0) td.scope = 'col';
      richInline(td, cell.trim()); tr.append(td);
    }
    (i === 0 ? head : body).append(tr);
  });
  table.append(head, body); container.append(table); return container;
}

function formatted(value, language) {
  const block = el('div', 'ev-response-text');
  block.lang = language;
  // Browser innerText has two extra breaks around a tab and four between rows.
  const clean = value.replace(/\r\n?/g,'\n').replace(/\n\n\t\n\n/g, '\t')
    .replace(/\n{4,}(?=[^\n]+\t)/g,'\n')
    .replace(/(\\{1,2}\[)[ \t]*\n\s*([\s\S]*?)\s*\n\s*(\\{1,2}\])/g, (_,a,b,c) => a + ' ' + b.replace(/\n/g,' ') + ' ' + c);
  const lines = clean.split('\n');
  let para=[], list=null;
  function flush() {
    if (para.length) {
      const p = el('p');
      para.forEach((s,i) => { if (i) p.append(el('br')); richInline(p,s); });
      block.append(p); para=[];
    }
  }
  for (let i=0; i<lines.length;) {
    const line = lines[i];
    const pipe = /^\s*\|.+\|\s*$/.test(line);
    const tab = /\S[^\n]*\t[^\n]*\S/.test(line);
    if (pipe || tab) {
      const regex = pipe ? /^\s*\|.+\|\s*$/ : /\S[^\n]*\t[^\n]*\S/;
      const rows=[]; let j=i;
      while (j<lines.length && regex.test(lines[j])) {
        const cells = pipe ? lines[j].trim().slice(1,-1).split('|') : lines[j].split('\t');
        if (!cells.every(c=>/^\s*:?-{3,}:?\s*$/.test(c))) rows.push(cells);
        j++;
      }
      if (rows.length>1) {
        flush(); list=null; block.append(tableBlock(rows,language)); i=j; continue;
      }
    }
    i++;
    if (!line.trim()) { flush(); list=null; continue; }
    const heading = line.match(/^#{1,6}\s+(.+)$/);
    if (heading) {flush(); list=null; const h=el('h5');richInline(h,heading[1]);block.append(h);continue;}
    const item = line.match(/^\s*([-*•]|\d+\\?\.)\s+(.+)$/);
    if (item) {
      flush();const ordered=/^\d/.test(item[1]), tag=ordered?'ol':'ul';
      if (!list || list.localName!==tag) {list=el(tag);block.append(list);}
      const li=el('li');
      if(ordered) li.value=parseInt(item[1],10);
      richInline(li,item[2]);list.append(li);continue;
    }
    if (list && /^\s{2,}/.test(line)) {
      list.lastElementChild.append(el('br'));richInline(list.lastElementChild,line.trimStart());continue;
    }
    list=null;para.push(line);
  }
  flush();return block;
}

function responsePane(plan, result, language) {
  const pane=el('article','ev-pane ev-'+plan.toLowerCase());
  const header=el('div','ev-pane-head');
  const score=result.marks.reduce((a,b)=>a+b,0);
  header.append(el('h4',null,plan),el('span','ev-points',score+' / 4'));
  pane.append(header);
  const content=formatted(result.answer,language);
  const raw=el('pre','ev-verbatim',result.answer);
  raw.lang=language;raw.hidden=true;
  const toggle=el('button','ev-text-toggle','ดูข้อความต้นฉบับ');
  toggle.type='button';toggle.setAttribute('aria-pressed','false');
  toggle.addEventListener('click',()=>{
    const showRaw=raw.hidden;
    raw.hidden=!showRaw;content.hidden=showRaw;
    toggle.setAttribute('aria-pressed',String(showRaw));
    toggle.textContent=showRaw?'ดูข้อความจัดรูปแบบ':'ดูข้อความต้นฉบับ';
  });
  pane.append(toggle,content,raw);
  return pane;
}

function scoreCell(plan, mark) {
  const td=el('td',mark?'ev-pass':'ev-miss',mark?'ผ่าน':'พลาด');
  td.setAttribute('aria-label',plan+' '+(mark?'ผ่านเกณฑ์ 1 คะแนน':'พลาดเกณฑ์ 0 คะแนน'));
  return td;
}

let currentDialog=null;

export function openEvidence(question,mode,trigger=document.activeElement) {
  if (!question?.results?.[mode]) return;
  if (currentDialog?.open) currentDialog.close();
  const dialog=el('dialog','ev-dialog');
  dialog.setAttribute('aria-labelledby','ev-title');dialog.dataset.evidence=question.id;
  const header=el('div','ev-head');
  const context=el('div','ev-context');
  context.append(el('span','ev-qid',question.id),el('span',null,question.set+' · '+mode));
  const close=el('button','ev-close','ปิด');
  const cross=el('span','ev-cross','×');cross.setAttribute('aria-hidden','true');close.append(cross);
  close.type='button';close.autofocus=true;
  close.setAttribute('aria-label','ปิดรายละเอียด');close.addEventListener('click',()=>dialog.close());
  header.append(context,close);
  const body=el('div','ev-body');
  const language=question.language==='Thai'?'th':'en';
  const title=el('h2','ev-title',skills[question.skill]||question.skill);title.id='ev-title';
  const intro=el('section','ev-question');
  const prompt=el('p','ev-prompt',question.prompt);prompt.lang=language;
  intro.append(title,el('h3','ev-label','โจทย์ต้นฉบับ'),prompt);
  const rubric=el('section','ev-section');rubric.dataset.rubric='';
  const table=el('table','ev-rubric');
  const thd=el('thead'), heads=el('tr'), tbo=el('tbody');
  for(const name of ['เกณฑ์','Edu','Personal']) {const h=el('th',null,name);h.scope='col';heads.append(h);}
  thd.append(heads);
  question.criteria.forEach((criterion,i)=>{
    const tr=el('tr'), th=el('th','ev-rule');
    th.scope='row';th.append(el('span','ev-rule-number',String(i+1)));
    const txt=el('span',null,criterion);txt.lang=language;th.append(txt);
    tr.append(th,...plans.map(p=>scoreCell(p,question.results[mode][p].marks[i])));tbo.append(tr);
  });
  table.append(thd,tbo);rubric.append(el('h3',null,'ผลตามเกณฑ์'),table);
  for(const p of plans) {
    const note=question.results[mode][p].note;
    if(note) {const line=el('p','ev-note');line.append(el('strong',null,p+' · '),document.createTextNode(note));rubric.append(line);}
  }
  const ref=el('details','ev-reference');
  ref.append(el('summary',null,'เฉลยและคำตอบที่ยอมรับ'));
  const refContent=formatted(question.reference,language);refContent.classList.add('ev-ref-copy');ref.append(refContent);
  if(question.alternatives) {
    ref.append(el('h4',null,'แนวทางการให้คะแนน'),formatted(question.alternatives,language));
  }
  rubric.append(ref);
  const answers=el('section','ev-section');
  const grid=el('div','ev-grid');
  for(const p of plans)grid.append(responsePane(p,question.results[mode][p],language));
  answers.append(el('h3',null,'คำตอบจริง'),grid);
  body.append(intro,rubric,answers); dialog.append(header,body);document.body.append(dialog);
  dialog.addEventListener('close',()=>{
    dialog.remove();
    if(currentDialog!==dialog)return;
    currentDialog=null;document.documentElement.classList.remove('ev-open');
    if(trigger?.isConnected)trigger.focus({preventScroll:true});
  },{once:true});
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  });
  currentDialog=dialog;
  dialog.showModal();document.documentElement.classList.add('ev-open');
}
