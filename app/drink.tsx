// Invented labels only: a public game should not show real brands without permission.
const DRINKS=[
 {name:'La Fría',d:'M14 2h12v24q8 8 8 18v40q0 6-6 6H12q-6 0-6-6V44q0-10 8-18Z',fill:'#7a3d12',label:'#e9f4ff',ink:'#0d4f8c',lines:['LA','FRÍA']},
 {name:'Ron Tranca',d:'M15 2h10v20q12 5 12 18v44q0 6-6 6H9q-6 0-6-6V40q0-13 12-18Z',fill:'#b4611a',label:'#f3e2b3',ink:'#7a1b10',lines:['RON','TRANCA']},
 {name:'Château Comisión',d:'M16 10h8v18q13 6 13 22v34q0 6-6 6H9q-6 0-6-6V50q0-16 13-22Z',fill:'#e3b21c',label:'#1d1a14',ink:'#ffe27a',lines:['CHÂTEAU','COMISIÓN'],crown:true},
];
/** Class at the table: beer for the barrio, rum for the boss, gold for the enchufado. */
const BY_CHARACTER=[0,1,0,2];
export default function Drink({character}:{character:number}){
 const drink=DRINKS[BY_CHARACTER[character]??0];
 return <svg className="drink" viewBox="0 0 40 92" aria-hidden="true">
  <path d={drink.d} fill={drink.fill} stroke="#2c1405" strokeWidth="3"/>
  {drink.crown&&<path d="M11 11 9 0l6 5 5-5 5 5 6-5-2 11Z" fill="#ffe27a" stroke="#2c1405" strokeWidth="1.5"/>}
  <rect x="5" y="50" width="30" height="26" fill={drink.label}/>
  {drink.lines.map((line,i)=><text key={line} x="20" y={61+i*10} fontSize={line.length>5?5.4:8.5} fontWeight="800" textAnchor="middle" fill={drink.ink}>{line}</text>)}
 </svg>;
}
