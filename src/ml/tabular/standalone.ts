// Trusted literal code shared by both structured-input engine exports.
export const FEATURE_STANDALONE_RUNTIME=String.raw`
function portableTransform(fitted,input){
 const ensure=(value,message)=>{if(!value)throw Error(message)};
 ensure(input&&typeof input==='object'&&!Array.isArray(input),'Enter a feature JSON object.');
 const values=[],warnings=[];
 ensure(Object.keys(input).every(name=>fitted.columns.some(column=>column.name===name)),'Unexpected input field or target.');
 for(const column of fitted.columns){
  const raw=Object.hasOwn(input,column.name)?input[column.name]:undefined,value=raw===null||raw===undefined?'':String(raw).trim();
  if(column.type==='number'){
   let parsed=column.impute;
   if(value!==''){
    ensure(/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?$/.test(value),'Enter a finite number for '+column.name);
    ensure(!(fitted.decimal==='.'&&value.includes(','))&&!(fitted.decimal===','&&value.includes('.')),'Wrong decimal format for '+column.name);
    parsed=Number(fitted.decimal===','?value.replace(',','.'):value);
    if(parsed<column.min||parsed>column.max)warnings.push(column.name+': outside training range.');
   }
   ensure(Number.isFinite(parsed),'Nonfinite input for '+column.name);values.push((parsed-column.center)/column.scale);
  }else{
   const index=column.categories.indexOf(value);ensure(index>=0||fitted.unknown==='bucket','Unknown category for '+column.name);
   if(index<0)warnings.push(column.name+': unknown category uses its reserved bucket.');
   for(let i=0;i<=column.categories.length;i++)values.push(i===(index<0?column.categories.length:index)?1:0);
  }
 }
 ensure(values.length===fitted.encoded.length&&values.every(Number.isFinite),'Invalid transformed input.');
 return {values,warnings};
}
`
