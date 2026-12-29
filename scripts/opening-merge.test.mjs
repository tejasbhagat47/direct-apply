import test from "node:test";
import assert from "node:assert/strict";
import {activeJobs, isEarly} from "../lib/opening-merge.mjs";
const time=Date.parse("2026-12-29T14:00:00.000Z");
const checked=new Date(time).toISOString();
const base={id:"x:123", sourceId:"company", company:"ACME", group:"mnc", title:"Technical Analyst", location:"Bengaluru, India", level:"Other", url:"https://careers.example.com/job/123", requisitionId:"123", publishedAt:"2026-12-25T00:00:00.000Z",firstSeen:checked,lastSeen:checked,employment:"Full time"};
const feeds=jobs=>({generatedAt:checked,sources:[{id:"company",status:"ok",lastChecked:checked}],jobs});
const discovery=jobs=>({generatedAt:checked,jobs});
const early={...base,id:"discovery:acme:123",sourceId:"discovery", level:"Graduate / Entry-level",url:base.url+"?utm_source=demo"};
test("early careers come first but experienced positions remain visible",()=>{
 const experienced={...base,id:"x:234",requisitionId:"234",url:"https://careers.example.com/job/234",title:"Senior Engineer"};
 const result=activeJobs(feeds([experienced]),discovery([early]),time);
 assert.equal(result.length,2);assert.ok(isEarly(result[0].level));assert.equal(result[1].id,experienced.id);
});
test("cross-source URL, requisition and card duplicates collapse",()=>{
 const duplicate={...early,id:"discovery:acme:124",requisitionId:"124",location:"Bangalore",url:"https://careers.example.com/job/124"};
 assert.equal(activeJobs(feeds([base]),discovery([early,duplicate]),time).length,1);
});
test("stale checks, old or ambiguous dates, unsafe URLs and closed listings are hidden",()=>{
 const rows=[{...early,lastSeen:"2026-12-20T00:00:00Z"},{...early,publishedAt:"2026-12-19T00:00:00Z"},{...early,publishedAt:"2026-12-20T00:00:00Z",datePrecision:"relative"},{...early,url:"javascript:alert(1)"},{...early,expiresAt:"2026-12-28T00:00:00Z"}];
 assert.equal(activeJobs(feeds([]),discovery(rows),time).length,0);
});
test("empty early-career feed does not hide other jobs",()=>{
 assert.equal(activeJobs(feeds([base]),discovery([]),time).length,1);
});
