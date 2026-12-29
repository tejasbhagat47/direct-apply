import test from "node:test";
import assert from "node:assert/strict";
import { level, classify, normalize, sync, fetchBoard } from "./sync-openings.mjs";

const now = "2026-12-29T09:00:00.000Z";
const old = "2026-12-28T09:00:00.000Z";
const src = {id:"company", name:"Company", group:"mnc", provider:"greenhouse", board:"company", hosts:[]};
const row = {id:123, internal_job_id:1, title:"Graduate Software Engineer", location:{name:"Bengaluru"}, absolute_url:"https://job-boards.greenhouse.io/company/jobs/123", updated_at:now, first_published:old};
const response = body => ({ok:true, json: async () => body});
const greenhouse = jobs => async url => {
  if (url.endsWith("/jobs")) return response({jobs,meta:{total:jobs.length}});
  const id = url.split("/").at(-1);
  return response(jobs.find(j=>String(j.id)===id));
};

test("normalizes an official posting with original publication date", () => {
  const job = normalize(src,row,now);
  assert.equal(job.level,"Graduate / Entry-level");
  assert.equal(job.publishedAt,old);
  assert.equal(job.url,row.absolute_url);
  assert.equal(job.firstSeen,now);
});
test("unknown published date is not filled from updated_at", () => {
  assert.equal(normalize(src,{...row,first_published:null},now),null);
});
test("filters out foreign, non-technical, prospect, expired, and unsafe links", () => {
  for (const changes of [
    {location:{name:"London, UK"}}, {title:"Sales Manager"}, {internal_job_id:null},
    {application_deadline:old}, {absolute_url:"javascript:alert(1)"},
    {absolute_url:"https://job-boards.greenhouse.io/unrelated/jobs/123"}
  ]) assert.equal(normalize(src,{...row,...changes},now),null);
});
test("title classification avoids promoting experienced management roles", () => {
  assert.equal(level("Senior Associate Engineer"),"Other");
  assert.equal(level("Security Support Engineer Apprentice"),"Apprenticeship");
  assert.equal(level("Software Engineer, Intern"),"Internship");
  assert.equal(level("Associate Software Engineer"),"Associate");
});
test("successful board refresh removes closed jobs and deduplicates; first-seen preserved", async () => {
  const prev = {jobs:[normalize(src,row,old),normalize(src,{...row,id:456,internal_job_id:2,absolute_url:"https://job-boards.greenhouse.io/company/jobs/456"},old)]};
  const result = await sync([src],prev,now,greenhouse([row,row]));
  assert.equal(result.jobs.length,1);
  assert.equal(result.jobs[0].firstSeen,old);
  assert.equal(result.jobs[0].lastSeen,now);
  assert.equal(result.sources[0].status,"ok");
});
test("failed or incomplete feed never passes as current", async () => {
  const prev = {jobs:[normalize(src,row,old)]};
  const result = await sync([src],prev,now,async()=>response({jobs:[row],meta:{total:2}}));
  assert.equal(result.sources[0].status,"unavailable");
  assert.equal(result.jobs[0].lastSeen,old);
});
test("Lever creation dates are not treated as publication dates", async () => {
  const lever = {...src, provider:"lever"};
  const raw = {id:"xyz",text:"Software Intern",country:"IN",categories:{location:"Remote",commitment:"Internship"},createdAt:123,applyUrl:"https://jobs.lever.co/company/xyz/apply"};
  const records = await fetchBoard(lever,async()=>response([raw]));
  const job = normalize(lever,records[0],now);
  assert.equal(job,null); // Lever provides creation time, not verified publication time
});

test("only publication dates in the last ten days are accepted", () => {
  assert.equal(normalize(src,{...row,first_published:"2026-12-19T08:59:59.000Z"},now),null);
  assert.ok(normalize(src,{...row,first_published:"2026-12-19T09:00:00.000Z"},now));
  assert.equal(normalize(src,{...row,first_published:"2026-12-30T09:00:00.000Z"},now),null);
});
test("multiple posts for the same employer job are deduplicated", async () => {
  const duplicate = {...row,id:789,absolute_url:"https://job-boards.greenhouse.io/company/jobs/789"};
  const result = await sync([src],{jobs:[]},now,greenhouse([row,duplicate]));
  assert.equal(result.jobs.length,1);
});

test("SmartRecruiters release date and official detail link are required", async () => {
  const smart = {...src,provider:"smartrecruiters"};
  const record={id:"123",name:"Cloud Engineer Apprentice",visibility:"PUBLIC",location:{country:"in",city:"Pune"},releasedDate:old,typeOfEmployment:{label:"Full-time"}};
  const detail={id:"123",jobId:"req123",postingUrl:"https://jobs.smartrecruiters.com/company/123-cloud-engineer-apprentice"};
  const records=await fetchBoard(smart,async url=>response(url.includes("?")?{content:[record],totalFound:1}:detail),now);
  assert.equal(normalize(smart,records[0],now).url,detail.postingUrl);
  assert.equal(normalize(smart,{...records[0],releasedDate:null},now),null);
});

test("identical company/title/location cards show only one representative", async () => {
  const duplicate = {...row,id:789,internal_job_id:3,absolute_url:"https://job-boards.greenhouse.io/company/jobs/789",location:{name:"Bangalore"}};
  const result = await sync([src],{jobs:[]},now,greenhouse([row,duplicate]));
  assert.equal(result.jobs.length,1);
});

test("explicit experience requirements prevent associate false positives",()=>{
  assert.equal(classify("Associate Technical Services Engineer, Cloud","Full-time","","3-5 years of relevant experience").level,"Other");
  assert.equal(classify("Software Engineer","","","At least 4 years of professional experience").level,"Other");
  assert.equal(classify("Associate Software Engineer","","","2+ years of software development experience").level,"Other");
  assert.equal(classify("Associate Software Engineer","","","1–2 years of software development experience").level,"Graduate / Entry-level");
  assert.equal(classify("Engineer","","entry_level","").level,"Graduate / Entry-level");
  assert.equal(classify("Engineer","","associate","").level,"Associate");
  assert.equal(classify("Software Engineer","","","0–2 years of relevant professional experience").level,"Graduate / Entry-level");
  assert.equal(classify("Graduate Software Engineer","","","3+ years of relevant experience").level,"Other");
  assert.equal(classify("Software Engineer - Junior","","","").level,"Graduate / Entry-level");
  assert.equal(classify("SDE-I","","","").level,"Graduate / Entry-level");
});
test("Greenhouse detail content can classify a generic title; text is not retained",async()=>{
  const generic={...row,title:"Software Engineer",content:"&lt;p&gt;0–2 years of relevant experience&lt;/p&gt;"};
  const records=await fetchBoard(src,greenhouse([generic]),now);
  const job=normalize(src,records[0],now);
  assert.equal(job.level,"Graduate / Entry-level");
  assert.equal(job.qualifications,undefined);
  assert.equal(job.content,undefined);
});
