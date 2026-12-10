"use client";

import {Fragment,useEffect,useState} from "react";
import {conjugationKey,conjugationPattern,conjugationPatterns,conjugationPersons,inseparableVerbs,perfektHelpers,separablePrefix,separablePrefixMeanings,splitForm,verbCases,type Conjugation} from "@/lib/study/conjugations";
import type {SubjectVocabularyItem} from "@/lib/study/subject-sheets";
import {SubjectVocabularyVisual} from "./SubjectIllustration";
import {LineAudio} from "./StudyAudio";

type Layout="cards"|"list"|"memorize";
type BandGrouping="pattern"|"separable"|"case"|"aux"|"lesson";
const layouts:{id:Layout;label:string}[]=[{id:"cards",label:"Cards"},{id:"list",label:"Compact list"},{id:"memorize",label:"Memorize"}];
const bandGroupings:{id:BandGrouping;label:string}[]=[{id:"pattern",label:"Conjugation pattern"},{id:"separable",label:"Separable verbs"},{id:"case",label:"Case"},{id:"aux",label:"Perfekt helper"},{id:"lesson",label:"Lesson"}];
const sayPersons=["ich","du","er","wir","ihr","sie"];
/** Kursbuch page where each lesson starts; verbs carry lesson tags, not exact pages. */
const lessonStartPage:Record<number,number>={1:11,2:15,3:19,4:29,5:33,6:37,7:47,8:51,9:55,10:65,11:69,12:73};
const pageLimits:{value:number;label:string}[]=[{value:14,label:"p. 14 · L1"},{value:18,label:"p. 18 · L1–2"},{value:28,label:"p. 28 · L1–3"},{value:32,label:"p. 32 · L1–4"},{value:36,label:"p. 36 · L1–5"},{value:46,label:"p. 46 · L1–6"},{value:49,label:"p. 49 · L1–7"},{value:54,label:"p. 54 · L1–8"},{value:64,label:"p. 64 · L1–9"},{value:68,label:"p. 68 · L1–10"},{value:72,label:"p. 72 · L1–11"},{value:999,label:"All pages"}];
const firstPage=(lessons:readonly number[])=>Math.min(...lessons.map(n=>lessonStartPage[n]??999),999);

function lookup(item:SubjectVocabularyItem,conjugations:Record<string,Conjugation>){
  const key=conjugationKey(item.de);
  return conjugations[key]??conjugations[key.split(" ")[0]??""];
}
function Form({verb,form,prefix=""}:{verb:string;form:string;prefix?:string}){
  const [kept,changed]=splitForm(verb,form,prefix);
  return <span lang="de">{kept}<b>{changed}</b>{prefix?<> <em className="conjugation-prefix">{prefix}</em></>:null}</span>;
}
function Participle({participle,prefix}:{participle:string;prefix:string}){
  if(prefix&&participle.startsWith(`${prefix}ge`))return <><em className="conjugation-prefix">{prefix}</em><b>ge</b>{participle.slice(prefix.length+2)}</>;
  return <>{participle}</>;
}
function Example({text}:{text:string}){
  return <>{text.split(/(\[[^\]]+\])/u).map((part,index)=>part.startsWith("[")?<mark key={index}>{part.slice(1,-1)}</mark>:<Fragment key={index}>{part}</Fragment>)}</>;
}
function readParam<T extends string>(name:string,allowed:readonly T[]):T|undefined{
  const value=new URLSearchParams(window.location.search).get(name);
  return allowed.find(option=>option===value);
}
function writeParam(name:string,value:string,defaultValue:string){
  const params=new URLSearchParams(window.location.search);
  if(value===defaultValue)params.delete(name);else params.set(name,value);
  const query=params.toString();
  window.history.replaceState(window.history.state,"",`${window.location.pathname}${query?`?${query}`:""}${window.location.hash}`);
}

export function ConjugationSheet({items,conjugations}:{items:readonly SubjectVocabularyItem[];conjugations:Record<string,Conjugation>}){
  const [layout,setLayout]=useState<Layout>("cards");
  const [band,setBand]=useState<BandGrouping>("pattern");
  const [revealed,setRevealed]=useState<Set<string>>(()=>new Set());
  const [revealAll,setRevealAll]=useState(false);
  const [upTo,setUpTo]=useState(999);
  useEffect(()=>{
    const savedLayout=readParam("conj",["cards","list","memorize"] as const);if(savedLayout)setLayout(savedLayout);
    const savedPage=Number(new URLSearchParams(window.location.search).get("upto"));if(pageLimits.some(limit=>limit.value===savedPage))setUpTo(savedPage);
    const savedBand=readParam("band",["pattern","separable","case","aux","lesson"] as const);if(savedBand)setBand(savedBand);
  },[]);
  const chooseLayout=(next:Layout)=>{setLayout(next);writeParam("conj",next,"cards");};
  const chooseUpTo=(next:number)=>{setUpTo(next);writeParam("upto",String(next),"999");};
  const chooseBand=(next:BandGrouping)=>{setBand(next);writeParam("band",next,"pattern");};
  const toggle=(key:string)=>setRevealed(old=>{const next=new Set(old);if(next.has(key))next.delete(key);else next.add(key);return next;});
  const seen=new Set<string>();
  const rows:{item:SubjectVocabularyItem;c:Conjugation}[]=[];
  const missing:SubjectVocabularyItem[]=[];
  for(const item of items){
    const c=lookup(item,conjugations);
    if(c&&firstPage(item.studyTags.lessons)>upTo)continue;
    if(c){const key=conjugationKey(c.verb);if(!seen.has(key)){seen.add(key);rows.push({item,c});}}
    else if(item.category==="Verb"&&/^[a-zäöüß ]+$/iu.test(item.de))missing.push(item);
  }
  const lessonsOf=(item:SubjectVocabularyItem)=>item.studyTags.lessons;
  const bands:{id:string;label:string;rule:string;rows:typeof rows}[]=
    band==="case"?verbCases.map(c=>({id:c.id,label:c.label,rule:c.rule,rows:rows.filter(row=>(row.c.grammar?.case??"none")===c.id)}))
    :band==="aux"?perfektHelpers.map(h=>({id:h.id,label:h.label,rule:h.rule,rows:rows.filter(row=>(row.c.grammar?.aux??"haben")===h.id)}))
    :band==="separable"?(()=>{
      const sep=rows.filter(row=>conjugationPattern(row.c)==="separable");
      const prefixes=[...new Set(sep.map(row=>separablePrefix(row.c)))].sort((a,b)=>sep.filter(r=>separablePrefix(r.c)===b).length-sep.filter(r=>separablePrefix(r.c)===a).length||a.localeCompare(b,"de"));
      return [...prefixes.map(prefix=>({id:`prefix-${prefix}`,label:`${prefix}-`,rule:separablePrefixMeanings[prefix]??"",rows:sep.filter(row=>separablePrefix(row.c)===prefix)})),
        {id:"inseparable",label:"Never separate: be-, ver-, er-",rule:"These prefixes stay on the verb and the Perfekt has no ge-: bekommen → hat bekommen, verstehen → hat verstanden.",rows:rows.filter(row=>inseparableVerbs.has(conjugationKey(row.c.verb)))}];
    })()
    :band==="lesson"?[...new Set(rows.flatMap(row=>lessonsOf(row.item)))].sort((a,b)=>a-b).map(n=>({id:`lesson-${n}`,label:`Lesson ${n}`,rule:`Verbs taught or used in Lesson ${n}.`,rows:rows.filter(row=>lessonsOf(row.item).includes(n))}))
    :conjugationPatterns.map(p=>({id:p.id,label:p.label,rule:p.rule,rows:rows.filter(row=>conjugationPattern(row.c)===p.id)}));
  const visual=(item:SubjectVocabularyItem)=><span className="conjugation-visual" aria-hidden="true"><SubjectVocabularyVisual de={item.de} category={item.category} cardId={item.cardId} subject="verbs"/></span>;
  const tags=(item:SubjectVocabularyItem,c:Conjugation)=>{
    const pattern=conjugationPatterns.find(p=>p.id===conjugationPattern(c));
    const verbCase=verbCases.find(v=>v.id===(c.grammar?.case??""));
    const aux=c.grammar?.aux;
    return <div className="conjugation-tags">
      {pattern&&<span className={`conjugation-tag conjugation-pattern-${pattern.id}`}>{pattern.label}</span>}
      {verbCase&&<span className={`conjugation-tag conjugation-case-${verbCase.id}`}>{verbCase.label}</span>}
      {aux&&<span className={`conjugation-tag conjugation-aux-${aux}`}>Perfekt: {aux==="sein"?"ist":"hat"}</span>}
      {lessonsOf(item).map(n=><span key={n} className="conjugation-tag conjugation-lesson">L{n}</span>)}
    </div>;
  };
  const extras=(c:Conjugation,hidden:boolean)=>{
    const g=c.grammar;
    if(!g)return null;
    const perfekt=`${g.aux==="sein"?"ist":"hat"} ${g.participle}`;
    const prefix=separablePrefix(c);
    const plain=g.example.replace(/[[\]]/gu,"");
    return <div className={`conjugation-extras conjugation-case-${g.case}`}>
      <div className="conjugation-line"><LineAudio text={perfekt} compact label={`Play ${perfekt}`}/><div><small>Perfekt</small><b lang="de">{hidden?<span className="conjugation-blank">?</span>:<>{g.aux==="sein"?"ist":"hat"} <Participle participle={g.participle} prefix={prefix}/></>}</b></div></div>
      <div className="conjugation-line conjugation-example"><LineAudio text={plain} compact label="Play example"/><div><span lang="de"><Example text={g.example}/></span><small>{g.exampleEn}</small></div></div>
    </div>;
  };
  const formCell=(c:Conjugation,form:string,index:number,hidden:boolean)=><span className="conjugation-form">
    <LineAudio text={`${sayPersons[index]} ${form}`} src={c.audio?.[index]??null} compact label={`Play ${sayPersons[index]} ${form}`}/>
    <span><i>{conjugationPersons[index]}</i> {hidden?<span className="conjugation-blank">?</span>:<Form verb={c.verb} form={form} prefix={separablePrefix(c)}/>}</span>
  </span>;
  const head=(item:SubjectVocabularyItem,c:Conjugation)=><header>{visual(item)}<div className="conjugation-title"><strong lang="de">{c.verb}</strong><span>{c.meaning||item.meaning}</span></div><LineAudio text={c.verb} src={item.audio} compact label={`Play ${c.verb}`}/></header>;
  return <div className={`conjugation-sheet conjugation-layout-${layout}`} data-conjugation-sheet data-conjugation-layout={layout}>
    <div className="conjugation-toolbar subject-print-hide">
      <div role="group" aria-label="Conjugation layout">{layouts.map(option=><button key={option.id} type="button" aria-pressed={layout===option.id} onClick={()=>chooseLayout(option.id)}>{option.label}</button>)}</div>
      <label className="conjugation-band-select">Group verbs by <select value={band} onChange={event=>chooseBand(event.target.value as BandGrouping)}>{bandGroupings.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
      <label className="conjugation-band-select">Course book up to <select value={upTo} onChange={event=>chooseUpTo(Number(event.target.value))}>{pageLimits.map(limit=><option key={limit.value} value={limit.value}>{limit.label}</option>)}</select></label>
      {layout==="memorize"&&<button type="button" className="conjugation-reveal-all" aria-pressed={revealAll} onClick={()=>{setRevealAll(!revealAll);setRevealed(new Set());}}>{revealAll?"Hide all forms":"Show all forms"}</button>}
    </div>
    <ul className="conjugation-legend" aria-label="Tag key">
      {verbCases.filter(c=>c.id!=="nom").map(c=><li key={c.id}><span className={`conjugation-tag conjugation-case-${c.id}`}>{c.label}</span> {c.rule}</li>)}
      {perfektHelpers.map(h=><li key={h.id}><span className={`conjugation-tag conjugation-aux-${h.id}`}>Perfekt: {h.id==="sein"?"ist":"hat"}</span> {h.rule}</li>)}
    </ul>
    <p className="conjugation-lead">{rows.length} verbs. {layout==="memorize"?"Say the forms aloud, then reveal to check.":"The coloured part is what changes. Tap a speaker to hear it."}</p>
    {band==="separable"&&<SeparableIntro rows={rows.filter(row=>conjugationPattern(row.c)==="separable").map(row=>row.c)}/>}
    {bands.map(group=>{
      if(!group.rows.length)return null;
      return <section key={group.id} className="conjugation-band" data-conjugation-band={group.id} aria-labelledby={`conj-${group.id}`}>
        <h3 id={`conj-${group.id}`}>{group.label} <small>{group.rows.length} verbs</small></h3>
        <p className="conjugation-rule">{group.rule}</p>
        {layout==="list"?<ol className="conjugation-list">{group.rows.map(({item,c})=><li key={c.verb}>
          <div className="conjugation-list-head">{head(item,c)}</div>
          {tags(item,c)}
          <p className="conjugation-list-forms">{c.forms.map((form,index)=><Fragment key={index}>{formCell(c,form,index,false)}</Fragment>)}</p>
          {extras(c,false)}
        </li>)}</ol>
        :<div className="conjugation-grid">{group.rows.map(({item,c})=>{
          const hidden=layout==="memorize"&&!revealAll&&!revealed.has(c.verb);
          return <article key={c.verb} className="conjugation-card">
            {head(item,c)}
            {tags(item,c)}
            <div className="conjugation-forms">{c.forms.map((form,index)=><Fragment key={index}>{formCell(c,form,index,hidden)}</Fragment>)}</div>
            {extras(c,hidden)}
            {layout==="memorize"&&<button type="button" className="conjugation-check" aria-pressed={!hidden} onClick={()=>toggle(c.verb)}>{hidden?"Check forms":"Hide forms"}</button>}
          </article>;
        })}</div>}
      </section>;
    })}
    {missing.length>0&&<section className="conjugation-band conjugation-missing"><h3>No table yet <small>{missing.length}</small></h3><p className="conjugation-rule" lang="de">{missing.map(item=>item.de).join(" · ")}</p></section>}
  </div>;
}

function SeparableIntro({rows}:{rows:Conjugation[]}){
  const families=new Map<string,string[]>();
  for(const c of rows){const prefix=separablePrefix(c);const base=conjugationKey(c.verb).slice(prefix.length);families.set(base,[...(families.get(base)??[]),c.verb]);}
  const shared=[...families].filter(([,verbs])=>verbs.length>1).sort((a,b)=>b[1].length-a[1].length);
  return <section className="conjugation-separable-intro" aria-labelledby="conj-separable-intro">
    <h3 id="conj-separable-intro">Separable verbs <small>{rows.length} verbs</small></h3>
    <div className="conjugation-bracket" aria-label="Sentence bracket: Ich rufe dich morgen an.">
      <div><small>Position 1</small><b lang="de">Ich</b></div>
      <div className="conjugation-bracket-verb"><small>Position 2 · verb</small><b lang="de">rufe</b></div>
      <div><small>middle</small><b lang="de">dich morgen</b></div>
      <div className="conjugation-bracket-end"><small>end · prefix</small><b lang="de">an</b></div>
    </div>
    <div className="conjugation-separable-rules">
      <p><b>Present</b> The verb goes to position 2 and the prefix to the very end: <i lang="de">Der Zug fährt um 8 Uhr ab.</i></p>
      <p><b>Perfekt</b> ge- goes in the middle: <i lang="de">an<b>ge</b>kommen, ein<b>ge</b>kauft, ab<b>ge</b>holt</i></p>
      <p><b>Infinitive</b> stays together after a modal: <i lang="de">Ich muss dich anrufen.</i></p>
    </div>
    {shared.length>0&&<><h4>Families: one base verb, many prefixes</h4><ul className="conjugation-families">{shared.map(([base,verbs])=><li key={base}><b lang="de">{base}</b><span lang="de">{verbs.join(" · ")}</span></li>)}</ul></>}
  </section>;
}
