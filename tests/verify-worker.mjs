import assert from 'node:assert/strict';
import worker from '../worker.mjs';
import {LAUNCH} from '../launch-config.mjs';
const records=new Map();
const env={TRADESLY_KV:{put:async(k,v)=>records.set(k,JSON.parse(v))}};
const request=(route,payload)=>new Request(`https://tradesly.co.uk${route}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
const lead={niche_slug:'roofing',job_id:'roof-replacement',answers:{size:'3bed-semi',material:'slate'},estimate_low:6500,estimate_high:9500,pricing_version:'2026-11-04',postcode:'M20 6FR',name:'Test Only',phone:'07700 900000',email:'website-test@example.com',timeframe:'asap',homeowner:true,problem:'Test only: replace the roof on a 3-bed semi.',gdpr_consent:true,gdpr_consent_at:new Date().toISOString(),consent_version:LAUNCH.consentVersion};
let checks=0;
const rejects=async(route,base,patches)=>{for(const patch of patches){
 const before=records.size;const response=await worker.fetch(request(route,{...base,...patch}),env,{});
 assert.equal(response.status,400,`expected 400 for ${JSON.stringify(patch)}`);assert.equal(records.size,before);checks++;
}};
await rejects('/api/lead',lead,[{niche_slug:'astrology'},{job_id:''},{job_id:'Roof Replacement!'},{postcode:'M20'},{postcode:'12345'},{gdpr_consent:false},{email:'invalid'},{name:''},{phone:''},{phone:'12345'},{timeframe:'someday'},{homeowner:'maybe'},{estimate_low:9000,estimate_high:100},{answers:'slate'}]);
for(const patch of [{},{postcode:'SW1A 1AA',niche_slug:'garden-landscaping',job_id:'garden-maintenance'},{postcode:'EH1 1YZ',niche_slug:'boilers',job_id:'other',answers:{},estimate_low:null,estimate_high:null,problem:'Something else: fix a squeaky boiler',homeowner:false,phone:'+44 7700 900001'}]){
 const response=await worker.fetch(request('/api/lead',{...lead,...patch}),env,{});assert.equal(response.status,200,`expected 200 for ${JSON.stringify(patch)}`);
 const stored=records.get('lead:'+(await response.json()).lead_id);
 assert.equal(stored.matching_policy,'shared-3');assert.equal(stored.max_buyers,3);
 assert.equal(stored.consumer.consent_version,LAUNCH.consentVersion);assert.equal(stored.consumer.consent_scope,'shared-3');
 assert.equal(stored.job.id,patch.job_id||lead.job_id);assert.equal(stored.consumer.name,'Test Only');assert.ok(stored.consumer.phone);
 assert.equal(typeof stored.consumer.homeowner,'boolean');checks++;
}
const buyer={business_name:'Preview test business',contact_name:'Test only',email:'website-test@example.com',phone:'07700900000',niches:['roofing','guttering'],postcodes:['M20','SW1A'],daily_cap:1,tiers:['T1'],terms_consent:true,terms_version:LAUNCH.consentVersion};
await rejects('/api/buyer-apply',buyer,[{niches:['astrology']},{postcodes:['12345']},{postcodes:[' ']},{terms_consent:false}]);
const accepted=await worker.fetch(request('/api/buyer-apply',buyer),env,{});assert.equal(accepted.status,200);const acceptedBody=await accepted.json();const partner=records.get('buyer_pending:'+acceptedBody.buyer_id);assert.equal(partner.terms_version,LAUNCH.consentVersion);assert.equal(partner.matching_policy,'shared-3');checks++;
const pitch=await worker.fetch(new Request('https://tradesly.co.uk/pitch?niche=solar&ref=old-pitch'),env,{});
assert.equal(pitch.status,302);assert.equal(pitch.headers.get('location'),'https://tradesly.co.uk/for-tradespeople.html?niche=solar&ref=old-pitch');checks++;
console.log(JSON.stringify({checks,passed:true,storage:'in-memory mock only',externalRequests:0},null,2));
