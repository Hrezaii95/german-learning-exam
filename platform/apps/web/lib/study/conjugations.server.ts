import {studyUnits} from "./course-lessons";
import {lessonFourVerbs} from "./lesson-four";
import {verbModels} from "./sheet-topics";
import {conjugationExtras} from "./conjugation-extras";
import {conjugationKey,type Conjugation} from "./conjugations";

/** Every authored present-tense table, keyed by infinitive. First source wins. */
export function loadConjugations():Record<string,Conjugation>{
  const map:Record<string,Conjugation>={};
  const add=(verb:{verb:string;meaning:string;forms:string[];tip?:string})=>{
    const key=conjugationKey(verb.verb);
    if(verb.forms?.length===6&&!map[key])map[key]={verb:verb.verb,meaning:verb.meaning,forms:verb.forms,tip:verb.tip??""};
  };
  verbModels.forEach(add);
  lessonFourVerbs.forEach(add);
  studyUnits.forEach(unit=>unit.verbs.forEach(add));
  conjugationExtras.forEach(add);
  return map;
}
