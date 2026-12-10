export type VerbCase="akk"|"dat"|"both"|"refl"|"nom"|"none";
export type VerbGrammar={case:VerbCase;aux:"haben"|"sein";participle:string;example:string;exampleEn:string};
export type Conjugation={verb:string;meaning:string;forms:string[];tip:string;audio?:(string|null)[];grammar?:VerbGrammar};
export const verbCases:{id:VerbCase;label:string;rule:string}[]=[
  {id:"akk",label:"+ Akk",rule:"Accusative object: wen? was? den / einen / mich."},
  {id:"dat",label:"+ Dat",rule:"Dative object: wem? dem / mir / dir."},
  {id:"both",label:"Dat + Akk",rule:"Person in dative, thing in accusative."},
  {id:"refl",label:"Reflexive",rule:"Needs sich: ich freue mich."},
  {id:"nom",label:"Naming",rule:"sein and heißen link to a name or role."},
  {id:"none",label:"No object",rule:"Says where, how or when, without an object."},
];
export const perfektHelpers:{id:"haben"|"sein";label:string;rule:string}[]=[
  {id:"haben",label:"Perfekt with hat",rule:"Most verbs: hat + Partizip II."},
  {id:"sein",label:"Perfekt with ist",rule:"Movement from A to B, change of state, plus sein and bleiben."},
];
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
  if(!/^sich /u.test(c.verb)&&/ /u.test(ich.trim()))return "separable";
  if(!du.startsWith(stem))return "vowel";
  if(/[td]$/u.test(stem)&&du.endsWith("est"))return "extra-e";
  if(/[sßzx]$/u.test(stem)&&du===`${stem}t`)return "t-only";
  return "regular";
}
/** The detached prefix of a separable verb ("an" for anrufen), from its ich form. */
export function separablePrefix(c:Conjugation):string{
  if(/^sich /u.test(c.verb))return "";
  const parts=(c.forms[0]??"").trim().split(" ");
  return parts.length>1?parts[parts.length-1]!:"";
}
export const separablePrefixMeanings:Record<string,string>={an:"towards, starting: anrufen = call (someone)",auf:"up, open: aufräumen = tidy up",ab:"away, off: abfahren = depart",ein:"into: einsteigen = get in",aus:"out: aussteigen = get out",um:"change, around: umsteigen = change trains",vor:"in front, before: vorlesen = read aloud",nach:"after, copy: nachsprechen = repeat after",zurück:"back: zurückfahren = drive back",weiter:"onward: weiterfahren = drive on",zu:"to, closed: zuordnen = match to",fern:"far: fernsehen = watch TV",zusammen:"together: zusammenleben = live together"};
export const inseparableVerbs=new Set(["bekommen","besuchen","bestellen","bedeuten","beginnen","verstehen","vergleichen","verbinden","versuchen","vermuten","erzählen","ergänzen"]);
/** Split a form into the part kept from the infinitive and the changing part. */
export function splitForm(verb:string,form:string,prefix=""):[string,string]{
  const stem=conjugationStem(prefix?conjugationKey(verb).slice(prefix.length):verb);
  if(prefix){const head=form.split(" ")[0]??"";return stem&&head.startsWith(stem)?[stem,head.slice(stem.length)]:["",head];}
  const [head="",...rest]=form.split(" ");
  const tail=rest.length?` ${rest.join(" ")}`:"";
  if(stem&&head.startsWith(stem))return [stem,head.slice(stem.length)+tail];
  return ["",form];
}
