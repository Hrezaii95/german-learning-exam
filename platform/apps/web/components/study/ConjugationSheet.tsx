"use client";

import {useEffect,useState} from "react";
import {conjugationKey,conjugationPattern,conjugationPatterns,conjugationPersons,splitForm,type Conjugation} from "@/lib/study/conjugations";
import type {SubjectVocabularyItem} from "@/lib/study/subject-sheets";

type Layout="cards"|"list"|"memorize";
const layouts:{id:Layout;label:string}[]=[{id:"cards",label:"Cards"},{id:"list",label:"Compact list"},{id:"memorize",label:"Memorize"}];

function lookup(item:SubjectVocabularyItem,conjugations:Record<string,Conjugation>){
  const key=conjugationKey(item.de);
  return conjugations[key]??conjugations[key.split(" ")[0]??""];
}
function Form({verb,form}:{verb:string;form:string}){
  const [kept,changed]=splitForm(verb,form);
  return <span lang="de">{kept}<b>{changed}</b></span>;
}

export function ConjugationSheet({items,conjugations}:{items:readonly SubjectVocabularyItem[];conjugations:Record<string,Conjugation>}){
  const [layout,setLayout]=useState<Layout>("cards");
  const [revealed,setRevealed]=useState<Set<string>>(()=>new Set());
  const [revealAll,setRevealAll]=useState(false);
  useEffect(()=>{const value=new URLSearchParams(window.location.search).get("conj");if(value==="list"||value==="memorize"||value==="cards")setLayout(value);},[]);
  const chooseLayout=(next:Layout)=>{
    setLayout(next);
    const params=new URLSearchParams(window.location.search);
    if(next==="cards")params.delete("conj");else params.set("conj",next);
    const query=params.toString();
    window.history.replaceState(window.history.state,"",`${window.location.pathname}${query?`?${query}`:""}${window.location.hash}`);
  };
  const toggle=(key:string)=>setRevealed(old=>{const next=new Set(old);if(next.has(key))next.delete(key);else next.add(key);return next;});
  const seen=new Set<string>();
  const rows:{item:SubjectVocabularyItem;c:Conjugation}[]=[];
  const missing:SubjectVocabularyItem[]=[];
  for(const item of items){
    const c=lookup(item,conjugations);
    if(c){const key=conjugationKey(c.verb);if(!seen.has(key)){seen.add(key);rows.push({item,c});}}
    else if(item.category==="Verb")missing.push(item);
  }
  const lessons=(item:SubjectVocabularyItem)=>item.studyTags.lessons.length>0&&<small>L{item.studyTags.lessons.join(", ")}</small>;
  return <div className={`conjugation-sheet conjugation-layout-${layout}`} data-conjugation-sheet data-conjugation-layout={layout}>
    <div className="conjugation-toolbar subject-print-hide">
      <div role="group" aria-label="Conjugation layout">{layouts.map(option=><button key={option.id} type="button" aria-pressed={layout===option.id} onClick={()=>chooseLayout(option.id)}>{option.label}</button>)}</div>
      {layout==="memorize"&&<button type="button" className="conjugation-reveal-all" aria-pressed={revealAll} onClick={()=>{setRevealAll(!revealAll);setRevealed(new Set());}}>{revealAll?"Hide all forms":"Show all forms"}</button>}
    </div>
    <p className="conjugation-lead">{rows.length} verbs · grouped by conjugation pattern. {layout==="memorize"?"Say the forms aloud, then tap a card to check.":"The coloured part is what changes."}</p>
    {conjugationPatterns.map(pattern=>{
      const group=rows.filter(row=>conjugationPattern(row.c)===pattern.id);
      if(!group.length)return null;
      return <section key={pattern.id} className="conjugation-band" data-conjugation-pattern={pattern.id} aria-labelledby={`conj-${pattern.id}`}>
        <h3 id={`conj-${pattern.id}`}>{pattern.label} <small>{group.length} verbs</small></h3>
        <p className="conjugation-rule">{pattern.rule}</p>
        {layout==="list"?<ol className="conjugation-list">{group.map(({item,c})=><li key={c.verb}>
          <div className="conjugation-list-head"><strong lang="de">{c.verb}</strong><span>{c.meaning||item.meaning}</span>{lessons(item)}</div>
          <p className="conjugation-list-forms">{c.forms.map((form,index)=><span key={index}><i>{conjugationPersons[index]}</i> <Form verb={c.verb} form={form}/></span>)}</p>
        </li>)}</ol>
        :<div className="conjugation-grid">{group.map(({item,c})=>{
          const hidden=layout==="memorize"&&!revealAll&&!revealed.has(c.verb);
          const table=<table><tbody>{c.forms.map((form,index)=><tr key={index}><th scope="row">{conjugationPersons[index]}</th><td>{hidden?<span className="conjugation-blank" aria-label="hidden form">?</span>:<Form verb={c.verb} form={form}/>}</td></tr>)}</tbody></table>;
          const head=<header><strong lang="de">{c.verb}</strong><span>{c.meaning||item.meaning}</span>{lessons(item)}</header>;
          return layout==="memorize"
            ?<button type="button" key={c.verb} className="conjugation-card conjugation-card-quiz" aria-pressed={!hidden} onClick={()=>toggle(c.verb)}>{head}{table}</button>
            :<article key={c.verb} className="conjugation-card">{head}{table}</article>;
        })}</div>}
      </section>;
    })}
    {missing.length>0&&<section className="conjugation-band conjugation-missing"><h3>No table yet <small>{missing.length}</small></h3><p className="conjugation-rule" lang="de">{missing.map(item=>item.de).join(" · ")}</p></section>}
  </div>;
}
