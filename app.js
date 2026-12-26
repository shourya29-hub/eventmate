import {emptyState, toPaise, INR, guestDue, expenseDue, summarize, inviteText, isState, demoState} from "./model.mjs";
const KEY="eventmate.workspace.v1";
const $=id=>document.getElementById(id);
let state=emptyState(), guestEdit=null, expenseEdit=null;
const status=msg=>{$("storage-status").textContent=msg};
function read() {
  try {const raw=localStorage.getItem(KEY); if(raw){const saved=JSON.parse(raw);if(!isState(saved)) throw Error("Invalid data");state=saved;}}
  catch {status("Could not read the saved workspace; changes may not persist in this browser.");}
}
function persist() {
  try {localStorage.setItem(KEY, JSON.stringify(state)); status("Saved on this device.");}
  catch {status("Browser storage is unavailable or full. Your data works for this session only; export a backup before leaving.");}
}
function commit(){persist();render()}
const text=(id,value)=>{$(id).textContent=value};
const cell=(value)=>{const td=document.createElement("td");td.textContent=value;return td};
function emptyRow(body,col,msg){const tr=document.createElement("tr");const td=cell(msg);td.colSpan=col;td.className="empty";tr.append(td);body.append(tr)}
function button(label, fn, danger=false, accessibleLabel=label){const b=document.createElement("button");b.type="button";b.className="plain"+(danger?" danger":"");b.textContent=label;b.setAttribute("aria-label",accessibleLabel);b.addEventListener("click",fn);return b}
function actions(label,onEdit,onDelete){const td=document.createElement("td");const box=document.createElement("div");box.className="actions";box.append(button("Edit",onEdit,false,`Edit ${label}`),button("Delete",onDelete,true,`Delete ${label}`));td.append(box);return td}
function remove(collection,id,name){if(confirm(`Delete "${name}"? This cannot be undone.`)){state[collection]=state[collection].filter(r=>r.id!==id);if(collection==="guests"&&guestEdit===id)resetGuest();if(collection==="expenses"&&expenseEdit===id)resetExpense();commit()}}
function render() {
  const s=summarize(state);
  text("confirmed",s.confirmed);text("rsvp-detail",`${s.pending} pending · ${s.declined} declined`);
  text("expected",INR(s.expected));text("collected",INR(s.collected));text("outstanding",`${INR(s.outstanding)} outstanding`);
  text("balance",INR(s.balance));$("balance").classList.toggle("negative",s.balance<0);text("planned-balance",`${INR(s.plannedBalance)} planned balance`);
  text("planned-cost",INR(s.plannedCost));text("paid-cost",INR(s.paidCost));text("cost-remaining",INR(s.costRemaining));
  text("guest-count",`${state.guests.length} groups`);text("expense-count",`${state.expenses.length} expenses`);
  const gb=$("guest-rows"),eb=$("expense-rows");gb.replaceChildren();eb.replaceChildren();
  if(!state.guests.length)emptyRow(gb,6,"No guests yet. Add your first guest above.");
  for(const g of state.guests){const row=document.createElement("tr"),rsvp=cell("");const pill=document.createElement("span");pill.className=`pill ${g.rsvp}`;pill.textContent={yes:"Confirmed",pending:"Pending",no:"Declined"}[g.rsvp];rsvp.append(pill);row.append(cell(g.name),cell(g.seats),rsvp,cell(INR(g.paid)),cell(g.rsvp==="yes"?INR(guestDue(g,state.event.fee)):"—"),actions(g.name,()=>editGuest(g),()=>remove("guests",g.id,g.name)));gb.append(row)}
  if(!state.expenses.length)emptyRow(eb,5,"No expenses yet. Add a planned cost to get started.");
  for(const x of state.expenses){const row=document.createElement("tr");row.append(cell(x.name),cell(INR(x.planned)),cell(INR(x.paid)),cell(INR(expenseDue(x))),actions(x.name,()=>editExpense(x),()=>remove("expenses",x.id,x.name)));eb.append(row)}
  $("invite-text").value=inviteText(state.event);
}
function hydrateEvent(){for(const key of Object.keys(state.event))$("event-form").elements.namedItem(key).value=key==="fee"?(state.event.fee/100).toFixed(2):state.event[key]}
function editGuest(g){guestEdit=g.id;const f=$("guest-form");f.elements.namedItem("name").value=g.name;f.elements.namedItem("seats").value=g.seats;f.elements.namedItem("rsvp").value=g.rsvp;f.elements.namedItem("paid").value=(g.paid/100).toFixed(2);text("guest-submit","Save guest");$("guest-cancel").hidden=false;f.elements.namedItem("name").focus()}
function editExpense(x){expenseEdit=x.id;const f=$("expense-form");f.elements.namedItem("name").value=x.name;f.elements.namedItem("planned").value=(x.planned/100).toFixed(2);f.elements.namedItem("paid").value=(x.paid/100).toFixed(2);text("expense-submit","Save expense");$("expense-cancel").hidden=false;f.elements.namedItem("name").focus()}
function resetGuest(){guestEdit=null;$("guest-form").reset();text("guest-submit","Add guest");$("guest-cancel").hidden=true}
function resetExpense(){expenseEdit=null;$("expense-form").reset();text("expense-submit","Add expense");$("expense-cancel").hidden=true}
const id=()=>globalThis.crypto?.randomUUID?.() || (Date.now().toString(36)+"-"+Math.random().toString(36).slice(2));
function nonempty(v){const name=v.trim();if(!name)throw Error("Please enter a name.");return name}
function formHandler(form,handler){$(form).addEventListener("submit",evt=>{evt.preventDefault();try{handler(Object.fromEntries(new FormData(evt.currentTarget)));commit()}catch(err){status(err.message||"Could not save.");}})}
formHandler("event-form",v=>{state.event={name:nonempty(v.name),date:v.date,startTime:v.startTime,endTime:v.endTime,venue:v.venue.trim(),fee:toPaise(v.fee),notes:v.notes.trim()}});
formHandler("guest-form",v=>{const seats=Number(v.seats);if(!Number.isInteger(seats)||seats<1||seats>10000)throw Error("Enter 1–10,000 attendees.");const g={id:guestEdit||id(),name:nonempty(v.name),seats,rsvp:v.rsvp,paid:toPaise(v.paid)};state.guests=guestEdit?state.guests.map(old=>old.id===guestEdit?g:old):[...state.guests,g];resetGuest()});
formHandler("expense-form",v=>{const x={id:expenseEdit||id(),name:nonempty(v.name),planned:toPaise(v.planned),paid:toPaise(v.paid)};state.expenses=expenseEdit?state.expenses.map(old=>old.id===expenseEdit?x:old):[...state.expenses,x];resetExpense()});
$("guest-cancel").addEventListener("click",resetGuest);$("expense-cancel").addEventListener("click",resetExpense);
$("demo").addEventListener("click",()=>{if((state.event.name||state.guests.length||state.expenses.length)&&!confirm("Replace your current data with a fictional sample? Export a backup first."))return;state=demoState();hydrateEvent();resetGuest();resetExpense();commit()});
$("clear").addEventListener("click",()=>{if(!confirm("Clear all event details, guests and expenses on this device? This cannot be undone."))return;state=emptyState();hydrateEvent();resetGuest();resetExpense();commit()});
$("copy-invite").addEventListener("click",async()=>{const area=$("invite-text");try{await navigator.clipboard.writeText(area.value);text("copy-status","Copied to clipboard. Share wherever you choose.");}catch{area.focus();area.select();text("copy-status","Invitation selected. Use your device’s Copy command.");}});
$("export").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="eventmate-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status("Backup downloaded. Keep it private: it contains guest labels and payment records.")});
read();hydrateEvent();render();
