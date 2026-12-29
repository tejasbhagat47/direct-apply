import test from "node:test";
import assert from "node:assert/strict";
import { level, normalize, sync, fetchBoard } from "./sync-openings.mjs";

const now = "2026-12-29T09:00:00.000Z";
const old = "2026-12-28T09:00:00.000Z";
const src = {id:"company", name:"Company", group:"mnc", provider:"greenhouse", board:"company", hosts:[]};
const row = {id:123, internal_job_id:1, title:"Graduate Software Engineer", location:{name:"Bengaluru"}, absolute_url:"https://job-boards.greenhouse.io/company/jobs/123", updated_at:now, first_published:old};
const response = body => ({ok:true, json: async () => body});

test("normalizes an official posting with original publication date", () => {
  const job = normalize(src,row,now);
  assert.equal(job.level,"Graduate / Entry-level");
  assert.equal(job.publishedAt,old);
  assert.equal(job.url,row.absolute_url);
  assert.equal(job.firstSeen,now);
});
test("unknown published date is not filled from updated_at", () => {
  assert.equal(normalize(src,{...row,first_published:null},now).publishedAt,null);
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
  const prev = {jobs:[normalize(src,row,old),normalize(src,{...row,id:456,absolute_url:"https://job-boards.greenhouse.io/company/jobs/456"},old)]};
  const result = await sync([src],prev,now,async()=>response({jobs:[row,row],meta:{total:2}}));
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
test("Lever fetches published pages and uses only actual application URL", async () => {
  const lever = {...src, provider:"lever"};
  const raw = {id:"xyz",text:"Software Intern",country:"IN",categories:{location:"Remote",commitment:"Internship"},createdAt:123,applyUrl:"https://jobs.lever.co/company/xyz/apply"};
  const records = await fetchBoard(lever,async()=>response([raw]));
  const job = normalize(lever,records[0],now);
  assert.equal(job.level,"Internship");
  assert.equal(job.publishedAt,null);
  assert.equal(job.url,raw.applyUrl);
});
