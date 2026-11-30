import {openEvidence} from "./evidence.js";

const modes = ["Chat", "Work"];
const sets = ["Core", "Extended"];
const model = {Chat: "6.2 Instant", Work: "GPT-6 Luna / Light"};
const titles = {
  C01: "สั่งคู่มือให้ครบสามห้องอบรม", C02: "เวลาเฉลี่ยของนักศึกษาสองกลุ่ม",
  C03: "จัดลำดับรอบนำเสนอ", C04: "หาข้อสรุปจากกติกาการถือบัตร",
  C05: "เวลารอคิวที่เป็นตัวแทนของกลุ่ม", C06: "อ่านผลสำรวจที่เลือกได้หลายข้อ",
  C07: "คำนวณเงินคืนเมื่อยกเลิกห้อง", C08: "ตรวจคุณสมบัติผู้ขอทุน",
  C09: "ยืนยันยอดผู้เข้าอบรมจากสองแหล่ง", C10: "ตีความผลโหวตขยายเวลาเปิดห้องสมุด",
  C11: "เขียนประกาศย้ายห้องอ่านหนังสือ", C12: "ตอบอีเมลเรื่องกำหนดคืนอุปกรณ์",
  X01: "เลือกชุดรถให้ค่าเดินทางต่ำที่สุด", X02: "หาความน่าจะเป็นเมื่อรู้ผลการสุ่ม",
  X03: "หาตารางเวรที่เป็นไปได้ทั้งหมด", X04: "เลือกโครงการภายในเก้าชั่วโมง",
  X05: "เทียบอัตราผ่านเมื่อยังรู้ผลไม่ครบ", X06: "อธิบายอันดับที่กลับด้านเมื่อรวมข้อมูล",
  X07: "เบิกค่าเดินทางภายใต้เพดานสองระดับ", X08: "นับวันยื่นอุทธรณ์เมื่อระบบขัดข้อง",
  X09: "ประเมินหลักฐานว่าเวิร์กช็อปได้ผล", X10: "แยกข้อเสนอทดลองจากการอนุมัติทั่วมหาวิทยาลัย",
  X11: "แจ้งกำหนดส่งเอกสารขอทุนสองรายการ", X12: "แก้ประกาศเรื่องคาบแล็บและข้อยกเว้น"
};
const skills = {
  "Numerical reasoning":"คำนวณ", "Logic and scheduling":"ตรรกะและจัดตาราง",
  "Interpreting data":"ตีความข้อมูล", "University policy":"ใช้ระเบียบมหาวิทยาลัย",
  "Evaluating evidence":"ประเมินหลักฐาน", "Constrained writing":"เขียนตามข้อกำหนด"
};
const $ = (selector) => document.querySelector(selector);
function node(tag, cls, content) {
  const tagNode = document.createElement(tag);
  if (cls) tagNode.className = cls;
  if (content !== undefined) tagNode.textContent = String(content);
  return tagNode;
}
function total(q, mode, plan) {
  return q.results[mode][plan].marks.reduce((a,b)=>a+b,0);
}
function comparison(q,mode) {
  return Math.sign(total(q,mode,"Edu") - total(q,mode,"Personal"));
}
function groupSummary(group, mode) {
  const res = {Edu:0, Personal:0, eduWins:0, personalWins:0, ties:0};
  for (const q of group) {
    res.Edu += total(q,mode,"Edu");
    res.Personal += total(q,mode,"Personal");
    const diff = comparison(q,mode);
    res[diff>0?"eduWins":diff<0?"personalWins":"ties"]++;
  }
  return res;
}
function renderMap(questions) {
  let ties=0;
  for(const mode of modes) {
    const row=node("div","matrix-row");
    row.append(node("span","matrix-label",mode));
    for (const q of questions) {
      const diff=comparison(q,mode);
      const outcome=diff===0?"เสมอ":diff>0?"Edu สูงกว่า":"Personal สูงกว่า";
      if (!diff) ties++;
      const dot=node("span","dot "+(diff===0?"tie":diff>0?"edu":"personal"));
      dot.title=q.id+" · "+mode+" · "+outcome;
      dot.setAttribute("aria-hidden","true");
      row.append(dot);
    }
    $("#matrix").append(row);
  }
  $("#tie-count").textContent=String(ties);
}
function start(questions) {
  const params=new URLSearchParams(location.search);
  const state={
    mode:modes.includes(params.get("mode"))?params.get("mode"):"Work",
    set:sets.includes(params.get("set"))?params.get("set"):"All",
    different:params.get("different")==="1"
  };
  function syncTable(){
    for(const b of document.querySelectorAll("[data-mode]")) b.setAttribute("aria-pressed",String(b.dataset.mode===state.mode));
    $("#set").value=state.set;
    $("#different").checked=state.different;
    const visible=questions.filter(q=>(state.set==="All"||q.set===state.set)&&(!state.different||comparison(q,state.mode)!==0));
    $("#count").textContent=visible.length+" ข้อ จาก "+questions.length+" ข้อ";
    const rows=document.createDocumentFragment();
    for(const q of visible){
      const tr=node("tr"), idCell=node("td"), info=node("td");
      const button=node("button","open-item",q.id);
      button.type="button";
      button.setAttribute("aria-label","เปิดคำตอบ "+q.id+" · "+titles[q.id]);
      button.setAttribute("aria-haspopup","dialog");
      idCell.append(button);
      info.append(node("span","q-title",titles[q.id]),node("span","q-meta",[q.set,q.language==="Thai"?"ไทย":"อังกฤษ",skills[q.skill]].join(" · ")));
      tr.append(idCell,info,node("td","score-value edu-text",total(q,state.mode,"Edu")),node("td","score-value personal-text",total(q,state.mode,"Personal")));
      const icon=node("td","row-chevron","›");
      icon.setAttribute("aria-hidden","true");
      tr.append(icon);
      tr.addEventListener("click",()=>openEvidence(q,state.mode,button));
      rows.append(tr);
    }
    $("#rows").replaceChildren(rows);
    $("#empty").hidden=visible.length!==0;
  }
  function updateFilters() {
    syncTable();
    const url=new URL(location.href);
    url.searchParams.set("mode",state.mode);
    if(state.set==="All") url.searchParams.delete("set");
    else url.searchParams.set("set",state.set);
    if(state.different) url.searchParams.set("different","1");
    else url.searchParams.delete("different");
    url.hash="questions";
    history.replaceState(null,"",url);
  }
  function jumpToSet(set,mode){
    Object.assign(state,{set,mode,different:false});
    updateFilters();
    $("#questions-title").setAttribute("tabindex","-1");
    $("#questions-title").focus({preventScroll:true});
    $("#questions").scrollIntoView({block:"start"});
  }
  function chart(mode){
    const el=node("article","chart"), head=node("div","chart-title");
    head.append(node("h3","",mode),node("span","model",model[mode]));el.append(head);
    for(const set of sets) {
      const group=questions.filter(q=>q.set===set), s=groupSummary(group,mode);
      const choice=node("button","chart-choice");
      choice.type="button";
      choice.setAttribute("aria-label","ดูผลรายข้อ "+mode+" "+set+" · Edu "+s.Edu+" และ Personal "+s.Personal+" จาก 48");
      choice.addEventListener("click",()=>jumpToSet(set,mode));
      let label;
      if(s.ties===group.length) label="เสมอทั้ง "+s.ties+" ข้อ";
      else label=[s.eduWins&&"Edu สูงกว่า "+s.eduWins,"เสมอ "+s.ties,s.personalWins&&"Personal สูงกว่า "+s.personalWins].filter(Boolean).join(" · ");
      const line=node("span","chart-line");line.append(node("strong","",set),node("small","",label));choice.append(line);
      for(const plan of ["Edu","Personal"]){
        const pair=node("span","bar-row"), track=node("span","track"), bar=node("span","bar "+plan.toLowerCase(),s[plan]);
        bar.style.width=(s[plan]/(4*group.length)*100)+"%"; track.append(bar);
        pair.append(node("span","bar-name",plan),track);choice.append(pair);
      }
      el.append(choice);
    }
    const axisRow=node("div","axis-row"), axis=node("div","axis");
    for(const tick of [0,12,24,36,48])axis.append(node("span","",tick));
    axisRow.setAttribute("aria-hidden","true");axisRow.append(node("span"),axis);el.append(axisRow);return el;
  }
  renderMap(questions);
  $("#charts").append(...modes.map(chart));
  $("#mode-controls").addEventListener("click",event=>{
    const b=event.target.closest("[data-mode]");
    if(b){state.mode=b.dataset.mode;updateFilters();}
  });
  $("#set").addEventListener("change",e=>{state.set=e.target.value;updateFilters();});
  $("#different").addEventListener("change",e=>{state.different=e.target.checked;updateFilters();});
  $("#reset-diff").addEventListener("click",()=>{state.different=false;updateFilters();$("#different").focus();});
  $("#demo").addEventListener("click",e=>openEvidence(questions.find(q=>q.id==="X03"),"Work",e.currentTarget));
  syncTable();
  const nav=[...document.querySelectorAll(".mast nav a")];
  const navSections=nav.map(a=>$(a.hash));
  let scheduled=false;
  function highlight(){
    let active=0;
    for(let i=1;i<navSections.length;i++) if(navSections[i].getBoundingClientRect().top<innerHeight*.38) active=i;
    if(window.scrollY+innerHeight>=document.documentElement.scrollHeight-3) active=nav.length-1;
    nav.forEach((link,i)=>{if(active===i) link.setAttribute("aria-current","location");else link.removeAttribute("aria-current");});
    scheduled=false;
  }
  window.addEventListener("scroll",()=>{if(!scheduled){scheduled=true;requestAnimationFrame(highlight);}},{passive:true});
  highlight();
}
try {
  const response=await fetch("./benchmark.json");
  if(!response.ok) throw Error("Dataset "+response.status);
  start((await response.json()).questions);
} catch(error) {
  $("#error").hidden=false;
  console.error(error);
}
