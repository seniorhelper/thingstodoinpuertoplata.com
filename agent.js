/* Read-only WebMCP tools for browser agents. Does nothing where the API is missing. */
(function(){
  var mc=document.modelContext||navigator.modelContext;
  if(!mc||!mc.registerTool)return;
  var site="Things To Do in Puerto Plata",data;
  function load(){return data||(data=fetch('/guide.json').then(function(r){if(!r.ok)throw new Error('guide.json '+r.status);return r.json()}).catch(function(e){data=null;throw e}))}
  function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
  function out(o){return{content:[{type:'text',text:JSON.stringify(o)}]}}
  function rank(pages,q,lang){
    var w=norm(q).split(/[^a-z0-9]+/).filter(function(x){return x.length>2});
    return pages.filter(function(p){return !lang||p.language===lang}).map(function(p){
      var t=norm(p.title),s=norm(p.summary+' '+(p.quick_answer||'')+' '+JSON.stringify(p.faq||'')),n=0;
      w.forEach(function(x){if(t.indexOf(x)>-1)n+=3;if(s.indexOf(x)>-1)n+=1});
      return{p:p,n:n}}).filter(function(x){return x.n>0}).sort(function(a,b){return b.n-a.n})}
  var tools=[{
    name:'search_guides',description:'Search the travel guides on '+site+'. Returns page titles, summaries and URLs in English or Spanish.',
    inputSchema:{type:'object',properties:{query:{type:'string',description:'What the traveler wants to know'},language:{type:'string',enum:['en','es']}},required:['query']},
    annotations:{readOnlyHint:true},
    execute:async function(i){var d=await load();return out({results:rank(d.pages,i.query,i.language).slice(0,6).map(function(x){return{title:x.p.title,summary:x.p.summary,url:x.p.url,language:x.p.language,updated:x.p.updated}})})}
  },{
    name:'get_quick_answer',description:'Get the short, dated answer and FAQ for one question from '+site+', with the source page URL.',
    inputSchema:{type:'object',properties:{question:{type:'string'},language:{type:'string',enum:['en','es']}},required:['question']},
    annotations:{readOnlyHint:true},
    execute:async function(i){var d=await load(),r=rank(d.pages,i.question,i.language)[0];if(!r)return out({found:false,home:d.url});return out({found:true,title:r.p.title,answer:r.p.quick_answer||r.p.summary,faq:r.p.faq||[],checked:r.p.updated||null,url:r.p.url})}
  }];
  tools.forEach(function(t){try{var r=mc.registerTool(t);if(r&&r.catch)r.catch(function(){})}catch(e){}});
})();
