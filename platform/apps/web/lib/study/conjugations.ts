export type Conjugation={verb:string;meaning:string;forms:string[];tip:string};
export type ConjugationPattern="regular"|"extra-e"|"t-only"|"vowel"|"separable"|"irregular";

export const conjugationPersons=["ich","du","er/sie/es","wir","ihr","sie/Sie"];
export const conjugationPatterns:{id:ConjugationPattern;label:string;rule:string}[]=[
  {id:"regular",label:"Regular",rule:"Keep the stem and add -e, -st, -t, -en, -t, -en."},
  {id:"extra-e",label:"Extra e",rule:"Stem ends in -t or -d: du -est, er -et, ihr -et."},
  {id:"t-only",label:"du adds only -t",rule:"Stem ends in s, ß, z or x: du heißt, du tanzt."},
  {id:"vowel",label:"Vowel change",rule:"Only du and er/sie/es change the vowel: e→i, e→ie, a→ä."},
  {id:"separable",label:"Separable",rule:"The prefix goes to the end: ich komme … an."},
  {id:"irregular",label:"Modal & irregular",rule:"Learn every form: sein, haben, wissen and the modal verbs."},
];

export function conjugationKey(text:string){
  return text.toLocaleLowerCase("de").replace(/^sich /u,"").replace(/[()]/gu,"").trim();
}
export function conjugationStem(verb:string){
  return conjugationKey(verb).replace(/e?n$/u,"");
}
const IRREGULAR=new Set(["sein","haben","wissen","werden","können","müssen","dürfen","wollen","sollen","mögen","möchten"]);
export function conjugationPattern(c:Conjugation):ConjugationPattern{
  const key=conjugationKey(c.verb);
  const stem=conjugationStem(c.verb);
  const [ich="",du=""]=c.forms;
  if(IRREGULAR.has(key))return "irregular";
  if(/ /u.test(ich.trim()))return "separable";
  if(!du.startsWith(stem))return "vowel";
  if(/[td]$/u.test(stem)&&du.endsWith("est"))return "extra-e";
  if(/[sßzx]$/u.test(stem)&&!du.endsWith("st"))return "t-only";
  return "regular";
}
/** Split a form into the part kept from the infinitive and the changing part. */
export function splitForm(verb:string,form:string):[string,string]{
  const stem=conjugationStem(verb);
  const [head="",...rest]=form.split(" ");
  const tail=rest.length?` ${rest.join(" ")}`:"";
  if(stem&&head.startsWith(stem))return [stem,head.slice(stem.length)+tail];
  return ["",form];
}
