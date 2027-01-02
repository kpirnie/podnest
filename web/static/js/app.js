/*! PodNest - Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com> | MIT License */

"use strict";(()=>{var ni=Object.create;var Es=Object.defineProperty;var ii=Object.getOwnPropertyDescriptor;var oi=Object.getOwnPropertyNames;var ri=Object.getPrototypeOf,li=Object.prototype.hasOwnProperty;var M=(e,t)=>()=>{try{return t||e((t={exports:{}}).exports,t),t.exports}catch(s){throw t=0,s}};var ci=(e,t,s,a)=>{if(t&&typeof t=="object"||typeof t=="function")for(let n of oi(t))!li.call(e,n)&&n!==s&&Es(e,n,{get:()=>t[n],enumerable:!(a=ii(t,n))||a.enumerable});return e};var di=(e,t,s)=>(s=e!=null?ni(ri(e)):{},ci(t||!e||!e.__esModule?Es(s,"default",{value:e,enumerable:!0}):s,e));var Qa=M((ed,Ya)=>{Ya.exports=function(){return typeof Promise=="function"&&Promise.prototype&&Promise.prototype.then}});var Z=M(ce=>{var ts,fo=[0,26,44,70,100,134,172,196,242,292,346,404,466,532,581,655,733,815,901,991,1085,1156,1258,1364,1474,1588,1706,1828,1921,2051,2185,2323,2465,2611,2761,2876,3034,3196,3362,3532,3706];ce.getSymbolSize=function(t){if(!t)throw new Error('"version" cannot be null or undefined');if(t<1||t>40)throw new Error('"version" should be in range from 1 to 40');return t*4+17};ce.getSymbolTotalCodewords=function(t){return fo[t]};ce.getBCHDigit=function(e){let t=0;for(;e!==0;)t++,e>>>=1;return t};ce.setToSJISFunction=function(t){if(typeof t!="function")throw new Error('"toSJISFunc" is not a valid function.');ts=t};ce.isKanjiModeEnabled=function(){return typeof ts<"u"};ce.toSJIS=function(t){return ts(t)}});var it=M(W=>{W.L={bit:1};W.M={bit:0};W.Q={bit:3};W.H={bit:2};function ho(e){if(typeof e!="string")throw new Error("Param is not a string");switch(e.toLowerCase()){case"l":case"low":return W.L;case"m":case"medium":return W.M;case"q":case"quartile":return W.Q;case"h":case"high":return W.H;default:throw new Error("Unknown EC Level: "+e)}}W.isValid=function(t){return t&&typeof t.bit<"u"&&t.bit>=0&&t.bit<4};W.from=function(t,s){if(W.isValid(t))return t;try{return ho(t)}catch{return s}}});var tn=M((ad,en)=>{function Za(){this.buffer=[],this.length=0}Za.prototype={get:function(e){let t=Math.floor(e/8);return(this.buffer[t]>>>7-e%8&1)===1},put:function(e,t){for(let s=0;s<t;s++)this.putBit((e>>>t-s-1&1)===1)},getLengthInBits:function(){return this.length},putBit:function(e){let t=Math.floor(this.length/8);this.buffer.length<=t&&this.buffer.push(0),e&&(this.buffer[t]|=128>>>this.length%8),this.length++}};en.exports=Za});var an=M((nd,sn)=>{function Re(e){if(!e||e<1)throw new Error("BitMatrix size must be defined and greater than 0");this.size=e,this.data=new Uint8Array(e*e),this.reservedBit=new Uint8Array(e*e)}Re.prototype.set=function(e,t,s,a){let n=e*this.size+t;this.data[n]=s,a&&(this.reservedBit[n]=!0)};Re.prototype.get=function(e,t){return this.data[e*this.size+t]};Re.prototype.xor=function(e,t,s){this.data[e*this.size+t]^=s};Re.prototype.isReserved=function(e,t){return this.reservedBit[e*this.size+t]};sn.exports=Re});var nn=M(ot=>{var go=Z().getSymbolSize;ot.getRowColCoords=function(t){if(t===1)return[];let s=Math.floor(t/7)+2,a=go(t),n=a===145?26:Math.ceil((a-13)/(2*s-2))*2,i=[a-7];for(let o=1;o<s-1;o++)i[o]=i[o-1]-n;return i.push(6),i.reverse()};ot.getPositions=function(t){let s=[],a=ot.getRowColCoords(t),n=a.length;for(let i=0;i<n;i++)for(let o=0;o<n;o++)i===0&&o===0||i===0&&o===n-1||i===n-1&&o===0||s.push([a[i],a[o]]);return s}});var ln=M(rn=>{var vo=Z().getSymbolSize,on=7;rn.getPositions=function(t){let s=vo(t);return[[0,0],[s-on,0],[0,s-on]]}});var cn=M(A=>{A.Patterns={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7};var de={N1:3,N2:3,N3:40,N4:10};A.isValid=function(t){return t!=null&&t!==""&&!isNaN(t)&&t>=0&&t<=7};A.from=function(t){return A.isValid(t)?parseInt(t,10):void 0};A.getPenaltyN1=function(t){let s=t.size,a=0,n=0,i=0,o=null,r=null;for(let l=0;l<s;l++){n=i=0,o=r=null;for(let c=0;c<s;c++){let d=t.get(l,c);d===o?n++:(n>=5&&(a+=de.N1+(n-5)),o=d,n=1),d=t.get(c,l),d===r?i++:(i>=5&&(a+=de.N1+(i-5)),r=d,i=1)}n>=5&&(a+=de.N1+(n-5)),i>=5&&(a+=de.N1+(i-5))}return a};A.getPenaltyN2=function(t){let s=t.size,a=0;for(let n=0;n<s-1;n++)for(let i=0;i<s-1;i++){let o=t.get(n,i)+t.get(n,i+1)+t.get(n+1,i)+t.get(n+1,i+1);(o===4||o===0)&&a++}return a*de.N2};A.getPenaltyN3=function(t){let s=t.size,a=0,n=0,i=0;for(let o=0;o<s;o++){n=i=0;for(let r=0;r<s;r++)n=n<<1&2047|t.get(o,r),r>=10&&(n===1488||n===93)&&a++,i=i<<1&2047|t.get(r,o),r>=10&&(i===1488||i===93)&&a++}return a*de.N3};A.getPenaltyN4=function(t){let s=0,a=t.data.length;for(let i=0;i<a;i++)s+=t.data[i];return Math.abs(Math.ceil(s*100/a/5)-10)*de.N4};function yo(e,t,s){switch(e){case A.Patterns.PATTERN000:return(t+s)%2===0;case A.Patterns.PATTERN001:return t%2===0;case A.Patterns.PATTERN010:return s%3===0;case A.Patterns.PATTERN011:return(t+s)%3===0;case A.Patterns.PATTERN100:return(Math.floor(t/2)+Math.floor(s/3))%2===0;case A.Patterns.PATTERN101:return t*s%2+t*s%3===0;case A.Patterns.PATTERN110:return(t*s%2+t*s%3)%2===0;case A.Patterns.PATTERN111:return(t*s%3+(t+s)%2)%2===0;default:throw new Error("bad maskPattern:"+e)}}A.applyMask=function(t,s){let a=s.size;for(let n=0;n<a;n++)for(let i=0;i<a;i++)s.isReserved(i,n)||s.xor(i,n,yo(t,i,n))};A.getBestMask=function(t,s){let a=Object.keys(A.Patterns).length,n=0,i=1/0;for(let o=0;o<a;o++){s(o),A.applyMask(o,t);let r=A.getPenaltyN1(t)+A.getPenaltyN2(t)+A.getPenaltyN3(t)+A.getPenaltyN4(t);A.applyMask(o,t),r<i&&(i=r,n=o)}return n}});var as=M(ss=>{var ee=it(),rt=[1,1,1,1,1,1,1,1,1,1,2,2,1,2,2,4,1,2,4,4,2,4,4,4,2,4,6,5,2,4,6,6,2,5,8,8,4,5,8,8,4,5,8,11,4,8,10,11,4,9,12,16,4,9,16,16,6,10,12,18,6,10,17,16,6,11,16,19,6,13,18,21,7,14,21,25,8,16,20,25,8,17,23,25,9,17,23,34,9,18,25,30,10,20,27,32,12,21,29,35,12,23,34,37,12,25,34,40,13,26,35,42,14,28,38,45,15,29,40,48,16,31,43,51,17,33,45,54,18,35,48,57,19,37,51,60,19,38,53,63,20,40,56,66,21,43,59,70,22,45,62,74,24,47,65,77,25,49,68,81],lt=[7,10,13,17,10,16,22,28,15,26,36,44,20,36,52,64,26,48,72,88,36,64,96,112,40,72,108,130,48,88,132,156,60,110,160,192,72,130,192,224,80,150,224,264,96,176,260,308,104,198,288,352,120,216,320,384,132,240,360,432,144,280,408,480,168,308,448,532,180,338,504,588,196,364,546,650,224,416,600,700,224,442,644,750,252,476,690,816,270,504,750,900,300,560,810,960,312,588,870,1050,336,644,952,1110,360,700,1020,1200,390,728,1050,1260,420,784,1140,1350,450,812,1200,1440,480,868,1290,1530,510,924,1350,1620,540,980,1440,1710,570,1036,1530,1800,570,1064,1590,1890,600,1120,1680,1980,630,1204,1770,2100,660,1260,1860,2220,720,1316,1950,2310,750,1372,2040,2430];ss.getBlocksCount=function(t,s){switch(s){case ee.L:return rt[(t-1)*4+0];case ee.M:return rt[(t-1)*4+1];case ee.Q:return rt[(t-1)*4+2];case ee.H:return rt[(t-1)*4+3];default:return}};ss.getTotalCodewordsCount=function(t,s){switch(s){case ee.L:return lt[(t-1)*4+0];case ee.M:return lt[(t-1)*4+1];case ee.Q:return lt[(t-1)*4+2];case ee.H:return lt[(t-1)*4+3];default:return}}});var dn=M(dt=>{var De=new Uint8Array(512),ct=new Uint8Array(256);(function(){let t=1;for(let s=0;s<255;s++)De[s]=t,ct[t]=s,t<<=1,t&256&&(t^=285);for(let s=255;s<512;s++)De[s]=De[s-255]})();dt.log=function(t){if(t<1)throw new Error("log("+t+")");return ct[t]};dt.exp=function(t){return De[t]};dt.mul=function(t,s){return t===0||s===0?0:De[ct[t]+ct[s]]}});var un=M(Ne=>{var ns=dn();Ne.mul=function(t,s){let a=new Uint8Array(t.length+s.length-1);for(let n=0;n<t.length;n++)for(let i=0;i<s.length;i++)a[n+i]^=ns.mul(t[n],s[i]);return a};Ne.mod=function(t,s){let a=new Uint8Array(t);for(;a.length-s.length>=0;){let n=a[0];for(let o=0;o<s.length;o++)a[o]^=ns.mul(s[o],n);let i=0;for(;i<a.length&&a[i]===0;)i++;a=a.slice(i)}return a};Ne.generateECPolynomial=function(t){let s=new Uint8Array([1]);for(let a=0;a<t;a++)s=Ne.mul(s,new Uint8Array([1,ns.exp(a)]));return s}});var kn=M((ud,mn)=>{var pn=un();function is(e){this.genPoly=void 0,this.degree=e,this.degree&&this.initialize(this.degree)}is.prototype.initialize=function(t){this.degree=t,this.genPoly=pn.generateECPolynomial(this.degree)};is.prototype.encode=function(t){if(!this.genPoly)throw new Error("Encoder not initialized");let s=new Uint8Array(t.length+this.degree);s.set(t);let a=pn.mod(s,this.genPoly),n=this.degree-a.length;if(n>0){let i=new Uint8Array(this.degree);return i.set(a,n),i}return a};mn.exports=is});var os=M(bn=>{bn.isValid=function(t){return!isNaN(t)&&t>=1&&t<=40}});var rs=M(K=>{var fn="[0-9]+",wo="[A-Z $%*+\\-./:]+",He="(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";He=He.replace(/u/g,"\\u");var xo="(?:(?![A-Z0-9 $%*+\\-./:]|"+He+`)(?:.|[\r
]))+`;K.KANJI=new RegExp(He,"g");K.BYTE_KANJI=new RegExp("[^A-Z0-9 $%*+\\-./:]+","g");K.BYTE=new RegExp(xo,"g");K.NUMERIC=new RegExp(fn,"g");K.ALPHANUMERIC=new RegExp(wo,"g");var So=new RegExp("^"+He+"$"),$o=new RegExp("^"+fn+"$"),Eo=new RegExp("^[A-Z0-9 $%*+\\-./:]+$");K.testKanji=function(t){return So.test(t)};K.testNumeric=function(t){return $o.test(t)};K.testAlphanumeric=function(t){return Eo.test(t)}});var te=M(R=>{var Lo=os(),ls=rs();R.NUMERIC={id:"Numeric",bit:1,ccBits:[10,12,14]};R.ALPHANUMERIC={id:"Alphanumeric",bit:2,ccBits:[9,11,13]};R.BYTE={id:"Byte",bit:4,ccBits:[8,16,16]};R.KANJI={id:"Kanji",bit:8,ccBits:[8,10,12]};R.MIXED={bit:-1};R.getCharCountIndicator=function(t,s){if(!t.ccBits)throw new Error("Invalid mode: "+t);if(!Lo.isValid(s))throw new Error("Invalid version: "+s);return s>=1&&s<10?t.ccBits[0]:s<27?t.ccBits[1]:t.ccBits[2]};R.getBestModeForData=function(t){return ls.testNumeric(t)?R.NUMERIC:ls.testAlphanumeric(t)?R.ALPHANUMERIC:ls.testKanji(t)?R.KANJI:R.BYTE};R.toString=function(t){if(t&&t.id)return t.id;throw new Error("Invalid mode")};R.isValid=function(t){return t&&t.bit&&t.ccBits};function To(e){if(typeof e!="string")throw new Error("Param is not a string");switch(e.toLowerCase()){case"numeric":return R.NUMERIC;case"alphanumeric":return R.ALPHANUMERIC;case"kanji":return R.KANJI;case"byte":return R.BYTE;default:throw new Error("Unknown mode: "+e)}}R.from=function(t,s){if(R.isValid(t))return t;try{return To(t)}catch{return s}}});var wn=M(ue=>{var ut=Z(),Co=as(),hn=it(),se=te(),cs=os(),vn=7973,gn=ut.getBCHDigit(vn);function _o(e,t,s){for(let a=1;a<=40;a++)if(t<=ue.getCapacity(a,s,e))return a}function yn(e,t){return se.getCharCountIndicator(e,t)+4}function qo(e,t){let s=0;return e.forEach(function(a){let n=yn(a.mode,t);s+=n+a.getBitsLength()}),s}function Po(e,t){for(let s=1;s<=40;s++)if(qo(e,s)<=ue.getCapacity(s,t,se.MIXED))return s}ue.from=function(t,s){return cs.isValid(t)?parseInt(t,10):s};ue.getCapacity=function(t,s,a){if(!cs.isValid(t))throw new Error("Invalid QR Code version");typeof a>"u"&&(a=se.BYTE);let n=ut.getSymbolTotalCodewords(t),i=Co.getTotalCodewordsCount(t,s),o=(n-i)*8;if(a===se.MIXED)return o;let r=o-yn(a,t);switch(a){case se.NUMERIC:return Math.floor(r/10*3);case se.ALPHANUMERIC:return Math.floor(r/11*2);case se.KANJI:return Math.floor(r/13);case se.BYTE:default:return Math.floor(r/8)}};ue.getBestVersionForData=function(t,s){let a,n=hn.from(s,hn.M);if(Array.isArray(t)){if(t.length>1)return Po(t,n);if(t.length===0)return 1;a=t[0]}else a=t;return _o(a.mode,a.getLength(),n)};ue.getEncodedBits=function(t){if(!cs.isValid(t)||t<7)throw new Error("Invalid QR Code version");let s=t<<12;for(;ut.getBCHDigit(s)-gn>=0;)s^=vn<<ut.getBCHDigit(s)-gn;return t<<12|s}});var En=M($n=>{var ds=Z(),Sn=1335,Io=21522,xn=ds.getBCHDigit(Sn);$n.getEncodedBits=function(t,s){let a=t.bit<<3|s,n=a<<10;for(;ds.getBCHDigit(n)-xn>=0;)n^=Sn<<ds.getBCHDigit(n)-xn;return(a<<10|n)^Io}});var Tn=M((hd,Ln)=>{var Mo=te();function $e(e){this.mode=Mo.NUMERIC,this.data=e.toString()}$e.getBitsLength=function(t){return 10*Math.floor(t/3)+(t%3?t%3*3+1:0)};$e.prototype.getLength=function(){return this.data.length};$e.prototype.getBitsLength=function(){return $e.getBitsLength(this.data.length)};$e.prototype.write=function(t){let s,a,n;for(s=0;s+3<=this.data.length;s+=3)a=this.data.substr(s,3),n=parseInt(a,10),t.put(n,10);let i=this.data.length-s;i>0&&(a=this.data.substr(s),n=parseInt(a,10),t.put(n,i*3+1))};Ln.exports=$e});var _n=M((gd,Cn)=>{var Ao=te(),us=["0","1","2","3","4","5","6","7","8","9","A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"," ","$","%","*","+","-",".","/",":"];function Ee(e){this.mode=Ao.ALPHANUMERIC,this.data=e}Ee.getBitsLength=function(t){return 11*Math.floor(t/2)+6*(t%2)};Ee.prototype.getLength=function(){return this.data.length};Ee.prototype.getBitsLength=function(){return Ee.getBitsLength(this.data.length)};Ee.prototype.write=function(t){let s;for(s=0;s+2<=this.data.length;s+=2){let a=us.indexOf(this.data[s])*45;a+=us.indexOf(this.data[s+1]),t.put(a,11)}this.data.length%2&&t.put(us.indexOf(this.data[s]),6)};Cn.exports=Ee});var Pn=M((vd,qn)=>{var Bo=te();function Le(e){this.mode=Bo.BYTE,typeof e=="string"?this.data=new TextEncoder().encode(e):this.data=new Uint8Array(e)}Le.getBitsLength=function(t){return t*8};Le.prototype.getLength=function(){return this.data.length};Le.prototype.getBitsLength=function(){return Le.getBitsLength(this.data.length)};Le.prototype.write=function(e){for(let t=0,s=this.data.length;t<s;t++)e.put(this.data[t],8)};qn.exports=Le});var Mn=M((yd,In)=>{var Ro=te(),Do=Z();function Te(e){this.mode=Ro.KANJI,this.data=e}Te.getBitsLength=function(t){return t*13};Te.prototype.getLength=function(){return this.data.length};Te.prototype.getBitsLength=function(){return Te.getBitsLength(this.data.length)};Te.prototype.write=function(e){let t;for(t=0;t<this.data.length;t++){let s=Do.toSJIS(this.data[t]);if(s>=33088&&s<=40956)s-=33088;else if(s>=57408&&s<=60351)s-=49472;else throw new Error("Invalid SJIS character: "+this.data[t]+`
Make sure your charset is UTF-8`);s=(s>>>8&255)*192+(s&255),e.put(s,13)}};In.exports=Te});var An=M((wd,ps)=>{"use strict";var Ue={single_source_shortest_paths:function(e,t,s){var a={},n={};n[t]=0;var i=Ue.PriorityQueue.make();i.push(t,0);for(var o,r,l,c,d,m,p,k,f;!i.empty();){o=i.pop(),r=o.value,c=o.cost,d=e[r]||{};for(l in d)d.hasOwnProperty(l)&&(m=d[l],p=c+m,k=n[l],f=typeof n[l]>"u",(f||k>p)&&(n[l]=p,i.push(l,p),a[l]=r))}if(typeof s<"u"&&typeof n[s]>"u"){var v=["Could not find a path from ",t," to ",s,"."].join("");throw new Error(v)}return a},extract_shortest_path_from_predecessor_list:function(e,t){for(var s=[],a=t,n;a;)s.push(a),n=e[a],a=e[a];return s.reverse(),s},find_path:function(e,t,s){var a=Ue.single_source_shortest_paths(e,t,s);return Ue.extract_shortest_path_from_predecessor_list(a,s)},PriorityQueue:{make:function(e){var t=Ue.PriorityQueue,s={},a;e=e||{};for(a in t)t.hasOwnProperty(a)&&(s[a]=t[a]);return s.queue=[],s.sorter=e.sorter||t.default_sorter,s},default_sorter:function(e,t){return e.cost-t.cost},push:function(e,t){var s={value:e,cost:t};this.queue.push(s),this.queue.sort(this.sorter)},pop:function(){return this.queue.shift()},empty:function(){return this.queue.length===0}}};typeof ps<"u"&&(ps.exports=Ue)});var jn=M(Ce=>{var I=te(),Dn=Tn(),Nn=_n(),Hn=Pn(),Un=Mn(),Fe=rs(),pt=Z(),No=An();function Bn(e){return unescape(encodeURIComponent(e)).length}function je(e,t,s){let a=[],n;for(;(n=e.exec(s))!==null;)a.push({data:n[0],index:n.index,mode:t,length:n[0].length});return a}function Fn(e){let t=je(Fe.NUMERIC,I.NUMERIC,e),s=je(Fe.ALPHANUMERIC,I.ALPHANUMERIC,e),a,n;return pt.isKanjiModeEnabled()?(a=je(Fe.BYTE,I.BYTE,e),n=je(Fe.KANJI,I.KANJI,e)):(a=je(Fe.BYTE_KANJI,I.BYTE,e),n=[]),t.concat(s,a,n).sort(function(o,r){return o.index-r.index}).map(function(o){return{data:o.data,mode:o.mode,length:o.length}})}function ms(e,t){switch(t){case I.NUMERIC:return Dn.getBitsLength(e);case I.ALPHANUMERIC:return Nn.getBitsLength(e);case I.KANJI:return Un.getBitsLength(e);case I.BYTE:return Hn.getBitsLength(e)}}function Ho(e){return e.reduce(function(t,s){let a=t.length-1>=0?t[t.length-1]:null;return a&&a.mode===s.mode?(t[t.length-1].data+=s.data,t):(t.push(s),t)},[])}function Uo(e){let t=[];for(let s=0;s<e.length;s++){let a=e[s];switch(a.mode){case I.NUMERIC:t.push([a,{data:a.data,mode:I.ALPHANUMERIC,length:a.length},{data:a.data,mode:I.BYTE,length:a.length}]);break;case I.ALPHANUMERIC:t.push([a,{data:a.data,mode:I.BYTE,length:a.length}]);break;case I.KANJI:t.push([a,{data:a.data,mode:I.BYTE,length:Bn(a.data)}]);break;case I.BYTE:t.push([{data:a.data,mode:I.BYTE,length:Bn(a.data)}])}}return t}function Fo(e,t){let s={},a={start:{}},n=["start"];for(let i=0;i<e.length;i++){let o=e[i],r=[];for(let l=0;l<o.length;l++){let c=o[l],d=""+i+l;r.push(d),s[d]={node:c,lastCount:0},a[d]={};for(let m=0;m<n.length;m++){let p=n[m];s[p]&&s[p].node.mode===c.mode?(a[p][d]=ms(s[p].lastCount+c.length,c.mode)-ms(s[p].lastCount,c.mode),s[p].lastCount+=c.length):(s[p]&&(s[p].lastCount=c.length),a[p][d]=ms(c.length,c.mode)+4+I.getCharCountIndicator(c.mode,t))}}n=r}for(let i=0;i<n.length;i++)a[n[i]].end=0;return{map:a,table:s}}function Rn(e,t){let s,a=I.getBestModeForData(e);if(s=I.from(t,a),s!==I.BYTE&&s.bit<a.bit)throw new Error('"'+e+'" cannot be encoded with mode '+I.toString(s)+`.
 Suggested mode is: `+I.toString(a));switch(s===I.KANJI&&!pt.isKanjiModeEnabled()&&(s=I.BYTE),s){case I.NUMERIC:return new Dn(e);case I.ALPHANUMERIC:return new Nn(e);case I.KANJI:return new Un(e);case I.BYTE:return new Hn(e)}}Ce.fromArray=function(t){return t.reduce(function(s,a){return typeof a=="string"?s.push(Rn(a,null)):a.data&&s.push(Rn(a.data,a.mode)),s},[])};Ce.fromString=function(t,s){let a=Fn(t,pt.isKanjiModeEnabled()),n=Uo(a),i=Fo(n,s),o=No.find_path(i.map,"start","end"),r=[];for(let l=1;l<o.length-1;l++)r.push(i.table[o[l]].node);return Ce.fromArray(Ho(r))};Ce.rawSplit=function(t){return Ce.fromArray(Fn(t,pt.isKanjiModeEnabled()))}});var On=M(Wn=>{var kt=Z(),ks=it(),jo=tn(),Wo=an(),Oo=nn(),zo=ln(),hs=cn(),gs=as(),Ko=kn(),mt=wn(),Vo=En(),Jo=te(),bs=jn();function Go(e,t){let s=e.size,a=zo.getPositions(t);for(let n=0;n<a.length;n++){let i=a[n][0],o=a[n][1];for(let r=-1;r<=7;r++)if(!(i+r<=-1||s<=i+r))for(let l=-1;l<=7;l++)o+l<=-1||s<=o+l||(r>=0&&r<=6&&(l===0||l===6)||l>=0&&l<=6&&(r===0||r===6)||r>=2&&r<=4&&l>=2&&l<=4?e.set(i+r,o+l,!0,!0):e.set(i+r,o+l,!1,!0))}}function Xo(e){let t=e.size;for(let s=8;s<t-8;s++){let a=s%2===0;e.set(s,6,a,!0),e.set(6,s,a,!0)}}function Yo(e,t){let s=Oo.getPositions(t);for(let a=0;a<s.length;a++){let n=s[a][0],i=s[a][1];for(let o=-2;o<=2;o++)for(let r=-2;r<=2;r++)o===-2||o===2||r===-2||r===2||o===0&&r===0?e.set(n+o,i+r,!0,!0):e.set(n+o,i+r,!1,!0)}}function Qo(e,t){let s=e.size,a=mt.getEncodedBits(t),n,i,o;for(let r=0;r<18;r++)n=Math.floor(r/3),i=r%3+s-8-3,o=(a>>r&1)===1,e.set(n,i,o,!0),e.set(i,n,o,!0)}function fs(e,t,s){let a=e.size,n=Vo.getEncodedBits(t,s),i,o;for(i=0;i<15;i++)o=(n>>i&1)===1,i<6?e.set(i,8,o,!0):i<8?e.set(i+1,8,o,!0):e.set(a-15+i,8,o,!0),i<8?e.set(8,a-i-1,o,!0):i<9?e.set(8,15-i-1+1,o,!0):e.set(8,15-i-1,o,!0);e.set(a-8,8,1,!0)}function Zo(e,t){let s=e.size,a=-1,n=s-1,i=7,o=0;for(let r=s-1;r>0;r-=2)for(r===6&&r--;;){for(let l=0;l<2;l++)if(!e.isReserved(n,r-l)){let c=!1;o<t.length&&(c=(t[o]>>>i&1)===1),e.set(n,r-l,c),i--,i===-1&&(o++,i=7)}if(n+=a,n<0||s<=n){n-=a,a=-a;break}}}function er(e,t,s){let a=new jo;s.forEach(function(l){a.put(l.mode.bit,4),a.put(l.getLength(),Jo.getCharCountIndicator(l.mode,e)),l.write(a)});let n=kt.getSymbolTotalCodewords(e),i=gs.getTotalCodewordsCount(e,t),o=(n-i)*8;for(a.getLengthInBits()+4<=o&&a.put(0,4);a.getLengthInBits()%8!==0;)a.putBit(0);let r=(o-a.getLengthInBits())/8;for(let l=0;l<r;l++)a.put(l%2?17:236,8);return tr(a,e,t)}function tr(e,t,s){let a=kt.getSymbolTotalCodewords(t),n=gs.getTotalCodewordsCount(t,s),i=a-n,o=gs.getBlocksCount(t,s),r=a%o,l=o-r,c=Math.floor(a/o),d=Math.floor(i/o),m=d+1,p=c-d,k=new Ko(p),f=0,v=new Array(o),h=new Array(o),w=0,x=new Uint8Array(e.buffer);for(let L=0;L<o;L++){let q=L<l?d:m;v[L]=x.slice(f,f+q),h[L]=k.encode(v[L]),f+=q,w=Math.max(w,q)}let E=new Uint8Array(a),y=0,S,$;for(S=0;S<w;S++)for($=0;$<o;$++)S<v[$].length&&(E[y++]=v[$][S]);for(S=0;S<p;S++)for($=0;$<o;$++)E[y++]=h[$][S];return E}function sr(e,t,s,a){let n;if(Array.isArray(e))n=bs.fromArray(e);else if(typeof e=="string"){let c=t;if(!c){let d=bs.rawSplit(e);c=mt.getBestVersionForData(d,s)}n=bs.fromString(e,c||40)}else throw new Error("Invalid data");let i=mt.getBestVersionForData(n,s);if(!i)throw new Error("The amount of data is too big to be stored in a QR Code");if(!t)t=i;else if(t<i)throw new Error(`
The chosen QR Code version cannot contain this amount of data.
Minimum version required to store current data is: `+i+`.
`);let o=er(t,s,n),r=kt.getSymbolSize(t),l=new Wo(r);return Go(l,t),Xo(l),Yo(l,t),fs(l,s,0),t>=7&&Qo(l,t),Zo(l,o),isNaN(a)&&(a=hs.getBestMask(l,fs.bind(null,l,s))),hs.applyMask(a,l),fs(l,s,a),{modules:l,version:t,errorCorrectionLevel:s,maskPattern:a,segments:n}}Wn.create=function(t,s){if(typeof t>"u"||t==="")throw new Error("No input text");let a=ks.M,n,i;return typeof s<"u"&&(a=ks.from(s.errorCorrectionLevel,ks.M),n=mt.from(s.version),i=hs.from(s.maskPattern),s.toSJISFunc&&kt.setToSJISFunction(s.toSJISFunc)),sr(t,n,a,i)}});var vs=M(pe=>{function zn(e){if(typeof e=="number"&&(e=e.toString()),typeof e!="string")throw new Error("Color should be defined as hex string");let t=e.slice().replace("#","").split("");if(t.length<3||t.length===5||t.length>8)throw new Error("Invalid hex color: "+e);(t.length===3||t.length===4)&&(t=Array.prototype.concat.apply([],t.map(function(a){return[a,a]}))),t.length===6&&t.push("F","F");let s=parseInt(t.join(""),16);return{r:s>>24&255,g:s>>16&255,b:s>>8&255,a:s&255,hex:"#"+t.slice(0,6).join("")}}pe.getOptions=function(t){t||(t={}),t.color||(t.color={});let s=typeof t.margin>"u"||t.margin===null||t.margin<0?4:t.margin,a=t.width&&t.width>=21?t.width:void 0,n=t.scale||4;return{width:a,scale:a?4:n,margin:s,color:{dark:zn(t.color.dark||"#000000ff"),light:zn(t.color.light||"#ffffffff")},type:t.type,rendererOpts:t.rendererOpts||{}}};pe.getScale=function(t,s){return s.width&&s.width>=t+s.margin*2?s.width/(t+s.margin*2):s.scale};pe.getImageWidth=function(t,s){let a=pe.getScale(t,s);return Math.floor((t+s.margin*2)*a)};pe.qrToImageData=function(t,s,a){let n=s.modules.size,i=s.modules.data,o=pe.getScale(n,a),r=Math.floor((n+a.margin*2)*o),l=a.margin*o,c=[a.color.light,a.color.dark];for(let d=0;d<r;d++)for(let m=0;m<r;m++){let p=(d*r+m)*4,k=a.color.light;if(d>=l&&m>=l&&d<r-l&&m<r-l){let f=Math.floor((d-l)/o),v=Math.floor((m-l)/o);k=c[i[f*n+v]?1:0]}t[p++]=k.r,t[p++]=k.g,t[p++]=k.b,t[p]=k.a}}});var Kn=M(bt=>{var ys=vs();function ar(e,t,s){e.clearRect(0,0,t.width,t.height),t.style||(t.style={}),t.height=s,t.width=s,t.style.height=s+"px",t.style.width=s+"px"}function nr(){try{return document.createElement("canvas")}catch{throw new Error("You need to specify a canvas element")}}bt.render=function(t,s,a){let n=a,i=s;typeof n>"u"&&(!s||!s.getContext)&&(n=s,s=void 0),s||(i=nr()),n=ys.getOptions(n);let o=ys.getImageWidth(t.modules.size,n),r=i.getContext("2d"),l=r.createImageData(o,o);return ys.qrToImageData(l.data,t,n),ar(r,i,o),r.putImageData(l,0,0),i};bt.renderToDataURL=function(t,s,a){let n=a;typeof n>"u"&&(!s||!s.getContext)&&(n=s,s=void 0),n||(n={});let i=bt.render(t,s,n),o=n.type||"image/png",r=n.rendererOpts||{};return i.toDataURL(o,r.quality)}});var Gn=M(Jn=>{var ir=vs();function Vn(e,t){let s=e.a/255,a=t+'="'+e.hex+'"';return s<1?a+" "+t+'-opacity="'+s.toFixed(2).slice(1)+'"':a}function ws(e,t,s){let a=e+t;return typeof s<"u"&&(a+=" "+s),a}function or(e,t,s){let a="",n=0,i=!1,o=0;for(let r=0;r<e.length;r++){let l=Math.floor(r%t),c=Math.floor(r/t);!l&&!i&&(i=!0),e[r]?(o++,r>0&&l>0&&e[r-1]||(a+=i?ws("M",l+s,.5+c+s):ws("m",n,0),n=0,i=!1),l+1<t&&e[r+1]||(a+=ws("h",o),o=0)):n++}return a}Jn.render=function(t,s,a){let n=ir.getOptions(s),i=t.modules.size,o=t.modules.data,r=i+n.margin*2,l=n.color.light.a?"<path "+Vn(n.color.light,"fill")+' d="M0 0h'+r+"v"+r+'H0z"/>':"",c="<path "+Vn(n.color.dark,"stroke")+' d="'+or(o,i,n.margin)+'"/>',d='viewBox="0 0 '+r+" "+r+'"',p='<svg xmlns="http://www.w3.org/2000/svg" '+(n.width?'width="'+n.width+'" height="'+n.width+'" ':"")+d+' shape-rendering="crispEdges">'+l+c+`</svg>
`;return typeof a=="function"&&a(null,p),p}});var Yn=M(We=>{var rr=Qa(),xs=On(),Xn=Kn(),lr=Gn();function Ss(e,t,s,a,n){let i=[].slice.call(arguments,1),o=i.length,r=typeof i[o-1]=="function";if(!r&&!rr())throw new Error("Callback required as last argument");if(r){if(o<2)throw new Error("Too few arguments provided");o===2?(n=s,s=t,t=a=void 0):o===3&&(t.getContext&&typeof n>"u"?(n=a,a=void 0):(n=a,a=s,s=t,t=void 0))}else{if(o<1)throw new Error("Too few arguments provided");return o===1?(s=t,t=a=void 0):o===2&&!t.getContext&&(a=s,s=t,t=void 0),new Promise(function(l,c){try{let d=xs.create(s,a);l(e(d,t,a))}catch(d){c(d)}})}try{let l=xs.create(s,a);n(null,e(l,t,a))}catch(l){n(l)}}We.create=xs.create;We.toCanvas=Ss.bind(null,Xn.render);We.toDataURL=Ss.bind(null,Xn.renderToDataURL);We.toString=Ss.bind(null,function(e,t,s){return lr.render(e,s)})});var b={async _req(e,t,s,a=6e4){let n=new AbortController,i=setTimeout(()=>n.abort(),a),o={method:e,headers:{"Content-Type":"application/json"},signal:n.signal};e!=="GET"&&e!=="HEAD"&&(o.headers["X-CSRF-Token"]=window.KP?.csrf??""),s!==void 0&&(o.body=JSON.stringify(s));try{let r=await fetch("/api"+t,o);clearTimeout(i);let l=r.status===204?null:await r.json().catch(()=>null);if(r.status===401)return window.location.href="/login?msg=expired",null;if(!r.ok)throw new Error(l?.error||`HTTP ${r.status}`);return l}catch(r){throw clearTimeout(i),r}},get:e=>b._req("GET",e),post:(e,t,s)=>b._req("POST",e,t,s),put:(e,t,s)=>b._req("PUT",e,t,s),delete:(e,t)=>b._req("DELETE",e,t),patch:(e,t)=>b._req("PATCH",e,t)};var g=e=>String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");function D(e){return e===0?"0 B":e<1024?`${e} B`:e<1048576?`${(e/1024).toFixed(1)} KB`:e<1073741824?`${(e/1048576).toFixed(1)} MB`:`${(e/1073741824).toFixed(2)} GB`}var Oe=()=>'<div class="kp-spinner"><div uk-spinner="ratio: 1.25"></div></div>',N=e=>`<div class="kp-empty">
        <div class="kp-empty-icon" uk-icon="icon: warning; ratio: 2.5"></div>
        <div class="kp-empty-text">${g(e)}</div>
    </div>`,V=(e,t)=>`<div class="kp-empty">
        <div class="kp-empty-icon" uk-icon="icon: ${e}; ratio: 2.5"></div>
        <div class="kp-empty-text">${t}</div>
    </div>`,ae=e=>{let t={1:["running","Running"],2:["stopped","Stopped"],3:["restarting","Restarting"],4:["error","Error"]},[s,a]=t[e]||["stopped","Unknown"];return`<span class="kp-status kp-status-${s}">${a}</span>`},J=e=>({1:"WordPress",2:"PHP",3:"Static",4:"Node.js",5:".NET",6:"Reverse Proxy",7:"Python"})[e]||"?",H=()=>window.KP.user.role===window.KP.roles.admin,ze={php:"PHP",node:"Node.js",dotnet:".NET",python:"Python"},ne=e=>({1:"php",2:"php",4:"node",5:"dotnet",7:"python"})[e],G=e=>{let t=ne(e.SiteType);if(!t)return e.SiteType===6?"Reverse Proxy":"";let s=e.Runtime?.version;return`${ze[t]} ${s?g(s):"unknown version"}`},ie=e=>{if(!ne(e.SiteType)||e.Runtime?.state==="active")return"";let t=G(e);return e.Runtime?.state==="deprecated"?`${t} is deprecated. Select an active runtime before recreating this site.`:e.Runtime?.state==="removed"?`${t} has been removed. This site can continue running. Select an active runtime before recreating it.`:`${t}. Select an active runtime before recreating this site.`};function O(e,t,s){let a=e.filter(o=>o.family===t),n={php:3,node:2,dotnet:3,python:4}[t],i=s?.id??(a.find(o=>o.id===n)||a[0])?.id;return s&&!a.some(o=>o.id===i)&&a.unshift(s),a.length?a.map(o=>{let r=o.version?g(o.version):`Unknown ID ${Number(o.id)}`,l=o.state==="active"?"":` (${g(o.state)})`;return`<option value="${Number(o.id)}" ${o.id===i?"selected":""}>${ze[t]} ${r}${l}</option>`}).join(""):'<option value="">No active versions</option>'}var U=(e,t,s="")=>`<div class="kp-list-card-row">
        <span class="kp-list-card-label">${e}</span>
        <span class="kp-list-card-value ${s}">${t}</span>
    </div>`,oe=e=>({id:e.id??e.ID,uname:e.uname??e.UName,uhash:e.uhash??e.UHash,fname:e.fname??e.FName,lname:e.lname??e.LName,email:e.email??e.Email,phone:e.phone??e.Phone,role:e.role??e.Role,totp_enabled:e.totp_enabled??!1,notify_email:e.notify_email??!1,notify_sms:e.notify_sms??!1,node_uid:e.node_uid??0,blocked:e.blocked??!1,created:e.created??e.Created});function _(e,t){return new Promise(s=>{document.getElementById("kp-confirm-title").textContent=e,document.getElementById("kp-confirm-message").textContent=t;let a=UIkit.modal("#kp-confirm-modal");document.getElementById("kp-confirm-ok").addEventListener("click",()=>{a.hide(),s(!0)},{once:!0}),a.show(),document.getElementById("kp-confirm-modal").addEventListener("hidden",()=>s(!1),{once:!0})})}function P(e,t){let s=`
        <div id="kp-progress-modal" uk-modal="bg-close: false; esc-close: false; keyboard: false">
            <div class="uk-modal-dialog kp-modal uk-modal-body uk-text-center" style="max-width:420px">
                <div uk-spinner="ratio: 1.5" style="color:var(--kp-blue)"></div>
                <h3 class="uk-modal-title uk-margin-small-top" id="kp-progress-title">${e}</h3>
                <p class="kp-muted uk-text-small" id="kp-progress-message">${t}</p>
                <p class="kp-muted">
                    This may take several minutes while the task(s) complete, make sure to keep screen open until it has completed.
                </p>
            </div>
        </div>`;document.body.insertAdjacentHTML("beforeend",s),UIkit.modal("#kp-progress-modal").show()}function T(){let e=document.getElementById("kp-progress-modal");e&&(UIkit.modal(e).hide(),setTimeout(()=>e.remove(),300))}function Ls(e){return new Promise(t=>{let s="kp-clone-modal",a=`
            <div id="${s}" uk-modal>
                <div class="uk-modal-dialog kp-modal uk-modal-body" style="max-width:420px">
                    <h3 class="uk-modal-title">Clone Site</h3>
                    <p class="kp-muted uk-text-small uk-margin-small-bottom">
                        Enter a name and domain for the clone of <strong>${e}</strong>.
                        Files, database, and configuration will be copied \u2014 the clone is served on its own domain.
                    </p>
                    <input id="kp-clone-name" class="uk-input kp-input" type="text"
                        placeholder="clone-name" autocomplete="off">
                    <input id="kp-clone-domain" class="uk-input kp-input uk-margin-small-top" type="text"
                        placeholder="staging.example.com" autocomplete="off">
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button class="uk-button kp-btn-ghost uk-modal-close" id="kp-clone-cancel">Cancel</button>
                        <button class="uk-button kp-btn-primary" id="kp-clone-ok">
                            <span uk-icon="move"></span> Clone
                        </button>
                    </div>
                </div>
            </div>`;document.body.insertAdjacentHTML("beforeend",a);let n=UIkit.modal(`#${s}`),i=document.getElementById("kp-clone-name"),o=document.getElementById("kp-clone-domain"),r=document.getElementById("kp-clone-ok"),l=document.getElementById("kp-clone-cancel"),c=d=>{n.hide(),setTimeout(()=>document.getElementById(s)?.remove(),300),t(d)};r.addEventListener("click",()=>{let d=i.value.trim(),m=o.value.trim();if(!d){i.focus();return}if(!m){o.focus();return}c({name:d,domain:m})}),l.addEventListener("click",()=>c(null),{once:!0}),document.getElementById(s).addEventListener("hidden",()=>c(null),{once:!0}),n.show(),setTimeout(()=>i.focus(),150),[i,o].forEach(d=>d.addEventListener("keydown",m=>{m.key==="Enter"&&r.click()}))})}function Ts(e){return new Promise(t=>{let s="kp-rename-modal",a=`
            <div id="${s}" uk-modal>
                <div class="uk-modal-dialog kp-modal uk-modal-body" style="max-width:420px">
                    <h3 class="uk-modal-title">Rename Site</h3>
                    <p class="kp-muted uk-text-small uk-margin-small-bottom">
                        Enter a new name for <strong>${e}</strong>.  Please have patience, this takes a few minutes.
                    </p>
                    <input id="kp-rename-name" class="uk-input kp-input" type="text"
                        value="${e}" autocomplete="off">
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button class="uk-button kp-btn-ghost uk-modal-close" id="kp-rename-cancel">Cancel</button>
                        <button class="uk-button kp-btn-primary" id="kp-rename-ok">
                            <span uk-icon="pencil"></span> Rename
                        </button>
                    </div>
                </div>
            </div>`;document.body.insertAdjacentHTML("beforeend",a);let n=UIkit.modal(`#${s}`),i=document.getElementById("kp-rename-name"),o=document.getElementById("kp-rename-ok"),r=document.getElementById("kp-rename-cancel"),l=c=>{n.hide(),setTimeout(()=>document.getElementById(s)?.remove(),300),t(c)};o.addEventListener("click",()=>l(i.value.trim()||null),{once:!0}),r.addEventListener("click",()=>l(null),{once:!0}),document.getElementById(s).addEventListener("hidden",()=>l(null),{once:!0}),n.show(),setTimeout(()=>i.focus(),150),i.addEventListener("keydown",c=>{c.key==="Enter"&&o.click()})})}function Cs(e,t,s){return new Promise(a=>{let n="kp-sync-modal",i=t.map(m=>`<option value="${m.ID}">${m.Name} (${m.ParentID===e.ID?"clone":"parent"})</option>`).join(""),o=`
            <div id="${n}" uk-modal>
                <div class="uk-modal-dialog kp-modal uk-modal-body" style="max-width:460px">
                    <h3 class="uk-modal-title">Push Site</h3>
                    <p class="kp-muted uk-text-small uk-margin-small-bottom">
                        This will overwrite the selected content on the target with data from <strong>${e.Name}</strong>.
                        The target is backed up first, and the push is aborted if that backup fails.
                    </p>
                    <div class="uk-margin-small">
                        <label class="uk-form-label kp-text" for="kp-sync-target">Push To</label>
                        <select id="kp-sync-target" class="uk-select kp-select">${i}</select>
                    </div>
                    <div class="uk-flex uk-margin-small" style="gap:16px">
                        <label><input class="uk-checkbox" type="checkbox" id="kp-sync-files" checked> &nbsp;Files</label>
                        ${s?'<label><input class="uk-checkbox" type="checkbox" id="kp-sync-db" checked> &nbsp;Database</label>':""}
                    </div>
                    <div class="uk-margin-small">
                        <label class="uk-form-label kp-text" for="kp-sync-exclude">Exclude Paths (one per line, relative to the web root)</label>
                        <textarea class="uk-textarea kp-textarea" id="kp-sync-exclude" rows="3" placeholder="wp-content/uploads"></textarea>
                    </div>
                    <p class="kp-muted uk-text-small" style="color:var(--kp-red, #e05c5c)">
                        <span uk-icon="icon: warning; ratio: 0.85"></span>
                        The target will be temporarily unavailable during the push.
                    </p>
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button class="uk-button kp-btn-ghost uk-modal-close" id="kp-sync-cancel">Cancel</button>
                        <button class="uk-button kp-btn-primary" id="kp-sync-ok">
                            <span uk-icon="cloud-upload"></span> Push Site
                        </button>
                    </div>
                </div>
            </div>`;document.body.insertAdjacentHTML("beforeend",o);let r=UIkit.modal(`#${n}`),l=document.getElementById("kp-sync-ok"),c=document.getElementById("kp-sync-cancel"),d=m=>{r.hide(),setTimeout(()=>document.getElementById(n)?.remove(),300),a(m)};l.addEventListener("click",()=>{let m=parseInt(document.getElementById("kp-sync-target").value,10),p=document.getElementById("kp-sync-files").checked,k=document.getElementById("kp-sync-db")?.checked??!1,f=document.getElementById("kp-sync-exclude").value.split(`
`).map(v=>v.trim()).filter(Boolean);d({target_id:m,files:p,database:k,exclude:f})},{once:!0}),c.addEventListener("click",()=>d(null),{once:!0}),document.getElementById(n).addEventListener("hidden",()=>d(null),{once:!0}),r.show()})}var C={routes:{},register(e,t,s){this.routes[e]={render:t,teardown:s}},async go(e,t={}){let s=Object.keys(t).length?e+"/"+Object.values(t).join("/"):e;window.location.hash!=="#"+s&&window.history.pushState(null,"","#"+s),document.querySelectorAll(".kp-nav-link").forEach(l=>{l.classList.toggle("kp-active",l.dataset.view===e)}),document.querySelectorAll(".kp-bn-item[data-view]").forEach(l=>{l.classList.toggle("kp-active",l.dataset.view===e)});let a=[...document.querySelectorAll(".kp-bn-more-menu a[data-view]")];a.forEach(l=>l.classList.toggle("kp-dd-active",l.dataset.view===e)),document.getElementById("kp-bn-more")?.classList.toggle("kp-active",a.some(l=>l.dataset.view===e));let n=this.routes[e];if(!n)return;this._navigation?.abort(),this._teardown?.();let i=new AbortController;this._navigation=i,this._teardown=n.teardown;let o=document.getElementById("kp-view");window.Chart&&o.querySelectorAll('canvas[id^="site-traffic-"]').forEach(l=>{window.Chart.getChart(l)?.destroy()});let r=o.cloneNode(!1);r.innerHTML=Oe(),o.replaceWith(r);try{await n.render(r,t,i.signal)}catch(l){i.signal.aborted||(r.innerHTML=N(l.message))}}};function Ke(){let t=(window.location.hash.replace("#","")||"dashboard").split("/"),s=t[0],a={};return s==="site-detail"&&t[1]&&(a.id=t[1]),s==="settings"&&t[1]&&(a.tab=t[1]),s==="site-detail"&&t[2]&&(a.tab=t[2]),s==="security"&&t[1]&&(a.tab=t[1]),s==="waf"&&t[1]&&(a.tab=t[1]),{view:s,params:a}}var u={show(e,t="info",s=7e3){let a={success:"check",error:"warning",info:"info"},n=document.createElement("div");n.className=`kp-toast kp-toast-${t}`,n.innerHTML=`<span uk-icon="${a[t]||"info"}"></span><span>${g(e)}</span>`,document.getElementById("kp-toasts").appendChild(n),UIkit.icon(n.querySelector("[uk-icon]")),setTimeout(()=>n.remove(),s)},success:e=>u.show(e,"success"),error:e=>u.show(e,"error"),info:e=>u.show(e,"info")};function ui(){return`
        <div id="admin-logs-panel">
            <div class="kp-card uk-padding-small">
                <h3 class="kp-view-title uk-margin-small-bottom">Admin Logs</h3>

                <div class="kp-log-controls">
                    <select class="uk-select kp-select" id="admin-log-source" style="width:160px;height:38px">
                        <option value="proxy">Proxy Access Log</option>
                        <option value="waf">WAF Log</option>
                    </select>
                    <select class="uk-select kp-select" id="admin-log-tail" style="width:120px;height:38px">
                        <option value="100">100 lines</option>
                        <option value="250">250 lines</option>
                        <option value="500">500 lines</option>
                        <option value="1000">1000 lines</option>
                    </select>
                    <button class="uk-button kp-btn-secondary kp-btn-sm" id="admin-log-connect"
                        uk-tooltip="Start Tailing the Logs">
                        <span uk-icon="play"></span>
                    </button>
                    <button class="uk-button kp-btn-ghost kp-btn-sm" id="admin-log-disconnect" disabled
                        uk-tooltip="Stop Tailing the Logs">
                        <span uk-icon="ban"></span>
                    </button>
                    <button class="uk-button kp-btn-ghost kp-btn-sm" id="admin-log-clear"
                        uk-tooltip="Clear the Logs">
                        <span uk-icon="trash"></span>
                    </button>
                    <label style="font-size:0.82rem;color:var(--kp-text-dim);display:flex;align-items:center;gap:6px">
                        <input type="checkbox" class="uk-checkbox" id="admin-log-autoscroll" checked>
                        Auto-scroll
                    </label>
                </div>

                <div class="kp-log-header">
                    <div class="kp-log-dot kp-log-dot-red"></div>
                    <div class="kp-log-dot kp-log-dot-yellow"></div>
                    <div class="kp-log-dot kp-log-dot-green"></div>
                    <span style="font-size:0.72rem;color:var(--kp-text-dim);margin-left:8px"
                        id="admin-log-status">Disconnected</span>
                </div>
                <div class="kp-log-wrap" id="admin-log-output"></div>
            </div>
        </div>`}function pi(e,t){let s=null,a=e.querySelector("#admin-log-output"),n=e.querySelector("#admin-log-connect"),i=e.querySelector("#admin-log-disconnect"),o=e.querySelector("#admin-log-clear"),r=e.querySelector("#admin-log-autoscroll"),l=e.querySelector("#admin-log-status");function c(m){for(m.split(`
`).forEach(p=>{if(!p)return;let k=document.createElement("div");k.className=p.match(/WAF BLOCK/i)?"kp-log-line-err":p.match(/WAF DETECT/i)?"kp-log-line-warn":p.match(/error|crit|emerg/i)?"kp-log-line-err":p.match(/warn/i)?"kp-log-line-warn":p.match(/info|notice/i)?"kp-log-line-info":"",k.textContent=p,a.appendChild(k)});a.childElementCount>2e3;)a.removeChild(a.firstChild);r.checked&&(a.scrollTop=a.scrollHeight)}function d(){let m=s;s=null,m&&m.readyState<WebSocket.CLOSING&&m.close(),n.disabled=!1,i.disabled=!0,l&&(l.textContent="Disconnected")}n.addEventListener("click",()=>{d();let m=e.querySelector("#admin-log-source").value,p=e.querySelector("#admin-log-tail").value,k=location.protocol==="https:"?"wss":"ws",f=m==="waf"?`${k}://${location.host}/api/logs/waf?tail=${p}`:`${k}://${location.host}/api/logs/proxy?tail=${p}`,v=new WebSocket(f);s=v,v.onopen=()=>{s===v&&(n.disabled=!0,i.disabled=!1,l&&(l.textContent=`Connected \u2014 ${m==="waf"?"WAF Log":"Proxy Access Log"}`))},v.onmessage=h=>{s===v&&c(h.data)},v.onclose=()=>{s===v&&d()}}),i.addEventListener("click",d),o.addEventListener("click",()=>{a.innerHTML=""}),e.querySelector("#admin-log-source").addEventListener("change",()=>{s&&s.readyState===WebSocket.OPEN&&(d(),n.click())}),t.addEventListener("abort",d,{once:!0})}function _s(e,t,s){e.innerHTML=ui(),pi(e,s)}var Je=50;function mi(e,t,s){let a=Math.max(1,Math.ceil(e.total/Je)),n=(e.entries??[]).map(qs).join("")||'<tr><td colspan="8" class="uk-text-center" style="color:var(--kp-text-dim)">No records found</td></tr>';return`
        <div id="audit-log-panel">
            <div class="kp-view-header">
                <h1 class="kp-view-title" style="font-size:2rem;">Audit Log</h1>
            </div>

            <div class="kp-card uk-padding-small uk-margin-bottom">
                <div class="uk-flex uk-flex-middle uk-flex-wrap kp-filter-bar">
                    <input class="uk-input kp-input" id="al-filter-user" type="text"
                        placeholder="Username" value="${F(t.username)}">
                    <input class="uk-input kp-input" id="al-filter-action" type="text"
                        placeholder="Action" value="${F(t.action)}">
                    <input class="uk-input kp-input" id="al-filter-target" type="text"
                        placeholder="Target type" value="${F(t.target_type)}">
                    <input class="uk-input kp-input" id="al-filter-date-from" type="date"
                        value="${F(t.date_from)}">
                    <input class="uk-input kp-input" id="al-filter-date-to" type="date"
                        value="${F(t.date_to)}">
                    <select class="uk-select kp-select" id="al-filter-auth">
                        <option value=""  ${t.auth===""?"selected":""}>All requests</option>
                        <option value="1" ${t.auth==="1"?"selected":""}>Authenticated</option>
                        <option value="0" ${t.auth==="0"?"selected":""}>Unauthenticated</option>
                    </select>
                    <div class="uk-flex uk-flex-middle" style="gap:4px">
                        <button class="uk-button kp-btn-primary kp-btn-sm" id="al-filter-apply">
                            <span uk-icon="icon: search; ratio: 0.85"></span>
                        </button>
                        <button class="uk-button kp-btn-ghost kp-btn-sm" id="al-filter-clear">
                            <span uk-icon="icon: close; ratio: 0.85"></span>
                        </button>
                    </div>
                    <span id="al-record-count" class="uk-margin-auto-left kp-text-dim kp-text-sm">
                        ${e.total} record${e.total!==1?"s":""}
                    </span>
                </div>
            </div>

            <div class="kp-table-wrap">
                <div class="uk-overflow-auto">
                <table class="uk-table uk-table-divider uk-table-small uk-table-middle uk-margin-remove">
                    <thead>
                        <tr>
                            <th>Time</th>
                            <th>User</th>
                            <th>IP</th>
                            <th>Method</th>
                            <th>Action</th>
                            <th>Status</th>
                            <th>Details</th>
                            <th>State diff</th>
                        </tr>
                    </thead>
                    <tbody id="al-table-body">${n}</tbody>
                </table>
                </div>
            </div>

            ${a>1?`<div id="al-pager">${Ps(s,a)}</div>`:'<div id="al-pager"></div>'}
        </div>`}function qs(e){let t=new Date(e.ts).toLocaleString(),s=e.username?`<span style="font-family:monospace">${F(e.username)}</span>`:'<span style="color:var(--kp-text-dim)">\u2014</span>',a=ki(e.status),i=e.prior_state||e.new_state?`<button class="uk-button kp-btn-ghost kp-btn-sm al-diff-btn"
                data-prior="${F(e.prior_state)}" data-new="${F(e.new_state)}">
               <span uk-icon="icon: git-fork; ratio: 0.85"></span>
           </button>`:"<span>\u2014</span>",o=e.details?`<button class="uk-button kp-btn-ghost kp-btn-sm al-diff-btn"
                data-prior="" data-new="${F(e.details)}">
               <span uk-icon="icon: info; ratio: 0.85"></span>
           </button>`:"<span>\u2014</span>";return`<tr>
        <td style="white-space:nowrap;font-size:0.82rem">${t}</td>
        <td>${s}</td>
        <td style="font-family:monospace;font-size:0.82rem">${F(e.ip)}</td>
        <td><span class="kp-badge">${F(e.method)}</span></td>
        <td style="font-family:monospace;font-size:0.82rem">${F(e.action)}</td>
        <td>${a}</td>
        <td>${o}</td>
        <td>${i}</td>
    </tr>`}function Ps(e,t){let s=e>1?'<button class="uk-button kp-btn-ghost kp-btn-sm" id="al-prev">\u2039 Prev</button>':"",a=e<t?'<button class="uk-button kp-btn-ghost kp-btn-sm" id="al-next">Next \u203A</button>':"";return`<div class="uk-flex uk-flex-middle uk-flex-center uk-margin-small-top" style="gap:12px">
        ${s}
        <span style="font-size:0.85rem;color:var(--kp-text-dim)">Page ${e} of ${t}</span>
        ${a}
    </div>`}function ki(e){return`<span class="kp-badge ${e>=500?"kp-badge-error":e>=400?"kp-badge-warn":e>=300?"kp-badge-info":"kp-badge-ok"}">${e}</span>`}var F=e=>g(e??"");async function Is(e,t){let s=new URLSearchParams({page:t,page_size:Je});return e.username&&s.set("username",e.username),e.action&&s.set("action",e.action),e.target_type&&s.set("target_type",e.target_type),e.date_from&&s.set("date_from",e.date_from),e.date_to&&s.set("date_to",e.date_to),e.auth!==""&&s.set("auth",e.auth),b.get(`/audit?${s}`)}function bi(e){return{username:e.querySelector("#al-filter-user").value.trim(),action:e.querySelector("#al-filter-action").value.trim(),target_type:e.querySelector("#al-filter-target").value.trim(),date_from:e.querySelector("#al-filter-date-from").value,date_to:e.querySelector("#al-filter-date-to").value,auth:e.querySelector("#al-filter-auth").value}}async function fi(e,t,s){async function a(o,r){let l=await Is(o,r);e.querySelector("#al-table-body").innerHTML=(l.entries??[]).map(qs).join("")||'<tr><td colspan="8" class="uk-text-center kp-text-dim">No records found</td></tr>';let c=Math.max(1,Math.ceil(l.total/Je)),d=e.querySelector("#al-pager");d&&(d.innerHTML=c>1?Ps(r,c):""),e.querySelector("#al-record-count").textContent=`${l.total} record${l.total!==1?"s":""}`,n(e,o,r,c),t=o,s=r}function n(o,r,l,c){o.querySelector("#al-prev")?.addEventListener("click",()=>a(r,l-1)),o.querySelector("#al-next")?.addEventListener("click",()=>a(r,l+1))}e.querySelector("#al-filter-apply")?.addEventListener("click",()=>{a(bi(e),1)}),e.querySelector("#al-filter-clear")?.addEventListener("click",()=>{["al-filter-user","al-filter-action","al-filter-target","al-filter-date-from","al-filter-date-to"].forEach(o=>{let r=e.querySelector(`#${o}`);r&&(r.value="")}),e.querySelector("#al-filter-auth").value="",a({username:"",action:"",target_type:"",date_from:"",date_to:"",auth:""},1)});let i=Math.max(1,Math.ceil(parseInt(e.querySelector("#al-record-count")?.textContent??"0")/Je));n(e,t,s,i),e.querySelector("#audit-log-panel")?.addEventListener("click",o=>{let r=o.target.closest(".al-diff-btn");if(!r)return;o.preventDefault(),o.stopPropagation();let l=r.dataset.prior??"",c=r.dataset.new??"",d="";l&&c?d=`=== BEFORE ===
`+Ve(l)+`

=== AFTER ===
`+Ve(c):c?d=Ve(c):d=Ve(l),document.body.insertAdjacentHTML("beforeend",`
            <div id="al-diff-modal-inst" uk-modal>
                <div class="uk-modal-dialog kp-modal uk-modal-body uk-width-large">
                    <button class="uk-modal-close-default" type="button" uk-close></button>
                    <h3 class="kp-view-title uk-margin-bottom">Request Detail</h3>
                    <pre class="kp-cron-output">${F(d)}</pre>
                </div>
            </div>`);let m=document.getElementById("al-diff-modal-inst");UIkit.modal(m).show(),m.addEventListener("hidden",()=>m.remove(),{once:!0})})}function Ve(e){try{return JSON.stringify(JSON.parse(e),null,2)}catch{return e}}async function Ms(e,t,s){if(!H()){e.innerHTML=N("Access denied");return}let a={username:"",action:"",target_type:"",date_from:"",date_to:"",auth:""},n=await Is(a,1);s?.aborted||(e.innerHTML=mi(n,a,1),fi(e,a,1))}async function Ge(){let e;try{if(e=await b.get("/sites/runtimes"),!e)return}catch(p){u.error(p.message);return}let t=`
        <div id="kp-create-site-modal" uk-modal>
            <div class="uk-modal-dialog kp-modal uk-modal-body uk-width-large">
                <button class="uk-modal-close-default" type="button" uk-close></button>
                <h3 class="kp-view-title">New Site</h3>
                <form id="create-site-form" class="uk-form-stacked uk-margin-top">
                    <div class="uk-grid-small" uk-grid>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Site Name</label>
                            <input class="uk-input kp-input" name="name" type="text" placeholder="mysite" required>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Site Type</label>
                            <select class="uk-select kp-select" name="site_type" id="cs-site-type">
                                <option value="1">PHP</option>
                                <option value="3">Static HTML</option>
                                <option value="4">Node.js</option>
                                <option value="5">.NET</option>
                                <option value="7">Python</option>                                
                                <option value="6">Reverse Proxy</option>
                            </select>
                        </div>
                        <div class="uk-width-1-2@s" id="cs-php-version-wrap">
                            <label class="kp-label">PHP Version</label>
                            <select class="uk-select kp-select" name="php_version">
                                ${O(e,"php")}
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="cs-node-version-wrap">
                            <label class="kp-label">Node.js Version</label>
                            <select class="uk-select kp-select" name="node_version">
                                ${O(e,"node")}
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="cs-dotnet-version-wrap">
                            <label class="kp-label">.NET Version</label>
                            <select class="uk-select kp-select" name="dotnet_version">
                                ${O(e,"dotnet")}
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="cs-python-version-wrap">
                            <label class="kp-label">Python Version</label>
                            <select class="uk-select kp-select" name="python_version">
                                ${O(e,"python")}
                            </select>
                        </div>
                        <div class="uk-width-1-1 uk-hidden" id="cs-start-command-wrap">
                            <label class="kp-label">Start Command</label>
                            <input class="uk-input kp-input" name="start_command" type="text" placeholder="node server.js, dotnet MyApp.dll, or gunicorn -b 0.0.0.0:8000 app:app">
                        </div>
                        <div class="uk-width-1-1" id="cs-wordpress-wrap">
                            <label><input class="uk-checkbox" type="checkbox" name="install_wordpress" checked> Install WordPress</label>
                        </div>
                        <div class="uk-width-1-1" id="cs-domains-wrap">
                            <label class="kp-label">Domains (one per line)</label>
                            <textarea class="uk-textarea kp-textarea" name="domains" rows="3" placeholder="example.com&#10;www.example.com"></textarea>
                        </div>
                        <div class="uk-width-1-1 uk-hidden" id="cs-rp-note">
                            <p class="kp-muted uk-text-small">Configure domain \u2192 upstream mappings in the Routes tab after creation.</p>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button type="button" class="uk-button kp-btn-ghost uk-modal-close">Cancel</button>
                        <button type="submit" class="uk-button kp-btn-primary">
                            <span uk-icon="server"></span> Create Site
                        </button>
                    </div>
                </form>
            </div>
        </div>`;document.body.insertAdjacentHTML("beforeend",t);let s=UIkit.modal("#kp-create-site-modal"),a=document.getElementById("cs-site-type"),n=document.getElementById("cs-php-version-wrap"),i=document.getElementById("cs-node-version-wrap"),o=document.getElementById("cs-dotnet-version-wrap"),r=document.getElementById("cs-python-version-wrap"),l=document.getElementById("cs-start-command-wrap"),c=document.getElementById("cs-wordpress-wrap");s.show();let d=document.getElementById("cs-domains-wrap"),m=document.getElementById("cs-rp-note");a.addEventListener("change",()=>{let p=parseInt(a.value);n.classList.toggle("uk-hidden",p!==1&&p!==2||p===6),i.classList.toggle("uk-hidden",p!==4),o.classList.toggle("uk-hidden",p!==5),r.classList.toggle("uk-hidden",p!==7),l.classList.toggle("uk-hidden",p!==4&&p!==5&&p!==7),l.querySelector("input").required=p===7,c.classList.toggle("uk-hidden",p!==1||p===6),d.classList.toggle("uk-hidden",p===6),m.classList.toggle("uk-hidden",p!==6)}),document.getElementById("create-site-form").addEventListener("submit",async p=>{p.preventDefault();let k=p.target.querySelector('[type="submit"]'),f=k.innerHTML;k.disabled=!0,k.innerHTML='<div uk-spinner="ratio: 0.6"></div> Creating...';let v=new FormData(p.target),h=parseInt(v.get("site_type")),w=null;h===4&&(w=parseInt(v.get("node_version"))),h===5&&(w=parseInt(v.get("dotnet_version"))),h===7&&(w=parseInt(v.get("python_version")));let x=ne(h);if(x&&!v.get(`${x}_version`)){u.error("No active runtime versions are available for this site type"),k.disabled=!1,k.innerHTML=f;return}let E={name:v.get("name").trim(),php_version:parseInt(v.get("php_version"))||3,site_type:h,runtime_version:w,start_command:v.get("start_command")?.trim()||"",domains:v.get("domains").split(`
`).map(S=>S.trim()).filter(Boolean),install_wordpress:h===1?v.get("install_wordpress")==="on":!1};s.hide(),document.getElementById("kp-create-site-modal")?.remove();let y=h===6?`Setting up '${E.name}' as a reverse proxy...`:`Setting up '${E.name}' \u2014 pulling images and provisioning containers...`;P("Creating Site",y);try{await b.post("/sites",E,6e5),T(),u.success(`Site '${E.name}' created`),C.go("sites")}catch(S){T(),u.error(S.message),k.disabled=!1,k.innerHTML=f}}),document.getElementById("kp-create-site-modal").addEventListener("hidden",()=>document.getElementById("kp-create-site-modal")?.remove())}function As(){return Rs({title:"Add Node",intro:"On the child node, use Generate Pairing Code, then enter its URL and code here.",okLabel:"Pair",okIcon:"link",fields:`
            <label class="kp-label">Name</label>
            <input id="kp-node-name" class="uk-input kp-input" type="text" maxlength="100" autocomplete="off">
            <label class="kp-label uk-margin-small-top">URL</label>
            <input id="kp-node-url" class="uk-input kp-input" type="text" placeholder="https://node.example.com" autocomplete="off">
            <label class="kp-label uk-margin-small-top">Pairing Code</label>
            <input id="kp-node-code" class="uk-input kp-input" type="text" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off"
                style="letter-spacing:0.2em;text-align:center">`,read:()=>{let e=document.getElementById("kp-node-name"),t=document.getElementById("kp-node-url"),s=document.getElementById("kp-node-code");for(let a of[e,t,s])if(!a.value.trim())return a.focus(),null;return{name:e.value.trim(),url:t.value.trim(),code:s.value.trim()}}})}function Bs(e){return Rs({title:`Edit Node \u2014 ${g(e.name)}`,intro:"A URL change or re-key opens the child in a new tab to apply it; it takes effect once the child confirms.",okLabel:"Save",okIcon:"pencil",fields:`
            <label class="kp-label">Name</label>
            <input id="kp-node-name" class="uk-input kp-input" type="text" maxlength="100" value="${g(e.name)}" autocomplete="off">
            <label class="kp-label uk-margin-small-top">URL</label>
            <input id="kp-node-url" class="uk-input kp-input" type="text" value="${g(e.url)}" autocomplete="off"
                ${e.status!==2||e.rekey_pending?"disabled":""}>
            <label class="uk-margin-small-top uk-display-block">
                <input id="kp-node-rekey" class="uk-checkbox" type="checkbox" ${e.status!==2?"disabled":""}> &nbsp;Re-key this link
            </label>`,read:()=>{let t=document.getElementById("kp-node-name");return t.value.trim()?{name:t.value.trim(),url:document.getElementById("kp-node-url").value.trim(),rekey:document.getElementById("kp-node-rekey").checked}:(t.focus(),null)}})}function Rs({title:e,intro:t,okLabel:s,okIcon:a,fields:n,read:i}){return new Promise(o=>{let r="kp-node-modal";document.getElementById(r)?.remove();let l=`
            <div id="${r}" uk-modal>
                <div class="uk-modal-dialog kp-modal uk-modal-body" style="max-width:460px">
                    <h3 class="uk-modal-title">${e}</h3>
                    <p class="kp-muted uk-text-small uk-margin-small-bottom">${t}</p>
                    ${n}
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button class="uk-button kp-btn-ghost uk-modal-close" id="kp-node-cancel">Cancel</button>
                        <button class="uk-button kp-btn-primary" id="kp-node-ok">
                            <span uk-icon="${a}"></span> ${s}
                        </button>
                    </div>
                </div>
            </div>`;document.body.insertAdjacentHTML("beforeend",l);let c=document.getElementById(r),d=UIkit.modal(c),m=!1,p=k=>{m||(m=!0,d.hide(),setTimeout(()=>c.remove(),300),o(k))};document.getElementById("kp-node-ok").addEventListener("click",()=>{let k=i();k&&p(k)}),document.getElementById("kp-node-cancel").addEventListener("click",()=>p(null),{once:!0}),c.addEventListener("hidden",()=>p(null),{once:!0}),c.querySelectorAll("input[type=text]").forEach(k=>k.addEventListener("keydown",f=>{f.key==="Enter"&&document.getElementById("kp-node-ok").click()})),d.show(),setTimeout(()=>document.getElementById("kp-node-name")?.focus(),150)})}var Xe=2;async function re(e,t,s){if(!H()){e.innerHTML=N("Access denied");return}let a=await b.get("/nodes");if(s?.aborted)return;e.innerHTML=`
        <div id="kp-nodes">
            <div class="kp-view-header">
                <h1 class="kp-view-title kp-cursor" style="font-size:2rem;">Nodes</h1>
                <button class="uk-button kp-btn-primary" data-action="node-add">
                    <span uk-icon="plus"></span> Add Node
                </button>
            </div>
            ${a.length?`
            <div class="kp-table-wrap">
                <div class="uk-overflow-auto">
                <table class="uk-table uk-table-divider uk-table-middle uk-margin-remove">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>URL</th>
                            <th>Status</th>
                            <th>Created</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        ${a.map(hi).join("")}
                    </tbody>
                </table>
                </div>
            </div>`:V("server","No child nodes yet")}
        </div>`;let n=document.getElementById("kp-nodes");n.addEventListener("click",i=>gi(i,e,a,t,s)),window.addEventListener("focus",()=>{document.getElementById("kp-nodes")===n&&re(e,t,s)},{once:!0,signal:s})}function hi(e){let t=e.status===Xe?'<span class="kp-status kp-status-running">Paired</span>':'<span class="kp-status kp-status-restarting">Pending</span>',s=e.key_algorithm==="Ed25519"?"Legacy Ed25519. Upgrade both nodes, then edit this node and select Re-key this link.":e.key_algorithm==="unavailable"?"Link key unavailable.":e.key_algorithm;return`<tr>
        <td><strong>${g(e.name)}</strong></td>
        <td><span style="font-family:monospace">${g(e.url)}</span></td>
        <td>${t}
            ${s?`<div class="kp-muted uk-text-small">${g(s)}</div>`:""}
            ${e.rekey_pending?'<div class="kp-muted uk-text-small">Re-key pending. Edit this node and select Re-key this link to resume.</div>':""}
        </td>
        <td><span class="kp-muted">${g(e.created)}</span></td>
        <td>
            <div class="uk-flex" style="gap:6px;justify-content:flex-end">
                ${e.status===Xe?`
                <button class="uk-button kp-btn-primary kp-btn-sm" data-action="node-open" data-nid="${e.id}" uk-tooltip="Open the Node">
                    <span uk-icon="icon: sign-in;"></span>
                </button>`:""}
                <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="node-edit" data-nid="${e.id}" uk-tooltip="Edit the Node">
                    <span uk-icon="icon: pencil;"></span>
                </button>
                <button class="uk-button kp-btn-secondary kp-btn-sm" data-action="node-remove" data-nid="${e.id}" uk-tooltip="Remove the Node">
                    <span uk-icon="icon: trash;"></span>
                </button>
                ${e.status===Xe?`
                <button class="uk-button kp-btn-danger kp-btn-sm" data-action="node-force-remove" data-nid="${e.id}" uk-tooltip="Force remove without the child">
                    <span uk-icon="icon: ban;"></span>
                </button>`:""}
            </div>
        </td>
    </tr>`}async function gi(e,t,s,a,n){let i=e.target.closest("[data-action^='node-']");if(!i)return;e.stopPropagation();let o=s.find(r=>r.id===Number(i.dataset.nid));try{switch(i.dataset.action){case"node-add":{let r=await As();if(!r)return;let l=await b.post("/nodes",r);me(l.link),u.success("Finish pairing in the new tab"),await re(t,a,n);break}case"node-open":{let r=await b.post(`/nodes/${o.id}/sso`);me(r.link);break}case"node-edit":{let r=await Bs(o);if(!r)return;let l=await b.put(`/nodes/${o.id}`,r);l?.link?(me(l.link),u.success("Finish the update in the new tab")):u.success("Node updated"),await re(t,a,n);break}case"node-remove":{let r=o.status===Xe;if(!await _("Remove Node",r?`Unpair ${o.name}? The child opens in a new tab to drop this parent and its synced users.`:`Remove the pending node ${o.name}?`))return;let c=await b.delete(`/nodes/${o.id}`);c?.link?(me(c.link),u.success("Finish unpairing in the new tab")):(u.success("Node removed"),await re(t,a,n));break}case"node-force-remove":{if(!await _("Force Remove Node",`Remove ${o.name} here without contacting it? Only for a child that is gone \u2014 a live child keeps trusting this parent until it is unparented on that host.`))return;await b.delete(`/nodes/${o.id}?force=1`),u.success("Node removed"),await re(t,a,n);break}}}catch(r){u.error(r.message)}}function me(e){let t=document.createElement("a");t.href=e,t.target="_blank",t.rel="noopener noreferrer",document.body.appendChild(t),t.click(),t.remove()}var X=null;function vi(e){return`${e.toFixed(1)}%`}var Ye=null;function _e(){return Ye||(Ye=new Promise(e=>{if(window.Chart){e();return}let t=document.createElement("script");t.src="/static/vendor/chartjs/chart.umd.min.js",t.onload=e,t.onerror=e,document.body.appendChild(t)}),Ye)}function St(e,t){return`
        <div id="stats-panel" data-site-id="${e}" data-site-type="${t}">

            <!-- traffic -->
            <div class="kp-card uk-padding-small uk-margin-bottom">
                <h3 class="kp-view-title uk-margin-small-bottom">Site Traffic
                    <span class="kp-muted uk-text-small" style="font-weight:400"> \u2014 last 24 hours</span>
                </h3>

                <!-- status code badges -->
                <div class="uk-grid-small uk-child-width-1-2 uk-child-width-1-4@m uk-margin-small-bottom" uk-grid>
                    <div><div class="kp-stat-card" style="padding:16px">
                        <div class="kp-stat-value" id="stats-2xx" style="font-size:1.6rem">\u2014</div>
                        <div class="kp-stat-label" style="color:var(--kp-success)">2xx Success</div>
                    </div></div>
                    <div><div class="kp-stat-card" style="padding:16px">
                        <div class="kp-stat-value" id="stats-3xx" style="font-size:1.6rem">\u2014</div>
                        <div class="kp-stat-label" style="color:var(--kp-cyan)">3xx Redirect</div>
                    </div></div>
                    <div><div class="kp-stat-card" style="padding:16px">
                        <div class="kp-stat-value" id="stats-4xx" style="font-size:1.6rem">\u2014</div>
                        <div class="kp-stat-label" style="color:var(--kp-warning)">4xx Client Err</div>
                    </div></div>
                    <div><div class="kp-stat-card" style="padding:16px">
                        <div class="kp-stat-value" id="stats-5xx" style="font-size:1.6rem">\u2014</div>
                        <div class="kp-stat-label" style="color:var(--kp-danger)">5xx Server Err</div>
                    </div></div>
                </div>

                <!-- bandwidth -->
                <div class="kp-stats-bandwidth">
                    Total Bandwidth: <span id="stats-bandwidth" class="kp-stats-bandwidth-val">\u2014</span>
                </div>

                <!-- hits per hour chart -->
                <div class="kp-stats-chart-wrap">
                    <canvas id="stats-chart"></canvas>
                </div>
            </div>

            <!-- drilldown modal \u2014 populated on 4xx/5xx bar click -->
            <div id="stats-drilldown-modal" uk-modal>
                <div class="uk-modal-dialog uk-modal-body" style="min-width:min(96vw,900px)">
                    <button class="uk-modal-close-default" type="button" uk-close></button>
                    <h3 class="kp-view-title uk-margin-small-bottom" id="stats-drilldown-title">Request Detail</h3>
                    <div id="stats-drilldown-body">
                        <div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>
                    </div>
                </div>
            </div>

            <!-- top IPs + UAs -->
            <div class="uk-grid-small uk-child-width-1-1 uk-child-width-1-2@m uk-margin-bottom" uk-grid>
                <div>
                    <div class="kp-table-wrap">
                        <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
                            <thead><tr>
                                <th style="color:var(--kp-text-dim);font-size:0.75rem">Top IPs</th>
                                <th style="color:var(--kp-text-dim);font-size:0.75rem;text-align:right">Hits</th>
                            </tr></thead>
                            <tbody id="stats-ip-rows">
                                <tr><td colspan="2" class="kp-muted uk-text-small">Loading\u2026</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
                <div>
                    <div class="kp-table-wrap">
                        <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
                            <thead><tr>
                                <th style="color:var(--kp-text-dim);font-size:0.75rem">Top User-Agents</th>
                                <th style="color:var(--kp-text-dim);font-size:0.75rem;text-align:right">Hits</th>
                            </tr></thead>
                            <tbody id="stats-ua-rows">
                                <tr><td colspan="2" class="kp-muted uk-text-small">Loading\u2026</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            ${t===6?"":`
        <!-- pod statistics -->
        <div class="kp-card uk-padding-small uk-margin-bottom">
            <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                <h3 class="kp-view-title">Pod Statistics</h3>
                <span id="stats-pod-indicator" class="kp-status kp-status-stopped" style="font-size:0.7rem">
                    Connecting\u2026
                </span>
            </div>
            <div id="stats-pod-table-wrap">
                <div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>
            </div>
        </div>

        <!-- disk usage -->
        <div class="kp-card uk-padding-small uk-margin-bottom">
            <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                <h3 class="kp-view-title">Disk Usage</h3>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="stats-disk-refresh"
                    uk-tooltip="Refresh disk usage">
                    <span uk-icon="refresh"></span>
                </button>
            </div>
            <div id="stats-disk-wrap">
                <div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>
            </div>
        </div>`}

        </div>`}async function yi(e,t,s){if(await _e(),s.aborted)return;let a;try{a=await b.get(`/sites/${t}/stats/traffic`)}catch(r){if(s.aborted)return;e.querySelector("#stats-ip-rows").innerHTML=`<tr><td colspan="2" class="kp-muted uk-text-small">Failed to load: ${g(r.message)}</td></tr>`;return}if(s.aborted||!a)return;e.querySelector("#stats-2xx").textContent=(a.status_codes["2xx"]??0).toLocaleString(),e.querySelector("#stats-3xx").textContent=(a.status_codes["3xx"]??0).toLocaleString(),e.querySelector("#stats-4xx").textContent=(a.status_codes["4xx"]??0).toLocaleString(),e.querySelector("#stats-5xx").textContent=(a.status_codes["5xx"]??0).toLocaleString(),e.querySelector("#stats-bandwidth").textContent=D(a.total_bandwidth??0);let n=e.querySelector("#stats-chart");if(n&&window.Chart){let r=(a.hits_per_hour??[]).map(c=>new Date(c.hour).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}));X&&(X.destroy(),X=null),X=new window.Chart(n,{type:"bar",data:{labels:r,datasets:[{label:"2xx",data:(a.hits_per_hour??[]).map(c=>c["2xx"]),backgroundColor:"rgba(39,174,96,0.75)",borderColor:"rgba(39,174,96,1)",borderWidth:1,borderRadius:3},{label:"3xx",data:(a.hits_per_hour??[]).map(c=>c["3xx"]),backgroundColor:"rgba(43,142,255,0.75)",borderColor:"rgba(43,142,255,1)",borderWidth:1,borderRadius:3},{label:"4xx",data:(a.hits_per_hour??[]).map(c=>c["4xx"]),backgroundColor:"rgba(255,171,0,0.75)",borderColor:"rgba(255,171,0,1)",borderWidth:1,borderRadius:3},{label:"5xx",data:(a.hits_per_hour??[]).map(c=>c["5xx"]),backgroundColor:"rgba(235,59,90,0.75)",borderColor:"rgba(235,59,90,1)",borderWidth:1,borderRadius:3}]},options:{responsive:!0,maintainAspectRatio:!1,onClick:(c,d)=>{if(!d||!d.length)return;let m=d[0].datasetIndex,p=X.data.datasets[m].label;if(p!=="4xx"&&p!=="5xx")return;let k=d[0].index,f=e.querySelector("#stats-panel");if(!f||!f._hitsPerHour)return;let v=f._hitsPerHour[k]?.hour;v&&$t(`/sites/${t}/stats/drilldown`,v,p)},onHover:(c,d)=>{if(!d||!d.length){c.native.target.style.cursor="default";return}let m=X.data.datasets[d[0].datasetIndex].label;c.native.target.style.cursor=m==="4xx"||m==="5xx"?"pointer":"default"},plugins:{legend:{display:!0,labels:{color:"#6b8cae",font:{size:11}},onHover:c=>{c.native.target.style.cursor="pointer"},onLeave:c=>{c.native.target.style.cursor="default"}},tooltip:{mode:"index",backgroundColor:"#0c1530",borderColor:"#1a2a4a",borderWidth:1,titleColor:"#dde8f5",bodyColor:"#6b8cae"}},scales:{x:{stacked:!0,ticks:{color:"#6b8cae",font:{size:10},maxRotation:45},grid:{color:"rgba(26,42,74,0.6)"}},y:{stacked:!0,ticks:{color:"#6b8cae",font:{size:10}},grid:{color:"rgba(26,42,74,0.6)"},beginAtZero:!0}}}});let l=e.querySelector("#stats-panel");l&&(l._hitsPerHour=a.hits_per_hour??[])}let i=e.querySelector("#stats-ip-rows");i&&(i.innerHTML=(a.top_ips??[]).length===0?'<tr><td colspan="2" class="kp-muted uk-text-small">No data</td></tr>':(a.top_ips??[]).map(r=>`
                <tr>
                    <td class="kp-stats-table-cell-mono">${g(r.name)}</td>
                    <td class="kp-stats-table-cell-count">${r.count.toLocaleString()}</td>
                </tr>`).join(""));let o=e.querySelector("#stats-ua-rows");o&&(o.innerHTML=(a.top_uas??[]).length===0?'<tr><td colspan="2" class="kp-muted uk-text-small">No data</td></tr>':(a.top_uas??[]).map(r=>`
                <tr>
                    <td class="kp-stats-ua-cell" title="${g(r.name)}">${g(r.name)}</td>
                    <td class="kp-stats-table-cell-count">${r.count.toLocaleString()}</td>
                </tr>`).join(""))}async function Ds(e,t){let s=e.querySelector("#stats-disk-wrap");if(s){s.innerHTML='<div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>';try{let a=await b.get(`/sites/${t}/stats/disk`);if(!s.isConnected||!a)return;s.innerHTML=`
            <div class="uk-grid-small uk-child-width-1-2" uk-grid>
                <div>
                    <div class="kp-stat-card" style="padding:16px">
                        <div class="kp-stat-value kp-stats-disk-val">${D(a.html_bytes??0)}</div>
                        <div class="kp-stat-label">Site Files</div>
                    </div>
                </div>
                <div>
                    <div class="kp-stat-card" style="padding:16px">
                        <div class="kp-stat-value kp-stats-disk-val">${D(a.db_bytes??0)}</div>
                        <div class="kp-stat-label">Database</div>
                    </div>
                </div>
            </div>`}catch(a){s.innerHTML=`<p class="kp-muted uk-text-small">Failed to load disk usage: ${g(a.message)}</p>`}}}function wi(e){return!e||e.length===0?'<p class="kp-muted uk-text-small uk-margin-remove">No container data.</p>':`
        <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
            <thead><tr>
                <th style="color:var(--kp-text-dim);font-size:0.75rem">Container</th>
                <th style="color:var(--kp-text-dim);font-size:0.75rem">CPU</th>
                <th style="color:var(--kp-text-dim);font-size:0.75rem">Memory</th>
                <th style="color:var(--kp-text-dim);font-size:0.75rem">Mem %</th>
            </tr></thead>
            <tbody>${e.map(s=>{let a=s.mem_limit>0?(s.mem_used/s.mem_limit*100).toFixed(1):0,n=a>80,i=s.name.split("-").pop();return`
            <tr>
                <td class="kp-stats-pod-role kp-stats-pod-role-btn"
                    data-container="${s.name}"
                    title="Restart ${i}"
                    style="cursor:pointer">${i}</td>
                <td class="kp-stats-pod-cpu${s.cpu_percent>80?" is-hot":""}">
                    ${vi(s.cpu_percent)}
                </td>
                <td class="kp-stats-pod-mem">
                    ${D(s.mem_used)}
                    <span class="kp-stats-pod-mem-limit"> / ${D(s.mem_limit)}</span>
                </td>
                <td>
                    <div class="kp-stats-mem-wrap">
                        <div class="kp-stats-mem-bar-track">
                            <div class="kp-stats-mem-bar-fill${n?" is-hot":""}"
                                style="width:${a}%"></div>
                        </div>
                        <span class="kp-stats-mem-pct">${a}%</span>
                    </div>
                </td>
            </tr>`}).join("")}</tbody>
        </table>`}function xi(e,t,s,a,n,i){let r=[...e].sort((c,d)=>{let m,p;switch(a){case"time":m=c.time,p=d.time;break;case"method":m=c.method,p=d.method;break;case"site":m=c.site_name,p=d.site_name;break;case"ip":m=c.client_ip,p=d.client_ip;break;default:m=c.status,p=d.status;break}return m<p?n?1:-1:m>p?n?-1:1:0}).map(c=>{let d=g(c.ua),m=c.status>=500?"kp-badge-danger":"kp-badge-warning";return`
            <tr>
                <td class="kp-stats-table-cell-mono" style="white-space:nowrap">${c.time.slice(11,19)}</td>
                ${i?`<td class="kp-stats-table-cell-mono" style="font-size:0.8rem">${g(c.site_name)}</td>`:""}
                <td class="kp-stats-table-cell-mono">${g(c.method)}</td>
                <td style="word-break:break-all;font-size:0.8rem">${g(c.path)}</td>
                <td><span class="kp-badge ${m}">${c.status}</span>${c.reason?` <span class="kp-badge kp-badge-danger" style="font-size:0.65rem" uk-tooltip="Blocked by security rule">${g(c.reason)}</span>`:""}</td>
                <td class="kp-stats-table-cell-mono">${g(c.client_ip)}</td>
                <td class="kp-dd-ua-cell">${d}</td>
            </tr>`}).join(""),l=t>0||s?`
        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-top">
            <span class="kp-muted uk-text-small">Page ${t+1} \xB7 ${e.length} entries</span>
            <div>
                ${t>0?`<button class="uk-button kp-btn-ghost kp-btn-sm" data-dd-page="${t-1}">\u2039 Prev</button>`:""}
                ${s?`<button class="uk-button kp-btn-ghost kp-btn-sm" data-dd-page="${t+1}">Next \u203A</button>`:""}
            </div>
        </div>`:"";return e.length?`
        <div class="kp-table-wrap uk-overflow-auto">
            <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
                <thead><tr>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="time">Time ${a==="time"?n?"\u2193":"\u2191":"\u2195"}</th>
                    ${i?`<th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="site">Site ${a==="site"?n?"\u2193":"\u2191":"\u2195"}</th>`:""}
                    <th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="method">Method ${a==="method"?n?"\u2193":"\u2191":"\u2195"}</th>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem">Path</th>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="status">Status ${a==="status"?n?"\u2193":"\u2191":"\u2195"}</th>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="ip">IP ${a==="ip"?n?"\u2193":"\u2191":"\u2195"}</th>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem">UA</th>
                </tr></thead>
                <tbody>${r}</tbody>
            </table>
        </div>
        ${l}`:`<p class="kp-muted uk-text-small">No matching requests found.</p>${l}`}var xt=new WeakMap;async function $t(e,t,s,a=!1){let n=document.getElementById("stats-drilldown-modal"),i=document.getElementById("stats-drilldown-title"),o=document.getElementById("stats-drilldown-body");if(!n||!o)return;i.textContent=`${s} Requests \u2014 ${new Date(t).toLocaleString([],{hour:"2-digit",minute:"2-digit",month:"short",day:"numeric"})}`,o.innerHTML='<div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>',UIkit.modal(n).show();let r={};xt.set(o,r);let l=[],c=!1,d=0,m="time",p=!0;function k(){o.innerHTML=xi(l,d,c,m,p,a),o.querySelectorAll("th[data-dd-col]").forEach(v=>{v.addEventListener("click",()=>{let h=v.dataset.ddCol;m===h?p=!p:(m=h,p=!0),k()})}),o.querySelectorAll("[data-dd-page]").forEach(v=>{v.addEventListener("click",()=>{f(Number(v.dataset.ddPage))})})}async function f(v){let h=new URLSearchParams({hour:t,status:s,page:v}),w=`${e}${e.includes("?")?"&":"?"}${h}`;o.innerHTML='<div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>';try{let x=await b.get(w);if(!o.isConnected||xt.get(o)!==r)return;l=x.entries,c=x.has_more,d=v,k()}catch(x){if(!o.isConnected||xt.get(o)!==r)return;k(),o.insertAdjacentHTML("afterbegin",`<p class="kp-muted uk-text-small">Failed to load: ${g(x.message)}</p>`)}}await f(0)}function Et(e,t,s,a){let n=s===6,i=null;function o(){if(n)return;let l=e.querySelector("#stats-pod-indicator"),c=e.querySelector("#stats-pod-table-wrap");if(!c)return;let d=location.protocol==="https:"?"wss":"ws";i=new WebSocket(`${d}://${location.host}/api/sites/${t}/stats/pod`),i.onopen=()=>{l&&(l.className="kp-status kp-status-running",l.textContent="Live")},i.onmessage=m=>{if(!a.aborted)try{let p=JSON.parse(m.data);c.innerHTML=wi(p.containers??[]),c.querySelectorAll(".kp-stats-pod-role-btn").forEach(k=>{k.addEventListener("click",async()=>{let f=k.style.color;k.style.color="var(--kp-warning)";let v=k.dataset.container.split("-").pop();try{await b.post(`/sites/${t}/containers/${v}/restart`),u.success(`${v} restarted`)}catch(h){k.style.color=f,u.error(h.message)}})})}catch{}},i.onerror=()=>{l&&(l.className="kp-status kp-status-error",l.textContent="Error")},i.onclose=()=>{l&&l.textContent==="Live"&&(l.className="kp-status kp-status-stopped",l.textContent="Disconnected")}}function r(){i&&i.readyState<WebSocket.CLOSING&&i.close(),i=null}e.querySelector("#stats-disk-refresh")?.addEventListener("click",()=>{Ds(e,t)}),o(),a.addEventListener("abort",()=>{r(),X?.destroy(),X=null},{once:!0})}async function Lt(e,t,s,a){let n=s===6;await yi(e,t,a),!a.aborted&&!n&&await Ds(e,t)}async function Ns(e,t,s){let a=await b.get("/sites")??[];if(s.aborted)return;e.innerHTML=`
        <div class="kp-view-header">
            <h1 class="kp-view-title kp-cursor" style="font-size:2rem;">Sites</h1>
            <button class="uk-button kp-btn-primary" id="sites-new-btn" uk-tooltip="Create a New Site">
                <span uk-icon="plus"></span> New
            </button>
        </div>

        <!-- bulk action bar \u2014 always visible -->
        <div id="sites-bulk-bar" class="kp-bulk-bar">
            <div class="kp-bulk-actions">
                <input class="uk-checkbox" type="checkbox" id="sites-select-all" uk-tooltip="Select All">
                <span id="sites-bulk-count" class="kp-bulk-count">0 selected</span>
                <!-- desktop: individual buttons (hidden on mobile) -->
                <button class="uk-button kp-btn-secondary kp-btn-sm uk-visible@s" id="bulk-start" uk-tooltip="Start the Pod(s)" disabled>
                    <span uk-icon="play"></span>
                </button>
                <button class="uk-button kp-btn-secondary kp-btn-sm uk-visible@s" id="bulk-stop" uk-tooltip="Stop the Pod(s)" disabled>
                    <span uk-icon="ban"></span>
                </button>
                <button class="uk-button kp-btn-secondary kp-btn-sm uk-visible@s" id="bulk-restart" uk-tooltip="Restart the Pod(s)" disabled>
                    <span uk-icon="refresh"></span>
                </button>
                <button class="uk-button kp-btn-secondary kp-btn-sm uk-visible@s" id="bulk-flush" uk-tooltip="Flush the Pod Cache(s)" disabled>
                    <span uk-icon="bolt"></span>
                </button>
                <!-- separator + dangerous bulk action -->
                <span class="uk-visible@s kp-vert-sep" aria-hidden="true"></span>
                <button class="uk-button kp-btn-danger kp-btn-recreate kp-btn-sm uk-visible@s" id="bulk-recreate" uk-tooltip="Recreate the Pod(s)" disabled>
                    <span uk-icon="cloud-download"></span>
                </button>
                <!-- mobile: actions dropdown (hidden on desktop), mirrors Manage dropdown -->
                <li id="kp-bulk-mobile-pill" class="uk-hidden@s" style="position:relative;list-style:none">
                    <a href="javascript:void(0);" class="kp-pill-dropdown-btn" id="kp-bulk-mobile-btn">
                        Actions <span uk-icon="icon: chevron-down; ratio: 0.8"></span>
                    </a>
                    <div class="kp-pill-dropdown" id="kp-bulk-mobile-dropdown" hidden>
                        <a href="#" id="bulk-mobile-start"><span uk-icon="icon: play; ratio: 0.85"></span> Start</a>
                        <a href="#" id="bulk-mobile-stop"><span uk-icon="icon: ban; ratio: 0.85"></span> Stop</a>
                        <a href="#" id="bulk-mobile-restart"><span uk-icon="icon: refresh; ratio: 0.85"></span> Restart</a>
                        <a href="#" id="bulk-mobile-flush"><span uk-icon="icon: bolt; ratio: 0.85"></span> Flush Caches</a>
                        <a href="#" id="bulk-mobile-recreate"><span uk-icon="icon: cloud-download; ratio: 0.85"></span> Recreate</a>
                    </div>
                </li>
            </div>

            <div class="kp-bulk-tools">
                <!-- line 1: sort + direction + reset -->
                <div class="kp-bulk-tools-row">
                    <div class="uk-inline kp-sites-sort">
                        <a class="uk-form-icon kp-sort-dir kp-sort-asc" href="javascript:void(0)" id="sites-sort-dir"
                           uk-icon="icon: arrow-down-arrow-up" uk-tooltip="Toggle Sort Direction" aria-label="Toggle Sort Direction"></a>
                        <select class="uk-select kp-select kp-input-sm" id="sites-sort" uk-tooltip="Sort">
                            <option value="name" selected>Name</option>
                            <option value="status">Status</option>
                            <option value="type">Type</option>
                            <option value="domain">Domain</option>
                        </select>
                    </div>
                    <button class="uk-button kp-btn-secondary kp-btn-icon kp-btn-sm" id="sites-reset" uk-tooltip="Reset Sort & Filters">
                        <span uk-icon="refresh"></span>
                    </button>
                </div>
                <!-- line 2: type + status filters + search -->
                <div class="kp-bulk-tools-row">
                    <select class="uk-select kp-select kp-input-sm kp-sites-filter" id="sites-type" uk-tooltip="Filter by Type">
                        <option value="" selected>All Types</option>
                        ${[...new Set(a.map(r=>r.SiteType))].sort((r,l)=>J(r).localeCompare(J(l))).map(r=>`<option value="${r}">${J(r)}</option>`).join("")}
                    </select>
                    <select class="uk-select kp-select kp-input-sm kp-sites-filter" id="sites-status" uk-tooltip="Filter by Status">
                        <option value="" selected>All Statuses</option>
                        <option value="1">Running</option>
                        <option value="2">Stopped</option>
                        <option value="3">Restarting</option>
                        <option value="4">Error</option>
                    </select>
                    <div class="uk-inline kp-sites-search">
                        <span class="uk-form-icon" uk-icon="icon: search"></span>
                        <input class="uk-input kp-input kp-input-sm"
                               id="sites-search" type="text" placeholder="Filter sites\u2026" autocomplete="off">
                    </div>
                </div>
            </div>
        </div>

        ${a.length===0?V("world","No sites yet \u2014 create one to get started"):`<div class="kp-list-grid" id="sites-grid">
                ${a.map(r=>$i(r,a)).join("")}
            </div>`}`,document.getElementById("sites-new-btn").addEventListener("click",()=>Ge()),Ei();let n=[...e.querySelectorAll('canvas[id^="site-traffic-"]')];if(!n.length||(await _e(),!window.Chart))return;let i=4,o=0;await Promise.allSettled(Array.from({length:Math.min(i,n.length)},async()=>{for(;o<n.length;){let r=n[o++];if(!r.isConnected)return;await Si(r)}}))}async function Si(e){let t=e.id.slice(13),s=await b.get(`/sites/${t}/stats/traffic`).catch(()=>null);!s?.hits_per_hour?.length||!e.isConnected||(window.Chart.getChart(e)?.destroy(),new window.Chart(e,{type:"bar",data:{labels:s.hits_per_hour.map(a=>new Date(a.hour).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})),datasets:[{label:"2xx",data:s.hits_per_hour.map(a=>a["2xx"]),backgroundColor:"rgba(39,174,96,0.75)",borderRadius:2},{label:"3xx",data:s.hits_per_hour.map(a=>a["3xx"]),backgroundColor:"rgba(43,142,255,0.75)",borderRadius:2},{label:"4xx",data:s.hits_per_hour.map(a=>a["4xx"]),backgroundColor:"rgba(255,171,0,0.75)",borderRadius:2},{label:"5xx",data:s.hits_per_hour.map(a=>a["5xx"]),backgroundColor:"rgba(235,59,90,0.75)",borderRadius:2}]},options:{responsive:!0,maintainAspectRatio:!1,animation:!1,plugins:{legend:{display:!1},tooltip:{mode:"index",intersect:!1}},scales:{x:{stacked:!0,display:!1},y:{stacked:!0,display:!1,beginAtZero:!0}}}}))}function $i(e,t=[]){let s=e.Domains?.[0]??null,a=e.SiteType===6,n=e.ParentID>0?t.find(i=>i.ID===e.ParentID)??null:null;return`
        <div class="kp-list-card" data-site-id="${e.ID}" data-status="${a?"":e.SiteStatus}"
             data-type="${e.SiteType}" data-domain="${s??""}">
            <!-- row checkbox + name -->
            <div class="kp-list-card-header">
                <input class="uk-checkbox kp-site-row-check" type="checkbox"
                       data-site-id="${e.ID}" data-site-type="${e.SiteType}" data-site-name="${e.Name}">
                <a class="kp-site-row-name" href="javascript:void(0)"
                   data-action="manage" data-id="${e.ID}">${e.Name}</a>
            </div>

            <!-- details -->
            <div class="kp-list-card-body">
                ${a?"":U("Status",ae(e.SiteStatus))}
                ${U("Type",`${J(e.SiteType)}${!a&&G(e)?" / "+G(e):""}`,"kp-muted kp-mono")}
                ${U("Port",`:${e.Port}`,"kp-muted kp-mono")}
                ${U("UID",e.HostUID??"\u2014","kp-muted kp-mono")}
                ${U("Domain",s?`<a href="http://${s}" target="_blank"
                          style="color:var(--kp-cyan)">${s}</a>`:'<span class="kp-muted">\u2014</span>')}
                ${n?U("Clone of",`<span uk-icon="icon: git-fork; ratio: 0.7"></span>
                          <a href="javascript:void(0)" data-action="manage" data-id="${n.ID}"
                             style="color:var(--kp-cyan)">${n.Name}</a>`,"kp-mono"):""}
            </div>

            <!-- site traffic \u2014 last 24 hours -->
            <div style="padding:0 16px 12px">
                <div style="position:relative;height:65px">
                    <canvas id="site-traffic-${e.ID}"></canvas>
                </div>
            </div>

            <!-- action buttons -->
            <div class="kp-list-card-actions">
                <button class="uk-button kp-btn-secondary kp-btn-sm"
                        data-action="manage" data-id="${e.ID}"
                        uk-tooltip="Manage">
                    <span uk-icon="icon: cog;"></span>
                </button>
                ${a?"":`
                ${e.SiteStatus===1?`<button class="uk-button kp-btn-secondary kp-btn-sm"
                               data-action="stop" data-id="${e.ID}"
                               uk-tooltip="Stop">
                           <span uk-icon="icon: ban;"></span>
                       </button>`:`<button class="uk-button kp-btn-secondary kp-btn-sm"
                               data-action="start" data-id="${e.ID}"
                               uk-tooltip="Start">
                           <span uk-icon="icon: play;"></span>
                       </button>`}
                <button class="uk-button kp-btn-secondary kp-btn-sm"
                        data-action="restart" data-id="${e.ID}"
                        uk-tooltip="Restart">
                    <span uk-icon="icon: refresh;"></span>
                </button>
                <button class="uk-button kp-btn-secondary kp-btn-sm"
                        data-action="flush" data-id="${e.ID}"
                        uk-tooltip="Flush Caches">
                    <span uk-icon="icon: bolt;"></span>
                </button>
                <button class="uk-button kp-btn-secondary kp-btn-sm"
                        data-action="fix-permissions" data-id="${e.ID}"
                        aria-label="Fix Permissions" uk-tooltip="Fix Permissions">
                    <span uk-icon="lock" aria-hidden="true"></span>
                </button>
                `}
                <span class="kp-list-card-spacer"></span>
                ${a?"":`
                <button class="uk-button kp-btn-ghost kp-btn-sm kp-btn-recreate"
                        data-action="recreate" data-id="${e.ID}" ${ie(e)?`disabled title="${ie(e)}"`:""}
                        uk-tooltip="Recreate Pod">
                    <span uk-icon="icon: cloud-download;"></span>
                </button>
                `}
                ${Hs(e)?`
                <button class="uk-button kp-btn-ghost kp-btn-sm kp-btn-recreate"
                        data-action="delete" data-id="${e.ID}"
                        uk-tooltip="Delete">
                    <span uk-icon="icon: trash;"></span>
                </button>
                `:""}
            </div>
        </div>`}function Hs(e){let t=window.KP?.user;return t?.role===99||t?.id!=null&&Number(t.id)===Number(e.UID)}function Us(e,t=[]){let s=e.Domains?.[0]??null,a=e.SiteType===6,n=e.ParentID>0?t.find(i=>i.ID===e.ParentID)??null:null;return`
        <div class="kp-site-card uk-margin" data-site-id="${e.ID}" data-status="${a?"":e.SiteStatus}" data-type="${e.SiteType}">
            <div class="kp-site-card-header">
                <div>
                    <h2 class="kp-view-title" data-action="manage" data-id="${e.ID}">${e.Name}</h2>
                    <div class="kp-site-meta">
                        <span class="kp-site-meta-item"><span uk-icon="icon: server; ratio: 0.75"></span> :${e.Port}</span>
                        <span class="kp-site-meta-item"><span uk-icon="icon: code; ratio: 0.75"></span> ${J(e.SiteType)}${!a&&G(e)?" / "+G(e):""}</span>
                        ${s?`<span class="kp-site-meta-item" style="width:100%"><a href="http://${s}" target="_blank" style="color:var(--kp-cyan)">${s}</a></span>`:""}
                    </div>
                    ${n?`<div class="kp-site-meta kp-muted uk-text-small uk-margin-small-top"><span uk-icon="icon: git-fork; ratio: 0.75"></span> <a href="javascript:void(0)" data-action="manage" data-id="${n.ID}" style="color:var(--kp-cyan)">${n.Name}</a></div>`:""}
                </div>
                ${a?"":ae(e.SiteStatus)}
            </div>
            <div class="kp-site-actions">
                <button class="uk-button kp-btn-secondary kp-btn-sm" data-action="manage" data-id="${e.ID}" uk-tooltip="Manage This Site"><span uk-icon="icon: cog;"></span></button>
                ${a?"":`
                ${e.SiteStatus===1?`<button class="uk-button kp-btn-secondary kp-btn-sm" data-action="stop" data-id="${e.ID}" uk-tooltip="Stop the Site"><span uk-icon="icon: ban;"></span></button>`:`<button class="uk-button kp-btn-secondary kp-btn-sm" data-action="start" data-id="${e.ID}" uk-tooltip="Start the Site"><span uk-icon="icon: play;"></span></button>`}
                <button class="uk-button kp-btn-secondary kp-btn-sm" data-action="restart" data-id="${e.ID}" uk-tooltip="Restart the Site"><span uk-icon="icon: refresh;"></span></button>
                <button class="uk-button kp-btn-secondary kp-btn-sm" data-action="flush" data-id="${e.ID}" title="Flush cache" uk-tooltip="Flush the Caches"><span uk-icon="icon: bolt;"></span></button>
                <div class="kp-site-actions-break"></div>
                <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="recreate" data-id="${e.ID}" ${ie(e)?`disabled title="${ie(e)}"`:""} uk-tooltip="Recreate the Pod"><span uk-icon="icon: cloud-download;"></span></button>
                `}
                ${Hs(e)?`<button class="uk-button kp-btn-ghost kp-btn-sm" data-action="delete" data-id="${e.ID}" title="Delete" uk-tooltip="Delete the Site"><span uk-icon="icon: trash;"></span></button>`:""}
            </div>
        </div>`}function Ei(){let e=document.getElementById("sites-bulk-bar"),t=document.getElementById("sites-bulk-count"),s=document.getElementById("sites-select-all"),a=document.getElementById("sites-search"),n=document.getElementById("sites-sort"),i=document.getElementById("sites-type"),o=document.getElementById("sites-status"),r=document.getElementById("sites-sort-dir"),l=document.getElementById("sites-reset"),c=1,d=document.getElementById("sites-grid");if(!e||!s||!d)return;let m=()=>[...document.querySelectorAll(".kp-site-row-check:checked")],p=()=>[...d.querySelectorAll(".kp-site-row-check")].filter(y=>y.closest(".kp-list-card").style.display!=="none"),k=()=>{let S=m().length;t.textContent=`${S} selected`,["bulk-start","bulk-stop","bulk-restart","bulk-flush","bulk-recreate"].forEach(q=>{let B=document.getElementById(q);B&&(B.disabled=S===0)});let $=document.getElementById("kp-bulk-mobile-btn");$&&($.disabled=S===0);let L=p();s.indeterminate=S>0&&S<L.length,s.checked=L.length>0&&S===L.length},f=(y,S)=>S==="name"?y.querySelector(".kp-site-row-name")?.textContent.trim().toLowerCase()??"":S==="status"&&y.dataset.type==="6"?"1":(y.dataset[S]??"").toLowerCase(),v=()=>{let y=a.value.trim().toLowerCase(),S=i?.value??"",$=o?.value??"";d.querySelectorAll(".kp-list-card").forEach(L=>{let q=(!y||f(L,"name").includes(y)||f(L,"domain").includes(y))&&(!S||f(L,"type")===S)&&(!$||f(L,"status")===$);L.style.display=q?"":"none",q||(L.querySelector(".kp-site-row-check").checked=!1)}),k()},h=()=>{let y=n?.value??"name",S=[...d.querySelectorAll(".kp-list-card")];S.sort(($,L)=>c*f($,y).localeCompare(f(L,y),void 0,{numeric:!0})||f($,"name").localeCompare(f(L,"name"))),S.forEach($=>d.appendChild($))},w=y=>{c=y,r?.classList.toggle("kp-sort-asc",y===1),r?.classList.toggle("kp-sort-desc",y===-1)};s.addEventListener("change",()=>{p().forEach(y=>{y.checked=s.checked}),k()}),d.addEventListener("change",y=>{y.target.classList.contains("kp-site-row-check")&&k()}),a?.addEventListener("input",v),n?.addEventListener("change",h),i?.addEventListener("change",v),o?.addEventListener("change",v),r?.addEventListener("click",y=>{y.preventDefault(),w(-c),h()}),l?.addEventListener("click",()=>{a.value="",i&&(i.value=""),o&&(o.value=""),n&&(n.value="name"),w(1),v(),h()}),["bulk-start","bulk-stop","bulk-restart","bulk-flush","bulk-recreate"].forEach(y=>{let S=y.replace("bulk-","");document.getElementById(y)?.addEventListener("click",()=>{let $=m().filter(B=>B.dataset.siteType!=="6"),L=$.map(B=>B.dataset.siteId),q=$.map(B=>B.dataset.siteName);document.dispatchEvent(new CustomEvent("kp:bulk-action",{detail:{action:S,ids:L,names:q}}))})});let x=document.getElementById("kp-bulk-mobile-pill"),E=document.getElementById("kp-bulk-mobile-dropdown");document.getElementById("kp-bulk-mobile-btn")?.addEventListener("click",y=>{y.stopPropagation(),E.hidden=!E.hidden}),document.addEventListener("click",y=>{E&&!x?.contains(y.target)&&(E.hidden=!0)},{capture:!0}),["start","stop","restart","flush","recreate"].forEach(y=>{document.getElementById(`bulk-mobile-${y}`)?.addEventListener("click",S=>{S.preventDefault(),E.hidden=!0;let $=m().filter(B=>B.dataset.siteType!=="6"),L=$.map(B=>B.dataset.siteId),q=$.map(B=>B.dataset.siteName);document.dispatchEvent(new CustomEvent("kp:bulk-action",{detail:{action:y,ids:L,names:q}}))})}),h(),k()}var Y=null,ke=null;function js(){let e=ke;ke=null,e&&(e.readyState===WebSocket.CONNECTING||e.readyState===WebSocket.OPEN)&&e.close(),Y?.destroy(),Y=null}function Li(){let e=(a,n)=>n>0?`${(a/n*100).toFixed(1)}%`:"\u2014",t=location.protocol==="https:"?"wss":"ws",s=new WebSocket(`${t}://${location.host}/api/stats/host`);ke=s,s.onmessage=a=>{if(ke!==s)return;let n=document.getElementById("dash-host-cpu");if(!n){s.close();return}let i;try{i=JSON.parse(a.data)}catch{return}n.textContent=`${(i.cpu_percent??0).toFixed(1)}%`,document.getElementById("dash-host-mem").textContent=e(i.mem_used,i.mem_total),document.getElementById("dash-host-mem-sub").textContent=`${D(i.mem_used??0)} / ${D(i.mem_total??0)}`,document.getElementById("dash-host-disk").textContent=e(i.disk_used,i.disk_total),document.getElementById("dash-host-disk-sub").textContent=`${D(i.disk_used??0)} / ${D(i.disk_total??0)}`,document.getElementById("dash-host-procs").textContent=(i.procs_running??0).toLocaleString(),document.getElementById("dash-host-procs-sub").textContent=`of ${(i.procs_total??0).toLocaleString()} threads`},s.onclose=()=>{ke===s&&(ke=null)}}async function Fs(e,t){if(Y&&(Y.destroy(),Y=null),!e?.hits_per_hour?.length)return;let s=document.getElementById("dash-traffic-chart");await _e(),!(!s?.isConnected||!window.Chart)&&(Y=new window.Chart(s,{type:"bar",data:{labels:e.hits_per_hour.map(a=>new Date(a.hour).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})),datasets:[{label:"2xx",data:e.hits_per_hour.map(a=>a["2xx"]),backgroundColor:"rgba(39,174,96,0.75)",borderColor:"rgba(39,174,96,1)",borderWidth:1,borderRadius:3},{label:"3xx",data:e.hits_per_hour.map(a=>a["3xx"]),backgroundColor:"rgba(43,142,255,0.75)",borderColor:"rgba(43,142,255,1)",borderWidth:1,borderRadius:3},{label:"4xx",data:e.hits_per_hour.map(a=>a["4xx"]),backgroundColor:"rgba(255,171,0,0.75)",borderColor:"rgba(255,171,0,1)",borderWidth:1,borderRadius:3},{label:"5xx",data:e.hits_per_hour.map(a=>a["5xx"]),backgroundColor:"rgba(235,59,90,0.75)",borderColor:"rgba(235,59,90,1)",borderWidth:1,borderRadius:3}]},options:{responsive:!0,maintainAspectRatio:!1,onClick:(a,n)=>{if(!n||!n.length)return;let i=n[0].datasetIndex,o=Y.data.datasets[i].label;if(o!=="4xx"&&o!=="5xx")return;let r=e.hits_per_hour[n[0].index]?.hour;r&&$t(`/stats/drilldown?scope=${t}`,r,o,!0)},onHover:(a,n)=>{if(!n||!n.length){a.native.target.style.cursor="default";return}let i=Y.data.datasets[n[0].datasetIndex].label;a.native.target.style.cursor=i==="4xx"||i==="5xx"?"pointer":"default"},plugins:{legend:{display:!0,labels:{color:"#6b8cae",font:{size:11}},onHover:a=>{a.native.target.style.cursor="pointer"},onLeave:a=>{a.native.target.style.cursor="default"}},tooltip:{mode:"index",backgroundColor:"#0c1530",borderColor:"#1a2a4a",borderWidth:1,titleColor:"#dde8f5",bodyColor:"#6b8cae"}},scales:{x:{stacked:!0,ticks:{color:"#6b8cae",font:{size:10},maxRotation:45},grid:{color:"rgba(26,42,74,0.6)"}},y:{stacked:!0,ticks:{color:"#6b8cae",font:{size:10}},grid:{color:"rgba(26,42,74,0.6)"},beginAtZero:!0}}}}))}async function Ws(e,t,s){let[a,n,i]=await Promise.all([b.get("/sites").catch(()=>[]),b.get("/stats/traffic").catch(()=>null),window.KP?.user?.role===99?b.get("/nodes").catch(()=>[]):[]]);if(s.aborted)return;let o=a.filter(p=>p.SiteType!==6&&p.SiteStatus===1).length,r=a.filter(p=>p.SiteType===6).length,l=a.filter(p=>p.SiteType!==6&&p.SiteStatus===4).length,c=window.KP?.user?.role===99,d=i.filter(p=>p.status===2);if(e.innerHTML=`

        <!-- global counts -->
        <div class="kp-view-header">
            <h1 class="kp-view-title kp-cursor" style="font-size:2rem;">Dashboard</h1>
        </div>
        <div class="uk-grid-small uk-child-width-1-2 uk-child-width-1-4@m uk-margin-medium-bottom" uk-grid>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value">${a.length}</div>
                            <div class="kp-stat-label">Total Sites</div>
                        </div>
                        <span class="kp-stat-icon" uk-icon="icon: world; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value" style="color:var(--kp-success)">${o}</div>
                            <div class="kp-stat-label">Running</div>
                        </div>
                        <span style="color:var(--kp-success)" uk-icon="icon: check; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value" style="color:var(--kp-cyan)">${r}</div>
                            <div class="kp-stat-label">Proxies</div>
                        </div>
                        <span style="color:var(--kp-cyan)" uk-icon="icon: link; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value" style="color:var(--kp-danger)">${l}</div>
                            <div class="kp-stat-label">Errors</div>
                        </div>
                        <span style="color:var(--kp-danger)" uk-icon="icon: warning; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
        </div>

        <!-- live host usage \u2014 admin only -->
        ${c?`
        <div class="uk-grid-small uk-child-width-1-2 uk-child-width-1-4@m uk-margin-medium-bottom" uk-grid>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value" id="dash-host-cpu">\u2014</div>
                            <div class="kp-stat-label">Host CPU</div>
                            <div class="kp-muted uk-text-small kp-mono">&nbsp;</div>
                        </div>
                        <span class="kp-stat-icon" uk-icon="icon: bolt; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value" id="dash-host-mem">\u2014</div>
                            <div class="kp-stat-label">Host Memory</div>
                            <div class="kp-muted uk-text-small kp-mono" id="dash-host-mem-sub">&nbsp;</div>
                        </div>
                        <span class="kp-stat-icon" uk-icon="icon: server; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value" id="dash-host-disk">\u2014</div>
                            <div class="kp-stat-label">Host Disk</div>
                            <div class="kp-muted uk-text-small kp-mono" id="dash-host-disk-sub">&nbsp;</div>
                        </div>
                        <span class="kp-stat-icon" uk-icon="icon: database; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value" id="dash-host-procs">\u2014</div>
                            <div class="kp-stat-label">Running Processes</div>
                            <div class="kp-muted uk-text-small kp-mono" id="dash-host-procs-sub">&nbsp;</div>
                        </div>
                        <span class="kp-stat-icon" uk-icon="icon: list; ratio: 1.75"></span>
                    </div>
                </div>
            </div>
        </div>
        `:""}
        
        <!-- paired nodes \u2014 admin only -->
        ${d.length?`
        <div class="uk-flex uk-flex-wrap uk-margin-medium-bottom" id="dash-nodes" style="gap:8px">
            ${d.map(p=>`
            <button class="uk-button kp-btn-primary kp-btn-sm" data-action="dash-node-open" data-nid="${p.id}" uk-tooltip="Open the Node">
                <span uk-icon="icon: sign-in;"></span> ${g(p.name)}
            </button>`).join("")}
        </div>
        `:""}

        <!-- global traffic -->
        <div class="kp-view-header uk-margin-top">
            <h2 class="kp-view-title" style="font-size:1.25rem">Traffic
                <span class="kp-muted uk-text-small" style="font-weight:400"> \u2014 last 24 hours</span>
            </h2>
            ${c?`
            <div id="dash-traffic-scope" class="uk-flex" style="gap:6px">
                ${[["all","All"],["sites","Sites"],["panel","Panel"]].map(([p,k])=>`
                <button class="uk-button ${p==="all"?"kp-btn-primary":"kp-btn-ghost"} kp-btn-sm"
                    data-action="dash-scope" data-scope="${p}">${k}</button>`).join("")}
            </div>
            `:""}
        </div>
        <div class="kp-card uk-padding-small uk-margin-medium-bottom">
            <div class="uk-grid-small uk-child-width-1-2 uk-child-width-1-4@m uk-margin-small-bottom" uk-grid>
                <div><div class="kp-stat-card" style="padding:16px">
                    <div class="kp-stat-value" id="dash-traffic-2xx" style="font-size:1.6rem;color:var(--kp-success)">
                        ${(n?.status_codes?.["2xx"]??0).toLocaleString()}
                    </div>
                    <div class="kp-stat-label" style="color:var(--kp-success)">2xx Success</div>
                </div></div>
                <div><div class="kp-stat-card" style="padding:16px">
                    <div class="kp-stat-value" id="dash-traffic-3xx" style="font-size:1.6rem;color:var(--kp-cyan)">
                        ${(n?.status_codes?.["3xx"]??0).toLocaleString()}
                    </div>
                    <div class="kp-stat-label" style="color:var(--kp-cyan)">3xx Redirect</div>
                </div></div>
                <div><div class="kp-stat-card" style="padding:16px">
                    <div class="kp-stat-value" id="dash-traffic-4xx" style="font-size:1.6rem;color:var(--kp-warning)">
                        ${(n?.status_codes?.["4xx"]??0).toLocaleString()}
                    </div>
                    <div class="kp-stat-label" style="color:var(--kp-warning)">4xx Client Err</div>
                </div></div>
                <div><div class="kp-stat-card" style="padding:16px">
                    <div class="kp-stat-value" id="dash-traffic-5xx" style="font-size:1.6rem;color:var(--kp-danger)">
                        ${(n?.status_codes?.["5xx"]??0).toLocaleString()}
                    </div>
                    <div class="kp-stat-label" style="color:var(--kp-danger)">5xx Server Err</div>
                </div></div>
            </div>
            <div class="uk-margin-small-bottom" style="color:var(--kp-text-dim);font-size:0.85rem">
                Total Bandwidth:
                <span id="dash-traffic-bw" style="color:var(--kp-cyan);font-family:'JetBrains Mono',monospace">
                    ${D(n?.total_bandwidth??0)}
                </span>
            </div>
            <div style="position:relative;height:180px">
                <canvas id="dash-traffic-chart"></canvas>
            </div>
        </div>

        <!-- drilldown modal \u2014 populated on 4xx/5xx bar click -->
        <div id="stats-drilldown-modal" uk-modal>
            <div class="uk-modal-dialog uk-modal-body" style="min-width:min(96vw,900px)">
                <button class="uk-modal-close-default" type="button" uk-close></button>
                <h3 class="kp-view-title uk-margin-small-bottom" id="stats-drilldown-title">Request Detail</h3>
                <div id="stats-drilldown-body">
                    <div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>
                </div>
            </div>
        </div>

        <!-- global pod aggregate + top sites -->
        <div class="uk-grid-small uk-child-width-1-1 uk-child-width-1-2@m uk-margin-medium-bottom" uk-grid>
            <div>

                <!-- recent sites -->
                <div class="kp-view-header">
                    <h2 class="kp-view-title" style="font-size:1.25rem">Recent Sites</h2>
                </div>
                <div class="">
                    ${a.length===0?V("world","No sites yet"):a.slice(-3).reverse().map(p=>Us(p,a)).join("")}
                </div>

            </div>
            <div>

                <!-- top traffic sites -->
                <div class="kp-view-header">
                    <h2 class="kp-view-title" style="font-size:1.25rem">Top Sites by Traffic</h2>
                </div>
                <div class="kp-table-wrap">
                    <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
                        <thead><tr>
                            <th style="color:var(--kp-text-dim);font-size:0.75rem">Host</th>
                            <th style="color:var(--kp-text-dim);font-size:0.75rem;text-align:right">Hits</th>
                        </tr></thead>
                        <tbody>
                            ${(n?.top_sites??[]).length===0?'<tr><td colspan="2" class="kp-muted uk-text-small">No traffic data</td></tr>':(n?.top_sites??[]).map(p=>`
                                    <tr>
                                        <td class="kp-mono" style="font-size:0.8rem">${g(p.name)}</td>
                                        <td style="text-align:right;color:var(--kp-cyan);
                                            font-family:'JetBrains Mono',monospace;font-size:0.8rem">
                                            ${p.count.toLocaleString()}
                                        </td>
                                    </tr>`).join("")}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
        `,c&&Li(),document.getElementById("dash-nodes")?.addEventListener("click",async p=>{let k=p.target.closest('[data-action="dash-node-open"]');if(k)try{let f=await b.post(`/nodes/${k.dataset.nid}/sso`);me(f.link)}catch(f){u.error(f.message)}}),await Fs(n,"all"),s.aborted)return;let m=0;e.querySelector("#dash-traffic-scope")?.addEventListener("click",async p=>{let k=p.target.closest('[data-action="dash-scope"]');if(!k||k.classList.contains("kp-btn-primary"))return;let f=k.dataset.scope,v=++m,h;try{h=await b.get(`/stats/traffic?scope=${f}`)}catch(w){!s.aborted&&v===m&&u.error(w.message);return}if(!(s.aborted||v!==m||!h)){k.parentElement.querySelectorAll('[data-action="dash-scope"]').forEach(w=>{w.classList.toggle("kp-btn-primary",w===k),w.classList.toggle("kp-btn-ghost",w!==k)});for(let w of["2xx","3xx","4xx","5xx"])document.getElementById(`dash-traffic-${w}`).textContent=(h?.status_codes?.[w]??0).toLocaleString();document.getElementById("dash-traffic-bw").textContent=D(h?.total_bandwidth??0),await Fs(h,f)}}),document.getElementById("dash-new-site")?.addEventListener("click",()=>Ge())}var Q="/disaster-recovery";function Ti(e){return e.s3_configured?e.disabled?["Automatic disaster recovery is disabled.","#disaster-recovery","Disaster Recovery"]:e.key_enrolled?e.result==="failed"?["The latest disaster recovery run failed.","#disaster-recovery","View details"]:e.result==="warning"?["The latest recovery point was published with warnings.","#disaster-recovery","View details"]:!e.last_verified||e.last_verified.startsWith("0001")?["A verified recovery point is missing.","#disaster-recovery","Disaster Recovery"]:null:["Recovery key enrollment required","#disaster-recovery","Enroll recovery key"]:["Configure S3 to enable disaster recovery.","#settings/backups","Backup settings"]}function Os(e){let t=document.getElementById("kp-dr-warning");if(!t)return;let s=Ti(e);if(t.hidden=!s,s){let[a,n,i]=s;t.querySelector("strong").textContent=a;let o=t.querySelector(".kp-update-banner-row a");o.href=n,o.textContent=i}}async function Ct(){try{let e=await b.get(Q);e&&Os(e)}catch{}}async function _t(e,t,s){if(window.KP?.user?.role!==99)return;let a=await b.get(Q);if(!a||window.location.hash!=="#disaster-recovery")return;Os(a);let n=a.last_verified&&!a.last_verified.startsWith("0001")?new Date(a.last_verified).toLocaleString():"None",i={running:"Running",failed:"Failed",succeeded:"Succeeded",warning:"Published with warnings"};if(s?.aborted)return;e.innerHTML=`
        <section class="kp-card uk-padding-small" data-dr-panel>
            <h3 class="kp-view-title">Disaster Recovery</h3>
            <dl class="uk-description-list kp-dr-status">
                <div><dt>S3 configuration</dt><dd>${a.s3_configured?"Configured":"Required"}</dd></div>
                <div><dt>Recovery key enrollment</dt><dd>${a.key_enrolled?"Enrolled":"Required"}</dd></div>
                <div><dt>Latest run</dt><dd data-dr-result>${i[a.result]??"Pending"}</dd></div>
                <div><dt>Last verified recovery point</dt><dd>${g(n)}</dd></div>
            </dl>
            ${a.error?`<div class="${a.result==="warning"?"uk-alert-warning":"uk-alert-danger"} uk-padding-small" role="alert"><div class="uk-text-break">${g(a.error)}</div></div>`:""}
            ${a.s3_configured&&!a.key_enrolled?`
                    <form class="uk-form-stacked uk-margin-small-bottom" id="kp-dr-enroll">
                        <label class="kp-label" for="kp-dr-passphrase">Recovery passphrase</label>
                        <input class="uk-input kp-input" type="password" id="kp-dr-passphrase"
                            name="passphrase" autocomplete="new-password" required>
                        <label class="kp-label uk-margin-small-top" for="kp-dr-confirmation">Confirm recovery passphrase</label>
                        <input class="uk-input kp-input" type="password" id="kp-dr-confirmation"
                            name="confirmation" autocomplete="new-password" required>
                        <p>Use at least 8 characters and save the passphrase outside PodNest and S3. You\u2019ll need it to recover this server.</p>
                        <button type="submit" class="kp-btn-primary">Enroll recovery key</button>
                    </form>`:""}
            <form class="uk-form-stacked uk-margin-small-top" id="kp-dr-form">
                <label class="uk-display-block uk-margin-small-bottom">
                    <input type="checkbox" class="uk-checkbox" name="automatic" ${a.disabled?"":"checked"}>
                    Enable automatic disaster recovery
                </label>
                <label class="kp-label" for="kp-dr-schedule">Five-field cron schedule</label>
                <input id="kp-dr-schedule" class="uk-input kp-input" name="schedule" maxlength="128" required
                    value="${g(a.schedule)}">
                <div class="uk-margin-small-top">
                    <button type="submit" class="kp-btn-primary">Save schedule</button>
                    <button type="button" class="kp-btn-secondary" id="kp-dr-run"
                        ${a.result==="running"||!a.s3_configured||!a.key_enrolled?"disabled":""}>
                        Run Disaster Recovery
                    </button>
                    <button type="button" class="kp-btn-secondary" id="kp-dr-refresh">Refresh</button>
                </div>
            </form>
            <div class="uk-margin-top" data-dr-progress hidden>
                <p id="kp-dr-progress-label" role="status"></p>
                <progress class="uk-progress" aria-labelledby="kp-dr-progress-label"></progress>
            </div>
            <div class="uk-margin-top" data-dr-site-results hidden>
                <h4 class="kp-view-title">Site backup results</h4>
                <ul class="uk-list uk-list-divider"></ul>
                <p class="kp-muted" data-dr-archive-error hidden>Site downloads are temporarily unavailable.</p>
            </div>
            <div class="uk-margin-top" id="kp-dr-restore" hidden>
                <h4 class="kp-view-title">Site restoration</h4>
                <button type="button" class="kp-btn-secondary" id="kp-dr-retry-all">Retry Failed Sites</button>
                <ul class="uk-list uk-list-divider" id="kp-dr-restore-sites"></ul>
            </div>
            ${n!=="None"?`
                <div class="uk-margin-top" id="kp-dr-archives">
                    <h4 class="kp-view-title">Recovery archives</h4>
                    <a class="kp-btn-secondary kp-btn-sm" href="/api/disaster-recovery/download">Download application archive</a>
                </div>`:""}
        </section>`;let o=e.querySelector("[data-dr-panel]");a.result!=="running"&&Ci(o,a,n!=="None");let r=()=>{o.isConnected&&_t(e,t,s).catch(c=>u.error(c.message))};o.querySelector("#kp-dr-refresh").addEventListener("click",r),o.querySelector("#kp-dr-enroll")?.addEventListener("submit",async c=>{c.preventDefault();let d=c.currentTarget,m=d.elements.passphrase.value;if(m!==d.elements.confirmation.value){u.error("Recovery passphrases do not match");return}let p=d.querySelector("button");p.disabled=!0,d.reset();try{await b.post(Q+"/enroll",{passphrase:m}),u.success("Recovery key enrolled"),r()}catch(k){u.error(k.message)}finally{p.disabled=!1}}),o.querySelector("#kp-dr-form").addEventListener("submit",async c=>{c.preventDefault();let d=new FormData(c.currentTarget);try{await b.put(Q,{disabled:!d.has("automatic"),schedule:d.get("schedule")}),u.success("Disaster recovery schedule saved"),r()}catch(m){u.error(m.message)}}),Tt(o);let l=o.querySelector("#kp-dr-run");l.addEventListener("click",async()=>{l.disabled=!0;try{await b.post(Q+"/run"),u.success("Disaster recovery queued")}catch(c){u.error(c.message),l.disabled=!1}}),_i(o,a,r)}async function Ci(e,t,s){let a=e.querySelector("[data-dr-site-results]"),n=a.querySelector("ul"),i=new Map;function o(l,c){let d=document.createElement("li");d.className="kp-dr-site-result";let m=document.createElement("div"),p=document.createElement("strong");p.textContent=l.name;let k=document.createElement("div");return k.textContent=c,m.append(p,k),d.append(m),n.append(d),i.set(String(l.id),d),a.hidden=!1,d}for(let l of t.site_backups??[])o(l,l.error?`${l.state} \u2014 ${l.error}`:l.state);if(!s)return;let r=()=>e.isConnected&&e.querySelector("[data-dr-progress]").hidden;try{let l=await b.get(Q+"/archives");if(!r())return;for(let c of l??[]){let d=i.get(String(c.id))??o(c,"Last verified recovery point"),m=document.createElement("a");m.className="kp-btn-secondary kp-btn-sm",m.href="/api/disaster-recovery/download/"+encodeURIComponent(c.id),m.textContent="Download",m.setAttribute("aria-label",`Download the last verified archive for ${c.name}`),d.append(m)}}catch{if(!r())return;a.hidden=!1,a.querySelector("[data-dr-archive-error]").hidden=!1}}async function Tt(e){if(!e.isConnected)return;let t=Q+"/restore",s=e.querySelector("#kp-dr-restore"),a=e.querySelector("#kp-dr-restore-sites"),n=e.querySelector("#kp-dr-retry-all"),i=async o=>{try{await b.post(t,{retry:!0,site:o}),u.success("Site recovery queued"),await Tt(e)}catch(r){u.error(r.message)}};try{let o=await b.get(t);if(!e.isConnected||!o||!o.sites.length)return;s.hidden=!1,n.disabled=o.busy||!o.sites.some(r=>["failed","running"].includes(r.state)),n.onclick=()=>i(""),a.replaceChildren(...o.sites.map(r=>{let l=document.createElement("li"),c=document.createElement("span");if(c.textContent=r.name+" \u2014 "+r.state+(r.error?": "+r.error:""),l.append(c),["failed","running"].includes(r.state)){let d=document.createElement("button");d.type="button",d.className="kp-btn-secondary kp-btn-sm uk-margin-small-left",d.textContent="Retry",d.disabled=o.busy,d.onclick=()=>i(r.name),l.append(d)}return l})),o.busy&&setTimeout(()=>Tt(e),3e3)}catch(o){e.isConnected&&u.error(o.message)}}function _i(e,t,s){let a=e.querySelector("[data-dr-progress]"),n=a.querySelector("progress"),i=a.querySelector("p"),o=e.querySelector("#kp-dr-run"),r=e.querySelector("[data-dr-result]"),l=t,c;function d(k){if(a.hidden=k.result!=="running",a.hidden)return;o.disabled=!0,e.querySelector("[data-dr-site-results]").hidden=!0,r.textContent="In progress";let f=k.site_backups??[],v=f.find(w=>w.state==="running"),h=f.filter(w=>w.state!=="running").length;h>0&&h<k.site_total?(n.max=k.site_total,n.value=h):n.removeAttribute("value"),i.textContent=v?`Backing up ${v.name} \xB7 ${k.site_total?`${h} of ${k.site_total} sites processed`:"In progress"}`:k.site_total&&h===k.site_total?"Verifying the recovery point":"Preparing disaster recovery"}let m=new MutationObserver(()=>{e.isConnected||(m.disconnect(),c?.close())});m.observe(e.parentNode,{childList:!0});function p(){if(!e.isConnected)return;let k=location.protocol==="https:"?"wss:":"ws:";c=new WebSocket(`${k}//${location.host}/api${Q}/progress`),c.addEventListener("message",f=>{if(!e.isConnected)return;let v=JSON.parse(f.data);if(v.result!=="running"&&(v.result!==l.result||v.started!==l.started)){l=v,s();return}d(v),l=v}),c.addEventListener("close",()=>{e.isConnected&&(l.result==="running"&&(i.textContent="Reconnecting to backup progress\u2026"),setTimeout(p,2e3))})}d(t),p()}var Qe={filesystem:"WordPress files",database:"Database",access_logs:"Access and WAF logs",clamav:"ClamAV and LMD signatures",ai:"Send flagged content for AI analysis"},Pt={exclude_paths:["Excluded paths","One relative path pattern per line"],exclude_tables:["Excluded tables","One table name per line, including its WordPress prefix"],seo_spam_terms:["Additional SEO spam terms","One term per line"]},qi={clean:"Clean",review:"Needs review",compromised:"Compromised"},Pi={open:"Open",reviewed:"Reviewed",dismissed:"Dismissed"},Ii={file:"Quarantine File",core_file:"Restore Core File",transient:"Remove Cached Option"},Mi={queued:"Waiting for backup",running:"Applying repair",succeeded:"Completed",failed:"Failed",uncertain:"Needs verification"};function Ks(){return`
        <form id="sec-deep-settings" class="kp-card uk-padding-small uk-margin-small-bottom uk-form-stacked">
            <h3 class="kp-view-title uk-margin-small-bottom">Deep Scan Settings</h3>
            <p class="kp-muted uk-text-small uk-margin-small-bottom">
                Deep scans run on demand. The database and logs are copied for the scan. WordPress files are read live.
            </p>
            <fieldset class="uk-fieldset" disabled>
                <div class="uk-grid-small uk-child-width-1-3@m" uk-grid>
                    ${Object.entries(Qe).filter(([e])=>e!=="ai").map(([e,t])=>`
                        <div><label class="kp-label"><input class="uk-checkbox" type="checkbox" name="${e}"> ${t}</label></div>
                    `).join("")}
                </div>
                <div class="uk-margin-small">
                    <label class="kp-label"><input class="uk-checkbox" type="checkbox" name="ai"> ${Qe.ai}</label>
                    <p class="kp-muted uk-text-small uk-margin-small-top">
                        Flagged code, database excerpts, and site context can be sent to the configured AI provider.
                        Flagged content may contain sensitive data.
                    </p>
                </div>
                <div class="uk-grid-small uk-child-width-1-3@m" uk-grid>
                    ${Object.entries(Pt).map(([e,[t,s]])=>`
                        <div>
                            <label class="kp-label" for="sec-deep-${e}">${t}</label>
                            <textarea id="sec-deep-${e}" class="uk-textarea kp-textarea" rows="3" name="${e}" placeholder="${s}"></textarea>
                        </div>
                    `).join("")}
                </div>
                <div class="uk-flex uk-flex-right uk-margin-small-top">
                    <button class="uk-button kp-btn-primary kp-btn-sm" type="submit"><span uk-icon="check"></span> Save Settings</button>
                </div>
            </fieldset>
        </form>`}function Vs(){return`
        <div>
            <div class="kp-card uk-padding-small">
                <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                    <h3 class="kp-view-title">Deep Scans</h3>
                    <button id="sec-deep-scan" class="uk-button kp-btn-primary kp-btn-sm" type="button" disabled>
                        <span uk-icon="search"></span> Scan Now
                    </button>
                </div>
                <div id="sec-deep-list"><div uk-spinner="ratio: 0.6"></div></div>
            </div>
        </div>`}function Js(e,t){return e.error?`<p class="kp-muted uk-text-small">${g(e.error)}</p>`:e.scans.length?`<div class="uk-overflow-auto">
        <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
            <thead><tr><th>Started</th><th>Status</th><th>Findings</th><th>Report</th></tr></thead>
            <tbody>${e.scans.map(a=>{let n=qi[a.finding_status]||"",[i,o]=a.status===1?["restarting","Queued or running"]:a.execution_status==="incomplete"?["error","Incomplete"]:a.status===4?["stopped","Failed"]:a.execution_status==="limited"?["restarting","Limited coverage"]:n?[a.finding_status==="clean"?"running":"error",n]:["stopped","Unknown"],r=e.can_view_reports&&a.has_report,l=Number(a.id),c=`/api/sites/${t}/malware/deep/scans/${l}`;return`<tr>
            <td>${new Date(a.started).toLocaleString()}</td>
            <td>
                <span class="kp-status kp-status-${i}">${o}</span>
                ${n&&n!==o?`<div class="kp-muted uk-text-small">${n}</div>`:""}
                ${a.error?`<div class="kp-muted uk-text-small">${g(a.error)}</div>`:""}
            </td>
            <td>${a.has_report?Number(a.infected):"\u2014"}</td>
            <td>${r?`
                <button type="button" class="uk-button kp-btn-ghost kp-btn-sm sec-deep-report" data-id="${l}" aria-label="View report" uk-tooltip="View report"><span uk-icon="file-text"></span></button>
                <a class="uk-button kp-btn-ghost kp-btn-sm" href="${c}/download" download aria-label="Download JSON report" uk-tooltip="Download JSON report"><span uk-icon="download"></span></a>
            `:""}
            ${e.can_view_reports&&a.status!==1?`
                <button type="button" class="uk-button kp-btn-danger kp-btn-sm sec-deep-delete" data-id="${l}" aria-label="Delete deep scan" uk-tooltip="Delete deep scan"><span uk-icon="trash"></span></button>
            `:""}</td>
        </tr>`}).join("")}</tbody>
        </table>
    </div>`:'<p class="kp-muted uk-text-small uk-margin-remove">No deep scans yet.</p>'}async function Gs(e){let t=e.querySelector("#sec-deep-settings");if(t)try{let s=await b.get(`/sites/${e.dataset.siteId}/malware/deep/settings`);if(!t.isConnected||!s)return;for(let a of Object.keys(Qe))t.elements[a].checked=s[a];for(let a of Object.keys(Pt))t.elements[a].value=s[a].join(`
`);t.querySelector("fieldset").disabled=!1}catch(s){t.isConnected&&u.error(s.message)}}function Xs(e,t,s){let a=e.querySelector("#sec-deep-settings");a&&(a.addEventListener("input",()=>{a.dataset.dirty="true",e.querySelector("#sec-deep-scan").disabled=!0}),a.addEventListener("submit",async n=>{n.preventDefault();let i={};for(let r of Object.keys(Qe))i[r]=a.elements[r].checked;for(let r of Object.keys(Pt))i[r]=a.elements[r].value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);let o=a.querySelector("fieldset");o.disabled=!0;try{if(await b.put(`/sites/${e.dataset.siteId}/malware/deep/settings`,i),!a.isConnected)return;delete a.dataset.dirty,u.success("Deep scan settings saved")}catch(r){a.isConnected&&u.error(r.message)}finally{o.disabled=!1,a.isConnected&&t()}}),e.querySelector("#sec-deep-list").addEventListener("click",async n=>{let i=n.target.closest(".sec-deep-report");if(i){Ai(e,Number(i.dataset.id),t,s);return}let o=n.target.closest(".sec-deep-delete");if(!o)return;let r=Number(o.dataset.id);if(!(!await _("Delete Deep Scan","This permanently deletes the scan, its findings, and their review and repair history. Site backups remain available.")||!e.isConnected)){o.disabled=!0;try{await b.delete(`/sites/${e.dataset.siteId}/malware/deep/scans/${r}`),e.isConnected&&u.success("Deep scan deleted")}catch(c){e.isConnected&&u.error(c.message)}finally{o.disabled=!1,e.isConnected&&t()}}}))}function Ai(e,t,s,a){let n=`/sites/${e.dataset.siteId}/malware/deep/scans/${t}`,i=document.createElement("div");i.setAttribute("uk-modal",""),i.innerHTML=`<div class="uk-modal-dialog kp-modal uk-modal-body" style="width:min(960px,100%)">
        <button type="button" class="uk-modal-close-default" uk-close></button>
        <h3 class="kp-view-title">Deep Scan Report</h3>
        <div data-deep-report><div uk-spinner="ratio: 0.6"></div></div>
    </div>`,document.body.append(i);let o=UIkit.modal(i),r=()=>o.hide();i.addEventListener("hidden",()=>{a?.removeEventListener("abort",r),i.remove()},{once:!0}),a?.addEventListener("abort",r,{once:!0}),o.show();let l=i.querySelector("[data-deep-report]");Promise.all([b.get(`${n}/report`),b.get(`${n}/findings`)]).then(([c,d])=>{!i.isConnected||!c||!d||Bi(l,c,d,n,s)}).catch(c=>{i.isConnected&&(l.textContent=c.message)})}function Bi(e,t,s,a,n){let i=t.scope,o=[i.filesystem&&"WordPress files",i.database&&"Database",i.logs&&"Access and WAF logs"].filter(Boolean),r=Object.entries(i.checks).map(([k,f])=>`<li>
        <strong>${g(k.replaceAll("_"," "))}</strong>
        <span class="kp-muted"> \xB7 ${g(f.state.replaceAll("_"," "))} \xB7 ${f.required?"Required":"Optional"}</span>
        ${(f.reasons||[]).map(v=>`<div class="kp-muted">${g(v)}</div>`).join("")}
    </li>`).join(""),l=new Map(s.map(k=>[k.report_id,k])),c=new Map(s.map(k=>[k.id,k]));e.innerHTML=`
        <p>${g(t.summary.headline)}</p>
        <details class="uk-margin-small">
            <summary class="uk-text-bold">Scan Settings</summary>
            <p class="kp-muted uk-text-small uk-margin-small-top">${g(o.join(" \xB7 "))}</p>
            <dl class="uk-text-small">
                <dt class="uk-text-bold">Excluded paths</dt>
                <dd class="uk-margin-remove-left">${g(i.excluded_paths?.join(", ")||"None")}</dd>
                <dt class="uk-text-bold uk-margin-small-top">Excluded tables</dt>
                <dd class="uk-margin-remove-left">${g(i.excluded_tables?.join(", ")||"None")}</dd>
                <dt class="uk-text-bold uk-margin-small-top">AI provider</dt>
                <dd class="uk-margin-remove-left">${g(i.ai?.provider||"none")}</dd>
            </dl>
        </details>
        <details class="uk-margin-small"><summary class="uk-text-bold">Coverage</summary><ul class="uk-list uk-list-divider uk-text-small">${r}</ul></details>
        ${t.open_findings.length?'<details class="uk-margin-small" data-list="findings" open><summary class="uk-text-bold">Findings</summary></details>':""}
        ${t.housekeeping?.length?'<details class="uk-margin-small" data-list="housekeeping"><summary class="uk-text-bold">Housekeeping</summary></details>':""}
        ${t.timeline?.length?'<details class="uk-margin-small" data-list="timeline"><summary class="uk-text-bold">Timeline</summary></details>':""}`,qt(e.querySelector('[data-list="findings"]'),t.open_findings,k=>zs(k,l.get(k.id))),qt(e.querySelector('[data-list="housekeeping"]'),t.housekeeping,k=>zs(k)),qt(e.querySelector('[data-list="timeline"]'),t.timeline,k=>`<li><time>${g(k.time)}</time> ${g(k.event)}</li>`);let d,m=()=>[...l.values()].some(k=>k.repairs?.some(f=>f.status==="queued"||f.status==="running")),p=async()=>{if(clearTimeout(d),!!e.isConnected)try{let k=await b.get(`${a}/findings`);if(!e.isConnected||!k)return;for(let f of k){let v=c.get(f.id);if(!v||JSON.stringify(v.repairs)===JSON.stringify(f.repairs))continue;v.repairs=f.repairs;let h=e.querySelector(`[data-repairs="${Number(f.id)}"]`);h&&(h.innerHTML=be(v))}}catch(k){e.isConnected&&!m()&&u.error(k.message)}finally{e.isConnected&&m()&&(d=setTimeout(p,5e3))}};m()&&(d=setTimeout(p,5e3)),e.addEventListener("click",async k=>{let f=k.target.closest("button[data-repair-target], button[data-repair-confirm], button[data-repair-cancel]");if(f){let x=f.closest("[data-repairs]"),E=c.get(Number(x.dataset.repairs)),y=Number(f.dataset.repairTarget??f.dataset.repairConfirm),S=E?.targets?.[y];if(f.hasAttribute("data-repair-cancel"))x.innerHTML=be(E);else if(S&&f.hasAttribute("data-repair-target"))x.innerHTML=be(E,y);else if(S&&f.hasAttribute("data-repair-confirm")){for(let $ of x.querySelectorAll("button"))$.disabled=!0;try{let $=await b.post(`${a}/findings/${E.id}/targets/${y}/repair`,{confirm:!0});if(!e.isConnected||!$)return;E.repairs=[{id:$.id,target_index:y,status:"queued"},...E.repairs||[]],x.innerHTML=be(E),n(),p()}catch($){e.isConnected&&u.error($.message),x.innerHTML=be(E)}}return}let v=k.target.closest("button[data-disposition]");if(!v)return;let h=v.closest("[data-finding]"),w=c.get(Number(h.dataset.finding));if(w){for(let x of h.querySelectorAll("button"))x.disabled=!0;try{let x=await b.put(`${a}/findings/${w.id}/disposition`,{disposition:v.dataset.disposition});if(!e.isConnected||!x)return;w.disposition=x.disposition,h.outerHTML=Ys(w)}catch(x){e.isConnected&&u.error(x.message);for(let E of h.querySelectorAll("button"))E.disabled=!1}}})}function qt(e,t,s){if(!e)return;let a=document.createElement("ul");a.className="uk-list uk-list-divider uk-text-small";let n=document.createElement("button");n.type="button",n.className="uk-button kp-btn-ghost kp-btn-sm",n.textContent="Show More",e.append(a,n);let i=0,o=()=>{let r=t.slice(i,i+25);a.insertAdjacentHTML("beforeend",r.map(s).join("")),i+=r.length,n.hidden=i>=t.length};n.addEventListener("click",o),e.open?o():e.addEventListener("toggle",()=>{e.open&&!i&&o()})}function zs(e,t){return`<li>
        <strong>${g(e.title||e.check)}</strong>
        <div class="kp-muted">${g(e.priority)} \xB7 ${g(e.source)} \xB7 ${g(e.location)}</div>
        ${e.detail?`<p class="uk-margin-small">${g(e.detail)}</p>`:""}
        ${e.evidence?`<pre class="kp-mono uk-overflow-auto">${g(e.evidence)}</pre>`:""}
        ${e.locations?.length>1?`<details><summary>Grouped locations (${Number(e.count)})</summary>
            <ul class="uk-list">${e.locations.map(s=>`<li>${g(s)}</li>`).join("")}</ul></details>`:""}
        ${[...(e.verdicts||[]).map(s=>`${s.provider} (${s.model}) \xB7 ${s.verdict} \xB7 ${s.reason}`),...(e.related_vulnerabilities||[]).map(s=>typeof s=="string"?s:JSON.stringify(s))].map(s=>`<div>${g(s)}</div>`).join("")}
        ${e.next_step?`<p class="kp-muted uk-margin-small">${g(e.next_step)}</p>`:""}
        ${t?Ys(t):""}
        ${t?.targets?.length?`<div class="uk-margin-small-top" data-repairs="${Number(t.id)}">${be(t)}</div>`:""}
    </li>`}function be(e,t){return(e.targets||[]).map((s,a)=>{let n=Ii[s.kind];if(!n)return"";let i=(e.repairs||[]).filter(d=>d.target_index===a),o=i[0],r=["queued","running","succeeded","uncertain"].includes(o?.status),l=s.kind==="transient"?`${s.table} \xB7 ${s.name}`:s.path,c=d=>`<div class="kp-muted uk-text-small">
            ${g(Mi[d.status]||d.status)}
            ${d.actor?` \xB7 ${g(d.actor)}`:""}
            ${d.finished?` \xB7 ${new Date(d.finished).toLocaleString()}`:""}
            ${d.backup_id?` \xB7 Manage \u2192 Backups \u2192 Before malware repair #${Number(d.id)}`:""}
            ${d.error?`<div>${g(d.error)}</div>`:""}
        </div>`;return`<div class="uk-margin-small">
            <div class="kp-mono">${g(l)}</div>
            ${t===a?`
                <p class="kp-muted uk-text-small uk-margin-small">${n} on the live site? PodNest will create a restorable backup first.
                    ${s.kind==="transient"?"A full database restore overwrites later writes, including orders.":""}
                    ${s.kind==="file"?"Moving a required file can break the site.":""}
                </p>
                <button class="uk-button kp-btn-danger kp-btn-sm" type="button" data-repair-confirm="${a}">${n}</button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" type="button" data-repair-cancel>Cancel</button>
            `:r?"":`<button class="uk-button kp-btn-ghost kp-btn-sm" type="button" data-repair-target="${a}">${n}</button>`}
            ${o?c(o):""}
            ${i.length>1?`<details><summary>Earlier attempts</summary>${i.slice(1).map(c).join("")}</details>`:""}
        </div>`}).join("")}function Ys(e){let t=(s,a)=>`<button type="button" class="uk-button kp-btn-ghost kp-btn-sm" data-disposition="${s}">${a}</button>`;return`<div class="uk-flex uk-flex-middle uk-flex-wrap uk-margin-small-top" style="gap:8px" data-finding="${Number(e.id)}">
        <span class="kp-muted">${Pi[e.disposition]||"Open"}</span>
        ${e.disposition==="open"?t("reviewed","Mark Reviewed")+t("dismissed","Dismiss"):t("open","Reopen")}
    </div>`}function Pe(e=null,t=!1){let s=e?`/sites/${e}/security/ip`:"/security/ip",a=e?`/sites/${e}/security/ua`:"/security/ua",n=e?`/sites/${e}/security/country`:"/security/country",i=e?`/sites/${e}/security/asn`:"/security/asn";return`
        <div id="security-panel" data-ip-base="${s}" data-ua-base="${a}" data-geo-base="${n}" data-asn-base="${i}" ${e?`data-site-id="${e}"`:""}>

            <!-- tab pills -->
            <ul class="kp-tab-pills" id="kp-sec-pills">
                <li data-tab="ip"><a href="#"><span uk-icon="icon: location; ratio: 0.85"></span> IP Rules</a></li>
                <li data-tab="ua"><a href="#"><span uk-icon="icon: laptop; ratio: 0.85"></span> User-Agent</a></li>
                <li data-tab="country"><a href="#"><span uk-icon="icon: world; ratio: 0.85"></span> Country</a></li>
                <li data-tab="asn"><a href="#"><span uk-icon="icon: server; ratio: 0.85"></span> ASN</a></li>
                ${e?`
                <li data-tab="malware"><a href="#"><span uk-icon="icon: bolt; ratio: 0.85"></span> Malware</a></li>
                `:""}
                ${e?"":`
                <li data-tab="proxies"><a href="#"><span uk-icon="icon: link; ratio: 0.85"></span> Trusted Proxies</a></li>
                <li data-tab="bypass"><a href="#"><span uk-icon="icon: unlock; ratio: 0.85"></span> Bypass</a></li>
                `}
            </ul>

            <!-- switcher panels -->
            <ul class="uk-switcher uk-margin-large-bottom" id="kp-sec-switcher">

                <!-- ip rules -->
                <li>
                    <p class="kp-muted uk-text-small uk-margin-small-bottom">
                        <span uk-icon="icon: warning; ratio: 0.75"></span>
                        The Spamhaus DROP lists are enforced alongside these rules on every
                        request. Whitelist an IP here to allow it through regardless.
                        <a href="https://www.spamhaus.org/blocklists/do-not-route-or-peer/" target="_blank" rel="noopener">
                            About Spamhaus DROP
                        </a>
                    </p>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">IP Rules</h3>
                            <div class="uk-flex" style="gap:8px">
                                <a class="uk-button kp-btn-ghost kp-btn-sm" href="/api${s}/export" download="${e?`site-${e}-ip-rules.csv`:"podnest-global-ip-rules.csv"}" uk-tooltip="Export IP rules as CSV">
                                    <span uk-icon="download"></span>
                                </a>
                                <label class="uk-button kp-btn-ghost kp-btn-sm" style="cursor:pointer" uk-tooltip="Import IP rules from CSV">
                                    <span uk-icon="upload"></span>
                                    <input type="file" id="sec-ip-import" accept=".csv" style="display:none">
                                </label>
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-ip-save" uk-tooltip="Save the IP Rules">
                                    <span uk-icon="check"></span>
                                </button>
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            One IP address or CIDR block per line (e.g. <span class="kp-mono">1.2.3.4</span>
                            or <span class="kp-mono">10.0.0.0/8</span>).
                            A whitelisted IP is allowed outright, ahead of both the global and
                            per-site blacklists. Whitelist is disabled when empty.
                        </p>
                        <div class="uk-grid-small" uk-grid>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: check; ratio: 0.75" style="color:var(--kp-success)"></span>
                                    Whitelist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-ip-whitelist" rows="6"
                                    placeholder="# allow only these IPs&#10;1.2.3.4&#10;10.0.0.0/8"></textarea>
                            </div>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: ban; ratio: 0.75" style="color:var(--kp-danger)"></span>
                                    Blacklist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-ip-blacklist" rows="6"
                                    placeholder="# block these IPs&#10;5.6.7.8&#10;192.168.99.0/24"></textarea>
                            </div>
                        </div>
                    </div>
                </li>

                <!-- user-agent rules -->
                <li>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">User-Agent Rules</h3>
                            <div class="uk-flex" style="gap:8px">
                                <a class="uk-button kp-btn-ghost kp-btn-sm" href="/api${a}/export" download="${e?`site-${e}-ua-rules.csv`:"podnest-global-ua-rules.csv"}" uk-tooltip="Export UA rules as CSV">
                                    <span uk-icon="download"></span>
                                </a>
                                <label class="uk-button kp-btn-ghost kp-btn-sm" style="cursor:pointer" uk-tooltip="Import UA rules from CSV">
                                    <span uk-icon="upload"></span>
                                    <input type="file" id="sec-ua-import" accept=".csv" style="display:none">
                                </label>
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-ua-save" uk-tooltip="Save the User-Agent Rules">
                                    <span uk-icon="check"></span>
                                </button>
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            One substring per line \u2014 matched case-insensitively against the full User-Agent header.
                            Blacklist always wins. Whitelist is disabled when empty.
                        </p>
                        <div class="uk-grid-small" uk-grid>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: check; ratio: 0.75" style="color:var(--kp-success)"></span>
                                    Whitelist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-ua-whitelist" rows="6"
                                    placeholder="# allow only these agents&#10;mozilla&#10;googlebot"></textarea>
                            </div>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: ban; ratio: 0.75" style="color:var(--kp-danger)"></span>
                                    Blacklist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-ua-blacklist" rows="6"
                                    placeholder="# block these agents&#10;sqlmap&#10;nikto&#10;masscan"></textarea>
                            </div>
                        </div>
                    </div>
                </li>

                <!-- country rules -->
                <li>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">Country Rules</h3>
                            <div class="uk-flex" style="gap:8px">
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-geo-save" uk-tooltip="Save the Country Rules">
                                    <span uk-icon="check"></span>
                                </button>
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            One ISO 3166-1 alpha-2 country code per line (e.g. <span class="kp-mono">US</span>
                            or <span class="kp-mono">DE</span>).
                            Blacklist always wins. Whitelist is disabled when empty.
                            Unresolvable IPs (private ranges, unknown) are always allowed.
                        </p>
                        <div class="uk-grid-small" uk-grid>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: check; ratio: 0.75" style="color:var(--kp-success)"></span>
                                    Whitelist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-geo-whitelist" rows="6"
                                    placeholder="# allow only these countries&#10;US&#10;CA"></textarea>
                            </div>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: ban; ratio: 0.75" style="color:var(--kp-danger)"></span>
                                    Blacklist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-geo-blacklist" rows="6"
                                    placeholder="# block these countries&#10;CN&#10;RU"></textarea>
                            </div>
                        </div>
                    </div>
                </li>

                <!-- asn rules -->
                <li>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">ASN Rules</h3>
                            <div class="uk-flex uk-flex-middle" style="gap:8px">
                                <button class="uk-button kp-btn-ghost kp-btn-sm" id="sec-asn-lookup" uk-tooltip="Look up the ASN for an IP or domain">
                                    <span uk-icon="eye"></span>
                                </button>
                                <div style="width:1px;align-self:stretch;background:var(--kp-border)"></div>
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-asn-save" uk-tooltip="Save the ASN Rules">
                                    <span uk-icon="check"></span>
                                </button>
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            One autonomous system number per line (e.g. <span class="kp-mono">AS15169</span>
                            or <span class="kp-mono">15169</span>).
                            Blacklist always wins. Whitelist is disabled when empty.
                            Unresolvable IPs (private ranges, unknown) are always allowed.
                        </p>
                        <div class="uk-grid-small" uk-grid>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: check; ratio: 0.75" style="color:var(--kp-success)"></span>
                                    Whitelist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-asn-whitelist" rows="6"
                                    placeholder="# allow only these networks&#10;AS7922&#10;AS20115"></textarea>
                            </div>
                            <div class="uk-width-1-2@s">
                                <label class="kp-label">
                                    <span uk-icon="icon: ban; ratio: 0.75" style="color:var(--kp-danger)"></span>
                                    Blacklist
                                </label>
                                <textarea class="uk-textarea kp-textarea" id="sec-asn-blacklist" rows="6"
                                    placeholder="# block these networks&#10;AS16509&#10;AS14061"></textarea>
                            </div>
                        </div>
                    </div>
                </li>

                ${e?`
                <!-- malware scans -->
                <li>
                    ${t?`${Ks()}<div class="uk-grid-small uk-child-width-1-2@m" uk-grid><div>`:""}
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">${t?"Standard Scans":"Malware Scans"}</h3>
                            <div class="uk-flex" style="gap:8px">
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-malware-scan" uk-tooltip="Scan this site now" disabled>
                                    <span uk-icon="search"></span>
                                </button>
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            The site's html directory is scanned nightly at midnight with ClamAV and Linux Malware Detect.
                            Findings are reported only \u2014 quarantine moves a file out of
                            the site and out of SFTP reach. History is kept for <span id="sec-malware-retain">30</span> days.
                        </p>
                        <div id="sec-malware-list">
                            <div uk-spinner="ratio: 0.6"></div>
                        </div>
                    </div>
                    ${t?`</div>${Vs()}</div>`:""}
                </li>
                `:""}

                ${e?"":`
                <!-- trusted proxy ranges -->
                <li>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">Trusted Proxy Ranges</h3>
                            <div class="uk-flex" style="gap:8px">
                                <a class="uk-button kp-btn-ghost kp-btn-sm" href="/api/settings/trusted-proxies/export" download="podnest-trusted-proxies.csv" uk-tooltip="Export trusted proxies">
                                    <span uk-icon="download"></span>
                                </a>
                                <label class="uk-button kp-btn-ghost kp-btn-sm" style="cursor:pointer" uk-tooltip="Import trusted proxies from CSV">
                                    <span uk-icon="upload"></span>
                                    <input type="file" id="sec-tp-import" accept=".csv" style="display:none">
                                </label>
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-tp-save" uk-tooltip="Save Trusted Proxy Ranges">
                                    <span uk-icon="check"></span>
                                </button>
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            Custom IP ranges (one CIDR per line) to trust in addition to the
                            auto-fetched Cloudflare, Fastly, and CloudFront ranges.
                            <code>X-Forwarded-For</code> is only honoured when a request arrives
                            from one of these addresses.
                        </p>
                        <textarea class="uk-textarea kp-textarea kp-mono" id="sec-tp-cidrs" rows="12"
                            placeholder="192.168.1.0/24"></textarea>
                        <p class="kp-muted uk-text-small uk-margin-small-top">
                            One IPv4 or IPv6 CIDR per line. Auto-fetched provider ranges are
                            managed automatically and do not need to be entered here.
                        </p>
                    </div>
                </li>

                <!-- security bypass -->
                <li>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">Security Bypass</h3>
                            <div class="uk-flex" style="gap:8px">
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-bypass-save" uk-tooltip="Save Bypass Rules">
                                    <span uk-icon="check"></span>
                                </button>
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            IPs or CIDRs that skip all security checks (IP rules, UA rules, WAF).
                            Use for trusted services that must not be blocked. Supports inline
                            notes with <code>#</code> e.g. <code>1.2.3.4/32 # WP Umbrella</code>
                        </p>
                        <textarea class="uk-textarea kp-textarea kp-mono" id="sec-bypass-cidrs" rows="12"
                            placeholder="1.2.3.4/32 # WP Umbrella&#10;2001:db8::/32 # monitoring"></textarea>
                        <p class="kp-muted uk-text-small uk-margin-small-top">
                            One IPv4, IPv6, or CIDR per line. Bypassed IPs are still proxied normally \u2014 only enforcement is skipped.
                        </p>
                    </div>
                </li>
                `}

            </ul>
        </div>`}function Ze(e,t){let s=e.querySelector("#security-panel"),a=e.querySelector("#kp-sec-pills"),n=e.querySelector("#kp-sec-switcher");if(!s||!a||!n)return;let i=s.dataset.siteId,o=[...a.querySelectorAll(":scope > li")],r=(l,c)=>{if(UIkit.switcher(n).show(l),o.forEach((m,p)=>m.classList.toggle("kp-pill-active",p===l)),!c)return;let d=o[l].dataset.tab;history.replaceState(null,"",i?`#site-detail/${i}/${d}`:l===0?"#security":`#security/${d}`)};o.forEach((l,c)=>{l.querySelector(":scope > a").addEventListener("click",d=>{d.preventDefault(),r(c,!0)})}),r(Math.max(0,o.findIndex(l=>l.dataset.tab===t)),!1)}async function le(e){let t=e.querySelector("#security-panel");if(!t)return;let s=t.dataset.ipBase,a=t.dataset.uaBase;try{let n=t.dataset.geoBase,i=t.dataset.asnBase,o=[b.get(s),b.get(a),b.get(n),b.get(i)];t.dataset.siteId||o.push(b.get("/settings/trusted-proxies"),b.get("/security/bypass"));let[r,l,c,d,m,p]=await Promise.all(o);if(!e.querySelector("#sec-ip-whitelist"))return;if(e.querySelector("#sec-ip-whitelist").value=r.whitelist??"",e.querySelector("#sec-ip-blacklist").value=r.blacklist??"",e.querySelector("#sec-ua-whitelist").value=l.whitelist??"",e.querySelector("#sec-ua-blacklist").value=l.blacklist??"",e.querySelector("#sec-geo-whitelist").value=c.whitelist??"",e.querySelector("#sec-geo-blacklist").value=c.blacklist??"",e.querySelector("#sec-asn-whitelist").value=d.whitelist??"",e.querySelector("#sec-asn-blacklist").value=d.blacklist??"",m){let k=e.querySelector("#sec-tp-cidrs");k&&(k.value=m.trusted_proxies_custom??"")}if(p){let k=e.querySelector("#sec-bypass-cidrs");k&&(k.value=p.bypass??"")}}catch(n){u.error("Failed to load security rules: "+n.message)}t.dataset.siteId&&t.isConnected&&(await Gs(t),qe(t))}var Ri={1:["restarting","Running"],2:["running","Clean"],3:["error","Infected"],4:["stopped","Failed"]},fe=new WeakMap;function Di(e){return e.scannable?e.scans.length?`
        <div class="uk-overflow-auto">
        <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
            <thead>
                <tr>
                    <th>Started</th>
                    <th>Trigger</th>
                    <th>Status</th>
                    <th>Files</th>
                    <th>Hits</th>
                </tr>
            </thead>
            <tbody>${e.scans.map(s=>{let[a,n]=Ri[s.status]||["stopped","Unknown"],i=s.status===1,o=(s.findings||[]).map(r=>`
            <tr>
                <td colspan="4" style="padding-left:24px">
                    <div class="kp-mono" style="font-size:0.8rem">${g(r.path)}</div>
                    <div class="kp-muted uk-text-small">${g(r.signature)}</div>
                </td>
                <td>
                    ${r.quarantined?'<span class="kp-muted uk-text-small">Quarantined</span>':`<button class="uk-button kp-btn-danger kp-btn-sm sec-malware-quarantine" data-id="${r.id}" uk-tooltip="Move this file into quarantine">
                               <span uk-icon="lock"></span>
                           </button>`}
                </td>
            </tr>`).join("");return`
            <tr>
                <td>${new Date(s.started).toLocaleString()}</td>
                <td>${s.trigger==="manual"?"Manual":"Scheduled"}</td>
                <td>
                    <span class="kp-status kp-status-${a}">${n}</span>
                    ${s.error?`<div class="kp-muted uk-text-small">${g(s.error)}</div>`:""}
                </td>
                <td>${i?"\u2014":s.files_scanned}</td>
                <td>${i?"\u2014":s.infected}</td>
            </tr>${o}`}).join("")}</tbody>
        </table>
        </div>`:'<p class="kp-muted uk-text-small uk-margin-remove">No scans yet.</p>':'<p class="kp-muted uk-text-small uk-margin-remove">This site has no html directory to scan.</p>'}async function qe(e){if(!e.isConnected)return;let t=e.querySelector("#sec-malware-list");if(!t)return;let s=e.dataset.siteId,a=e.querySelector("#sec-deep-list"),n=fe.get(e);clearTimeout(n?.timer);let i={active:n?.active||!1};fe.set(e,i);let o=()=>e.isConnected&&fe.get(e)===i;try{let[r,l]=await Promise.all([b.get(`/sites/${s}/malware`),a?b.get(`/sites/${s}/malware/deep`).catch(m=>({error:m.message,scans:[]})):null]);if(!o()||!r)return;let c=!!l?.active||!!l?.scans.some(m=>m.status===1);i.active=r.scans.some(m=>m.status===1)||c||!!l?.error&&i.active;let d=i.active||e.dataset.scanSubmitting==="true";if(t.innerHTML=Di(r),c)for(let m of t.querySelectorAll(".sec-malware-quarantine"))m.disabled=!0;if(e.querySelector("#sec-malware-scan").disabled=!r.scannable||d,e.querySelector("#sec-malware-retain").textContent=r.retain_days,l&&a){a.innerHTML=Js(l,s);let m=e.querySelector("#sec-deep-settings");e.querySelector("#sec-deep-scan").disabled=!!l.error||d||m.querySelector("fieldset").disabled||m.dataset.dirty==="true"}}catch(r){if(!o())return;i.active||(t.textContent=r.message)}finally{o()&&i.active&&(i.timer=setTimeout(()=>qe(e),1e4))}}function et(e,t){let s=e.querySelector("#security-panel");if(!s)return;let a=s.dataset.ipBase,n=s.dataset.uaBase,i=s.dataset.geoBase;e.querySelector("#sec-ip-save")?.addEventListener("click",async()=>{let r=e.querySelector("#sec-ip-save"),l=r.innerHTML;r.disabled=!0,r.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await b.put(a,{whitelist:e.querySelector("#sec-ip-whitelist").value,blacklist:e.querySelector("#sec-ip-blacklist").value}),u.success("IP rules saved")}catch(c){u.error(c.message)}finally{r.disabled=!1,r.innerHTML=l}}),e.querySelector("#sec-ua-save")?.addEventListener("click",async()=>{let r=e.querySelector("#sec-ua-save"),l=r.innerHTML;r.disabled=!0,r.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await b.put(n,{whitelist:e.querySelector("#sec-ua-whitelist").value,blacklist:e.querySelector("#sec-ua-blacklist").value}),u.success("UA rules saved")}catch(c){u.error(c.message)}finally{r.disabled=!1,r.innerHTML=l}}),e.querySelector("#sec-geo-save")?.addEventListener("click",async()=>{let r=e.querySelector("#sec-geo-save"),l=r.innerHTML;r.disabled=!0,r.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{let c={whitelist:e.querySelector("#sec-geo-whitelist").value,blacklist:e.querySelector("#sec-geo-blacklist").value},d=await b.put(i,c);d?.status==="confirm"&&(await UIkit.modal.confirm(`${d.reason}. Save anyway?`),d=await b.put(i,{...c,confirm:!0})),u.success("Country rules saved")}catch(c){c instanceof Error&&u.error(c.message)}finally{r.disabled=!1,r.innerHTML=l}}),e.querySelector("#sec-asn-save")?.addEventListener("click",async()=>{let r=e.querySelector("#sec-asn-save"),l=r.innerHTML;r.disabled=!0,r.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{let c=e.querySelector("#security-panel").dataset.asnBase,d={whitelist:e.querySelector("#sec-asn-whitelist").value,blacklist:e.querySelector("#sec-asn-blacklist").value},m=await b.put(c,d);m?.status==="confirm"&&(await UIkit.modal.confirm(`${m.reason}. Save anyway?`),m=await b.put(c,{...d,confirm:!0})),u.success("ASN rules saved")}catch(c){c instanceof Error&&u.error(c.message)}finally{r.disabled=!1,r.innerHTML=l}}),e.querySelector("#sec-asn-lookup")?.addEventListener("click",()=>Ni(e));let o=[s.querySelector("#sec-malware-scan"),s.querySelector("#sec-deep-scan")];o.forEach((r,l)=>r?.addEventListener("click",async()=>{let c=r.innerHTML;s.dataset.scanSubmitting="true";for(let d of o)d&&(d.disabled=!0);r.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{let d=l===1?"/deep":"";if(await b.post(`/sites/${s.dataset.siteId}/malware${d}/scan`),s.isConnected){let m=fe.get(s);m&&(m.active=!0),u.success(l===1?"Deep scan queued":"Malware scan queued")}}catch(d){s.isConnected&&u.error(d.message)}finally{delete s.dataset.scanSubmitting,r.innerHTML=c,qe(s)}})),Xs(s,()=>qe(s),t),t?.addEventListener("abort",()=>{clearTimeout(fe.get(s)?.timer),fe.delete(s)},{once:!0}),e.querySelector("#sec-malware-list")?.addEventListener("click",async r=>{let l=r.target.closest(".sec-malware-quarantine");if(!(!l||!await _("Quarantine File","This moves the file out of the site's html directory. If it is legitimately needed, the site may break. Continue?"))){l.disabled=!0,l.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await b.post(`/sites/${s.dataset.siteId}/malware/findings/${l.dataset.id}/quarantine`),u.success("File quarantined")}catch(d){u.error(d.message)}finally{await qe(s)}}}),e.querySelector("#sec-tp-save")?.addEventListener("click",async()=>{let r=e.querySelector("#sec-tp-save"),l=r.innerHTML;r.disabled=!0,r.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await b.put("/settings/trusted-proxies",{trusted_proxies_custom:e.querySelector("#sec-tp-cidrs").value.trim()}),u.success("Trusted proxy ranges saved")}catch(c){u.error(c.message)}finally{r.disabled=!1,r.innerHTML=l}}),e.querySelector("#sec-bypass-save")?.addEventListener("click",async()=>{let r=e.querySelector("#sec-bypass-save"),l=r.innerHTML;r.disabled=!0,r.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await b.put("/security/bypass",{bypass:e.querySelector("#sec-bypass-cidrs").value.trim()}),u.success("Bypass rules saved")}catch(c){u.error(c.message)}finally{r.disabled=!1,r.innerHTML=l}}),e.querySelector("#sec-tp-import")?.addEventListener("change",async r=>{let l=r.target.files[0];if(!l)return;let c=new FormData;c.append("file",l);try{let d=await fetch("/api/settings/trusted-proxies/import",{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:c}),m=d.status===204?null:await d.json().catch(()=>null);if(!d.ok)throw new Error(m?.error||`HTTP ${d.status}`);await le(e),u.success("Trusted proxies imported")}catch(d){u.error(d.message)}finally{r.target.value=""}}),e.querySelector("#sec-ip-import")?.addEventListener("change",async r=>{let l=r.target.files[0];if(!l)return;let c=new FormData;c.append("file",l);try{let d=await fetch("/api"+a+"/import",{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:c}),m=d.status===204?null:await d.json().catch(()=>null);if(!d.ok)throw new Error(m?.error||`HTTP ${d.status}`);await le(e),u.success("IP rules imported")}catch(d){u.error(d.message)}finally{r.target.value=""}}),e.querySelector("#sec-ua-import")?.addEventListener("change",async r=>{let l=r.target.files[0];if(!l)return;let c=new FormData;c.append("file",l);try{let d=await fetch("/api"+n+"/import",{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:c}),m=d.status===204?null:await d.json().catch(()=>null);if(!d.ok)throw new Error(m?.error||`HTTP ${d.status}`);await le(e),u.success("UA rules imported")}catch(d){u.error(d.message)}finally{r.target.value=""}})}function Ni(e){document.getElementById("kp-asn-lookup-modal")?.remove(),document.body.insertAdjacentHTML("beforeend",`
        <div id="kp-asn-lookup-modal" uk-modal>
            <div class="uk-modal-dialog kp-modal uk-modal-body">
                <button class="uk-modal-close-default" type="button" uk-close></button>
                <h3 class="kp-view-title">ASN Lookup</h3>
                <div class="uk-flex uk-margin-top" style="gap:8px">
                    <input class="uk-input kp-input" id="asn-lookup-q" type="text" placeholder="IP address or domain">
                    <button class="uk-button kp-btn-primary kp-btn-sm" id="asn-lookup-go" uk-tooltip="Look it up">
                        <span uk-icon="search"></span>
                    </button>
                </div>
                <div id="asn-lookup-result" class="uk-margin-top"></div>
            </div>
        </div>`);let s=UIkit.modal("#kp-asn-lookup-modal");s.show();let a=e.querySelector("#security-panel")?.dataset.siteId,n=a?`/sites/${a}/security/asn/lookup`:"/security/asn/lookup",i=async()=>{let o=document.getElementById("asn-lookup-q").value.trim();if(!o)return;let r=document.getElementById("asn-lookup-result");r.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{let l=await b.get(`${n}?q=${encodeURIComponent(o)}`);if(!l?.asn){r.innerHTML='<p class="kp-muted uk-text-small">No ASN found for <span class="kp-mono"></span>.</p>',r.querySelector(".kp-mono").textContent=l?.ip||o;return}r.innerHTML=`
                <p class="uk-text-small">
                    <span class="kp-mono" id="asn-lookup-ip"></span> \u2192
                    <span class="kp-mono">AS${l.asn}</span>
                    <span id="asn-lookup-org"></span>
                    ${l.country?`<span class="kp-muted">(${l.country})</span>`:""}
                </p>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="asn-lookup-add">
                    <span uk-icon="ban"></span> Add AS${l.asn} to blacklist
                </button>`,r.querySelector("#asn-lookup-ip").textContent=l.ip,r.querySelector("#asn-lookup-org").textContent=l.org||"",r.querySelector("#asn-lookup-add").addEventListener("click",()=>{let c=e.querySelector("#sec-asn-blacklist"),d=`AS${l.asn}`;c.value.split(`
`).some(m=>m.trim().toUpperCase()===d)||(c.value=c.value.trim()?`${c.value.replace(/\s+$/,"")}
${d}`:d),s.hide(),u.success(`${d} added to blacklist \u2014 save to apply`)})}catch(l){r.innerHTML="",u.error(l.message)}};document.getElementById("asn-lookup-go").addEventListener("click",i),document.getElementById("asn-lookup-q").addEventListener("keydown",o=>{o.key==="Enter"&&i()})}async function Qs(e,t={}){if(!H()){e.innerHTML=N("Access denied");return}e.innerHTML=`
        <div class="kp-view-header">
            <h1 class="kp-view-title kp-cursor" style="font-size:2rem;">Global Security</h1>
        </div>
        <p class="kp-muted uk-text-small uk-margin-bottom">
            Global rules apply to all sites before per-site rules are evaluated.
            Blacklist always wins \u2014 except for IP rules, where a whitelist match
            in either scope allows the request outright.
        </p>
        ${Pe(null)}`,et(e),Ze(e,t.tab),le(e)}function Zs(e,t){return new Promise(s=>{let a=document.createElement("div");a.className="uk-flex-top",a.innerHTML=`
            <div class="uk-modal-dialog uk-modal-body kp-modal uk-margin-auto-vertical" style="max-width:420px">
                <h3 class="uk-modal-title"></h3>
                <form class="uk-form-stacked">
                    <label class="kp-label">
                        <span></span>
                        <input class="uk-input kp-input" type="password" autocomplete="off" required autofocus>
                    </label>
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button class="uk-button kp-btn-ghost uk-modal-close" type="button">Cancel</button>
                        <button class="uk-button kp-btn-primary" type="submit">Continue</button>
                    </div>
                </form>
            </div>`,a.querySelector(".uk-modal-title").textContent=e,a.querySelector("label span").textContent=t;let n=a.querySelector("input");document.body.append(a);let i=UIkit.modal(a),o=null;a.querySelector("form").addEventListener("submit",r=>{r.preventDefault(),o=n.value,n.value="",i.hide()}),a.addEventListener("hidden",()=>{n.value="",i.$destroy(!0),s(o)},{once:!0}),i.show()})}async function ea(e,t,s){let a={"X-CSRF-Token":window.KP?.csrf??""};s&&(a["Content-Type"]=s);let n=await fetch(e,{method:"POST",headers:a,body:t});if(!n.ok){let i=await n.json().catch(()=>null);throw new Error(i?.error||`HTTP ${n.status}`)}return n}async function he(e,t){let s=await Zs("Export Encrypted Settings","Passphrase (at least 12 characters)");if(s===null)return;let a=await ea(e,JSON.stringify({passphrase:s}),"application/json"),n=URL.createObjectURL(await a.blob()),i=document.createElement("a");i.href=n,i.download=t,i.click(),setTimeout(()=>URL.revokeObjectURL(n),1e3)}async function ge(e,t){let s=await Zs("Import Encrypted Settings","Passphrase");if(s===null)return null;let a=new FormData;return a.append("file",t),a.append("passphrase",s),(await ea(e,a)).json()}function Hi(e){switch(e){case"valid":return'<span class="kp-ssl-valid" uk-icon="icon: lock; ratio: 0.85" uk-tooltip="Valid SSL certificate"></span>';case"self-signed":return'<span class="kp-ssl-self-signed" uk-icon="icon: lock; ratio: 0.85" uk-tooltip="Self-signed certificate"></span>';case"expired":return'<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="Expired certificate"></span>';case"mismatch":return'<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="Certificate does not match this domain"></span>';default:return'<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="No SSL certificate"></span>'}}async function ta(e){let t=document.getElementById("admin-domain-ssl");if(!(!t||!e))try{let s=await b.get(`/ssl-status?domain=${encodeURIComponent(e)}`);t.outerHTML=Hi(s.status)}catch{}}var sa=["general","backups","notifications","malware","runtimes"],It={anthropic_api_key:"Anthropic API Key",openai_api_key:"OpenAI API Key",wordfence_api_key:"Wordfence API Key",malwarebazaar_api_key:"MalwareBazaar API Key"};function Ui(e){let t={none:"Disabled",anthropic:"Anthropic",openai:"OpenAI",both:"Anthropic and OpenAI"},s=(n,i)=>`<div>
        <label class="kp-label" for="malware-deep-${n}">${i}</label>
        <input class="uk-input kp-input" id="malware-deep-${n}" name="${n}" value="${g(e[`malware_deep_${n}`]||"")}" maxlength="256" placeholder="Scanner default">
    </div>`,a={scan_workers:["Scan Workers",32],ai_max_files:["Maximum AI Items",2e3],ai_max_bytes:["AI Budget (bytes)",20971520],ai_file_byte_cap:["AI Bytes per Item",131072]};return`
        <div class="kp-card uk-padding uk-margin-top">
            <h3 class="kp-view-title uk-margin-small-bottom">WordPress Deep Scans</h3>
            <form id="malware-deep-form" class="uk-form-stacked">
                <p class="kp-muted uk-text-small uk-margin-small-bottom">
                    Deep scans share the scanner CPU, memory, and history limits above. AI analysis also requires opt-in on each site.
                    It can send flagged code and database excerpts to the selected provider.
                </p>
                <div class="uk-grid-small uk-child-width-1-3@m" uk-grid>
                    <div>
                        <label class="kp-label" for="malware-deep-provider">AI Provider</label>
                        <select class="uk-select kp-select" id="malware-deep-provider" name="ai_provider">
                            ${Object.entries(t).map(([n,i])=>`<option value="${n}" ${n===e.malware_deep_ai_provider?"selected":""}>${i}</option>`).join("")}
                        </select>
                    </div>
                    ${s("anthropic_model","Anthropic Model")}
                    ${s("openai_model","OpenAI Model")}
                </div>
                <div class="uk-grid-small uk-child-width-1-2@m uk-margin-small-top" uk-grid>
                    ${Object.entries(It).map(([n,i])=>`<div>
                        <label class="kp-label" for="malware-deep-${n}">${i}</label>
                        <input class="uk-input kp-input kp-mono" id="malware-deep-${n}" type="password" name="${n}"
                            maxlength="4096" autocomplete="new-password" placeholder="${e[`malware_deep_${n}`]?"Saved":"Enter API key"}">
                        <label class="kp-muted uk-text-small"><input class="uk-checkbox" type="checkbox" name="clear_${n}" ${e[`malware_deep_${n}`]?"":"disabled"}> Remove saved key</label>
                    </div>`).join("")}
                </div>
                <div class="uk-grid-small uk-child-width-1-4@m uk-margin-small-top" uk-grid>
                    ${Object.entries(a).map(([n,[i,o]])=>`<div>
                        <label class="kp-label" for="malware-deep-${n}">${i}</label>
                        <input class="uk-input kp-input" id="malware-deep-${n}" name="${n}" type="number" min="1" max="${o}" required
                            value="${g(e[`malware_deep_${n}`]||"")}">
                    </div>`).join("")}
                </div>
                <div class="uk-flex uk-flex-right uk-margin-top">
                    <button class="uk-button kp-btn-primary" type="submit"><span uk-icon="check"></span> Save Settings</button>
                </div>
            </form>
        </div>`}function Fi(){return`
        <div class="uk-flex" style="gap:8px">
            <button type="button" class="uk-button kp-btn-ghost kp-btn-sm kp-settings-export" uk-tooltip="Export encrypted settings">
                <span uk-icon="download"></span>
            </button>
            <label class="uk-button kp-btn-ghost kp-btn-sm" style="cursor:pointer" uk-tooltip="Import encrypted settings">
                <span uk-icon="upload"></span>
                <input type="file" class="kp-settings-import" accept=".pnm" style="display:none">
            </label>
        </div>`}async function Mt(e,t={},s){if(!H()){e.innerHTML=N("Access denied");return}let[a,n,i,o,r,l]=await Promise.all([b.get("/settings"),b.get("/settings/backup"),b.get("/settings/notifications"),b.get("/settings/resources"),b.get("/settings/malware"),b.get("/settings/malware/deep")]);if(s?.aborted)return;e.innerHTML=`
    <div class="kp-view-header">
        <h1 class="kp-view-title kp-cursor" style="font-size:2rem;">Settings</h1>
    </div>

    <!-- tab pills -->
    <div class="uk-flex uk-flex-between uk-flex-middle uk-flex-wrap uk-margin-bottom" style="gap:8px">
    <ul class="kp-tab-pills uk-margin-remove" id="kp-settings-pills">
        <li data-pill="0"><a href="#"><span uk-icon="icon: cog; ratio: 0.85"></span> General</a></li>
        <li data-pill="1"><a href="#"><span uk-icon="icon: cloud-upload; ratio: 0.85"></span> Backups</a></li>
        <li data-pill="2"><a href="#"><span uk-icon="icon: bell; ratio: 0.85"></span> Notifications</a></li>
        <li data-pill="3"><a href="#"><span uk-icon="icon: bolt; ratio: 0.85"></span> Malware</a></li>
        <li data-pill="4"><a href="#"><span uk-icon="icon: server; ratio: 0.85"></span> Runtimes</a></li>
    </ul>
    ${Fi()}
    </div>

    <!-- switcher panels -->
    <ul class="uk-switcher uk-margin-large-bottom" id="kp-settings-switcher">

        <!-- general: panel configuration + host resource watcher -->
        <li>
            <div class="kp-card uk-padding">
                <div class="uk-flex uk-flex-right uk-margin-bottom">
                </div>
                <form id="settings-form" class="uk-form-stacked">
                    <div class="uk-margin">
                        <label class="kp-label" for="admin-domain">Management UI Domain</label>
                        <div class="uk-flex kp-settings-domain-wrap">
                            <span id="admin-domain-ssl" class="kp-ssl-pending" uk-icon="icon: more; ratio: 0.85"></span>
                            <input
                                class="uk-input kp-input"
                                id="admin-domain"
                                name="admin_domain"
                                type="text"
                                placeholder="panel.example.com"
                                value="${a.admin_domain??""}">
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-top">
                            When set, the proxy will route this domain to the management UI and issue
                            a Let's Encrypt certificate automatically. Leave blank to disable.
                        </p>
                    </div>

                    <h3 class="kp-view-title uk-margin-bottom uk-margin-top">Host Resource Watcher</h3>
                    <div class="uk-grid-small uk-child-width-1-2@m" uk-grid>
                        <div>
                            <label class="kp-label" for="resource-ram-reserve">RAM Reserve (GB)</label>
                            <input class="uk-input kp-input" id="resource-ram-reserve" name="resource_ram_reserve_gb" type="number"
                                min="0.5" max="64" step="0.5" placeholder="2"
                                value="${o.resource_ram_reserve_gb??"2"}">
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                Amount of RAM to keep free for the host OS. Throttling fires when aggregate pod usage exceeds total RAM minus this value.
                            </p>
                        </div>
                        <div>
                            <label class="kp-label" for="resource-poll-interval">Poll Interval (seconds)</label>
                            <input class="uk-input kp-input" id="resource-poll-interval" name="resource_poll_interval" type="number"
                                min="5" max="300" step="5" placeholder="30"
                                value="${o.resource_poll_interval??"30"}">
                        </div>
                        <div>
                            <label class="kp-label" for="resource-throttle-pct">Throttle Aggressiveness (%)</label>
                            <input class="uk-input kp-input" id="resource-throttle-pct" name="resource_throttle_pct" type="number"
                                min="10" max="90" step="5" placeholder="50"
                                value="${o.resource_throttle_pct??"50"}">
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                Percentage to reduce the offending pod's current memory usage by when throttling.
                            </p>
                        </div>
                        <div>
                            <label class="kp-label" for="shutdown-job-timeout">Shutdown Job Drain (minutes)</label>
                            <input class="uk-input kp-input" id="shutdown-job-timeout" name="shutdown_job_timeout" type="number"
                                min="1" max="60" step="1" placeholder="5"
                                value="${o.shutdown_job_timeout??"5"}">
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                How long to wait for in-flight backups, restores, and imports to finish before the process exits on stop or restart.
                            </p>
                        </div>
                        <div class="uk-width-1-1">
                            <label class="kp-label" for="resource-webhook-url">Webhook URL <span class="kp-muted">(optional)</span></label>
                            <input class="uk-input kp-input kp-mono" id="resource-webhook-url" name="resource_webhook_url" type="url"
                                placeholder="${o.resource_webhook_url?"saved \u2014 enter a URL to replace it":"https://hooks.example.com/notify"}">
                            <label><input type="checkbox" name="clear_webhook"> Remove saved webhook</label>
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                HTTP POST with JSON payload on threshold breach and resolution. Compatible with Uptime Kuma, PagerDuty, Slack, etc.
                            </p>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top">
                        <button type="submit" class="uk-button kp-btn-primary">
                            <span uk-icon="check"></span> Save Settings
                        </button>
                    </div>
                </form>
            </div>
        </li>

        <!-- backups: schedule/retention + S3 storage -->
        <li>
            <div class="kp-card uk-padding">
                <div class="uk-flex uk-flex-right uk-margin-bottom">
                </div>
                <form id="backup-form" class="uk-form-stacked">
                    <div class="uk-grid-medium uk-child-width-1-2@m" uk-grid>
                        <div>
                            <h4 class="kp-view-title uk-margin-bottom">Schedule</h4>
                            <div class="uk-margin">
                                <label class="kp-label" for="backup-schedule">Cron Schedule</label>
                                <input
                                    class="uk-input kp-input kp-mono"
                                    id="backup-schedule"
                                    name="backup_schedule"
                                    type="text"
                                    placeholder="0 2 * * *"
                                    value="${n.backup_schedule??""}">
                                <p class="kp-muted uk-text-small uk-margin-small-top">
                                    Standard 5-field cron expression. Leave blank to disable automatic backups.<br>
                                    Examples: <span class="kp-mono">0 2 * * *</span> (daily at 2am) &nbsp;
                                    <span class="kp-mono">0 */6 * * *</span> (every 6 hours)
                                </p>
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="backup-retain-days">Retain Backups (days)</label>
                                <input
                                    class="uk-input kp-input"
                                    id="backup-retain-days"
                                    name="backup_retain_days"
                                    type="number"
                                    min="1"
                                    max="365"
                                    placeholder="30"
                                    value="${n.backup_retain_days??"30"}">
                                <p class="kp-muted uk-text-small uk-margin-small-top">
                                    Snapshots older than this many days will be pruned automatically after each backup run.
                                </p>
                            </div>
                        </div>
                        <div>
                            <h4 class="kp-view-title uk-margin-bottom">S3 Storage</h4>
                            <div class="uk-margin">
                                <label class="kp-label" for="s3-endpoint">Endpoint URL</label>
                                <input
                                    class="uk-input kp-input kp-mono"
                                    id="s3-endpoint"
                                    name="s3_endpoint"
                                    type="url"
                                    placeholder="https://s3.amazonaws.com"
                                    value="${n.s3_endpoint??""}">
                                <p class="kp-muted uk-text-small uk-margin-small-top">
                                    AWS S3 or any S3-compatible endpoint (Backblaze B2, MinIO, Wasabi, etc.)
                                </p>
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="s3-bucket">Bucket</label>
                                <input
                                    class="uk-input kp-input kp-mono"
                                    id="s3-bucket"
                                    name="s3_bucket"
                                    type="text"
                                    placeholder="my-podnest-backups"
                                    value="${n.s3_bucket??""}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="s3-region">Region</label>
                                <input
                                    class="uk-input kp-input kp-mono"
                                    id="s3-region"
                                    name="s3_region"
                                    type="text"
                                    placeholder="us-east-1"
                                    value="${n.s3_region??""}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="s3-access-key">Access Key ID</label>
                                <input
                                    class="uk-input kp-input kp-mono"
                                    id="s3-access-key"
                                    name="s3_access_key"
                                    type="text"
                                    placeholder="${n.s3_access_key?"saved \u2014 enter a new ID to change":"AKIAIOSFODNN7EXAMPLE"}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="s3-secret-key">Secret Access Key</label>
                                <input
                                    class="uk-input kp-input kp-mono"
                                    id="s3-secret-key"
                                    name="s3_secret_key"
                                    type="password"
                                    placeholder="${n.s3_secret_key?"saved \u2014 enter new value to change":"enter secret key"}"
                                    value="">
                                <p class="kp-muted uk-text-small uk-margin-small-top">
                                    Leave blank to keep the existing key.
                                </p>
                            </div>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top">
                        <button type="submit" class="uk-button kp-btn-primary">
                            <span uk-icon="check"></span> Save Settings
                        </button>
                    </div>
                </form>
            </div>
        </li>

        <!-- notifications: smtp + aws sns -->
        <li>
            <div class="kp-card uk-padding">
                <div class="uk-flex uk-flex-right uk-flex-middle uk-margin-bottom">
                </div>
                <form id="notifications-form" class="uk-form-stacked">
                    <div class="uk-grid-medium uk-child-width-1-2@m" uk-grid>
                        <div>
                            <h4 class="kp-view-title uk-margin-bottom">Email (SMTP)</h4>
                            <div class="uk-margin">
                                <label class="kp-label" for="smtp-host">SMTP Host</label>
                                <input class="uk-input kp-input kp-mono" id="smtp-host" name="smtp_host" type="text"
                                    placeholder="smtp.example.com" value="${i.smtp_host??""}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="smtp-port">Port</label>
                                <input class="uk-input kp-input kp-mono" id="smtp-port" name="smtp_port" type="text"
                                    placeholder="587" value="${i.smtp_port??""}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="smtp-username">Username</label>
                                <input class="uk-input kp-input kp-mono" id="smtp-username" name="smtp_username" type="text"
                                    placeholder="user@example.com" value="${i.smtp_username??""}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="smtp-password">Password</label>
                                <input class="uk-input kp-input kp-mono" id="smtp-password" name="smtp_password" type="password"
                                    placeholder="${i.smtp_password?"saved \u2014 enter new value to change":"enter password"}"
                                    value="">
                                <p class="kp-muted uk-text-small uk-margin-small-top">Leave blank to keep the existing password.</p>
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="smtp-from">From Address</label>
                                <input class="uk-input kp-input kp-mono" id="smtp-from" name="smtp_from" type="email"
                                    placeholder="podnest@example.com" value="${i.smtp_from??""}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label">
                                    <input class="uk-checkbox" type="checkbox" id="smtp-tls" name="smtp_tls"
                                        ${i.smtp_tls==="true"||i.smtp_tls==="1"?"checked":""}>
                                    &nbsp;Use implicit TLS (port 465)
                                </label>
                                <p class="kp-muted uk-text-small uk-margin-small-top">
                                    Unchecked uses STARTTLS (port 587). Check only for port 465 / SSL-only servers.
                                </p>
                            </div>
                        </div>
                        <div>
                            <h4 class="kp-view-title uk-margin-bottom">SMS (AWS SNS)</h4>
                            <div class="uk-margin">
                                <label class="kp-label" for="aws-access-key">Access Key ID</label>
                                <input class="uk-input kp-input kp-mono" id="aws-access-key" name="aws_access_key" type="text"
                                    placeholder="${i.aws_access_key?"saved \u2014 enter a new ID to change":"AKIAIOSFODNN7EXAMPLE"}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="aws-secret-key">Secret Access Key</label>
                                <input class="uk-input kp-input kp-mono" id="aws-secret-key" name="aws_secret_key" type="password"
                                    placeholder="${i.aws_secret_key?"saved \u2014 enter new value to change":"enter secret key"}"
                                    value="">
                                <p class="kp-muted uk-text-small uk-margin-small-top">Leave blank to keep the existing key.</p>
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="aws-region">AWS Region</label>
                                <input class="uk-input kp-input kp-mono" id="aws-region" name="aws_region" type="text"
                                    placeholder="us-east-1" value="${i.aws_region??""}">
                            </div>
                            <div class="uk-margin">
                                <label class="kp-label" for="aws-sns-sender-id">Sender ID <span class="kp-muted">(optional)</span></label>
                                <input class="uk-input kp-input kp-mono" id="aws-sns-sender-id" name="aws_sns_sender_id" type="text"
                                    placeholder="PodNest" value="${i.aws_sns_sender_id??""}">
                                <p class="kp-muted uk-text-small uk-margin-small-top">
                                    Alphanumeric sender name shown on the recipient's phone. Supported in select AWS regions only.
                                </p>
                            </div>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top">
                        <button type="submit" class="uk-button kp-btn-primary">
                            <span uk-icon="check"></span> Save Settings
                        </button>
                    </div>
                </form>
            </div>
        </li>

        <!-- malware: scan history retention + scanner resource caps -->
        <li>
            <div class="kp-card uk-padding">
                <div class="uk-flex uk-flex-right uk-margin-bottom">
                </div>
                <form id="malware-form" class="uk-form-stacked">
                    <p class="kp-muted uk-text-small uk-margin-bottom">
                        Every site's html directory is scanned nightly at midnight with ClamAV and Linux Malware Detect.
                        Scans run one site at a time in a throwaway container.
                    </p>
                    <div class="uk-grid-small uk-child-width-1-3@m" uk-grid>
                        <div>
                            <label class="kp-label" for="malware-retain-days">Retain History (days)</label>
                            <input class="uk-input kp-input" id="malware-retain-days" name="malware_retain_days" type="number"
                                min="1" max="3650" step="1" placeholder="30"
                                value="${r.malware_retain_days||"30"}">
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                Scan results older than this are pruned after each nightly run.
                            </p>
                        </div>
                        <div>
                            <label class="kp-label" for="malware-memory-mb">Scanner Memory (MB)</label>
                            <input class="uk-input kp-input" id="malware-memory-mb" name="malware_memory_mb" type="number"
                                min="512" max="65536" step="1" placeholder="2048"
                                value="${r.malware_memory_mb||"2048"}">
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                ClamAV's signature set alone needs over 1 GB; too low and scans fail out of memory.
                            </p>
                        </div>
                        <div>
                            <label class="kp-label" for="malware-cpus">Scanner CPUs</label>
                            <input class="uk-input kp-input" id="malware-cpus" name="malware_cpus" type="number"
                                min="0.1" max="64" step="0.1" placeholder="1"
                                value="${r.malware_cpus||"1"}">
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                CPU cores the scanner may use. Fractions are allowed (e.g. 0.5).
                            </p>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top">
                        <button type="submit" class="uk-button kp-btn-primary">
                            <span uk-icon="check"></span> Save Settings
                        </button>
                    </div>
                </form>
            </div>
            ${Ui(l)}
        </li>
        <li id="settings-runtimes"></li>
    </ul>
    `;let c=e.querySelector("#kp-settings-pills"),d=e.querySelector("#kp-settings-switcher"),m=k=>{UIkit.switcher(d).show(k),c.querySelectorAll(":scope > li").forEach((f,v)=>f.classList.toggle("kp-pill-active",v===k)),history.replaceState(null,"",k===0?"#settings":`#settings/${sa[k]}`)};c.querySelectorAll(":scope > li > a").forEach(k=>{k.addEventListener("click",f=>{f.preventDefault(),m(parseInt(k.closest("li").dataset.pill,10))})}),m(Math.max(0,sa.indexOf(t.tab))),ji(e.querySelector("#settings-runtimes"),s),a.admin_domain&&ta(a.admin_domain),e.querySelectorAll(".kp-settings-export").forEach(k=>{k.addEventListener("click",async()=>{try{await he("/api/settings/export","podnest-settings.pnm")}catch(f){u.error(f.message)}})}),e.querySelectorAll(".kp-settings-import").forEach(k=>{k.addEventListener("change",async f=>{let v=f.target.files[0];if(v)try{if(!await ge("/api/settings/import",v))return;u.success("Settings imported"),await Mt(e,{tab:location.hash.split("/")[1]},s)}catch(h){u.error(h.message)}finally{f.target.value=""}})}),document.getElementById("settings-form").addEventListener("submit",async k=>{k.preventDefault();let f=k.target.querySelector('[type="submit"]'),v=f.innerHTML;f.disabled=!0,f.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let h=new FormData(k.target),w={admin_domain:h.get("admin_domain").trim()},x={resource_ram_reserve_gb:h.get("resource_ram_reserve_gb").trim(),resource_poll_interval:h.get("resource_poll_interval").trim(),resource_throttle_pct:h.get("resource_throttle_pct").trim(),shutdown_job_timeout:h.get("shutdown_job_timeout").trim()},E=h.get("resource_webhook_url").trim();h.has("clear_webhook")?x.resource_webhook_url="":E&&(x.resource_webhook_url=E);try{await b.put("/settings",w),await b.put("/settings/resources",x),u.success("Settings saved"),ta(w.admin_domain)}catch(y){u.error(y.message)}finally{f.disabled=!1,f.innerHTML=v}}),document.getElementById("backup-form").addEventListener("submit",async k=>{k.preventDefault();let f=k.target.querySelector('[type="submit"]'),v=f.innerHTML;f.disabled=!0,f.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let h=new FormData(k.target),w={backup_schedule:h.get("backup_schedule").trim(),backup_retain_days:h.get("backup_retain_days").trim(),s3_endpoint:h.get("s3_endpoint").trim(),s3_bucket:h.get("s3_bucket").trim(),s3_region:h.get("s3_region").trim()},x=h.get("s3_access_key").trim();x&&(w.s3_access_key=x);let E=h.get("s3_secret_key").trim();E&&(w.s3_secret_key=E);try{await b.put("/settings/backup",w),u.success("Backup settings saved")}catch(y){u.error(y.message)}finally{f.disabled=!1,f.innerHTML=v}}),document.getElementById("notifications-form").addEventListener("submit",async k=>{k.preventDefault();let f=k.target.querySelector('[type="submit"]'),v=f.innerHTML;f.disabled=!0,f.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let h=new FormData(k.target),w={smtp_host:h.get("smtp_host").trim(),smtp_port:h.get("smtp_port").trim(),smtp_username:h.get("smtp_username").trim(),smtp_from:h.get("smtp_from").trim(),smtp_tls:h.get("smtp_tls")?"true":"false",aws_region:h.get("aws_region").trim(),aws_sns_sender_id:h.get("aws_sns_sender_id").trim()},x=h.get("smtp_password").trim();x&&(w.smtp_password=x);let E=h.get("aws_access_key").trim();E&&(w.aws_access_key=E);let y=h.get("aws_secret_key").trim();y&&(w.aws_secret_key=y);try{await b.put("/settings/notifications",w),u.success("Notification settings saved")}catch(S){u.error(S.message)}finally{f.disabled=!1,f.innerHTML=v}});let p=e.querySelector("#malware-deep-form");p.addEventListener("submit",async k=>{k.preventDefault();let f=p.querySelector('[type="submit"]'),v=new FormData(p),h={};for(let[x,E]of v){if(x.startsWith("clear_"))continue;let y=E.trim();Object.hasOwn(It,x)?v.has(`clear_${x}`)?h[`malware_deep_${x}`]="":y&&(h[`malware_deep_${x}`]=y):h[`malware_deep_${x}`]=y}let w=f.innerHTML;f.disabled=!0,f.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';try{if(await b.put("/settings/malware/deep",h),!p.isConnected)return;for(let x of Object.keys(It)){if(!Object.hasOwn(h,`malware_deep_${x}`))continue;let E=!!h[`malware_deep_${x}`];p.elements[x].value="",p.elements[x].placeholder=E?"Saved":"Enter API key",p.elements[`clear_${x}`].checked=!1,p.elements[`clear_${x}`].disabled=!E}u.success("Deep scan settings saved")}catch(x){p.isConnected&&u.error(x.message)}finally{f.disabled=!1,f.innerHTML=w}}),document.getElementById("malware-form").addEventListener("submit",async k=>{k.preventDefault();let f=k.target.querySelector('[type="submit"]'),v=f.innerHTML;f.disabled=!0,f.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let h=new FormData(k.target),w={malware_retain_days:h.get("malware_retain_days").trim(),malware_memory_mb:h.get("malware_memory_mb").trim(),malware_cpus:h.get("malware_cpus").trim()};try{await b.put("/settings/malware",w),u.success("Malware settings saved")}catch(x){u.error(x.message)}finally{f.disabled=!1,f.innerHTML=v}})}async function ji(e,t){try{let s=await b.get("/settings/runtimes");if(t?.aborted||!s)return;let a=document.createElement("div");a.className="uk-grid-small uk-child-width-1-2@m",a.setAttribute("uk-grid","");for(let[n,i]of Object.entries(ze))aa(a,n,i,s,t);e.replaceChildren(a)}catch(s){t?.aborted||(e.innerHTML=N(s.message))}}function aa(e,t,s,a,n){let i=document.createElement("div");i.dataset.family=t;let o=document.createElement("div");o.className="kp-card uk-padding-small",i.append(o);let r=a.filter(p=>p.family===t&&p.state!=="removed");o.innerHTML=`
        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
            <h3 class="kp-view-title uk-margin-remove">${s}</h3>
            <button type="button" class="uk-button kp-btn-ghost kp-btn-sm" data-action="add" uk-tooltip="Add Version">
                <span uk-icon="plus"></span>
            </button>
        </div>
        ${r.length?r.map(p=>`
            <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-top">
                <span class="kp-mono">${g(p.version)}</span>
                <div class="uk-flex uk-flex-middle" style="gap:8px">
                    <label><input type="checkbox" class="uk-checkbox" data-id="${Number(p.id)}" ${p.state==="deprecated"?"checked":""}> Deprecated</label>
                    <button type="button" class="uk-button kp-btn-danger kp-btn-sm" data-action="remove" data-id="${Number(p.id)}" aria-label="Remove ${s} ${g(p.version)}">
                        <span uk-icon="trash"></span>
                    </button>
                </div>
            </div>`).join(""):'<p class="kp-muted uk-text-small">No versions configured</p>'}
        <form class="uk-hidden uk-margin-small-top">
            <div class="uk-flex kp-domain-add-wrap">
                <input class="uk-input kp-input kp-input-sm" name="version" type="text" aria-label="${s} version" required>
                <button type="submit" class="uk-button kp-btn-primary kp-btn-sm">Add</button>
                <button type="button" class="uk-button kp-btn-ghost kp-btn-sm" data-action="cancel">Cancel</button>
            </div>
        </form>`;let l=e.querySelector(`[data-family="${t}"]`);l?l.replaceWith(i):e.append(i);let c=o.querySelector("form"),d=`/settings/runtimes/${t}`,m=async(p,k,f)=>{let v=[...o.querySelectorAll("button, input")];v.forEach(h=>{h.disabled=!0});try{await p()}catch(h){k?.(),u.error(h.message),v.forEach(w=>{w.disabled=!1});return}f&&u.success(f);try{let h=await b.get("/settings/runtimes");!n?.aborted&&h&&aa(e,t,s,h,n)}catch(h){o.innerHTML=N(h.message)}};o.querySelector('[data-action="add"]').addEventListener("click",()=>{c.classList.remove("uk-hidden"),c.elements.version.focus()}),o.querySelector('[data-action="cancel"]').addEventListener("click",()=>{c.reset(),c.classList.add("uk-hidden")}),c.addEventListener("submit",p=>{p.preventDefault();let k=c.elements.version.value;m(()=>b.post(d,{version:k}))}),o.querySelectorAll('input[type="checkbox"]').forEach(p=>{p.addEventListener("change",()=>{let k=p.checked;m(()=>b.put(`${d}/${p.dataset.id}`,{deprecated:k}),()=>{p.checked=!k},k?"Runtime marked deprecated":"Runtime marked active")})}),o.querySelectorAll('[data-action="remove"]').forEach(p=>{p.addEventListener("click",async()=>{p.disabled=!0,await _("Remove Runtime","Existing sites can keep running. Recreation will require an active runtime.")&&!n?.aborted?await m(()=>b.delete(`${d}/${p.dataset.id}`)):p.disabled=!1})})}async function na(e){let t;try{if(t=await b.get("/sites/runtimes"),!t)return}catch(h){u.error(h.message);return}let s=`
        <div id="kp-edit-site-modal" uk-modal>
            <div class="uk-modal-dialog kp-modal uk-modal-body uk-width-large">
                <button class="uk-modal-close-default" type="button" uk-close></button>
                <h3 class="kp-view-title">Edit Site \u2014 ${e.Name}</h3>
                <form id="edit-site-form" class="uk-form-stacked uk-margin-top">
                    <div class="uk-grid-small" uk-grid>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Site Name</label>
                            <input class="uk-input kp-input" name="name" type="text" value="${e.Name}" readonly disabled>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Site Type</label>
                            <select class="uk-select kp-select" name="site_type" id="es-site-type">
                                <option value="1" ${e.SiteType===1||e.SiteType===2?"selected":""}>PHP</option>
                                <option value="3" ${e.SiteType===3?"selected":""}>Static HTML</option>
                                <option value="4" ${e.SiteType===4?"selected":""}>Node.js</option>
                                <option value="5" ${e.SiteType===5?"selected":""}>.NET</option>
                                <option value="7" ${e.SiteType===7?"selected":""}>Python</option>
                                <option value="6" ${e.SiteType===6?"selected":""}>Reverse Proxy</option>
                            </select>
                        </div>
                        <div class="uk-width-1-2@s" id="es-php-version-wrap">
                            <label class="kp-label">PHP Version</label>
                            <select class="uk-select kp-select" name="php_version">
                                ${O(t,"php",e.Runtime?.family==="php"?e.Runtime:null)}
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="es-node-version-wrap">
                            <label class="kp-label">Node.js Version</label>
                            <select class="uk-select kp-select" name="node_version">
                                ${O(t,"node",e.Runtime?.family==="node"?e.Runtime:null)}
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="es-dotnet-version-wrap">
                            <label class="kp-label">.NET Version</label>
                            <select class="uk-select kp-select" name="dotnet_version">
                                ${O(t,"dotnet",e.Runtime?.family==="dotnet"?e.Runtime:null)}
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="es-python-version-wrap">
                            <label class="kp-label">Python Version</label>
                            <select class="uk-select kp-select" name="python_version">
                                ${O(t,"python",e.Runtime?.family==="python"?e.Runtime:null)}
                            </select>
                        </div>
                        <div class="uk-width-1-1 uk-hidden" id="es-start-command-wrap">
                            <label class="kp-label">Start Command</label>
                            <input class="uk-input kp-input" name="start_command" type="text" value="${e.StartCommand||""}">
                        </div>
                        <div class="uk-width-1-1 ${e.SiteType!==1&&e.SiteType!==2?"uk-hidden":""}" id="es-wordpress-wrap">
                            <label><input class="uk-checkbox" type="checkbox" name="install_wordpress" ${e.SiteType===1?"checked":""}> WordPress</label>
                        </div>
                        <div class="uk-width-1-1" id="es-recreate-wrap">
                            <label><input class="uk-checkbox" type="checkbox" name="recreate" checked> Recreate the pod after saving</label>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button type="button" class="uk-button kp-btn-ghost uk-modal-close">Cancel</button>
                        <button type="submit" class="uk-button kp-btn-primary">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>`;document.body.insertAdjacentHTML("beforeend",s);let a=UIkit.modal("#kp-edit-site-modal"),n=document.getElementById("es-site-type"),i=document.getElementById("es-php-version-wrap"),o=document.getElementById("es-node-version-wrap"),r=document.getElementById("es-dotnet-version-wrap"),l=document.getElementById("es-python-version-wrap"),c=document.getElementById("es-start-command-wrap"),d=document.getElementById("es-wordpress-wrap"),m=document.getElementById("edit-site-form"),p=document.getElementById("es-recreate-wrap"),k=m.elements.recreate,f=()=>{let h=Number(n.value),w=ne(h),x=Number(m.elements[`${w}_version`]?.value);k.disabled=h===6||w&&!t.some(E=>E.family===w&&E.id===x),p.classList.toggle("uk-hidden",h===6)};a.show();let v=h=>{i.classList.toggle("uk-hidden",h!==1&&h!==2||h===6),o.classList.toggle("uk-hidden",h!==4),r.classList.toggle("uk-hidden",h!==5),l.classList.toggle("uk-hidden",h!==7),c.classList.toggle("uk-hidden",h!==4&&h!==5&&h!==7),c.querySelector("input").required=h===7,d.classList.toggle("uk-hidden",h!==1)};v(parseInt(n.value)),f(),n.addEventListener("change",()=>v(parseInt(n.value))),m.addEventListener("change",f),m.addEventListener("submit",async h=>{h.preventDefault();let w=h.target.querySelector('[type="submit"]'),x=w.innerHTML;w.disabled=!0,w.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let E=new FormData(h.target),y=parseInt(E.get("site_type")),S=y===1&&E.get("install_wordpress")==="on",$=y===1&&!S?2:y,L=null;$===4&&(L=parseInt(E.get("node_version"))),$===5&&(L=parseInt(E.get("dotnet_version"))),$===7&&(L=parseInt(E.get("python_version")));let q=ne($),B=q?E.get(`${q}_version`):null;if(q&&!B){u.error("No active runtime versions are available for this site type"),w.disabled=!1,w.innerHTML=x;return}let yt=e.Runtime&&$===e.SiteType&&e.Runtime?.family===q&&Number(B)===e.Runtime.id,ai={php_version:q==="php"&&!yt?Number(B):void 0,site_type:$,runtime_version:yt?void 0:L,start_command:E.get("start_command")?.trim()||""};try{if(await b.put(`/sites/${e.ID}`,ai,e.SiteType===2&&$===1?36e4:void 0),a.hide(),document.getElementById("kp-edit-site-modal")?.remove(),E.get("recreate")==="on"){P("Applying Changes","Saving changes and recreating pod...");try{await b.post(`/sites/${e.ID}/recreate`,{install_wordpress:S,prune:window.KP?.user?.role===99}),T(),u.success("Site updated and pod recreated")}catch(wt){T(),u.error("Site saved but pod recreate failed: "+wt.message)}}else u.success("Site updated");C.go("site-detail",{id:String(e.ID)})}catch(wt){u.error(wt.message),w.disabled=!1,w.innerHTML=x}}),document.getElementById("kp-edit-site-modal").addEventListener("hidden",()=>document.getElementById("kp-edit-site-modal")?.remove())}function oa(e){return`
        <div id="backups-panel" data-site-id="${e}">

            <!-- repo config card -->
            <div class="kp-card uk-padding-small uk-margin-bottom">
                <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                    <h3 class="kp-view-title">Backup Destinations</h3>
                    <button class="uk-button kp-btn-primary kp-btn-sm" id="backup-repo-save" uk-tooltip="Save Your Backup Configuration">
                        <span uk-icon="check"></span>
                    </button>
                </div>
                <div class="uk-flex" style="gap:24px;flex-wrap:wrap" id="backup-repo-toggles">
                    <label class="uk-flex uk-flex-middle" style="gap:8px;cursor:pointer">
                        <input type="checkbox" class="uk-checkbox" id="backup-local-enabled">
                        <span class="kp-text">Local</span>
                    </label>
                    <label class="uk-flex uk-flex-middle" style="gap:8px;cursor:pointer">
                        <input type="checkbox" class="uk-checkbox" id="backup-s3-enabled">
                        <span class="kp-text">S3</span>
                    </label>
                </div>
                <p class="kp-muted uk-text-small uk-margin-small-top">
                    Local backups are stored under the site's SFTP home directory and are accessible
                    over SFTP as <span class="kp-mono">backups/local/</span>. S3 requires global S3
                    credentials to be configured under Settings.
                </p>
            </div>

            <!-- backup list card -->
            <div class="kp-card uk-padding-small">
                <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                    <h3 class="kp-view-title">Snapshots</h3>
                    <div class="uk-flex" style="gap:6px">
                        <button class="uk-button kp-btn-primary kp-btn-sm" id="backup-run-btn" uk-tooltip="Run a Manual Backup">
                            <span uk-icon="cloud-upload"></span>
                        </button>
                        <button class="uk-button kp-btn-secondary kp-btn-sm" id="backup-import-btn"
                            uk-toggle="target: #import-backup-modal" uk-tooltip="Import a backup archive">
                            <span uk-icon="upload"></span>
                        </button>
                    </div>
                </div>
                <div id="backup-error-banner"></div>
                <div id="backup-list-wrap">
                    <div uk-spinner="ratio: 0.8" style="color:var(--kp-blue)"></div>
                </div>
            </div>

            <!-- import modal -->
            <div id="import-backup-modal" uk-modal>
                <div class="uk-modal-dialog uk-modal-body">
                    <button class="uk-modal-close-default" type="button" uk-close></button>
                    <h3 class="kp-view-title uk-margin-small-bottom">Import Backup Archive</h3>

                    <!-- target site selector -->
                    <div class="uk-margin-small">
                        <label class="uk-form-label kp-text">Restore To</label>
                        <select class="uk-select kp-input" id="import-target-site"></select>
                    </div>

                    <hr class="uk-divider-small">

                    <!-- upload section -->
                    <h4 class="kp-text uk-margin-small-bottom">Upload Archive</h4>
                    <p class="kp-muted uk-text-small uk-margin-small-bottom">
                        Maximum upload size is <strong>512 MB</strong>. For larger archives, transfer
                        the file to <span class="kp-mono">backups/import/</span> via SFTP and use
                        the <em>Import from SFTP</em> section below.
                    </p>
                    <div class="uk-margin-small">
                        <input type="file" class="uk-input kp-input" id="import-file-input"
                            accept=".tar.gz,.tar.xz,.zip">
                    </div>
                    <button class="uk-button kp-btn-primary kp-btn-sm uk-margin-small-top" id="import-upload-btn">
                        Upload &amp; Restore
                    </button>

                    <hr class="uk-divider-small uk-margin-small">

                    <!-- SFTP section -->
                    <h4 class="kp-text uk-margin-small-bottom">Import from SFTP</h4>
                    <p class="kp-muted uk-text-small uk-margin-small-bottom">
                        Files found in <span class="kp-mono">backups/import/</span> on this site's SFTP.
                    </p>
                    <div id="import-sftp-list">
                        <div uk-spinner="ratio: 0.6" style="color:var(--kp-blue)"></div>
                    </div>
                </div>
            </div>

        </div>`}function Wi(e){if(!e||e.length===0)return'<p class="kp-muted uk-text-small uk-margin-remove">No snapshots yet.</p>';let t=a=>a===2?'<span class="kp-mono" style="color:var(--kp-cyan)">S3</span>':'<span class="kp-mono" style="color:var(--kp-blue)">Local</span>';return`
        <div class="uk-overflow-auto">
        <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
            <thead>
                <tr>
                    <th>Snapshot ID</th>
                    <th>Label</th>
                    <th>Type</th>
                    <th>Size</th>
                    <th>Created</th>
                    <th></th>
                </tr>
            </thead>
            <tbody>${e.map(a=>`
        <tr>
            <td class="kp-mono" style="font-size:0.8rem">${g(a.SnapshotID)}</td>
            <td>${a.Label?g(a.Label):"\u2014"}</td>
            <td>${t(a.BackupType)}</td>
            <td>${D(a.SizeBytes)}</td>
            <td>${new Date(a.Created).toLocaleString()}</td>
            <td>
                <div class="uk-flex" style="gap:6px">
                    <button class="uk-button kp-btn-ghost kp-btn-sm backup-download-btn"
                        data-id="${a.ID}" uk-tooltip="Download backup archive">
                        <span uk-icon="download"></span>
                    </button>
                    <button class="uk-button kp-btn-secondary kp-btn-sm backup-restore-btn"
                        data-id="${a.ID}" uk-tooltip="Restore from this snapshot">
                        <span uk-icon="history"></span>
                    </button>
                    <button class="uk-button kp-btn-danger kp-btn-sm backup-delete-btn"
                        data-id="${a.ID}" uk-tooltip="Delete this snapshot">
                        <span uk-icon="trash"></span>
                    </button>
                </div>
            </td>
        </tr>`).join("")}</tbody>
        </table>
        </div>`}function ia(e,t,s){let a=Date.now()+18e5,n=setInterval(async()=>{try{let i=await b.get(`/sites/${s||t}/backups/restore-status`);(!i?.active||Date.now()>a)&&(clearInterval(n),T(),i?.active?u.error("Import timed out \u2014 check server logs"):i?.error?u.error(`Import failed: ${i.error}`):u.success("Import complete"),await ve(e,t))}catch{Date.now()>a&&(clearInterval(n),T(),u.error("Import status unavailable \u2014 check server logs"))}},3e3)}async function ve(e,t){try{let[s,a]=await Promise.all([b.get(`/sites/${t}/backup-repo`),b.get(`/sites/${t}/backups`)]),n=e.querySelector("#backup-local-enabled"),i=e.querySelector("#backup-s3-enabled");n&&(n.checked=!!s.LocalEnabled),i&&(i.checked=!!s.S3Enabled);let o=e.querySelector("#backup-error-banner");if(o)if(s.last_error){let l=s.last_error_at?` (${new Date(s.last_error_at).toLocaleString()})`:"";o.innerHTML=`
                    <div uk-alert class="uk-alert-warning">
                        <a class="uk-alert-close" uk-close></a>
                        <p><strong>Last scheduled backup failed${l}:</strong> ${g(s.last_error)}</p>
                    </div>`}else o.innerHTML="";let r=e.querySelector("#backup-list-wrap");r&&(r.innerHTML=Wi(a))}catch(s){let a=e.querySelector("#backup-list-wrap");a&&(a.innerHTML=`<p class="kp-muted uk-text-small">Failed to load backups: ${g(s.message)}</p>`)}}function ra(e,t){e.querySelector("#backup-repo-save")?.addEventListener("click",async()=>{let a={local_enabled:e.querySelector("#backup-local-enabled")?.checked??!1,s3_enabled:e.querySelector("#backup-s3-enabled")?.checked??!1};try{await b.put(`/sites/${t}/backup-repo`,a),u.success("Backup destinations saved")}catch(n){u.error(n.message)}}),e.querySelector("#backup-run-btn")?.addEventListener("click",async()=>{try{await b.post(`/sites/${t}/backups`,{label:"manual"})}catch(i){u.error(i.message);return}P("Backup Running","Snapshotting files and database \u2014 this may take a few minutes.");let a=Date.now()+1800*1e3,n=setInterval(async()=>{try{let i=await b.get(`/sites/${t}/backups/backup-status`);(!i?.active||Date.now()>a)&&(clearInterval(n),T(),await ve(e,t),i?.active?u.error("Backup is taking longer than expected \u2014 check server logs for status"):i?.error?u.error(`Backup failed: ${i.error}`):u.success("Backup complete"))}catch{}},4e3)}),e.querySelector("#backup-list-wrap")?.addEventListener("click",async a=>{let n=a.target.closest(".backup-restore-btn");if(n){let r=n.dataset.id;if(!await _("Restore Site","This will restore the site from the selected snapshot. The site will show a maintenance page during the restore. Continue?"))return;try{await b.post(`/sites/${t}/backups/${r}/restore`)}catch(p){u.error(p.message);return}P("Restore Running","Restoring files and database \u2014 the site will return automatically when complete.");let c=Date.now(),d=Date.now()+900*1e3,m=setInterval(async()=>{try{let p=await b.get(`/sites/${t}/backups/restore-status`);(!p?.active||Date.now()>d)&&(clearInterval(m),T(),p?.active?u.error("Restore timed out"):u.success("Restore complete"),await ve(e,t))}catch{}},3e3);return}let i=a.target.closest(".backup-delete-btn");if(i){let r=i.dataset.id;if(!await _("Delete Snapshot","This will permanently remove the snapshot from all configured repositories. This cannot be undone."))return;P("Deleting Snapshot","Removing snapshot data from repositories \u2014 this may take a moment.");try{await b.delete(`/sites/${t}/backups/${r}`),T(),u.success("Snapshot deleted"),await ve(e,t)}catch(c){T(),u.error(c.message)}}let o=a.target.closest(".backup-download-btn");if(o){let r=o.dataset.id,l=`${Date.now().toString(36)}${Math.random().toString(36).slice(2,10)}`,c=`kp_dl_${l}`;P("Preparing Download","Your backup archive is being generated \u2014 this may take a moment depending on site size. Your download will begin automatically. Do not close this tab."),setTimeout(()=>{let d=document.createElement("a");d.href=`/api/sites/${t}/backups/${r}/download?dl=${l}`,d.style.display="none",document.body.appendChild(d),d.click(),document.body.removeChild(d);let m=Date.now(),p=setInterval(()=>{!document.cookie.split(";").some(f=>f.trim().startsWith(`${c}=`))&&Date.now()-m<18e5||(clearInterval(p),document.cookie=`${c}=; Path=/; Max-Age=0`,T())},500)},300);return}});let s=e.querySelector("#import-backup-modal");s&&(UIkit.util.on(s,"beforeshow",async()=>{let a=s.querySelector("#import-target-site");try{let i=await b.get("/sites"),o=Number(t);a.innerHTML=i.map(r=>`<option value="${r.ID}"${Number(r.ID)===o?" selected":""}>${r.Name}</option>`).join("")}catch{a.innerHTML='<option value="">Failed to load sites</option>'}let n=s.querySelector("#import-sftp-list");try{let i=await b.get(`/sites/${t}/backups/import/files`);!i||i.length===0?n.innerHTML='<p class="kp-muted uk-text-small">No files found.</p>':n.innerHTML=i.map(o=>`
                    <div class="uk-flex uk-flex-middle uk-flex-between uk-margin-small-bottom">
                        <span class="kp-mono uk-text-small">${g(o)}</span>
                        <button class="uk-button kp-btn-primary kp-btn-sm import-sftp-btn" data-file="${g(o)}">
                            Restore
                        </button>
                    </div>`).join("")}catch(i){n.innerHTML=`<p class="kp-muted uk-text-small">Failed to list files: ${g(i.message)}</p>`}}),s.querySelector("#import-upload-btn")?.addEventListener("click",async()=>{let a=s.querySelector("#import-file-input"),n=s.querySelector("#import-target-site")?.value;if(!a?.files?.length){u.error("Select an archive file first");return}let i=a.files[0],o=new FormData;o.append("archive",i),o.append("target_site_id",n),UIkit.modal(s).hide(),P("Importing Backup","Uploading and restoring \u2014 this may take several minutes.");try{await fetch(`/api/sites/${t}/backups/import/upload`,{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:o,credentials:"same-origin"}).then(async r=>{if(!r.ok){let l=await r.json().catch(()=>({}));throw new Error(l.error||`HTTP ${r.status}`)}})}catch(r){T(),u.error(r.message);return}ia(e,t,n)}),s.querySelector("#import-sftp-list")?.addEventListener("click",async a=>{let n=a.target.closest(".import-sftp-btn");if(!n)return;let i=n.dataset.file,o=s.querySelector("#import-target-site")?.value;UIkit.modal(s).hide(),P("Importing from SFTP","Restoring archive \u2014 this may take several minutes.");try{await b.post(`/sites/${t}/backups/import/sftp`,{filename:i,target_site_id:parseInt(o,10)})}catch(r){T(),u.error(r.message);return}ia(e,t,o)}))}function At(){return`
        <div class="kp-card uk-padding uk-margin-top" id="basicauth-panel">
            <h3 class="kp-view-title uk-margin-bottom">Basic Auth</h3>
            <p class="kp-muted uk-text-small uk-margin-small-bottom">
                Enforced at the proxy level \u2014 no nginx involvement. All requests to this
                site will require valid credentials before any content is served.
            </p>

            <div class="uk-grid-small uk-margin-bottom" uk-grid>
                <div class="uk-width-1-2@s">
                    <label class="kp-label">
                        <input class="uk-checkbox" type="checkbox" id="ba-enabled">
                        &nbsp;Enable Basic Auth
                    </label>
                </div>
                <div class="uk-width-1-2@s">
                    <label class="kp-label" for="ba-realm">Realm</label>
                    <input class="uk-input kp-input" type="text" id="ba-realm" placeholder="Restricted">
                </div>
            </div>

            <div class="uk-flex uk-flex-right uk-margin-bottom">
                <button class="uk-button kp-btn-primary kp-btn-sm" id="ba-config-save">
                    <span uk-icon="check"></span> Save Settings
                </button>
            </div>

            <hr class="kp-divider">

            <h4 class="kp-label uk-margin-small-bottom">Credentials</h4>
            <div id="ba-users-list" class="uk-margin-small-bottom"></div>

            <div class="uk-grid-small uk-margin-small-top" uk-grid>
                <div class="uk-width-1-3@s">
                    <input class="uk-input kp-input" type="text" id="ba-new-username" placeholder="Username">
                </div>
                <div class="uk-width-1-3@s">
                    <input class="uk-input kp-input" type="password" id="ba-new-password" placeholder="Password">
                </div>
                <div class="uk-width-1-3@s">
                    <button class="uk-button kp-btn-ghost" id="ba-add-user">
                        <span uk-icon="plus"></span> Add / Update
                    </button>
                </div>
            </div>
        </div>`}async function Ie(e,t){let s=e.querySelector("#basicauth-panel");if(s?.isConnected)try{let[a,n]=await Promise.all([b.get(`/sites/${t}/basicauth`),b.get(`/sites/${t}/basicauth/users`)]);if(!s.isConnected||!a)return;let i=s.querySelector("#ba-enabled"),o=s.querySelector("#ba-realm");i&&(i.checked=!!a.Enabled),o&&(o.value=a.Realm??"Restricted"),Oi(s,n??[])}catch(a){s.isConnected&&u.error("Failed to load basic auth settings: "+a.message)}}function Oi(e,t){let s=e.querySelector("#ba-users-list");if(s){if(!t.length){s.innerHTML='<p class="kp-muted uk-text-small">No credentials configured.</p>';return}s.innerHTML=t.map(a=>`
        <div class="uk-flex uk-flex-middle uk-margin-small-bottom ba-user-row" data-uid="${a.id}" style="gap:8px">
            <span class="kp-mono" style="flex:1">${g(a.username)}</span>
            <a href="javascript:void(0);" class="kp-muted ba-delete-btn" uk-icon="trash" uk-tooltip="Remove credential"></a>
        </div>`).join("")}}function Bt(e,t){let s=new AbortController,a={signal:s.signal};e.addEventListener("click",async n=>{if(!n.target.closest("#ba-config-save"))return;let i=e.querySelector("#ba-config-save"),o=i.innerHTML;i.disabled=!0,i.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await b.put(`/sites/${t}/basicauth`,{enabled:e.querySelector("#ba-enabled").checked,realm:e.querySelector("#ba-realm").value.trim()||"Restricted"}),u.success("Basic auth settings saved")}catch(r){u.error(r.message)}finally{i.disabled=!1,i.innerHTML=o}},a),e.addEventListener("click",async n=>{if(!n.target.closest("#ba-add-user"))return;let i=e.querySelector("#ba-new-username").value.trim(),o=e.querySelector("#ba-new-password").value;if(!i||!o){u.error("Username and password are required");return}let r=e.querySelector("#ba-add-user"),l=r.innerHTML;r.disabled=!0,r.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await b.put(`/sites/${t}/basicauth/users`,{username:i,password:o}),u.success(`Credential saved for ${i}`),e.querySelector("#ba-new-username").value="",e.querySelector("#ba-new-password").value="",await Ie(e,t)}catch(c){u.error(c.message)}finally{r.disabled=!1,r.innerHTML=l}},a),e.addEventListener("click",async n=>{let i=n.target.closest(".ba-delete-btn");if(!i)return;let o=i.closest(".ba-user-row")?.dataset.uid;if(o)try{await b.delete(`/sites/${t}/basicauth/users/${o}`),u.success("Credential removed"),await Ie(e,t)}catch(r){u.error(r.message)}},a),e.__basicAuthAbort?.abort(),e.__basicAuthAbort=s}var Me={1:"Nginx",2:"PHP",3:"MariaDB",4:"Redis",5:"Varnish",6:"Proxy Cache"};function Ae(e,t,s){let a=s?Object.entries(s):[];return`
        <div>
            <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                <div class="uk-flex uk-flex-middle" style="gap:10px">
                    <h4 class="kp-view-title uk-margin-remove">${Me[t]}</h4>
                </div>
                <div class="uk-flex" style="gap:8px">
                    <button class="uk-button kp-btn-ghost kp-btn-sm cfg-add-row" data-type="${t}" uk-tooltip="Add a Key">
                        <span uk-icon="plus"></span>
                    </button>
                    <button class="uk-button kp-btn-secondary kp-btn-sm cfg-save" data-type="${t}" data-site="${e}" uk-tooltip="Save the Configuration">
                        <span uk-icon="check"></span>
                    </button>
                    <button class="uk-button kp-btn-ghost kp-btn-sm cfg-reset" data-type="${t}" data-site="${e}" uk-tooltip="Reset to Defaults">
                        <span uk-icon="refresh"></span>
                    </button>
                    <button type="button" class="uk-button kp-btn-ghost kp-btn-sm cfg-export" data-site="${e}" data-type="${t}" uk-tooltip="Export encrypted configuration">
                        <span uk-icon="download"></span>
                    </button>
                    <label class="uk-button kp-btn-ghost kp-btn-sm cfg-import-label" data-type="${t}" data-site="${e}" uk-tooltip="Import encrypted configuration" style="cursor:pointer">
                        <span uk-icon="upload"></span>
                        <input type="file" class="cfg-import-input" accept=".pnm" style="display:none" data-type="${t}" data-site="${e}">
                    </label>
                </div>
            </div>
            <div class="kp-config-grid cfg-rows" data-type="${t}">
                ${a.map(([n,i])=>ye(n,i)).join("")}
            </div>
        </div>`}function ca(e,t){let s=t?.enabled==="true",a=t?Object.entries(t).filter(([n])=>n!=="enabled"):[];return`
        <div>
            <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                <div class="uk-flex uk-flex-middle" style="gap:10px">
                    <h4 class="kp-view-title uk-margin-remove">Varnish</h4>
                </div>
                <div class="uk-flex" style="gap:8px">
                    <button class="uk-button kp-btn-ghost kp-btn-sm cfg-add-row" data-type="5" uk-tooltip="Add a Key">
                        <span uk-icon="plus"></span>
                    </button>
                    <button class="uk-button kp-btn-secondary kp-btn-sm cfg-save" data-type="5" data-site="${e}" uk-tooltip="Save the Configuration">
                        <span uk-icon="check"></span>
                    </button>
                    <button class="uk-button kp-btn-ghost kp-btn-sm cfg-reset" data-type="5" data-site="${e}" uk-tooltip="Reset to Defaults">
                        <span uk-icon="refresh"></span>
                    </button>
                    <button type="button" class="uk-button kp-btn-ghost kp-btn-sm cfg-export" data-site="${e}" data-type="5" uk-tooltip="Export encrypted configuration">
                        <span uk-icon="download"></span>
                    </button>
                    <label class="uk-button kp-btn-ghost kp-btn-sm cfg-import-label" data-type="5" data-site="${e}" uk-tooltip="Import encrypted configuration" style="cursor:pointer">
                        <span uk-icon="upload"></span>
                        <input type="file" class="cfg-import-input" accept=".pnm" style="display:none" data-type="5" data-site="${e}">
                    </label>
                </div>
            </div>

            <!-- enable/disable toggle \u2014 requires pod recreate to take effect -->
            <div class="uk-margin-small-bottom" style="background:var(--kp-surface-2);padding:10px 12px;border-radius:6px">
                <label class="uk-flex uk-flex-middle" style="gap:10px;cursor:pointer">
                    <input type="checkbox" class="uk-checkbox varnish-enabled-toggle" ${s?"checked":""}>
                    <span>Enable Varnish Cache</span>
                    <span class="kp-muted uk-text-small">\u2014 requires pod recreate to take effect</span>
                </label>
            </div>

            <div class="kp-config-grid cfg-rows" data-type="5">
                ${a.map(([n,i])=>ye(n,i)).join("")}
            </div>
        </div>`}function Dt(e,t){let s=t?.enabled==="true",a=t?Object.entries(t).filter(([n])=>n!=="enabled"):[];return`
        <div>
            <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                <div class="uk-flex uk-flex-middle" style="gap:10px">
                    <h4 class="kp-view-title uk-margin-remove">Proxy Cache</h4>
                </div>
                <div class="uk-flex" style="gap:8px">
                    <button class="uk-button kp-btn-ghost kp-btn-sm cfg-add-row" data-type="6" uk-tooltip="Add a Key">
                        <span uk-icon="plus"></span>
                    </button>
                    <button class="uk-button kp-btn-secondary kp-btn-sm cfg-save" data-type="6" data-site="${e}" uk-tooltip="Save the Configuration">
                        <span uk-icon="check"></span>
                    </button>
                    <button class="uk-button kp-btn-ghost kp-btn-sm cfg-reset" data-type="6" data-site="${e}" uk-tooltip="Reset to Defaults">
                        <span uk-icon="refresh"></span>
                    </button>
                    <button type="button" class="uk-button kp-btn-ghost kp-btn-sm cfg-export" data-site="${e}" data-type="6" uk-tooltip="Export encrypted configuration">
                        <span uk-icon="download"></span>
                    </button>
                    <label class="uk-button kp-btn-ghost kp-btn-sm cfg-import-label" data-type="6" data-site="${e}" uk-tooltip="Import encrypted configuration" style="cursor:pointer">
                        <span uk-icon="upload"></span>
                        <input type="file" class="cfg-import-input" accept=".pnm" style="display:none" data-type="6" data-site="${e}">
                    </label>
                </div>
            </div>

            <!-- enable/disable toggle \u2014 applies immediately, no pod recreate -->
            <div class="uk-margin-small-bottom" style="background:var(--kp-surface-2);padding:10px 12px;border-radius:6px">
                <label class="uk-flex uk-flex-middle" style="gap:10px;cursor:pointer">
                    <input type="checkbox" class="uk-checkbox proxycache-enabled-toggle" ${s?"checked":""}>
                    <span>Enable Proxy Cache</span>
                    <span class="kp-muted uk-text-small">\u2014 ttl_mode is fixed or upstream; memory is capped at 256M</span>
                </label>
            </div>

            <div class="kp-config-grid cfg-rows" data-type="6">
                ${a.map(([n,i])=>ye(n,i)).join("")}
            </div>
        </div>`}var Rt={5:".varnish-enabled-toggle",6:".proxycache-enabled-toggle"};function la(e,t,s){e.querySelector(Rt[t]).checked=s.enabled==="true",e.querySelectorAll(`.cfg-rows[data-type="${t}"] .cfg-key`).forEach(a=>{a.value==="enabled"&&a.closest(".kp-config-row").remove()})}function ye(e="",t=""){return`<div class="kp-config-row">
        <div class="kp-config-key">
            <input class="cfg-key" type="text" value="${e}" placeholder="key">
        </div>
        <div class="kp-config-val">
            <input class="cfg-val" type="text" value="${t}" placeholder="value">
        </div>
        <button class="kp-config-del cfg-del-row" title="Remove">
            <span uk-icon="icon: close; ratio: 0.8"></span>
        </button>
    </div>`}function Nt(e,t,s){e.addEventListener("click",a=>{if(a.target.closest(".cfg-add-row")){let n=a.target.closest(".cfg-add-row");e.querySelector(`.cfg-rows[data-type="${n.dataset.type}"]`).insertAdjacentHTML("beforeend",ye())}},{signal:s}),e.addEventListener("click",a=>{a.target.closest(".cfg-del-row")&&a.target.closest(".kp-config-row").remove()},{signal:s}),e.addEventListener("click",async a=>{let n=a.target.closest(".cfg-save");if(!n)return;let{type:i,site:o}=n.dataset,r=e.querySelectorAll(`.cfg-rows[data-type="${i}"] .kp-config-row`),l={};if(r.forEach(c=>{let d=c.querySelector(".cfg-key").value.trim(),m=c.querySelector(".cfg-val").value.trim();d&&(l[d]=m)}),i==="5"){let c=e.querySelector(".varnish-enabled-toggle");l.enabled=c?.checked?"true":"false"}if(i==="6"){let c=e.querySelector(".proxycache-enabled-toggle");l.enabled=c?.checked?"true":"false"}try{await b.put(`/sites/${o}/configs/${i}`,l),u.success(`${Me[i]} config saved`)}catch(c){u.error(c.message)}},{signal:s}),e.addEventListener("click",async a=>{let n=a.target.closest(".cfg-reset");if(!n)return;let{type:i,site:o}=n.dataset;if(await _("Reset Config",`Reset ${Me[i]} config to defaults?`))try{let l=await b.post(`/sites/${o}/configs/${i}/reset`),c=e.querySelector(`.cfg-rows[data-type="${i}"]`);c.innerHTML=Object.entries(l).map(([d,m])=>ye(d,m)).join(""),Rt[i]&&la(e,i,l),u.success(`${Me[i]} reset to defaults`)}catch(l){u.error(l.message)}},{signal:s}),e.addEventListener("click",async a=>{let n=a.target.closest(".cfg-export");if(!n)return;let{site:i,type:o}=n.dataset;try{await he(`/api/sites/${i}/configs/${o}/export`,`${i}-config-${o}.pnm`)}catch(r){u.error(r.message)}},{signal:s}),e.addEventListener("change",async a=>{let n=a.target.closest(".cfg-import-input");if(!n)return;let{type:i,site:o}=n.dataset,r=n.files[0];if(r)try{let l=await ge(`/api/sites/${o}/configs/${i}/import`,r);if(!l)return;let c=e.querySelector(`.cfg-rows[data-type="${i}"]`);c.innerHTML=Object.entries(l).map(([d,m])=>ye(d,m)).join(""),Rt[i]&&la(e,i,l),u.success(`${Me[i]} config imported`)}catch(l){u.error(l.message)}finally{n.value=""}},{signal:s})}function ua(e){return`
        <div id="crons-panel" data-site-id="${e}">
            <div class="kp-card uk-padding-small">
                <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                    <h3 class="kp-view-title">Cron Jobs</h3>
                    <button class="uk-button kp-btn-primary kp-btn-sm" id="cron-add-btn" uk-tooltip="Add Cron Job">
                        <span uk-icon="plus"></span>
                    </button>
                </div>
                <div id="cron-list-wrap">
                    <div uk-spinner="ratio: 0.8" style="color:var(--kp-blue)"></div>
                </div>
            </div>

            <!-- add / edit modal -->
            <div id="cron-modal" uk-modal>
                <div class="uk-modal-dialog kp-modal uk-modal-body uk-width-large">
                    <button class="uk-modal-close-default" type="button" uk-close></button>
                    <h3 class="kp-view-title" id="cron-modal-title">Add Cron Job</h3>
                    <div class="uk-form-stacked uk-margin-top">
                        <div class="uk-grid-small" uk-grid>
                            <input type="hidden" id="cron-modal-id">
                            <div class="uk-width-1-1">
                                <label class="kp-label">Label</label>
                                <input class="uk-input kp-input" type="text" id="cron-modal-label" placeholder="e.g. Daily cleanup">
                            </div>
                            <div class="uk-width-1-1">
                                <label class="kp-label">Command</label>
                                <textarea class="uk-textarea kp-textarea kp-mono" id="cron-modal-command" rows="3"
                                    placeholder="e.g. php /var/www/html/artisan schedule:run"></textarea>
                            </div>
                            <div class="uk-width-1-1">
                                <label class="kp-label">Schedule <span class="kp-muted uk-text-small">(5-field cron expression)</span></label>
                                <input class="uk-input kp-input kp-mono" type="text" id="cron-modal-schedule" placeholder="e.g. 0 3 * * *">
                                <p class="kp-muted uk-text-small uk-margin-small-top uk-margin-remove-bottom" id="cron-schedule-preview"></p>
                            </div>
                            <div class="uk-width-1-1">
                                <label class="uk-flex uk-flex-middle" style="gap:8px;cursor:pointer">
                                    <input type="checkbox" class="uk-checkbox" id="cron-modal-enabled" checked>
                                    <span class="kp-text">Enabled</span>
                                </label>
                            </div>
                        </div>
                        <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                            <button class="uk-button kp-btn-ghost uk-modal-close">Cancel</button>
                            <button class="uk-button kp-btn-primary" id="cron-modal-save">Save</button>
                        </div>
                    </div>
                </div>
            </div>

        </div>`}function pa(e){if(!e||e.length===0)return'<p class="kp-muted uk-text-small uk-margin-remove">No cron jobs configured.</p>';let t=a=>a?new Date(a).toLocaleString():"\u2014";return`
        <div class="uk-overflow-auto">
        <table class="uk-table uk-table-divider uk-table-small uk-table-middle kp-fm-table">
            <thead>
                <tr>
                    <th>Label</th>
                    <th>Schedule</th>
                    <th>Last Run</th>
                    <th>Status</th>
                    <th>Enabled</th>
                    <th></th>
                </tr>
            </thead>
            <tbody>${e.map(a=>`
        <tr>
            <td class="kp-text">${a.Label||'<span class="kp-muted">\u2014</span>'}</td>
            <td class="kp-mono kp-text-sm">${a.Schedule}</td>
            <td class="kp-muted uk-text-small">${t(a.LastRun)}</td>
            <td>
                ${a.LastError?'<span class="kp-badge kp-badge-error">Error</span>':a.LastRun?'<span class="kp-badge kp-badge-success">OK</span>':'<span class="kp-muted uk-text-small">\u2014</span>'}
                ${a.LastOutput||a.LastError?`<a class="kp-cron-detail-btn cron-detail-btn" data-id="${a.ID}" uk-tooltip="View Run Details">
                            <span uk-icon="icon: info; ratio: 0.75"></span>
                        </a>`:""}
            </td>
            <td>
                <input type="checkbox" class="uk-checkbox cron-toggle"
                    data-id="${a.ID}" ${a.Enabled?"checked":""}>
            </td>
            <td>
                <div class="uk-flex kp-cron-actions">
                    <button class="uk-button kp-btn-ghost kp-btn-sm cron-run-btn"
                        data-id="${a.ID}" uk-tooltip="Run Now">
                        <span uk-icon="play"></span>
                    </button>
                    <button class="uk-button kp-btn-ghost kp-btn-sm cron-edit-btn"
                        data-id="${a.ID}" uk-tooltip="Edit">
                        <span uk-icon="pencil"></span>
                    </button>
                    <button class="uk-button kp-btn-danger kp-btn-sm cron-delete-btn"
                        data-id="${a.ID}" uk-tooltip="Delete">
                        <span uk-icon="trash"></span>
                    </button>
                </div>
            </td>
        </tr>`).join("")}</tbody>
        </table>
        </div>`}async function tt(e,t){let s=e.querySelector("#cron-list-wrap");if(s)try{let a=await b.get(`/sites/${t}/crons`);s.innerHTML=pa(a)}catch(a){s.innerHTML=`<p class="kp-muted uk-text-small">Failed to load cron jobs: ${g(a.message)}</p>`}}function ma(e,t){let s=[],a=e.querySelector("#cron-modal"),n=e.querySelector("#cron-modal-title"),i=e.querySelector("#cron-modal-id"),o=e.querySelector("#cron-modal-label"),r=e.querySelector("#cron-modal-command"),l=e.querySelector("#cron-modal-schedule"),c=e.querySelector("#cron-schedule-preview"),d=e.querySelector("#cron-modal-enabled");l?.addEventListener("input",()=>{c.textContent=da(l.value.trim())}),e.querySelector("#cron-add-btn")?.addEventListener("click",()=>{n.textContent="Add Cron Job",i.value="",o.value="",r.value="",l.value="",c.textContent="",d.checked=!0,UIkit.modal(a).show()}),e.querySelector("#cron-modal-save")?.addEventListener("click",async()=>{let m=r.value.trim(),p=l.value.trim();if(!m||!p){u.error("Command and schedule are required");return}let k={label:o.value.trim(),command:m,schedule:p,enabled:d.checked},f=i.value;try{f?(await b.put(`/sites/${t}/crons/${f}`,k),u.success("Cron job updated")):(await b.post(`/sites/${t}/crons`,k),u.success("Cron job created")),UIkit.modal(a).hide(),await tt(e,t),s=await b.get(`/sites/${t}/crons`)}catch(v){u.error(v.message)}}),e.querySelector("#cron-list-wrap")?.addEventListener("click",async m=>{let p=m.target.closest(".cron-detail-btn");if(p){let h=p.dataset.id,w=s.find(E=>String(E.ID)===h);if(!w)return;document.body.insertAdjacentHTML("beforeend",`
                <div id="cron-detail-modal" uk-modal>
                    <div class="uk-modal-dialog kp-modal uk-modal-body uk-width-large">
                        <button class="uk-modal-close-default" type="button" uk-close></button>
                        <h3 class="kp-view-title uk-margin-bottom">Run Details \u2014 ${g(w.Label||String(w.ID))}</h3>
                        <div class="uk-margin-small-bottom">
                            <label class="kp-label">Output</label>
                            <pre class="kp-cron-output">${g(w.LastOutput||"(no output)")}</pre>
                        </div>
                        <div class="uk-margin-small-top">
                            <label class="kp-label">Error</label>
                            <pre class="kp-cron-output kp-cron-output-error">${g(w.LastError||"(no error)")}</pre>
                        </div>
                    </div>
                </div>`);let x=document.getElementById("cron-detail-modal");UIkit.modal(x).show(),x.addEventListener("hidden",()=>x.remove(),{once:!0});return}let k=m.target.closest(".cron-edit-btn");if(k){let h=k.dataset.id,w=s.find(x=>String(x.ID)===h);if(!w)return;n.textContent="Edit Cron Job",i.value=w.ID,o.value=w.Label||"",r.value=w.Command,l.value=w.Schedule,c.textContent=da(w.Schedule),d.checked=w.Enabled,UIkit.modal(a).show();return}let f=m.target.closest(".cron-delete-btn");if(f){let h=f.dataset.id;if(!await _("Delete Cron Job","This will permanently remove the cron job. Continue?"))return;try{await b.delete(`/sites/${t}/crons/${h}`),u.success("Cron job deleted"),await tt(e,t),s=await b.get(`/sites/${t}/crons`)}catch(x){u.error(x.message)}return}let v=m.target.closest(".cron-run-btn");if(v){let h=v.dataset.id;try{await b.post(`/sites/${t}/crons/${h}/run`)}catch(y){u.error(y.message);return}P("Running Cron Job","Executing the job inside the container \u2014 please wait.");let w=null;try{w=(await b.get(`/sites/${t}/crons`)).find(S=>String(S.ID)===h)?.LastRun??null}catch{}let x=Date.now()+300*1e3,E=setInterval(async()=>{try{let y=await b.get(`/sites/${t}/crons`),S=y.find($=>String($.ID)===h);if(!S||S.LastRun!==w||Date.now()>x){clearInterval(E),T(),s=y??[];let $=e.querySelector("#cron-list-wrap");$&&($.innerHTML=pa(y)),S?.LastError?u.error(`Job failed: ${S.LastError}`):u.success("Cron job complete")}}catch{}},2e3);return}}),e.querySelector("#cron-list-wrap")?.addEventListener("change",async m=>{let p=m.target.closest(".cron-toggle");if(!p)return;let k=p.dataset.id;try{await b.patch(`/sites/${t}/crons/${k}/toggle`,{enabled:p.checked}),u.success(p.checked?"Cron job enabled":"Cron job disabled")}catch(f){u.error(f.message),p.checked=!p.checked}}),b.get(`/sites/${t}/crons`).then(m=>{s=m??[]}).catch(()=>{})}function da(e){if(!e)return"";let t=e.trim().split(/\s+/);if(t.length!==5)return"invalid expression";let[s,a,n,i,o]=t;if(e==="* * * * *")return"every minute";if(s!=="*"&&a!=="*"&&n==="*"&&i==="*"&&o==="*")return`daily at ${a.padStart(2,"0")}:${s.padStart(2,"0")}`;if(s!=="*"&&a!=="*"&&n==="*"&&i==="*"&&o!=="*"){let r=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];return`weekly on ${o.split(",").map(c=>r[parseInt(c)]??c).join(", ")} at ${a.padStart(2,"0")}:${s.padStart(2,"0")}`}return s.startsWith("*/")?`every ${s.slice(2)} minutes`:a.startsWith("*/")?`every ${a.slice(2)} hours`:e}function ha(e,t){return`
        <div id="dbtools-panel" data-site-id="${e}">

            <!-- tab pills -->
            <ul class="kp-tab-pills" id="kp-db-pills">
                <li data-tab="db-export"><a href="#"><span uk-icon="icon: download; ratio: 0.85"></span> Export</a></li>
                <li data-tab="db-import"><a href="#"><span uk-icon="icon: upload; ratio: 0.85"></span> Import</a></li>
                ${t===1?'<li data-tab="db-replace"><a href="#"><span uk-icon="icon: search; ratio: 0.85"></span> Search &amp; Replace</a></li>':""}
                <li data-tab="db-tables"><a href="#"><span uk-icon="icon: table; ratio: 0.85"></span> Optimize &amp; Repair</a></li>
            </ul>

            <!-- switcher panels -->
            <ul class="uk-switcher uk-margin-large-bottom" id="kp-db-switcher">

                <!-- export -->
                <li>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">Export</h3>
                            <button class="uk-button kp-btn-primary kp-btn-sm" id="dbtools-dump-btn" uk-tooltip="Download a Database Dump">
                                <span uk-icon="download"></span>
                            </button>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-top">
                            Downloads a gzip-compressed SQL dump of the site's database, including stored routines.
                        </p>
                    </div>
                </li>

                <!-- import -->
                <li>
                    <label class="uk-flex uk-flex-middle" style="gap:8px;cursor:pointer">
                        <input type="checkbox" class="uk-checkbox" id="dbtools-wipe">
                        <span class="kp-text">Wipe the database before importing</span>
                    </label>
                    <p class="kp-muted uk-text-small uk-margin-small-top uk-margin-small-bottom">
                        Without wipe, the dump is merged into the existing database \u2014 tables the dump recreates are
                        replaced, everything else is kept. The site is in maintenance mode while the import runs.
                    </p>

                    <div class="kp-card uk-padding-small uk-margin-bottom">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">Upload Dump</h3>
                            <button class="uk-button kp-btn-primary kp-btn-sm" id="dbtools-upload-btn" uk-tooltip="Upload &amp; Import">
                                <span uk-icon="cloud-upload"></span>
                            </button>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            Accepts <span class="kp-mono">.sql</span> or <span class="kp-mono">.sql.gz</span>. Maximum upload
                            size is <strong>512 MB</strong>. For larger dumps, transfer the file to
                            <span class="kp-mono">backups/import/</span> via SFTP and use <em>Import from SFTP</em> below.
                        </p>
                        <input type="file" class="uk-input kp-input" id="dbtools-file-input" accept=".sql,.gz">
                    </div>

                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">Import from SFTP</h3>
                            <button class="uk-button kp-btn-ghost kp-btn-sm" id="dbtools-sftp-refresh" uk-tooltip="Refresh the SFTP File List">
                                <span uk-icon="refresh"></span>
                            </button>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-bottom">
                            Dumps found in <span class="kp-mono">backups/import/</span> on this site's SFTP.
                        </p>
                        <div id="dbtools-sftp-list">
                            <div uk-spinner="ratio: 0.6" style="color:var(--kp-blue)"></div>
                        </div>
                    </div>
                </li>

                ${t===1?`
                <!-- search-replace (WordPress only) -->
                <li>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">Search &amp; Replace</h3>
                            <div class="uk-flex" style="gap:6px">
                                <button class="uk-button kp-btn-secondary kp-btn-sm" id="dbtools-sr-preview" uk-tooltip="Count Matches Without Changing Anything">
                                    <span uk-icon="search"></span>
                                </button>
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="dbtools-sr-run" uk-tooltip="Run the Search &amp; Replace">
                                    <span uk-icon="play"></span>
                                </button>
                            </div>
                        </div>
                        <div class="uk-grid-small uk-child-width-1-2@s" uk-grid>
                            <div>
                                <label class="uk-form-label kp-text" for="dbtools-sr-search">Search</label>
                                <input class="uk-input kp-input" id="dbtools-sr-search" type="text" maxlength="1024" autocomplete="off">
                            </div>
                            <div>
                                <label class="uk-form-label kp-text" for="dbtools-sr-replace">Replace</label>
                                <input class="uk-input kp-input" id="dbtools-sr-replace" type="text" maxlength="1024" autocomplete="off">
                            </div>
                        </div>
                        <p class="kp-muted uk-text-small uk-margin-small-top">
                            Runs WP-CLI's serialization-safe search-replace across every table in the site's database.
                            Preview first to see how many replacements would be made.
                        </p>
                        <div id="dbtools-sr-result"></div>
                    </div>
                </li>`:""}

                <!-- optimize / repair -->
                <li>
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">Optimize &amp; Repair</h3>
                            <div class="uk-flex" style="gap:6px">
                                <button class="uk-button kp-btn-ghost kp-btn-sm" id="dbtools-tables-refresh" uk-tooltip="Refresh the Table List">
                                    <span uk-icon="refresh"></span>
                                </button>
                                <button class="uk-button kp-btn-primary kp-btn-sm dbtools-maintain-btn" data-action="optimize" uk-tooltip="Optimize the Selected Tables" disabled>
                                    <span uk-icon="bolt"></span>
                                </button>
                                <button class="uk-button kp-btn-secondary kp-btn-sm dbtools-maintain-btn" data-action="repair" uk-tooltip="Repair the Selected Tables" disabled>
                                    <span uk-icon="cog"></span>
                                </button>
                            </div>
                        </div>
                        <div id="dbtools-tables-wrap">
                            <div uk-spinner="ratio: 0.8" style="color:var(--kp-blue)"></div>
                        </div>
                        <div id="dbtools-maintain-result"></div>
                    </div>
                </li>
            </ul>
        </div>`}function ga(e,t){let s=e.querySelector("#dbtools-panel"),a=e.querySelector("#kp-db-pills"),n=e.querySelector("#kp-db-switcher");if(!s||!a||!n)return;let i=s.dataset.siteId,o=[...a.querySelectorAll(":scope > li")],r=(l,c)=>{UIkit.switcher(n).show(l),o.forEach((d,m)=>d.classList.toggle("kp-pill-active",m===l)),c&&history.replaceState(null,"",`#site-detail/${i}/${o[l].dataset.tab}`)};o.forEach((l,c)=>{l.querySelector(":scope > a").addEventListener("click",d=>{d.preventDefault(),r(c,!0)})}),r(Math.max(0,o.findIndex(l=>l.dataset.tab===t)),!1)}function va(e,t){e.querySelector("#dbtools-dump-btn")?.addEventListener("click",()=>{let s=`${Date.now().toString(36)}${Math.random().toString(36).slice(2,10)}`,a=`kp_dl_${s}`;P("Preparing Download","Your database dump is being generated \u2014 your download will begin automatically. Do not close this tab."),setTimeout(()=>{let n=document.createElement("a");n.href=`/api/sites/${t}/db/dump?dl=${s}`,n.style.display="none",document.body.appendChild(n),n.click(),document.body.removeChild(n);let i=Date.now(),o=setInterval(()=>{!document.cookie.split(";").some(l=>l.trim().startsWith(`${a}=`))&&Date.now()-i<18e5||(clearInterval(o),document.cookie=`${a}=; Path=/; Max-Age=0`,T())},500)},300)}),e.querySelector("#dbtools-upload-btn")?.addEventListener("click",async()=>{let s=e.querySelector("#dbtools-file-input");if(!s?.files?.length){u.error("Select a .sql or .sql.gz file first");return}let a=await ka(e);if(a===null)return;let n=new FormData;n.append("dump",s.files[0]),n.append("wipe",a?"1":"0"),P("Importing Database","Uploading and importing \u2014 the site is in maintenance mode until this completes.");try{await fetch(`/api/sites/${t}/db/import/upload`,{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:n,credentials:"same-origin"}).then(async i=>{if(!i.ok){let o=await i.json().catch(()=>({}));throw new Error(o.error||`HTTP ${i.status}`)}})}catch(i){T(),u.error(i.message);return}s.value="",ba(e,t)}),e.querySelector("#dbtools-sftp-list")?.addEventListener("click",async s=>{let a=s.target.closest(".dbtools-sftp-btn");if(!a)return;let n=await ka(e);if(n!==null){P("Importing Database","Importing from SFTP \u2014 the site is in maintenance mode until this completes.");try{await b.post(`/sites/${t}/db/import/sftp`,{filename:a.dataset.file,wipe:n})}catch(i){T(),u.error(i.message);return}ba(e,t)}}),e.querySelector("#dbtools-sr-preview")?.addEventListener("click",()=>fa(e,t,!0)),e.querySelector("#dbtools-sr-run")?.addEventListener("click",()=>fa(e,t,!1)),e.querySelector("#dbtools-tables-wrap")?.addEventListener("change",s=>{s.target.id==="dbtools-tables-all"&&e.querySelectorAll(".dbtools-table-check").forEach(a=>{a.checked=s.target.checked}),Ft(e)}),e.querySelectorAll(".dbtools-maintain-btn").forEach(s=>{s.addEventListener("click",()=>zi(e,t,s.dataset.action))}),e.querySelector("#dbtools-tables-refresh")?.addEventListener("click",()=>Ut(e,t)),Ut(e,t),e.querySelector("#dbtools-sftp-refresh")?.addEventListener("click",()=>Ht(e,t)),Ht(e,t)}async function ka(e){let t=!!e.querySelector("#dbtools-wipe")?.checked;return await _(t?"Wipe & Import Database":"Import Database",t?"Every table, view and routine in this site's database will be dropped before the import. This cannot be undone.":"The dump will be merged into this site's database, replacing any tables it recreates. This cannot be undone.")?t:null}async function Ht(e,t){let s=e.querySelector("#dbtools-sftp-list");if(s)try{let a=await b.get(`/sites/${t}/db/import/files`);if(!a||a.length===0){s.innerHTML='<p class="kp-muted uk-text-small uk-margin-remove">No files found.</p>';return}s.innerHTML=a.map(n=>`
            <div class="uk-flex uk-flex-middle uk-flex-between uk-margin-small-bottom">
                <span class="kp-mono uk-text-small">${g(n)}</span>
                <button class="uk-button kp-btn-primary kp-btn-sm dbtools-sftp-btn" data-file="${g(n)}">
                    Import
                </button>
            </div>`).join("")}catch(a){s.innerHTML=`<p class="kp-muted uk-text-small">Failed to list files: ${g(a.message)}</p>`}}function ba(e,t){let s=Date.now()+18e5,a=setInterval(async()=>{try{let n=await b.get(`/sites/${t}/db/import/status`);(!n?.active||Date.now()>s)&&(clearInterval(a),T(),n?.active?u.error("Import timed out \u2014 check server logs"):n?.error?u.error(`Import failed: ${n.error}`):u.success("Import complete"),await Ht(e,t))}catch{Date.now()>s&&(clearInterval(a),T(),u.error("Import status unavailable \u2014 check server logs"))}},3e3)}async function fa(e,t,s){let a=e.querySelector("#dbtools-sr-search")?.value??"",n=e.querySelector("#dbtools-sr-replace")?.value??"",i=e.querySelector("#dbtools-sr-result");if(!a){u.error("Enter a search term first");return}if(!(!s&&!await _("Run Search & Replace",`Every occurrence of "${a}" in this site's database will be replaced with "${n}". This cannot be undone \u2014 download a dump first if unsure.`))){P(s?"Previewing Search & Replace":"Running Search & Replace","Scanning every table in the site's database \u2014 this may take a while on large sites.");try{let o=await b.post(`/sites/${t}/db/search-replace`,{search:a,replace:n,dry_run:s},18e5);T();let r=o?.count??0,l=s?`${r} replacement${r===1?"":"s"} would be made`:`${r} replacement${r===1?"":"s"} made`;i&&(i.innerHTML=`<p class="kp-text uk-text-small uk-margin-small-top uk-margin-remove-bottom">${g(l)}</p>`),s||u.success(l)}catch(o){T(),u.error(o.message)}}}async function Ut(e,t){let s=e.querySelector("#dbtools-tables-wrap");if(s){try{let a=await b.get(`/sites/${t}/db/tables`);if(!a||a.length===0){s.innerHTML='<p class="kp-muted uk-text-small uk-margin-remove">No tables found.</p>',Ft(e);return}let n=a.map(i=>`
            <tr>
                <td><input class="uk-checkbox dbtools-table-check" type="checkbox" value="${g(i.name)}"></td>
                <td class="kp-mono" style="font-size:0.8rem">${g(i.name)}</td>
                <td>${g(i.engine||"\u2014")}</td>
                <td class="uk-visible@s">${Number(i.rows).toLocaleString()}</td>
                <td>${D(i.size)}</td>
            </tr>`).join("");s.innerHTML=`
            <div class="uk-overflow-auto">
            <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
                <thead>
                    <tr>
                        <th class="uk-table-shrink">
                            <input class="uk-checkbox" type="checkbox" id="dbtools-tables-all" uk-tooltip="Select All">
                        </th>
                        <th>Table</th>
                        <th>Engine</th>
                        <th class="uk-visible@s">Rows</th>
                        <th>Size</th>
                    </tr>
                </thead>
                <tbody>${n}</tbody>
            </table>
            </div>`}catch(a){s.innerHTML=`<p class="kp-muted uk-text-small">Failed to list tables: ${g(a.message)}</p>`}Ft(e)}}function Ft(e){let t=[...e.querySelectorAll(".dbtools-table-check")],s=t.filter(n=>n.checked).length,a=e.querySelector("#dbtools-tables-all");a&&(a.checked=s>0&&s===t.length,a.indeterminate=s>0&&s<t.length),e.querySelectorAll(".dbtools-maintain-btn").forEach(n=>{n.disabled=s===0})}async function zi(e,t,s){let a=[...e.querySelectorAll(".dbtools-table-check:checked")].map(r=>r.value);if(a.length===0)return;let n=s==="repair"?"Repair":"Optimize";if(!await _(`${n} Tables`,`${n} ${a.length} table${a.length===1?"":"s"}? Tables may be briefly locked while this runs.`))return;P(`${n} Running`,`Running ${s} on ${a.length} table${a.length===1?"":"s"} \u2014 this may take a while on large tables.`);let o=e.querySelector("#dbtools-maintain-result");try{let r=await b.post(`/sites/${t}/db/tables/maintain`,{action:s,tables:a},18e5);T(),o&&(o.innerHTML=`<pre class="kp-cron-output uk-margin-small-top">${g(r?.output||"(no output)")}</pre>`),u.success(`${n} complete`)}catch(r){T(),u.error(r.message)}await Ut(e,t)}var z="";function $a(e){return`
        <div class="kp-card uk-padding uk-margin-top" id="fm-root" data-site="${e}">
            <div class="uk-flex uk-flex-middle uk-flex-between uk-margin-bottom" style="gap:8px;flex-wrap:wrap">
                <nav id="fm-breadcrumb" class="kp-fm-breadcrumb uk-text-small"></nav>
                <div class="uk-flex" style="gap:8px;flex-wrap:wrap">
                    <button class="uk-button kp-btn-ghost kp-btn-sm" id="fm-new-file" uk-tooltip="New File"><span uk-icon="file-edit"></span></button>
                    <button class="uk-button kp-btn-ghost kp-btn-sm" id="fm-new-dir" uk-tooltip="New Folder"><span uk-icon="folder"></span></button>
                    <label class="uk-button kp-btn-ghost kp-btn-sm" style="cursor:pointer" uk-tooltip="Upload">
                        <span uk-icon="upload"></span>
                        <input type="file" id="fm-upload" multiple style="display:none">
                    </label>
                    <button class="uk-button kp-btn-ghost kp-btn-sm" id="fm-refresh" uk-tooltip="Refresh"><span uk-icon="refresh"></span></button>
                </div>
            </div>
            <div id="fm-list"></div>
        </div>`}function Ki(){let e=z?z.split("/"):[],t="",s=['<a href="#" data-path="">html</a>'];for(let a of e)t=t?t+"/"+a:a,s.push(`<span class="kp-fm-sep">/</span><a href="#" data-path="${g(t)}">${g(a)}</a>`);return s.join("")}function Vi(e){let t=new Date(e);return isNaN(t)?"":t.toLocaleString(void 0,{year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}function ya(e){return e==="d"?"folder":e==="l"?"link":"file-text"}function we(e,t){return e?e+"/"+t:t}var wa=new Set(["php","js","jsx","ts","tsx","css","scss","sass","less","html","htm","xml","json","txt","md","markdown","yml","yaml","ini","conf","cnf","toml","env","sh","bash","sql","log","csv","tsv","svg","htaccess","gitignore","lock","map"]);function Ji(e,t){if(t)return!1;let s=e.lastIndexOf(".");return e.startsWith(".")&&s===0?wa.has(e.slice(1).toLowerCase()):s>=0&&wa.has(e.slice(s+1).toLowerCase())}function Gi(e){if(!e||!e.length)return V("folder","This folder is empty");let t=document.getElementById("fm-root").dataset.site;return`
        <table class="uk-table uk-table-divider uk-table-small uk-table-middle kp-fm-table">
            <thead>
                <tr>
                    <th>Name</th><th>Size</th><th>Perms</th><th>Modified</th><th></th>
                </tr>
            </thead>
            <tbody>${e.map(a=>{let n=we(z,a.name),i=a.is_dir,o=Ji(a.name,i),r=i?`<a href="#" class="fm-nav" data-path="${g(n)}"><span uk-icon="icon: ${ya(a.type)}; ratio: 0.9"></span> ${g(a.name)}</a>`:`<span><span uk-icon="icon: ${ya(a.type)}; ratio: 0.9"></span> ${g(a.name)}</span>`;return`
            <tr data-path="${g(n)}" data-name="${g(a.name)}" data-dir="${i?1:0}" data-mode="${g(a.mode)}">
                <td class="kp-fm-name">${r}</td>
                <td class="uk-text-nowrap">${D(a.size,i)}</td>
                <td><code class="kp-mono">${g(a.mode)}</code></td>
                <td class="uk-text-nowrap uk-text-small kp-muted">${Vi(a.mod_time)}</td>
                <td class="uk-text-right uk-text-nowrap">
                    ${o?`<button class="kp-fm-act fm-edit" data-path="${g(n)}" uk-tooltip="Edit"><span uk-icon="icon: pencil; ratio: 0.85"></span></button>`:""}
                    ${i?"":`<a class="kp-fm-act fm-download" href="/api/sites/${t}/files/download?path=${encodeURIComponent(n)}" uk-tooltip="Download"><span uk-icon="icon: download; ratio: 0.85"></span></a>`}
                    <button class="kp-fm-act fm-chmod" uk-tooltip="Permissions"><span uk-icon="icon: settings; ratio: 0.85"></span></button>
                    <button class="kp-fm-act fm-rename" uk-tooltip="Rename / Move"><span uk-icon="icon: move; ratio: 0.85"></span></button>
                    <button class="kp-fm-act fm-copy" uk-tooltip="Copy"><span uk-icon="icon: copy; ratio: 0.85"></span></button>
                    <button class="kp-fm-act fm-delete" uk-tooltip="Delete"><span uk-icon="icon: trash; ratio: 0.85"></span></button>
                </td>
            </tr>`}).join("")}</tbody>
        </table>`}var jt=new WeakMap;async function j(e,t){let s=e.querySelector("#fm-list"),a=e.querySelector("#fm-breadcrumb");if(!s?.isConnected)return;let n={};jt.set(s,n),s.innerHTML=Oe(),a&&(a.innerHTML=Ki());try{let i=await b.get(`/sites/${t}/files?path=${encodeURIComponent(z)}`);s.isConnected&&jt.get(s)===n&&i&&(s.innerHTML=Gi(i))}catch(i){s.isConnected&&jt.get(s)===n&&(s.innerHTML=N("Failed to list files: "+i.message))}}function xa(e,t,s){z=s||"",j(e,t)}function Be(e,t,s=""){return new Promise(a=>{let n="fm-prompt-modal";document.getElementById(n)?.remove();let i=document.createElement("div");i.id=n,i.setAttribute("uk-modal",""),i.innerHTML=`
            <div class="uk-modal-dialog uk-modal-body kp-modal">
                <h3 class="uk-modal-title">${g(e)}</h3>
                <label class="kp-label uk-margin-small-bottom">${g(t)}</label>
                <input class="uk-input kp-input" id="fm-prompt-input" value="${g(s)}" autocomplete="off">
                <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                    <button class="uk-button kp-btn-ghost uk-modal-close">Cancel</button>
                    <button class="uk-button kp-btn-primary" id="fm-prompt-ok">OK</button>
                </div>
            </div>`,document.body.appendChild(i),window.UIkit&&UIkit.icon(i);let o=UIkit.modal(i),r=i.querySelector("#fm-prompt-input"),l=!1,c=d=>{l||(l=!0,a(d),o.hide())};i.querySelector("#fm-prompt-ok").addEventListener("click",()=>c(r.value.trim()||null)),r.addEventListener("keydown",d=>{d.key==="Enter"&&(d.preventDefault(),c(r.value.trim()||null))}),UIkit.util.on(i,"hidden",()=>{l||(l=!0,a(null)),i.remove()}),o.show(),setTimeout(()=>r.focus(),50)})}async function Xi(e,t,s){let a=we(s,t.name),n=await fetch(`/api/sites/${e}/files/upload?path=${encodeURIComponent(a)}`,{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:t}),i=n.status===204?null:await n.json().catch(()=>null);if(!n.ok)throw new Error(i?.error||`HTTP ${n.status}`)}function Ea(e,t){z="",e.addEventListener("click",s=>{let a=s.target.closest("#fm-breadcrumb a");if(a){s.preventDefault(),xa(e,t,a.dataset.path);return}let n=s.target.closest(".fm-nav");if(n){s.preventDefault(),xa(e,t,n.dataset.path);return}let i=s.target.closest(".fm-edit");if(i){s.preventDefault(),Zi(e,t,i.dataset.path,i.dataset.path.split("/").pop());return}}),e.querySelector("#fm-new-file")?.addEventListener("click",async()=>{let s=z,a=await Be("New File","File name");if(!(!a||!e.isConnected))try{await b.post(`/sites/${t}/files/file`,{path:we(s,a)}),j(e,t)}catch(n){u.error(n.message)}}),e.querySelector("#fm-new-dir")?.addEventListener("click",async()=>{let s=z,a=await Be("New Folder","Folder name");if(!(!a||!e.isConnected))try{await b.post(`/sites/${t}/files/dir`,{path:we(s,a)}),j(e,t)}catch(n){u.error(n.message)}}),e.querySelector("#fm-upload")?.addEventListener("change",async s=>{let a=z,n=[...s.target.files];if(n.length)try{for(let i of n)await Xi(t,i,a);u.success(n.length===1?"File uploaded":`${n.length} files uploaded`),j(e,t)}catch(i){u.error(i.message)}finally{s.target.value=""}}),e.querySelector("#fm-refresh")?.addEventListener("click",()=>j(e,t)),e.addEventListener("click",async s=>{let a=s.target.closest("tr[data-path]");if(!a)return;let n=z,i=a.dataset.path,o=a.dataset.name;if(s.target.closest(".fm-chmod")){let r=await Be("Permissions",`Octal mode for "${o}"`,a.dataset.mode);if(!r||!e.isConnected)return;try{await b.patch(`/sites/${t}/files/chmod`,{path:i,mode:r}),j(e,t)}catch(l){u.error(l.message)}return}if(s.target.closest(".fm-rename")){let r=await Be("Rename / Move","New path (relative to current folder)",o);if(!r||r===o||!e.isConnected)return;try{await b.post(`/sites/${t}/files/move`,{src:i,dst:we(n,r)}),j(e,t)}catch(l){u.error(l.message)}return}if(s.target.closest(".fm-copy")){let r=await Be("Copy","Destination name",o+"-copy");if(!r||!e.isConnected)return;try{await b.post(`/sites/${t}/files/copy`,{src:i,dst:we(n,r)}),j(e,t)}catch(l){u.error(l.message)}return}if(s.target.closest(".fm-delete")){if(!await _("Delete",`Delete "${o}"? This cannot be undone.`)||!e.isConnected)return;try{await b.delete(`/sites/${t}/files?path=${encodeURIComponent(i)}`),j(e,t)}catch(l){u.error(l.message)}return}})}var st=null;function Sa(e){if(document.querySelector(`link[href="${e}"]`))return;let t=document.createElement("link");t.rel="stylesheet",t.href=e,document.head.appendChild(t)}function Wt(e){return new Promise((t,s)=>{let a=document.querySelector(`script[src="${e}"]`);if(a){if(a.dataset.loaded)return t();a.addEventListener("load",()=>t()),a.addEventListener("error",()=>s(new Error("failed to load "+e)));return}let n=document.createElement("script");n.src=e,n.addEventListener("load",()=>{n.dataset.loaded="1",t()}),n.addEventListener("error",()=>s(new Error("failed to load "+e))),document.head.appendChild(n)})}function Yi(){if(st)return st;let e="/static/vendor/codemirror";return Sa(`${e}/lib/codemirror.css`),Sa(`${e}/theme/material-darker.css`),st=Wt(`${e}/lib/codemirror.js`).then(()=>Promise.all([Wt(`${e}/mode/meta.js`),Wt(`${e}/addon/mode/loadmode.js`)])).then(()=>{window.CodeMirror.modeURL=`${e}/mode/%N/%N.js`}),st}function Qi(e){let t=window.CodeMirror.findModeByFileName(e);return t?t.mode:null}async function Zi(e,t,s,a){let n;try{n=await b.get(`/sites/${t}/files/content?path=${encodeURIComponent(s)}`)}catch(k){let f=/too large/i.test(k.message)?"File is too large to edit \u2014 download it instead.":/binary/i.test(k.message)?"Binary file \u2014 download it instead of editing.":k.message;u.error(f);return}try{await Yi()}catch(k){u.error("Editor failed to load: "+k.message);return}if(!e.isConnected||!n)return;let i="fm-editor-modal";document.getElementById(i)?.remove();let o=document.createElement("div");o.id=i,o.setAttribute("uk-modal",""),o.innerHTML=`
        <div class="uk-modal-dialog kp-modal kp-fm-editor-dialog">
            <div class="uk-flex uk-flex-middle uk-flex-between uk-padding-small">
                <h3 class="uk-modal-title uk-margin-remove"><span uk-icon="file-text"></span> ${g(a)} <span id="fm-ed-dirty" class="kp-muted uk-text-small" hidden>\u2022 unsaved</span></h3>
                <div class="uk-flex" style="gap:8px">
                    <button class="uk-button kp-btn-primary kp-btn-sm" id="fm-ed-save"><span uk-icon="icon: check; ratio: 0.85"></span> Save</button>
                    <button class="uk-button kp-btn-ghost kp-btn-sm uk-modal-close"><span uk-icon="icon: close; ratio: 0.85"></span></button>
                </div>
            </div>
            <div class="kp-fm-editor-body">
                <textarea id="fm-ed-area"></textarea>
            </div>
        </div>`,document.body.appendChild(o),window.UIkit&&UIkit.icon(o);let r=UIkit.modal(o,{bgClose:!1,escClose:!0}),l=o.querySelector("#fm-ed-dirty"),c=null,d=!0,m=k=>{d=!k,l.hidden=!k};UIkit.util.on(o,"shown",()=>{if(c)return;c=window.CodeMirror.fromTextArea(o.querySelector("#fm-ed-area"),{value:n.content,lineNumbers:!0,theme:"material-darker",indentUnit:4,lineWrapping:!1,extraKeys:{"Ctrl-S":p,"Cmd-S":p,"Ctrl-F":"findPersistent","Ctrl-/":"toggleComment"}}),c.setValue(n.content),c.on("change",()=>m(!0));let k=Qi(a);k&&(c.setOption("mode",k),window.CodeMirror.autoLoadMode(c,k)),setTimeout(()=>c.refresh(),30)}),UIkit.util.on(o,"hidden",()=>o.remove());async function p(){if(!c)return;let k=o.querySelector("#fm-ed-save"),f=k.innerHTML;k.disabled=!0,k.innerHTML='<div uk-spinner="ratio: 0.6"></div>';try{await b.put(`/sites/${t}/files/content`,{path:s,content:c.getValue()}),m(!1),u.success("Saved"),j(e,t)}catch(v){u.error(v.message)}finally{k.disabled=!1,k.innerHTML=f}}o.querySelector("#fm-ed-save").addEventListener("click",p),UIkit.util.on(o,"beforehide",k=>{!d&&!window.confirm("Discard unsaved changes?")&&k.preventDefault()}),r.show()}function Ot(e,t){return`
        <div>
            <div class="kp-log-controls">
                <select class="uk-select kp-select" id="log-container" style="width:140px;height:38px">
                    ${t===6?'<option value="access">Access Log</option><option value="waf">WAF Log</option>':`<option value="access">Access</option>
            <option value="nginx">Nginx</option>
                    ${(()=>{switch(t){case 1:case 2:return'<option value="php">PHP-FPM</option>';case 4:return'<option value="app">Node.js</option>';case 5:return'<option value="app">.NET</option>';case 7:return'<option value="app">Python</option>';default:return""}})()}
                    <option value="waf">WAF Log</option>`}
                </select>
                <select class="uk-select kp-select" id="log-tail" style="width:120px;height:38px">
                    <option value="100">100 lines</option>
                    <option value="250">250 lines</option>
                    <option value="500">500 lines</option>
                    <option value="1000">1000 lines</option>
                </select>
                <button class="uk-button kp-btn-secondary kp-btn-sm" id="log-connect" uk-tooltip="Start Tailing the Logs">
                    <span uk-icon="play"></span>
                </button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="log-disconnect" disabled uk-tooltip="Stop Tailing the Logs">
                    <span uk-icon="ban"></span>
                </button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="log-clear" uk-tooltip="Clear the Logs">
                    <span uk-icon="trash"></span>
                </button>
                <label style="font-size:0.82rem;color:var(--kp-text-dim);display:flex;align-items:center;gap:6px">
                    <input type="checkbox" class="uk-checkbox" id="log-autoscroll" checked>
                    Auto-scroll
                </label>
            </div>
            <div class="kp-log-header">
                <div class="kp-log-dot kp-log-dot-red"></div>
                <div class="kp-log-dot kp-log-dot-yellow"></div>
                <div class="kp-log-dot kp-log-dot-green"></div>
                <span style="font-size:0.72rem;color:var(--kp-text-dim);margin-left:8px" id="log-status">Disconnected</span>
            </div>
            <div class="kp-log-wrap" id="log-output"></div>
        </div>`}function La(e,t,s){let a=null,n=e.querySelector("#log-output"),i=e.querySelector("#log-connect"),o=e.querySelector("#log-disconnect"),r=e.querySelector("#log-clear"),l=e.querySelector("#log-autoscroll"),c=e.querySelector("#log-status");function d(p){for(p.split(`
`).forEach(k=>{if(!k)return;let f=document.createElement("div");f.className=k.match(/WAF BLOCK/i)?"kp-log-line-err":k.match(/WAF DETECT/i)?"kp-log-line-warn":k.match(/error|crit|emerg/i)?"kp-log-line-err":k.match(/warn/i)?"kp-log-line-warn":k.match(/info|notice/i)?"kp-log-line-info":"",f.textContent=k,n.appendChild(f)});n.childElementCount>2e3;)n.removeChild(n.firstChild);l.checked&&(n.scrollTop=n.scrollHeight)}function m(){let p=a;a=null,p&&p.readyState<WebSocket.CLOSING&&p.close(),i.disabled=!1,o.disabled=!0,c&&(c.textContent="Disconnected")}i.addEventListener("click",()=>{m();let p=e.querySelector("#log-container").value,k=e.querySelector("#log-tail").value,f=location.protocol==="https:"?"wss":"ws",v=p==="waf"?`${f}://${location.host}/api/sites/${t}/logs/waf?tail=${k}`:p==="proxy"?`${f}://${location.host}/api/sites/${t}/logs/proxy?tail=${k}`:p==="access"?`${f}://${location.host}/api/sites/${t}/logs/proxy?tail=${k}`:`${f}://${location.host}/api/sites/${t}/logs?container=${p}&tail=${k}`,h=new WebSocket(v);a=h,h.onopen=()=>{a===h&&(i.disabled=!0,o.disabled=!1,c&&(c.textContent=`Connected \u2014 ${p}`))},h.onmessage=w=>{a===h&&d(w.data)},h.onclose=()=>{a===h&&m()}}),o.addEventListener("click",m),r.addEventListener("click",()=>{n.innerHTML=""}),e.querySelector("#log-container").addEventListener("change",()=>{a&&a.readyState===WebSocket.OPEN&&(m(),i.click())}),s.addEventListener("abort",m,{once:!0})}var eo=50;function Ta(e){let t=[e.fname,e.lname].filter(Boolean).join(" ");return t?`${e.uname} (${t})`:e.uname}function zt(){return`
        <div class="kp-card uk-padding uk-margin-top" id="managers-panel">
            <h3 class="kp-view-title uk-margin-bottom">Managers</h3>
            <p class="kp-muted uk-text-small uk-margin-small-bottom">
                Assigned managers have the same rights as the site owner on this site.
            </p>
            <p class="uk-text-small uk-margin-small-bottom">
                <span class="kp-label">Owner</span>&nbsp;<span id="mgr-owner">-</span>
            </p>
            <label class="kp-label" for="mgr-select">Assigned Managers</label>
            <select multiple class="uk-select kp-select" id="mgr-select" size="8"></select>
            <p class="kp-muted uk-text-small uk-margin-small-top">Hold Ctrl or Cmd to select more than one.</p>
            <div class="uk-flex uk-flex-right uk-margin-top">
                <button class="uk-button kp-btn-primary kp-btn-sm" id="mgr-save">
                    <span uk-icon="check"></span> Save Managers
                </button>
            </div>
        </div>`}async function Kt(e,t){let s=e.querySelector("#managers-panel");if(s)try{let[a,n]=await Promise.all([b.get(`/sites/${t}/managers`),b.get("/users")]),i=Array.isArray(n)?n:[],o=i.find(l=>l.id===a.owner_id);s.querySelector("#mgr-owner").textContent=o?Ta(o):`User ${a.owner_id}`;let r=new Set(a.uids??[]);s.querySelector("#mgr-select").innerHTML=i.filter(l=>l.role===eo&&!l.blocked&&l.id!==a.owner_id).map(l=>`<option value="${l.id}" ${r.has(l.id)?"selected":""}>${g(Ta(l))}</option>`).join("")}catch(a){u.error("Failed to load site managers: "+a.message)}}function Vt(e,t){e.querySelector("#mgr-save")?.addEventListener("click",async()=>{let s=[...e.querySelectorAll("#mgr-select option:checked")].map(a=>parseInt(a.value,10));try{await b.put(`/sites/${t}/managers`,{uids:s}),u.success("Site managers saved")}catch(a){u.error(a.message)}})}function to(e){switch(e){case"valid":return'<span class="kp-ssl-valid" uk-icon="icon: lock; ratio: 0.85" uk-tooltip="Valid SSL certificate"></span>';case"self-signed":return'<span class="kp-ssl-self-signed" uk-icon="icon: lock; ratio: 0.85" uk-tooltip="Self-signed certificate"></span>';case"expired":return'<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="Expired certificate"></span>';case"mismatch":return'<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="Certificate does not match this domain"></span>';default:return'<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="No SSL certificate"></span>'}}async function Ca(e,t){try{let s=await b.get(`/ssl-status?domain=${encodeURIComponent(e)}`),a=document.getElementById(`ssl-icon-${t}`);if(a&&(a.outerHTML=to(s.status)),s.status==="none"){let n=document.getElementById(`domain-link-${t}`);n&&(n.href=`http://${e}`)}}catch{}}function _a(e){e.forEach(t=>Ca(t.Domain,t.ID))}function qa(e,t,s,a=0,n=null,i=[]){let o=e.SiteType!==3&&e.PMAPort>0;return`
        <div class="uk-grid-medium" uk-grid>
            <div class="uk-width-1-2@m">
                <div class="kp-card uk-padding-small">
                    <h3 class="kp-view-title uk-margin-bottom">Site Info</h3>
                    <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
                        <tbody>
                            <tr><td class="kp-muted">Name</td><td>${e.Name}</td></tr>
                            ${n?`<tr><td class="kp-muted">Parent</td><td><a href="javascript:void(0)" data-action="manage" data-id="${a}" style="color:var(--kp-cyan)">${n}</a></td></tr>`:""}
                            <tr><td class="kp-muted">Internal Port</td><td>:${e.Port}</td></tr>
                            <tr><td class="kp-muted">Type</td><td>${J(e.SiteType)}</td></tr>
                            <tr><td class="kp-muted">Version</td><td>${G(e)}</td></tr>
                            <tr><td class="kp-muted">Status</td><td>${ae(e.SiteStatus)}</td></tr>
                            <tr><td class="kp-muted">Containers</td><td><div id="sd-health-badges" class="kp-health-badges"></div></td></tr>
                            <tr><td class="kp-muted">Created</td><td>${new Date(e.Created).toLocaleString()}</td></tr>
                        </tbody>
                    </table>
                </div>
                
                ${i.length?`
                <div class="kp-card uk-padding-small uk-margin-small-top">
                    <h3 class="kp-view-title uk-margin-bottom">Site Sync</h3>
                    <p class="kp-muted uk-text-small uk-margin-remove-bottom">
                        Push files and/or database from this site onto its parent or one of its clones.
                    </p>
                    <div class="uk-flex uk-margin-small-top" style="gap:8px">
                        <button class="uk-button kp-btn-secondary kp-btn-sm" id="sync-push-btn">
                            <span uk-icon="cloud-upload"></span> Push Site
                        </button>
                    </div>
                </div>`:""}

                ${o?`
                <div class="kp-card uk-padding-small uk-margin-small-top">
                    <h3 class="kp-view-title uk-margin-bottom">phpMyAdmin</h3>
                    <p class="kp-muted uk-text-small uk-margin-remove-bottom">
                        Opens a secure time-limited session. Link expires after 10 minutes or first use.
                    </p>
                    <div class="uk-margin-small-top">
                        <button class="uk-button kp-btn-secondary kp-btn-sm" id="pma-open-btn">
                            <span uk-icon="database"></span> Open phpMyAdmin
                        </button>
                    </div>
                </div>`:""}
                
            </div>

            <div class="uk-width-1-2@m">

                <div class="kp-card uk-padding-small">
                    <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                        <h3 class="kp-view-title uk-margin-bottom">Domains</h3>
                        <button class="uk-button kp-btn-secondary kp-btn-sm" id="domain-add-btn" uk-tooltip="Add a New Domain">
                            <span uk-icon="plus"></span>
                        </button>
                    </div>
                    <div id="domain-list">
                        ${t.length?t.map(Pa).join(""):'<p class="kp-muted uk-text-small">No domains configured</p>'}
                    </div>
                    <div id="domain-add-form" class="uk-hidden uk-margin-small-top">
                        <div class="uk-flex kp-domain-add-wrap">
                            <input class="uk-input kp-input kp-input-sm" id="domain-add-input" type="text" placeholder="example.com">
                            <button class="uk-button kp-btn-primary kp-btn-sm" id="domain-save-btn">Add</button>
                            <button class="uk-button kp-btn-ghost kp-btn-sm" id="domain-cancel-btn">Cancel</button>
                        </div>
                    </div>
                    <label class="uk-display-block uk-margin-small-top">
                        <input id="site-hybrid-tls" class="uk-checkbox" type="checkbox"
                            aria-describedby="site-hybrid-tls-help" ${e.HybridTLSRequired?"checked":""}>
                        Require hybrid TLS key exchange
                    </label>
                    <p id="site-hybrid-tls-help" class="kp-muted uk-text-small uk-margin-small-top uk-margin-remove-bottom">
                        Applies to all domains on this site. Clients connecting to PodNest must support TLS 1.3 with hybrid ML-KEM.
                    </p>
                </div>

                <div class="kp-card uk-padding-small uk-margin-small-top">
                    <h3 class="kp-view-title uk-margin-bottom">SFTP Access</h3>
                    <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
                        <tbody>
                            <tr>
                                <td class="kp-muted">Host</td>
                                <td>
                                    <div class="kp-sftp-hostip">
                                        <div class="kp-sftp-hostip-col">
                                            <span id="sftp-host-val" class="kp-mono">${location.hostname}</span>
                                            <button class="uk-button kp-btn-secondary kp-btn-sm kp-btn-copy" id="sftp-host-copy-btn" uk-tooltip="Copy the Host">
                                                <span uk-icon="icon: copy; ratio: 0.75"></span>
                                            </button>
                                        </div>
                                        <div class="kp-sftp-hostip-col uk-hidden" id="sftp-ip-col">
                                            <span id="sftp-ip-val" class="kp-mono"></span>
                                            <button class="uk-button kp-btn-secondary kp-btn-sm kp-btn-copy" id="sftp-ip-copy-btn" uk-tooltip="Copy the IP">
                                                <span uk-icon="icon: copy; ratio: 0.75"></span>
                                            </button>
                                        </div>
                                    </div>
                                </td>
                            </tr>
                            <tr><td class="kp-muted">Port</td><td class="kp-mono">2222</td></tr>
                            <tr>
                                <td class="kp-muted">User</td>
                                <td>
                                    <span id="sftp-user-val" class="kp-mono">${s?.Username??e.Name}</span>
                                    <button class="uk-button kp-btn-secondary kp-btn-sm uk-margin-small-left kp-btn-copy" id="sftp-user-copy-btn" uk-tooltip="Copy the Username">
                                        <span uk-icon="icon: copy; ratio: 0.75"></span>
                                    </button>
                                </td>
                            </tr>
                            <tr>
                                <td class="kp-muted">Password</td>
                                <td>
                                    <span id="sftp-pass-display" class="kp-mono kp-sftp-pass" data-revealed="0">\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022</span>
                                    <button class="uk-button kp-btn-secondary kp-btn-sm uk-margin-small-left kp-btn-copy" id="sftp-reveal-btn" uk-tooltip="Reveal the Password">
                                        <span uk-icon="icon: eye; ratio: 0.75"></span>
                                    </button>
                                    <button class="uk-button kp-btn-secondary kp-btn-sm uk-margin-small-left kp-btn-copy" id="sftp-copy-btn" uk-tooltip="Copy the Password">
                                        <span uk-icon="icon: copy; ratio: 0.75"></span>
                                    </button>
                                </td>
                            </tr>
                            <tr><td class="kp-muted">Path</td><td class="kp-mono">/html</td></tr>
                        </tbody>
                    </table>
                    <div class="uk-margin-small-top">
                        <button class="uk-button kp-btn-ghost kp-btn-sm" id="sftp-regen-btn">
                            <span uk-icon="refresh"></span> Regenerate Password
                        </button>
                    </div>
                </div>

            </div>
        </div>`}function Pa(e){return`<div class="uk-flex uk-flex-between uk-flex-middle kp-config-row" data-domain-id="${e.ID}">
        <div class="uk-flex uk-flex-middle kp-domain-row-inner">
            <span id="ssl-icon-${e.ID}" class="kp-ssl-pending" uk-icon="icon: more; ratio: 0.85"></span>
            <a id="domain-link-${e.ID}" class="uk-text-small kp-mono" href="https://${e.Domain}" target="_blank" rel="noopener noreferrer" style="color:var(--kp-cyan)">${e.Domain}</a>
        </div>
        <button class="kp-config-del" data-action="delete-domain" data-did="${e.ID}" title="Remove">
            <span uk-icon="icon: close; ratio: 0.8"></span>
        </button>
    </div>`}function Ia(e,t){e.querySelector("#domain-add-btn")?.addEventListener("click",()=>{e.querySelector("#domain-add-form").classList.remove("uk-hidden")}),e.querySelector("#domain-cancel-btn")?.addEventListener("click",()=>{e.querySelector("#domain-add-form").classList.add("uk-hidden")}),e.querySelector("#domain-save-btn")?.addEventListener("click",async()=>{let s=e.querySelector("#domain-add-input").value.trim();if(s)try{let a=await b.post(`/sites/${t}/domains`,{domain:s});e.querySelector("#domain-list").insertAdjacentHTML("beforeend",Pa(a)),Ca(a.Domain,a.ID),e.querySelector("#domain-add-form").classList.add("uk-hidden"),e.querySelector("#domain-add-input").value="",u.success("Domain added")}catch(a){u.error(a.message)}}),e.querySelector("#domain-list")?.addEventListener("click",async s=>{let a=s.target.closest('[data-action="delete-domain"]');if(!(!a||!await _("Remove Domain","Remove this domain from the site?")))try{await b.delete(`/sites/${t}/domains/${a.dataset.did}`),a.closest("[data-domain-id]").remove(),u.success("Domain removed")}catch(i){u.error(i.message)}})}function Ma(e,t,s=null,a=[]){e.querySelector("#site-hybrid-tls")?.addEventListener("change",async o=>{let r=o.currentTarget,l=r.checked;r.disabled=!0;try{let c=await b.put(`/sites/${t}/tls`,{hybrid_tls_required:l});s&&(s.HybridTLSRequired=c.hybrid_tls_required),r.checked=c.hybrid_tls_required,u.success("Site TLS policy saved")}catch(c){r.checked=!l,u.error(c.message)}finally{r.disabled=!1}}),e.querySelector("#sftp-regen-btn")?.addEventListener("click",async()=>{let o=e.querySelector("#sftp-regen-btn"),r=o.innerHTML;o.disabled=!0,o.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{let l=await b.post(`/sites/${t}/sftp-regen`),c=e.querySelector("#sftp-pass-display");if(c&&l?.password){c.textContent=l.password,c.dataset.revealed="1";let d=e.querySelector("#sftp-reveal-btn");d&&(d.innerHTML='<span uk-icon="icon: eye-slash; ratio: 0.75"></span>')}u.success("SFTP password regenerated"),C.go("site-detail",{id:String(t)})}catch(l){u.error(l.message),o.disabled=!1,o.innerHTML=r}});let n=async()=>(await b.get(`/sites/${t}/sftp-password`))?.password??"",i=(o,r)=>{if(navigator.clipboard)navigator.clipboard.writeText(o).then(()=>u.success(`${r} copied to clipboard`)).catch(()=>u.error(`Failed to copy ${r.toLowerCase()}`));else{let l=document.createElement("textarea");l.value=o,l.style.cssText="position:fixed;opacity:0",document.body.appendChild(l),l.select(),document.execCommand("copy"),document.body.removeChild(l),u.success(`${r} copied to clipboard`)}};e.querySelector("#sftp-reveal-btn")?.addEventListener("click",async()=>{let o=e.querySelector("#sftp-pass-display"),r=e.querySelector("#sftp-reveal-btn");if(!o)return;if(o.dataset.revealed==="1"){o.textContent="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022",o.dataset.revealed="0",r.innerHTML='<span uk-icon="icon: eye; ratio: 0.75"></span>';return}let l=r.innerHTML;r.disabled=!0,r.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{o.textContent=await n(),o.dataset.revealed="1",r.innerHTML='<span uk-icon="icon: eye-slash; ratio: 0.75"></span>'}catch(c){u.error(c.message),r.innerHTML=l}finally{r.disabled=!1}}),e.querySelector("#sftp-copy-btn")?.addEventListener("click",async()=>{let o=e.querySelector("#sftp-copy-btn"),r=o.innerHTML;o.disabled=!0,o.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{let l=await n();l&&i(l,"Password")}catch(l){u.error(l.message)}finally{o.disabled=!1,o.innerHTML=r}}),e.querySelector("#sftp-user-copy-btn")?.addEventListener("click",()=>{let o=e.querySelector("#sftp-user-val")?.textContent.trim();o&&i(o,"Username")}),e.querySelector("#sftp-host-copy-btn")?.addEventListener("click",()=>{let o=e.querySelector("#sftp-host-val")?.textContent.trim();o&&i(o,"Host")}),e.querySelector("#sftp-ip-copy-btn")?.addEventListener("click",()=>{let r=e.querySelector("#sftp-ip-copy-btn")?.dataset.ip;r&&i(r,"IP")}),(async()=>{let o=e.querySelector("#sftp-ip-col"),r=e.querySelector("#sftp-ip-val"),l=e.querySelector("#sftp-ip-copy-btn");if(!(!o||!r||!l))try{let c=await b.get(`/sites/${t}/security/asn/lookup?q=${encodeURIComponent(location.hostname)}`);if(!c?.ip)return;r.textContent=c.ip,l.dataset.ip=c.ip,o.classList.remove("uk-hidden")}catch{}})(),e.querySelector("#pma-open-btn")?.addEventListener("click",async()=>{let o=e.querySelector("#pma-open-btn"),r=o.innerHTML;o.disabled=!0,o.innerHTML='<div uk-spinner="ratio: 0.5"></div> Opening...';try{let l=await b.post(`/sites/${t}/pma-token`);window.open(l.url,"_blank")}catch(l){u.error(l.message)}finally{o.disabled=!1,o.innerHTML=r}}),e.querySelector("#sync-push-btn")?.addEventListener("click",async()=>{let o=await Cs(s,a,s.SiteType!==3&&s.PMAPort>0);if(!o)return;let r=a.find(d=>d.ID===o.target_id)?.Name??"target";try{await b.post(`/sites/${t}/push`,o)}catch(d){u.error(d.message);return}P("Push Running",`Backing up ${r}, then pushing ${s.Name} onto it.`);let l=Date.now()+1800*1e3,c=setInterval(async()=>{try{let d=await b.get(`/sites/${t}/push-status`);(!d?.active||Date.now()>l)&&(clearInterval(c),T(),d?.active?u.error("Push is taking longer than expected \u2014 check server logs for status"):d?.error?u.error(`Push failed: ${d.error}`):u.success(`Push to ${r} complete`))}catch{}},4e3)})}function Aa(){return`
        <div class="kp-card uk-padding uk-margin-top">
            <h3 class="kp-view-title uk-margin-bottom">Redirects</h3>
            <p class="kp-muted uk-text-small uk-margin-small-bottom">
                Rules are evaluated in order. The first matching source wins.
                Source is a path (e.g. <code>/old-page</code>) or a regular expression (e.g. <code>^/blog/(d+)$</code>). Target is a full URL or path.
            </p>
            <div id="redirects-list" class="uk-margin-small-bottom"></div>
            <div class="uk-flex uk-flex-middle uk-margin-small-top" style="gap:8px">
                <button type="button" class="uk-button kp-btn-ghost uk-button-small" id="redirect-add-btn">
                    <span uk-icon="plus"></span> Add Rule
                </button>
            </div>
            <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                <button type="button" class="uk-button kp-btn-primary" id="redirect-save-btn">
                    <span uk-icon="check"></span> Save
                </button>
            </div>
        </div>`}function Ba(e="",t="",s=301){return`
        <div class="redirect-row uk-flex uk-flex-middle uk-margin-small-bottom" style="gap:8px">
            <input class="uk-input kp-input redirect-source" type="text" placeholder="/old-path" value="${e}" style="flex:1">
            <input class="uk-input kp-input redirect-target" type="text" placeholder="https://example.com/new-path" value="${t}" style="flex:2">
            <select class="uk-select kp-select redirect-code" style="width:90px">
                <option value="301" ${s===301?"selected":""}>301</option>
                <option value="302" ${s===302?"selected":""}>302</option>
                <option value="307" ${s===307?"selected":""}>307</option>
                <option value="308" ${s===308?"selected":""}>308</option>
            </select>
            <a href="javascript:void(0);" class="kp-muted redirect-remove-btn" uk-icon="trash"></a>
        </div>`}async function Ra(e){let t=document.getElementById("redirects-list");if(!t)return;t.innerHTML="";let s=await b.get(`/sites/${e}/redirects`);t.innerHTML=s.map(a=>Ba(a.Source,a.Target,a.Code)).join("")}function Da(e,t){let s=new AbortController,a={signal:s.signal};e.addEventListener("click",n=>{n.target.closest("#redirect-add-btn")&&document.getElementById("redirects-list").insertAdjacentHTML("beforeend",Ba()),n.target.closest(".redirect-remove-btn")&&n.target.closest(".redirect-row").remove()},a),e.addEventListener("click",async n=>{if(!n.target.closest("#redirect-save-btn"))return;let i=[...document.querySelectorAll(".redirect-row")].map(o=>({Source:o.querySelector(".redirect-source").value.trim(),Target:o.querySelector(".redirect-target").value.trim(),Code:parseInt(o.querySelector(".redirect-code").value,10)}));try{await b.put(`/sites/${t}/redirects`,i),u.success("Redirects saved")}catch(o){u.error(o.message||"Failed to save redirects")}},a),e.__redirectsAbort?.abort(),e.__redirectsAbort=s}function Na(e){return`
        <div class="kp-card uk-padding uk-margin-top" id="smtp-panel">
            <h3 class="kp-view-title uk-margin-bottom">Outbound SMTP</h3>
            ${e?'<p class="kp-muted uk-text-small">Your app can read <code>/etc/podnest/smtp/settings.json</code> when SMTP is enabled.</p>':""}
            <p class="kp-muted uk-text-small" id="site-smtp-status" role="status"></p>
            <button class="uk-button kp-btn-ghost kp-btn-sm" type="button" id="site-smtp-retry" hidden>Retry</button>

            <fieldset class="uk-fieldset" id="site-smtp-actions" disabled>
                <div class="uk-flex uk-grid-small uk-margin-small-bottom" uk-grid>
                    <div><button class="uk-button kp-btn-ghost kp-btn-sm" type="button" id="site-smtp-export">Export encrypted SMTP</button></div>
                    <div><label class="uk-button kp-btn-ghost kp-btn-sm">Import encrypted SMTP
                        <input type="file" id="site-smtp-import" accept=".pnm" hidden>
                    </label></div>
                </div>
                <form class="uk-form-stacked" id="site-smtp-settings">
                    <label class="kp-label">
                        <input class="uk-checkbox" type="checkbox" name="enabled">
                        Enable outbound SMTP
                    </label>

                    <div class="uk-grid-small uk-margin-small-top" uk-grid>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label" for="site-smtp-host">SMTP Host</label>
                            <input class="uk-input kp-input" id="site-smtp-host" name="host" type="text" autocomplete="off">
                        </div>
                        <div class="uk-width-1-4@s">
                            <label class="kp-label" for="site-smtp-port">Port</label>
                            <input class="uk-input kp-input" id="site-smtp-port" name="port" type="number" min="1" max="65535" step="1" required>
                        </div>
                        <div class="uk-width-1-4@s">
                            <label class="kp-label" for="site-smtp-encryption">Encryption</label>
                            <select class="uk-select kp-select" id="site-smtp-encryption" name="encryption">
                                <option value="starttls">STARTTLS</option>
                                <option value="tls">TLS</option>
                            </select>
                        </div>
                        <div class="uk-width-1-3@s">
                            <label class="kp-label" for="site-smtp-username">Username</label>
                            <input class="uk-input kp-input" id="site-smtp-username" name="username" type="text" autocomplete="off">
                        </div>
                        <div class="uk-width-1-3@s">
                            <label class="kp-label" for="site-smtp-from-email">From Email</label>
                            <input class="uk-input kp-input" id="site-smtp-from-email" name="from_email" type="email">
                        </div>
                        <div class="uk-width-1-3@s">
                            <label class="kp-label" for="site-smtp-from-name">From Name</label>
                            <input class="uk-input kp-input" id="site-smtp-from-name" name="from_name" type="text">
                        </div>
                    </div>

                    <button class="uk-button kp-btn-primary kp-btn-sm uk-margin-small-top" type="submit">Save Settings</button>
                </form>

                <hr class="kp-divider">

                <form class="uk-form-stacked" id="site-smtp-credentials">
                    <label class="kp-label" for="site-smtp-password">SMTP Password</label>
                    <p class="kp-muted uk-text-small uk-margin-small" id="site-smtp-password-state" role="status"></p>
                    <input class="uk-input kp-input" id="site-smtp-password" type="password" autocomplete="new-password" maxlength="4096" required>
                    <div class="uk-flex uk-flex-wrap uk-margin-small-top uk-grid-small" uk-grid>
                        <div><button class="uk-button kp-btn-primary kp-btn-sm" type="submit">Save Password</button></div>
                        <div><button class="uk-button kp-btn-ghost kp-btn-sm" id="site-smtp-remove" type="button">Remove Password</button></div>
                    </div>
                </form>

                <hr class="kp-divider">

                <form class="uk-form-stacked" id="site-smtp-test">
                    <label class="kp-label" for="site-smtp-recipient">Test Recipient</label>
                    <input class="uk-input kp-input" id="site-smtp-recipient" type="email" maxlength="254" required>
                    <button class="uk-button kp-btn-ghost kp-btn-sm uk-margin-small-top" type="submit">Send Test Email</button>
                </form>
            </fieldset>
        </div>`}function Ha(e,t,s){let a=`/sites/${s}/smtp`,n=e.querySelector("#site-smtp-actions"),i=e.querySelector("#site-smtp-status"),o=e.querySelector("#site-smtp-retry"),r=e.querySelector("#site-smtp-settings"),l=e.querySelector("#site-smtp-credentials"),c=e.querySelector("#site-smtp-password"),d=e.querySelector("#site-smtp-password-state"),m=e.querySelector("#site-smtp-remove"),p=e.querySelector("#site-smtp-test"),k=e.querySelector("#site-smtp-recipient"),f=p.querySelector('button[type="submit"]'),v=!1,h=!1,w=!1,x=!1,E=()=>{d.textContent=x?"Password configured":"No password configured",m.disabled=!x,f.disabled=!w||!x};e.querySelector("#site-smtp-export").addEventListener("click",async()=>{try{await he(`/api${a}/export`,`site-${s}-smtp.pnm`)}catch(L){u.error(L.message)}});let y=e.querySelector("#site-smtp-import");y.addEventListener("change",async()=>{let L=y.files[0];if(L)try{if(!await ge(`/api${a}/import`,L))return;v=!1,await S(),u.success("SMTP settings imported")}catch(q){u.error(q.message)}finally{y.value=""}});let S=async()=>{if(!(v||h)){h=!0,o.hidden=!0,i.textContent="Loading SMTP settings\u2026";try{let L=await b.get(a);if(!L)return;w=L.enabled==="true",x=L.password_set==="true",r.elements.enabled.checked=w,r.elements.host.value=L.host??"",r.elements.port.value=L.port??"587",r.elements.encryption.value=L.encryption??"starttls",r.elements.username.value=L.username??"",r.elements.from_email.value=L.from_email??"",r.elements.from_name.value=L.from_name??"",E(),v=!0,n.disabled=!1,i.textContent=""}catch(L){i.textContent=L.message,o.hidden=!1}finally{h=!1}}},$=async L=>{if(!(h||!v)){h=!0,n.disabled=!0;try{await L()}catch(q){e.isConnected&&u.error(q.message)}finally{h=!1,n.disabled=!1,E()}}};t.addEventListener("click",S),o.addEventListener("click",S),r.addEventListener("submit",L=>{L.preventDefault(),$(async()=>{let q=r.elements,B=q.enabled.checked;if(B&&!x){u.error("Save the SMTP password before enabling outbound SMTP.");return}await b.put(a,{enabled:String(B),host:q.host.value.trim(),port:q.port.value,encryption:q.encryption.value,username:q.username.value.trim(),from_email:q.from_email.value.trim(),from_name:q.from_name.value.trim()},105e3)&&(w=B,e.isConnected&&u.success("SMTP settings saved"))})}),l.addEventListener("submit",L=>{L.preventDefault(),$(async()=>{let q=b.put(`${a}/password`,{password:c.value},105e3);c.value="";let B=await q;B&&(x=B.password_set==="true",e.isConnected&&u.success("SMTP password saved"))})}),m.addEventListener("click",()=>{$(async()=>{!await _("Remove SMTP Password","Removing the password disables outbound SMTP for this site.")||!await b._req("DELETE",`${a}/password`,void 0,105e3)||(c.value="",x=!1,w=!1,r.elements.enabled.checked=!1,e.isConnected&&u.success("SMTP password removed"))})}),p.addEventListener("submit",L=>{L.preventDefault(),$(async()=>{await b.post(`${a}/test`,{recipient:k.value.trim()})&&e.isConnected&&u.success("SMTP server accepted the test email")})})}var Se=[{id:"ab-threshold",key:"threshold",api:"Threshold",mult:1,label:"Error Responses",help:"4xx/5xx responses within the window that trigger the 429."},{id:"ab-window",key:"window_secs",api:"WindowSecs",mult:1,label:"Window (seconds)",help:"Span the error responses are counted over."},{id:"ab-cooldown",key:"cooldown_secs",api:"CooldownSecs",mult:60,label:"429 Cooldown (minutes)",help:"Hitting the limit again during the cooldown converts it to a ban."},{id:"ab-ban",key:"ban_secs",api:"BanSecs",mult:60,label:"Ban Length (minutes)",help:"How long a ban lasts."},{id:"ab-strikes",key:"perm_strikes",api:"PermStrikes",mult:1,label:"Bans Before Permanent",help:"Bans within the strike window that make the ban permanent."},{id:"ab-strike-win",key:"perm_window_secs",api:"PermWindowSecs",mult:3600,label:"Strike Window (hours)",help:"Span the bans are counted over."}],Gt={id:"ab-escalate",key:"escalate_sites",api:"EscalateSites",mult:1,label:"Sites Before Global Ban",help:"An IP banned on this many sites is banned on all of them."},Xt=[{id:"ab-unknown-threshold",key:"unknown_threshold",api:"UnknownThreshold",mult:1,label:"Unknown-Domain Hits",help:"Requests for unregistered domains within the window that trigger the 429."},{id:"ab-unknown-window",key:"unknown_window_secs",api:"UnknownWindowSecs",mult:1,label:"Unknown-Domain Window (seconds)",help:"Span the unregistered-domain requests are counted over."}],xe=e=>e?`/sites/${e}/security/autoban`:"/security/autoban";function at(e=null){let t=e?Se:[...Se,Gt,...Xt];return`
        <div id="autoban-panel">

            <div class="kp-card uk-padding-small uk-margin-bottom">
                <ul class="kp-accordion uk-margin-remove" uk-accordion>
                    <li>
                        <a class="uk-accordion-title" href="#"><h3 class="kp-view-title">Auto-Ban Settings</h3></a>
                        <div class="uk-accordion-content">
                            <div class="uk-flex uk-flex-between uk-flex-top uk-margin-small-bottom" style="gap:8px">
                                <p class="kp-muted uk-text-small uk-margin-remove">
                                    ${e?"Counts this site's 4xx/5xx responses per IP. Leave a field blank to inherit the global value shown.":"The global scope counts hits on unregistered domains using the Unknown-Domain fields; the remaining fields are the per-site defaults unless a site overrides them, and the cooldown and ban values apply to both."}
                                    Bypassed and whitelisted IPs are never counted.
                                </p>
                                <button class="uk-button kp-btn-primary kp-btn-sm" id="ab-save" uk-tooltip="Save Auto-Ban Settings">
                                    <span uk-icon="check"></span>
                                </button>
                            </div>
                            ${e?`
                            <div class="uk-margin-small-bottom">
                                <label class="kp-label">
                                    <input class="uk-checkbox" type="checkbox" id="ab-enabled">
                                    &nbsp;Enable auto-ban for this site
                                </label>
                            </div>`:""}
                            <div class="uk-grid-small uk-child-width-1-2@s uk-child-width-1-3@m" uk-grid>
                                ${t.map(s=>`
                                <div>
                                    <label class="kp-label" for="${s.id}">${s.label}</label>
                                    <input class="uk-input kp-input" id="${s.id}" type="number" min="1" step="1">
                                    <p class="kp-muted uk-text-small uk-margin-small-top">${s.help}</p>
                                </div>`).join("")}
                            </div>
                        </div>
                    </li>
                </ul>
            </div>

            <div class="kp-card uk-padding-small">
                <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                    <h3 class="kp-view-title">Banned IPs</h3>
                    <button class="uk-button kp-btn-ghost kp-btn-sm" id="ab-refresh" uk-tooltip="Refresh the list">
                        <span uk-icon="refresh"></span>
                    </button>
                </div>
                <div id="ab-list"><span class="kp-muted uk-text-small">Loading\u2026</span></div>
            </div>
        </div>`}function so(e){if(!e.length)return'<p class="kp-muted uk-text-small uk-margin-remove">No IPs are currently banned.</p>';let t=H();return`
        <div class="uk-overflow-auto">
        <table class="uk-table uk-table-divider uk-table-small uk-table-middle kp-fm-table">
            <thead>
                <tr>
                    <th>IP</th>
                    <th>Hits</th>
                    <th>Strikes</th>
                    <th>Banned</th>
                    <th>Expires</th>
                    <th></th>
                </tr>
            </thead>
            <tbody>${e.map(a=>{let n=!a.Expires;return`
        <tr>
            <td class="kp-mono">${g(a.IP)}</td>
            <td>${a.Hits}</td>
            <td>${a.Strikes}</td>
            <td>${new Date(a.Created).toLocaleString()}</td>
            <td>${n?'<span class="kp-muted">Permanent</span>':new Date(a.Expires).toLocaleString()}</td>
            <td>
                <div class="uk-flex uk-flex-right" style="gap:4px">
                    ${n?"":`
                    <button class="uk-button kp-btn-ghost kp-btn-sm" data-ab-action="permanent" data-id="${a.ID}" uk-tooltip="Ban permanently">
                        <span uk-icon="lock"></span>
                    </button>`}
                    ${t?`
                    <button class="uk-button kp-btn-ghost kp-btn-sm" data-ab-action="allow" data-id="${a.ID}" uk-tooltip="Allow \u2014 add to Security Bypass">
                        <span uk-icon="check"></span>
                    </button>`:""}
                    <button class="uk-button kp-btn-danger kp-btn-sm" data-ab-action="remove" data-id="${a.ID}" uk-tooltip="Remove the ban">
                        <span uk-icon="trash"></span>
                    </button>
                </div>
            </td>
        </tr>`}).join("")}</tbody>
        </table>
        </div>`}async function Jt(e,t){let s=e.querySelector("#ab-list");try{let a=await b.get(xe(t));s.innerHTML=so(a??[])}catch(a){s.innerHTML=`<p class="kp-muted uk-text-small uk-margin-remove">Failed to load bans: ${g(a.message)}</p>`}}async function ao(e,t){try{let s=await b.get(`${xe(t)}/settings`),a=t?s.global:s,n=t?s.override:s;(t?Se:[...Se,Gt,...Xt]).forEach(r=>{let l=e.querySelector(`#${r.id}`);l&&(l.placeholder=String(a[r.api]/r.mult),l.value=n[r.api]==null?"":String(n[r.api]/r.mult))});let o=e.querySelector("#ab-enabled");o&&(o.checked=!!s.override?.Enabled)}catch(s){u.error("Failed to load auto-ban settings: "+s.message)}}async function no(e,t){let s=t?Se:[...Se,Gt,...Xt],a={};for(let n of s){let i=e.querySelector(`#${n.id}`).value.trim();if(i===""){if(!t)throw new Error(`${n.label} is required`);a[n.key]=null;continue}let o=Number(i);if(!Number.isInteger(o)||o<1)throw new Error(`${n.label} must be a whole number above 0`);a[n.key]=o*n.mult}t&&(a.enabled=e.querySelector("#ab-enabled").checked),await b.put(`${xe(t)}/settings`,a)}function nt(e,t=null){let s=e.querySelector("#autoban-panel");s&&(s.querySelector("#ab-save")?.addEventListener("click",async a=>{let n=a.currentTarget,i=n.innerHTML;n.disabled=!0,n.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await no(s,t),u.success("Auto-ban settings saved")}catch(o){u.error(o.message)}finally{n.disabled=!1,n.innerHTML=i}}),s.querySelector("#ab-refresh")?.addEventListener("click",()=>Jt(s,t)),s.querySelector("#ab-list")?.addEventListener("click",async a=>{let n=a.target.closest("[data-ab-action]");if(!n)return;let i=n.dataset.id,o=n.dataset.abAction,r=n.closest("tr")?.querySelector("td")?.textContent??"this IP";try{if(o==="permanent"){if(!await _("Ban Permanently",`Ban ${r} permanently? It stays banned until removed.`))return;await b.post(`${xe(t)}/${i}/permanent`),u.success(`${r} banned permanently`)}else if(o==="allow"){if(!await _("Allow IP",`Add ${r} to Security Bypass? It will skip every security check, including the WAF, on all sites.`))return;await b.post(`${xe(t)}/${i}/allow`),u.success(`${r} added to Security Bypass`)}else if(o==="remove"){if(!await _("Remove Ban",`Remove the ban on ${r}? Its strike history is cleared too.`))return;await b.delete(`${xe(t)}/${i}`),u.success(`Ban on ${r} removed`)}await Jt(s,t)}catch(l){u.error(l.message)}}),ao(s,t),Jt(s,t))}function io(e){return`
        <!-- tab pills -->
        <ul class="kp-tab-pills" id="kp-waf-pills">
            <li data-tab="crs"><a href="#"><span uk-icon="icon: lifesaver; ratio: 0.85"></span> Core Rule Set</a></li>
            <li data-tab="autoban"><a href="#"><span uk-icon="icon: ban; ratio: 0.85"></span> Auto-Ban</a></li>
        </ul>

        <!-- switcher panels -->
        <ul class="uk-switcher uk-margin-large-bottom" id="kp-waf-switcher">

            <!-- core rule set -->
            <li>
                <div class="kp-card uk-padding">
                    <h3 class="kp-view-title uk-margin-bottom">WAF Override</h3>
                    <form id="waf-override-form" class="uk-form-stacked">
                        <div class="uk-margin">
                            <label class="kp-label" for="waf-override">Site Behaviour</label>
                            <select class="uk-select kp-select" id="waf-override" name="override">
                                <option value="0">Inherit global setting</option>
                                <option value="1">Force ON for this site</option>
                                <option value="2">Force OFF for this site</option>
                            </select>
                        </div>
                        <div class="uk-margin">
                            <label class="kp-label">CRS Plugins</label>
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                Select OWASP CRS plugins to enable for this site. Only plugins present in the
                                local CRS install are shown. Changes recompile the site WAF engine in the background.
                            </p>
                            <div id="waf-plugins-list" class="uk-margin-small-top">
                                <span class="kp-muted uk-text-small">Loading available plugins\u2026</span>
                            </div>
                        </div>
                        <div class="uk-margin">
                            <label class="kp-label" for="waf-site-exclusions">Additional Rule Exclusions</label>
                            <textarea
                                class="uk-textarea kp-input kp-mono kp-waf-exclusions"
                                id="waf-site-exclusions"
                                name="exclusions"
                                rows="15"
                                placeholder="# Numeric = rule ID, text = tag name, one per line&#10;942100&#10;attack-xss"></textarea>
                            <p class="kp-muted uk-text-small uk-margin-small-top">
                                Merged on top of global exclusions. Useful for WooCommerce, contact forms, or file upload paths that trigger false positives.
                            </p>
                        </div>
                        <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                            <a class="uk-button kp-btn-ghost" id="waf-export-btn" href="#" uk-tooltip="Export WAF settings">
                                <span uk-icon="download"></span>
                            </a>
                            <label class="uk-button kp-btn-ghost" style="cursor:pointer" uk-tooltip="Import WAF settings">
                                <span uk-icon="upload"></span>
                                <input type="file" id="waf-import" accept=".json" style="display:none">
                            </label>
                            <button type="submit" class="uk-button kp-btn-primary">
                                <span uk-icon="check"></span> Save
                            </button>
                        </div>
                    </form>
                </div>
            </li>

            <!-- auto-ban -->
            <li>${at(e)}</li>

        </ul>`}function Yt(e,t,s=null){let a=e.querySelector("#kp-waf-pills"),n=e.querySelector("#kp-waf-switcher");if(!a||!n)return;let i=[...a.querySelectorAll(":scope > li")],o=(r,l)=>{if(UIkit.switcher(n).show(r),i.forEach((d,m)=>d.classList.toggle("kp-pill-active",m===r)),!l)return;let c=i[r].dataset.tab;history.replaceState(null,"",s?`#site-detail/${s}/${c}`:r===0?"#waf":`#waf/${c}`)};i.forEach((r,l)=>{r.querySelector(":scope > a").addEventListener("click",c=>{c.preventDefault(),o(l,!0)})}),o(Math.max(0,i.findIndex(r=>r.dataset.tab===t)),!1)}async function Qt(e,t,s){let a=document.getElementById("waf-tab-panel");if(!a||s.aborted)return;a.innerHTML=io(e),Yt(a,t,e),nt(a,e);let n=a.querySelector("#waf-export-btn");n&&(n.href=`/api/sites/${e}/waf/export`);try{let i=await b.get(`/sites/${e}/waf`);if(s.aborted||!i)return;let o=a.querySelector("#waf-override"),r=a.querySelector("#waf-site-exclusions");o&&(o.value=String(i.Override??0)),r&&(r.value=i.Exclusions??"");let l=a.querySelector("#waf-plugins-list");if(l){let[c,d]=await Promise.all([b.get(`/sites/${e}/waf/available-plugins`),b.get("/settings/waf/plugins"),b.get(`/sites/${e}/waf/plugins`)]);if(s.aborted||!l.isConnected)return;let m=new Set(d??[]);!c||c.length===0?l.innerHTML='<span class="kp-muted uk-text-small">No plugins found in local CRS install.</span>':window.matchMedia("(max-width: 959px)").matches?l.innerHTML=`
                    <select multiple class="uk-select kp-select waf-plugin-select" size="${Math.min(c.length,8)}">
                        ${c.map(p=>`
                        <option value="${p}" ${m.has(p)?"selected":""}>${p}</option>
                        `).join("")}
                    </select>`:(l.innerHTML=`
                    <div class="waf-plugin-pills">
                        ${c.map(p=>`
                        <span class="waf-plugin-pill ${m.has(p)?"active":""}"
                            data-plugin="${p}">${p}</span>
                        `).join("")}
                    </div>`,l.querySelectorAll(".waf-plugin-pill").forEach(p=>{p.addEventListener("click",()=>p.classList.toggle("active"))}))}}catch(i){s.aborted||u.error("Failed to load WAF settings: "+i.message)}}function Ua(e,t,s){e.addEventListener("submit",async a=>{if(a.target.id!=="waf-override-form")return;a.preventDefault();let n=a.target.querySelector('[type="submit"]'),i=n.innerHTML;n.disabled=!0,n.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let o=new FormData(a.target),r={override:parseInt(o.get("override"),10),exclusions:o.get("exclusions").trim()},l=a.target.querySelector(".waf-plugin-select"),c=l?[...l.selectedOptions].map(d=>d.value):[...a.target.querySelectorAll(".waf-plugin-pill.active")].map(d=>d.dataset.plugin);try{await b.put(`/sites/${t}/waf`,r),await b.put(`/sites/${t}/waf/plugins`,c),u.success("WAF override saved \u2014 engine recompiling in background")}catch(d){u.error(d.message)}finally{n.disabled=!1,n.innerHTML=i}},{signal:s}),e.addEventListener("change",async a=>{if(a.target.id!=="waf-import")return;let n=a.target.files[0];if(!n)return;let i=new FormData;i.append("file",n);try{let o=await fetch(`/api/sites/${t}/waf/import`,{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:i}),r=o.status===204?null:await o.json().catch(()=>null);if(!o.ok)throw new Error(r?.error||`HTTP ${o.status}`);await Qt(t,void 0,s),u.success("WAF settings imported")}catch(o){u.error(o.message)}finally{a.target.value=""}},{signal:s})}var oo=[{label:"Cache Flush",cmd:"cache flush"},{label:"Plugin List",cmd:"plugin list"},{label:"Theme List",cmd:"theme list"},{label:"User List",cmd:"user list"},{label:"Core Check",cmd:"core check-update"},{label:"Core Update",cmd:"core update"},{label:"Plugin Updates",cmd:"plugin update --all"},{label:"Theme Updates",cmd:"theme update --all"},{label:"Rewrite Flush",cmd:"rewrite flush"},{label:"Transient Delete",cmd:"transient delete --all"},{label:"Search Replace",cmd:"search-replace '' ''"}];function Fa(e){return`
        <div class="kp-wpcli">
            <div class="kp-log-controls" style="flex-wrap:wrap;gap:6px">
                ${oo.map(t=>`
                   <button class="uk-button kp-btn-ghost kp-btn-sm"
                        data-action="wpcli-quick"
                        data-cmd="${t.cmd}">
                        ${t.label}
                    </button>`).join("")}
            </div>
            
            <p class="kp-muted uk-text-small uk-margin-small-top">
                <span uk-icon="icon: info; ratio: 0.75"></span>
                WP-CLI <span class="kp-mono">db</span> subcommands are not available for security.
            </p>

            <div class="uk-flex uk-flex-middle uk-margin-small-top" style="gap:8px">
                <span class="kp-mono" style="color:var(--kp-cyan);font-size:0.85rem;flex-shrink:0">wp&gt;</span>
                <input
                    class="uk-input kp-input"
                    id="wpcli-input"
                    type="text"
                    placeholder="plugin list --status=active"
                    style="height:38px;font-family:'JetBrains Mono',monospace;font-size:0.85rem"
                    autocomplete="off"
                    spellcheck="false">
                <button class="uk-button kp-btn-primary kp-btn-sm" id="wpcli-run">
                    <span uk-icon="play"></span> Run
                </button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="wpcli-clear">
                    <span uk-icon="trash"></span> Clear
                </button>
            </div>

            <div class="kp-log-header uk-margin-small-top">
                <div class="kp-log-dot kp-log-dot-red"></div>
                <div class="kp-log-dot kp-log-dot-yellow"></div>
                <div class="kp-log-dot kp-log-dot-green"></div>
                <span style="font-size:0.72rem;color:var(--kp-text-dim);margin-left:8px" id="wpcli-status">Ready</span>
            </div>
            <div class="kp-log-wrap" id="wpcli-output" style="height:500px"></div>
        </div>`}function ja(e,t){let s=e.querySelector("#wpcli-output"),a=e.querySelector("#wpcli-input"),n=e.querySelector("#wpcli-run"),i=e.querySelector("#wpcli-clear"),o=e.querySelector("#wpcli-status"),r=[],l=-1;function c(m,p=""){s.isConnected&&(m.split(`
`).forEach(k=>{if(!k)return;let f=document.createElement("div");p?f.className=p:f.className=k.match(/error|fatal|critical/i)?"kp-log-line-err":k.match(/warning|warn/i)?"kp-log-line-warn":k.match(/success|done\]/i)?"kp-log-line-info":"",f.textContent=k,s.appendChild(f)}),s.scrollTop=s.scrollHeight)}function d(m){if(m=m.trim(),!m)return;r.unshift(m),l=-1,c(`wp> ${m}`,"kp-log-line-info"),a.disabled=!0,n.disabled=!0,o&&(o.textContent="Running...");let p=location.protocol==="https:"?"wss":"ws",k=new WebSocket(`${p}://${location.host}/api/sites/${t}/wpcli`);k.onopen=()=>{k.send(JSON.stringify({command:m}))},k.onmessage=f=>{let v=f.data;if(v.trim()==="[done]"){k.close();return}if(v.startsWith("[info]")){c(v,"kp-muted");return}if(v.startsWith("[error]")){c(v,"kp-log-line-err");return}c(v)},k.onerror=()=>{c("[error] WebSocket connection failed","kp-log-line-err")},k.onclose=()=>{a.isConnected&&(a.disabled=!1,n.disabled=!1,o&&(o.textContent="Ready"),a.focus())}}n.addEventListener("click",()=>{d(a.value),a.value=""}),a.addEventListener("keydown",m=>{if(m.key==="Enter"){d(a.value),a.value="",l=-1;return}if(m.key==="ArrowUp"){m.preventDefault(),l<r.length-1&&(l++,a.value=r[l]);return}m.key==="ArrowDown"&&(m.preventDefault(),l>0?(l--,a.value=r[l]):(l=-1,a.value=""))}),e.querySelectorAll('[data-action="wpcli-quick"]').forEach(m=>{m.addEventListener("click",()=>{let p=m.dataset.cmd;if(p.startsWith("search-replace")){a.value=p,a.focus();let k=p.indexOf("''")+1;a.setSelectionRange(k,k);return}d(p)})}),i.addEventListener("click",()=>{s.innerHTML=""}),a.focus()}var ro=[{label:"Core Only",scope:"core"},{label:"Themes Only",scope:"themes"},{label:"Plugins Only",scope:"plugins"},{label:"All",scope:"all"}];function Oa(){return`
        <div id="wpupdates-panel">
            <!-- wp-admin sso -->
            <div class="kp-card uk-padding-small uk-margin-small-bottom">
                <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                    <h3 class="kp-view-title">wp-admin Sign-In</h3>
                    <button class="uk-button kp-btn-primary kp-btn-sm" id="wpsso-open" uk-tooltip="Sign in to wp-admin in a new tab">
                        <span uk-icon="sign-in"></span> Open wp-admin
                    </button>
                </div>
                <p class="kp-muted uk-text-small uk-margin-small-bottom">
                    Signs in as the administrator selected below \u2014 every panel user signs in as the same account.
                    With none selected, the site's first administrator is used.
                </p>
                <div class="uk-flex uk-flex-middle" style="gap:8px;max-width:480px">
                    <select class="uk-select kp-input" id="wpsso-user" disabled>
                        <option value="0">First administrator (default)</option>
                    </select>
                </div>
                <p class="kp-muted uk-text-small uk-margin-small-top" id="wpsso-error" hidden></p>
            </div>

            <!-- updates -->
            <div class="kp-card uk-padding-small">
                <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                    <h3 class="kp-view-title">Updates</h3>
                    <button class="uk-button kp-btn-ghost kp-btn-sm" id="wpu-check" uk-tooltip="Check for updates now">
                        <span uk-icon="refresh"></span>
                    </button>
                </div>
                <p class="kp-muted uk-text-small uk-margin-small-bottom">
                    Checked nightly at 11 PM. Last checked: <span id="wpu-checked">never</span>
                </p>
                <div id="wpu-status">
                    <div uk-spinner="ratio: 0.6"></div>
                </div>

                <div class="kp-log-controls uk-margin-small-top" style="flex-wrap:wrap;gap:6px">
                    ${ro.map(e=>`
                        <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="wpu-run" data-scope="${e.scope}">
                            ${e.label}
                        </button>`).join("")}
                </div>

                <div class="kp-log-header uk-margin-small-top">
                    <div class="kp-log-dot kp-log-dot-red"></div>
                    <div class="kp-log-dot kp-log-dot-yellow"></div>
                    <div class="kp-log-dot kp-log-dot-green"></div>
                    <span style="font-size:0.72rem;color:var(--kp-text-dim);margin-left:8px" id="wpu-run-status">Ready</span>
                </div>
                <div class="kp-log-wrap" id="wpu-output" style="height:400px"></div>
            </div>
        </div>`}function Wa(e,t){return t?.length?`
        <h4 class="uk-margin-small-top uk-margin-remove-bottom uk-text-small">${e} (${t.length})</h4>
        <div class="uk-overflow-auto">
        <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
            <thead><tr><th>Name</th><th>Installed</th><th>Available</th></tr></thead>
            <tbody>
                ${t.map(s=>`
                    <tr>
                        <td>${g(s.title||s.name)}<div class="kp-muted uk-text-small kp-mono">${g(s.name)}</div></td>
                        <td class="kp-mono">${g(s.version)}</td>
                        <td class="kp-mono">${g(s.update_version)}</td>
                    </tr>`).join("")}
            </tbody>
        </table>
        </div>`:`<p class="kp-muted uk-text-small uk-margin-small-top">${e}: up to date.</p>`}function lo(e){return e?`
        ${e.error?`<p class="kp-log-line-err uk-text-small uk-margin-small-bottom">${g(e.error)}</p>`:""}
        <p class="uk-text-small uk-margin-remove">
            Core: <span class="kp-mono">${g(e.core_version||"unknown")}</span>
            ${e.core_update?`\u2192 <span class="kp-mono kp-log-line-warn">${g(e.core_update)}</span> available`:'<span class="kp-muted">(up to date)</span>'}
        </p>
        ${Wa("Plugins",e.plugins)}
        ${Wa("Themes",e.themes)}`:'<p class="kp-muted uk-text-small uk-margin-remove">Not checked yet.</p>'}function za(e,t){e.querySelector("#wpu-status").innerHTML=lo(t),e.querySelector("#wpu-checked").textContent=t?.checked?new Date(t.checked).toLocaleString():"never"}async function Zt(e,t){if(e.querySelector("#wpupdates-panel")){try{let{status:s}=await b.get(`/sites/${t}/wpupdates`);za(e,s)}catch(s){e.querySelector("#wpu-status").innerHTML=`<p class="kp-log-line-err uk-text-small">${g(s.message)}</p>`}try{let s=await b.get(`/sites/${t}/wpsso`),a=e.querySelector("#wpsso-user");a.innerHTML='<option value="0">First administrator (default)</option>'+s.admins.map(i=>`
            <option value="${i.id}" ${i.id===s.selected?"selected":""}>
                ${g(i.display_name||i.login)} (${g(i.login)})
            </option>`).join(""),s.selected&&!s.admins.some(i=>i.id===s.selected)&&a.insertAdjacentHTML("beforeend",`<option value="${s.selected}" selected>User #${s.selected}</option>`),a.disabled=!1;let n=e.querySelector("#wpsso-error");n.hidden=!s.error,n.textContent=s.error?`Could not list administrators: ${s.error}`:""}catch(s){u.error("Failed to load wp-admin sign-in settings: "+s.message)}}}function Ka(e,t){let s=e.querySelector("#wpu-output"),a=e.querySelector("#wpu-run-status"),n=e.querySelector("#wpu-check"),i=e.querySelectorAll('[data-action="wpu-run"]');function o(l,c=""){l.split(`
`).forEach(d=>{if(!d)return;let m=document.createElement("div");m.className=c||(d.match(/error|fatal|critical/i)?"kp-log-line-err":d.match(/warning|warn/i)?"kp-log-line-warn":d.match(/success|^\$ wp|done\]/i)?"kp-log-line-info":""),m.textContent=d,s.appendChild(m)}),s.scrollTop=s.scrollHeight}function r(l,c){i.forEach(d=>{d.disabled=l}),n.disabled=l,a.textContent=c}e.querySelector("#wpsso-user").addEventListener("change",async l=>{try{await b.put(`/sites/${t}/wpsso`,{wp_user_id:parseInt(l.target.value,10)}),u.success("wp-admin sign-in user saved")}catch(c){u.error(c.message)}}),e.querySelector("#wpsso-open").addEventListener("click",async()=>{let l=window.open("","_blank");l&&(l.opener=null);try{let{url:c}=await b.post(`/sites/${t}/wpsso/login`);l?l.location.href=c:window.location.href=c}catch(c){l?.close(),u.error(c.message)}}),n.addEventListener("click",async()=>{let l=n.innerHTML;r(!0,"Checking..."),n.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{let{status:c}=await b.post(`/sites/${t}/wpupdates/check`,void 0,3e5);za(e,c),u.success("Update check complete")}catch(c){u.error(c.message)}finally{n.innerHTML=l,r(!1,"Ready")}}),i.forEach(l=>{l.addEventListener("click",async()=>{let c=l.textContent.trim();if(!await _("Apply Updates",`Run "${c}" updates on this site now? Take a backup first if you need a way back.`))return;r(!0,`Running ${c}...`),o(`== ${c} ==`,"kp-log-line-info");let d=location.protocol==="https:"?"wss":"ws",m=new WebSocket(`${d}://${location.host}/api/sites/${t}/wpupdates/run?scope=${encodeURIComponent(l.dataset.scope)}`);m.onmessage=p=>{let k=p.data;if(k.trim()==="[done]"){o(k,"kp-log-line-info"),m.close();return}if(k.trimStart().startsWith("[error]")){o(k,"kp-log-line-err"),m.close();return}o(k)},m.onerror=()=>{o("[error] WebSocket connection failed","kp-log-line-err")},m.onclose=()=>{r(!1,"Ready"),Zt(e,t)}})})}function Va(e,t,s){let a=e.querySelector("#kp-site-pills"),n=e.querySelector("#kp-site-switcher"),i=e.querySelector("#kp-manage-pill"),o=e.querySelector("#kp-manage-dropdown");if(!a||!n)return;let r=["#kp-sec-pills","#kp-waf-pills","#kp-db-pills"].map(p=>e.querySelector(p)).filter(Boolean),l=p=>[...n.children].findIndex(k=>k.contains(p));function c(p,k=!1){UIkit.switcher(n).show(p),a.querySelectorAll(":scope > li[data-pill]").forEach(h=>h.classList.remove("kp-pill-active")),k?(i?.classList.add("kp-pill-active"),o?.querySelectorAll("a[data-switcher]").forEach(h=>{h.classList.toggle("kp-dd-active",parseInt(h.dataset.switcher,10)===p)})):(i?.classList.remove("kp-pill-active"),o?.querySelectorAll("a[data-switcher]").forEach(h=>h.classList.remove("kp-dd-active")));let v=r.find(h=>l(h)===p)?.querySelector(":scope > li.kp-pill-active")?.dataset.tab;history.replaceState(null,"",v?`#site-detail/${t}/${v}`:`#site-detail/${t}`)}a.querySelectorAll(":scope > li[data-pill] > a").forEach(p=>{p.addEventListener("click",k=>{k.preventDefault();let f=parseInt(p.closest("li").dataset.pill,10);c(f,!1)})}),i?.querySelector(".kp-pill-dropdown-btn")?.addEventListener("click",p=>{p.stopPropagation(),o.hidden=!o.hidden,i.classList.toggle("kp-pill-active",!o.hidden)}),o?.querySelectorAll("a[data-switcher]").forEach(p=>{p.addEventListener("click",k=>{k.preventDefault(),o.hidden=!0,c(parseInt(p.dataset.switcher,10),!0)})}),document.addEventListener("click",p=>{o&&!i.contains(p.target)&&(o.hidden=!0)},{capture:!0});let m=s?r.find(p=>[...p.children].some(k=>k.dataset.tab===s)):null;m?c(l(m),!0):UIkit.switcher(n).show(1)}function co(){return`
        <div class="kp-card uk-padding uk-margin-top">
            <h3 class="kp-view-title uk-margin-bottom">Upstream Routes</h3>
            <p class="kp-muted uk-text-small uk-margin-bottom">
                Each domain maps to one or more upstream URLs. Multiple upstreams for the same
                domain are load-balanced via round-robin.
            </p>
            <div id="rp-routes-list"></div>
            <button class="uk-button kp-btn-ghost uk-margin-small-top" id="rp-add-row">
                <span uk-icon="plus"></span> Add Route
            </button>
            <div class="uk-flex uk-flex-right uk-margin-top">
                <button class="uk-button kp-btn-primary" id="rp-save-btn">
                    <span uk-icon="check"></span> Save Routes
                </button>
            </div>
        </div>`}function es(e="",t="",s=!1,a=!1){return`
        <div class="rp-route-row uk-flex uk-flex-middle uk-margin-small-bottom" style="gap:8px">
            <span>Host:</span><input class="uk-input kp-input" style="flex:1" placeholder="example.com" value="${e}" data-field="domain">
            <span>Upstream:</span><input class="uk-input kp-input" style="flex:2" placeholder="https://10.0.0.1:8080" value="${t}" data-field="upstream">
            <label style="white-space:nowrap;font-size:0.75rem;color:var(--kp-text-dim)" title="Send incoming domain as Host header instead of upstream hostname">
                <input type="checkbox" class="uk-checkbox" data-field="pass_host" ${s?"checked":""}> Pass Host
            </label>
            <label style="white-space:nowrap;font-size:0.75rem;color:var(--kp-text-dim)" title="Do not verify the upstream's TLS certificate. Insecure \u2014 only for self-signed or private-CA https upstreams you control">
                <input type="checkbox" class="uk-checkbox" data-field="skip_verify" ${a?"checked":""}> Skip TLS Verify
            </label>
            <button class="uk-button kp-btn-ghost kp-btn-sm rp-remove-row" uk-tooltip="Remove"><span uk-icon="trash"></span></button>
        </div>`}async function uo(e){let t=document.getElementById("rp-routes-list");if(t)try{let s=await b.get(`/sites/${e}/rp-routes`);t.innerHTML=s.length?s.map(a=>es(a.Domain,a.Upstream,a.PassHost,a.SkipVerify)).join(""):es()}catch(s){u.error("Failed to load routes: "+s.message)}}function po(e,t,s){e.addEventListener("click",async a=>{if(a.target.closest("#rp-add-row")){document.getElementById("rp-routes-list").insertAdjacentHTML("beforeend",es());return}if(a.target.closest(".rp-remove-row")){a.target.closest(".rp-route-row").remove();return}if(!a.target.closest("#rp-save-btn"))return;let n=a.target.closest("#rp-save-btn"),i=n.innerHTML;n.disabled=!0,n.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let o=[...document.querySelectorAll(".rp-route-row")].map(r=>({Domain:r.querySelector('[data-field="domain"]').value.trim(),Upstream:r.querySelector('[data-field="upstream"]').value.trim(),PassHost:r.querySelector('[data-field="pass_host"]').checked,SkipVerify:r.querySelector('[data-field="skip_verify"]').checked})).filter(r=>r.Domain&&r.Upstream);try{await b.put(`/sites/${t}/rp-routes`,o),u.success("Routes saved")}catch(r){u.error(r.message)}finally{n.disabled=!1,n.innerHTML=i}},{signal:s})}function mo(e){return e.endsWith("-nginx")?"world":e.endsWith("-php")?"code":e.endsWith("-db")?"database":e.endsWith("-redis")?"server":e.endsWith("-varnish")?"grid":e.endsWith("-pma")?"table":e.endsWith("-app")?"laptop":"bolt"}function Ja(e){let t=e.split("-").pop();return{nginx:"Nginx",php:"PHP-FPM",db:"MariaDB",redis:"Redis",varnish:"Varnish",pma:"phpMyAdmin",app:"App"}[t]??t}function Ga(e){switch(e){case"running":return"var(--kp-success)";case"exited":case"stopped":case"dead":return"var(--kp-danger)";case"created":case"configured":case"initialized":case"paused":case"stopping":case"restarting":return"var(--kp-warning)";default:return"var(--kp-text-dim)"}}function ko(e){return!e||!e.length?"":e.filter(t=>!t.name.endsWith("-infra")).map(t=>`
            <span class="kp-health-badge"
                data-container="${g(t.name)}"
                title="Restart the Container"
                style="cursor:pointer;color:${Ga(t.status)}">
                <span uk-icon="icon: ${mo(t.name)}; ratio: 1.1"></span>
                <span class="kp-health-badge-label">${g(Ja(t.name))}</span>
            </span>
        `).join("")}function bo(e,t,s){let a=e.querySelector("#sd-health-badges");if(!a)return;let n=location.protocol==="https:"?"wss":"ws",i=new WebSocket(`${n}://${location.host}/api/sites/${t}/health/stream`),o=[],r=()=>{s.aborted||(a.innerHTML=ko(o),a.querySelectorAll(".kp-health-badge").forEach(l=>{l.addEventListener("click",async()=>{l.style.color=Ga("restarting");let c=l.dataset.container,d=c.split("-").pop();try{await b.post(`/sites/${t}/containers/${d}/restart`),u.success(`${Ja(c)} restarted`)}catch(m){u.error(m.message)}r()})}))};i.onmessage=l=>{try{o=JSON.parse(l.data),r()}catch{}},s.addEventListener("abort",()=>{i.readyState<WebSocket.CLOSING&&i.close()},{once:!0})}async function Xa(e,{id:t,tab:s},a){let[{site:n,domains:i,sftp:o},r,l]=await Promise.all([b.get(`/sites/${t}`),b.get("/sites"),b.get(`/sites/${t}/configs`)]);if(a.aborted)return;let c=Array.isArray(r)?r:[],d=c.filter(y=>y.ID===n.ParentID||y.ParentID===n.ID),m=n.SiteType===1||n.SiteType===2,p=[1,2,4,5,7].includes(n.SiteType),k=n.SiteType===6,f=ie(n),v=[1,2,4,5,7].includes(n.SiteType),h=[1,2,4,5,7].includes(n.SiteType),w=window.KP?.user?.role===99;if(e.innerHTML=`
        <div class="kp-view-header">
            <div class="uk-flex uk-flex-middle" style="gap:12px">
                <button class="kp-btn-icon" id="sd-back"><span uk-icon="arrow-left"></span></button>
                <div class="kp-site-nav-wrap">
                    <select id="sd-site-nav" class="uk-select kp-select">
                        ${c.map(y=>`<option value="${y.ID}" ${y.ID===n.ID?"selected":""}>${y.Name}</option>`).join("")}
                    </select>
                    <span class="kp-site-nav-arrow">&#9660;</span>
                </div>
                ${k?"":ae(n.SiteStatus)}
            </div>
            <div class="uk-flex" style="gap:8px;flex-wrap:wrap">
                ${k?"":`
                ${n.SiteStatus===1?`<button class="uk-button kp-btn-ghost kp-btn-sm" data-action="stop" data-id="${t}" uk-tooltip="Stop the Site"><span uk-icon="ban"></span></button>`:`<button class="uk-button kp-btn-ghost kp-btn-sm" data-action="start" data-id="${t}" uk-tooltip="Start the Site"><span uk-icon="play"></span></button>`}
                <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="restart" data-id="${t}" uk-tooltip="Restart the Site"><span uk-icon="refresh"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="flush" data-id="${t}" uk-tooltip="Flush the Caches"><span uk-icon="bolt"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="fix-permissions" data-id="${t}" aria-label="Fix Permissions" uk-tooltip="Fix Permissions"><span uk-icon="lock" aria-hidden="true"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm kp-btn-recreate" id="sd-recreate" ${f?"disabled":""} uk-tooltip="Recreate &amp; Update the Pod"><span uk-icon="history"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="sd-clone" uk-tooltip="Clone the Site"><span uk-icon="move"></span></button>
                `}
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="sd-rename" uk-tooltip="Rename the Site"><span uk-icon="tag"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="sd-edit" uk-tooltip="Edit the Site"><span uk-icon="pencil"></span></button>
            </div>
        </div>
 
        ${f?`
        <div role="alert" class="${n.Runtime?.state==="deprecated"?"uk-alert uk-alert-warning kp-update-banner":"uk-alert-danger kp-resource-warning-banner"}">
            <div class="kp-update-banner-row">
                <p><span uk-icon="icon: warning" aria-hidden="true"></span> <strong>${f}</strong></p>
            </div>
        </div>`:""}
        ${k?`
        <!-- tab pills (reverse proxy) -->
        <ul class="kp-tab-pills" id="kp-site-pills">
            <li data-pill="0"><a href="#">Routes</a></li>
            <li id="kp-manage-pill">
                <a href="javascript:void(0);" class="kp-pill-dropdown-btn">
                    Manage <span uk-icon="icon: chevron-down; ratio: 0.8"></span>
                </a>
                <div class="kp-pill-dropdown" id="kp-manage-dropdown" hidden>
                    <div class="kp-pill-dropdown-section">Config</div>
                    <a href="#" data-switcher="3"><span uk-icon="icon: bolt; ratio: 0.85"></span> Proxy Cache</a>
                    <hr>
                    <div class="kp-pill-dropdown-section">Security</div>
                    <a href="#" data-switcher="4"><span uk-icon="icon: lock; ratio: 0.85"></span> Security</a>
                    <a href="#" data-switcher="5"><span uk-icon="icon: lifesaver; ratio: 0.85"></span> WAF</a>
                    <a href="#" data-switcher="6"><span uk-icon="icon: user; ratio: 0.85"></span> Basic Auth</a>
                    ${w?`<hr>
                    <div class="kp-pill-dropdown-section">Access</div>
                    <a href="#" data-switcher="managers"><span uk-icon="icon: users; ratio: 0.85"></span> Managers</a>`:""}
                </div>
            </li>
            <li data-pill="1"><a href="#">Stats</a></li>
            <li data-pill="2"><a href="#">Logs</a></li>
        </ul>

        <!-- switcher panels -->
        <ul class="uk-switcher" id="kp-site-switcher">
            <li>${co()}</li>
            <li>${St(t,n.SiteType)}</li>
            <li>${Ot(t,n.SiteType)}</li>
            <li>${Dt(t,l[6])}</li>
            <li>${Pe(t)}</li>
            <li id="waf-tab-panel"></li>
            <li>${At()}</li>
            ${w?`<li>${zt()}</li>`:""}
        </ul>
        `:`

        <!-- tab pills -->
        <ul class="kp-tab-pills" id="kp-site-pills">
            <li data-pill="0"><a href="#">Overview</a></li>
            <li id="kp-manage-pill">
                <a href="javascript:void(0);" class="kp-pill-dropdown-btn">
                    Manage <span uk-icon="icon: chevron-down; ratio: 0.8"></span>
                </a>
                <div class="kp-pill-dropdown" id="kp-manage-dropdown" hidden>
                    <div class="kp-pill-dropdown-section">Config</div>
                    <a href="#" data-switcher="2"><span uk-icon="icon: settings; ratio: 0.85"></span> Nginx</a>
                    ${m?'<a href="#" data-switcher="3"><span uk-icon="icon: code; ratio: 0.85"></span> PHP</a>':""}
                    <a href="#" data-switcher="${m?4:3}"><span uk-icon="icon: database; ratio: 0.85"></span> MariaDB</a>
                    <a href="#" data-switcher="${m?5:4}"><span uk-icon="icon: bolt; ratio: 0.85"></span> Proxy Cache</a>
                    <a href="#" data-switcher="${m?6:5}"><span uk-icon="icon: server; ratio: 0.85"></span> Redis</a>
                    <a href="#" data-switcher="${m?7:6}"><span uk-icon="icon: world; ratio: 0.85"></span> Varnish</a>
                    ${p?'<a href="#" id="sd-smtp-tab" data-switcher="smtp"><span uk-icon="icon: mail; ratio: 0.85"></span> SMTP</a>':""}
                    <hr>
                    <div class="kp-pill-dropdown-section">Security</div>
                    <a href="#" data-switcher="${m?9:8}"><span uk-icon="icon: lock; ratio: 0.85"></span> Security</a>
                    <a href="#" data-switcher="${m?10:9}"><span uk-icon="icon: lifesaver; ratio: 0.85"></span> WAF</a>
                    <a href="#" data-switcher="${m?11:10}"><span uk-icon="icon: user; ratio: 0.85"></span> Basic Auth</a>
                    <hr>
                    <div class="kp-pill-dropdown-section">Tools</div>
                    ${n.SiteType===1?`<a href="#" data-switcher="${m?12:11}"><span uk-icon="icon: file-text; ratio: 0.85"></span> WP-CLI</a>`:""}
                    ${n.SiteType===1?'<a href="#" data-switcher="wordpress"><span uk-icon="icon: wordpress; ratio: 0.85"></span> WordPress</a>':""}
                    <a href="#" data-switcher="${n.SiteType===1?m?13:12:m?12:11}"><span uk-icon="icon: history; ratio: 0.85"></span> Backups</a>
                    ${h?'<a href="#" data-switcher="database"><span uk-icon="icon: table; ratio: 0.85"></span> Database</a>':""}
                    ${v?`<a href="#" data-switcher="${n.SiteType===1?m?14:13:m?13:12}"><span uk-icon="icon: clock; ratio: 0.85"></span> Crons</a>`:""}
                    <a href="#" data-switcher="${(n.SiteType===1?m?15:14:m?14:13)-(v?0:1)}"><span uk-icon="icon: forward; ratio: 0.85"></span> Redirects</a>
                    <a href="#" data-switcher="files"><span uk-icon="icon: folder; ratio: 0.85"></span> Files</a>
                    ${w?`<hr>
                    <div class="kp-pill-dropdown-section">Access</div>
                    <a href="#" data-switcher="managers"><span uk-icon="icon: users; ratio: 0.85"></span> Managers</a>`:""}
                </div>
            </li>
            <li data-pill="1"><a href="#">Stats</a></li>
            <li data-pill="${m?8:7}"><a href="#">Logs</a></li>
        </ul>

        <!-- switcher panels (driven by pills above) -->
        <ul class="uk-switcher" id="kp-site-switcher">
            <li>${qa(n,i??[],o,n.ParentID??0,c.find(y=>y.ID===n.ParentID)?.Name??null,d)}</li>
            <li>${St(t,n.SiteType)}</li>
            <li>${Ae(t,1,l[1])}</li>
            ${m?`<li>${Ae(t,2,l[2])}</li>`:""}
            <li>${Ae(t,3,l[3])}</li>
            <li>${Dt(t,l[6])}</li>
            <li>${Ae(t,4,l[4])}</li>
            <li>${ca(t,l[5])}</li>
            <li>${Ot(t,n.SiteType)}</li>
            <li>${Pe(t,n.SiteType===1)}</li>
            <li id="waf-tab-panel"></li>
            <li>${At()}</li>
            ${n.SiteType===1?`<li>${Fa(t)}</li>`:""}
            <li>${oa(t)}</li>
            ${v?`<li>${ua(t)}</li>`:""}
            <li>${Aa()}</li>
            ${h?`<li>${ha(t,n.SiteType)}</li>`:""}
            ${n.SiteType===1?`<li>${Oa()}</li>`:""}
            ${w?`<li>${zt()}</li>`:""}
            ${p?`<li>${Na(!m)}</li>`:""}
            <li>${$a(t)}</li>
        </ul>`}`,document.getElementById("sd-back").addEventListener("click",()=>C.go("sites")),document.getElementById("sd-edit").addEventListener("click",()=>na(n)),document.getElementById("sd-rename").addEventListener("click",async()=>{let y=await Ts(n.Name);if(!(!y||y===n.Name)){P("Renaming Site","Moving the database, files, and pod \u2014 this may take a few minutes...");try{await b.post(`/sites/${t}/rename`,{name:y},18e5),T(),u.success(`Site renamed to '${y}'`),a.aborted||C.go("site-detail",{id:t})}catch(S){T(),u.error(S.message)}}}),document.getElementById("sd-site-nav")?.addEventListener("change",y=>{C.go("site-detail",{id:y.target.value})}),et(e,a),Ze(e,s),le(e),La(e,t,a),Ua(e,t,a),Qt(t,s,a),k){if(po(e,t,a),Nt(e,t,a),uo(t),Et(e,t,n.SiteType,a),Lt(e,t,n.SiteType,a),Bt(e,t),Ie(e,t),Va(e,t,s),w){let y=e.querySelector("#kp-site-switcher"),S=e.querySelector('a[data-switcher="managers"]'),$=e.querySelector("#managers-panel");y&&S&&$&&(S.dataset.switcher=String([...y.children].findIndex(L=>L.contains($)))),Vt(e,t),Kt(e,t)}return}document.getElementById("sd-recreate").addEventListener("click",async()=>{P("Recreating Pod","Recreating containers for this site...");try{await b.post(`/sites/${t}/recreate`,{prune:window.KP?.user?.role===99}),T(),u.success("Pod recreated"),a.aborted||C.go("site-detail",{id:t})}catch(y){T(),u.error(y.message)}}),document.getElementById("sd-clone")?.addEventListener("click",async()=>{let y=await Ls(n.Name);if(y){P("Cloning Site","Copying files and database \u2014 this may take a few minutes...");try{await b.post(`/sites/${t}/clone`,y,6e5),T(),u.success(`Site cloned as '${y.name}'`),a.aborted||C.go("sites")}catch(S){T(),u.error(S.message)}}}),Nt(e,t,a),Ia(e,t),n.SiteType===1&&ja(e,t),Ma(e,t,n,d),ra(e,t),ve(e,t),v&&(ma(e,t),tt(e,t)),Da(e,t),Ra(t);let x=e.querySelector("#kp-site-switcher"),E=e.querySelector('a[data-switcher="files"]');if(x&&E&&(E.dataset.switcher=String(x.children.length-1)),Ea(e,t),j(e,t),p){let y=e.querySelector("#sd-smtp-tab"),S=e.querySelector("#smtp-panel");y.dataset.switcher=String([...x.children].findIndex($=>$.contains(S))),Ha(S,y,t)}if(h){let y=e.querySelector('a[data-switcher="database"]'),S=e.querySelector("#dbtools-panel");x&&y&&S&&(y.dataset.switcher=String([...x.children].findIndex($=>$.contains(S)))),va(e,t),ga(e,s)}if(n.SiteType===1){let y=e.querySelector('a[data-switcher="wordpress"]'),S=e.querySelector("#wpupdates-panel");x&&y&&S&&(y.dataset.switcher=String([...x.children].findIndex($=>$.contains(S)))),Ka(e,t),Zt(e,t)}if(w){let y=e.querySelector('a[data-switcher="managers"]'),S=e.querySelector("#managers-panel");x&&y&&S&&(y.dataset.switcher=String([...x.children].findIndex($=>$.contains(S)))),Vt(e,t),Kt(e,t)}bo(e,t,a),Et(e,t,n.SiteType,a),Lt(e,t,n.SiteType,a),Va(e,t,s),Bt(e,t),Ie(e,t),_a(i??[])}var $s=di(Yn());async function ft(e){let t=document.getElementById("totp-qr-img"),s=document.getElementById("totp-qr-wrap");if(!t||!s)return;if(s.querySelectorAll(".totp-uri-text").forEach(n=>n.remove()),typeof $s.default<"u")try{let n=await new Promise((i,o)=>{$s.default.toDataURL(e,{width:220,margin:2},(r,l)=>{r?o(r):i(l)})});t.src=n,t.style.display="";return}catch{}let a=document.createElement("p");a.className="totp-uri-text kp-muted uk-text-small",a.style.wordBreak="break-all",a.textContent=e,s.appendChild(a)}function ht(e){document.getElementById("kp-backup-codes-modal")?.remove();let s=`
        <div id="kp-backup-codes-modal" uk-modal="bg-close:false;esc-close:false">
            <div class="uk-modal-dialog kp-modal uk-modal-body" style="max-width:480px">
                <h3 class="uk-modal-title" style="color:var(--kp-yellow,#f0b429)">
                    <span uk-icon="warning"></span>&nbsp;Save Your Backup Codes
                </h3>
                <p class="kp-muted uk-text-small uk-margin-small-bottom">
                    These codes let you access your account if you lose your authenticator.
                    Each code works <strong>once only</strong>. Keep them somewhere safe.
                </p>
                <div class="kp-backup-codes-grid uk-margin-small">${e.map(n=>`<code class="kp-backup-code">${n}</code>`).join("")}</div>
                <p class="kp-muted uk-text-small uk-margin-small-top">
                    These codes will <strong>not</strong> be shown again.
                </p>
                <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                    <button id="kp-backup-copy-btn" class="uk-button kp-btn-ghost">Copy All</button>
                    <button id="kp-backup-done-btn" class="uk-button kp-btn-primary">I've Saved These</button>
                </div>
            </div>
        </div>`;document.body.insertAdjacentHTML("beforeend",s);let a=UIkit.modal("#kp-backup-codes-modal");a.show(),document.getElementById("kp-backup-copy-btn").addEventListener("click",()=>{let n=e.join(`
`),i=document.getElementById("kp-backup-copy-btn");if(navigator.clipboard)navigator.clipboard.writeText(n).then(()=>{i.textContent="Copied!"});else{let o=document.createElement("textarea");o.value=n,o.style.cssText="position:fixed;opacity:0",document.body.appendChild(o),o.select();try{document.execCommand("copy"),i.textContent="Copied!"}catch{}o.remove()}}),document.getElementById("kp-backup-done-btn").addEventListener("click",()=>{a.hide(),document.getElementById("kp-backup-codes-modal")?.remove(),C.go("users")})}function Qn(e){document.body.insertAdjacentHTML("beforeend",`
        <div id="kp-create-user-modal" uk-modal>
            <div class="uk-modal-dialog kp-modal uk-modal-body uk-width-large">
                <button class="uk-modal-close-default" type="button" uk-close></button>
                <h3 class="kp-view-title">New User</h3>
                <form id="create-user-form" class="uk-form-stacked uk-margin-top">
                    <div class="uk-grid-small" uk-grid>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">First Name</label>
                            <input class="uk-input kp-input" name="fname" type="text" required>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Last Name</label>
                            <input class="uk-input kp-input" name="lname" type="text" required>
                        </div>
                        <div class="uk-width-1-1">
                            <label class="kp-label">Username</label>
                            <input class="uk-input kp-input" name="uname" type="text" required>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Email</label>
                            <input class="uk-input kp-input" name="email" type="email" required>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Phone</label>
                            <input class="uk-input kp-input" name="phone" type="tel" required>
                        </div>
                        <div class="uk-width-1-1">
                            <label class="kp-label uk-margin-small-bottom">Notifications</label>
                            <div class="uk-flex" style="gap:24px">
                                <label><input class="uk-checkbox" type="checkbox" name="notify_email"> &nbsp;Email</label>
                                <label><input class="uk-checkbox" type="checkbox" name="notify_sms"> &nbsp;SMS</label>
                            </div>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Password</label>
                            <input class="uk-input kp-input" name="password" type="password" required>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Role</label>
                            <select class="uk-select kp-select" name="role">
                                <option value="50">Manager</option>
                                <option value="99">Admin</option>
                            </select>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button type="button" class="uk-button kp-btn-ghost uk-modal-close">Cancel</button>
                        <button type="submit" class="uk-button kp-btn-primary">Create User</button>
                    </div>
                </form>

                <div id="cu-totp-section" style="display:none">
                    <hr class="uk-divider-muted uk-margin-top">
                    <h4 class="uk-margin-small-bottom kp-view-title">Two-Factor Authentication</h4>
                    <div class="uk-flex uk-flex-middle" style="gap:12px">
                        <span class="kp-badge kp-badge-manager" style="font-size:0.75rem">Disabled</span>
                        <button id="cu-totp-setup-btn" class="uk-button kp-btn-primary kp-btn-sm">Enable TOTP</button>
                    </div>
                    <div id="totp-setup-area" style="display:none" class="uk-margin-top">
                        <p class="kp-muted uk-text-small">Scan the QR code with your authenticator app, then enter the 6-digit code to activate.</p>
                        <div class="uk-text-center uk-margin-small" id="totp-qr-wrap">
                            <img id="totp-qr-img" style="display:none;width:220px;height:220px;border-radius:6px" alt="TOTP QR Code">
                        </div>
                        <p class="kp-muted uk-text-small uk-text-center uk-margin-remove-top">
                            Manual key: <code id="totp-secret-text" style="word-break:break-all"></code>
                        </p>
                        <div class="uk-flex" style="gap:8px;margin-top:8px">
                            <input class="uk-input kp-input" id="totp-confirm-code" type="text" inputmode="numeric" maxlength="6" placeholder="6-digit code" style="letter-spacing:0.2em">
                            <button id="cu-totp-confirm-btn" class="uk-button kp-btn-primary" style="white-space:nowrap">Confirm &amp; Enable</button>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top">
                        <button id="cu-totp-skip-btn" class="uk-button kp-btn-ghost">Skip for now</button>
                    </div>
                </div>
            </div>
        </div>`);let s=UIkit.modal("#kp-create-user-modal");s.show(),document.getElementById("create-user-form").addEventListener("submit",async a=>{a.preventDefault();let n=a.target.querySelector('[type="submit"]'),i=n.innerHTML;n.disabled=!0,n.innerHTML='<div uk-spinner="ratio: 0.6"></div> Creating...';let o=new FormData(a.target),r={fname:o.get("fname").trim(),lname:o.get("lname").trim(),uname:o.get("uname").trim(),email:o.get("email").trim(),phone:o.get("phone").trim(),password:o.get("password"),role:parseInt(o.get("role")),notify_email:o.get("notify_email")==="on",notify_sms:o.get("notify_sms")==="on"};try{let l=oe(await b.post("/users",r));document.getElementById("users-grid").insertAdjacentHTML("beforeend",gt(l)),u.success(`User '${l.uname}' created`),document.getElementById("create-user-form").style.display="none",document.getElementById("cu-totp-section").style.display="",cr(l.id,s)}catch(l){u.error(l.message),n.disabled=!1,n.innerHTML=i}}),document.getElementById("kp-create-user-modal").addEventListener("hidden",()=>document.getElementById("kp-create-user-modal")?.remove())}function cr(e,t){let s=()=>{t.hide(),document.getElementById("kp-create-user-modal")?.remove(),C.go("users")};document.getElementById("cu-totp-skip-btn").addEventListener("click",s),document.getElementById("cu-totp-setup-btn").addEventListener("click",async()=>{let a=document.getElementById("cu-totp-setup-btn");a.disabled=!0,a.textContent="Setting up\u2026";try{let n=await b.post(`/users/${e}/totp/setup`,{});document.getElementById("totp-secret-text").textContent=n.secret,document.getElementById("totp-setup-area").style.display="",document.getElementById("cu-totp-skip-btn").style.display="none",await ft(n.uri)}catch(n){u.error(n.message),a.disabled=!1,a.textContent="Enable TOTP"}}),document.getElementById("cu-totp-confirm-btn").addEventListener("click",async()=>{let a=document.getElementById("totp-confirm-code").value.trim();if(a.length!==6){u.error("Enter a 6-digit code");return}let n=document.getElementById("cu-totp-confirm-btn");n.disabled=!0;try{let i=await b.post(`/users/${e}/totp/confirm`,{code:a});t.hide(),document.getElementById("kp-create-user-modal")?.remove(),u.success("TOTP enabled"),i.backup_codes?.length?ht(i.backup_codes):C.go("users")}catch(i){u.error(i.message),n.disabled=!1}})}async function Zn(e,t){document.getElementById("kp-edit-user-modal")?.remove();let s;try{s=oe(await b.get(`/users/${t}`))}catch(m){u.error(m.message);return}let a=window.KP?.user?.role===99,n=Number(t)===Number(window.KP?.user?.id),i=s.node_uid>0,o=`
        <div id="kp-edit-user-modal" uk-modal>
            <div class="uk-modal-dialog kp-modal uk-modal-body uk-width-large">
                <button class="uk-modal-close-default" type="button" uk-close></button>
                <h3 class="kp-view-title">Edit User \u2014 ${s.uname}</h3>
                ${i?'<p class="kp-muted uk-text-small uk-margin-small-top">Synced from the parent node \u2014 changes here are overwritten the next time this user signs in from the parent.</p>':""}
                <form id="edit-user-form" class="uk-form-stacked uk-margin-top">
                    <div class="uk-grid-small" uk-grid>
                        ${a?`
                        <div class="uk-width-1-1">
                            <label class="kp-label">Username</label>
                            <input class="uk-input kp-input" name="uname" type="text" value="${g(s.uname)}" autocomplete="off">
                        </div>`:""}
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">First Name</label>
                            <input class="uk-input kp-input" name="fname" type="text" value="${g(s.fname)}" required>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Last Name</label>
                            <input class="uk-input kp-input" name="lname" type="text" value="${g(s.lname)}" required>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Email</label>
                            <input class="uk-input kp-input" name="email" type="email" value="${g(s.email)}" required>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Phone</label>
                            <input class="uk-input kp-input" name="phone" type="tel" value="${g(s.phone||"")}" required>
                        </div>
                        <div class="uk-width-1-1">
                            <label class="kp-label uk-margin-small-bottom">Notifications</label>
                            <div class="uk-flex" style="gap:24px">
                                <label><input class="uk-checkbox" type="checkbox" name="notify_email" ${s.notify_email?"checked":""}> &nbsp;Email</label>
                                <label><input class="uk-checkbox" type="checkbox" name="notify_sms" ${s.notify_sms?"checked":""}> &nbsp;SMS</label>
                            </div>
                        </div>
                        ${a?`
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Role</label>
                            <select class="uk-select kp-select" name="role">
                                <option value="50" ${s.role===50?"selected":""}>Manager</option>
                                <option value="99" ${s.role===99?"selected":""}>Admin</option>
                            </select>
                        </div>`:""}
                        ${i?"":`
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">New Password</label>
                            <input class="uk-input kp-input" name="password" type="password" placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" uk-tooltip="leave blank to keep">
                        </div>`}
                        ${n&&!i?`
                        <div class="uk-margin" id="edit-user-current-pw">
                            <label class="uk-form-label">Current Password</label>
                            <input class="uk-input kp-input" name="current_password" type="password" placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" uk-tooltip="required when changing your own password">
                        </div>`:""}                      
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button type="button" class="uk-button kp-btn-ghost uk-modal-close">Cancel</button>
                        <button type="submit" class="uk-button kp-btn-primary">Save Changes</button>
                    </div>
                </form>
                
                ${a&&s.role===50?`
                <hr class="uk-divider-muted uk-margin-top">

                <div id="edit-user-sites">
                    <h4 class="uk-margin-small-bottom kp-view-title">Assigned Sites</h4>
                    <div id="edit-user-sites-list"><div uk-spinner="ratio: 0.6"></div></div>
                </div>`:""}

                <hr class="uk-divider-muted uk-margin-top" ${i?'style="display:none"':""}>

                <div id="totp-section" ${i?'style="display:none"':""}>
                    <h4 class="uk-margin-small-bottom kp-view-title">Two-Factor Authentication</h4>
                    ${s.totp_enabled?`<div class="uk-flex uk-flex-middle" style="gap:12px">
                            <span class="kp-badge kp-badge-admin" style="font-size:0.75rem">Enabled</span>
                            <button id="totp-disable-btn" class="uk-button kp-btn-secondary kp-btn-sm">Disable TOTP</button>
                           </div>
                           ${n?`<div class="uk-flex uk-margin-small-top" style="gap:8px">
                            <input class="uk-input kp-input" id="totp-disable-password" type="password" placeholder="Current password">
                            <input class="uk-input kp-input" id="totp-disable-code" type="text" inputmode="numeric" placeholder="TOTP or backup code">
                           </div>`:""}`:`<div class="uk-flex uk-flex-middle" style="gap:12px">
                            <span class="kp-badge kp-badge-manager" style="font-size:0.75rem">Disabled</span>
                            <button id="totp-setup-btn" class="uk-button kp-btn-primary kp-btn-sm">Enable TOTP</button>
                           </div>`}
                    <div id="totp-setup-area" style="display:none" class="uk-margin-top">
                        <p class="kp-muted uk-text-small">Scan the QR code with your authenticator app, then enter the 6-digit code to activate.</p>
                        <div class="uk-text-center uk-margin-small" id="totp-qr-wrap">
                            <img id="totp-qr-img" style="display:none;width:220px;height:220px;border-radius:6px" alt="TOTP QR Code">
                        </div>
                        <p class="kp-muted uk-text-small uk-text-center uk-margin-remove-top">
                            Manual key: <code id="totp-secret-text" style="word-break:break-all"></code>
                        </p>
                        <div class="uk-flex" style="gap:8px;margin-top:8px">
                            <input class="uk-input kp-input" id="totp-confirm-code" type="text" inputmode="numeric" maxlength="6" placeholder="6-digit code" style="letter-spacing:0.2em">
                            <button id="totp-confirm-btn" class="uk-button kp-btn-primary" style="white-space:nowrap">Confirm &amp; Enable</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>`;document.body.insertAdjacentHTML("beforeend",o);let r=UIkit.modal("#kp-edit-user-modal");r.show(),document.getElementById("edit-user-form").addEventListener("submit",async m=>{m.preventDefault();let p=m.target.querySelector('[type="submit"]'),k=p.innerHTML;p.disabled=!0,p.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let f=new FormData(m.target),v={fname:f.get("fname").trim(),lname:f.get("lname").trim(),email:f.get("email").trim(),phone:f.get("phone").trim(),notify_email:f.get("notify_email")==="on",notify_sms:f.get("notify_sms")==="on"};if(a){v.role=parseInt(f.get("role"));let w=f.get("uname");w&&(v.uname=w.trim())}let h=f.get("password");h&&(v.password=h),h&&n&&(v.current_password=f.get("current_password"));try{await b.put(`/users/${t}`,v),r.hide(),document.getElementById("kp-edit-user-modal")?.remove(),u.success("User updated"),C.go("users")}catch(w){u.error(w.message),p.disabled=!1,p.innerHTML=k}});let l=document.getElementById("totp-setup-btn");l&&l.addEventListener("click",async()=>{l.disabled=!0,l.textContent="Setting up\u2026";try{let m=await b.post(`/users/${t}/totp/setup`,{});document.getElementById("totp-secret-text").textContent=m.secret,document.getElementById("totp-setup-area").style.display="",await ft(m.uri)}catch(m){u.error(m.message),l.disabled=!1,l.textContent="Enable TOTP"}});let c=document.getElementById("totp-confirm-btn");c&&c.addEventListener("click",async()=>{let m=document.getElementById("totp-confirm-code").value.trim();if(m.length!==6){u.error("Enter a 6-digit code");return}c.disabled=!0;try{let p=await b.post(`/users/${t}/totp/confirm`,{code:m});r.hide(),document.getElementById("kp-edit-user-modal")?.remove(),u.success("TOTP enabled"),p.backup_codes?.length?ht(p.backup_codes):C.go("users")}catch(p){u.error(p.message),c.disabled=!1}});let d=document.getElementById("totp-disable-btn");if(d&&d.addEventListener("click",async()=>{d.disabled=!0;try{await b.delete(`/users/${t}/totp`,n?{current_password:document.getElementById("totp-disable-password").value,code:document.getElementById("totp-disable-code").value.trim()}:void 0),u.success("TOTP disabled"),r.hide(),document.getElementById("kp-edit-user-modal")?.remove(),C.go("users")}catch(m){u.error(m.message),d.disabled=!1}}),document.getElementById("kp-edit-user-modal").addEventListener("hidden",()=>document.getElementById("kp-edit-user-modal")?.remove()),a&&s.role===50){let m=document.getElementById("edit-user-sites-list");try{let p=await b.get(`/users/${t}/sites`);m.innerHTML=p?.length?`<ul class="uk-list uk-list-collapse uk-margin-remove">${p.map(k=>`<li>${g(k.name)}</li>`).join("")}</ul>`:'<p class="kp-muted uk-text-small uk-margin-remove">No sites assigned.</p>'}catch(p){m.innerHTML="",u.error(p.message)}}}async function ei(e,t,s){if(!H()){e.innerHTML=N("Access denied");return}let a=await b.get("/users");s?.aborted||(e.innerHTML=`
        <div class="kp-view-header">
            <h1 class="kp-view-title kp-cursor" style="font-size:2rem;">Users</h1>
            <button class="uk-button kp-btn-primary" id="users-new-btn">
                <span uk-icon="plus"></span> New User
            </button>
        </div>
        <div class="kp-list-grid" id="users-grid">
            ${a.map(n=>gt(oe(n))).join("")}
        </div>`,document.getElementById("users-new-btn").addEventListener("click",()=>Qn(e)),dr(e))}function gt(e){let t=e.role===99?'<span class="kp-badge kp-badge-admin">Admin</span>':'<span class="kp-badge kp-badge-manager">Manager</span>',s=[e.notify_email?'<span uk-icon="icon: mail; ratio: 0.85" uk-tooltip="Email notifications on" style="color:var(--kp-success)"></span>':'<span uk-icon="icon: mail; ratio: 0.85" style="color:var(--kp-text-dim)" uk-tooltip="Email notifications off"></span>',e.notify_sms?'<span uk-icon="icon: receiver; ratio: 0.85" uk-tooltip="SMS notifications on" style="color:var(--kp-success)"></span>':'<span uk-icon="icon: receiver; ratio: 0.85" style="color:var(--kp-text-dim)" uk-tooltip="SMS notifications off"></span>'].join(" "),a=`${e.fname?.[0]??""}${e.lname?.[0]??""}`.toUpperCase();return`<div class="kp-list-card" data-user-id="${e.id}">
        <!-- avatar + full name -->
        <div class="kp-list-card-header">
            <span class="kp-list-card-avatar">${g(a)}</span>
            <span class="kp-list-card-title">${g(e.fname)} ${g(e.lname)}</span>
        </div>

        <!-- details -->
        <div class="kp-list-card-body">
            ${U("Username",g(e.uname),"kp-mono")}
            ${U("Email",g(e.email))}
            ${U("Role",`${t}${e.node_uid>0?' <span class="kp-badge kp-badge-manager" uk-tooltip="Synced from the parent node">Synced</span>':""}${e.blocked?' <span class="kp-status kp-status-error">Blocked</span>':""}`,"kp-list-card-value-wrap")}
            ${U("2FA",e.totp_enabled?'<span uk-icon="icon: check; ratio: 0.9" style="color:var(--kp-success)"></span>':'<span uk-icon="icon: close; ratio: 0.9" style="color:var(--kp-text-dim)"></span>')}
            ${U("Notify",s)}
            ${U("Created",g(e.created),"kp-muted kp-mono")}
        </div>

        <!-- action buttons -->
        <div class="kp-list-card-actions">
            <span class="kp-list-card-spacer"></span>
            ${e.node_uid>0&&e.id!==window.KP.user.id?`
            <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="toggle-block-user" data-uid="${e.id}" data-blocked="${e.blocked?1:0}" uk-tooltip="${e.blocked?"Unblock":"Block"} the User">
                <span uk-icon="icon: ${e.blocked?"unlock":"lock"};"></span>
            </button>`:""}
            <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="edit-user" data-uid="${e.id}" title="Edit" uk-tooltip="Edit the User">
                <span uk-icon="icon: pencil;"></span>
            </button>
            <button class="uk-button kp-btn-secondary kp-btn-sm" data-action="delete-user" data-uid="${e.id}" title="Delete" uk-tooltip="Delete the User">
                <span uk-icon="icon: trash;"></span>
            </button>
        </div>
    </div>`}function dr(e){e.addEventListener("click",async t=>{let s=t.target.closest('[data-action="delete-user"]');if(!(!s||!await _("Delete User","Delete this user? This cannot be undone.")))try{await b.delete(`/users/${s.dataset.uid}`),s.closest(".kp-list-card").remove(),u.success("User deleted")}catch(n){u.error(n.message)}}),e.addEventListener("click",async t=>{let s=t.target.closest('[data-action="edit-user"]');s&&Zn(e,s.dataset.uid)}),e.addEventListener("click",async t=>{let s=t.target.closest('[data-action="toggle-block-user"]');if(!s)return;let a=s.dataset.blocked!=="1";if(await _(a?"Block User":"Unblock User",a?"Block this synced user? They are signed out here and can no longer sign in to this node from the parent.":"Unblock this synced user?"))try{await b.put(`/users/${s.dataset.uid}/blocked`,{blocked:a});let i=oe(await b.get(`/users/${s.dataset.uid}`));s.closest(".kp-list-card").outerHTML=gt(i),u.success(a?"User blocked":"User unblocked")}catch(i){u.error(i.message)}})}async function ti(e,t={}){if(!H()){e.innerHTML=N("Access denied");return}e.innerHTML=`
        <div class="kp-view-header">
            <h1 class="kp-view-title kp-cursor" style="font-size:2rem;">Global WAF</h1>
        </div>
        <p class="kp-muted uk-text-small uk-margin-bottom">
            Global WAF settings apply to all sites. Per-site overrides are set on each site's WAF tab.
        </p>

        <!-- tab pills -->
        <ul class="kp-tab-pills" id="kp-waf-pills">
            <li data-tab="crs"><a href="#"><span uk-icon="icon: lifesaver; ratio: 0.85"></span> Core Rule Set</a></li>
            <li data-tab="autoban"><a href="#"><span uk-icon="icon: ban; ratio: 0.85"></span> Auto-Ban</a></li>
        </ul>

        <!-- switcher panels -->
        <ul class="uk-switcher uk-margin-large-bottom" id="kp-waf-switcher">

            <!-- core rule set -->
            <li>
                <div class="kp-card uk-padding-small">
                    <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                        <h3 class="kp-view-title">Web Application Firewall</h3>
                        <div class="uk-flex" style="gap:8px">
                            <a class="uk-button kp-btn-ghost kp-btn-sm" href="/api/settings/waf/export" download="podnest-waf-settings.json" uk-tooltip="Export WAF settings">
                                <span uk-icon="download"></span>
                            </a>
                            <label class="uk-button kp-btn-ghost kp-btn-sm" style="cursor:pointer" uk-tooltip="Import WAF settings from JSON">
                                <span uk-icon="upload"></span>
                                <input type="file" id="sec-waf-import" accept=".json" style="display:none">
                            </label>
                            <button class="uk-button kp-btn-primary kp-btn-sm" id="sec-waf-save" uk-tooltip="Save WAF Settings">
                                <span uk-icon="check"></span>
                            </button>
                        </div>
                    </div>
                    <p class="kp-muted uk-text-small uk-margin-small-bottom">
                        Inspects all proxied requests using the OWASP Core Rule Set.
                        Start in Detection mode to review false positives before enabling Prevention.
                        The engine recompiles in the background after saving.
                    </p>
                    <div class="uk-grid-small uk-margin-small-bottom" uk-grid>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label" for="sec-waf-mode">Mode</label>
                            <select class="uk-select kp-select" id="sec-waf-mode">
                                <option value="0">Detection \u2014 log matches only</option>
                                <option value="1">Prevention \u2014 block matching requests</option>
                            </select>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label" for="sec-waf-paranoia">Paranoia Level</label>
                            <select class="uk-select kp-select" id="sec-waf-paranoia">
                                <option value="1">1 \u2014 Baseline (recommended)</option>
                                <option value="2">2 \u2014 Moderate</option>
                                <option value="3">3 \u2014 Strict</option>
                                <option value="4">4 \u2014 Paranoid</option>
                            </select>
                        </div>
                    </div>
                    <div class="uk-grid-small uk-margin-small-bottom" uk-grid>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">
                                <input class="uk-checkbox" type="checkbox" id="sec-waf-enabled">
                                &nbsp;Enable WAF (OWASP Core Rule Set)
                            </label>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">
                                <input class="uk-checkbox" type="checkbox" id="sec-waf-audit">
                                &nbsp;Enable Audit Log
                            </label>
                        </div>
                    </div>
                    <div class="uk-margin-small-bottom">
                        <label class="kp-label" for="sec-waf-exclusions">Global Rule Exclusions</label>
                        <textarea class="uk-textarea kp-textarea kp-mono kp-waf-exclusions" id="sec-waf-exclusions" rows="15"
                            placeholder="# Numeric = rule ID, text = tag name, one per line&#10;920350&#10;attack-sqli"></textarea>
                        <p class="kp-muted uk-text-small uk-margin-small-top">
                            Numeric entries map to <span class="kp-mono">SecRuleRemoveById</span>;
                            text entries to <span class="kp-mono">SecRuleRemoveByTag</span>.
                        </p>
                    </div>
                </div>
            </li>

            <!-- auto-ban -->
            <li>${at()}</li>

        </ul>`,ur(e),Yt(e,t.tab),si(e),nt(e)}async function si(e){try{let t=await b.get("/settings/waf");if(!e.querySelector("#sec-waf-enabled"))return;e.querySelector("#sec-waf-enabled").checked=!!t.Enabled,e.querySelector("#sec-waf-audit").checked=!!t.AuditLog,e.querySelector("#sec-waf-mode").value=String(t.Mode??0),e.querySelector("#sec-waf-paranoia").value=String(t.ParanoiaLevel??1),e.querySelector("#sec-waf-exclusions").value=t.Exclusions??""}catch(t){u.error("Failed to load WAF settings: "+t.message)}}function ur(e){e.querySelector("#sec-waf-save")?.addEventListener("click",async()=>{let t=e.querySelector("#sec-waf-save"),s=t.innerHTML;t.disabled=!0,t.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await b.put("/settings/waf",{enabled:e.querySelector("#sec-waf-enabled").checked,mode:parseInt(e.querySelector("#sec-waf-mode").value,10),paranoia_level:parseInt(e.querySelector("#sec-waf-paranoia").value,10),audit_log:e.querySelector("#sec-waf-audit").checked,exclusions:e.querySelector("#sec-waf-exclusions").value.trim()}),u.success("WAF settings saved \u2014 engine recompiling in background")}catch(a){u.error(a.message)}finally{t.disabled=!1,t.innerHTML=s}}),e.querySelector("#sec-waf-import")?.addEventListener("change",async t=>{let s=t.target.files[0];if(!s)return;let a=new FormData;a.append("file",s);try{let n=await fetch("/api/settings/waf/import",{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:a}),i=n.status===204?null:await n.json().catch(()=>null);if(!n.ok)throw new Error(i?.error||`HTTP ${n.status}`);await si(e),u.success("WAF settings imported")}catch(n){u.error(n.message)}finally{t.target.value=""}})}C.register("dashboard",Ws,js);window.KP?.user?.role===99&&(C.register("disaster-recovery",_t),Ct(),setInterval(Ct,3e4));C.register("sites",Ns);C.register("site-detail",Xa);C.register("users",ei);C.register("nodes",re);C.register("settings",Mt);C.register("security",(e,t)=>Qs(e,t));C.register("waf",(e,t)=>ti(e,t));C.register("admin-logs",_s);C.register("audit-log",Ms);document.addEventListener("keydown",e=>{let t=e.target;t?.matches?.("input, textarea, select, [contenteditable='true']")&&(t.closest?.(".CodeMirror")||t.id==="wpcli-input"&&(e.key==="ArrowUp"||e.key==="ArrowDown")||["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"," "].includes(e.key)&&e.stopPropagation())},!0);document.addEventListener("click",e=>{let t=e.target.closest("[data-view]");t&&(e.preventDefault(),C.go(t.dataset.view))});document.addEventListener("click",async e=>{let t=e.target.closest("[data-action]");if(!t)return;e.stopPropagation();let{action:s,id:a}=t.dataset;switch(s){case"manage":C.go("site-detail",{id:a});break;case"start":await vt(a,"start","Starting Site","Starting all containers - please wait...");break;case"stop":await vt(a,"stop","Stopping Site","Gracefully stopping all containers - please wait...");break;case"restart":await vt(a,"restart","Restarting Site","Restarting all containers - please wait...");break;case"flush":await vt(a,"flush","Flushing Caches","Clearing container caches - please wait...");break;case"fix-permissions":await pr(t,a);break;case"delete":await mr(a);break;case"recreate":P("Recreating Pod","Recreating containers for this site - this may take a few minutes...");try{await b.post(`/sites/${a}/recreate`,{prune:window.KP?.user?.role===99}),T(),u.success("Pod recreated"),C.go("sites")}catch(n){T(),u.error(n.message)}break}});document.addEventListener("kp:bulk-action",async e=>{let{action:t,ids:s,names:a}=e.detail;if(!s.length)return;let n={start:"Starting",stop:"Stopping",restart:"Restarting",flush:"Flushing Caches",recreate:"Recreating"},i=t==="recreate"?"Please hold while we update your Pods":"Please wait...",o=t==="recreate"?1200*1e3:void 0;P(`${n[t]} ${s.length} Site${s.length!==1?"s":""}`,i);let r=await Promise.allSettled(s.map(c=>b.post(`/sites/${c}/${t}`,void 0,o))),l=r.filter(c=>c.status==="rejected").length;if(t==="recreate"&&l===0&&window.KP?.user?.role===99)try{await b.post("/sites/prune-images",void 0,15e4)}catch(c){console.warn("Dangling image cleanup failed:",c)}if(T(),l===0)u.success(`${t.charAt(0).toUpperCase()+t.slice(1)} complete for ${s.length} site${s.length!==1?"s":""}`);else if(t==="recreate"){let c=r.flatMap((d,m)=>d.status==="rejected"?[`${a?.[m]||s[m]}: ${d.reason.message}`]:[]);u.error(c.join(`
`))}else u.error(`${l} of ${s.length} sites failed \u2014 check logs`);["start","stop","restart","recreate"].includes(t)&&C.go("sites")});async function vt(e,t,s,a){P(s,a);try{if(await b.post(`/sites/${e}/${t}`),T(),u.success(s+" complete"),t!=="flush"){let{view:n,params:i}=Ke();C.go(n,i)}}catch(n){T(),u.error(n.message)}}async function pr(e,t){if(!e.disabled){e.disabled=!0;try{if(!await _("Fix Permissions","Repair ownership and permissions for this site?")||!e.isConnected)return;e.setAttribute("aria-busy","true"),(await b.post(`/sites/${t}/fix-permissions`,void 0,6e5))?.status==="repaired"&&u.success("Site permissions repaired")}catch(s){u.error(s.name==="AbortError"?"Permission repair timed out":s.message)}finally{e.removeAttribute("aria-busy"),e.disabled=!1}}}async function mr(e){if(!await _("Delete Site",`This will stop and permanently remove the pod and all its data. Are you sure?

A final backup will be created before deletion. This may take a moment.`))return;P("Deleting Site","Creating final backup and removing the pod \u2014 please wait...");let s;try{s=await fetch(`/api/sites/${e}`,{method:"DELETE",headers:{"X-CSRF-Token":window.KP?.csrf??""}})}catch{}if(T(),s?.status===403||s?.status===409){let i=await s.json().catch(()=>null);u.error(i?.error||(s.status===403?"Site deletion is forbidden":"Site is busy \u2014 try again when its current job finishes"));return}if(s?.ok&&s.headers.get("Content-Type")?.includes("gzip")){let o=(s.headers.get("Content-Disposition")??"").match(/filename="([^"]+)"/)?.[1]??`${e}_final.tar.gz`,r=await s.blob(),l=document.createElement("a");l.href=URL.createObjectURL(r),l.download=o,l.click(),URL.revokeObjectURL(l.href),u.success("Site deleted. Final backup downloaded."),C.go("sites");return}let a=!1,n=0;for(;!a&&n<10;){try{await new Promise(o=>setTimeout(o,2e3)),a=!(await b.get("/sites")).find(o=>o.ID===parseInt(e))}catch{}n++}a?(u.success("Site deleted. Final backup saved to S3."),C.go("sites")):u.error("Delete failed - site still exists after 20s")}if(window.KP?.user?.role===99){let e=document.getElementById("kp-resource-warning"),t=document.getElementById("kp-resource-warning-msg"),s=async()=>{try{let a=await b.get("/settings/resource-warning");a?.active&&e&&t?(t.textContent=`${a.current_mb}MB used, threshold ${a.threshold_mb}MB \u2014 throttling ${a.offender}.`,e.style.display=""):e&&(e.style.display="none")}catch{}};s(),setInterval(s,3e4)}window.addEventListener("hashchange",e=>{if(e.newURL!==window.location.href)return;let{view:t,params:s}=Ke();C.go(t,s)});(()=>{let e=document.getElementById("kp-totop");if(!e)return;let t=()=>{e.classList.toggle("is-visible",window.scrollY>150)};window.addEventListener("scroll",t,{passive:!0}),t(),e.addEventListener("click",()=>{window.scrollTo({top:0,behavior:"smooth"})})})();(()=>{let e=document.querySelectorAll(".kp-logout-link");e.length&&e.forEach(t=>{t.addEventListener("click",async s=>{s.preventDefault(),await fetch("/logout",{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""}}),window.location.href="/login"})})})();(()=>{let e=document.querySelectorAll(".kp-panel-update-btn");e.length&&e.forEach(t=>{t.addEventListener("click",async s=>{if(s.preventDefault(),!!await _("Update PodNest","PodNest will update and restart, and the panel will be unavailable for a minute or two. Continue?"))try{await b.post("/settings/panel-update"),e.forEach(a=>{a.disabled=!0}),u.success("The update has been queued, please wait a minute or 2 and refresh")}catch(a){u.error(a.message)}})})})();(()=>{let e=document.getElementById("kp-bn-more"),t=document.getElementById("kp-bn-more-menu"),s=document.getElementById("kp-bn-backdrop");if(!e||!t||!s)return;let a=n=>{t.hidden=!n,s.hidden=!n,e.classList.toggle("kp-bn-open",n)};e.addEventListener("click",()=>a(t.hidden)),s.addEventListener("click",()=>a(!1)),t.addEventListener("click",n=>{n.target.closest("[data-view]")&&a(!1)})})();(()=>{let e=document.querySelectorAll(".kp-pair-code-link");e.length&&e.forEach(t=>{t.addEventListener("click",async s=>{s.preventDefault();try{kr(await b.post("/nodes/pair-code"))}catch(a){u.error(a.message)}})})})();function kr({code:e,url:t,expires_in:s}){let a="kp-pair-code-modal";document.getElementById(a)?.remove();let n=`
        <div id="${a}" uk-modal>
            <div class="uk-modal-dialog kp-modal uk-modal-body" style="max-width:460px">
                <h3 class="uk-modal-title">Pairing Code</h3>
                <p class="kp-muted uk-text-small">
                    On the parent node, choose Add Node and enter this URL and code.
                    The code works once, and only for this URL.
                </p>
                <label class="kp-label">URL</label>
                <input class="uk-input kp-input" type="text" readonly value="${g(t)}">
                <label class="kp-label uk-margin-small-top">Code</label>
                <input class="uk-input kp-input" type="text" readonly value="${g(e)}"
                    style="letter-spacing:0.2em;font-size:1.2rem;text-align:center">
                <p class="kp-muted uk-text-small uk-margin-small-top">
                    Expires in <span id="kp-pair-code-ttl"></span>
                </p>
                <div class="uk-flex uk-flex-right uk-margin-top">
                    <button class="uk-button kp-btn-ghost uk-modal-close">Close</button>
                </div>
            </div>
        </div>`;document.body.insertAdjacentHTML("beforeend",n);let i=document.getElementById(a),o=document.getElementById("kp-pair-code-ttl"),r=s,l=()=>{if(r<=0){o.textContent="\u2014 expired",clearInterval(c);return}o.textContent=`${Math.floor(r/60)}:${String(r%60).padStart(2,"0")}`,r--},c=setInterval(l,1e3);l(),i.addEventListener("hidden",()=>{clearInterval(c),setTimeout(()=>i.remove(),300)},{once:!0}),UIkit.modal(i).show()}var{view:br,params:fr}=Ke();C.go(br,fr);})();
