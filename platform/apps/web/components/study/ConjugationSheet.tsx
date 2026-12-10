"use client";

import {conjugationKey,conjugationPattern,conjugationPatterns,conjugationPersons,splitForm,type Conjugation} from "@/lib/study/conjugations";
import type {SubjectVocabularyItem} from "@/lib/study/subject-sheets";

function lookup(item:SubjectVocabularyItem,conjugations:Record<string,Conjugation>){
  const key=conjugationKey(item.de);
  return conjugations[key]??conjugations[key.split(" ")[0]??""];
}

export function ConjugationSheet({items,conjugations}:{items:readonly SubjectVocabularyItem[];conjugations:Record<string,Conjugation>}){
  const seen=new Set<string>();
  const rows:{item:SubjectVocabularyItem;c:Conjugation}[]=[];
  const missing:SubjectVocabularyItem[]=[];
  for(const item of items){
    const c=lookup(item,conjugations);
    if(c){const key=conjugationKey(c.verb);if(!seen.has(key)){seen.add(key);rows.push({item,c});}}
    else if(item.category==="Verb"||item.studyTags.concepts.includes("verbs"))missing.push(item);
  }
  return <div className="conjugation-sheet" data-conjugation-sheet>
    <p className="conjugation-lead">{rows.length} verbs · grouped by conjugation pattern. The coloured part is what changes.</p>
    {conjugationPatterns.map(pattern=>{
      const group=rows.filter(row=>conjugationPattern(row.c)===pattern.id);
      if(!group.length)return null;
      return <section key={pattern.id} className="conjugation-band" data-conjugation-pattern={pattern.id} aria-labelledby={`conj-${pattern.id}`}>
        <h3 id={`conj-${pattern.id}`}>{pattern.label} <small>{group.length} verbs</small></h3>
        <p className="conjugation-rule">{pattern.rule}</p>
        <div className="conjugation-grid">{group.map(({item,c})=><article key={c.verb} className="conjugation-card">
          <header><strong lang="de">{c.verb}</strong><span>{c.meaning||item.meaning}</span>{item.studyTags.lessons.length>0&&<small>L{item.studyTags.lessons.join(", ")}</small>}</header>
          <table><tbody>{c.forms.map((form,index)=>{const [kept,changed]=splitForm(c.verb,form);return <tr key={index}><th scope="row">{conjugationPersons[index]}</th><td lang="de">{kept}<b>{changed}</b></td></tr>;})}</tbody></table>
        </article>)}</div>
      </section>;
    })}
    {missing.length>0&&<section className="conjugation-band conjugation-missing"><h3>No table yet <small>{missing.length}</small></h3><p className="conjugation-rule" lang="de">{missing.map(item=>item.de).join(" · ")}</p></section>}
  </div>;
}
