/* Motor das planilhas da Central: edita o arquivo enviado mexendo só no necessário.
   Tudo o que não é citado aqui (abas, listas, estilos, cabeçalho) sai igual ao que entrou. */
const Motor=(()=>{
  const XLSX_MIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const dec=s=>String(s).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'")
    .replace(/&#x([0-9A-Fa-f]+);/g,(m,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g,(m,d)=>String.fromCodePoint(+d)).replace(/&amp;/g,'&');
  const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
  const ROW=/<row\b[^>]*\/>|<row\b[^>]*>[\s\S]*?<\/row>/g;
  const CELL=/<c\b[^>]*\/>|<c\b[^>]*>[\s\S]*?<\/c>/g;
  const colNum=l=>[...l].reduce((n,ch)=>n*26+ch.charCodeAt(0)-64,0);
  const colLet=n=>{let s='';while(n>0){const r=(n-1)%26;s=String.fromCharCode(65+r)+s;n=(n-1-r)/26}return s};

  function sharedStrings(xml){
    const out=[],re=/<si\b[^>]*\/>|<si\b[^>]*>([\s\S]*?)<\/si>/g;let m;
    while((m=re.exec(xml))){let t='';if(m[1]){const body=m[1].replace(/<rPh\b[\s\S]*?<\/rPh>/g,''),rt=/<t\b[^>]*>([\s\S]*?)<\/t>/g;let k;while((k=rt.exec(body)))t+=dec(k[1])}out.push(t)}
    return out;
  }
  async function open(buf){
    if(!window.JSZip)throw new Error('Não foi possível carregar o leitor de planilhas. Verifique a internet e recarregue a página.');
    let zip;try{zip=await JSZip.loadAsync(buf)}catch(e){throw new Error('Não consegui abrir o arquivo. Ele precisa ser o .xlsx baixado da Central do Vendedor.')}
    const wbf=zip.file('xl/workbook.xml'),relf=zip.file('xl/_rels/workbook.xml.rels');
    if(!wbf||!relf)throw new Error('O arquivo não parece ser uma planilha do Excel.');
    const wbx=await wbf.async('string'),rels=await relf.async('string');
    const sheets=[...wbx.matchAll(/<sheet\b[^>]*>/g)].map(m=>({name:dec((m[0].match(/\bname="([^"]*)"/)||[])[1]||''),rid:(m[0].match(/\br:id="([^"]*)"/)||[])[1]}));
    const target=rid=>{const r=[...rels.matchAll(/<Relationship\b[^>]*>/g)].find(m=>m[0].includes('Id="'+rid+'"'));const t=r[0].match(/\bTarget="([^"]*)"/)[1];return t.startsWith('/')?t.slice(1):'xl/'+t};
    const ssf=zip.file('xl/sharedStrings.xml'),ssXml=ssf?await ssf.async('string'):'';
    return {zip,sheets,target,ssXml,ss:ssXml?sharedStrings(ssXml):[]};
  }
  const attr=(tag,name)=>{const m=tag.match(new RegExp('\\b'+name+'="([^"]*)"'));return m?m[1]:null};
  const rowNum=row=>+attr(row.match(/<row\b[^>]*>/)[0],'r');
  function cells(row){const out={};for(const c of row.match(CELL)||[]){const ref=attr(c.match(/<c\b[^>]*>/)[0],'r');if(ref)out[ref.replace(/\d+/g,'')]=c}return out}
  function text(c,ss){
    if(!c)return '';const head=c.match(/<c\b[^>]*>/)[0],t=attr(head,'t'),v=(c.match(/<v\b[^>]*>([\s\S]*?)<\/v>/)||[])[1];
    if(t==='s')return v===undefined||v===''?'':(ss[+v]??'');
    if(t==='inlineStr')return [...c.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(m=>dec(m[1])).join('');
    return v===undefined?'':dec(v);
  }
  async function sheet(o,pick){
    const sh=(pick&&o.sheets.find(pick))||o.sheets[0],path=o.target(sh.rid),xml=await o.zip.file(path).async('string');
    const sd=xml.match(/<sheetData\b[^>]*>([\s\S]*)<\/sheetData>/);if(!sd)throw new Error('A planilha está vazia.');
    return {path,xml,rows:sd[1].match(ROW)||[]};
  }
  function findHeader(rows,ss,wanted){   // wanted: {chave: texto => boolean}
    for(const row of rows.slice(0,10)){const cs=cells(row),hit={};
      for(const l in cs){const t=norm(text(cs[l],ss));for(const k in wanted)if(!hit[k]&&wanted[k](t))hit[k]=l}
      if(Object.keys(hit).length===Object.keys(wanted).length)return {r:rowNum(row),col:hit}}
    return null;
  }
  const isSku=s=>/^\d+_\d+$/.test(s.trim());
  const save=o=>o.zip.generateAsync({type:'blob',mimeType:XLSX_MIME,compression:'DEFLATE'});
  const renum=(row,n)=>row.replace(/<row\b[^>]*>/,h=>h.replace(/\br="\d+"/,'r="'+n+'"')).replace(/(<c\b[^>]*?\br=")([A-Z]+)\d+(")/g,(m,a,l,z)=>a+l+n+z);

  /* ---------- NOMEAÇÃO ---------- */
  async function lerNomeacao(buf){
    const o=await open(buf),s=await sheet(o,x=>/available product/i.test(x.name));
    const h=findHeader(s.rows,o.ss,{sku:t=>t.startsWith('shop sku id'),loja:t=>t.startsWith('id/nome da loja')});
    if(!h)throw new Error('Não encontrei a coluna "Shop SKU ID". Confira se é a planilha de nomeação baixada da Central do Vendedor.');
    const itens=[];for(const row of s.rows){if(rowNum(row)<=h.r)continue;const cs=cells(row),sku=text(cs[h.col.sku],o.ss).trim();if(isSku(sku))itens.push({sku,loja:text(cs[h.col.loja],o.ss).trim()})}
    return {o,s,h,itens};
  }
  // visíveis: A até R, W e AJ. O resto é ocultado.
  const VISIVEIS=new Set([...Array(18).keys()].map(i=>i+1).concat([23,36]));
  function ocultarColunas(xml,ultima){
    const per={},extra=[],m=xml.match(/<cols\b[^>]*>([\s\S]*?)<\/cols>/);
    if(m)for(const c of m[1].matchAll(/<col\b([^>]*?)\/?>/g)){
      const a=c[1],mn=+attr('<c '+a+'>','min'),mx=+attr('<c '+a+'>','max'),rest=a.replace(/\s*\b(min|max|hidden)="[^"]*"/g,'').trim();
      for(let i=mn;i<=Math.min(mx,ultima);i++)per[i]=rest;
      if(mx>ultima)extra.push('<col min="'+Math.max(mn,ultima+1)+'" max="'+mx+'" '+rest+'/>');
    }
    let out='';
    for(let i=1;i<=ultima;i++){const hide=!VISIVEIS.has(i);if(!per[i]&&!hide)continue;
      out+='<col min="'+i+'" max="'+i+'" '+(per[i]||'width="9.14" customWidth="1"')+(hide?' hidden="1"':'')+'/>'}
    const novo='<cols>'+out+extra.join('')+'</cols>';
    return m?xml.replace(m[0],()=>novo):xml.replace(/<sheetData\b/,()=>novo+'<sheetData');
  }
  async function nomeacao(buf,skus){        // skus: Set com os Shop SKU ID a nomear
    const {o,s,h,itens}=await lerNomeacao(buf);
    if(!itens.length)throw new Error('A planilha de nomeação não tem itens.');
    let yes=o.ss.indexOf('Yes/Sim');
    if(yes<0){yes=o.ss.length;
      const ss=o.ssXml.replace(/<\/sst>\s*$/,()=>'<si><t>Yes/Sim</t></si></sst>').replace(/\buniqueCount="(\d+)"/,(m,n)=>'uniqueCount="'+(+n+1)+'"').replace(/\bcount="(\d+)"/,(m,n)=>'count="'+(+n+1)+'"');
      o.zip.file('xl/sharedStrings.xml',ss)}
    const inicio=Math.min(...s.rows.filter(r=>rowNum(r)>h.r&&isSku(text(cells(r)[h.col.sku],o.ss))).map(rowNum));
    const cab=[],manter=[],vazias=[],achados=new Set();
    for(const row of s.rows){const n=rowNum(row);if(n<inicio){cab.push(row);continue}
      const sku=text(cells(row)[h.col.sku],o.ss).trim();
      if(!sku)vazias.push(row);else if(skus.has(sku)){manter.push(row);achados.add(sku)}}
    if(!manter.length)throw new Error('Nenhum dos itens a nomear está nesta planilha de nomeação. Confira se ela é do mesmo seller.');
    const marcarSim=(row,n)=>{
      const re=/<c\b[^>]*\br="A\d+"[^>]*\/>|<c\b[^>]*\br="A\d+"[^>]*>[\s\S]*?<\/c>/,old=row.match(re);
      const st=old?attr(old[0].match(/<c\b[^>]*>/)[0],'s'):null,cel='<c r="A'+n+'"'+(st?' s="'+st+'"':'')+' t="s"><v>'+yes+'</v></c>';
      return old?row.replace(re,()=>cel):row.replace(/<row\b[^>]*>/,hd=>hd+cel);
    };
    let n=inicio;const corpo=cab.join('')+manter.map(r=>{const x=marcarSim(renum(r,n),n);n++;return x}).join('')+vazias.map(r=>renum(r,n++)).join('');
    const ultimaLinha=n-1,fimDados=inicio+manter.length-1;
    let xml=s.xml.replace(/(<sheetData\b[^>]*>)[\s\S]*(<\/sheetData>)/,(m,a,b)=>a+corpo+b);
    const dim=xml.match(/<dimension\b[^>]*\bref="[A-Z]+\d+:([A-Z]+)\d+"/),ultimaCol=dim?colNum(dim[1]):43;
    xml=xml.replace(/(<dimension\b[^>]*\bref="[A-Z]+\d+:[A-Z]+)\d+(")/,(m,a,b)=>a+ultimaLinha+b);
    xml=ocultarColunas(xml,Math.max(ultimaCol,43));
    const ajusta=ref=>ref.replace(/\b([A-Z]+)(\d+):([A-Z]+)(\d+)\b/g,(m,a,r1,b,r2)=>+r1===inicio?a+r1+':'+b+fimDados:m);
    xml=xml.replace(/<dataValidations\b[\s\S]*?<\/dataValidations>/g,blk=>blk.replace(/\bsqref="([^"]*)"/g,(m,r)=>'sqref="'+ajusta(r)+'"'));
    xml=xml.replace(/<x14:dataValidations\b[\s\S]*?<\/x14:dataValidations>/g,blk=>blk.replace(/(<xm:sqref>)([^<]*)(<\/xm:sqref>)/g,(m,a,r,b)=>a+ajusta(r)+b));
    xml=xml.replace(/<autoFilter\b[^>]*\bref="([^"]*)"/g,m=>m.replace(/(:[A-Z]+)\d+/,(x,a)=>a+fimDados));
    xml=xml.replace(/<sheetProtection\b[^>]*\/>|<sheetProtection\b[^>]*>[\s\S]*?<\/sheetProtection>/,'');
    o.zip.file(s.path,xml);
    return {blob:await save(o),mantidos:manter.length,removidos:itens.length-manter.length,faltando:[...skus].filter(k=>!achados.has(k)),loja:itens[0].loja};
  }

  /* ---------- ENVIO ---------- */
  async function lerEnvio(buf){
    const o=await open(buf),s=await sheet(o);
    const h=findHeader(s.rows,o.ss,{sku:t=>t.startsWith('shop sku id'),qtd:t=>t.includes('quantidade')});
    if(!h)throw new Error('Não encontrei as colunas "Shop SKU ID" e "Quantidade". Confira se é a planilha de envio em massa baixada da Central do Vendedor.');
    const skus=[];for(const row of s.rows){if(rowNum(row)<=h.r)continue;const sku=text(cells(row)[h.col.sku],o.ss).trim();if(isSku(sku))skus.push(sku)}
    if(!skus.length)throw new Error('A planilha de envio não tem itens.');
    return {o,s,h,skus};
  }
  async function envio(buf,qtd){            // qtd: Map Shop SKU ID -> unidades
    const {o,s,h}=await lerEnvio(buf),Q=h.col.qtd;let soma=0,linhas=0;
    const re=new RegExp('<c\\b[^>]*\\br="'+Q+'\\d+"[^>]*\\/>|<c\\b[^>]*\\br="'+Q+'\\d+"[^>]*>[\\s\\S]*?<\\/c>');
    const corpo=s.rows.map(row=>{const n=rowNum(row);if(n<=h.r)return row;
      const sku=text(cells(row)[h.col.sku],o.ss).trim(),q=qtd.get(sku);if(!(q>0))return row;
      const old=row.match(re),st=old?attr(old[0].match(/<c\b[^>]*>/)[0],'s'):null,cel='<c r="'+Q+n+'"'+(st?' s="'+st+'"':'')+'><v>'+q+'</v></c>';
      soma+=q;linhas++;return old?row.replace(re,()=>cel):row.replace(/<\/row>$/,()=>cel+'</row>')}).join('');
    o.zip.file(s.path,s.xml.replace(/(<sheetData\b[^>]*>)[\s\S]*(<\/sheetData>)/,(m,a,b)=>a+corpo+b));
    return {blob:await save(o),soma,linhas};
  }
  return {lerNomeacao,nomeacao,lerEnvio,envio};
})();
