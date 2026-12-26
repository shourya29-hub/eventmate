// All monetary values are integer paise so totals do not accumulate float errors.
export const emptyState = () => ({
  version: 1,
  event: { name: "", date: "", startTime: "", endTime: "", venue: "", fee: 0, notes: "" },
  guests: [],
  expenses: [],
});
const limit = 1_000_000_000;
const isMoney = n => Number.isSafeInteger(n) && n >= 0 && n <= limit;
const isSeats = n => Number.isSafeInteger(n) && n >= 1 && n <= 10_000;
const str = value => typeof value === "string";
export const toPaise = amount => {
  const raw = String(amount).trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) throw new Error("Enter a nonnegative amount with at most two decimal places.");
  const [rupees, paise = ""] = raw.split(".");
  const value = Number(rupees) * 100 + Number(paise.padEnd(2,"0"));
  if (!isMoney(value)) throw new Error("Amount exceeds ₹1 crore.");
  return value;
};
export const INR = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:n%100===0?0:2,maximumFractionDigits:2}).format(n/100);
export const guestDue = (guest, fee) => guest.rsvp === "yes" ? Math.max(0, guest.seats * fee - guest.paid) : 0;
export const expenseDue = expense => Math.max(0, expense.planned - expense.paid);
export function summarize(state) {
  const sum = { confirmed:0, pending:0, declined:0, expected:0, collected:0, outstanding:0, plannedCost:0, paidCost:0, costRemaining:0 };
  for (const guest of state.guests) {
    if (guest.rsvp === "yes") { sum.confirmed += guest.seats; sum.expected += guest.seats * state.event.fee; sum.outstanding += guestDue(guest,state.event.fee); }
    else if (guest.rsvp === "no") sum.declined += guest.seats;
    else sum.pending += guest.seats;
    sum.collected += guest.paid;
  }
  for (const ex of state.expenses) {sum.plannedCost += ex.planned; sum.paidCost += ex.paid; sum.costRemaining += expenseDue(ex);}
  sum.balance = sum.collected - sum.paidCost;
  sum.plannedBalance = sum.expected - sum.plannedCost;
  return sum;
}
export function isState(value) {
  if (value?.version!==1 || !value.event || !Array.isArray(value.guests) || !Array.isArray(value.expenses)) return false;
  const e = value.event;
  if (!["name","date","startTime","endTime","venue","notes"].every(k=>str(e[k])) || !isMoney(e.fee)) return false;
  if (!value.guests.every(g=>str(g.id)&&str(g.name)&&isSeats(g.seats)&&["yes","no","pending"].includes(g.rsvp)&&isMoney(g.paid))) return false;
  if (!value.expenses.every(x=>str(x.id)&&str(x.name)&&isMoney(x.planned)&&isMoney(x.paid))) return false;
  return true;
}
function dateLabel(date) {
  if (!date) return "";
  const [y,m,d] = date.split("-").map(Number);
  const obj = new Date(y,m-1,d);
  return Number.isNaN(obj.getTime()) ? date : new Intl.DateTimeFormat("en-IN",{dateStyle:"long"}).format(obj);
}
function timeLabel(time) {
  if(!time) return "";
  const [h,m]=time.split(":").map(Number);
  if (!Number.isInteger(h)||!Number.isInteger(m)||h>23||m>59||h<0||m<0) return time;
  return `${h%12||12}:${String(m).padStart(2,"0")} ${h<12?"AM":"PM"}`;
}
export function inviteText(event) {
  const lines=[event.name || "You're invited!"];
  if (event.date) lines.push(`Date: ${dateLabel(event.date)}`);
  if (event.startTime || event.endTime) lines.push(`Time: ${[timeLabel(event.startTime),timeLabel(event.endTime)].filter(Boolean).join(" – ")}`);
  if (event.venue) lines.push(`Venue: ${event.venue}`);
  lines.push(event.fee ? `Fee: ${INR(event.fee)} per attendee` : "Entry: Free");
  if (event.notes.trim()) lines.push("",event.notes.trim());
  return lines.join("\n");
}
export function demoState() {
  return {version:1,event:{name:"Neighbourhood Game Evening",date:"",startTime:"16:00",endTime:"19:00",venue:"Community hall (sample)",fee:25000,notes:"Bring your favourite board game! This is a fictional sample."},
    guests:[{id:"g1",name:"Group A",seats:4,rsvp:"yes",paid:100000},{id:"g2",name:"Group B",seats:3,rsvp:"pending",paid:0},{id:"g3",name:"Group C",seats:2,rsvp:"yes",paid:25000}],
    expenses:[{id:"e1",name:"Hall rental",planned:100000,paid:50000},{id:"e2",name:"Snacks",planned:40000,paid:0}]};
}
