import {ShellLayout} from "@/components/shell/ShellLayout";
import {withPagesBaseAssetPath} from "@/lib/content/pages-base-path";

export const metadata={title:"A1 pattern sheets",description:"Questions and answers, articles and case, prepositions, sentence patterns, describing, numbers and time, conversations, pronouns, writing and common mistakes, with audio and quizzes."};

export default function A1PatternSheetsPage(){
  return <ShellLayout current="cheat-sheets">
    <iframe title="A1 pattern sheets" src={withPagesBaseAssetPath("/cheat-sheets/a1-patterns/sheet.htm")} style={{display:"block",width:"100%",height:"calc(100dvh - 120px)",minHeight:"560px",border:0,background:"transparent"}}/>
  </ShellLayout>;
}
