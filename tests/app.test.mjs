import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// A small DOM double exercises the actual application module and HTML IDs;
// this isn't a full browser layout/clipboard test.
test("application entry point: save, modify, reload, reset", async () => {
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 class Element {
   constructor(){this.textContent="";this.value="";this.children=[];this.listeners={};this.hidden=false;this.className="";this.classList={toggle:()=>{}};this.attributes={};}
   addEventListener(name,fn){this.listeners[name]=fn}
   append(...children){this.children.push(...children)}
   replaceChildren(...children){this.children=children}
   setAttribute(key,value){this.attributes[key]=value}
   focus(){} select(){} click(){this.listeners.click?.({currentTarget:this,preventDefault(){}})}
 }
 const elements=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element()]));
 const formValues={"event-form":{name:"",date:"",startTime:"",endTime:"",venue:"",fee:"0",notes:""},"guest-form":{name:"",seats:"1",rsvp:"pending",paid:"0"},"expense-form":{name:"",planned:"",paid:"0"}};
 for(const [formId,defaults] of Object.entries(formValues)){
  const f=elements.get(formId);
  const fields=Object.fromEntries(Object.entries(defaults).map(([k,v])=>{const e=new Element();e.value=v;return [k,e]}));
  f.elements={namedItem:k=>fields[k]};f.fields=fields;
  f.reset=()=>{for(const [k,v] of Object.entries(defaults))fields[k].value=v};
 }
 const get=id=>{assert.ok(elements.has(id),`HTML is missing #${id}`);return elements.get(id)};
 const storage=new Map();
 const globals={document:{getElementById:get,createElement:()=>new Element()},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},FormData:class{constructor(f){this.f=f}*[Symbol.iterator](){for(const [key,field] of Object.entries(this.f.fields))yield[key,String(field.value)]}},confirm:()=>true};
 let prior=new Map();
 for(const [k,v] of Object.entries(globals)){prior.set(k,Object.getOwnPropertyDescriptor(globalThis,k));Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true})}
 try{
  await import("../app.js?first");
  function submit(id,values){const f=get(id);for(const[k,v]of Object.entries(values))f.fields[k].value=v;f.listeners.submit({currentTarget:f,preventDefault(){}})}
  submit("event-form",{name:"Test Meetup",fee:"100.50"});
  submit("guest-form",{name:"First Group",rsvp:"yes",seats:"2",paid:"101"});
  assert.equal(get("confirmed").textContent,2);
  assert.equal(get("expected").textContent,"₹201");
  assert.equal(get("outstanding").textContent,"₹100 outstanding");
  const row=get("guest-rows").children[0];row.children[5].children[0].children[0].click(); // Edit
  submit("guest-form",{paid:"201"});
  assert.equal(get("outstanding").textContent,"₹0 outstanding");
  submit("expense-form",{name:"Hall",planned:"300",paid:"100"});
  assert.equal(get("balance").textContent,"₹101");
  assert.match(get("invite-text").value,/Test Meetup/);
  assert.doesNotMatch(get("invite-text").value,/First Group|Hall/);
  assert.equal(JSON.parse([...storage.values()][0]).guests.length,1);
  // Import anew simulates a reload, reconstructing app state from storage.
  await import("../app.js?reload");
  assert.equal(get("balance").textContent,"₹101");
  assert.equal(get("event-form").fields.name.value,"Test Meetup");
  get("clear").click();
  assert.equal(get("confirmed").textContent,0);
  assert.equal(JSON.parse([...storage.values()][0]).guests.length,0);
  get("demo").click();
  assert.equal(get("confirmed").textContent,6);
 } finally {
  for(const [k,desc] of prior) if(desc)Object.defineProperty(globalThis,k,desc);else delete globalThis[k];
 }
});
