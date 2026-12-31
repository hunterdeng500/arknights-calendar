const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const files=['data.js',...Array.from({length:4},(_,i)=>'history-2026-q'+(i+1)+'.js'),'history-art-2026.js'];
const result=vm.runInNewContext(files.map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n')+'\n({data:calendarData,atlas:archiveArt2026})');
const d=result.data, atlas=result.atlas;
const parse=x=>Date.parse(x.length===10?x+'T00:00:00Z':x+'Z');
const min=parse(d.rangeStart),max=parse(d.rangeEnd)+86400000;
const seen=new Set(),art=new Set();
assert.ok(Number.isFinite(min)&&Number.isFinite(max)&&max>min);
assert.ok(d.versions.length&&parse(d.versions[0].start)===min);
d.versions.forEach((v,i)=>{assert.ok(parse(v.start)>=min&&parse(v.start)<max);if(i)assert.ok(parse(v.start)>parse(d.versions[i-1].start));});
for(const e of d.events){
 assert.match(e.id,/^[a-z0-9-]+$/);assert.ok(!seen.has(e.id),e.id);seen.add(e.id);
 assert.ok(e.category>=1&&e.category<=5);assert.ok(e.title&&e.summary&&e.source&&new URL(e.source).protocol==='https:');
 if(e.start){assert.match(e.start,/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);assert.ok(parse(e.start)<max&&(parse(e.start)>=min||(e.end&&parse(e.end)>=min)),e.id);}
 else {assert.ok(e.window&&e.end===null,e.id);}
 if(e.end){assert.match(e.end,/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);assert.ok(parse(e.end)>=parse(e.start)&&parse(e.end)<max,e.id);}
 if(e.art){assert.ok(e.artSource&&e.artLabel&&(atlas[e.art]?fs.existsSync(path.join(root,'art',atlas[e.art][0]+'.webp')):fs.existsSync(path.join(root,'art',e.art+'.webp'))),e.id);art.add(e.art);}
}
assert.ok(fs.existsSync(path.join(root,'art',d.hero.art+'.webp')));
for(const [key,a] of Object.entries(atlas)){assert.ok(a.length===5&&a.slice(1).every(Number.isInteger)&&a[3]>0&&a[4]>0,key);assert.ok(fs.existsSync(path.join(root,'art',a[0]+'.webp')),key)}
console.log('Validated:',d.events.length,'events;',art.size,'event images; range',d.rangeStart,d.rangeEnd);
