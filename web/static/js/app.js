/*! PodNest - Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com> | MIT License */

"use strict";(()=>{var Nn=Object.create;var ks=Object.defineProperty;var Un=Object.getOwnPropertyDescriptor;var Fn=Object.getOwnPropertyNames;var Wn=Object.getPrototypeOf,jn=Object.prototype.hasOwnProperty;var I=(e,t)=>()=>{try{return t||e((t={exports:{}}).exports,t),t.exports}catch(a){throw t=0,a}};var On=(e,t,a,s)=>{if(t&&typeof t=="object"||typeof t=="function")for(let n of Fn(t))!jn.call(e,n)&&n!==a&&ks(e,n,{get:()=>t[n],enumerable:!(s=Un(t,n))||s.enumerable});return e};var zn=(e,t,a)=>(a=e!=null?Nn(Wn(e)):{},On(t||!e||!e.__esModule?ks(a,"default",{value:e,enumerable:!0}):a,e));var Ma=I((Sc,Ba)=>{Ba.exports=function(){return typeof Promise=="function"&&Promise.prototype&&Promise.prototype.then}});var X=I(ie=>{var Ot,Wi=[0,26,44,70,100,134,172,196,242,292,346,404,466,532,581,655,733,815,901,991,1085,1156,1258,1364,1474,1588,1706,1828,1921,2051,2185,2323,2465,2611,2761,2876,3034,3196,3362,3532,3706];ie.getSymbolSize=function(t){if(!t)throw new Error('"version" cannot be null or undefined');if(t<1||t>40)throw new Error('"version" should be in range from 1 to 40');return t*4+17};ie.getSymbolTotalCodewords=function(t){return Wi[t]};ie.getBCHDigit=function(e){let t=0;for(;e!==0;)t++,e>>>=1;return t};ie.setToSJISFunction=function(t){if(typeof t!="function")throw new Error('"toSJISFunc" is not a valid function.');Ot=t};ie.isKanjiModeEnabled=function(){return typeof Ot<"u"};ie.toSJIS=function(t){return Ot(t)}});var Ze=I(W=>{W.L={bit:1};W.M={bit:0};W.Q={bit:3};W.H={bit:2};function ji(e){if(typeof e!="string")throw new Error("Param is not a string");switch(e.toLowerCase()){case"l":case"low":return W.L;case"m":case"medium":return W.M;case"q":case"quartile":return W.Q;case"h":case"high":return W.H;default:throw new Error("Unknown EC Level: "+e)}}W.isValid=function(t){return t&&typeof t.bit<"u"&&t.bit>=0&&t.bit<4};W.from=function(t,a){if(W.isValid(t))return t;try{return ji(t)}catch{return a}}});var Da=I((Lc,Ra)=>{function Aa(){this.buffer=[],this.length=0}Aa.prototype={get:function(e){let t=Math.floor(e/8);return(this.buffer[t]>>>7-e%8&1)===1},put:function(e,t){for(let a=0;a<t;a++)this.putBit((e>>>t-a-1&1)===1)},getLengthInBits:function(){return this.length},putBit:function(e){let t=Math.floor(this.length/8);this.buffer.length<=t&&this.buffer.push(0),e&&(this.buffer[t]|=128>>>this.length%8),this.length++}};Ra.exports=Aa});var Na=I((Tc,Ha)=>{function _e(e){if(!e||e<1)throw new Error("BitMatrix size must be defined and greater than 0");this.size=e,this.data=new Uint8Array(e*e),this.reservedBit=new Uint8Array(e*e)}_e.prototype.set=function(e,t,a,s){let n=e*this.size+t;this.data[n]=a,s&&(this.reservedBit[n]=!0)};_e.prototype.get=function(e,t){return this.data[e*this.size+t]};_e.prototype.xor=function(e,t,a){this.data[e*this.size+t]^=a};_e.prototype.isReserved=function(e,t){return this.reservedBit[e*this.size+t]};Ha.exports=_e});var Ua=I(et=>{var Oi=X().getSymbolSize;et.getRowColCoords=function(t){if(t===1)return[];let a=Math.floor(t/7)+2,s=Oi(t),n=s===145?26:Math.ceil((s-13)/(2*a-2))*2,i=[s-7];for(let o=1;o<a-1;o++)i[o]=i[o-1]-n;return i.push(6),i.reverse()};et.getPositions=function(t){let a=[],s=et.getRowColCoords(t),n=s.length;for(let i=0;i<n;i++)for(let o=0;o<n;o++)i===0&&o===0||i===0&&o===n-1||i===n-1&&o===0||a.push([s[i],s[o]]);return a}});var ja=I(Wa=>{var zi=X().getSymbolSize,Fa=7;Wa.getPositions=function(t){let a=zi(t);return[[0,0],[a-Fa,0],[0,a-Fa]]}});var Oa=I(B=>{B.Patterns={PATTERN000:0,PATTERN001:1,PATTERN010:2,PATTERN011:3,PATTERN100:4,PATTERN101:5,PATTERN110:6,PATTERN111:7};var oe={N1:3,N2:3,N3:40,N4:10};B.isValid=function(t){return t!=null&&t!==""&&!isNaN(t)&&t>=0&&t<=7};B.from=function(t){return B.isValid(t)?parseInt(t,10):void 0};B.getPenaltyN1=function(t){let a=t.size,s=0,n=0,i=0,o=null,r=null;for(let l=0;l<a;l++){n=i=0,o=r=null;for(let c=0;c<a;c++){let m=t.get(l,c);m===o?n++:(n>=5&&(s+=oe.N1+(n-5)),o=m,n=1),m=t.get(c,l),m===r?i++:(i>=5&&(s+=oe.N1+(i-5)),r=m,i=1)}n>=5&&(s+=oe.N1+(n-5)),i>=5&&(s+=oe.N1+(i-5))}return s};B.getPenaltyN2=function(t){let a=t.size,s=0;for(let n=0;n<a-1;n++)for(let i=0;i<a-1;i++){let o=t.get(n,i)+t.get(n,i+1)+t.get(n+1,i)+t.get(n+1,i+1);(o===4||o===0)&&s++}return s*oe.N2};B.getPenaltyN3=function(t){let a=t.size,s=0,n=0,i=0;for(let o=0;o<a;o++){n=i=0;for(let r=0;r<a;r++)n=n<<1&2047|t.get(o,r),r>=10&&(n===1488||n===93)&&s++,i=i<<1&2047|t.get(r,o),r>=10&&(i===1488||i===93)&&s++}return s*oe.N3};B.getPenaltyN4=function(t){let a=0,s=t.data.length;for(let i=0;i<s;i++)a+=t.data[i];return Math.abs(Math.ceil(a*100/s/5)-10)*oe.N4};function Vi(e,t,a){switch(e){case B.Patterns.PATTERN000:return(t+a)%2===0;case B.Patterns.PATTERN001:return t%2===0;case B.Patterns.PATTERN010:return a%3===0;case B.Patterns.PATTERN011:return(t+a)%3===0;case B.Patterns.PATTERN100:return(Math.floor(t/2)+Math.floor(a/3))%2===0;case B.Patterns.PATTERN101:return t*a%2+t*a%3===0;case B.Patterns.PATTERN110:return(t*a%2+t*a%3)%2===0;case B.Patterns.PATTERN111:return(t*a%3+(t+a)%2)%2===0;default:throw new Error("bad maskPattern:"+e)}}B.applyMask=function(t,a){let s=a.size;for(let n=0;n<s;n++)for(let i=0;i<s;i++)a.isReserved(i,n)||a.xor(i,n,Vi(t,i,n))};B.getBestMask=function(t,a){let s=Object.keys(B.Patterns).length,n=0,i=1/0;for(let o=0;o<s;o++){a(o),B.applyMask(o,t);let r=B.getPenaltyN1(t)+B.getPenaltyN2(t)+B.getPenaltyN3(t)+B.getPenaltyN4(t);B.applyMask(o,t),r<i&&(i=r,n=o)}return n}});var Vt=I(zt=>{var Y=Ze(),tt=[1,1,1,1,1,1,1,1,1,1,2,2,1,2,2,4,1,2,4,4,2,4,4,4,2,4,6,5,2,4,6,6,2,5,8,8,4,5,8,8,4,5,8,11,4,8,10,11,4,9,12,16,4,9,16,16,6,10,12,18,6,10,17,16,6,11,16,19,6,13,18,21,7,14,21,25,8,16,20,25,8,17,23,25,9,17,23,34,9,18,25,30,10,20,27,32,12,21,29,35,12,23,34,37,12,25,34,40,13,26,35,42,14,28,38,45,15,29,40,48,16,31,43,51,17,33,45,54,18,35,48,57,19,37,51,60,19,38,53,63,20,40,56,66,21,43,59,70,22,45,62,74,24,47,65,77,25,49,68,81],st=[7,10,13,17,10,16,22,28,15,26,36,44,20,36,52,64,26,48,72,88,36,64,96,112,40,72,108,130,48,88,132,156,60,110,160,192,72,130,192,224,80,150,224,264,96,176,260,308,104,198,288,352,120,216,320,384,132,240,360,432,144,280,408,480,168,308,448,532,180,338,504,588,196,364,546,650,224,416,600,700,224,442,644,750,252,476,690,816,270,504,750,900,300,560,810,960,312,588,870,1050,336,644,952,1110,360,700,1020,1200,390,728,1050,1260,420,784,1140,1350,450,812,1200,1440,480,868,1290,1530,510,924,1350,1620,540,980,1440,1710,570,1036,1530,1800,570,1064,1590,1890,600,1120,1680,1980,630,1204,1770,2100,660,1260,1860,2220,720,1316,1950,2310,750,1372,2040,2430];zt.getBlocksCount=function(t,a){switch(a){case Y.L:return tt[(t-1)*4+0];case Y.M:return tt[(t-1)*4+1];case Y.Q:return tt[(t-1)*4+2];case Y.H:return tt[(t-1)*4+3];default:return}};zt.getTotalCodewordsCount=function(t,a){switch(a){case Y.L:return st[(t-1)*4+0];case Y.M:return st[(t-1)*4+1];case Y.Q:return st[(t-1)*4+2];case Y.H:return st[(t-1)*4+3];default:return}}});var za=I(nt=>{var qe=new Uint8Array(512),at=new Uint8Array(256);(function(){let t=1;for(let a=0;a<255;a++)qe[a]=t,at[t]=a,t<<=1,t&256&&(t^=285);for(let a=255;a<512;a++)qe[a]=qe[a-255]})();nt.log=function(t){if(t<1)throw new Error("log("+t+")");return at[t]};nt.exp=function(t){return qe[t]};nt.mul=function(t,a){return t===0||a===0?0:qe[at[t]+at[a]]}});var Va=I(Ie=>{var Kt=za();Ie.mul=function(t,a){let s=new Uint8Array(t.length+a.length-1);for(let n=0;n<t.length;n++)for(let i=0;i<a.length;i++)s[n+i]^=Kt.mul(t[n],a[i]);return s};Ie.mod=function(t,a){let s=new Uint8Array(t);for(;s.length-a.length>=0;){let n=s[0];for(let o=0;o<a.length;o++)s[o]^=Kt.mul(a[o],n);let i=0;for(;i<s.length&&s[i]===0;)i++;s=s.slice(i)}return s};Ie.generateECPolynomial=function(t){let a=new Uint8Array([1]);for(let s=0;s<t;s++)a=Ie.mul(a,new Uint8Array([1,Kt.exp(s)]));return a}});var Ga=I((Mc,Ja)=>{var Ka=Va();function Jt(e){this.genPoly=void 0,this.degree=e,this.degree&&this.initialize(this.degree)}Jt.prototype.initialize=function(t){this.degree=t,this.genPoly=Ka.generateECPolynomial(this.degree)};Jt.prototype.encode=function(t){if(!this.genPoly)throw new Error("Encoder not initialized");let a=new Uint8Array(t.length+this.degree);a.set(t);let s=Ka.mod(a,this.genPoly),n=this.degree-s.length;if(n>0){let i=new Uint8Array(this.degree);return i.set(s,n),i}return s};Ja.exports=Jt});var Gt=I(Xa=>{Xa.isValid=function(t){return!isNaN(t)&&t>=1&&t<=40}});var Xt=I(z=>{var Ya="[0-9]+",Ki="[A-Z $%*+\\-./:]+",Be="(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";Be=Be.replace(/u/g,"\\u");var Ji="(?:(?![A-Z0-9 $%*+\\-./:]|"+Be+`)(?:.|[\r
]))+`;z.KANJI=new RegExp(Be,"g");z.BYTE_KANJI=new RegExp("[^A-Z0-9 $%*+\\-./:]+","g");z.BYTE=new RegExp(Ji,"g");z.NUMERIC=new RegExp(Ya,"g");z.ALPHANUMERIC=new RegExp(Ki,"g");var Gi=new RegExp("^"+Be+"$"),Xi=new RegExp("^"+Ya+"$"),Yi=new RegExp("^[A-Z0-9 $%*+\\-./:]+$");z.testKanji=function(t){return Gi.test(t)};z.testNumeric=function(t){return Xi.test(t)};z.testAlphanumeric=function(t){return Yi.test(t)}});var Q=I(A=>{var Qi=Gt(),Yt=Xt();A.NUMERIC={id:"Numeric",bit:1,ccBits:[10,12,14]};A.ALPHANUMERIC={id:"Alphanumeric",bit:2,ccBits:[9,11,13]};A.BYTE={id:"Byte",bit:4,ccBits:[8,16,16]};A.KANJI={id:"Kanji",bit:8,ccBits:[8,10,12]};A.MIXED={bit:-1};A.getCharCountIndicator=function(t,a){if(!t.ccBits)throw new Error("Invalid mode: "+t);if(!Qi.isValid(a))throw new Error("Invalid version: "+a);return a>=1&&a<10?t.ccBits[0]:a<27?t.ccBits[1]:t.ccBits[2]};A.getBestModeForData=function(t){return Yt.testNumeric(t)?A.NUMERIC:Yt.testAlphanumeric(t)?A.ALPHANUMERIC:Yt.testKanji(t)?A.KANJI:A.BYTE};A.toString=function(t){if(t&&t.id)return t.id;throw new Error("Invalid mode")};A.isValid=function(t){return t&&t.bit&&t.ccBits};function Zi(e){if(typeof e!="string")throw new Error("Param is not a string");switch(e.toLowerCase()){case"numeric":return A.NUMERIC;case"alphanumeric":return A.ALPHANUMERIC;case"kanji":return A.KANJI;case"byte":return A.BYTE;default:throw new Error("Unknown mode: "+e)}}A.from=function(t,a){if(A.isValid(t))return t;try{return Zi(t)}catch{return a}}});var sn=I(re=>{var it=X(),eo=Vt(),Qa=Ze(),Z=Q(),Qt=Gt(),en=7973,Za=it.getBCHDigit(en);function to(e,t,a){for(let s=1;s<=40;s++)if(t<=re.getCapacity(s,a,e))return s}function tn(e,t){return Z.getCharCountIndicator(e,t)+4}function so(e,t){let a=0;return e.forEach(function(s){let n=tn(s.mode,t);a+=n+s.getBitsLength()}),a}function ao(e,t){for(let a=1;a<=40;a++)if(so(e,a)<=re.getCapacity(a,t,Z.MIXED))return a}re.from=function(t,a){return Qt.isValid(t)?parseInt(t,10):a};re.getCapacity=function(t,a,s){if(!Qt.isValid(t))throw new Error("Invalid QR Code version");typeof s>"u"&&(s=Z.BYTE);let n=it.getSymbolTotalCodewords(t),i=eo.getTotalCodewordsCount(t,a),o=(n-i)*8;if(s===Z.MIXED)return o;let r=o-tn(s,t);switch(s){case Z.NUMERIC:return Math.floor(r/10*3);case Z.ALPHANUMERIC:return Math.floor(r/11*2);case Z.KANJI:return Math.floor(r/13);case Z.BYTE:default:return Math.floor(r/8)}};re.getBestVersionForData=function(t,a){let s,n=Qa.from(a,Qa.M);if(Array.isArray(t)){if(t.length>1)return ao(t,n);if(t.length===0)return 1;s=t[0]}else s=t;return to(s.mode,s.getLength(),n)};re.getEncodedBits=function(t){if(!Qt.isValid(t)||t<7)throw new Error("Invalid QR Code version");let a=t<<12;for(;it.getBCHDigit(a)-Za>=0;)a^=en<<it.getBCHDigit(a)-Za;return t<<12|a}});var rn=I(on=>{var Zt=X(),nn=1335,no=21522,an=Zt.getBCHDigit(nn);on.getEncodedBits=function(t,a){let s=t.bit<<3|a,n=s<<10;for(;Zt.getBCHDigit(n)-an>=0;)n^=nn<<Zt.getBCHDigit(n)-an;return(s<<10|n)^no}});var cn=I((Uc,ln)=>{var io=Q();function ve(e){this.mode=io.NUMERIC,this.data=e.toString()}ve.getBitsLength=function(t){return 10*Math.floor(t/3)+(t%3?t%3*3+1:0)};ve.prototype.getLength=function(){return this.data.length};ve.prototype.getBitsLength=function(){return ve.getBitsLength(this.data.length)};ve.prototype.write=function(t){let a,s,n;for(a=0;a+3<=this.data.length;a+=3)s=this.data.substr(a,3),n=parseInt(s,10),t.put(n,10);let i=this.data.length-a;i>0&&(s=this.data.substr(a),n=parseInt(s,10),t.put(n,i*3+1))};ln.exports=ve});var un=I((Fc,dn)=>{var oo=Q(),es=["0","1","2","3","4","5","6","7","8","9","A","B","C","D","E","F","G","H","I","J","K","L","M","N","O","P","Q","R","S","T","U","V","W","X","Y","Z"," ","$","%","*","+","-",".","/",":"];function ye(e){this.mode=oo.ALPHANUMERIC,this.data=e}ye.getBitsLength=function(t){return 11*Math.floor(t/2)+6*(t%2)};ye.prototype.getLength=function(){return this.data.length};ye.prototype.getBitsLength=function(){return ye.getBitsLength(this.data.length)};ye.prototype.write=function(t){let a;for(a=0;a+2<=this.data.length;a+=2){let s=es.indexOf(this.data[a])*45;s+=es.indexOf(this.data[a+1]),t.put(s,11)}this.data.length%2&&t.put(es.indexOf(this.data[a]),6)};dn.exports=ye});var mn=I((Wc,pn)=>{var ro=Q();function we(e){this.mode=ro.BYTE,typeof e=="string"?this.data=new TextEncoder().encode(e):this.data=new Uint8Array(e)}we.getBitsLength=function(t){return t*8};we.prototype.getLength=function(){return this.data.length};we.prototype.getBitsLength=function(){return we.getBitsLength(this.data.length)};we.prototype.write=function(e){for(let t=0,a=this.data.length;t<a;t++)e.put(this.data[t],8)};pn.exports=we});var bn=I((jc,kn)=>{var lo=Q(),co=X();function xe(e){this.mode=lo.KANJI,this.data=e}xe.getBitsLength=function(t){return t*13};xe.prototype.getLength=function(){return this.data.length};xe.prototype.getBitsLength=function(){return xe.getBitsLength(this.data.length)};xe.prototype.write=function(e){let t;for(t=0;t<this.data.length;t++){let a=co.toSJIS(this.data[t]);if(a>=33088&&a<=40956)a-=33088;else if(a>=57408&&a<=60351)a-=49472;else throw new Error("Invalid SJIS character: "+this.data[t]+`
Make sure your charset is UTF-8`);a=(a>>>8&255)*192+(a&255),e.put(a,13)}};kn.exports=xe});var hn=I((Oc,ts)=>{"use strict";var Me={single_source_shortest_paths:function(e,t,a){var s={},n={};n[t]=0;var i=Me.PriorityQueue.make();i.push(t,0);for(var o,r,l,c,m,d,p,b,h;!i.empty();){o=i.pop(),r=o.value,c=o.cost,m=e[r]||{};for(l in m)m.hasOwnProperty(l)&&(d=m[l],p=c+d,b=n[l],h=typeof n[l]>"u",(h||b>p)&&(n[l]=p,i.push(l,p),s[l]=r))}if(typeof a<"u"&&typeof n[a]>"u"){var f=["Could not find a path from ",t," to ",a,"."].join("");throw new Error(f)}return s},extract_shortest_path_from_predecessor_list:function(e,t){for(var a=[],s=t,n;s;)a.push(s),n=e[s],s=e[s];return a.reverse(),a},find_path:function(e,t,a){var s=Me.single_source_shortest_paths(e,t,a);return Me.extract_shortest_path_from_predecessor_list(s,a)},PriorityQueue:{make:function(e){var t=Me.PriorityQueue,a={},s;e=e||{};for(s in t)t.hasOwnProperty(s)&&(a[s]=t[s]);return a.queue=[],a.sorter=e.sorter||t.default_sorter,a},default_sorter:function(e,t){return e.cost-t.cost},push:function(e,t){var a={value:e,cost:t};this.queue.push(a),this.queue.sort(this.sorter)},pop:function(){return this.queue.shift()},empty:function(){return this.queue.length===0}}};typeof ts<"u"&&(ts.exports=Me)});var $n=I(Se=>{var q=Q(),vn=cn(),yn=un(),wn=mn(),xn=bn(),Ae=Xt(),ot=X(),uo=hn();function fn(e){return unescape(encodeURIComponent(e)).length}function Re(e,t,a){let s=[],n;for(;(n=e.exec(a))!==null;)s.push({data:n[0],index:n.index,mode:t,length:n[0].length});return s}function Sn(e){let t=Re(Ae.NUMERIC,q.NUMERIC,e),a=Re(Ae.ALPHANUMERIC,q.ALPHANUMERIC,e),s,n;return ot.isKanjiModeEnabled()?(s=Re(Ae.BYTE,q.BYTE,e),n=Re(Ae.KANJI,q.KANJI,e)):(s=Re(Ae.BYTE_KANJI,q.BYTE,e),n=[]),t.concat(a,s,n).sort(function(o,r){return o.index-r.index}).map(function(o){return{data:o.data,mode:o.mode,length:o.length}})}function ss(e,t){switch(t){case q.NUMERIC:return vn.getBitsLength(e);case q.ALPHANUMERIC:return yn.getBitsLength(e);case q.KANJI:return xn.getBitsLength(e);case q.BYTE:return wn.getBitsLength(e)}}function po(e){return e.reduce(function(t,a){let s=t.length-1>=0?t[t.length-1]:null;return s&&s.mode===a.mode?(t[t.length-1].data+=a.data,t):(t.push(a),t)},[])}function mo(e){let t=[];for(let a=0;a<e.length;a++){let s=e[a];switch(s.mode){case q.NUMERIC:t.push([s,{data:s.data,mode:q.ALPHANUMERIC,length:s.length},{data:s.data,mode:q.BYTE,length:s.length}]);break;case q.ALPHANUMERIC:t.push([s,{data:s.data,mode:q.BYTE,length:s.length}]);break;case q.KANJI:t.push([s,{data:s.data,mode:q.BYTE,length:fn(s.data)}]);break;case q.BYTE:t.push([{data:s.data,mode:q.BYTE,length:fn(s.data)}])}}return t}function ko(e,t){let a={},s={start:{}},n=["start"];for(let i=0;i<e.length;i++){let o=e[i],r=[];for(let l=0;l<o.length;l++){let c=o[l],m=""+i+l;r.push(m),a[m]={node:c,lastCount:0},s[m]={};for(let d=0;d<n.length;d++){let p=n[d];a[p]&&a[p].node.mode===c.mode?(s[p][m]=ss(a[p].lastCount+c.length,c.mode)-ss(a[p].lastCount,c.mode),a[p].lastCount+=c.length):(a[p]&&(a[p].lastCount=c.length),s[p][m]=ss(c.length,c.mode)+4+q.getCharCountIndicator(c.mode,t))}}n=r}for(let i=0;i<n.length;i++)s[n[i]].end=0;return{map:s,table:a}}function gn(e,t){let a,s=q.getBestModeForData(e);if(a=q.from(t,s),a!==q.BYTE&&a.bit<s.bit)throw new Error('"'+e+'" cannot be encoded with mode '+q.toString(a)+`.
 Suggested mode is: `+q.toString(s));switch(a===q.KANJI&&!ot.isKanjiModeEnabled()&&(a=q.BYTE),a){case q.NUMERIC:return new vn(e);case q.ALPHANUMERIC:return new yn(e);case q.KANJI:return new xn(e);case q.BYTE:return new wn(e)}}Se.fromArray=function(t){return t.reduce(function(a,s){return typeof s=="string"?a.push(gn(s,null)):s.data&&a.push(gn(s.data,s.mode)),a},[])};Se.fromString=function(t,a){let s=Sn(t,ot.isKanjiModeEnabled()),n=mo(s),i=ko(n,a),o=uo.find_path(i.map,"start","end"),r=[];for(let l=1;l<o.length-1;l++)r.push(i.table[o[l]].node);return Se.fromArray(po(r))};Se.rawSplit=function(t){return Se.fromArray(Sn(t,ot.isKanjiModeEnabled()))}});var Ln=I(En=>{var lt=X(),as=Ze(),bo=Da(),ho=Na(),fo=Ua(),go=ja(),os=Oa(),rs=Vt(),vo=Ga(),rt=sn(),yo=rn(),wo=Q(),ns=$n();function xo(e,t){let a=e.size,s=go.getPositions(t);for(let n=0;n<s.length;n++){let i=s[n][0],o=s[n][1];for(let r=-1;r<=7;r++)if(!(i+r<=-1||a<=i+r))for(let l=-1;l<=7;l++)o+l<=-1||a<=o+l||(r>=0&&r<=6&&(l===0||l===6)||l>=0&&l<=6&&(r===0||r===6)||r>=2&&r<=4&&l>=2&&l<=4?e.set(i+r,o+l,!0,!0):e.set(i+r,o+l,!1,!0))}}function So(e){let t=e.size;for(let a=8;a<t-8;a++){let s=a%2===0;e.set(a,6,s,!0),e.set(6,a,s,!0)}}function $o(e,t){let a=fo.getPositions(t);for(let s=0;s<a.length;s++){let n=a[s][0],i=a[s][1];for(let o=-2;o<=2;o++)for(let r=-2;r<=2;r++)o===-2||o===2||r===-2||r===2||o===0&&r===0?e.set(n+o,i+r,!0,!0):e.set(n+o,i+r,!1,!0)}}function Eo(e,t){let a=e.size,s=rt.getEncodedBits(t),n,i,o;for(let r=0;r<18;r++)n=Math.floor(r/3),i=r%3+a-8-3,o=(s>>r&1)===1,e.set(n,i,o,!0),e.set(i,n,o,!0)}function is(e,t,a){let s=e.size,n=yo.getEncodedBits(t,a),i,o;for(i=0;i<15;i++)o=(n>>i&1)===1,i<6?e.set(i,8,o,!0):i<8?e.set(i+1,8,o,!0):e.set(s-15+i,8,o,!0),i<8?e.set(8,s-i-1,o,!0):i<9?e.set(8,15-i-1+1,o,!0):e.set(8,15-i-1,o,!0);e.set(s-8,8,1,!0)}function Lo(e,t){let a=e.size,s=-1,n=a-1,i=7,o=0;for(let r=a-1;r>0;r-=2)for(r===6&&r--;;){for(let l=0;l<2;l++)if(!e.isReserved(n,r-l)){let c=!1;o<t.length&&(c=(t[o]>>>i&1)===1),e.set(n,r-l,c),i--,i===-1&&(o++,i=7)}if(n+=s,n<0||a<=n){n-=s,s=-s;break}}}function To(e,t,a){let s=new bo;a.forEach(function(l){s.put(l.mode.bit,4),s.put(l.getLength(),wo.getCharCountIndicator(l.mode,e)),l.write(s)});let n=lt.getSymbolTotalCodewords(e),i=rs.getTotalCodewordsCount(e,t),o=(n-i)*8;for(s.getLengthInBits()+4<=o&&s.put(0,4);s.getLengthInBits()%8!==0;)s.putBit(0);let r=(o-s.getLengthInBits())/8;for(let l=0;l<r;l++)s.put(l%2?17:236,8);return Co(s,e,t)}function Co(e,t,a){let s=lt.getSymbolTotalCodewords(t),n=rs.getTotalCodewordsCount(t,a),i=s-n,o=rs.getBlocksCount(t,a),r=s%o,l=o-r,c=Math.floor(s/o),m=Math.floor(i/o),d=m+1,p=c-m,b=new vo(p),h=0,f=new Array(o),v=new Array(o),y=0,T=new Uint8Array(e.buffer);for(let S=0;S<o;S++){let M=S<l?m:d;f[S]=T.slice(h,h+M),v[S]=b.encode(f[S]),h+=M,y=Math.max(y,M)}let x=new Uint8Array(s),w=0,$,C;for($=0;$<y;$++)for(C=0;C<o;C++)$<f[C].length&&(x[w++]=f[C][$]);for($=0;$<p;$++)for(C=0;C<o;C++)x[w++]=v[C][$];return x}function Po(e,t,a,s){let n;if(Array.isArray(e))n=ns.fromArray(e);else if(typeof e=="string"){let c=t;if(!c){let m=ns.rawSplit(e);c=rt.getBestVersionForData(m,a)}n=ns.fromString(e,c||40)}else throw new Error("Invalid data");let i=rt.getBestVersionForData(n,a);if(!i)throw new Error("The amount of data is too big to be stored in a QR Code");if(!t)t=i;else if(t<i)throw new Error(`
The chosen QR Code version cannot contain this amount of data.
Minimum version required to store current data is: `+i+`.
`);let o=To(t,a,n),r=lt.getSymbolSize(t),l=new ho(r);return xo(l,t),So(l),$o(l,t),is(l,a,0),t>=7&&Eo(l,t),Lo(l,o),isNaN(s)&&(s=os.getBestMask(l,is.bind(null,l,a))),os.applyMask(s,l),is(l,a,s),{modules:l,version:t,errorCorrectionLevel:a,maskPattern:s,segments:n}}En.create=function(t,a){if(typeof t>"u"||t==="")throw new Error("No input text");let s=as.M,n,i;return typeof a<"u"&&(s=as.from(a.errorCorrectionLevel,as.M),n=rt.from(a.version),i=os.from(a.maskPattern),a.toSJISFunc&&lt.setToSJISFunction(a.toSJISFunc)),Po(t,n,s,i)}});var ls=I(le=>{function Tn(e){if(typeof e=="number"&&(e=e.toString()),typeof e!="string")throw new Error("Color should be defined as hex string");let t=e.slice().replace("#","").split("");if(t.length<3||t.length===5||t.length>8)throw new Error("Invalid hex color: "+e);(t.length===3||t.length===4)&&(t=Array.prototype.concat.apply([],t.map(function(s){return[s,s]}))),t.length===6&&t.push("F","F");let a=parseInt(t.join(""),16);return{r:a>>24&255,g:a>>16&255,b:a>>8&255,a:a&255,hex:"#"+t.slice(0,6).join("")}}le.getOptions=function(t){t||(t={}),t.color||(t.color={});let a=typeof t.margin>"u"||t.margin===null||t.margin<0?4:t.margin,s=t.width&&t.width>=21?t.width:void 0,n=t.scale||4;return{width:s,scale:s?4:n,margin:a,color:{dark:Tn(t.color.dark||"#000000ff"),light:Tn(t.color.light||"#ffffffff")},type:t.type,rendererOpts:t.rendererOpts||{}}};le.getScale=function(t,a){return a.width&&a.width>=t+a.margin*2?a.width/(t+a.margin*2):a.scale};le.getImageWidth=function(t,a){let s=le.getScale(t,a);return Math.floor((t+a.margin*2)*s)};le.qrToImageData=function(t,a,s){let n=a.modules.size,i=a.modules.data,o=le.getScale(n,s),r=Math.floor((n+s.margin*2)*o),l=s.margin*o,c=[s.color.light,s.color.dark];for(let m=0;m<r;m++)for(let d=0;d<r;d++){let p=(m*r+d)*4,b=s.color.light;if(m>=l&&d>=l&&m<r-l&&d<r-l){let h=Math.floor((m-l)/o),f=Math.floor((d-l)/o);b=c[i[h*n+f]?1:0]}t[p++]=b.r,t[p++]=b.g,t[p++]=b.b,t[p]=b.a}}});var Cn=I(ct=>{var cs=ls();function _o(e,t,a){e.clearRect(0,0,t.width,t.height),t.style||(t.style={}),t.height=a,t.width=a,t.style.height=a+"px",t.style.width=a+"px"}function qo(){try{return document.createElement("canvas")}catch{throw new Error("You need to specify a canvas element")}}ct.render=function(t,a,s){let n=s,i=a;typeof n>"u"&&(!a||!a.getContext)&&(n=a,a=void 0),a||(i=qo()),n=cs.getOptions(n);let o=cs.getImageWidth(t.modules.size,n),r=i.getContext("2d"),l=r.createImageData(o,o);return cs.qrToImageData(l.data,t,n),_o(r,i,o),r.putImageData(l,0,0),i};ct.renderToDataURL=function(t,a,s){let n=s;typeof n>"u"&&(!a||!a.getContext)&&(n=a,a=void 0),n||(n={});let i=ct.render(t,a,n),o=n.type||"image/png",r=n.rendererOpts||{};return i.toDataURL(o,r.quality)}});var qn=I(_n=>{var Io=ls();function Pn(e,t){let a=e.a/255,s=t+'="'+e.hex+'"';return a<1?s+" "+t+'-opacity="'+a.toFixed(2).slice(1)+'"':s}function ds(e,t,a){let s=e+t;return typeof a<"u"&&(s+=" "+a),s}function Bo(e,t,a){let s="",n=0,i=!1,o=0;for(let r=0;r<e.length;r++){let l=Math.floor(r%t),c=Math.floor(r/t);!l&&!i&&(i=!0),e[r]?(o++,r>0&&l>0&&e[r-1]||(s+=i?ds("M",l+a,.5+c+a):ds("m",n,0),n=0,i=!1),l+1<t&&e[r+1]||(s+=ds("h",o),o=0)):n++}return s}_n.render=function(t,a,s){let n=Io.getOptions(a),i=t.modules.size,o=t.modules.data,r=i+n.margin*2,l=n.color.light.a?"<path "+Pn(n.color.light,"fill")+' d="M0 0h'+r+"v"+r+'H0z"/>':"",c="<path "+Pn(n.color.dark,"stroke")+' d="'+Bo(o,i,n.margin)+'"/>',m='viewBox="0 0 '+r+" "+r+'"',p='<svg xmlns="http://www.w3.org/2000/svg" '+(n.width?'width="'+n.width+'" height="'+n.width+'" ':"")+m+' shape-rendering="crispEdges">'+l+c+`</svg>
`;return typeof s=="function"&&s(null,p),p}});var Bn=I(De=>{var Mo=Ma(),us=Ln(),In=Cn(),Ao=qn();function ps(e,t,a,s,n){let i=[].slice.call(arguments,1),o=i.length,r=typeof i[o-1]=="function";if(!r&&!Mo())throw new Error("Callback required as last argument");if(r){if(o<2)throw new Error("Too few arguments provided");o===2?(n=a,a=t,t=s=void 0):o===3&&(t.getContext&&typeof n>"u"?(n=s,s=void 0):(n=s,s=a,a=t,t=void 0))}else{if(o<1)throw new Error("Too few arguments provided");return o===1?(a=t,t=s=void 0):o===2&&!t.getContext&&(s=a,a=t,t=void 0),new Promise(function(l,c){try{let m=us.create(a,s);l(e(m,t,s))}catch(m){c(m)}})}try{let l=us.create(a,s);n(null,e(l,t,s))}catch(l){n(l)}}De.create=us.create;De.toCanvas=ps.bind(null,In.render);De.toDataURL=ps.bind(null,In.renderToDataURL);De.toString=ps.bind(null,function(e,t,a){return Ao.render(e,a)})});var k={async _req(e,t,a,s=6e4){let n=new AbortController,i=setTimeout(()=>n.abort(),s),o={method:e,headers:{"Content-Type":"application/json"},signal:n.signal};e!=="GET"&&e!=="HEAD"&&(o.headers["X-CSRF-Token"]=window.KP?.csrf??""),a!==void 0&&(o.body=JSON.stringify(a));try{let r=await fetch("/api"+t,o);clearTimeout(i);let l=r.status===204?null:await r.json().catch(()=>null);if(r.status===401)return window.location.href="/login?msg=expired",null;if(!r.ok)throw new Error(l?.error||`HTTP ${r.status}`);return l}catch(r){throw clearTimeout(i),r}},get:e=>k._req("GET",e),post:(e,t,a)=>k._req("POST",e,t,a),put:(e,t,a)=>k._req("PUT",e,t,a),delete:(e,t)=>k._req("DELETE",e,t),patch:(e,t)=>k._req("PATCH",e,t)};var g=e=>String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");function R(e){return e===0?"0 B":e<1024?`${e} B`:e<1048576?`${(e/1024).toFixed(1)} KB`:e<1073741824?`${(e/1048576).toFixed(1)} MB`:`${(e/1073741824).toFixed(2)} GB`}var He=()=>'<div class="kp-spinner"><div uk-spinner="ratio: 1.25"></div></div>',D=e=>`<div class="kp-empty">
        <div class="kp-empty-icon" uk-icon="icon: warning; ratio: 2.5"></div>
        <div class="kp-empty-text">${g(e)}</div>
    </div>`,ce=(e,t)=>`<div class="kp-empty">
        <div class="kp-empty-icon" uk-icon="icon: ${e}; ratio: 2.5"></div>
        <div class="kp-empty-text">${t}</div>
    </div>`,ee=e=>{let t={1:["running","Running"],2:["stopped","Stopped"],3:["restarting","Restarting"],4:["error","Error"]},[a,s]=t[e]||["stopped","Unknown"];return`<span class="kp-status kp-status-${a}">${s}</span>`},Vn=e=>({3:"8.2",4:"8.3",5:"8.4",6:"8.5"})[e]||"?",V=e=>({1:"WordPress",2:"PHP",3:"Static",4:"Node.js",5:".NET",6:"Reverse Proxy",7:"Python"})[e]||"?",H=()=>window.KP.user.role===window.KP.roles.admin,te=e=>{switch(e.SiteType){case 1:case 2:return`PHP ${Vn(e.PHPVersion)}`;case 4:return`Node ${{2:"22",4:"24",5:"25",6:"26"}[e.RuntimeVersion]||"?"}`;case 5:return`.NET ${{1:"8.0",2:"9.0",3:"10.0"}[e.RuntimeVersion]||"?"}`;case 7:return`Python ${{1:"3.11",2:"3.12",3:"3.13",4:"3.14"}[e.RuntimeVersion]||"?"}`;case 6:return"Reverse Proxy";default:return""}},N=(e,t,a="")=>`<div class="kp-list-card-row">
        <span class="kp-list-card-label">${e}</span>
        <span class="kp-list-card-value ${a}">${t}</span>
    </div>`,se=e=>({id:e.id??e.ID,uname:e.uname??e.UName,uhash:e.uhash??e.UHash,fname:e.fname??e.FName,lname:e.lname??e.LName,email:e.email??e.Email,phone:e.phone??e.Phone,role:e.role??e.Role,totp_enabled:e.totp_enabled??!1,notify_email:e.notify_email??!1,notify_sms:e.notify_sms??!1,node_uid:e.node_uid??0,blocked:e.blocked??!1,created:e.created??e.Created});function P(e,t){return new Promise(a=>{document.getElementById("kp-confirm-title").textContent=e,document.getElementById("kp-confirm-message").textContent=t;let s=UIkit.modal("#kp-confirm-modal");document.getElementById("kp-confirm-ok").addEventListener("click",()=>{s.hide(),a(!0)},{once:!0}),s.show(),document.getElementById("kp-confirm-modal").addEventListener("hidden",()=>a(!1),{once:!0})})}function _(e,t){let a=`
        <div id="kp-progress-modal" uk-modal="bg-close: false; esc-close: false; keyboard: false">
            <div class="uk-modal-dialog kp-modal uk-modal-body uk-text-center" style="max-width:420px">
                <div uk-spinner="ratio: 1.5" style="color:var(--kp-blue)"></div>
                <h3 class="uk-modal-title uk-margin-small-top" id="kp-progress-title">${e}</h3>
                <p class="kp-muted uk-text-small" id="kp-progress-message">${t}</p>
                <p class="kp-muted">
                    This may take several minutes while the task(s) complete, make sure to keep screen open until it has completed.
                </p>
            </div>
        </div>`;document.body.insertAdjacentHTML("beforeend",a),UIkit.modal("#kp-progress-modal").show()}function E(){let e=document.getElementById("kp-progress-modal");e&&(UIkit.modal(e).hide(),setTimeout(()=>e.remove(),300))}function bs(e){return new Promise(t=>{let a="kp-clone-modal",s=`
            <div id="${a}" uk-modal>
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
            </div>`;document.body.insertAdjacentHTML("beforeend",s);let n=UIkit.modal(`#${a}`),i=document.getElementById("kp-clone-name"),o=document.getElementById("kp-clone-domain"),r=document.getElementById("kp-clone-ok"),l=document.getElementById("kp-clone-cancel"),c=m=>{n.hide(),setTimeout(()=>document.getElementById(a)?.remove(),300),t(m)};r.addEventListener("click",()=>{let m=i.value.trim(),d=o.value.trim();if(!m){i.focus();return}if(!d){o.focus();return}c({name:m,domain:d})}),l.addEventListener("click",()=>c(null),{once:!0}),document.getElementById(a).addEventListener("hidden",()=>c(null),{once:!0}),n.show(),setTimeout(()=>i.focus(),150),[i,o].forEach(m=>m.addEventListener("keydown",d=>{d.key==="Enter"&&r.click()}))})}function hs(e){return new Promise(t=>{let a="kp-rename-modal",s=`
            <div id="${a}" uk-modal>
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
            </div>`;document.body.insertAdjacentHTML("beforeend",s);let n=UIkit.modal(`#${a}`),i=document.getElementById("kp-rename-name"),o=document.getElementById("kp-rename-ok"),r=document.getElementById("kp-rename-cancel"),l=c=>{n.hide(),setTimeout(()=>document.getElementById(a)?.remove(),300),t(c)};o.addEventListener("click",()=>l(i.value.trim()||null),{once:!0}),r.addEventListener("click",()=>l(null),{once:!0}),document.getElementById(a).addEventListener("hidden",()=>l(null),{once:!0}),n.show(),setTimeout(()=>i.focus(),150),i.addEventListener("keydown",c=>{c.key==="Enter"&&o.click()})})}function fs(e,t,a){return new Promise(s=>{let n="kp-sync-modal",i=t.map(d=>`<option value="${d.ID}">${d.Name} (${d.ParentID===e.ID?"clone":"parent"})</option>`).join(""),o=`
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
                        ${a?'<label><input class="uk-checkbox" type="checkbox" id="kp-sync-db" checked> &nbsp;Database</label>':""}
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
            </div>`;document.body.insertAdjacentHTML("beforeend",o);let r=UIkit.modal(`#${n}`),l=document.getElementById("kp-sync-ok"),c=document.getElementById("kp-sync-cancel"),m=d=>{r.hide(),setTimeout(()=>document.getElementById(n)?.remove(),300),s(d)};l.addEventListener("click",()=>{let d=parseInt(document.getElementById("kp-sync-target").value,10),p=document.getElementById("kp-sync-files").checked,b=document.getElementById("kp-sync-db")?.checked??!1,h=document.getElementById("kp-sync-exclude").value.split(`
`).map(f=>f.trim()).filter(Boolean);m({target_id:d,files:p,database:b,exclude:h})},{once:!0}),c.addEventListener("click",()=>m(null),{once:!0}),document.getElementById(n).addEventListener("hidden",()=>m(null),{once:!0}),r.show()})}var L={routes:{},register(e,t,a){this.routes[e]={render:t,teardown:a}},async go(e,t={}){let a=Object.keys(t).length?e+"/"+Object.values(t).join("/"):e;window.location.hash!=="#"+a&&window.history.pushState(null,"","#"+a),document.querySelectorAll(".kp-nav-link").forEach(l=>{l.classList.toggle("kp-active",l.dataset.view===e)}),document.querySelectorAll(".kp-bn-item[data-view]").forEach(l=>{l.classList.toggle("kp-active",l.dataset.view===e)});let s=[...document.querySelectorAll(".kp-bn-more-menu a[data-view]")];s.forEach(l=>l.classList.toggle("kp-dd-active",l.dataset.view===e)),document.getElementById("kp-bn-more")?.classList.toggle("kp-active",s.some(l=>l.dataset.view===e));let n=this.routes[e];if(!n)return;this._navigation?.abort(),this._teardown?.();let i=new AbortController;this._navigation=i,this._teardown=n.teardown;let o=document.getElementById("kp-view");window.Chart&&o.querySelectorAll('canvas[id^="site-traffic-"]').forEach(l=>{window.Chart.getChart(l)?.destroy()});let r=o.cloneNode(!1);r.innerHTML=He(),o.replaceWith(r);try{await n.render(r,t,i.signal)}catch(l){i.signal.aborted||(r.innerHTML=D(l.message))}}};function Ne(){let t=(window.location.hash.replace("#","")||"dashboard").split("/"),a=t[0],s={};return a==="site-detail"&&t[1]&&(s.id=t[1]),a==="settings"&&t[1]&&(s.tab=t[1]),a==="site-detail"&&t[2]&&(s.tab=t[2]),a==="security"&&t[1]&&(s.tab=t[1]),a==="waf"&&t[1]&&(s.tab=t[1]),{view:a,params:s}}var u={show(e,t="info",a=7e3){let s={success:"check",error:"warning",info:"info"},n=document.createElement("div");n.className=`kp-toast kp-toast-${t}`,n.innerHTML=`<span uk-icon="${s[t]||"info"}"></span><span>${g(e)}</span>`,document.getElementById("kp-toasts").appendChild(n),UIkit.icon(n.querySelector("[uk-icon]")),setTimeout(()=>n.remove(),a)},success:e=>u.show(e,"success"),error:e=>u.show(e,"error"),info:e=>u.show(e,"info")};function Kn(){return`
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
        </div>`}function Jn(e,t){let a=null,s=e.querySelector("#admin-log-output"),n=e.querySelector("#admin-log-connect"),i=e.querySelector("#admin-log-disconnect"),o=e.querySelector("#admin-log-clear"),r=e.querySelector("#admin-log-autoscroll"),l=e.querySelector("#admin-log-status");function c(d){for(d.split(`
`).forEach(p=>{if(!p)return;let b=document.createElement("div");b.className=p.match(/WAF BLOCK/i)?"kp-log-line-err":p.match(/WAF DETECT/i)?"kp-log-line-warn":p.match(/error|crit|emerg/i)?"kp-log-line-err":p.match(/warn/i)?"kp-log-line-warn":p.match(/info|notice/i)?"kp-log-line-info":"",b.textContent=p,s.appendChild(b)});s.childElementCount>2e3;)s.removeChild(s.firstChild);r.checked&&(s.scrollTop=s.scrollHeight)}function m(){let d=a;a=null,d&&d.readyState<WebSocket.CLOSING&&d.close(),n.disabled=!1,i.disabled=!0,l&&(l.textContent="Disconnected")}n.addEventListener("click",()=>{m();let d=e.querySelector("#admin-log-source").value,p=e.querySelector("#admin-log-tail").value,b=location.protocol==="https:"?"wss":"ws",h=d==="waf"?`${b}://${location.host}/api/logs/waf?tail=${p}`:`${b}://${location.host}/api/logs/proxy?tail=${p}`,f=new WebSocket(h);a=f,f.onopen=()=>{a===f&&(n.disabled=!0,i.disabled=!1,l&&(l.textContent=`Connected \u2014 ${d==="waf"?"WAF Log":"Proxy Access Log"}`))},f.onmessage=v=>{a===f&&c(v.data)},f.onclose=()=>{a===f&&m()}}),i.addEventListener("click",m),o.addEventListener("click",()=>{s.innerHTML=""}),e.querySelector("#admin-log-source").addEventListener("change",()=>{a&&a.readyState===WebSocket.OPEN&&(m(),n.click())}),t.addEventListener("abort",m,{once:!0})}function gs(e,t,a){e.innerHTML=Kn(),Jn(e,a)}var Fe=50;function Gn(e,t,a){let s=Math.max(1,Math.ceil(e.total/Fe)),n=(e.entries??[]).map(vs).join("")||'<tr><td colspan="8" class="uk-text-center" style="color:var(--kp-text-dim)">No records found</td></tr>';return`
        <div id="audit-log-panel">
            <div class="kp-view-header">
                <h1 class="kp-view-title" style="font-size:2rem;">Audit Log</h1>
            </div>

            <div class="kp-card uk-padding-small uk-margin-bottom">
                <div class="uk-flex uk-flex-middle uk-flex-wrap kp-filter-bar">
                    <input class="uk-input kp-input" id="al-filter-user" type="text"
                        placeholder="Username" value="${U(t.username)}">
                    <input class="uk-input kp-input" id="al-filter-action" type="text"
                        placeholder="Action" value="${U(t.action)}">
                    <input class="uk-input kp-input" id="al-filter-target" type="text"
                        placeholder="Target type" value="${U(t.target_type)}">
                    <input class="uk-input kp-input" id="al-filter-date-from" type="date"
                        value="${U(t.date_from)}">
                    <input class="uk-input kp-input" id="al-filter-date-to" type="date"
                        value="${U(t.date_to)}">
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

            ${s>1?`<div id="al-pager">${ys(a,s)}</div>`:'<div id="al-pager"></div>'}
        </div>`}function vs(e){let t=new Date(e.ts).toLocaleString(),a=e.username?`<span style="font-family:monospace">${U(e.username)}</span>`:'<span style="color:var(--kp-text-dim)">\u2014</span>',s=Xn(e.status),i=e.prior_state||e.new_state?`<button class="uk-button kp-btn-ghost kp-btn-sm al-diff-btn"
                data-prior="${U(e.prior_state)}" data-new="${U(e.new_state)}">
               <span uk-icon="icon: git-fork; ratio: 0.85"></span>
           </button>`:"<span>\u2014</span>",o=e.details?`<button class="uk-button kp-btn-ghost kp-btn-sm al-diff-btn"
                data-prior="" data-new="${U(e.details)}">
               <span uk-icon="icon: info; ratio: 0.85"></span>
           </button>`:"<span>\u2014</span>";return`<tr>
        <td style="white-space:nowrap;font-size:0.82rem">${t}</td>
        <td>${a}</td>
        <td style="font-family:monospace;font-size:0.82rem">${U(e.ip)}</td>
        <td><span class="kp-badge">${U(e.method)}</span></td>
        <td style="font-family:monospace;font-size:0.82rem">${U(e.action)}</td>
        <td>${s}</td>
        <td>${o}</td>
        <td>${i}</td>
    </tr>`}function ys(e,t){let a=e>1?'<button class="uk-button kp-btn-ghost kp-btn-sm" id="al-prev">\u2039 Prev</button>':"",s=e<t?'<button class="uk-button kp-btn-ghost kp-btn-sm" id="al-next">Next \u203A</button>':"";return`<div class="uk-flex uk-flex-middle uk-flex-center uk-margin-small-top" style="gap:12px">
        ${a}
        <span style="font-size:0.85rem;color:var(--kp-text-dim)">Page ${e} of ${t}</span>
        ${s}
    </div>`}function Xn(e){return`<span class="kp-badge ${e>=500?"kp-badge-error":e>=400?"kp-badge-warn":e>=300?"kp-badge-info":"kp-badge-ok"}">${e}</span>`}var U=e=>g(e??"");async function ws(e,t){let a=new URLSearchParams({page:t,page_size:Fe});return e.username&&a.set("username",e.username),e.action&&a.set("action",e.action),e.target_type&&a.set("target_type",e.target_type),e.date_from&&a.set("date_from",e.date_from),e.date_to&&a.set("date_to",e.date_to),e.auth!==""&&a.set("auth",e.auth),k.get(`/audit?${a}`)}function Yn(e){return{username:e.querySelector("#al-filter-user").value.trim(),action:e.querySelector("#al-filter-action").value.trim(),target_type:e.querySelector("#al-filter-target").value.trim(),date_from:e.querySelector("#al-filter-date-from").value,date_to:e.querySelector("#al-filter-date-to").value,auth:e.querySelector("#al-filter-auth").value}}async function Qn(e,t,a){async function s(o,r){let l=await ws(o,r);e.querySelector("#al-table-body").innerHTML=(l.entries??[]).map(vs).join("")||'<tr><td colspan="8" class="uk-text-center kp-text-dim">No records found</td></tr>';let c=Math.max(1,Math.ceil(l.total/Fe)),m=e.querySelector("#al-pager");m&&(m.innerHTML=c>1?ys(r,c):""),e.querySelector("#al-record-count").textContent=`${l.total} record${l.total!==1?"s":""}`,n(e,o,r,c),t=o,a=r}function n(o,r,l,c){o.querySelector("#al-prev")?.addEventListener("click",()=>s(r,l-1)),o.querySelector("#al-next")?.addEventListener("click",()=>s(r,l+1))}e.querySelector("#al-filter-apply")?.addEventListener("click",()=>{s(Yn(e),1)}),e.querySelector("#al-filter-clear")?.addEventListener("click",()=>{["al-filter-user","al-filter-action","al-filter-target","al-filter-date-from","al-filter-date-to"].forEach(o=>{let r=e.querySelector(`#${o}`);r&&(r.value="")}),e.querySelector("#al-filter-auth").value="",s({username:"",action:"",target_type:"",date_from:"",date_to:"",auth:""},1)});let i=Math.max(1,Math.ceil(parseInt(e.querySelector("#al-record-count")?.textContent??"0")/Fe));n(e,t,a,i),e.querySelector("#audit-log-panel")?.addEventListener("click",o=>{let r=o.target.closest(".al-diff-btn");if(!r)return;o.preventDefault(),o.stopPropagation();let l=r.dataset.prior??"",c=r.dataset.new??"",m="";l&&c?m=`=== BEFORE ===
`+Ue(l)+`

=== AFTER ===
`+Ue(c):c?m=Ue(c):m=Ue(l),document.body.insertAdjacentHTML("beforeend",`
            <div id="al-diff-modal-inst" uk-modal>
                <div class="uk-modal-dialog kp-modal uk-modal-body uk-width-large">
                    <button class="uk-modal-close-default" type="button" uk-close></button>
                    <h3 class="kp-view-title uk-margin-bottom">Request Detail</h3>
                    <pre class="kp-cron-output">${U(m)}</pre>
                </div>
            </div>`);let d=document.getElementById("al-diff-modal-inst");UIkit.modal(d).show(),d.addEventListener("hidden",()=>d.remove(),{once:!0})})}function Ue(e){try{return JSON.stringify(JSON.parse(e),null,2)}catch{return e}}async function xs(e,t,a){if(!H()){e.innerHTML=D("Access denied");return}let s={username:"",action:"",target_type:"",date_from:"",date_to:"",auth:""},n=await ws(s,1);a?.aborted||(e.innerHTML=Gn(n,s,1),Qn(e,s,1))}var K="/disaster-recovery";function Zn(e){return e.s3_configured?e.disabled?["Automatic disaster recovery is disabled.","#disaster-recovery","Disaster Recovery"]:e.key_enrolled?e.result==="failed"?["The latest disaster recovery run failed.","#disaster-recovery","View details"]:e.result==="warning"?["The latest recovery point was published with warnings.","#disaster-recovery","View details"]:!e.last_verified||e.last_verified.startsWith("0001")?["A verified recovery point is missing.","#disaster-recovery","Disaster Recovery"]:null:["Recovery key enrollment required","#disaster-recovery","Enroll recovery key"]:["Configure S3 to enable disaster recovery.","#settings/backups","Backup settings"]}function Ss(e){let t=document.getElementById("kp-dr-warning");if(!t)return;let a=Zn(e);if(t.hidden=!a,a){let[s,n,i]=a;t.querySelector("strong").textContent=s;let o=t.querySelector(".kp-update-banner-row a");o.href=n,o.textContent=i}}async function bt(){try{let e=await k.get(K);e&&Ss(e)}catch{}}async function ht(e,t,a){if(window.KP?.user?.role!==99)return;let s=await k.get(K);if(!s||window.location.hash!=="#disaster-recovery")return;Ss(s);let n=s.last_verified&&!s.last_verified.startsWith("0001")?new Date(s.last_verified).toLocaleString():"None",i={running:"Running",failed:"Failed",succeeded:"Succeeded",warning:"Published with warnings"};if(a?.aborted)return;e.innerHTML=`
        <section class="kp-card uk-padding-small" data-dr-panel>
            <h3 class="kp-view-title">Disaster Recovery</h3>
            <dl class="uk-description-list kp-dr-status">
                <div><dt>S3 configuration</dt><dd>${s.s3_configured?"Configured":"Required"}</dd></div>
                <div><dt>Recovery key enrollment</dt><dd>${s.key_enrolled?"Enrolled":"Required"}</dd></div>
                <div><dt>Latest run</dt><dd data-dr-result>${i[s.result]??"Pending"}</dd></div>
                <div><dt>Last verified recovery point</dt><dd>${g(n)}</dd></div>
            </dl>
            ${s.error?`<div class="${s.result==="warning"?"uk-alert-warning":"uk-alert-danger"} uk-padding-small" role="alert"><div class="uk-text-break">${g(s.error)}</div></div>`:""}
            ${s.s3_configured&&!s.key_enrolled?`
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
                    <input type="checkbox" class="uk-checkbox" name="automatic" ${s.disabled?"":"checked"}>
                    Enable automatic disaster recovery
                </label>
                <label class="kp-label" for="kp-dr-schedule">Five-field cron schedule</label>
                <input id="kp-dr-schedule" class="uk-input kp-input" name="schedule" maxlength="128" required
                    value="${g(s.schedule)}">
                <div class="uk-margin-small-top">
                    <button type="submit" class="kp-btn-primary">Save schedule</button>
                    <button type="button" class="kp-btn-secondary" id="kp-dr-run"
                        ${s.result==="running"||!s.s3_configured||!s.key_enrolled?"disabled":""}>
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
        </section>`;let o=e.querySelector("[data-dr-panel]");s.result!=="running"&&ei(o,s,n!=="None");let r=()=>{o.isConnected&&ht(e,t,a).catch(c=>u.error(c.message))};o.querySelector("#kp-dr-refresh").addEventListener("click",r),o.querySelector("#kp-dr-enroll")?.addEventListener("submit",async c=>{c.preventDefault();let m=c.currentTarget,d=m.elements.passphrase.value;if(d!==m.elements.confirmation.value){u.error("Recovery passphrases do not match");return}let p=m.querySelector("button");p.disabled=!0,m.reset();try{await k.post(K+"/enroll",{passphrase:d}),u.success("Recovery key enrolled"),r()}catch(b){u.error(b.message)}finally{p.disabled=!1}}),o.querySelector("#kp-dr-form").addEventListener("submit",async c=>{c.preventDefault();let m=new FormData(c.currentTarget);try{await k.put(K,{disabled:!m.has("automatic"),schedule:m.get("schedule")}),u.success("Disaster recovery schedule saved"),r()}catch(d){u.error(d.message)}}),kt(o);let l=o.querySelector("#kp-dr-run");l.addEventListener("click",async()=>{l.disabled=!0;try{await k.post(K+"/run"),u.success("Disaster recovery queued")}catch(c){u.error(c.message),l.disabled=!1}}),ti(o,s,r)}async function ei(e,t,a){let s=e.querySelector("[data-dr-site-results]"),n=s.querySelector("ul"),i=new Map;function o(l,c){let m=document.createElement("li");m.className="kp-dr-site-result";let d=document.createElement("div"),p=document.createElement("strong");p.textContent=l.name;let b=document.createElement("div");return b.textContent=c,d.append(p,b),m.append(d),n.append(m),i.set(String(l.id),m),s.hidden=!1,m}for(let l of t.site_backups??[])o(l,l.error?`${l.state} \u2014 ${l.error}`:l.state);if(!a)return;let r=()=>e.isConnected&&e.querySelector("[data-dr-progress]").hidden;try{let l=await k.get(K+"/archives");if(!r())return;for(let c of l??[]){let m=i.get(String(c.id))??o(c,"Last verified recovery point"),d=document.createElement("a");d.className="kp-btn-secondary kp-btn-sm",d.href="/api/disaster-recovery/download/"+encodeURIComponent(c.id),d.textContent="Download",d.setAttribute("aria-label",`Download the last verified archive for ${c.name}`),m.append(d)}}catch{if(!r())return;s.hidden=!1,s.querySelector("[data-dr-archive-error]").hidden=!1}}async function kt(e){if(!e.isConnected)return;let t=K+"/restore",a=e.querySelector("#kp-dr-restore"),s=e.querySelector("#kp-dr-restore-sites"),n=e.querySelector("#kp-dr-retry-all"),i=async o=>{try{await k.post(t,{retry:!0,site:o}),u.success("Site recovery queued"),await kt(e)}catch(r){u.error(r.message)}};try{let o=await k.get(t);if(!e.isConnected||!o||!o.sites.length)return;a.hidden=!1,n.disabled=o.busy||!o.sites.some(r=>["failed","running"].includes(r.state)),n.onclick=()=>i(""),s.replaceChildren(...o.sites.map(r=>{let l=document.createElement("li"),c=document.createElement("span");if(c.textContent=r.name+" \u2014 "+r.state+(r.error?": "+r.error:""),l.append(c),["failed","running"].includes(r.state)){let m=document.createElement("button");m.type="button",m.className="kp-btn-secondary kp-btn-sm uk-margin-small-left",m.textContent="Retry",m.disabled=o.busy,m.onclick=()=>i(r.name),l.append(m)}return l})),o.busy&&setTimeout(()=>kt(e),3e3)}catch(o){e.isConnected&&u.error(o.message)}}function ti(e,t,a){let s=e.querySelector("[data-dr-progress]"),n=s.querySelector("progress"),i=s.querySelector("p"),o=e.querySelector("#kp-dr-run"),r=e.querySelector("[data-dr-result]"),l=t,c;function m(b){if(s.hidden=b.result!=="running",s.hidden)return;o.disabled=!0,e.querySelector("[data-dr-site-results]").hidden=!0,r.textContent="In progress";let h=b.site_backups??[],f=h.find(y=>y.state==="running"),v=h.filter(y=>y.state!=="running").length;v>0&&v<b.site_total?(n.max=b.site_total,n.value=v):n.removeAttribute("value"),i.textContent=f?`Backing up ${f.name} \xB7 ${b.site_total?`${v} of ${b.site_total} sites processed`:"In progress"}`:b.site_total&&v===b.site_total?"Verifying the recovery point":"Preparing disaster recovery"}let d=new MutationObserver(()=>{e.isConnected||(d.disconnect(),c?.close())});d.observe(e.parentNode,{childList:!0});function p(){if(!e.isConnected)return;let b=location.protocol==="https:"?"wss:":"ws:";c=new WebSocket(`${b}//${location.host}/api${K}/progress`),c.addEventListener("message",h=>{if(!e.isConnected)return;let f=JSON.parse(h.data);if(f.result!=="running"&&(f.result!==l.result||f.started!==l.started)){l=f,a();return}m(f),l=f}),c.addEventListener("close",()=>{e.isConnected&&(l.result==="running"&&(i.textContent="Reconnecting to backup progress\u2026"),setTimeout(p,2e3))})}m(t),p()}function We(){document.body.insertAdjacentHTML("beforeend",`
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
                                <option value="3" selected>PHP 8.2</option>
                                <option value="4">PHP 8.3</option>
                                <option value="5">PHP 8.4</option>
                                <option value="6">PHP 8.5</option>
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="cs-node-version-wrap">
                            <label class="kp-label">Node.js Version</label>
                            <select class="uk-select kp-select" name="node_version">
                                <option value="2" selected>Node 22 (LTS)</option>
                                <option value="4">Node 24</option>
                                <option value="5">Node 25</option>
                                <option value="6">Node 26</option>
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="cs-dotnet-version-wrap">
                            <label class="kp-label">.NET Version</label>
                            <select class="uk-select kp-select" name="dotnet_version">
                                <option value="1">.NET 8.0 (LTS)</option>
                                <option value="2">.NET 9.0</option>
                                <option value="3" selected>.NET 10.0 (LTS)</option>
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="cs-python-version-wrap">
                            <label class="kp-label">Python Version</label>
                            <select class="uk-select kp-select" name="python_version">
                                <option value="1">Python 3.11</option>
                                <option value="2">Python 3.12</option>
                                <option value="3">Python 3.13</option>
                                <option value="4" selected>Python 3.14</option>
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
        </div>`);let t=UIkit.modal("#kp-create-site-modal"),a=document.getElementById("cs-site-type"),s=document.getElementById("cs-php-version-wrap"),n=document.getElementById("cs-node-version-wrap"),i=document.getElementById("cs-dotnet-version-wrap"),o=document.getElementById("cs-python-version-wrap"),r=document.getElementById("cs-start-command-wrap"),l=document.getElementById("cs-wordpress-wrap");t.show();let c=document.getElementById("cs-domains-wrap"),m=document.getElementById("cs-rp-note");a.addEventListener("change",()=>{let d=parseInt(a.value);s.classList.toggle("uk-hidden",d!==1&&d!==2||d===6),n.classList.toggle("uk-hidden",d!==4),i.classList.toggle("uk-hidden",d!==5),o.classList.toggle("uk-hidden",d!==7),r.classList.toggle("uk-hidden",d!==4&&d!==5&&d!==7),r.querySelector("input").required=d===7,l.classList.toggle("uk-hidden",d!==1||d===6),c.classList.toggle("uk-hidden",d===6),m.classList.toggle("uk-hidden",d!==6)}),document.getElementById("create-site-form").addEventListener("submit",async d=>{d.preventDefault();let p=d.target.querySelector('[type="submit"]'),b=p.innerHTML;p.disabled=!0,p.innerHTML='<div uk-spinner="ratio: 0.6"></div> Creating...';let h=new FormData(d.target),f=parseInt(h.get("site_type")),v=null;f===4&&(v=parseInt(h.get("node_version"))),f===5&&(v=parseInt(h.get("dotnet_version"))),f===7&&(v=parseInt(h.get("python_version")));let y={name:h.get("name").trim(),php_version:parseInt(h.get("php_version"))||3,site_type:f,runtime_version:v,start_command:h.get("start_command")?.trim()||"",domains:h.get("domains").split(`
`).map(x=>x.trim()).filter(Boolean),install_wordpress:f===1?h.get("install_wordpress")==="on":!1};t.hide(),document.getElementById("kp-create-site-modal")?.remove();let T=f===6?`Setting up '${y.name}' as a reverse proxy...`:`Setting up '${y.name}' \u2014 pulling images and provisioning containers...`;_("Creating Site",T);try{await k.post("/sites",y,6e5),E(),u.success(`Site '${y.name}' created`),L.go("sites")}catch(x){E(),u.error(x.message),p.disabled=!1,p.innerHTML=b}}),document.getElementById("kp-create-site-modal").addEventListener("hidden",()=>document.getElementById("kp-create-site-modal")?.remove())}function $s(){return Ls({title:"Add Node",intro:"On the child node, use Generate Pairing Code, then enter its URL and code here.",okLabel:"Pair",okIcon:"link",fields:`
            <label class="kp-label">Name</label>
            <input id="kp-node-name" class="uk-input kp-input" type="text" maxlength="100" autocomplete="off">
            <label class="kp-label uk-margin-small-top">URL</label>
            <input id="kp-node-url" class="uk-input kp-input" type="text" placeholder="https://node.example.com" autocomplete="off">
            <label class="kp-label uk-margin-small-top">Pairing Code</label>
            <input id="kp-node-code" class="uk-input kp-input" type="text" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off"
                style="letter-spacing:0.2em;text-align:center">`,read:()=>{let e=document.getElementById("kp-node-name"),t=document.getElementById("kp-node-url"),a=document.getElementById("kp-node-code");for(let s of[e,t,a])if(!s.value.trim())return s.focus(),null;return{name:e.value.trim(),url:t.value.trim(),code:a.value.trim()}}})}function Es(e){return Ls({title:`Edit Node \u2014 ${g(e.name)}`,intro:"A URL change or re-key opens the child in a new tab to apply it; it takes effect once the child confirms.",okLabel:"Save",okIcon:"pencil",fields:`
            <label class="kp-label">Name</label>
            <input id="kp-node-name" class="uk-input kp-input" type="text" maxlength="100" value="${g(e.name)}" autocomplete="off">
            <label class="kp-label uk-margin-small-top">URL</label>
            <input id="kp-node-url" class="uk-input kp-input" type="text" value="${g(e.url)}" autocomplete="off"
                ${e.status!==2?"disabled":""}>
            <label class="uk-margin-small-top uk-display-block">
                <input id="kp-node-rekey" class="uk-checkbox" type="checkbox" ${e.status!==2?"disabled":""}> &nbsp;Re-key this link
            </label>`,read:()=>{let t=document.getElementById("kp-node-name");return t.value.trim()?{name:t.value.trim(),url:document.getElementById("kp-node-url").value.trim(),rekey:document.getElementById("kp-node-rekey").checked}:(t.focus(),null)}})}function Ls({title:e,intro:t,okLabel:a,okIcon:s,fields:n,read:i}){return new Promise(o=>{let r="kp-node-modal";document.getElementById(r)?.remove();let l=`
            <div id="${r}" uk-modal>
                <div class="uk-modal-dialog kp-modal uk-modal-body" style="max-width:460px">
                    <h3 class="uk-modal-title">${e}</h3>
                    <p class="kp-muted uk-text-small uk-margin-small-bottom">${t}</p>
                    ${n}
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button class="uk-button kp-btn-ghost uk-modal-close" id="kp-node-cancel">Cancel</button>
                        <button class="uk-button kp-btn-primary" id="kp-node-ok">
                            <span uk-icon="${s}"></span> ${a}
                        </button>
                    </div>
                </div>
            </div>`;document.body.insertAdjacentHTML("beforeend",l);let c=document.getElementById(r),m=UIkit.modal(c),d=!1,p=b=>{d||(d=!0,m.hide(),setTimeout(()=>c.remove(),300),o(b))};document.getElementById("kp-node-ok").addEventListener("click",()=>{let b=i();b&&p(b)}),document.getElementById("kp-node-cancel").addEventListener("click",()=>p(null),{once:!0}),c.addEventListener("hidden",()=>p(null),{once:!0}),c.querySelectorAll("input[type=text]").forEach(b=>b.addEventListener("keydown",h=>{h.key==="Enter"&&document.getElementById("kp-node-ok").click()})),m.show(),setTimeout(()=>document.getElementById("kp-node-name")?.focus(),150)})}var je=2;async function ae(e,t,a){if(!H()){e.innerHTML=D("Access denied");return}let s=await k.get("/nodes");if(a?.aborted)return;e.innerHTML=`
        <div id="kp-nodes">
            <div class="kp-view-header">
                <h1 class="kp-view-title kp-cursor" style="font-size:2rem;">Nodes</h1>
                <button class="uk-button kp-btn-primary" data-action="node-add">
                    <span uk-icon="plus"></span> Add Node
                </button>
            </div>
            ${s.length?`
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
                        ${s.map(si).join("")}
                    </tbody>
                </table>
                </div>
            </div>`:ce("server","No child nodes yet")}
        </div>`;let n=document.getElementById("kp-nodes");n.addEventListener("click",i=>ai(i,e,s,t,a)),window.addEventListener("focus",()=>{document.getElementById("kp-nodes")===n&&ae(e,t,a)},{once:!0,signal:a})}function si(e){let t=e.status===je?'<span class="kp-status kp-status-running">Paired</span>':'<span class="kp-status kp-status-restarting">Pending</span>';return`<tr>
        <td><strong>${g(e.name)}</strong></td>
        <td><span style="font-family:monospace">${g(e.url)}</span></td>
        <td>${t}</td>
        <td><span class="kp-muted">${g(e.created)}</span></td>
        <td>
            <div class="uk-flex" style="gap:6px;justify-content:flex-end">
                ${e.status===je?`
                <button class="uk-button kp-btn-primary kp-btn-sm" data-action="node-open" data-nid="${e.id}" uk-tooltip="Open the Node">
                    <span uk-icon="icon: sign-in;"></span>
                </button>`:""}
                <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="node-edit" data-nid="${e.id}" uk-tooltip="Edit the Node">
                    <span uk-icon="icon: pencil;"></span>
                </button>
                <button class="uk-button kp-btn-secondary kp-btn-sm" data-action="node-remove" data-nid="${e.id}" uk-tooltip="Remove the Node">
                    <span uk-icon="icon: trash;"></span>
                </button>
                ${e.status===je?`
                <button class="uk-button kp-btn-danger kp-btn-sm" data-action="node-force-remove" data-nid="${e.id}" uk-tooltip="Force remove without the child">
                    <span uk-icon="icon: ban;"></span>
                </button>`:""}
            </div>
        </td>
    </tr>`}async function ai(e,t,a,s,n){let i=e.target.closest("[data-action^='node-']");if(!i)return;e.stopPropagation();let o=a.find(r=>r.id===Number(i.dataset.nid));try{switch(i.dataset.action){case"node-add":{let r=await $s();if(!r)return;let l=await k.post("/nodes",r);de(l.link),u.success("Finish pairing in the new tab"),await ae(t,s,n);break}case"node-open":{let r=await k.post(`/nodes/${o.id}/sso`);de(r.link);break}case"node-edit":{let r=await Es(o);if(!r)return;let l=await k.put(`/nodes/${o.id}`,r);l?.link?(de(l.link),u.success("Finish the update in the new tab")):u.success("Node updated"),await ae(t,s,n);break}case"node-remove":{let r=o.status===je;if(!await P("Remove Node",r?`Unpair ${o.name}? The child opens in a new tab to drop this parent and its synced users.`:`Remove the pending node ${o.name}?`))return;let c=await k.delete(`/nodes/${o.id}`);c?.link?(de(c.link),u.success("Finish unpairing in the new tab")):(u.success("Node removed"),await ae(t,s,n));break}case"node-force-remove":{if(!await P("Force Remove Node",`Remove ${o.name} here without contacting it? Only for a child that is gone \u2014 a live child keeps trusting this parent until it is unparented on that host.`))return;await k.delete(`/nodes/${o.id}?force=1`),u.success("Node removed"),await ae(t,s,n);break}}}catch(r){u.error(r.message)}}function de(e){let t=document.createElement("a");t.href=e,t.target="_blank",t.rel="noopener noreferrer",document.body.appendChild(t),t.click(),t.remove()}var J=null;function ni(e){return`${e.toFixed(1)}%`}var Oe=null;function $e(){return Oe||(Oe=new Promise(e=>{if(window.Chart){e();return}let t=document.createElement("script");t.src="/static/vendor/chartjs/chart.umd.min.js",t.onload=e,t.onerror=e,document.body.appendChild(t)}),Oe)}function gt(e,t){return`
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

        </div>`}async function ii(e,t,a){if(await $e(),a.aborted)return;let s;try{s=await k.get(`/sites/${t}/stats/traffic`)}catch(r){if(a.aborted)return;e.querySelector("#stats-ip-rows").innerHTML=`<tr><td colspan="2" class="kp-muted uk-text-small">Failed to load: ${g(r.message)}</td></tr>`;return}if(a.aborted||!s)return;e.querySelector("#stats-2xx").textContent=(s.status_codes["2xx"]??0).toLocaleString(),e.querySelector("#stats-3xx").textContent=(s.status_codes["3xx"]??0).toLocaleString(),e.querySelector("#stats-4xx").textContent=(s.status_codes["4xx"]??0).toLocaleString(),e.querySelector("#stats-5xx").textContent=(s.status_codes["5xx"]??0).toLocaleString(),e.querySelector("#stats-bandwidth").textContent=R(s.total_bandwidth??0);let n=e.querySelector("#stats-chart");if(n&&window.Chart){let r=(s.hits_per_hour??[]).map(c=>new Date(c.hour).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}));J&&(J.destroy(),J=null),J=new window.Chart(n,{type:"bar",data:{labels:r,datasets:[{label:"2xx",data:(s.hits_per_hour??[]).map(c=>c["2xx"]),backgroundColor:"rgba(39,174,96,0.75)",borderColor:"rgba(39,174,96,1)",borderWidth:1,borderRadius:3},{label:"3xx",data:(s.hits_per_hour??[]).map(c=>c["3xx"]),backgroundColor:"rgba(43,142,255,0.75)",borderColor:"rgba(43,142,255,1)",borderWidth:1,borderRadius:3},{label:"4xx",data:(s.hits_per_hour??[]).map(c=>c["4xx"]),backgroundColor:"rgba(255,171,0,0.75)",borderColor:"rgba(255,171,0,1)",borderWidth:1,borderRadius:3},{label:"5xx",data:(s.hits_per_hour??[]).map(c=>c["5xx"]),backgroundColor:"rgba(235,59,90,0.75)",borderColor:"rgba(235,59,90,1)",borderWidth:1,borderRadius:3}]},options:{responsive:!0,maintainAspectRatio:!1,onClick:(c,m)=>{if(!m||!m.length)return;let d=m[0].datasetIndex,p=J.data.datasets[d].label;if(p!=="4xx"&&p!=="5xx")return;let b=m[0].index,h=e.querySelector("#stats-panel");if(!h||!h._hitsPerHour)return;let f=h._hitsPerHour[b]?.hour;f&&vt(`/sites/${t}/stats/drilldown`,f,p)},onHover:(c,m)=>{if(!m||!m.length){c.native.target.style.cursor="default";return}let d=J.data.datasets[m[0].datasetIndex].label;c.native.target.style.cursor=d==="4xx"||d==="5xx"?"pointer":"default"},plugins:{legend:{display:!0,labels:{color:"#6b8cae",font:{size:11}},onHover:c=>{c.native.target.style.cursor="pointer"},onLeave:c=>{c.native.target.style.cursor="default"}},tooltip:{mode:"index",backgroundColor:"#0c1530",borderColor:"#1a2a4a",borderWidth:1,titleColor:"#dde8f5",bodyColor:"#6b8cae"}},scales:{x:{stacked:!0,ticks:{color:"#6b8cae",font:{size:10},maxRotation:45},grid:{color:"rgba(26,42,74,0.6)"}},y:{stacked:!0,ticks:{color:"#6b8cae",font:{size:10}},grid:{color:"rgba(26,42,74,0.6)"},beginAtZero:!0}}}});let l=e.querySelector("#stats-panel");l&&(l._hitsPerHour=s.hits_per_hour??[])}let i=e.querySelector("#stats-ip-rows");i&&(i.innerHTML=(s.top_ips??[]).length===0?'<tr><td colspan="2" class="kp-muted uk-text-small">No data</td></tr>':(s.top_ips??[]).map(r=>`
                <tr>
                    <td class="kp-stats-table-cell-mono">${g(r.name)}</td>
                    <td class="kp-stats-table-cell-count">${r.count.toLocaleString()}</td>
                </tr>`).join(""));let o=e.querySelector("#stats-ua-rows");o&&(o.innerHTML=(s.top_uas??[]).length===0?'<tr><td colspan="2" class="kp-muted uk-text-small">No data</td></tr>':(s.top_uas??[]).map(r=>`
                <tr>
                    <td class="kp-stats-ua-cell" title="${g(r.name)}">${g(r.name)}</td>
                    <td class="kp-stats-table-cell-count">${r.count.toLocaleString()}</td>
                </tr>`).join(""))}async function Ts(e,t){let a=e.querySelector("#stats-disk-wrap");if(a){a.innerHTML='<div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>';try{let s=await k.get(`/sites/${t}/stats/disk`);if(!a.isConnected||!s)return;a.innerHTML=`
            <div class="uk-grid-small uk-child-width-1-2" uk-grid>
                <div>
                    <div class="kp-stat-card" style="padding:16px">
                        <div class="kp-stat-value kp-stats-disk-val">${R(s.html_bytes??0)}</div>
                        <div class="kp-stat-label">Site Files</div>
                    </div>
                </div>
                <div>
                    <div class="kp-stat-card" style="padding:16px">
                        <div class="kp-stat-value kp-stats-disk-val">${R(s.db_bytes??0)}</div>
                        <div class="kp-stat-label">Database</div>
                    </div>
                </div>
            </div>`}catch(s){a.innerHTML=`<p class="kp-muted uk-text-small">Failed to load disk usage: ${g(s.message)}</p>`}}}function oi(e){return!e||e.length===0?'<p class="kp-muted uk-text-small uk-margin-remove">No container data.</p>':`
        <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
            <thead><tr>
                <th style="color:var(--kp-text-dim);font-size:0.75rem">Container</th>
                <th style="color:var(--kp-text-dim);font-size:0.75rem">CPU</th>
                <th style="color:var(--kp-text-dim);font-size:0.75rem">Memory</th>
                <th style="color:var(--kp-text-dim);font-size:0.75rem">Mem %</th>
            </tr></thead>
            <tbody>${e.map(a=>{let s=a.mem_limit>0?(a.mem_used/a.mem_limit*100).toFixed(1):0,n=s>80,i=a.name.split("-").pop();return`
            <tr>
                <td class="kp-stats-pod-role kp-stats-pod-role-btn"
                    data-container="${a.name}"
                    title="Restart ${i}"
                    style="cursor:pointer">${i}</td>
                <td class="kp-stats-pod-cpu${a.cpu_percent>80?" is-hot":""}">
                    ${ni(a.cpu_percent)}
                </td>
                <td class="kp-stats-pod-mem">
                    ${R(a.mem_used)}
                    <span class="kp-stats-pod-mem-limit"> / ${R(a.mem_limit)}</span>
                </td>
                <td>
                    <div class="kp-stats-mem-wrap">
                        <div class="kp-stats-mem-bar-track">
                            <div class="kp-stats-mem-bar-fill${n?" is-hot":""}"
                                style="width:${s}%"></div>
                        </div>
                        <span class="kp-stats-mem-pct">${s}%</span>
                    </div>
                </td>
            </tr>`}).join("")}</tbody>
        </table>`}function ri(e,t,a,s,n,i){let r=[...e].sort((c,m)=>{let d,p;switch(s){case"time":d=c.time,p=m.time;break;case"method":d=c.method,p=m.method;break;case"site":d=c.site_name,p=m.site_name;break;case"ip":d=c.client_ip,p=m.client_ip;break;default:d=c.status,p=m.status;break}return d<p?n?1:-1:d>p?n?-1:1:0}).map(c=>{let m=g(c.ua),d=c.status>=500?"kp-badge-danger":"kp-badge-warning";return`
            <tr>
                <td class="kp-stats-table-cell-mono" style="white-space:nowrap">${c.time.slice(11,19)}</td>
                ${i?`<td class="kp-stats-table-cell-mono" style="font-size:0.8rem">${g(c.site_name)}</td>`:""}
                <td class="kp-stats-table-cell-mono">${g(c.method)}</td>
                <td style="word-break:break-all;font-size:0.8rem">${g(c.path)}</td>
                <td><span class="kp-badge ${d}">${c.status}</span>${c.reason?` <span class="kp-badge kp-badge-danger" style="font-size:0.65rem" uk-tooltip="Blocked by security rule">${g(c.reason)}</span>`:""}</td>
                <td class="kp-stats-table-cell-mono">${g(c.client_ip)}</td>
                <td class="kp-dd-ua-cell">${m}</td>
            </tr>`}).join(""),l=t>0||a?`
        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-top">
            <span class="kp-muted uk-text-small">Page ${t+1} \xB7 ${e.length} entries</span>
            <div>
                ${t>0?`<button class="uk-button kp-btn-ghost kp-btn-sm" data-dd-page="${t-1}">\u2039 Prev</button>`:""}
                ${a?`<button class="uk-button kp-btn-ghost kp-btn-sm" data-dd-page="${t+1}">Next \u203A</button>`:""}
            </div>
        </div>`:"";return e.length?`
        <div class="kp-table-wrap uk-overflow-auto">
            <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
                <thead><tr>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="time">Time ${s==="time"?n?"\u2193":"\u2191":"\u2195"}</th>
                    ${i?`<th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="site">Site ${s==="site"?n?"\u2193":"\u2191":"\u2195"}</th>`:""}
                    <th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="method">Method ${s==="method"?n?"\u2193":"\u2191":"\u2195"}</th>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem">Path</th>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="status">Status ${s==="status"?n?"\u2193":"\u2191":"\u2195"}</th>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem;cursor:pointer;user-select:none" data-dd-col="ip">IP ${s==="ip"?n?"\u2193":"\u2191":"\u2195"}</th>
                    <th style="color:var(--kp-text-dim);font-size:0.75rem">UA</th>
                </tr></thead>
                <tbody>${r}</tbody>
            </table>
        </div>
        ${l}`:`<p class="kp-muted uk-text-small">No matching requests found.</p>${l}`}var ft=new WeakMap;async function vt(e,t,a,s=!1){let n=document.getElementById("stats-drilldown-modal"),i=document.getElementById("stats-drilldown-title"),o=document.getElementById("stats-drilldown-body");if(!n||!o)return;i.textContent=`${a} Requests \u2014 ${new Date(t).toLocaleString([],{hour:"2-digit",minute:"2-digit",month:"short",day:"numeric"})}`,o.innerHTML='<div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>',UIkit.modal(n).show();let r={};ft.set(o,r);let l=[],c=!1,m=0,d="time",p=!0;function b(){o.innerHTML=ri(l,m,c,d,p,s),o.querySelectorAll("th[data-dd-col]").forEach(f=>{f.addEventListener("click",()=>{let v=f.dataset.ddCol;d===v?p=!p:(d=v,p=!0),b()})}),o.querySelectorAll("[data-dd-page]").forEach(f=>{f.addEventListener("click",()=>{h(Number(f.dataset.ddPage))})})}async function h(f){let v=new URLSearchParams({hour:t,status:a,page:f}),y=`${e}${e.includes("?")?"&":"?"}${v}`;o.innerHTML='<div uk-spinner="ratio:0.8" style="color:var(--kp-blue)"></div>';try{let T=await k.get(y);if(!o.isConnected||ft.get(o)!==r)return;l=T.entries,c=T.has_more,m=f,b()}catch(T){if(!o.isConnected||ft.get(o)!==r)return;b(),o.insertAdjacentHTML("afterbegin",`<p class="kp-muted uk-text-small">Failed to load: ${g(T.message)}</p>`)}}await h(0)}function yt(e,t,a,s){let n=a===6,i=null;function o(){if(n)return;let l=e.querySelector("#stats-pod-indicator"),c=e.querySelector("#stats-pod-table-wrap");if(!c)return;let m=location.protocol==="https:"?"wss":"ws";i=new WebSocket(`${m}://${location.host}/api/sites/${t}/stats/pod`),i.onopen=()=>{l&&(l.className="kp-status kp-status-running",l.textContent="Live")},i.onmessage=d=>{if(!s.aborted)try{let p=JSON.parse(d.data);c.innerHTML=oi(p.containers??[]),c.querySelectorAll(".kp-stats-pod-role-btn").forEach(b=>{b.addEventListener("click",async()=>{let h=b.style.color;b.style.color="var(--kp-warning)";let f=b.dataset.container.split("-").pop();try{await k.post(`/sites/${t}/containers/${f}/restart`),u.success(`${f} restarted`)}catch(v){b.style.color=h,u.error(v.message)}})})}catch{}},i.onerror=()=>{l&&(l.className="kp-status kp-status-error",l.textContent="Error")},i.onclose=()=>{l&&l.textContent==="Live"&&(l.className="kp-status kp-status-stopped",l.textContent="Disconnected")}}function r(){i&&i.readyState<WebSocket.CLOSING&&i.close(),i=null}e.querySelector("#stats-disk-refresh")?.addEventListener("click",()=>{Ts(e,t)}),o(),s.addEventListener("abort",()=>{r(),J?.destroy(),J=null},{once:!0})}async function wt(e,t,a,s){let n=a===6;await ii(e,t,s),!s.aborted&&!n&&await Ts(e,t)}async function Cs(e,t,a){let s=await k.get("/sites")??[];if(a.aborted)return;e.innerHTML=`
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
                        ${[...new Set(s.map(r=>r.SiteType))].sort((r,l)=>V(r).localeCompare(V(l))).map(r=>`<option value="${r}">${V(r)}</option>`).join("")}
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

        ${s.length===0?ce("world","No sites yet \u2014 create one to get started"):`<div class="kp-list-grid" id="sites-grid">
                ${s.map(r=>ci(r,s)).join("")}
            </div>`}`,document.getElementById("sites-new-btn").addEventListener("click",()=>We()),di();let n=[...e.querySelectorAll('canvas[id^="site-traffic-"]')];if(!n.length||(await $e(),!window.Chart))return;let i=4,o=0;await Promise.allSettled(Array.from({length:Math.min(i,n.length)},async()=>{for(;o<n.length;){let r=n[o++];if(!r.isConnected)return;await li(r)}}))}async function li(e){let t=e.id.slice(13),a=await k.get(`/sites/${t}/stats/traffic`).catch(()=>null);!a?.hits_per_hour?.length||!e.isConnected||(window.Chart.getChart(e)?.destroy(),new window.Chart(e,{type:"bar",data:{labels:a.hits_per_hour.map(s=>new Date(s.hour).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})),datasets:[{label:"2xx",data:a.hits_per_hour.map(s=>s["2xx"]),backgroundColor:"rgba(39,174,96,0.75)",borderRadius:2},{label:"3xx",data:a.hits_per_hour.map(s=>s["3xx"]),backgroundColor:"rgba(43,142,255,0.75)",borderRadius:2},{label:"4xx",data:a.hits_per_hour.map(s=>s["4xx"]),backgroundColor:"rgba(255,171,0,0.75)",borderRadius:2},{label:"5xx",data:a.hits_per_hour.map(s=>s["5xx"]),backgroundColor:"rgba(235,59,90,0.75)",borderRadius:2}]},options:{responsive:!0,maintainAspectRatio:!1,animation:!1,plugins:{legend:{display:!1},tooltip:{mode:"index",intersect:!1}},scales:{x:{stacked:!0,display:!1},y:{stacked:!0,display:!1,beginAtZero:!0}}}}))}function ci(e,t=[]){let a=e.Domains?.[0]??null,s=e.SiteType===6,n=e.ParentID>0?t.find(i=>i.ID===e.ParentID)??null:null;return`
        <div class="kp-list-card" data-site-id="${e.ID}" data-status="${s?"":e.SiteStatus}"
             data-type="${e.SiteType}" data-domain="${a??""}">
            <!-- row checkbox + name -->
            <div class="kp-list-card-header">
                <input class="uk-checkbox kp-site-row-check" type="checkbox"
                       data-site-id="${e.ID}" data-site-type="${e.SiteType}">
                <a class="kp-site-row-name" href="javascript:void(0)"
                   data-action="manage" data-id="${e.ID}">${e.Name}</a>
            </div>

            <!-- details -->
            <div class="kp-list-card-body">
                ${s?"":N("Status",ee(e.SiteStatus))}
                ${N("Type",`${V(e.SiteType)}${!s&&te(e)?" / "+te(e):""}`,"kp-muted kp-mono")}
                ${N("Port",`:${e.Port}`,"kp-muted kp-mono")}
                ${N("UID",e.HostUID??"\u2014","kp-muted kp-mono")}
                ${N("Domain",a?`<a href="http://${a}" target="_blank"
                          style="color:var(--kp-cyan)">${a}</a>`:'<span class="kp-muted">\u2014</span>')}
                ${n?N("Clone of",`<span uk-icon="icon: git-fork; ratio: 0.7"></span>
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
                ${s?"":`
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
                ${s?"":`
                <button class="uk-button kp-btn-ghost kp-btn-sm kp-btn-recreate"
                        data-action="recreate" data-id="${e.ID}"
                        uk-tooltip="Recreate Pod">
                    <span uk-icon="icon: cloud-download;"></span>
                </button>
                `}
                ${Ps(e)?`
                <button class="uk-button kp-btn-ghost kp-btn-sm kp-btn-recreate"
                        data-action="delete" data-id="${e.ID}"
                        uk-tooltip="Delete">
                    <span uk-icon="icon: trash;"></span>
                </button>
                `:""}
            </div>
        </div>`}function Ps(e){let t=window.KP?.user;return t?.role===99||t?.id!=null&&Number(t.id)===Number(e.UID)}function _s(e,t=[]){let a=e.Domains?.[0]??null,s=e.SiteType===6,n=e.ParentID>0?t.find(i=>i.ID===e.ParentID)??null:null;return`
        <div class="kp-site-card uk-margin" data-site-id="${e.ID}" data-status="${s?"":e.SiteStatus}" data-type="${e.SiteType}">
            <div class="kp-site-card-header">
                <div>
                    <h2 class="kp-view-title" data-action="manage" data-id="${e.ID}">${e.Name}</h2>
                    <div class="kp-site-meta">
                        <span class="kp-site-meta-item"><span uk-icon="icon: server; ratio: 0.75"></span> :${e.Port}</span>
                        <span class="kp-site-meta-item"><span uk-icon="icon: code; ratio: 0.75"></span> ${V(e.SiteType)}${!s&&te(e)?" / "+te(e):""}</span>
                        ${a?`<span class="kp-site-meta-item" style="width:100%"><a href="http://${a}" target="_blank" style="color:var(--kp-cyan)">${a}</a></span>`:""}
                    </div>
                    ${n?`<div class="kp-site-meta kp-muted uk-text-small uk-margin-small-top"><span uk-icon="icon: git-fork; ratio: 0.75"></span> <a href="javascript:void(0)" data-action="manage" data-id="${n.ID}" style="color:var(--kp-cyan)">${n.Name}</a></div>`:""}
                </div>
                ${s?"":ee(e.SiteStatus)}
            </div>
            <div class="kp-site-actions">
                <button class="uk-button kp-btn-secondary kp-btn-sm" data-action="manage" data-id="${e.ID}" uk-tooltip="Manage This Site"><span uk-icon="icon: cog;"></span></button>
                ${s?"":`
                ${e.SiteStatus===1?`<button class="uk-button kp-btn-secondary kp-btn-sm" data-action="stop" data-id="${e.ID}" uk-tooltip="Stop the Site"><span uk-icon="icon: ban;"></span></button>`:`<button class="uk-button kp-btn-secondary kp-btn-sm" data-action="start" data-id="${e.ID}" uk-tooltip="Start the Site"><span uk-icon="icon: play;"></span></button>`}
                <button class="uk-button kp-btn-secondary kp-btn-sm" data-action="restart" data-id="${e.ID}" uk-tooltip="Restart the Site"><span uk-icon="icon: refresh;"></span></button>
                <button class="uk-button kp-btn-secondary kp-btn-sm" data-action="flush" data-id="${e.ID}" title="Flush cache" uk-tooltip="Flush the Caches"><span uk-icon="icon: bolt;"></span></button>
                <div class="kp-site-actions-break"></div>
                <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="recreate" data-id="${e.ID}" title="Recreate pod" uk-tooltip="Recreate the Pod"><span uk-icon="icon: cloud-download;"></span></button>
                `}
                ${Ps(e)?`<button class="uk-button kp-btn-ghost kp-btn-sm" data-action="delete" data-id="${e.ID}" title="Delete" uk-tooltip="Delete the Site"><span uk-icon="icon: trash;"></span></button>`:""}
            </div>
        </div>`}function di(){let e=document.getElementById("sites-bulk-bar"),t=document.getElementById("sites-bulk-count"),a=document.getElementById("sites-select-all"),s=document.getElementById("sites-search"),n=document.getElementById("sites-sort"),i=document.getElementById("sites-type"),o=document.getElementById("sites-status"),r=document.getElementById("sites-sort-dir"),l=document.getElementById("sites-reset"),c=1,m=document.getElementById("sites-grid");if(!e||!a||!m)return;let d=()=>[...document.querySelectorAll(".kp-site-row-check:checked")],p=()=>[...m.querySelectorAll(".kp-site-row-check")].filter(w=>w.closest(".kp-list-card").style.display!=="none"),b=()=>{let $=d().length;t.textContent=`${$} selected`,["bulk-start","bulk-stop","bulk-restart","bulk-flush","bulk-recreate"].forEach(M=>{let O=document.getElementById(M);O&&(O.disabled=$===0)});let C=document.getElementById("kp-bulk-mobile-btn");C&&(C.disabled=$===0);let S=p();a.indeterminate=$>0&&$<S.length,a.checked=S.length>0&&$===S.length},h=(w,$)=>$==="name"?w.querySelector(".kp-site-row-name")?.textContent.trim().toLowerCase()??"":$==="status"&&w.dataset.type==="6"?"1":(w.dataset[$]??"").toLowerCase(),f=()=>{let w=s.value.trim().toLowerCase(),$=i?.value??"",C=o?.value??"";m.querySelectorAll(".kp-list-card").forEach(S=>{let M=(!w||h(S,"name").includes(w)||h(S,"domain").includes(w))&&(!$||h(S,"type")===$)&&(!C||h(S,"status")===C);S.style.display=M?"":"none",M||(S.querySelector(".kp-site-row-check").checked=!1)}),b()},v=()=>{let w=n?.value??"name",$=[...m.querySelectorAll(".kp-list-card")];$.sort((C,S)=>c*h(C,w).localeCompare(h(S,w),void 0,{numeric:!0})||h(C,"name").localeCompare(h(S,"name"))),$.forEach(C=>m.appendChild(C))},y=w=>{c=w,r?.classList.toggle("kp-sort-asc",w===1),r?.classList.toggle("kp-sort-desc",w===-1)};a.addEventListener("change",()=>{p().forEach(w=>{w.checked=a.checked}),b()}),m.addEventListener("change",w=>{w.target.classList.contains("kp-site-row-check")&&b()}),s?.addEventListener("input",f),n?.addEventListener("change",v),i?.addEventListener("change",f),o?.addEventListener("change",f),r?.addEventListener("click",w=>{w.preventDefault(),y(-c),v()}),l?.addEventListener("click",()=>{s.value="",i&&(i.value=""),o&&(o.value=""),n&&(n.value="name"),y(1),f(),v()}),["bulk-start","bulk-stop","bulk-restart","bulk-flush","bulk-recreate"].forEach(w=>{let $=w.replace("bulk-","");document.getElementById(w)?.addEventListener("click",()=>{let C=d().filter(S=>S.dataset.siteType!=="6").map(S=>S.dataset.siteId);document.dispatchEvent(new CustomEvent("kp:bulk-action",{detail:{action:$,ids:C}}))})});let T=document.getElementById("kp-bulk-mobile-pill"),x=document.getElementById("kp-bulk-mobile-dropdown");document.getElementById("kp-bulk-mobile-btn")?.addEventListener("click",w=>{w.stopPropagation(),x.hidden=!x.hidden}),document.addEventListener("click",w=>{x&&!T?.contains(w.target)&&(x.hidden=!0)},{capture:!0}),["start","stop","restart","flush","recreate"].forEach(w=>{document.getElementById(`bulk-mobile-${w}`)?.addEventListener("click",$=>{$.preventDefault(),x.hidden=!0;let C=d().filter(S=>S.dataset.siteType!=="6").map(S=>S.dataset.siteId);document.dispatchEvent(new CustomEvent("kp:bulk-action",{detail:{action:w,ids:C}}))})}),v(),b()}var G=null,ue=null;function Is(){let e=ue;ue=null,e&&(e.readyState===WebSocket.CONNECTING||e.readyState===WebSocket.OPEN)&&e.close(),G?.destroy(),G=null}function ui(){let e=(s,n)=>n>0?`${(s/n*100).toFixed(1)}%`:"\u2014",t=location.protocol==="https:"?"wss":"ws",a=new WebSocket(`${t}://${location.host}/api/stats/host`);ue=a,a.onmessage=s=>{if(ue!==a)return;let n=document.getElementById("dash-host-cpu");if(!n){a.close();return}let i;try{i=JSON.parse(s.data)}catch{return}n.textContent=`${(i.cpu_percent??0).toFixed(1)}%`,document.getElementById("dash-host-mem").textContent=e(i.mem_used,i.mem_total),document.getElementById("dash-host-mem-sub").textContent=`${R(i.mem_used??0)} / ${R(i.mem_total??0)}`,document.getElementById("dash-host-disk").textContent=e(i.disk_used,i.disk_total),document.getElementById("dash-host-disk-sub").textContent=`${R(i.disk_used??0)} / ${R(i.disk_total??0)}`,document.getElementById("dash-host-procs").textContent=(i.procs_running??0).toLocaleString(),document.getElementById("dash-host-procs-sub").textContent=`of ${(i.procs_total??0).toLocaleString()} threads`},a.onclose=()=>{ue===a&&(ue=null)}}async function qs(e,t){if(G&&(G.destroy(),G=null),!e?.hits_per_hour?.length)return;let a=document.getElementById("dash-traffic-chart");await $e(),!(!a?.isConnected||!window.Chart)&&(G=new window.Chart(a,{type:"bar",data:{labels:e.hits_per_hour.map(s=>new Date(s.hour).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})),datasets:[{label:"2xx",data:e.hits_per_hour.map(s=>s["2xx"]),backgroundColor:"rgba(39,174,96,0.75)",borderColor:"rgba(39,174,96,1)",borderWidth:1,borderRadius:3},{label:"3xx",data:e.hits_per_hour.map(s=>s["3xx"]),backgroundColor:"rgba(43,142,255,0.75)",borderColor:"rgba(43,142,255,1)",borderWidth:1,borderRadius:3},{label:"4xx",data:e.hits_per_hour.map(s=>s["4xx"]),backgroundColor:"rgba(255,171,0,0.75)",borderColor:"rgba(255,171,0,1)",borderWidth:1,borderRadius:3},{label:"5xx",data:e.hits_per_hour.map(s=>s["5xx"]),backgroundColor:"rgba(235,59,90,0.75)",borderColor:"rgba(235,59,90,1)",borderWidth:1,borderRadius:3}]},options:{responsive:!0,maintainAspectRatio:!1,onClick:(s,n)=>{if(!n||!n.length)return;let i=n[0].datasetIndex,o=G.data.datasets[i].label;if(o!=="4xx"&&o!=="5xx")return;let r=e.hits_per_hour[n[0].index]?.hour;r&&vt(`/stats/drilldown?scope=${t}`,r,o,!0)},onHover:(s,n)=>{if(!n||!n.length){s.native.target.style.cursor="default";return}let i=G.data.datasets[n[0].datasetIndex].label;s.native.target.style.cursor=i==="4xx"||i==="5xx"?"pointer":"default"},plugins:{legend:{display:!0,labels:{color:"#6b8cae",font:{size:11}},onHover:s=>{s.native.target.style.cursor="pointer"},onLeave:s=>{s.native.target.style.cursor="default"}},tooltip:{mode:"index",backgroundColor:"#0c1530",borderColor:"#1a2a4a",borderWidth:1,titleColor:"#dde8f5",bodyColor:"#6b8cae"}},scales:{x:{stacked:!0,ticks:{color:"#6b8cae",font:{size:10},maxRotation:45},grid:{color:"rgba(26,42,74,0.6)"}},y:{stacked:!0,ticks:{color:"#6b8cae",font:{size:10}},grid:{color:"rgba(26,42,74,0.6)"},beginAtZero:!0}}}}))}async function Bs(e,t,a){let[s,n,i]=await Promise.all([k.get("/sites").catch(()=>[]),k.get("/stats/traffic").catch(()=>null),window.KP?.user?.role===99?k.get("/nodes").catch(()=>[]):[]]);if(a.aborted)return;let o=s.filter(p=>p.SiteType!==6&&p.SiteStatus===1).length,r=s.filter(p=>p.SiteType===6).length,l=s.filter(p=>p.SiteType!==6&&p.SiteStatus===4).length,c=window.KP?.user?.role===99,m=i.filter(p=>p.status===2);if(e.innerHTML=`

        <!-- global counts -->
        <div class="kp-view-header">
            <h1 class="kp-view-title kp-cursor" style="font-size:2rem;">Dashboard</h1>
        </div>
        <div class="uk-grid-small uk-child-width-1-2 uk-child-width-1-4@m uk-margin-medium-bottom" uk-grid>
            <div>
                <div class="kp-stat-card">
                    <div class="uk-flex uk-flex-between">
                        <div>
                            <div class="kp-stat-value">${s.length}</div>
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
        ${m.length?`
        <div class="uk-flex uk-flex-wrap uk-margin-medium-bottom" id="dash-nodes" style="gap:8px">
            ${m.map(p=>`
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
                ${[["all","All"],["sites","Sites"],["panel","Panel"]].map(([p,b])=>`
                <button class="uk-button ${p==="all"?"kp-btn-primary":"kp-btn-ghost"} kp-btn-sm"
                    data-action="dash-scope" data-scope="${p}">${b}</button>`).join("")}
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
                    ${R(n?.total_bandwidth??0)}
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
                    ${s.length===0?emptyState("world","No sites yet"):s.slice(-3).reverse().map(p=>_s(p,s)).join("")}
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
        `,c&&ui(),document.getElementById("dash-nodes")?.addEventListener("click",async p=>{let b=p.target.closest('[data-action="dash-node-open"]');if(b)try{let h=await k.post(`/nodes/${b.dataset.nid}/sso`);de(h.link)}catch(h){u.error(h.message)}}),await qs(n,"all"),a.aborted)return;let d=0;e.querySelector("#dash-traffic-scope")?.addEventListener("click",async p=>{let b=p.target.closest('[data-action="dash-scope"]');if(!b||b.classList.contains("kp-btn-primary"))return;let h=b.dataset.scope,f=++d,v;try{v=await k.get(`/stats/traffic?scope=${h}`)}catch(y){!a.aborted&&f===d&&u.error(y.message);return}if(!(a.aborted||f!==d||!v)){b.parentElement.querySelectorAll('[data-action="dash-scope"]').forEach(y=>{y.classList.toggle("kp-btn-primary",y===b),y.classList.toggle("kp-btn-ghost",y!==b)});for(let y of["2xx","3xx","4xx","5xx"])document.getElementById(`dash-traffic-${y}`).textContent=(v?.status_codes?.[y]??0).toLocaleString();document.getElementById("dash-traffic-bw").textContent=R(v?.total_bandwidth??0),await qs(v,h)}}),document.getElementById("dash-new-site")?.addEventListener("click",()=>We())}function Ee(e=null){let t=e?`/sites/${e}/security/ip`:"/security/ip",a=e?`/sites/${e}/security/ua`:"/security/ua",s=e?`/sites/${e}/security/country`:"/security/country",n=e?`/sites/${e}/security/asn`:"/security/asn";return`
        <div id="security-panel" data-ip-base="${t}" data-ua-base="${a}" data-geo-base="${s}" data-asn-base="${n}" ${e?`data-site-id="${e}"`:""}>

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
                                <a class="uk-button kp-btn-ghost kp-btn-sm" href="/api${t}/export" download="${e?`site-${e}-ip-rules.csv`:"podnest-global-ip-rules.csv"}" uk-tooltip="Export IP rules as CSV">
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
                    <div class="kp-card uk-padding-small">
                        <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                            <h3 class="kp-view-title">Malware Scans</h3>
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
        </div>`}function Ve(e,t){let a=e.querySelector("#security-panel"),s=e.querySelector("#kp-sec-pills"),n=e.querySelector("#kp-sec-switcher");if(!a||!s||!n)return;let i=a.dataset.siteId,o=[...s.querySelectorAll(":scope > li")],r=(l,c)=>{if(UIkit.switcher(n).show(l),o.forEach((d,p)=>d.classList.toggle("kp-pill-active",p===l)),!c)return;let m=o[l].dataset.tab;history.replaceState(null,"",i?`#site-detail/${i}/${m}`:l===0?"#security":`#security/${m}`)};o.forEach((l,c)=>{l.querySelector(":scope > a").addEventListener("click",m=>{m.preventDefault(),r(c,!0)})}),r(Math.max(0,o.findIndex(l=>l.dataset.tab===t)),!1)}async function ne(e){let t=e.querySelector("#security-panel");if(!t)return;let a=t.dataset.ipBase,s=t.dataset.uaBase;try{let n=t.dataset.geoBase,i=t.dataset.asnBase,o=[k.get(a),k.get(s),k.get(n),k.get(i)];t.dataset.siteId||o.push(k.get("/settings/trusted-proxies"),k.get("/security/bypass"));let[r,l,c,m,d,p]=await Promise.all(o);if(!e.querySelector("#sec-ip-whitelist"))return;if(e.querySelector("#sec-ip-whitelist").value=r.whitelist??"",e.querySelector("#sec-ip-blacklist").value=r.blacklist??"",e.querySelector("#sec-ua-whitelist").value=l.whitelist??"",e.querySelector("#sec-ua-blacklist").value=l.blacklist??"",e.querySelector("#sec-geo-whitelist").value=c.whitelist??"",e.querySelector("#sec-geo-blacklist").value=c.blacklist??"",e.querySelector("#sec-asn-whitelist").value=m.whitelist??"",e.querySelector("#sec-asn-blacklist").value=m.blacklist??"",d){let b=e.querySelector("#sec-tp-cidrs");b&&(b.value=d.trusted_proxies_custom??"")}if(p){let b=e.querySelector("#sec-bypass-cidrs");b&&(b.value=p.bypass??"")}}catch(n){u.error("Failed to load security rules: "+n.message)}t.dataset.siteId&&ze(e,t.dataset.siteId)}var pi={1:["restarting","Running"],2:["running","Clean"],3:["error","Infected"],4:["stopped","Failed"]},Ms=null;function mi(e){return e.scannable?e.scans.length?`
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
            <tbody>${e.scans.map(a=>{let[s,n]=pi[a.status]||["stopped","Unknown"],i=a.status===1,o=(a.findings||[]).map(r=>`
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
                <td>${new Date(a.started).toLocaleString()}</td>
                <td>${a.trigger==="manual"?"Manual":"Scheduled"}</td>
                <td>
                    <span class="kp-status kp-status-${s}">${n}</span>
                    ${a.error?`<div class="kp-muted uk-text-small">${g(a.error)}</div>`:""}
                </td>
                <td>${i?"\u2014":a.files_scanned}</td>
                <td>${i?"\u2014":a.infected}</td>
            </tr>${o}`}).join("")}</tbody>
        </table>
        </div>`:'<p class="kp-muted uk-text-small uk-margin-remove">No scans yet.</p>':'<p class="kp-muted uk-text-small uk-margin-remove">This site has no html directory to scan.</p>'}async function ze(e,t){if(clearTimeout(Ms),!!e.querySelector("#sec-malware-list"))try{let a=await k.get(`/sites/${t}/malware`),s=e.querySelector("#sec-malware-list");if(!s)return;let n=a.scans.some(i=>i.status===1);s.innerHTML=mi(a),e.querySelector("#sec-malware-scan").disabled=!a.scannable||n,e.querySelector("#sec-malware-retain").textContent=a.retain_days,n&&(Ms=setTimeout(()=>ze(e,t),1e4))}catch(a){u.error("Failed to load malware scans: "+a.message)}}function Ke(e){let t=e.querySelector("#security-panel");if(!t)return;let a=t.dataset.ipBase,s=t.dataset.uaBase,n=t.dataset.geoBase;e.querySelector("#sec-ip-save")?.addEventListener("click",async()=>{let i=e.querySelector("#sec-ip-save"),o=i.innerHTML;i.disabled=!0,i.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await k.put(a,{whitelist:e.querySelector("#sec-ip-whitelist").value,blacklist:e.querySelector("#sec-ip-blacklist").value}),u.success("IP rules saved")}catch(r){u.error(r.message)}finally{i.disabled=!1,i.innerHTML=o}}),e.querySelector("#sec-ua-save")?.addEventListener("click",async()=>{let i=e.querySelector("#sec-ua-save"),o=i.innerHTML;i.disabled=!0,i.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await k.put(s,{whitelist:e.querySelector("#sec-ua-whitelist").value,blacklist:e.querySelector("#sec-ua-blacklist").value}),u.success("UA rules saved")}catch(r){u.error(r.message)}finally{i.disabled=!1,i.innerHTML=o}}),e.querySelector("#sec-geo-save")?.addEventListener("click",async()=>{let i=e.querySelector("#sec-geo-save"),o=i.innerHTML;i.disabled=!0,i.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{let r={whitelist:e.querySelector("#sec-geo-whitelist").value,blacklist:e.querySelector("#sec-geo-blacklist").value},l=await k.put(n,r);l?.status==="confirm"&&(await UIkit.modal.confirm(`${l.reason}. Save anyway?`),l=await k.put(n,{...r,confirm:!0})),u.success("Country rules saved")}catch(r){r instanceof Error&&u.error(r.message)}finally{i.disabled=!1,i.innerHTML=o}}),e.querySelector("#sec-asn-save")?.addEventListener("click",async()=>{let i=e.querySelector("#sec-asn-save"),o=i.innerHTML;i.disabled=!0,i.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{let r=e.querySelector("#security-panel").dataset.asnBase,l={whitelist:e.querySelector("#sec-asn-whitelist").value,blacklist:e.querySelector("#sec-asn-blacklist").value},c=await k.put(r,l);c?.status==="confirm"&&(await UIkit.modal.confirm(`${c.reason}. Save anyway?`),c=await k.put(r,{...l,confirm:!0})),u.success("ASN rules saved")}catch(r){r instanceof Error&&u.error(r.message)}finally{i.disabled=!1,i.innerHTML=o}}),e.querySelector("#sec-asn-lookup")?.addEventListener("click",()=>ki(e)),e.querySelector("#sec-malware-scan")?.addEventListener("click",async()=>{let i=e.querySelector("#sec-malware-scan"),o=i.innerHTML;i.disabled=!0,i.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await k.post(`/sites/${t.dataset.siteId}/malware/scan`),u.success("Malware scan queued"),await ze(e,t.dataset.siteId)}catch(r){u.error(r.message),i.disabled=!1}finally{i.innerHTML=o}}),e.querySelector("#sec-malware-list")?.addEventListener("click",async i=>{let o=i.target.closest(".sec-malware-quarantine");if(!(!o||!await P("Quarantine File","This moves the file out of the site's html directory. If it is legitimately needed, the site may break. Continue?"))){o.disabled=!0,o.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await k.post(`/sites/${t.dataset.siteId}/malware/findings/${o.dataset.id}/quarantine`),u.success("File quarantined")}catch(l){u.error(l.message)}finally{await ze(e,t.dataset.siteId)}}}),e.querySelector("#sec-tp-save")?.addEventListener("click",async()=>{let i=e.querySelector("#sec-tp-save"),o=i.innerHTML;i.disabled=!0,i.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await k.put("/settings/trusted-proxies",{trusted_proxies_custom:e.querySelector("#sec-tp-cidrs").value.trim()}),u.success("Trusted proxy ranges saved")}catch(r){u.error(r.message)}finally{i.disabled=!1,i.innerHTML=o}}),e.querySelector("#sec-bypass-save")?.addEventListener("click",async()=>{let i=e.querySelector("#sec-bypass-save"),o=i.innerHTML;i.disabled=!0,i.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await k.put("/security/bypass",{bypass:e.querySelector("#sec-bypass-cidrs").value.trim()}),u.success("Bypass rules saved")}catch(r){u.error(r.message)}finally{i.disabled=!1,i.innerHTML=o}}),e.querySelector("#sec-tp-import")?.addEventListener("change",async i=>{let o=i.target.files[0];if(!o)return;let r=new FormData;r.append("file",o);try{let l=await fetch("/api/settings/trusted-proxies/import",{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:r}),c=l.status===204?null:await l.json().catch(()=>null);if(!l.ok)throw new Error(c?.error||`HTTP ${l.status}`);await ne(e),u.success("Trusted proxies imported")}catch(l){u.error(l.message)}finally{i.target.value=""}}),e.querySelector("#sec-ip-import")?.addEventListener("change",async i=>{let o=i.target.files[0];if(!o)return;let r=new FormData;r.append("file",o);try{let l=await fetch("/api"+a+"/import",{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:r}),c=l.status===204?null:await l.json().catch(()=>null);if(!l.ok)throw new Error(c?.error||`HTTP ${l.status}`);await ne(e),u.success("IP rules imported")}catch(l){u.error(l.message)}finally{i.target.value=""}}),e.querySelector("#sec-ua-import")?.addEventListener("change",async i=>{let o=i.target.files[0];if(!o)return;let r=new FormData;r.append("file",o);try{let l=await fetch("/api"+s+"/import",{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:r}),c=l.status===204?null:await l.json().catch(()=>null);if(!l.ok)throw new Error(c?.error||`HTTP ${l.status}`);await ne(e),u.success("UA rules imported")}catch(l){u.error(l.message)}finally{i.target.value=""}})}function ki(e){document.getElementById("kp-asn-lookup-modal")?.remove(),document.body.insertAdjacentHTML("beforeend",`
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
        </div>`);let a=UIkit.modal("#kp-asn-lookup-modal");a.show();let s=e.querySelector("#security-panel")?.dataset.siteId,n=s?`/sites/${s}/security/asn/lookup`:"/security/asn/lookup",i=async()=>{let o=document.getElementById("asn-lookup-q").value.trim();if(!o)return;let r=document.getElementById("asn-lookup-result");r.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{let l=await k.get(`${n}?q=${encodeURIComponent(o)}`);if(!l?.asn){r.innerHTML='<p class="kp-muted uk-text-small">No ASN found for <span class="kp-mono"></span>.</p>',r.querySelector(".kp-mono").textContent=l?.ip||o;return}r.innerHTML=`
                <p class="uk-text-small">
                    <span class="kp-mono" id="asn-lookup-ip"></span> \u2192
                    <span class="kp-mono">AS${l.asn}</span>
                    <span id="asn-lookup-org"></span>
                    ${l.country?`<span class="kp-muted">(${l.country})</span>`:""}
                </p>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="asn-lookup-add">
                    <span uk-icon="ban"></span> Add AS${l.asn} to blacklist
                </button>`,r.querySelector("#asn-lookup-ip").textContent=l.ip,r.querySelector("#asn-lookup-org").textContent=l.org||"",r.querySelector("#asn-lookup-add").addEventListener("click",()=>{let c=e.querySelector("#sec-asn-blacklist"),m=`AS${l.asn}`;c.value.split(`
`).some(d=>d.trim().toUpperCase()===m)||(c.value=c.value.trim()?`${c.value.replace(/\s+$/,"")}
${m}`:m),a.hide(),u.success(`${m} added to blacklist \u2014 save to apply`)})}catch(l){r.innerHTML="",u.error(l.message)}};document.getElementById("asn-lookup-go").addEventListener("click",i),document.getElementById("asn-lookup-q").addEventListener("keydown",o=>{o.key==="Enter"&&i()})}async function As(e,t={}){if(!H()){e.innerHTML=D("Access denied");return}e.innerHTML=`
        <div class="kp-view-header">
            <h1 class="kp-view-title kp-cursor" style="font-size:2rem;">Global Security</h1>
        </div>
        <p class="kp-muted uk-text-small uk-margin-bottom">
            Global rules apply to all sites before per-site rules are evaluated.
            Blacklist always wins \u2014 except for IP rules, where a whitelist match
            in either scope allows the request outright.
        </p>
        ${Ee(null)}`,Ke(e),Ve(e,t.tab),ne(e)}function Rs(e,t){return new Promise(a=>{let s=document.createElement("div");s.className="uk-flex-top",s.innerHTML=`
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
            </div>`,s.querySelector(".uk-modal-title").textContent=e,s.querySelector("label span").textContent=t;let n=s.querySelector("input");document.body.append(s);let i=UIkit.modal(s),o=null;s.querySelector("form").addEventListener("submit",r=>{r.preventDefault(),o=n.value,n.value="",i.hide()}),s.addEventListener("hidden",()=>{n.value="",i.$destroy(!0),a(o)},{once:!0}),i.show()})}async function Ds(e,t,a){let s={"X-CSRF-Token":window.KP?.csrf??""};a&&(s["Content-Type"]=a);let n=await fetch(e,{method:"POST",headers:s,body:t});if(!n.ok){let i=await n.json().catch(()=>null);throw new Error(i?.error||`HTTP ${n.status}`)}return n}async function pe(e,t){let a=await Rs("Export Encrypted Settings","Passphrase (at least 12 characters)");if(a===null)return;let s=await Ds(e,JSON.stringify({passphrase:a}),"application/json"),n=URL.createObjectURL(await s.blob()),i=document.createElement("a");i.href=n,i.download=t,i.click(),setTimeout(()=>URL.revokeObjectURL(n),1e3)}async function me(e,t){let a=await Rs("Import Encrypted Settings","Passphrase");if(a===null)return null;let s=new FormData;return s.append("file",t),s.append("passphrase",a),(await Ds(e,s)).json()}function bi(e){switch(e){case"valid":return'<span class="kp-ssl-valid" uk-icon="icon: lock; ratio: 0.85" uk-tooltip="Valid SSL certificate"></span>';case"self-signed":return'<span class="kp-ssl-self-signed" uk-icon="icon: lock; ratio: 0.85" uk-tooltip="Self-signed certificate"></span>';case"expired":return'<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="Expired certificate"></span>';case"mismatch":return'<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="Certificate does not match this domain"></span>';default:return'<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="No SSL certificate"></span>'}}async function Hs(e){let t=document.getElementById("admin-domain-ssl");if(!(!t||!e))try{let a=await k.get(`/ssl-status?domain=${encodeURIComponent(e)}`);t.outerHTML=bi(a.status)}catch{}}var Ns=["general","backups","notifications","malware"];function Je(e){return`
        <div class="uk-flex" style="gap:8px">
            <button type="button" class="uk-button kp-btn-ghost kp-btn-sm kp-settings-export" data-group="${e}" uk-tooltip="Export encrypted settings">
                <span uk-icon="download"></span>
            </button>
            <label class="uk-button kp-btn-ghost kp-btn-sm" style="cursor:pointer" uk-tooltip="Import encrypted settings">
                <span uk-icon="upload"></span>
                <input type="file" class="kp-settings-import" data-group="${e}" accept=".pnm" style="display:none">
            </label>
        </div>`}async function xt(e,t={},a){if(!H()){e.innerHTML=D("Access denied");return}let[s,n,i,o,r]=await Promise.all([k.get("/settings"),k.get("/settings/backup"),k.get("/settings/notifications"),k.get("/settings/resources"),k.get("/settings/malware")]);if(a?.aborted)return;e.innerHTML=`
    <div class="kp-view-header">
        <h1 class="kp-view-title kp-cursor" style="font-size:2rem;">Settings</h1>
    </div>

    <!-- tab pills -->
    <ul class="kp-tab-pills" id="kp-settings-pills">
        <li data-pill="0"><a href="#"><span uk-icon="icon: cog; ratio: 0.85"></span> General</a></li>
        <li data-pill="1"><a href="#"><span uk-icon="icon: cloud-upload; ratio: 0.85"></span> Backups</a></li>
        <li data-pill="2"><a href="#"><span uk-icon="icon: bell; ratio: 0.85"></span> Notifications</a></li>
        <li data-pill="3"><a href="#"><span uk-icon="icon: bolt; ratio: 0.85"></span> Malware</a></li>
    </ul>

    <!-- switcher panels -->
    <ul class="uk-switcher uk-margin-large-bottom" id="kp-settings-switcher">

        <!-- general: panel configuration + host resource watcher -->
        <li>
            <div class="kp-card uk-padding">
                <div class="uk-flex uk-flex-right uk-margin-bottom">
                    ${Je("general")}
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
                                value="${s.admin_domain??""}">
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
                    ${Je("backups")}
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
                    ${Je("notifications")}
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
                    ${Je("malware")}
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
        </li>
    </ul>
    `;let l=e.querySelector("#kp-settings-pills"),c=e.querySelector("#kp-settings-switcher"),m=d=>{UIkit.switcher(c).show(d),l.querySelectorAll(":scope > li").forEach((p,b)=>p.classList.toggle("kp-pill-active",b===d)),history.replaceState(null,"",d===0?"#settings":`#settings/${Ns[d]}`)};l.querySelectorAll(":scope > li > a").forEach(d=>{d.addEventListener("click",p=>{p.preventDefault(),m(parseInt(d.closest("li").dataset.pill,10))})}),m(Math.max(0,Ns.indexOf(t.tab))),s.admin_domain&&Hs(s.admin_domain),e.querySelectorAll(".kp-settings-export").forEach(d=>{d.addEventListener("click",async()=>{let p=d.dataset.group;try{await pe(`/api/settings/export?group=${encodeURIComponent(p)}`,`podnest-settings-${p}.pnm`)}catch(b){u.error(b.message)}})}),e.querySelectorAll(".kp-settings-import").forEach(d=>{d.addEventListener("change",async p=>{let b=p.target.files[0];if(!b)return;let h=p.target.dataset.group;try{if(!await me(`/api/settings/import?group=${encodeURIComponent(h)}`,b))return;u.success("Settings imported"),await xt(e,{tab:h},a)}catch(f){u.error(f.message)}finally{p.target.value=""}})}),document.getElementById("settings-form").addEventListener("submit",async d=>{d.preventDefault();let p=d.target.querySelector('[type="submit"]'),b=p.innerHTML;p.disabled=!0,p.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let h=new FormData(d.target),f={admin_domain:h.get("admin_domain").trim()},v={resource_ram_reserve_gb:h.get("resource_ram_reserve_gb").trim(),resource_poll_interval:h.get("resource_poll_interval").trim(),resource_throttle_pct:h.get("resource_throttle_pct").trim(),shutdown_job_timeout:h.get("shutdown_job_timeout").trim()},y=h.get("resource_webhook_url").trim();h.has("clear_webhook")?v.resource_webhook_url="":y&&(v.resource_webhook_url=y);try{await k.put("/settings",f),await k.put("/settings/resources",v),u.success("Settings saved"),Hs(f.admin_domain)}catch(T){u.error(T.message)}finally{p.disabled=!1,p.innerHTML=b}}),document.getElementById("backup-form").addEventListener("submit",async d=>{d.preventDefault();let p=d.target.querySelector('[type="submit"]'),b=p.innerHTML;p.disabled=!0,p.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let h=new FormData(d.target),f={backup_schedule:h.get("backup_schedule").trim(),backup_retain_days:h.get("backup_retain_days").trim(),s3_endpoint:h.get("s3_endpoint").trim(),s3_bucket:h.get("s3_bucket").trim(),s3_region:h.get("s3_region").trim()},v=h.get("s3_access_key").trim();v&&(f.s3_access_key=v);let y=h.get("s3_secret_key").trim();y&&(f.s3_secret_key=y);try{await k.put("/settings/backup",f),u.success("Backup settings saved")}catch(T){u.error(T.message)}finally{p.disabled=!1,p.innerHTML=b}}),document.getElementById("notifications-form").addEventListener("submit",async d=>{d.preventDefault();let p=d.target.querySelector('[type="submit"]'),b=p.innerHTML;p.disabled=!0,p.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let h=new FormData(d.target),f={smtp_host:h.get("smtp_host").trim(),smtp_port:h.get("smtp_port").trim(),smtp_username:h.get("smtp_username").trim(),smtp_from:h.get("smtp_from").trim(),smtp_tls:h.get("smtp_tls")?"true":"false",aws_region:h.get("aws_region").trim(),aws_sns_sender_id:h.get("aws_sns_sender_id").trim()},v=h.get("smtp_password").trim();v&&(f.smtp_password=v);let y=h.get("aws_access_key").trim();y&&(f.aws_access_key=y);let T=h.get("aws_secret_key").trim();T&&(f.aws_secret_key=T);try{await k.put("/settings/notifications",f),u.success("Notification settings saved")}catch(x){u.error(x.message)}finally{p.disabled=!1,p.innerHTML=b}}),document.getElementById("malware-form").addEventListener("submit",async d=>{d.preventDefault();let p=d.target.querySelector('[type="submit"]'),b=p.innerHTML;p.disabled=!0,p.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let h=new FormData(d.target),f={malware_retain_days:h.get("malware_retain_days").trim(),malware_memory_mb:h.get("malware_memory_mb").trim(),malware_cpus:h.get("malware_cpus").trim()};try{await k.put("/settings/malware",f),u.success("Malware settings saved")}catch(v){u.error(v.message)}finally{p.disabled=!1,p.innerHTML=b}})}async function Us(e){let t=`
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
                                <option value="1" ${e.SiteType===1?"selected":""}>PHP</option>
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
                                <option value="3" ${e.PHPVersion===3?"selected":""}>PHP 8.2</option>
                                <option value="4" ${e.PHPVersion===4?"selected":""}>PHP 8.3</option>
                                <option value="5" ${e.PHPVersion===5?"selected":""}>PHP 8.4</option>
                                <option value="6" ${e.PHPVersion===6?"selected":""}>PHP 8.5</option>
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="es-node-version-wrap">
                            <label class="kp-label">Node.js Version</label>
                            <select class="uk-select kp-select" name="node_version">
                                <option value="2" ${e.RuntimeVersion===2?"selected":""}>Node 22 (LTS)</option>
                                <option value="4" ${e.RuntimeVersion===4?"selected":""}>Node 24</option>
                                <option value="5" ${e.RuntimeVersion===5?"selected":""}>Node 25</option>
                                <option value="6" ${e.RuntimeVersion===6?"selected":""}>Node 26</option>                                
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="es-dotnet-version-wrap">
                            <label class="kp-label">.NET Version</label>
                            <select class="uk-select kp-select" name="dotnet_version">
                                <option value="1" ${e.RuntimeVersion===1?"selected":""}>.NET 8.0 (LTS)</option>
                                <option value="2" ${e.RuntimeVersion===2?"selected":""}>.NET 9.0</option>
                                <option value="3" ${e.RuntimeVersion===3?"selected":""}>.NET 10.0 (LTS)</option>
                            </select>
                        </div>
                        <div class="uk-width-1-2@s uk-hidden" id="es-python-version-wrap">
                            <label class="kp-label">Python Version</label>
                            <select class="uk-select kp-select" name="python_version">
                                <option value="1" ${e.SiteType===7&&e.RuntimeVersion===1?"selected":""}>Python 3.11</option>
                                <option value="2" ${e.SiteType===7&&e.RuntimeVersion===2?"selected":""}>Python 3.12</option>
                                <option value="3" ${e.SiteType===7&&e.RuntimeVersion===3?"selected":""}>Python 3.13</option>
                                <option value="4" ${e.SiteType!==7||e.RuntimeVersion===4?"selected":""}>Python 3.14</option>
                            </select>
                        </div>
                        <div class="uk-width-1-1 uk-hidden" id="es-start-command-wrap">
                            <label class="kp-label">Start Command</label>
                            <input class="uk-input kp-input" name="start_command" type="text" value="${e.StartCommand||""}">
                        </div>
                        <div class="uk-width-1-1 ${e.SiteType!==1?"uk-hidden":""}" id="es-wordpress-wrap">
                            <label><input class="uk-checkbox" type="checkbox" name="install_wordpress" checked> WordPress</label>
                        </div>
                    </div>
                    <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                        <button type="button" class="uk-button kp-btn-ghost uk-modal-close">Cancel</button>
                        <button type="submit" class="uk-button kp-btn-primary">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>`;document.body.insertAdjacentHTML("beforeend",t);let a=UIkit.modal("#kp-edit-site-modal"),s=document.getElementById("es-site-type"),n=document.getElementById("es-php-version-wrap"),i=document.getElementById("es-node-version-wrap"),o=document.getElementById("es-dotnet-version-wrap"),r=document.getElementById("es-python-version-wrap"),l=document.getElementById("es-start-command-wrap"),c=document.getElementById("es-wordpress-wrap");a.show();let m=d=>{n.classList.toggle("uk-hidden",d!==1&&d!==2||d===6),i.classList.toggle("uk-hidden",d!==4),o.classList.toggle("uk-hidden",d!==5),r.classList.toggle("uk-hidden",d!==7),l.classList.toggle("uk-hidden",d!==4&&d!==5&&d!==7),l.querySelector("input").required=d===7,c.classList.toggle("uk-hidden",d!==1)};m(e.SiteType),s.addEventListener("change",()=>m(parseInt(s.value))),document.getElementById("edit-site-form").addEventListener("submit",async d=>{d.preventDefault();let p=d.target.querySelector('[type="submit"]'),b=p.innerHTML;p.disabled=!0,p.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let h=new FormData(d.target),f=parseInt(h.get("site_type")),v=null;f===4&&(v=parseInt(h.get("node_version"))),f===5&&(v=parseInt(h.get("dotnet_version"))),f===7&&(v=parseInt(h.get("python_version")));let y={php_version:parseInt(h.get("php_version"))||3,site_type:f,runtime_version:v,start_command:h.get("start_command")?.trim()||""},T=f===1?h.get("install_wordpress")==="on":!1;try{if(await k.put(`/sites/${e.ID}`,y),a.hide(),document.getElementById("kp-edit-site-modal")?.remove(),f!==6){_("Applying Changes","Saving changes and recreating pod...");try{await k.post(`/sites/${e.ID}/recreate`,{install_wordpress:T,prune:window.KP?.user?.role===99}),E(),u.success("Site updated and pod recreated")}catch(x){E(),u.error("Site saved but pod recreate failed: "+x.message)}}else u.success("Site updated");L.go("site-detail",{id:String(e.ID)})}catch(x){u.error(x.message),p.disabled=!1,p.innerHTML=b}}),document.getElementById("kp-edit-site-modal").addEventListener("hidden",()=>document.getElementById("kp-edit-site-modal")?.remove())}function Ws(e){return`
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

        </div>`}function hi(e){if(!e||e.length===0)return'<p class="kp-muted uk-text-small uk-margin-remove">No snapshots yet.</p>';let t=s=>s===2?'<span class="kp-mono" style="color:var(--kp-cyan)">S3</span>':'<span class="kp-mono" style="color:var(--kp-blue)">Local</span>';return`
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
            <tbody>${e.map(s=>`
        <tr>
            <td class="kp-mono" style="font-size:0.8rem">${g(s.SnapshotID)}</td>
            <td>${s.Label?g(s.Label):"\u2014"}</td>
            <td>${t(s.BackupType)}</td>
            <td>${R(s.SizeBytes)}</td>
            <td>${new Date(s.Created).toLocaleString()}</td>
            <td>
                <div class="uk-flex" style="gap:6px">
                    <button class="uk-button kp-btn-ghost kp-btn-sm backup-download-btn"
                        data-id="${s.ID}" uk-tooltip="Download backup archive">
                        <span uk-icon="download"></span>
                    </button>
                    <button class="uk-button kp-btn-secondary kp-btn-sm backup-restore-btn"
                        data-id="${s.ID}" uk-tooltip="Restore from this snapshot">
                        <span uk-icon="history"></span>
                    </button>
                    <button class="uk-button kp-btn-danger kp-btn-sm backup-delete-btn"
                        data-id="${s.ID}" uk-tooltip="Delete this snapshot">
                        <span uk-icon="trash"></span>
                    </button>
                </div>
            </td>
        </tr>`).join("")}</tbody>
        </table>
        </div>`}function Fs(e,t,a){let s=Date.now()+18e5,n=setInterval(async()=>{try{let i=await k.get(`/sites/${a||t}/backups/restore-status`);(!i?.active||Date.now()>s)&&(clearInterval(n),E(),i?.active?u.error("Import timed out \u2014 check server logs"):i?.error?u.error(`Import failed: ${i.error}`):u.success("Import complete"),await ke(e,t))}catch{Date.now()>s&&(clearInterval(n),E(),u.error("Import status unavailable \u2014 check server logs"))}},3e3)}async function ke(e,t){try{let[a,s]=await Promise.all([k.get(`/sites/${t}/backup-repo`),k.get(`/sites/${t}/backups`)]),n=e.querySelector("#backup-local-enabled"),i=e.querySelector("#backup-s3-enabled");n&&(n.checked=!!a.LocalEnabled),i&&(i.checked=!!a.S3Enabled);let o=e.querySelector("#backup-error-banner");if(o)if(a.last_error){let l=a.last_error_at?` (${new Date(a.last_error_at).toLocaleString()})`:"";o.innerHTML=`
                    <div uk-alert class="uk-alert-warning">
                        <a class="uk-alert-close" uk-close></a>
                        <p><strong>Last scheduled backup failed${l}:</strong> ${g(a.last_error)}</p>
                    </div>`}else o.innerHTML="";let r=e.querySelector("#backup-list-wrap");r&&(r.innerHTML=hi(s))}catch(a){let s=e.querySelector("#backup-list-wrap");s&&(s.innerHTML=`<p class="kp-muted uk-text-small">Failed to load backups: ${g(a.message)}</p>`)}}function js(e,t){e.querySelector("#backup-repo-save")?.addEventListener("click",async()=>{let s={local_enabled:e.querySelector("#backup-local-enabled")?.checked??!1,s3_enabled:e.querySelector("#backup-s3-enabled")?.checked??!1};try{await k.put(`/sites/${t}/backup-repo`,s),u.success("Backup destinations saved")}catch(n){u.error(n.message)}}),e.querySelector("#backup-run-btn")?.addEventListener("click",async()=>{try{await k.post(`/sites/${t}/backups`,{label:"manual"})}catch(i){u.error(i.message);return}_("Backup Running","Snapshotting files and database \u2014 this may take a few minutes.");let s=Date.now()+1800*1e3,n=setInterval(async()=>{try{let i=await k.get(`/sites/${t}/backups/backup-status`);(!i?.active||Date.now()>s)&&(clearInterval(n),E(),await ke(e,t),i?.active?u.error("Backup is taking longer than expected \u2014 check server logs for status"):i?.error?u.error(`Backup failed: ${i.error}`):u.success("Backup complete"))}catch{}},4e3)}),e.querySelector("#backup-list-wrap")?.addEventListener("click",async s=>{let n=s.target.closest(".backup-restore-btn");if(n){let r=n.dataset.id;if(!await P("Restore Site","This will restore the site from the selected snapshot. The site will show a maintenance page during the restore. Continue?"))return;try{await k.post(`/sites/${t}/backups/${r}/restore`)}catch(p){u.error(p.message);return}_("Restore Running","Restoring files and database \u2014 the site will return automatically when complete.");let c=Date.now(),m=Date.now()+900*1e3,d=setInterval(async()=>{try{let p=await k.get(`/sites/${t}/backups/restore-status`);(!p?.active||Date.now()>m)&&(clearInterval(d),E(),p?.active?u.error("Restore timed out"):u.success("Restore complete"),await ke(e,t))}catch{}},3e3);return}let i=s.target.closest(".backup-delete-btn");if(i){let r=i.dataset.id;if(!await P("Delete Snapshot","This will permanently remove the snapshot from all configured repositories. This cannot be undone."))return;_("Deleting Snapshot","Removing snapshot data from repositories \u2014 this may take a moment.");try{await k.delete(`/sites/${t}/backups/${r}`),E(),u.success("Snapshot deleted"),await ke(e,t)}catch(c){E(),u.error(c.message)}}let o=s.target.closest(".backup-download-btn");if(o){let r=o.dataset.id,l=`${Date.now().toString(36)}${Math.random().toString(36).slice(2,10)}`,c=`kp_dl_${l}`;_("Preparing Download","Your backup archive is being generated \u2014 this may take a moment depending on site size. Your download will begin automatically. Do not close this tab."),setTimeout(()=>{let m=document.createElement("a");m.href=`/api/sites/${t}/backups/${r}/download?dl=${l}`,m.style.display="none",document.body.appendChild(m),m.click(),document.body.removeChild(m);let d=Date.now(),p=setInterval(()=>{!document.cookie.split(";").some(h=>h.trim().startsWith(`${c}=`))&&Date.now()-d<18e5||(clearInterval(p),document.cookie=`${c}=; Path=/; Max-Age=0`,E())},500)},300);return}});let a=e.querySelector("#import-backup-modal");a&&(UIkit.util.on(a,"beforeshow",async()=>{let s=a.querySelector("#import-target-site");try{let i=await k.get("/sites"),o=Number(t);s.innerHTML=i.map(r=>`<option value="${r.ID}"${Number(r.ID)===o?" selected":""}>${r.Name}</option>`).join("")}catch{s.innerHTML='<option value="">Failed to load sites</option>'}let n=a.querySelector("#import-sftp-list");try{let i=await k.get(`/sites/${t}/backups/import/files`);!i||i.length===0?n.innerHTML='<p class="kp-muted uk-text-small">No files found.</p>':n.innerHTML=i.map(o=>`
                    <div class="uk-flex uk-flex-middle uk-flex-between uk-margin-small-bottom">
                        <span class="kp-mono uk-text-small">${g(o)}</span>
                        <button class="uk-button kp-btn-primary kp-btn-sm import-sftp-btn" data-file="${g(o)}">
                            Restore
                        </button>
                    </div>`).join("")}catch(i){n.innerHTML=`<p class="kp-muted uk-text-small">Failed to list files: ${g(i.message)}</p>`}}),a.querySelector("#import-upload-btn")?.addEventListener("click",async()=>{let s=a.querySelector("#import-file-input"),n=a.querySelector("#import-target-site")?.value;if(!s?.files?.length){u.error("Select an archive file first");return}let i=s.files[0],o=new FormData;o.append("archive",i),o.append("target_site_id",n),UIkit.modal(a).hide(),_("Importing Backup","Uploading and restoring \u2014 this may take several minutes.");try{await fetch(`/api/sites/${t}/backups/import/upload`,{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:o,credentials:"same-origin"}).then(async r=>{if(!r.ok){let l=await r.json().catch(()=>({}));throw new Error(l.error||`HTTP ${r.status}`)}})}catch(r){E(),u.error(r.message);return}Fs(e,t,n)}),a.querySelector("#import-sftp-list")?.addEventListener("click",async s=>{let n=s.target.closest(".import-sftp-btn");if(!n)return;let i=n.dataset.file,o=a.querySelector("#import-target-site")?.value;UIkit.modal(a).hide(),_("Importing from SFTP","Restoring archive \u2014 this may take several minutes.");try{await k.post(`/sites/${t}/backups/import/sftp`,{filename:i,target_site_id:parseInt(o,10)})}catch(r){E(),u.error(r.message);return}Fs(e,t,o)}))}function St(){return`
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
        </div>`}async function Le(e,t){let a=e.querySelector("#basicauth-panel");if(a?.isConnected)try{let[s,n]=await Promise.all([k.get(`/sites/${t}/basicauth`),k.get(`/sites/${t}/basicauth/users`)]);if(!a.isConnected||!s)return;let i=a.querySelector("#ba-enabled"),o=a.querySelector("#ba-realm");i&&(i.checked=!!s.Enabled),o&&(o.value=s.Realm??"Restricted"),fi(a,n??[])}catch(s){a.isConnected&&u.error("Failed to load basic auth settings: "+s.message)}}function fi(e,t){let a=e.querySelector("#ba-users-list");if(a){if(!t.length){a.innerHTML='<p class="kp-muted uk-text-small">No credentials configured.</p>';return}a.innerHTML=t.map(s=>`
        <div class="uk-flex uk-flex-middle uk-margin-small-bottom ba-user-row" data-uid="${s.id}" style="gap:8px">
            <span class="kp-mono" style="flex:1">${g(s.username)}</span>
            <a href="javascript:void(0);" class="kp-muted ba-delete-btn" uk-icon="trash" uk-tooltip="Remove credential"></a>
        </div>`).join("")}}function $t(e,t){let a=new AbortController,s={signal:a.signal};e.addEventListener("click",async n=>{if(!n.target.closest("#ba-config-save"))return;let i=e.querySelector("#ba-config-save"),o=i.innerHTML;i.disabled=!0,i.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await k.put(`/sites/${t}/basicauth`,{enabled:e.querySelector("#ba-enabled").checked,realm:e.querySelector("#ba-realm").value.trim()||"Restricted"}),u.success("Basic auth settings saved")}catch(r){u.error(r.message)}finally{i.disabled=!1,i.innerHTML=o}},s),e.addEventListener("click",async n=>{if(!n.target.closest("#ba-add-user"))return;let i=e.querySelector("#ba-new-username").value.trim(),o=e.querySelector("#ba-new-password").value;if(!i||!o){u.error("Username and password are required");return}let r=e.querySelector("#ba-add-user"),l=r.innerHTML;r.disabled=!0,r.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await k.put(`/sites/${t}/basicauth/users`,{username:i,password:o}),u.success(`Credential saved for ${i}`),e.querySelector("#ba-new-username").value="",e.querySelector("#ba-new-password").value="",await Le(e,t)}catch(c){u.error(c.message)}finally{r.disabled=!1,r.innerHTML=l}},s),e.addEventListener("click",async n=>{let i=n.target.closest(".ba-delete-btn");if(!i)return;let o=i.closest(".ba-user-row")?.dataset.uid;if(o)try{await k.delete(`/sites/${t}/basicauth/users/${o}`),u.success("Credential removed"),await Le(e,t)}catch(r){u.error(r.message)}},s),e.__basicAuthAbort?.abort(),e.__basicAuthAbort=a}var Te={1:"Nginx",2:"PHP",3:"MariaDB",4:"Redis",5:"Varnish",6:"Proxy Cache"};function Ce(e,t,a){let s=a?Object.entries(a):[];return`
        <div>
            <div class="uk-flex uk-flex-between uk-flex-middle uk-margin-small-bottom">
                <div class="uk-flex uk-flex-middle" style="gap:10px">
                    <h4 class="kp-view-title uk-margin-remove">${Te[t]}</h4>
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
                ${s.map(([n,i])=>be(n,i)).join("")}
            </div>
        </div>`}function zs(e,t){let a=t?.enabled==="true",s=t?Object.entries(t).filter(([n])=>n!=="enabled"):[];return`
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
                    <input type="checkbox" class="uk-checkbox varnish-enabled-toggle" ${a?"checked":""}>
                    <span>Enable Varnish Cache</span>
                    <span class="kp-muted uk-text-small">\u2014 requires pod recreate to take effect</span>
                </label>
            </div>

            <div class="kp-config-grid cfg-rows" data-type="5">
                ${s.map(([n,i])=>be(n,i)).join("")}
            </div>
        </div>`}function Lt(e,t){let a=t?.enabled==="true",s=t?Object.entries(t).filter(([n])=>n!=="enabled"):[];return`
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
                    <input type="checkbox" class="uk-checkbox proxycache-enabled-toggle" ${a?"checked":""}>
                    <span>Enable Proxy Cache</span>
                    <span class="kp-muted uk-text-small">\u2014 ttl_mode is fixed or upstream; memory is capped at 256M</span>
                </label>
            </div>

            <div class="kp-config-grid cfg-rows" data-type="6">
                ${s.map(([n,i])=>be(n,i)).join("")}
            </div>
        </div>`}var Et={5:".varnish-enabled-toggle",6:".proxycache-enabled-toggle"};function Os(e,t,a){e.querySelector(Et[t]).checked=a.enabled==="true",e.querySelectorAll(`.cfg-rows[data-type="${t}"] .cfg-key`).forEach(s=>{s.value==="enabled"&&s.closest(".kp-config-row").remove()})}function be(e="",t=""){return`<div class="kp-config-row">
        <div class="kp-config-key">
            <input class="cfg-key" type="text" value="${e}" placeholder="key">
        </div>
        <div class="kp-config-val">
            <input class="cfg-val" type="text" value="${t}" placeholder="value">
        </div>
        <button class="kp-config-del cfg-del-row" title="Remove">
            <span uk-icon="icon: close; ratio: 0.8"></span>
        </button>
    </div>`}function Tt(e,t,a){e.addEventListener("click",s=>{if(s.target.closest(".cfg-add-row")){let n=s.target.closest(".cfg-add-row");e.querySelector(`.cfg-rows[data-type="${n.dataset.type}"]`).insertAdjacentHTML("beforeend",be())}},{signal:a}),e.addEventListener("click",s=>{s.target.closest(".cfg-del-row")&&s.target.closest(".kp-config-row").remove()},{signal:a}),e.addEventListener("click",async s=>{let n=s.target.closest(".cfg-save");if(!n)return;let{type:i,site:o}=n.dataset,r=e.querySelectorAll(`.cfg-rows[data-type="${i}"] .kp-config-row`),l={};if(r.forEach(c=>{let m=c.querySelector(".cfg-key").value.trim(),d=c.querySelector(".cfg-val").value.trim();m&&(l[m]=d)}),i==="5"){let c=e.querySelector(".varnish-enabled-toggle");l.enabled=c?.checked?"true":"false"}if(i==="6"){let c=e.querySelector(".proxycache-enabled-toggle");l.enabled=c?.checked?"true":"false"}try{await k.put(`/sites/${o}/configs/${i}`,l),u.success(`${Te[i]} config saved`)}catch(c){u.error(c.message)}},{signal:a}),e.addEventListener("click",async s=>{let n=s.target.closest(".cfg-reset");if(!n)return;let{type:i,site:o}=n.dataset;if(await P("Reset Config",`Reset ${Te[i]} config to defaults?`))try{let l=await k.post(`/sites/${o}/configs/${i}/reset`),c=e.querySelector(`.cfg-rows[data-type="${i}"]`);c.innerHTML=Object.entries(l).map(([m,d])=>be(m,d)).join(""),Et[i]&&Os(e,i,l),u.success(`${Te[i]} reset to defaults`)}catch(l){u.error(l.message)}},{signal:a}),e.addEventListener("click",async s=>{let n=s.target.closest(".cfg-export");if(!n)return;let{site:i,type:o}=n.dataset;try{await pe(`/api/sites/${i}/configs/${o}/export`,`${i}-config-${o}.pnm`)}catch(r){u.error(r.message)}},{signal:a}),e.addEventListener("change",async s=>{let n=s.target.closest(".cfg-import-input");if(!n)return;let{type:i,site:o}=n.dataset,r=n.files[0];if(r)try{let l=await me(`/api/sites/${o}/configs/${i}/import`,r);if(!l)return;let c=e.querySelector(`.cfg-rows[data-type="${i}"]`);c.innerHTML=Object.entries(l).map(([m,d])=>be(m,d)).join(""),Et[i]&&Os(e,i,l),u.success(`${Te[i]} config imported`)}catch(l){u.error(l.message)}finally{n.value=""}},{signal:a})}function Ks(e){return`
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

        </div>`}function Js(e){if(!e||e.length===0)return'<p class="kp-muted uk-text-small uk-margin-remove">No cron jobs configured.</p>';let t=s=>s?new Date(s).toLocaleString():"\u2014";return`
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
            <tbody>${e.map(s=>`
        <tr>
            <td class="kp-text">${s.Label||'<span class="kp-muted">\u2014</span>'}</td>
            <td class="kp-mono kp-text-sm">${s.Schedule}</td>
            <td class="kp-muted uk-text-small">${t(s.LastRun)}</td>
            <td>
                ${s.LastError?'<span class="kp-badge kp-badge-error">Error</span>':s.LastRun?'<span class="kp-badge kp-badge-success">OK</span>':'<span class="kp-muted uk-text-small">\u2014</span>'}
                ${s.LastOutput||s.LastError?`<a class="kp-cron-detail-btn cron-detail-btn" data-id="${s.ID}" uk-tooltip="View Run Details">
                            <span uk-icon="icon: info; ratio: 0.75"></span>
                        </a>`:""}
            </td>
            <td>
                <input type="checkbox" class="uk-checkbox cron-toggle"
                    data-id="${s.ID}" ${s.Enabled?"checked":""}>
            </td>
            <td>
                <div class="uk-flex kp-cron-actions">
                    <button class="uk-button kp-btn-ghost kp-btn-sm cron-run-btn"
                        data-id="${s.ID}" uk-tooltip="Run Now">
                        <span uk-icon="play"></span>
                    </button>
                    <button class="uk-button kp-btn-ghost kp-btn-sm cron-edit-btn"
                        data-id="${s.ID}" uk-tooltip="Edit">
                        <span uk-icon="pencil"></span>
                    </button>
                    <button class="uk-button kp-btn-danger kp-btn-sm cron-delete-btn"
                        data-id="${s.ID}" uk-tooltip="Delete">
                        <span uk-icon="trash"></span>
                    </button>
                </div>
            </td>
        </tr>`).join("")}</tbody>
        </table>
        </div>`}async function Ge(e,t){let a=e.querySelector("#cron-list-wrap");if(a)try{let s=await k.get(`/sites/${t}/crons`);a.innerHTML=Js(s)}catch(s){a.innerHTML=`<p class="kp-muted uk-text-small">Failed to load cron jobs: ${g(s.message)}</p>`}}function Gs(e,t){let a=[],s=e.querySelector("#cron-modal"),n=e.querySelector("#cron-modal-title"),i=e.querySelector("#cron-modal-id"),o=e.querySelector("#cron-modal-label"),r=e.querySelector("#cron-modal-command"),l=e.querySelector("#cron-modal-schedule"),c=e.querySelector("#cron-schedule-preview"),m=e.querySelector("#cron-modal-enabled");l?.addEventListener("input",()=>{c.textContent=Vs(l.value.trim())}),e.querySelector("#cron-add-btn")?.addEventListener("click",()=>{n.textContent="Add Cron Job",i.value="",o.value="",r.value="",l.value="",c.textContent="",m.checked=!0,UIkit.modal(s).show()}),e.querySelector("#cron-modal-save")?.addEventListener("click",async()=>{let d=r.value.trim(),p=l.value.trim();if(!d||!p){u.error("Command and schedule are required");return}let b={label:o.value.trim(),command:d,schedule:p,enabled:m.checked},h=i.value;try{h?(await k.put(`/sites/${t}/crons/${h}`,b),u.success("Cron job updated")):(await k.post(`/sites/${t}/crons`,b),u.success("Cron job created")),UIkit.modal(s).hide(),await Ge(e,t),a=await k.get(`/sites/${t}/crons`)}catch(f){u.error(f.message)}}),e.querySelector("#cron-list-wrap")?.addEventListener("click",async d=>{let p=d.target.closest(".cron-detail-btn");if(p){let v=p.dataset.id,y=a.find(x=>String(x.ID)===v);if(!y)return;document.body.insertAdjacentHTML("beforeend",`
                <div id="cron-detail-modal" uk-modal>
                    <div class="uk-modal-dialog kp-modal uk-modal-body uk-width-large">
                        <button class="uk-modal-close-default" type="button" uk-close></button>
                        <h3 class="kp-view-title uk-margin-bottom">Run Details \u2014 ${g(y.Label||String(y.ID))}</h3>
                        <div class="uk-margin-small-bottom">
                            <label class="kp-label">Output</label>
                            <pre class="kp-cron-output">${g(y.LastOutput||"(no output)")}</pre>
                        </div>
                        <div class="uk-margin-small-top">
                            <label class="kp-label">Error</label>
                            <pre class="kp-cron-output kp-cron-output-error">${g(y.LastError||"(no error)")}</pre>
                        </div>
                    </div>
                </div>`);let T=document.getElementById("cron-detail-modal");UIkit.modal(T).show(),T.addEventListener("hidden",()=>T.remove(),{once:!0});return}let b=d.target.closest(".cron-edit-btn");if(b){let v=b.dataset.id,y=a.find(T=>String(T.ID)===v);if(!y)return;n.textContent="Edit Cron Job",i.value=y.ID,o.value=y.Label||"",r.value=y.Command,l.value=y.Schedule,c.textContent=Vs(y.Schedule),m.checked=y.Enabled,UIkit.modal(s).show();return}let h=d.target.closest(".cron-delete-btn");if(h){let v=h.dataset.id;if(!await P("Delete Cron Job","This will permanently remove the cron job. Continue?"))return;try{await k.delete(`/sites/${t}/crons/${v}`),u.success("Cron job deleted"),await Ge(e,t),a=await k.get(`/sites/${t}/crons`)}catch(T){u.error(T.message)}return}let f=d.target.closest(".cron-run-btn");if(f){let v=f.dataset.id;try{await k.post(`/sites/${t}/crons/${v}/run`)}catch(w){u.error(w.message);return}_("Running Cron Job","Executing the job inside the container \u2014 please wait.");let y=null;try{y=(await k.get(`/sites/${t}/crons`)).find($=>String($.ID)===v)?.LastRun??null}catch{}let T=Date.now()+300*1e3,x=setInterval(async()=>{try{let w=await k.get(`/sites/${t}/crons`),$=w.find(C=>String(C.ID)===v);if(!$||$.LastRun!==y||Date.now()>T){clearInterval(x),E(),a=w??[];let C=e.querySelector("#cron-list-wrap");C&&(C.innerHTML=Js(w)),$?.LastError?u.error(`Job failed: ${$.LastError}`):u.success("Cron job complete")}}catch{}},2e3);return}}),e.querySelector("#cron-list-wrap")?.addEventListener("change",async d=>{let p=d.target.closest(".cron-toggle");if(!p)return;let b=p.dataset.id;try{await k.patch(`/sites/${t}/crons/${b}/toggle`,{enabled:p.checked}),u.success(p.checked?"Cron job enabled":"Cron job disabled")}catch(h){u.error(h.message),p.checked=!p.checked}}),k.get(`/sites/${t}/crons`).then(d=>{a=d??[]}).catch(()=>{})}function Vs(e){if(!e)return"";let t=e.trim().split(/\s+/);if(t.length!==5)return"invalid expression";let[a,s,n,i,o]=t;if(e==="* * * * *")return"every minute";if(a!=="*"&&s!=="*"&&n==="*"&&i==="*"&&o==="*")return`daily at ${s.padStart(2,"0")}:${a.padStart(2,"0")}`;if(a!=="*"&&s!=="*"&&n==="*"&&i==="*"&&o!=="*"){let r=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];return`weekly on ${o.split(",").map(c=>r[parseInt(c)]??c).join(", ")} at ${s.padStart(2,"0")}:${a.padStart(2,"0")}`}return a.startsWith("*/")?`every ${a.slice(2)} minutes`:s.startsWith("*/")?`every ${s.slice(2)} hours`:e}function Zs(e,t){return`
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
        </div>`}function ea(e,t){let a=e.querySelector("#dbtools-panel"),s=e.querySelector("#kp-db-pills"),n=e.querySelector("#kp-db-switcher");if(!a||!s||!n)return;let i=a.dataset.siteId,o=[...s.querySelectorAll(":scope > li")],r=(l,c)=>{UIkit.switcher(n).show(l),o.forEach((m,d)=>m.classList.toggle("kp-pill-active",d===l)),c&&history.replaceState(null,"",`#site-detail/${i}/${o[l].dataset.tab}`)};o.forEach((l,c)=>{l.querySelector(":scope > a").addEventListener("click",m=>{m.preventDefault(),r(c,!0)})}),r(Math.max(0,o.findIndex(l=>l.dataset.tab===t)),!1)}function ta(e,t){e.querySelector("#dbtools-dump-btn")?.addEventListener("click",()=>{let a=`${Date.now().toString(36)}${Math.random().toString(36).slice(2,10)}`,s=`kp_dl_${a}`;_("Preparing Download","Your database dump is being generated \u2014 your download will begin automatically. Do not close this tab."),setTimeout(()=>{let n=document.createElement("a");n.href=`/api/sites/${t}/db/dump?dl=${a}`,n.style.display="none",document.body.appendChild(n),n.click(),document.body.removeChild(n);let i=Date.now(),o=setInterval(()=>{!document.cookie.split(";").some(l=>l.trim().startsWith(`${s}=`))&&Date.now()-i<18e5||(clearInterval(o),document.cookie=`${s}=; Path=/; Max-Age=0`,E())},500)},300)}),e.querySelector("#dbtools-upload-btn")?.addEventListener("click",async()=>{let a=e.querySelector("#dbtools-file-input");if(!a?.files?.length){u.error("Select a .sql or .sql.gz file first");return}let s=await Xs(e);if(s===null)return;let n=new FormData;n.append("dump",a.files[0]),n.append("wipe",s?"1":"0"),_("Importing Database","Uploading and importing \u2014 the site is in maintenance mode until this completes.");try{await fetch(`/api/sites/${t}/db/import/upload`,{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:n,credentials:"same-origin"}).then(async i=>{if(!i.ok){let o=await i.json().catch(()=>({}));throw new Error(o.error||`HTTP ${i.status}`)}})}catch(i){E(),u.error(i.message);return}a.value="",Ys(e,t)}),e.querySelector("#dbtools-sftp-list")?.addEventListener("click",async a=>{let s=a.target.closest(".dbtools-sftp-btn");if(!s)return;let n=await Xs(e);if(n!==null){_("Importing Database","Importing from SFTP \u2014 the site is in maintenance mode until this completes.");try{await k.post(`/sites/${t}/db/import/sftp`,{filename:s.dataset.file,wipe:n})}catch(i){E(),u.error(i.message);return}Ys(e,t)}}),e.querySelector("#dbtools-sr-preview")?.addEventListener("click",()=>Qs(e,t,!0)),e.querySelector("#dbtools-sr-run")?.addEventListener("click",()=>Qs(e,t,!1)),e.querySelector("#dbtools-tables-wrap")?.addEventListener("change",a=>{a.target.id==="dbtools-tables-all"&&e.querySelectorAll(".dbtools-table-check").forEach(s=>{s.checked=a.target.checked}),_t(e)}),e.querySelectorAll(".dbtools-maintain-btn").forEach(a=>{a.addEventListener("click",()=>gi(e,t,a.dataset.action))}),e.querySelector("#dbtools-tables-refresh")?.addEventListener("click",()=>Pt(e,t)),Pt(e,t),e.querySelector("#dbtools-sftp-refresh")?.addEventListener("click",()=>Ct(e,t)),Ct(e,t)}async function Xs(e){let t=!!e.querySelector("#dbtools-wipe")?.checked;return await P(t?"Wipe & Import Database":"Import Database",t?"Every table, view and routine in this site's database will be dropped before the import. This cannot be undone.":"The dump will be merged into this site's database, replacing any tables it recreates. This cannot be undone.")?t:null}async function Ct(e,t){let a=e.querySelector("#dbtools-sftp-list");if(a)try{let s=await k.get(`/sites/${t}/db/import/files`);if(!s||s.length===0){a.innerHTML='<p class="kp-muted uk-text-small uk-margin-remove">No files found.</p>';return}a.innerHTML=s.map(n=>`
            <div class="uk-flex uk-flex-middle uk-flex-between uk-margin-small-bottom">
                <span class="kp-mono uk-text-small">${g(n)}</span>
                <button class="uk-button kp-btn-primary kp-btn-sm dbtools-sftp-btn" data-file="${g(n)}">
                    Import
                </button>
            </div>`).join("")}catch(s){a.innerHTML=`<p class="kp-muted uk-text-small">Failed to list files: ${g(s.message)}</p>`}}function Ys(e,t){let a=Date.now()+18e5,s=setInterval(async()=>{try{let n=await k.get(`/sites/${t}/db/import/status`);(!n?.active||Date.now()>a)&&(clearInterval(s),E(),n?.active?u.error("Import timed out \u2014 check server logs"):n?.error?u.error(`Import failed: ${n.error}`):u.success("Import complete"),await Ct(e,t))}catch{Date.now()>a&&(clearInterval(s),E(),u.error("Import status unavailable \u2014 check server logs"))}},3e3)}async function Qs(e,t,a){let s=e.querySelector("#dbtools-sr-search")?.value??"",n=e.querySelector("#dbtools-sr-replace")?.value??"",i=e.querySelector("#dbtools-sr-result");if(!s){u.error("Enter a search term first");return}if(!(!a&&!await P("Run Search & Replace",`Every occurrence of "${s}" in this site's database will be replaced with "${n}". This cannot be undone \u2014 download a dump first if unsure.`))){_(a?"Previewing Search & Replace":"Running Search & Replace","Scanning every table in the site's database \u2014 this may take a while on large sites.");try{let o=await k.post(`/sites/${t}/db/search-replace`,{search:s,replace:n,dry_run:a},18e5);E();let r=o?.count??0,l=a?`${r} replacement${r===1?"":"s"} would be made`:`${r} replacement${r===1?"":"s"} made`;i&&(i.innerHTML=`<p class="kp-text uk-text-small uk-margin-small-top uk-margin-remove-bottom">${g(l)}</p>`),a||u.success(l)}catch(o){E(),u.error(o.message)}}}async function Pt(e,t){let a=e.querySelector("#dbtools-tables-wrap");if(a){try{let s=await k.get(`/sites/${t}/db/tables`);if(!s||s.length===0){a.innerHTML='<p class="kp-muted uk-text-small uk-margin-remove">No tables found.</p>',_t(e);return}let n=s.map(i=>`
            <tr>
                <td><input class="uk-checkbox dbtools-table-check" type="checkbox" value="${g(i.name)}"></td>
                <td class="kp-mono" style="font-size:0.8rem">${g(i.name)}</td>
                <td>${g(i.engine||"\u2014")}</td>
                <td class="uk-visible@s">${Number(i.rows).toLocaleString()}</td>
                <td>${R(i.size)}</td>
            </tr>`).join("");a.innerHTML=`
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
            </div>`}catch(s){a.innerHTML=`<p class="kp-muted uk-text-small">Failed to list tables: ${g(s.message)}</p>`}_t(e)}}function _t(e){let t=[...e.querySelectorAll(".dbtools-table-check")],a=t.filter(n=>n.checked).length,s=e.querySelector("#dbtools-tables-all");s&&(s.checked=a>0&&a===t.length,s.indeterminate=a>0&&a<t.length),e.querySelectorAll(".dbtools-maintain-btn").forEach(n=>{n.disabled=a===0})}async function gi(e,t,a){let s=[...e.querySelectorAll(".dbtools-table-check:checked")].map(r=>r.value);if(s.length===0)return;let n=a==="repair"?"Repair":"Optimize";if(!await P(`${n} Tables`,`${n} ${s.length} table${s.length===1?"":"s"}? Tables may be briefly locked while this runs.`))return;_(`${n} Running`,`Running ${a} on ${s.length} table${s.length===1?"":"s"} \u2014 this may take a while on large tables.`);let o=e.querySelector("#dbtools-maintain-result");try{let r=await k.post(`/sites/${t}/db/tables/maintain`,{action:a,tables:s},18e5);E(),o&&(o.innerHTML=`<pre class="kp-cron-output uk-margin-small-top">${g(r?.output||"(no output)")}</pre>`),u.success(`${n} complete`)}catch(r){E(),u.error(r.message)}await Pt(e,t)}var j="";function oa(e){return`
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
        </div>`}function vi(){let e=j?j.split("/"):[],t="",a=['<a href="#" data-path="">html</a>'];for(let s of e)t=t?t+"/"+s:s,a.push(`<span class="kp-fm-sep">/</span><a href="#" data-path="${g(t)}">${g(s)}</a>`);return a.join("")}function yi(e){let t=new Date(e);return isNaN(t)?"":t.toLocaleString(void 0,{year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})}function sa(e){return e==="d"?"folder":e==="l"?"link":"file-text"}function he(e,t){return e?e+"/"+t:t}var aa=new Set(["php","js","jsx","ts","tsx","css","scss","sass","less","html","htm","xml","json","txt","md","markdown","yml","yaml","ini","conf","cnf","toml","env","sh","bash","sql","log","csv","tsv","svg","htaccess","gitignore","lock","map"]);function wi(e,t){if(t)return!1;let a=e.lastIndexOf(".");return e.startsWith(".")&&a===0?aa.has(e.slice(1).toLowerCase()):a>=0&&aa.has(e.slice(a+1).toLowerCase())}function xi(e){if(!e||!e.length)return ce("folder","This folder is empty");let t=document.getElementById("fm-root").dataset.site;return`
        <table class="uk-table uk-table-divider uk-table-small uk-table-middle kp-fm-table">
            <thead>
                <tr>
                    <th>Name</th><th>Size</th><th>Perms</th><th>Modified</th><th></th>
                </tr>
            </thead>
            <tbody>${e.map(s=>{let n=he(j,s.name),i=s.is_dir,o=wi(s.name,i),r=i?`<a href="#" class="fm-nav" data-path="${g(n)}"><span uk-icon="icon: ${sa(s.type)}; ratio: 0.9"></span> ${g(s.name)}</a>`:`<span><span uk-icon="icon: ${sa(s.type)}; ratio: 0.9"></span> ${g(s.name)}</span>`;return`
            <tr data-path="${g(n)}" data-name="${g(s.name)}" data-dir="${i?1:0}" data-mode="${g(s.mode)}">
                <td class="kp-fm-name">${r}</td>
                <td class="uk-text-nowrap">${R(s.size,i)}</td>
                <td><code class="kp-mono">${g(s.mode)}</code></td>
                <td class="uk-text-nowrap uk-text-small kp-muted">${yi(s.mod_time)}</td>
                <td class="uk-text-right uk-text-nowrap">
                    ${o?`<button class="kp-fm-act fm-edit" data-path="${g(n)}" uk-tooltip="Edit"><span uk-icon="icon: pencil; ratio: 0.85"></span></button>`:""}
                    ${i?"":`<a class="kp-fm-act fm-download" href="/api/sites/${t}/files/download?path=${encodeURIComponent(n)}" uk-tooltip="Download"><span uk-icon="icon: download; ratio: 0.85"></span></a>`}
                    <button class="kp-fm-act fm-chmod" uk-tooltip="Permissions"><span uk-icon="icon: settings; ratio: 0.85"></span></button>
                    <button class="kp-fm-act fm-rename" uk-tooltip="Rename / Move"><span uk-icon="icon: move; ratio: 0.85"></span></button>
                    <button class="kp-fm-act fm-copy" uk-tooltip="Copy"><span uk-icon="icon: copy; ratio: 0.85"></span></button>
                    <button class="kp-fm-act fm-delete" uk-tooltip="Delete"><span uk-icon="icon: trash; ratio: 0.85"></span></button>
                </td>
            </tr>`}).join("")}</tbody>
        </table>`}var qt=new WeakMap;async function F(e,t){let a=e.querySelector("#fm-list"),s=e.querySelector("#fm-breadcrumb");if(!a?.isConnected)return;let n={};qt.set(a,n),a.innerHTML=He(),s&&(s.innerHTML=vi());try{let i=await k.get(`/sites/${t}/files?path=${encodeURIComponent(j)}`);a.isConnected&&qt.get(a)===n&&i&&(a.innerHTML=xi(i))}catch(i){a.isConnected&&qt.get(a)===n&&(a.innerHTML=D("Failed to list files: "+i.message))}}function na(e,t,a){j=a||"",F(e,t)}function Pe(e,t,a=""){return new Promise(s=>{let n="fm-prompt-modal";document.getElementById(n)?.remove();let i=document.createElement("div");i.id=n,i.setAttribute("uk-modal",""),i.innerHTML=`
            <div class="uk-modal-dialog uk-modal-body kp-modal">
                <h3 class="uk-modal-title">${g(e)}</h3>
                <label class="kp-label uk-margin-small-bottom">${g(t)}</label>
                <input class="uk-input kp-input" id="fm-prompt-input" value="${g(a)}" autocomplete="off">
                <div class="uk-flex uk-flex-right uk-margin-top" style="gap:8px">
                    <button class="uk-button kp-btn-ghost uk-modal-close">Cancel</button>
                    <button class="uk-button kp-btn-primary" id="fm-prompt-ok">OK</button>
                </div>
            </div>`,document.body.appendChild(i),window.UIkit&&UIkit.icon(i);let o=UIkit.modal(i),r=i.querySelector("#fm-prompt-input"),l=!1,c=m=>{l||(l=!0,s(m),o.hide())};i.querySelector("#fm-prompt-ok").addEventListener("click",()=>c(r.value.trim()||null)),r.addEventListener("keydown",m=>{m.key==="Enter"&&(m.preventDefault(),c(r.value.trim()||null))}),UIkit.util.on(i,"hidden",()=>{l||(l=!0,s(null)),i.remove()}),o.show(),setTimeout(()=>r.focus(),50)})}async function Si(e,t,a){let s=he(a,t.name),n=await fetch(`/api/sites/${e}/files/upload?path=${encodeURIComponent(s)}`,{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:t}),i=n.status===204?null:await n.json().catch(()=>null);if(!n.ok)throw new Error(i?.error||`HTTP ${n.status}`)}function ra(e,t){j="",e.addEventListener("click",a=>{let s=a.target.closest("#fm-breadcrumb a");if(s){a.preventDefault(),na(e,t,s.dataset.path);return}let n=a.target.closest(".fm-nav");if(n){a.preventDefault(),na(e,t,n.dataset.path);return}let i=a.target.closest(".fm-edit");if(i){a.preventDefault(),Li(e,t,i.dataset.path,i.dataset.path.split("/").pop());return}}),e.querySelector("#fm-new-file")?.addEventListener("click",async()=>{let a=j,s=await Pe("New File","File name");if(!(!s||!e.isConnected))try{await k.post(`/sites/${t}/files/file`,{path:he(a,s)}),F(e,t)}catch(n){u.error(n.message)}}),e.querySelector("#fm-new-dir")?.addEventListener("click",async()=>{let a=j,s=await Pe("New Folder","Folder name");if(!(!s||!e.isConnected))try{await k.post(`/sites/${t}/files/dir`,{path:he(a,s)}),F(e,t)}catch(n){u.error(n.message)}}),e.querySelector("#fm-upload")?.addEventListener("change",async a=>{let s=j,n=[...a.target.files];if(n.length)try{for(let i of n)await Si(t,i,s);u.success(n.length===1?"File uploaded":`${n.length} files uploaded`),F(e,t)}catch(i){u.error(i.message)}finally{a.target.value=""}}),e.querySelector("#fm-refresh")?.addEventListener("click",()=>F(e,t)),e.addEventListener("click",async a=>{let s=a.target.closest("tr[data-path]");if(!s)return;let n=j,i=s.dataset.path,o=s.dataset.name;if(a.target.closest(".fm-chmod")){let r=await Pe("Permissions",`Octal mode for "${o}"`,s.dataset.mode);if(!r||!e.isConnected)return;try{await k.patch(`/sites/${t}/files/chmod`,{path:i,mode:r}),F(e,t)}catch(l){u.error(l.message)}return}if(a.target.closest(".fm-rename")){let r=await Pe("Rename / Move","New path (relative to current folder)",o);if(!r||r===o||!e.isConnected)return;try{await k.post(`/sites/${t}/files/move`,{src:i,dst:he(n,r)}),F(e,t)}catch(l){u.error(l.message)}return}if(a.target.closest(".fm-copy")){let r=await Pe("Copy","Destination name",o+"-copy");if(!r||!e.isConnected)return;try{await k.post(`/sites/${t}/files/copy`,{src:i,dst:he(n,r)}),F(e,t)}catch(l){u.error(l.message)}return}if(a.target.closest(".fm-delete")){if(!await P("Delete",`Delete "${o}"? This cannot be undone.`)||!e.isConnected)return;try{await k.delete(`/sites/${t}/files?path=${encodeURIComponent(i)}`),F(e,t)}catch(l){u.error(l.message)}return}})}var Xe=null;function ia(e){if(document.querySelector(`link[href="${e}"]`))return;let t=document.createElement("link");t.rel="stylesheet",t.href=e,document.head.appendChild(t)}function It(e){return new Promise((t,a)=>{let s=document.querySelector(`script[src="${e}"]`);if(s){if(s.dataset.loaded)return t();s.addEventListener("load",()=>t()),s.addEventListener("error",()=>a(new Error("failed to load "+e)));return}let n=document.createElement("script");n.src=e,n.addEventListener("load",()=>{n.dataset.loaded="1",t()}),n.addEventListener("error",()=>a(new Error("failed to load "+e))),document.head.appendChild(n)})}function $i(){if(Xe)return Xe;let e="/static/vendor/codemirror";return ia(`${e}/lib/codemirror.css`),ia(`${e}/theme/material-darker.css`),Xe=It(`${e}/lib/codemirror.js`).then(()=>Promise.all([It(`${e}/mode/meta.js`),It(`${e}/addon/mode/loadmode.js`)])).then(()=>{window.CodeMirror.modeURL=`${e}/mode/%N/%N.js`}),Xe}function Ei(e){let t=window.CodeMirror.findModeByFileName(e);return t?t.mode:null}async function Li(e,t,a,s){let n;try{n=await k.get(`/sites/${t}/files/content?path=${encodeURIComponent(a)}`)}catch(b){let h=/too large/i.test(b.message)?"File is too large to edit \u2014 download it instead.":/binary/i.test(b.message)?"Binary file \u2014 download it instead of editing.":b.message;u.error(h);return}try{await $i()}catch(b){u.error("Editor failed to load: "+b.message);return}if(!e.isConnected||!n)return;let i="fm-editor-modal";document.getElementById(i)?.remove();let o=document.createElement("div");o.id=i,o.setAttribute("uk-modal",""),o.innerHTML=`
        <div class="uk-modal-dialog kp-modal kp-fm-editor-dialog">
            <div class="uk-flex uk-flex-middle uk-flex-between uk-padding-small">
                <h3 class="uk-modal-title uk-margin-remove"><span uk-icon="file-text"></span> ${g(s)} <span id="fm-ed-dirty" class="kp-muted uk-text-small" hidden>\u2022 unsaved</span></h3>
                <div class="uk-flex" style="gap:8px">
                    <button class="uk-button kp-btn-primary kp-btn-sm" id="fm-ed-save"><span uk-icon="icon: check; ratio: 0.85"></span> Save</button>
                    <button class="uk-button kp-btn-ghost kp-btn-sm uk-modal-close"><span uk-icon="icon: close; ratio: 0.85"></span></button>
                </div>
            </div>
            <div class="kp-fm-editor-body">
                <textarea id="fm-ed-area"></textarea>
            </div>
        </div>`,document.body.appendChild(o),window.UIkit&&UIkit.icon(o);let r=UIkit.modal(o,{bgClose:!1,escClose:!0}),l=o.querySelector("#fm-ed-dirty"),c=null,m=!0,d=b=>{m=!b,l.hidden=!b};UIkit.util.on(o,"shown",()=>{if(c)return;c=window.CodeMirror.fromTextArea(o.querySelector("#fm-ed-area"),{value:n.content,lineNumbers:!0,theme:"material-darker",indentUnit:4,lineWrapping:!1,extraKeys:{"Ctrl-S":p,"Cmd-S":p,"Ctrl-F":"findPersistent","Ctrl-/":"toggleComment"}}),c.setValue(n.content),c.on("change",()=>d(!0));let b=Ei(s);b&&(c.setOption("mode",b),window.CodeMirror.autoLoadMode(c,b)),setTimeout(()=>c.refresh(),30)}),UIkit.util.on(o,"hidden",()=>o.remove());async function p(){if(!c)return;let b=o.querySelector("#fm-ed-save"),h=b.innerHTML;b.disabled=!0,b.innerHTML='<div uk-spinner="ratio: 0.6"></div>';try{await k.put(`/sites/${t}/files/content`,{path:a,content:c.getValue()}),d(!1),u.success("Saved"),F(e,t)}catch(f){u.error(f.message)}finally{b.disabled=!1,b.innerHTML=h}}o.querySelector("#fm-ed-save").addEventListener("click",p),UIkit.util.on(o,"beforehide",b=>{!m&&!window.confirm("Discard unsaved changes?")&&b.preventDefault()}),r.show()}function Bt(e,t){return`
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
        </div>`}function la(e,t,a){let s=null,n=e.querySelector("#log-output"),i=e.querySelector("#log-connect"),o=e.querySelector("#log-disconnect"),r=e.querySelector("#log-clear"),l=e.querySelector("#log-autoscroll"),c=e.querySelector("#log-status");function m(p){for(p.split(`
`).forEach(b=>{if(!b)return;let h=document.createElement("div");h.className=b.match(/WAF BLOCK/i)?"kp-log-line-err":b.match(/WAF DETECT/i)?"kp-log-line-warn":b.match(/error|crit|emerg/i)?"kp-log-line-err":b.match(/warn/i)?"kp-log-line-warn":b.match(/info|notice/i)?"kp-log-line-info":"",h.textContent=b,n.appendChild(h)});n.childElementCount>2e3;)n.removeChild(n.firstChild);l.checked&&(n.scrollTop=n.scrollHeight)}function d(){let p=s;s=null,p&&p.readyState<WebSocket.CLOSING&&p.close(),i.disabled=!1,o.disabled=!0,c&&(c.textContent="Disconnected")}i.addEventListener("click",()=>{d();let p=e.querySelector("#log-container").value,b=e.querySelector("#log-tail").value,h=location.protocol==="https:"?"wss":"ws",f=p==="waf"?`${h}://${location.host}/api/sites/${t}/logs/waf?tail=${b}`:p==="proxy"?`${h}://${location.host}/api/sites/${t}/logs/proxy?tail=${b}`:p==="access"?`${h}://${location.host}/api/sites/${t}/logs/proxy?tail=${b}`:`${h}://${location.host}/api/sites/${t}/logs?container=${p}&tail=${b}`,v=new WebSocket(f);s=v,v.onopen=()=>{s===v&&(i.disabled=!0,o.disabled=!1,c&&(c.textContent=`Connected \u2014 ${p}`))},v.onmessage=y=>{s===v&&m(y.data)},v.onclose=()=>{s===v&&d()}}),o.addEventListener("click",d),r.addEventListener("click",()=>{n.innerHTML=""}),e.querySelector("#log-container").addEventListener("change",()=>{s&&s.readyState===WebSocket.OPEN&&(d(),i.click())}),a.addEventListener("abort",d,{once:!0})}var Ti=50;function ca(e){let t=[e.fname,e.lname].filter(Boolean).join(" ");return t?`${e.uname} (${t})`:e.uname}function Mt(){return`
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
        </div>`}async function At(e,t){let a=e.querySelector("#managers-panel");if(a)try{let[s,n]=await Promise.all([k.get(`/sites/${t}/managers`),k.get("/users")]),i=Array.isArray(n)?n:[],o=i.find(l=>l.id===s.owner_id);a.querySelector("#mgr-owner").textContent=o?ca(o):`User ${s.owner_id}`;let r=new Set(s.uids??[]);a.querySelector("#mgr-select").innerHTML=i.filter(l=>l.role===Ti&&!l.blocked&&l.id!==s.owner_id).map(l=>`<option value="${l.id}" ${r.has(l.id)?"selected":""}>${g(ca(l))}</option>`).join("")}catch(s){u.error("Failed to load site managers: "+s.message)}}function Rt(e,t){e.querySelector("#mgr-save")?.addEventListener("click",async()=>{let a=[...e.querySelectorAll("#mgr-select option:checked")].map(s=>parseInt(s.value,10));try{await k.put(`/sites/${t}/managers`,{uids:a}),u.success("Site managers saved")}catch(s){u.error(s.message)}})}function Ci(e){switch(e){case"valid":return'<span class="kp-ssl-valid" uk-icon="icon: lock; ratio: 0.85" uk-tooltip="Valid SSL certificate"></span>';case"self-signed":return'<span class="kp-ssl-self-signed" uk-icon="icon: lock; ratio: 0.85" uk-tooltip="Self-signed certificate"></span>';case"expired":return'<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="Expired certificate"></span>';case"mismatch":return'<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="Certificate does not match this domain"></span>';default:return'<span class="kp-ssl-none" uk-icon="icon: warning; ratio: 0.85" uk-tooltip="No SSL certificate"></span>'}}async function da(e,t){try{let a=await k.get(`/ssl-status?domain=${encodeURIComponent(e)}`),s=document.getElementById(`ssl-icon-${t}`);if(s&&(s.outerHTML=Ci(a.status)),a.status==="none"){let n=document.getElementById(`domain-link-${t}`);n&&(n.href=`http://${e}`)}}catch{}}function ua(e){e.forEach(t=>da(t.Domain,t.ID))}function pa(e,t,a,s=0,n=null,i=[]){let o=e.SiteType!==3&&e.PMAPort>0;return`
        <div class="uk-grid-medium" uk-grid>
            <div class="uk-width-1-2@m">
                <div class="kp-card uk-padding-small">
                    <h3 class="kp-view-title uk-margin-bottom">Site Info</h3>
                    <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
                        <tbody>
                            <tr><td class="kp-muted">Name</td><td>${e.Name}</td></tr>
                            ${n?`<tr><td class="kp-muted">Parent</td><td><a href="javascript:void(0)" data-action="manage" data-id="${s}" style="color:var(--kp-cyan)">${n}</a></td></tr>`:""}
                            <tr><td class="kp-muted">Internal Port</td><td>:${e.Port}</td></tr>
                            <tr><td class="kp-muted">Type</td><td>${V(e.SiteType)}</td></tr>
                            <tr><td class="kp-muted">Version</td><td>${te(e)}</td></tr>
                            <tr><td class="kp-muted">Status</td><td>${ee(e.SiteStatus)}</td></tr>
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
                        ${t.length?t.map(ma).join(""):'<p class="kp-muted uk-text-small">No domains configured</p>'}
                    </div>
                    <div id="domain-add-form" class="uk-hidden uk-margin-small-top">
                        <div class="uk-flex kp-domain-add-wrap">
                            <input class="uk-input kp-input kp-input-sm" id="domain-add-input" type="text" placeholder="example.com">
                            <button class="uk-button kp-btn-primary kp-btn-sm" id="domain-save-btn">Add</button>
                            <button class="uk-button kp-btn-ghost kp-btn-sm" id="domain-cancel-btn">Cancel</button>
                        </div>
                    </div>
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
                                    <span id="sftp-user-val" class="kp-mono">${a?.Username??e.Name}</span>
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
        </div>`}function ma(e){return`<div class="uk-flex uk-flex-between uk-flex-middle kp-config-row" data-domain-id="${e.ID}">
        <div class="uk-flex uk-flex-middle kp-domain-row-inner">
            <span id="ssl-icon-${e.ID}" class="kp-ssl-pending" uk-icon="icon: more; ratio: 0.85"></span>
            <a id="domain-link-${e.ID}" class="uk-text-small kp-mono" href="https://${e.Domain}" target="_blank" rel="noopener noreferrer" style="color:var(--kp-cyan)">${e.Domain}</a>
        </div>
        <button class="kp-config-del" data-action="delete-domain" data-did="${e.ID}" title="Remove">
            <span uk-icon="icon: close; ratio: 0.8"></span>
        </button>
    </div>`}function ka(e,t){e.querySelector("#domain-add-btn")?.addEventListener("click",()=>{e.querySelector("#domain-add-form").classList.remove("uk-hidden")}),e.querySelector("#domain-cancel-btn")?.addEventListener("click",()=>{e.querySelector("#domain-add-form").classList.add("uk-hidden")}),e.querySelector("#domain-save-btn")?.addEventListener("click",async()=>{let a=e.querySelector("#domain-add-input").value.trim();if(a)try{let s=await k.post(`/sites/${t}/domains`,{domain:a});e.querySelector("#domain-list").insertAdjacentHTML("beforeend",ma(s)),da(s.Domain,s.ID),e.querySelector("#domain-add-form").classList.add("uk-hidden"),e.querySelector("#domain-add-input").value="",u.success("Domain added")}catch(s){u.error(s.message)}}),e.querySelector("#domain-list")?.addEventListener("click",async a=>{let s=a.target.closest('[data-action="delete-domain"]');if(!(!s||!await P("Remove Domain","Remove this domain from the site?")))try{await k.delete(`/sites/${t}/domains/${s.dataset.did}`),s.closest("[data-domain-id]").remove(),u.success("Domain removed")}catch(i){u.error(i.message)}})}function ba(e,t,a=null,s=[]){e.querySelector("#sftp-regen-btn")?.addEventListener("click",async()=>{let o=e.querySelector("#sftp-regen-btn"),r=o.innerHTML;o.disabled=!0,o.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{let l=await k.post(`/sites/${t}/sftp-regen`),c=e.querySelector("#sftp-pass-display");if(c&&l?.password){c.textContent=l.password,c.dataset.revealed="1";let m=e.querySelector("#sftp-reveal-btn");m&&(m.innerHTML='<span uk-icon="icon: eye-slash; ratio: 0.75"></span>')}u.success("SFTP password regenerated"),L.go("site-detail",{id:String(t)})}catch(l){u.error(l.message),o.disabled=!1,o.innerHTML=r}});let n=async()=>(await k.get(`/sites/${t}/sftp-password`))?.password??"",i=(o,r)=>{if(navigator.clipboard)navigator.clipboard.writeText(o).then(()=>u.success(`${r} copied to clipboard`)).catch(()=>u.error(`Failed to copy ${r.toLowerCase()}`));else{let l=document.createElement("textarea");l.value=o,l.style.cssText="position:fixed;opacity:0",document.body.appendChild(l),l.select(),document.execCommand("copy"),document.body.removeChild(l),u.success(`${r} copied to clipboard`)}};e.querySelector("#sftp-reveal-btn")?.addEventListener("click",async()=>{let o=e.querySelector("#sftp-pass-display"),r=e.querySelector("#sftp-reveal-btn");if(!o)return;if(o.dataset.revealed==="1"){o.textContent="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022",o.dataset.revealed="0",r.innerHTML='<span uk-icon="icon: eye; ratio: 0.75"></span>';return}let l=r.innerHTML;r.disabled=!0,r.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{o.textContent=await n(),o.dataset.revealed="1",r.innerHTML='<span uk-icon="icon: eye-slash; ratio: 0.75"></span>'}catch(c){u.error(c.message),r.innerHTML=l}finally{r.disabled=!1}}),e.querySelector("#sftp-copy-btn")?.addEventListener("click",async()=>{let o=e.querySelector("#sftp-copy-btn"),r=o.innerHTML;o.disabled=!0,o.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{let l=await n();l&&i(l,"Password")}catch(l){u.error(l.message)}finally{o.disabled=!1,o.innerHTML=r}}),e.querySelector("#sftp-user-copy-btn")?.addEventListener("click",()=>{let o=e.querySelector("#sftp-user-val")?.textContent.trim();o&&i(o,"Username")}),e.querySelector("#sftp-host-copy-btn")?.addEventListener("click",()=>{let o=e.querySelector("#sftp-host-val")?.textContent.trim();o&&i(o,"Host")}),e.querySelector("#sftp-ip-copy-btn")?.addEventListener("click",()=>{let r=e.querySelector("#sftp-ip-copy-btn")?.dataset.ip;r&&i(r,"IP")}),(async()=>{let o=e.querySelector("#sftp-ip-col"),r=e.querySelector("#sftp-ip-val"),l=e.querySelector("#sftp-ip-copy-btn");if(!(!o||!r||!l))try{let c=await k.get(`/sites/${t}/security/asn/lookup?q=${encodeURIComponent(location.hostname)}`);if(!c?.ip)return;r.textContent=c.ip,l.dataset.ip=c.ip,o.classList.remove("uk-hidden")}catch{}})(),e.querySelector("#pma-open-btn")?.addEventListener("click",async()=>{let o=e.querySelector("#pma-open-btn"),r=o.innerHTML;o.disabled=!0,o.innerHTML='<div uk-spinner="ratio: 0.5"></div> Opening...';try{let l=await k.post(`/sites/${t}/pma-token`);window.open(l.url,"_blank")}catch(l){u.error(l.message)}finally{o.disabled=!1,o.innerHTML=r}}),e.querySelector("#sync-push-btn")?.addEventListener("click",async()=>{let o=await fs(a,s,a.SiteType!==3&&a.PMAPort>0);if(!o)return;let r=s.find(m=>m.ID===o.target_id)?.Name??"target";try{await k.post(`/sites/${t}/push`,o)}catch(m){u.error(m.message);return}_("Push Running",`Backing up ${r}, then pushing ${a.Name} onto it.`);let l=Date.now()+1800*1e3,c=setInterval(async()=>{try{let m=await k.get(`/sites/${t}/push-status`);(!m?.active||Date.now()>l)&&(clearInterval(c),E(),m?.active?u.error("Push is taking longer than expected \u2014 check server logs for status"):m?.error?u.error(`Push failed: ${m.error}`):u.success(`Push to ${r} complete`))}catch{}},4e3)})}function ha(){return`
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
        </div>`}function fa(e="",t="",a=301){return`
        <div class="redirect-row uk-flex uk-flex-middle uk-margin-small-bottom" style="gap:8px">
            <input class="uk-input kp-input redirect-source" type="text" placeholder="/old-path" value="${e}" style="flex:1">
            <input class="uk-input kp-input redirect-target" type="text" placeholder="https://example.com/new-path" value="${t}" style="flex:2">
            <select class="uk-select kp-select redirect-code" style="width:90px">
                <option value="301" ${a===301?"selected":""}>301</option>
                <option value="302" ${a===302?"selected":""}>302</option>
                <option value="307" ${a===307?"selected":""}>307</option>
                <option value="308" ${a===308?"selected":""}>308</option>
            </select>
            <a href="javascript:void(0);" class="kp-muted redirect-remove-btn" uk-icon="trash"></a>
        </div>`}async function ga(e){let t=document.getElementById("redirects-list");if(!t)return;t.innerHTML="";let a=await k.get(`/sites/${e}/redirects`);t.innerHTML=a.map(s=>fa(s.Source,s.Target,s.Code)).join("")}function va(e,t){let a=new AbortController,s={signal:a.signal};e.addEventListener("click",n=>{n.target.closest("#redirect-add-btn")&&document.getElementById("redirects-list").insertAdjacentHTML("beforeend",fa()),n.target.closest(".redirect-remove-btn")&&n.target.closest(".redirect-row").remove()},s),e.addEventListener("click",async n=>{if(!n.target.closest("#redirect-save-btn"))return;let i=[...document.querySelectorAll(".redirect-row")].map(o=>({Source:o.querySelector(".redirect-source").value.trim(),Target:o.querySelector(".redirect-target").value.trim(),Code:parseInt(o.querySelector(".redirect-code").value,10)}));try{await k.put(`/sites/${t}/redirects`,i),u.success("Redirects saved")}catch(o){u.error(o.message||"Failed to save redirects")}},s),e.__redirectsAbort?.abort(),e.__redirectsAbort=a}function ya(e){return`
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
        </div>`}function wa(e,t,a){let s=`/sites/${a}/smtp`,n=e.querySelector("#site-smtp-actions"),i=e.querySelector("#site-smtp-status"),o=e.querySelector("#site-smtp-retry"),r=e.querySelector("#site-smtp-settings"),l=e.querySelector("#site-smtp-credentials"),c=e.querySelector("#site-smtp-password"),m=e.querySelector("#site-smtp-password-state"),d=e.querySelector("#site-smtp-remove"),p=e.querySelector("#site-smtp-test"),b=e.querySelector("#site-smtp-recipient"),h=p.querySelector('button[type="submit"]'),f=!1,v=!1,y=!1,T=!1,x=()=>{m.textContent=T?"Password configured":"No password configured",d.disabled=!T,h.disabled=!y||!T};e.querySelector("#site-smtp-export").addEventListener("click",async()=>{try{await pe(`/api${s}/export`,`site-${a}-smtp.pnm`)}catch(S){u.error(S.message)}});let w=e.querySelector("#site-smtp-import");w.addEventListener("change",async()=>{let S=w.files[0];if(S)try{if(!await me(`/api${s}/import`,S))return;f=!1,await $(),u.success("SMTP settings imported")}catch(M){u.error(M.message)}finally{w.value=""}});let $=async()=>{if(!(f||v)){v=!0,o.hidden=!0,i.textContent="Loading SMTP settings\u2026";try{let S=await k.get(s);if(!S)return;y=S.enabled==="true",T=S.password_set==="true",r.elements.enabled.checked=y,r.elements.host.value=S.host??"",r.elements.port.value=S.port??"587",r.elements.encryption.value=S.encryption??"starttls",r.elements.username.value=S.username??"",r.elements.from_email.value=S.from_email??"",r.elements.from_name.value=S.from_name??"",x(),f=!0,n.disabled=!1,i.textContent=""}catch(S){i.textContent=S.message,o.hidden=!1}finally{v=!1}}},C=async S=>{if(!(v||!f)){v=!0,n.disabled=!0;try{await S()}catch(M){e.isConnected&&u.error(M.message)}finally{v=!1,n.disabled=!1,x()}}};t.addEventListener("click",$),o.addEventListener("click",$),r.addEventListener("submit",S=>{S.preventDefault(),C(async()=>{let M=r.elements,O=M.enabled.checked;if(O&&!T){u.error("Save the SMTP password before enabling outbound SMTP.");return}await k.put(s,{enabled:String(O),host:M.host.value.trim(),port:M.port.value,encryption:M.encryption.value,username:M.username.value.trim(),from_email:M.from_email.value.trim(),from_name:M.from_name.value.trim()},105e3)&&(y=O,e.isConnected&&u.success("SMTP settings saved"))})}),l.addEventListener("submit",S=>{S.preventDefault(),C(async()=>{let M=k.put(`${s}/password`,{password:c.value},105e3);c.value="";let O=await M;O&&(T=O.password_set==="true",e.isConnected&&u.success("SMTP password saved"))})}),d.addEventListener("click",()=>{C(async()=>{!await P("Remove SMTP Password","Removing the password disables outbound SMTP for this site.")||!await k._req("DELETE",`${s}/password`,void 0,105e3)||(c.value="",T=!1,y=!1,r.elements.enabled.checked=!1,e.isConnected&&u.success("SMTP password removed"))})}),p.addEventListener("submit",S=>{S.preventDefault(),C(async()=>{await k.post(`${s}/test`,{recipient:b.value.trim()})&&e.isConnected&&u.success("SMTP server accepted the test email")})})}var ge=[{id:"ab-threshold",key:"threshold",api:"Threshold",mult:1,label:"Error Responses",help:"4xx/5xx responses within the window that trigger the 429."},{id:"ab-window",key:"window_secs",api:"WindowSecs",mult:1,label:"Window (seconds)",help:"Span the error responses are counted over."},{id:"ab-cooldown",key:"cooldown_secs",api:"CooldownSecs",mult:60,label:"429 Cooldown (minutes)",help:"Hitting the limit again during the cooldown converts it to a ban."},{id:"ab-ban",key:"ban_secs",api:"BanSecs",mult:60,label:"Ban Length (minutes)",help:"How long a ban lasts."},{id:"ab-strikes",key:"perm_strikes",api:"PermStrikes",mult:1,label:"Bans Before Permanent",help:"Bans within the strike window that make the ban permanent."},{id:"ab-strike-win",key:"perm_window_secs",api:"PermWindowSecs",mult:3600,label:"Strike Window (hours)",help:"Span the bans are counted over."}],Ht={id:"ab-escalate",key:"escalate_sites",api:"EscalateSites",mult:1,label:"Sites Before Global Ban",help:"An IP banned on this many sites is banned on all of them."},Nt=[{id:"ab-unknown-threshold",key:"unknown_threshold",api:"UnknownThreshold",mult:1,label:"Unknown-Domain Hits",help:"Requests for unregistered domains within the window that trigger the 429."},{id:"ab-unknown-window",key:"unknown_window_secs",api:"UnknownWindowSecs",mult:1,label:"Unknown-Domain Window (seconds)",help:"Span the unregistered-domain requests are counted over."}],fe=e=>e?`/sites/${e}/security/autoban`:"/security/autoban";function Ye(e=null){let t=e?ge:[...ge,Ht,...Nt];return`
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
                                ${t.map(a=>`
                                <div>
                                    <label class="kp-label" for="${a.id}">${a.label}</label>
                                    <input class="uk-input kp-input" id="${a.id}" type="number" min="1" step="1">
                                    <p class="kp-muted uk-text-small uk-margin-small-top">${a.help}</p>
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
        </div>`}function Pi(e){if(!e.length)return'<p class="kp-muted uk-text-small uk-margin-remove">No IPs are currently banned.</p>';let t=H();return`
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
            <tbody>${e.map(s=>{let n=!s.Expires;return`
        <tr>
            <td class="kp-mono">${g(s.IP)}</td>
            <td>${s.Hits}</td>
            <td>${s.Strikes}</td>
            <td>${new Date(s.Created).toLocaleString()}</td>
            <td>${n?'<span class="kp-muted">Permanent</span>':new Date(s.Expires).toLocaleString()}</td>
            <td>
                <div class="uk-flex uk-flex-right" style="gap:4px">
                    ${n?"":`
                    <button class="uk-button kp-btn-ghost kp-btn-sm" data-ab-action="permanent" data-id="${s.ID}" uk-tooltip="Ban permanently">
                        <span uk-icon="lock"></span>
                    </button>`}
                    ${t?`
                    <button class="uk-button kp-btn-ghost kp-btn-sm" data-ab-action="allow" data-id="${s.ID}" uk-tooltip="Allow \u2014 add to Security Bypass">
                        <span uk-icon="check"></span>
                    </button>`:""}
                    <button class="uk-button kp-btn-danger kp-btn-sm" data-ab-action="remove" data-id="${s.ID}" uk-tooltip="Remove the ban">
                        <span uk-icon="trash"></span>
                    </button>
                </div>
            </td>
        </tr>`}).join("")}</tbody>
        </table>
        </div>`}async function Dt(e,t){let a=e.querySelector("#ab-list");try{let s=await k.get(fe(t));a.innerHTML=Pi(s??[])}catch(s){a.innerHTML=`<p class="kp-muted uk-text-small uk-margin-remove">Failed to load bans: ${g(s.message)}</p>`}}async function _i(e,t){try{let a=await k.get(`${fe(t)}/settings`),s=t?a.global:a,n=t?a.override:a;(t?ge:[...ge,Ht,...Nt]).forEach(r=>{let l=e.querySelector(`#${r.id}`);l&&(l.placeholder=String(s[r.api]/r.mult),l.value=n[r.api]==null?"":String(n[r.api]/r.mult))});let o=e.querySelector("#ab-enabled");o&&(o.checked=!!a.override?.Enabled)}catch(a){u.error("Failed to load auto-ban settings: "+a.message)}}async function qi(e,t){let a=t?ge:[...ge,Ht,...Nt],s={};for(let n of a){let i=e.querySelector(`#${n.id}`).value.trim();if(i===""){if(!t)throw new Error(`${n.label} is required`);s[n.key]=null;continue}let o=Number(i);if(!Number.isInteger(o)||o<1)throw new Error(`${n.label} must be a whole number above 0`);s[n.key]=o*n.mult}t&&(s.enabled=e.querySelector("#ab-enabled").checked),await k.put(`${fe(t)}/settings`,s)}function Qe(e,t=null){let a=e.querySelector("#autoban-panel");a&&(a.querySelector("#ab-save")?.addEventListener("click",async s=>{let n=s.currentTarget,i=n.innerHTML;n.disabled=!0,n.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await qi(a,t),u.success("Auto-ban settings saved")}catch(o){u.error(o.message)}finally{n.disabled=!1,n.innerHTML=i}}),a.querySelector("#ab-refresh")?.addEventListener("click",()=>Dt(a,t)),a.querySelector("#ab-list")?.addEventListener("click",async s=>{let n=s.target.closest("[data-ab-action]");if(!n)return;let i=n.dataset.id,o=n.dataset.abAction,r=n.closest("tr")?.querySelector("td")?.textContent??"this IP";try{if(o==="permanent"){if(!await P("Ban Permanently",`Ban ${r} permanently? It stays banned until removed.`))return;await k.post(`${fe(t)}/${i}/permanent`),u.success(`${r} banned permanently`)}else if(o==="allow"){if(!await P("Allow IP",`Add ${r} to Security Bypass? It will skip every security check, including the WAF, on all sites.`))return;await k.post(`${fe(t)}/${i}/allow`),u.success(`${r} added to Security Bypass`)}else if(o==="remove"){if(!await P("Remove Ban",`Remove the ban on ${r}? Its strike history is cleared too.`))return;await k.delete(`${fe(t)}/${i}`),u.success(`Ban on ${r} removed`)}await Dt(a,t)}catch(l){u.error(l.message)}}),_i(a,t),Dt(a,t))}function Ii(e){return`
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
            <li>${Ye(e)}</li>

        </ul>`}function Ut(e,t,a=null){let s=e.querySelector("#kp-waf-pills"),n=e.querySelector("#kp-waf-switcher");if(!s||!n)return;let i=[...s.querySelectorAll(":scope > li")],o=(r,l)=>{if(UIkit.switcher(n).show(r),i.forEach((m,d)=>m.classList.toggle("kp-pill-active",d===r)),!l)return;let c=i[r].dataset.tab;history.replaceState(null,"",a?`#site-detail/${a}/${c}`:r===0?"#waf":`#waf/${c}`)};i.forEach((r,l)=>{r.querySelector(":scope > a").addEventListener("click",c=>{c.preventDefault(),o(l,!0)})}),o(Math.max(0,i.findIndex(r=>r.dataset.tab===t)),!1)}async function Ft(e,t,a){let s=document.getElementById("waf-tab-panel");if(!s||a.aborted)return;s.innerHTML=Ii(e),Ut(s,t,e),Qe(s,e);let n=s.querySelector("#waf-export-btn");n&&(n.href=`/api/sites/${e}/waf/export`);try{let i=await k.get(`/sites/${e}/waf`);if(a.aborted||!i)return;let o=s.querySelector("#waf-override"),r=s.querySelector("#waf-site-exclusions");o&&(o.value=String(i.Override??0)),r&&(r.value=i.Exclusions??"");let l=s.querySelector("#waf-plugins-list");if(l){let[c,m]=await Promise.all([k.get(`/sites/${e}/waf/available-plugins`),k.get("/settings/waf/plugins"),k.get(`/sites/${e}/waf/plugins`)]);if(a.aborted||!l.isConnected)return;let d=new Set(m??[]);!c||c.length===0?l.innerHTML='<span class="kp-muted uk-text-small">No plugins found in local CRS install.</span>':window.matchMedia("(max-width: 959px)").matches?l.innerHTML=`
                    <select multiple class="uk-select kp-select waf-plugin-select" size="${Math.min(c.length,8)}">
                        ${c.map(p=>`
                        <option value="${p}" ${d.has(p)?"selected":""}>${p}</option>
                        `).join("")}
                    </select>`:(l.innerHTML=`
                    <div class="waf-plugin-pills">
                        ${c.map(p=>`
                        <span class="waf-plugin-pill ${d.has(p)?"active":""}"
                            data-plugin="${p}">${p}</span>
                        `).join("")}
                    </div>`,l.querySelectorAll(".waf-plugin-pill").forEach(p=>{p.addEventListener("click",()=>p.classList.toggle("active"))}))}}catch(i){a.aborted||u.error("Failed to load WAF settings: "+i.message)}}function xa(e,t,a){e.addEventListener("submit",async s=>{if(s.target.id!=="waf-override-form")return;s.preventDefault();let n=s.target.querySelector('[type="submit"]'),i=n.innerHTML;n.disabled=!0,n.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let o=new FormData(s.target),r={override:parseInt(o.get("override"),10),exclusions:o.get("exclusions").trim()},l=s.target.querySelector(".waf-plugin-select"),c=l?[...l.selectedOptions].map(m=>m.value):[...s.target.querySelectorAll(".waf-plugin-pill.active")].map(m=>m.dataset.plugin);try{await k.put(`/sites/${t}/waf`,r),await k.put(`/sites/${t}/waf/plugins`,c),u.success("WAF override saved \u2014 engine recompiling in background")}catch(m){u.error(m.message)}finally{n.disabled=!1,n.innerHTML=i}},{signal:a}),e.addEventListener("change",async s=>{if(s.target.id!=="waf-import")return;let n=s.target.files[0];if(!n)return;let i=new FormData;i.append("file",n);try{let o=await fetch(`/api/sites/${t}/waf/import`,{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:i}),r=o.status===204?null:await o.json().catch(()=>null);if(!o.ok)throw new Error(r?.error||`HTTP ${o.status}`);await Ft(t,void 0,a),u.success("WAF settings imported")}catch(o){u.error(o.message)}finally{s.target.value=""}},{signal:a})}var Bi=[{label:"Cache Flush",cmd:"cache flush"},{label:"Plugin List",cmd:"plugin list"},{label:"Theme List",cmd:"theme list"},{label:"User List",cmd:"user list"},{label:"Core Check",cmd:"core check-update"},{label:"Core Update",cmd:"core update"},{label:"Plugin Updates",cmd:"plugin update --all"},{label:"Theme Updates",cmd:"theme update --all"},{label:"Rewrite Flush",cmd:"rewrite flush"},{label:"Transient Delete",cmd:"transient delete --all"},{label:"Search Replace",cmd:"search-replace '' ''"}];function Sa(e){return`
        <div class="kp-wpcli">
            <div class="kp-log-controls" style="flex-wrap:wrap;gap:6px">
                ${Bi.map(t=>`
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
        </div>`}function $a(e,t){let a=e.querySelector("#wpcli-output"),s=e.querySelector("#wpcli-input"),n=e.querySelector("#wpcli-run"),i=e.querySelector("#wpcli-clear"),o=e.querySelector("#wpcli-status"),r=[],l=-1;function c(d,p=""){a.isConnected&&(d.split(`
`).forEach(b=>{if(!b)return;let h=document.createElement("div");p?h.className=p:h.className=b.match(/error|fatal|critical/i)?"kp-log-line-err":b.match(/warning|warn/i)?"kp-log-line-warn":b.match(/success|done\]/i)?"kp-log-line-info":"",h.textContent=b,a.appendChild(h)}),a.scrollTop=a.scrollHeight)}function m(d){if(d=d.trim(),!d)return;r.unshift(d),l=-1,c(`wp> ${d}`,"kp-log-line-info"),s.disabled=!0,n.disabled=!0,o&&(o.textContent="Running...");let p=location.protocol==="https:"?"wss":"ws",b=new WebSocket(`${p}://${location.host}/api/sites/${t}/wpcli`);b.onopen=()=>{b.send(JSON.stringify({command:d}))},b.onmessage=h=>{let f=h.data;if(f.trim()==="[done]"){b.close();return}if(f.startsWith("[info]")){c(f,"kp-muted");return}if(f.startsWith("[error]")){c(f,"kp-log-line-err");return}c(f)},b.onerror=()=>{c("[error] WebSocket connection failed","kp-log-line-err")},b.onclose=()=>{s.isConnected&&(s.disabled=!1,n.disabled=!1,o&&(o.textContent="Ready"),s.focus())}}n.addEventListener("click",()=>{m(s.value),s.value=""}),s.addEventListener("keydown",d=>{if(d.key==="Enter"){m(s.value),s.value="",l=-1;return}if(d.key==="ArrowUp"){d.preventDefault(),l<r.length-1&&(l++,s.value=r[l]);return}d.key==="ArrowDown"&&(d.preventDefault(),l>0?(l--,s.value=r[l]):(l=-1,s.value=""))}),e.querySelectorAll('[data-action="wpcli-quick"]').forEach(d=>{d.addEventListener("click",()=>{let p=d.dataset.cmd;if(p.startsWith("search-replace")){s.value=p,s.focus();let b=p.indexOf("''")+1;s.setSelectionRange(b,b);return}m(p)})}),i.addEventListener("click",()=>{a.innerHTML=""}),s.focus()}var Mi=[{label:"Core Only",scope:"core"},{label:"Themes Only",scope:"themes"},{label:"Plugins Only",scope:"plugins"},{label:"All",scope:"all"}];function La(){return`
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
                    ${Mi.map(e=>`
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
        </div>`}function Ea(e,t){return t?.length?`
        <h4 class="uk-margin-small-top uk-margin-remove-bottom uk-text-small">${e} (${t.length})</h4>
        <div class="uk-overflow-auto">
        <table class="uk-table uk-table-small uk-table-divider uk-margin-remove">
            <thead><tr><th>Name</th><th>Installed</th><th>Available</th></tr></thead>
            <tbody>
                ${t.map(a=>`
                    <tr>
                        <td>${g(a.title||a.name)}<div class="kp-muted uk-text-small kp-mono">${g(a.name)}</div></td>
                        <td class="kp-mono">${g(a.version)}</td>
                        <td class="kp-mono">${g(a.update_version)}</td>
                    </tr>`).join("")}
            </tbody>
        </table>
        </div>`:`<p class="kp-muted uk-text-small uk-margin-small-top">${e}: up to date.</p>`}function Ai(e){return e?`
        ${e.error?`<p class="kp-log-line-err uk-text-small uk-margin-small-bottom">${g(e.error)}</p>`:""}
        <p class="uk-text-small uk-margin-remove">
            Core: <span class="kp-mono">${g(e.core_version||"unknown")}</span>
            ${e.core_update?`\u2192 <span class="kp-mono kp-log-line-warn">${g(e.core_update)}</span> available`:'<span class="kp-muted">(up to date)</span>'}
        </p>
        ${Ea("Plugins",e.plugins)}
        ${Ea("Themes",e.themes)}`:'<p class="kp-muted uk-text-small uk-margin-remove">Not checked yet.</p>'}function Ta(e,t){e.querySelector("#wpu-status").innerHTML=Ai(t),e.querySelector("#wpu-checked").textContent=t?.checked?new Date(t.checked).toLocaleString():"never"}async function Wt(e,t){if(e.querySelector("#wpupdates-panel")){try{let{status:a}=await k.get(`/sites/${t}/wpupdates`);Ta(e,a)}catch(a){e.querySelector("#wpu-status").innerHTML=`<p class="kp-log-line-err uk-text-small">${g(a.message)}</p>`}try{let a=await k.get(`/sites/${t}/wpsso`),s=e.querySelector("#wpsso-user");s.innerHTML='<option value="0">First administrator (default)</option>'+a.admins.map(i=>`
            <option value="${i.id}" ${i.id===a.selected?"selected":""}>
                ${g(i.display_name||i.login)} (${g(i.login)})
            </option>`).join(""),a.selected&&!a.admins.some(i=>i.id===a.selected)&&s.insertAdjacentHTML("beforeend",`<option value="${a.selected}" selected>User #${a.selected}</option>`),s.disabled=!1;let n=e.querySelector("#wpsso-error");n.hidden=!a.error,n.textContent=a.error?`Could not list administrators: ${a.error}`:""}catch(a){u.error("Failed to load wp-admin sign-in settings: "+a.message)}}}function Ca(e,t){let a=e.querySelector("#wpu-output"),s=e.querySelector("#wpu-run-status"),n=e.querySelector("#wpu-check"),i=e.querySelectorAll('[data-action="wpu-run"]');function o(l,c=""){l.split(`
`).forEach(m=>{if(!m)return;let d=document.createElement("div");d.className=c||(m.match(/error|fatal|critical/i)?"kp-log-line-err":m.match(/warning|warn/i)?"kp-log-line-warn":m.match(/success|^\$ wp|done\]/i)?"kp-log-line-info":""),d.textContent=m,a.appendChild(d)}),a.scrollTop=a.scrollHeight}function r(l,c){i.forEach(m=>{m.disabled=l}),n.disabled=l,s.textContent=c}e.querySelector("#wpsso-user").addEventListener("change",async l=>{try{await k.put(`/sites/${t}/wpsso`,{wp_user_id:parseInt(l.target.value,10)}),u.success("wp-admin sign-in user saved")}catch(c){u.error(c.message)}}),e.querySelector("#wpsso-open").addEventListener("click",async()=>{let l=window.open("","_blank");l&&(l.opener=null);try{let{url:c}=await k.post(`/sites/${t}/wpsso/login`);l?l.location.href=c:window.location.href=c}catch(c){l?.close(),u.error(c.message)}}),n.addEventListener("click",async()=>{let l=n.innerHTML;r(!0,"Checking..."),n.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{let{status:c}=await k.post(`/sites/${t}/wpupdates/check`,void 0,3e5);Ta(e,c),u.success("Update check complete")}catch(c){u.error(c.message)}finally{n.innerHTML=l,r(!1,"Ready")}}),i.forEach(l=>{l.addEventListener("click",async()=>{let c=l.textContent.trim();if(!await P("Apply Updates",`Run "${c}" updates on this site now? Take a backup first if you need a way back.`))return;r(!0,`Running ${c}...`),o(`== ${c} ==`,"kp-log-line-info");let m=location.protocol==="https:"?"wss":"ws",d=new WebSocket(`${m}://${location.host}/api/sites/${t}/wpupdates/run?scope=${encodeURIComponent(l.dataset.scope)}`);d.onmessage=p=>{let b=p.data;if(b.trim()==="[done]"){o(b,"kp-log-line-info"),d.close();return}if(b.trimStart().startsWith("[error]")){o(b,"kp-log-line-err"),d.close();return}o(b)},d.onerror=()=>{o("[error] WebSocket connection failed","kp-log-line-err")},d.onclose=()=>{r(!1,"Ready"),Wt(e,t)}})})}function Pa(e,t,a){let s=e.querySelector("#kp-site-pills"),n=e.querySelector("#kp-site-switcher"),i=e.querySelector("#kp-manage-pill"),o=e.querySelector("#kp-manage-dropdown");if(!s||!n)return;let r=["#kp-sec-pills","#kp-waf-pills","#kp-db-pills"].map(p=>e.querySelector(p)).filter(Boolean),l=p=>[...n.children].findIndex(b=>b.contains(p));function c(p,b=!1){UIkit.switcher(n).show(p),s.querySelectorAll(":scope > li[data-pill]").forEach(v=>v.classList.remove("kp-pill-active")),b?(i?.classList.add("kp-pill-active"),o?.querySelectorAll("a[data-switcher]").forEach(v=>{v.classList.toggle("kp-dd-active",parseInt(v.dataset.switcher,10)===p)})):(i?.classList.remove("kp-pill-active"),o?.querySelectorAll("a[data-switcher]").forEach(v=>v.classList.remove("kp-dd-active")));let f=r.find(v=>l(v)===p)?.querySelector(":scope > li.kp-pill-active")?.dataset.tab;history.replaceState(null,"",f?`#site-detail/${t}/${f}`:`#site-detail/${t}`)}s.querySelectorAll(":scope > li[data-pill] > a").forEach(p=>{p.addEventListener("click",b=>{b.preventDefault();let h=parseInt(p.closest("li").dataset.pill,10);c(h,!1)})}),i?.querySelector(".kp-pill-dropdown-btn")?.addEventListener("click",p=>{p.stopPropagation(),o.hidden=!o.hidden,i.classList.toggle("kp-pill-active",!o.hidden)}),o?.querySelectorAll("a[data-switcher]").forEach(p=>{p.addEventListener("click",b=>{b.preventDefault(),o.hidden=!0,c(parseInt(p.dataset.switcher,10),!0)})}),document.addEventListener("click",p=>{o&&!i.contains(p.target)&&(o.hidden=!0)},{capture:!0});let d=a?r.find(p=>[...p.children].some(b=>b.dataset.tab===a)):null;d?c(l(d),!0):UIkit.switcher(n).show(1)}function Ri(){return`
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
        </div>`}function jt(e="",t="",a=!1,s=!1){return`
        <div class="rp-route-row uk-flex uk-flex-middle uk-margin-small-bottom" style="gap:8px">
            <span>Host:</span><input class="uk-input kp-input" style="flex:1" placeholder="example.com" value="${e}" data-field="domain">
            <span>Upstream:</span><input class="uk-input kp-input" style="flex:2" placeholder="https://10.0.0.1:8080" value="${t}" data-field="upstream">
            <label style="white-space:nowrap;font-size:0.75rem;color:var(--kp-text-dim)" title="Send incoming domain as Host header instead of upstream hostname">
                <input type="checkbox" class="uk-checkbox" data-field="pass_host" ${a?"checked":""}> Pass Host
            </label>
            <label style="white-space:nowrap;font-size:0.75rem;color:var(--kp-text-dim)" title="Do not verify the upstream's TLS certificate. Insecure \u2014 only for self-signed or private-CA https upstreams you control">
                <input type="checkbox" class="uk-checkbox" data-field="skip_verify" ${s?"checked":""}> Skip TLS Verify
            </label>
            <button class="uk-button kp-btn-ghost kp-btn-sm rp-remove-row" uk-tooltip="Remove"><span uk-icon="trash"></span></button>
        </div>`}async function Di(e){let t=document.getElementById("rp-routes-list");if(t)try{let a=await k.get(`/sites/${e}/rp-routes`);t.innerHTML=a.length?a.map(s=>jt(s.Domain,s.Upstream,s.PassHost,s.SkipVerify)).join(""):jt()}catch(a){u.error("Failed to load routes: "+a.message)}}function Hi(e,t,a){e.addEventListener("click",async s=>{if(s.target.closest("#rp-add-row")){document.getElementById("rp-routes-list").insertAdjacentHTML("beforeend",jt());return}if(s.target.closest(".rp-remove-row")){s.target.closest(".rp-route-row").remove();return}if(!s.target.closest("#rp-save-btn"))return;let n=s.target.closest("#rp-save-btn"),i=n.innerHTML;n.disabled=!0,n.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let o=[...document.querySelectorAll(".rp-route-row")].map(r=>({Domain:r.querySelector('[data-field="domain"]').value.trim(),Upstream:r.querySelector('[data-field="upstream"]').value.trim(),PassHost:r.querySelector('[data-field="pass_host"]').checked,SkipVerify:r.querySelector('[data-field="skip_verify"]').checked})).filter(r=>r.Domain&&r.Upstream);try{await k.put(`/sites/${t}/rp-routes`,o),u.success("Routes saved")}catch(r){u.error(r.message)}finally{n.disabled=!1,n.innerHTML=i}},{signal:a})}function Ni(e){return e.endsWith("-nginx")?"world":e.endsWith("-php")?"code":e.endsWith("-db")?"database":e.endsWith("-redis")?"server":e.endsWith("-varnish")?"grid":e.endsWith("-pma")?"table":e.endsWith("-app")?"laptop":"bolt"}function _a(e){let t=e.split("-").pop();return{nginx:"Nginx",php:"PHP-FPM",db:"MariaDB",redis:"Redis",varnish:"Varnish",pma:"phpMyAdmin",app:"App"}[t]??t}function qa(e){switch(e){case"running":return"var(--kp-success)";case"exited":case"stopped":case"dead":return"var(--kp-danger)";case"created":case"configured":case"initialized":case"paused":case"stopping":case"restarting":return"var(--kp-warning)";default:return"var(--kp-text-dim)"}}function Ui(e){return!e||!e.length?"":e.filter(t=>!t.name.endsWith("-infra")).map(t=>`
            <span class="kp-health-badge"
                data-container="${g(t.name)}"
                title="Restart the Container"
                style="cursor:pointer;color:${qa(t.status)}">
                <span uk-icon="icon: ${Ni(t.name)}; ratio: 1.1"></span>
                <span class="kp-health-badge-label">${g(_a(t.name))}</span>
            </span>
        `).join("")}function Fi(e,t,a){let s=e.querySelector("#sd-health-badges");if(!s)return;let n=location.protocol==="https:"?"wss":"ws",i=new WebSocket(`${n}://${location.host}/api/sites/${t}/health/stream`),o=[],r=()=>{a.aborted||(s.innerHTML=Ui(o),s.querySelectorAll(".kp-health-badge").forEach(l=>{l.addEventListener("click",async()=>{l.style.color=qa("restarting");let c=l.dataset.container,m=c.split("-").pop();try{await k.post(`/sites/${t}/containers/${m}/restart`),u.success(`${_a(c)} restarted`)}catch(d){u.error(d.message)}r()})}))};i.onmessage=l=>{try{o=JSON.parse(l.data),r()}catch{}},a.addEventListener("abort",()=>{i.readyState<WebSocket.CLOSING&&i.close()},{once:!0})}async function Ia(e,{id:t,tab:a},s){let[{site:n,domains:i,sftp:o},r,l]=await Promise.all([k.get(`/sites/${t}`),k.get("/sites"),k.get(`/sites/${t}/configs`)]);if(s.aborted)return;let c=Array.isArray(r)?r:[],m=c.filter(x=>x.ID===n.ParentID||x.ParentID===n.ID),d=n.SiteType===1||n.SiteType===2,p=[1,2,4,5,7].includes(n.SiteType),b=n.SiteType===6,h=[1,2,4,5,7].includes(n.SiteType),f=[1,2,4,5,7].includes(n.SiteType),v=window.KP?.user?.role===99;if(e.innerHTML=`
        <div class="kp-view-header">
            <div class="uk-flex uk-flex-middle" style="gap:12px">
                <button class="kp-btn-icon" id="sd-back"><span uk-icon="arrow-left"></span></button>
                <div class="kp-site-nav-wrap">
                    <select id="sd-site-nav" class="uk-select kp-select">
                        ${c.map(x=>`<option value="${x.ID}" ${x.ID===n.ID?"selected":""}>${x.Name}</option>`).join("")}
                    </select>
                    <span class="kp-site-nav-arrow">&#9660;</span>
                </div>
                ${b?"":ee(n.SiteStatus)}
            </div>
            <div class="uk-flex" style="gap:8px;flex-wrap:wrap">
                ${b?"":`
                ${n.SiteStatus===1?`<button class="uk-button kp-btn-ghost kp-btn-sm" data-action="stop" data-id="${t}" uk-tooltip="Stop the Site"><span uk-icon="ban"></span></button>`:`<button class="uk-button kp-btn-ghost kp-btn-sm" data-action="start" data-id="${t}" uk-tooltip="Start the Site"><span uk-icon="play"></span></button>`}
                <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="restart" data-id="${t}" uk-tooltip="Restart the Site"><span uk-icon="refresh"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="flush" data-id="${t}" uk-tooltip="Flush the Caches"><span uk-icon="bolt"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" data-action="fix-permissions" data-id="${t}" aria-label="Fix Permissions" uk-tooltip="Fix Permissions"><span uk-icon="lock" aria-hidden="true"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm kp-btn-recreate" id="sd-recreate" uk-tooltip="Recreate &amp; Update the Pod"><span uk-icon="history"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="sd-clone" uk-tooltip="Clone the Site"><span uk-icon="move"></span></button>
                `}
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="sd-rename" uk-tooltip="Rename the Site"><span uk-icon="tag"></span></button>
                <button class="uk-button kp-btn-ghost kp-btn-sm" id="sd-edit" uk-tooltip="Edit the Site"><span uk-icon="pencil"></span></button>
            </div>
        </div>
 
        ${b?`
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
                    ${v?`<hr>
                    <div class="kp-pill-dropdown-section">Access</div>
                    <a href="#" data-switcher="managers"><span uk-icon="icon: users; ratio: 0.85"></span> Managers</a>`:""}
                </div>
            </li>
            <li data-pill="1"><a href="#">Stats</a></li>
            <li data-pill="2"><a href="#">Logs</a></li>
        </ul>

        <!-- switcher panels -->
        <ul class="uk-switcher" id="kp-site-switcher">
            <li>${Ri()}</li>
            <li>${gt(t,n.SiteType)}</li>
            <li>${Bt(t,n.SiteType)}</li>
            <li>${Lt(t,l[6])}</li>
            <li>${Ee(t)}</li>
            <li id="waf-tab-panel"></li>
            <li>${St()}</li>
            ${v?`<li>${Mt()}</li>`:""}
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
                    ${d?'<a href="#" data-switcher="3"><span uk-icon="icon: code; ratio: 0.85"></span> PHP</a>':""}
                    <a href="#" data-switcher="${d?4:3}"><span uk-icon="icon: database; ratio: 0.85"></span> MariaDB</a>
                    <a href="#" data-switcher="${d?5:4}"><span uk-icon="icon: bolt; ratio: 0.85"></span> Proxy Cache</a>
                    <a href="#" data-switcher="${d?6:5}"><span uk-icon="icon: server; ratio: 0.85"></span> Redis</a>
                    <a href="#" data-switcher="${d?7:6}"><span uk-icon="icon: world; ratio: 0.85"></span> Varnish</a>
                    ${p?'<a href="#" id="sd-smtp-tab" data-switcher="smtp"><span uk-icon="icon: mail; ratio: 0.85"></span> SMTP</a>':""}
                    <hr>
                    <div class="kp-pill-dropdown-section">Security</div>
                    <a href="#" data-switcher="${d?9:8}"><span uk-icon="icon: lock; ratio: 0.85"></span> Security</a>
                    <a href="#" data-switcher="${d?10:9}"><span uk-icon="icon: lifesaver; ratio: 0.85"></span> WAF</a>
                    <a href="#" data-switcher="${d?11:10}"><span uk-icon="icon: user; ratio: 0.85"></span> Basic Auth</a>
                    <hr>
                    <div class="kp-pill-dropdown-section">Tools</div>
                    ${n.SiteType===1?`<a href="#" data-switcher="${d?12:11}"><span uk-icon="icon: file-text; ratio: 0.85"></span> WP-CLI</a>`:""}
                    ${n.SiteType===1?'<a href="#" data-switcher="wordpress"><span uk-icon="icon: wordpress; ratio: 0.85"></span> WordPress</a>':""}
                    <a href="#" data-switcher="${n.SiteType===1?d?13:12:d?12:11}"><span uk-icon="icon: history; ratio: 0.85"></span> Backups</a>
                    ${f?'<a href="#" data-switcher="database"><span uk-icon="icon: table; ratio: 0.85"></span> Database</a>':""}
                    ${h?`<a href="#" data-switcher="${n.SiteType===1?d?14:13:d?13:12}"><span uk-icon="icon: clock; ratio: 0.85"></span> Crons</a>`:""}
                    <a href="#" data-switcher="${(n.SiteType===1?d?15:14:d?14:13)-(h?0:1)}"><span uk-icon="icon: forward; ratio: 0.85"></span> Redirects</a>
                    <a href="#" data-switcher="files"><span uk-icon="icon: folder; ratio: 0.85"></span> Files</a>
                    ${v?`<hr>
                    <div class="kp-pill-dropdown-section">Access</div>
                    <a href="#" data-switcher="managers"><span uk-icon="icon: users; ratio: 0.85"></span> Managers</a>`:""}
                </div>
            </li>
            <li data-pill="1"><a href="#">Stats</a></li>
            <li data-pill="${d?8:7}"><a href="#">Logs</a></li>
        </ul>

        <!-- switcher panels (driven by pills above) -->
        <ul class="uk-switcher" id="kp-site-switcher">
            <li>${pa(n,i??[],o,n.ParentID??0,c.find(x=>x.ID===n.ParentID)?.Name??null,m)}</li>
            <li>${gt(t,n.SiteType)}</li>
            <li>${Ce(t,1,l[1])}</li>
            ${d?`<li>${Ce(t,2,l[2])}</li>`:""}
            <li>${Ce(t,3,l[3])}</li>
            <li>${Lt(t,l[6])}</li>
            <li>${Ce(t,4,l[4])}</li>
            <li>${zs(t,l[5])}</li>
            <li>${Bt(t,n.SiteType)}</li>
            <li>${Ee(t)}</li>
            <li id="waf-tab-panel"></li>
            <li>${St()}</li>
            ${n.SiteType===1?`<li>${Sa(t)}</li>`:""}
            <li>${Ws(t)}</li>
            ${h?`<li>${Ks(t)}</li>`:""}
            <li>${ha()}</li>
            ${f?`<li>${Zs(t,n.SiteType)}</li>`:""}
            ${n.SiteType===1?`<li>${La()}</li>`:""}
            ${v?`<li>${Mt()}</li>`:""}
            ${p?`<li>${ya(!d)}</li>`:""}
            <li>${oa(t)}</li>
        </ul>`}`,document.getElementById("sd-back").addEventListener("click",()=>L.go("sites")),document.getElementById("sd-edit").addEventListener("click",()=>Us(n)),document.getElementById("sd-rename").addEventListener("click",async()=>{let x=await hs(n.Name);if(!(!x||x===n.Name)){_("Renaming Site","Moving the database, files, and pod \u2014 this may take a few minutes...");try{await k.post(`/sites/${t}/rename`,{name:x},18e5),E(),u.success(`Site renamed to '${x}'`),s.aborted||L.go("site-detail",{id:t})}catch(w){E(),u.error(w.message)}}}),document.getElementById("sd-site-nav")?.addEventListener("change",x=>{L.go("site-detail",{id:x.target.value})}),Ke(e),Ve(e,a),ne(e),la(e,t,s),xa(e,t,s),Ft(t,a,s),b){if(Hi(e,t,s),Tt(e,t,s),Di(t),yt(e,t,n.SiteType,s),wt(e,t,n.SiteType,s),$t(e,t),Le(e,t),Pa(e,t,a),v){let x=e.querySelector("#kp-site-switcher"),w=e.querySelector('a[data-switcher="managers"]'),$=e.querySelector("#managers-panel");x&&w&&$&&(w.dataset.switcher=String([...x.children].findIndex(C=>C.contains($)))),Rt(e,t),At(e,t)}return}document.getElementById("sd-recreate").addEventListener("click",async()=>{_("Recreating Pod","Recreating containers for this site...");try{await k.post(`/sites/${t}/recreate`,{prune:window.KP?.user?.role===99}),E(),u.success("Pod recreated"),s.aborted||L.go("site-detail",{id:t})}catch(x){E(),u.error(x.message)}}),document.getElementById("sd-clone")?.addEventListener("click",async()=>{let x=await bs(n.Name);if(x){_("Cloning Site","Copying files and database \u2014 this may take a few minutes...");try{await k.post(`/sites/${t}/clone`,x,6e5),E(),u.success(`Site cloned as '${x.name}'`),s.aborted||L.go("sites")}catch(w){E(),u.error(w.message)}}}),Tt(e,t,s),ka(e,t),n.SiteType===1&&$a(e,t),ba(e,t,n,m),js(e,t),ke(e,t),h&&(Gs(e,t),Ge(e,t)),va(e,t),ga(t);let y=e.querySelector("#kp-site-switcher"),T=e.querySelector('a[data-switcher="files"]');if(y&&T&&(T.dataset.switcher=String(y.children.length-1)),ra(e,t),F(e,t),p){let x=e.querySelector("#sd-smtp-tab"),w=e.querySelector("#smtp-panel");x.dataset.switcher=String([...y.children].findIndex($=>$.contains(w))),wa(w,x,t)}if(f){let x=e.querySelector('a[data-switcher="database"]'),w=e.querySelector("#dbtools-panel");y&&x&&w&&(x.dataset.switcher=String([...y.children].findIndex($=>$.contains(w)))),ta(e,t),ea(e,a)}if(n.SiteType===1){let x=e.querySelector('a[data-switcher="wordpress"]'),w=e.querySelector("#wpupdates-panel");y&&x&&w&&(x.dataset.switcher=String([...y.children].findIndex($=>$.contains(w)))),Ca(e,t),Wt(e,t)}if(v){let x=e.querySelector('a[data-switcher="managers"]'),w=e.querySelector("#managers-panel");y&&x&&w&&(x.dataset.switcher=String([...y.children].findIndex($=>$.contains(w)))),Rt(e,t),At(e,t)}Fi(e,t,s),yt(e,t,n.SiteType,s),wt(e,t,n.SiteType,s),Pa(e,t,a),$t(e,t),Le(e,t),ua(i??[])}var ms=zn(Bn());async function dt(e){let t=document.getElementById("totp-qr-img"),a=document.getElementById("totp-qr-wrap");if(!t||!a)return;if(a.querySelectorAll(".totp-uri-text").forEach(n=>n.remove()),typeof ms.default<"u")try{let n=await new Promise((i,o)=>{ms.default.toDataURL(e,{width:220,margin:2},(r,l)=>{r?o(r):i(l)})});t.src=n,t.style.display="";return}catch{}let s=document.createElement("p");s.className="totp-uri-text kp-muted uk-text-small",s.style.wordBreak="break-all",s.textContent=e,a.appendChild(s)}function ut(e){document.getElementById("kp-backup-codes-modal")?.remove();let a=`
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
        </div>`;document.body.insertAdjacentHTML("beforeend",a);let s=UIkit.modal("#kp-backup-codes-modal");s.show(),document.getElementById("kp-backup-copy-btn").addEventListener("click",()=>{let n=e.join(`
`),i=document.getElementById("kp-backup-copy-btn");if(navigator.clipboard)navigator.clipboard.writeText(n).then(()=>{i.textContent="Copied!"});else{let o=document.createElement("textarea");o.value=n,o.style.cssText="position:fixed;opacity:0",document.body.appendChild(o),o.select();try{document.execCommand("copy"),i.textContent="Copied!"}catch{}o.remove()}}),document.getElementById("kp-backup-done-btn").addEventListener("click",()=>{s.hide(),document.getElementById("kp-backup-codes-modal")?.remove(),L.go("users")})}function Mn(e){document.body.insertAdjacentHTML("beforeend",`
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
        </div>`);let a=UIkit.modal("#kp-create-user-modal");a.show(),document.getElementById("create-user-form").addEventListener("submit",async s=>{s.preventDefault();let n=s.target.querySelector('[type="submit"]'),i=n.innerHTML;n.disabled=!0,n.innerHTML='<div uk-spinner="ratio: 0.6"></div> Creating...';let o=new FormData(s.target),r={fname:o.get("fname").trim(),lname:o.get("lname").trim(),uname:o.get("uname").trim(),email:o.get("email").trim(),phone:o.get("phone").trim(),password:o.get("password"),role:parseInt(o.get("role")),notify_email:o.get("notify_email")==="on",notify_sms:o.get("notify_sms")==="on"};try{let l=se(await k.post("/users",r));document.getElementById("users-grid").insertAdjacentHTML("beforeend",pt(l)),u.success(`User '${l.uname}' created`),document.getElementById("create-user-form").style.display="none",document.getElementById("cu-totp-section").style.display="",Ro(l.id,a)}catch(l){u.error(l.message),n.disabled=!1,n.innerHTML=i}}),document.getElementById("kp-create-user-modal").addEventListener("hidden",()=>document.getElementById("kp-create-user-modal")?.remove())}function Ro(e,t){let a=()=>{t.hide(),document.getElementById("kp-create-user-modal")?.remove(),L.go("users")};document.getElementById("cu-totp-skip-btn").addEventListener("click",a),document.getElementById("cu-totp-setup-btn").addEventListener("click",async()=>{let s=document.getElementById("cu-totp-setup-btn");s.disabled=!0,s.textContent="Setting up\u2026";try{let n=await k.post(`/users/${e}/totp/setup`,{});document.getElementById("totp-secret-text").textContent=n.secret,document.getElementById("totp-setup-area").style.display="",document.getElementById("cu-totp-skip-btn").style.display="none",await dt(n.uri)}catch(n){u.error(n.message),s.disabled=!1,s.textContent="Enable TOTP"}}),document.getElementById("cu-totp-confirm-btn").addEventListener("click",async()=>{let s=document.getElementById("totp-confirm-code").value.trim();if(s.length!==6){u.error("Enter a 6-digit code");return}let n=document.getElementById("cu-totp-confirm-btn");n.disabled=!0;try{let i=await k.post(`/users/${e}/totp/confirm`,{code:s});t.hide(),document.getElementById("kp-create-user-modal")?.remove(),u.success("TOTP enabled"),i.backup_codes?.length?ut(i.backup_codes):L.go("users")}catch(i){u.error(i.message),n.disabled=!1}})}async function An(e,t){document.getElementById("kp-edit-user-modal")?.remove();let a;try{a=se(await k.get(`/users/${t}`))}catch(d){u.error(d.message);return}let s=window.KP?.user?.role===99,n=Number(t)===Number(window.KP?.user?.id),i=a.node_uid>0,o=`
        <div id="kp-edit-user-modal" uk-modal>
            <div class="uk-modal-dialog kp-modal uk-modal-body uk-width-large">
                <button class="uk-modal-close-default" type="button" uk-close></button>
                <h3 class="kp-view-title">Edit User \u2014 ${a.uname}</h3>
                ${i?'<p class="kp-muted uk-text-small uk-margin-small-top">Synced from the parent node \u2014 changes here are overwritten the next time this user signs in from the parent.</p>':""}
                <form id="edit-user-form" class="uk-form-stacked uk-margin-top">
                    <div class="uk-grid-small" uk-grid>
                        ${s?`
                        <div class="uk-width-1-1">
                            <label class="kp-label">Username</label>
                            <input class="uk-input kp-input" name="uname" type="text" value="${g(a.uname)}" autocomplete="off">
                        </div>`:""}
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">First Name</label>
                            <input class="uk-input kp-input" name="fname" type="text" value="${g(a.fname)}" required>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Last Name</label>
                            <input class="uk-input kp-input" name="lname" type="text" value="${g(a.lname)}" required>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Email</label>
                            <input class="uk-input kp-input" name="email" type="email" value="${g(a.email)}" required>
                        </div>
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Phone</label>
                            <input class="uk-input kp-input" name="phone" type="tel" value="${g(a.phone||"")}" required>
                        </div>
                        <div class="uk-width-1-1">
                            <label class="kp-label uk-margin-small-bottom">Notifications</label>
                            <div class="uk-flex" style="gap:24px">
                                <label><input class="uk-checkbox" type="checkbox" name="notify_email" ${a.notify_email?"checked":""}> &nbsp;Email</label>
                                <label><input class="uk-checkbox" type="checkbox" name="notify_sms" ${a.notify_sms?"checked":""}> &nbsp;SMS</label>
                            </div>
                        </div>
                        ${s?`
                        <div class="uk-width-1-2@s">
                            <label class="kp-label">Role</label>
                            <select class="uk-select kp-select" name="role">
                                <option value="50" ${a.role===50?"selected":""}>Manager</option>
                                <option value="99" ${a.role===99?"selected":""}>Admin</option>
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
                
                ${s&&a.role===50?`
                <hr class="uk-divider-muted uk-margin-top">

                <div id="edit-user-sites">
                    <h4 class="uk-margin-small-bottom kp-view-title">Assigned Sites</h4>
                    <div id="edit-user-sites-list"><div uk-spinner="ratio: 0.6"></div></div>
                </div>`:""}

                <hr class="uk-divider-muted uk-margin-top" ${i?'style="display:none"':""}>

                <div id="totp-section" ${i?'style="display:none"':""}>
                    <h4 class="uk-margin-small-bottom kp-view-title">Two-Factor Authentication</h4>
                    ${a.totp_enabled?`<div class="uk-flex uk-flex-middle" style="gap:12px">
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
        </div>`;document.body.insertAdjacentHTML("beforeend",o);let r=UIkit.modal("#kp-edit-user-modal");r.show(),document.getElementById("edit-user-form").addEventListener("submit",async d=>{d.preventDefault();let p=d.target.querySelector('[type="submit"]'),b=p.innerHTML;p.disabled=!0,p.innerHTML='<div uk-spinner="ratio: 0.6"></div> Saving...';let h=new FormData(d.target),f={fname:h.get("fname").trim(),lname:h.get("lname").trim(),email:h.get("email").trim(),phone:h.get("phone").trim(),notify_email:h.get("notify_email")==="on",notify_sms:h.get("notify_sms")==="on"};if(s){f.role=parseInt(h.get("role"));let y=h.get("uname");y&&(f.uname=y.trim())}let v=h.get("password");v&&(f.password=v),v&&n&&(f.current_password=h.get("current_password"));try{await k.put(`/users/${t}`,f),r.hide(),document.getElementById("kp-edit-user-modal")?.remove(),u.success("User updated"),L.go("users")}catch(y){u.error(y.message),p.disabled=!1,p.innerHTML=b}});let l=document.getElementById("totp-setup-btn");l&&l.addEventListener("click",async()=>{l.disabled=!0,l.textContent="Setting up\u2026";try{let d=await k.post(`/users/${t}/totp/setup`,{});document.getElementById("totp-secret-text").textContent=d.secret,document.getElementById("totp-setup-area").style.display="",await dt(d.uri)}catch(d){u.error(d.message),l.disabled=!1,l.textContent="Enable TOTP"}});let c=document.getElementById("totp-confirm-btn");c&&c.addEventListener("click",async()=>{let d=document.getElementById("totp-confirm-code").value.trim();if(d.length!==6){u.error("Enter a 6-digit code");return}c.disabled=!0;try{let p=await k.post(`/users/${t}/totp/confirm`,{code:d});r.hide(),document.getElementById("kp-edit-user-modal")?.remove(),u.success("TOTP enabled"),p.backup_codes?.length?ut(p.backup_codes):L.go("users")}catch(p){u.error(p.message),c.disabled=!1}});let m=document.getElementById("totp-disable-btn");if(m&&m.addEventListener("click",async()=>{m.disabled=!0;try{await k.delete(`/users/${t}/totp`,n?{current_password:document.getElementById("totp-disable-password").value,code:document.getElementById("totp-disable-code").value.trim()}:void 0),u.success("TOTP disabled"),r.hide(),document.getElementById("kp-edit-user-modal")?.remove(),L.go("users")}catch(d){u.error(d.message),m.disabled=!1}}),document.getElementById("kp-edit-user-modal").addEventListener("hidden",()=>document.getElementById("kp-edit-user-modal")?.remove()),s&&a.role===50){let d=document.getElementById("edit-user-sites-list");try{let p=await k.get(`/users/${t}/sites`);d.innerHTML=p?.length?`<ul class="uk-list uk-list-collapse uk-margin-remove">${p.map(b=>`<li>${g(b.name)}</li>`).join("")}</ul>`:'<p class="kp-muted uk-text-small uk-margin-remove">No sites assigned.</p>'}catch(p){d.innerHTML="",u.error(p.message)}}}async function Rn(e,t,a){if(!H()){e.innerHTML=D("Access denied");return}let s=await k.get("/users");a?.aborted||(e.innerHTML=`
        <div class="kp-view-header">
            <h1 class="kp-view-title kp-cursor" style="font-size:2rem;">Users</h1>
            <button class="uk-button kp-btn-primary" id="users-new-btn">
                <span uk-icon="plus"></span> New User
            </button>
        </div>
        <div class="kp-list-grid" id="users-grid">
            ${s.map(n=>pt(se(n))).join("")}
        </div>`,document.getElementById("users-new-btn").addEventListener("click",()=>Mn(e)),Do(e))}function pt(e){let t=e.role===99?'<span class="kp-badge kp-badge-admin">Admin</span>':'<span class="kp-badge kp-badge-manager">Manager</span>',a=[e.notify_email?'<span uk-icon="icon: mail; ratio: 0.85" uk-tooltip="Email notifications on" style="color:var(--kp-success)"></span>':'<span uk-icon="icon: mail; ratio: 0.85" style="color:var(--kp-text-dim)" uk-tooltip="Email notifications off"></span>',e.notify_sms?'<span uk-icon="icon: receiver; ratio: 0.85" uk-tooltip="SMS notifications on" style="color:var(--kp-success)"></span>':'<span uk-icon="icon: receiver; ratio: 0.85" style="color:var(--kp-text-dim)" uk-tooltip="SMS notifications off"></span>'].join(" "),s=`${e.fname?.[0]??""}${e.lname?.[0]??""}`.toUpperCase();return`<div class="kp-list-card" data-user-id="${e.id}">
        <!-- avatar + full name -->
        <div class="kp-list-card-header">
            <span class="kp-list-card-avatar">${g(s)}</span>
            <span class="kp-list-card-title">${g(e.fname)} ${g(e.lname)}</span>
        </div>

        <!-- details -->
        <div class="kp-list-card-body">
            ${N("Username",g(e.uname),"kp-mono")}
            ${N("Email",g(e.email))}
            ${N("Role",`${t}${e.node_uid>0?' <span class="kp-badge kp-badge-manager" uk-tooltip="Synced from the parent node">Synced</span>':""}${e.blocked?' <span class="kp-status kp-status-error">Blocked</span>':""}`,"kp-list-card-value-wrap")}
            ${N("2FA",e.totp_enabled?'<span uk-icon="icon: check; ratio: 0.9" style="color:var(--kp-success)"></span>':'<span uk-icon="icon: close; ratio: 0.9" style="color:var(--kp-text-dim)"></span>')}
            ${N("Notify",a)}
            ${N("Created",g(e.created),"kp-muted kp-mono")}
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
    </div>`}function Do(e){e.addEventListener("click",async t=>{let a=t.target.closest('[data-action="delete-user"]');if(!(!a||!await P("Delete User","Delete this user? This cannot be undone.")))try{await k.delete(`/users/${a.dataset.uid}`),a.closest(".kp-list-card").remove(),u.success("User deleted")}catch(n){u.error(n.message)}}),e.addEventListener("click",async t=>{let a=t.target.closest('[data-action="edit-user"]');a&&An(e,a.dataset.uid)}),e.addEventListener("click",async t=>{let a=t.target.closest('[data-action="toggle-block-user"]');if(!a)return;let s=a.dataset.blocked!=="1";if(await P(s?"Block User":"Unblock User",s?"Block this synced user? They are signed out here and can no longer sign in to this node from the parent.":"Unblock this synced user?"))try{await k.put(`/users/${a.dataset.uid}/blocked`,{blocked:s});let i=se(await k.get(`/users/${a.dataset.uid}`));a.closest(".kp-list-card").outerHTML=pt(i),u.success(s?"User blocked":"User unblocked")}catch(i){u.error(i.message)}})}async function Dn(e,t={}){if(!H()){e.innerHTML=D("Access denied");return}e.innerHTML=`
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
            <li>${Ye()}</li>

        </ul>`,Ho(e),Ut(e,t.tab),Hn(e),Qe(e)}async function Hn(e){try{let t=await k.get("/settings/waf");if(!e.querySelector("#sec-waf-enabled"))return;e.querySelector("#sec-waf-enabled").checked=!!t.Enabled,e.querySelector("#sec-waf-audit").checked=!!t.AuditLog,e.querySelector("#sec-waf-mode").value=String(t.Mode??0),e.querySelector("#sec-waf-paranoia").value=String(t.ParanoiaLevel??1),e.querySelector("#sec-waf-exclusions").value=t.Exclusions??""}catch(t){u.error("Failed to load WAF settings: "+t.message)}}function Ho(e){e.querySelector("#sec-waf-save")?.addEventListener("click",async()=>{let t=e.querySelector("#sec-waf-save"),a=t.innerHTML;t.disabled=!0,t.innerHTML='<div uk-spinner="ratio: 0.5"></div>';try{await k.put("/settings/waf",{enabled:e.querySelector("#sec-waf-enabled").checked,mode:parseInt(e.querySelector("#sec-waf-mode").value,10),paranoia_level:parseInt(e.querySelector("#sec-waf-paranoia").value,10),audit_log:e.querySelector("#sec-waf-audit").checked,exclusions:e.querySelector("#sec-waf-exclusions").value.trim()}),u.success("WAF settings saved \u2014 engine recompiling in background")}catch(s){u.error(s.message)}finally{t.disabled=!1,t.innerHTML=a}}),e.querySelector("#sec-waf-import")?.addEventListener("change",async t=>{let a=t.target.files[0];if(!a)return;let s=new FormData;s.append("file",a);try{let n=await fetch("/api/settings/waf/import",{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""},body:s}),i=n.status===204?null:await n.json().catch(()=>null);if(!n.ok)throw new Error(i?.error||`HTTP ${n.status}`);await Hn(e),u.success("WAF settings imported")}catch(n){u.error(n.message)}finally{t.target.value=""}})}L.register("dashboard",Bs,Is);window.KP?.user?.role===99&&(L.register("disaster-recovery",ht),bt(),setInterval(bt,3e4));L.register("sites",Cs);L.register("site-detail",Ia);L.register("users",Rn);L.register("nodes",ae);L.register("settings",xt);L.register("security",(e,t)=>As(e,t));L.register("waf",(e,t)=>Dn(e,t));L.register("admin-logs",gs);L.register("audit-log",xs);document.addEventListener("keydown",e=>{let t=e.target;t?.matches?.("input, textarea, select, [contenteditable='true']")&&(t.closest?.(".CodeMirror")||t.id==="wpcli-input"&&(e.key==="ArrowUp"||e.key==="ArrowDown")||["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"," "].includes(e.key)&&e.stopPropagation())},!0);document.addEventListener("click",e=>{let t=e.target.closest("[data-view]");t&&(e.preventDefault(),L.go(t.dataset.view))});document.addEventListener("click",async e=>{let t=e.target.closest("[data-action]");if(!t)return;e.stopPropagation();let{action:a,id:s}=t.dataset;switch(a){case"manage":L.go("site-detail",{id:s});break;case"start":await mt(s,"start","Starting Site","Starting all containers - please wait...");break;case"stop":await mt(s,"stop","Stopping Site","Gracefully stopping all containers - please wait...");break;case"restart":await mt(s,"restart","Restarting Site","Restarting all containers - please wait...");break;case"flush":await mt(s,"flush","Flushing Caches","Clearing container caches - please wait...");break;case"fix-permissions":await No(t,s);break;case"delete":await Uo(s);break;case"recreate":_("Recreating Pod","Recreating containers for this site - this may take a few minutes...");try{await k.post(`/sites/${s}/recreate`,{prune:window.KP?.user?.role===99}),E(),u.success("Pod recreated"),L.go("sites")}catch(n){E(),u.error(n.message)}break}});document.addEventListener("kp:bulk-action",async e=>{let{action:t,ids:a}=e.detail;if(!a.length)return;let s={start:"Starting",stop:"Stopping",restart:"Restarting",flush:"Flushing Caches",recreate:"Recreating"},n=t==="recreate"?"Please hold while we update your Pods":"Please wait...",i=t==="recreate"?{prune:window.KP?.user?.role===99}:void 0,o=t==="recreate"?1200*1e3:void 0;_(`${s[t]} ${a.length} Site${a.length!==1?"s":""}`,n);let r=await Promise.allSettled(a.map(c=>k.post(`/sites/${c}/${t}`,i,o)));E();let l=r.filter(c=>c.status==="rejected").length;l===0?u.success(`${t.charAt(0).toUpperCase()+t.slice(1)} complete for ${a.length} site${a.length!==1?"s":""}`):u.error(`${l} of ${a.length} sites failed \u2014 check logs`),["start","stop","restart","recreate"].includes(t)&&L.go("sites")});async function mt(e,t,a,s){_(a,s);try{if(await k.post(`/sites/${e}/${t}`),E(),u.success(a+" complete"),t!=="flush"){let{view:n,params:i}=Ne();L.go(n,i)}}catch(n){E(),u.error(n.message)}}async function No(e,t){if(!e.disabled){e.disabled=!0;try{if(!await P("Fix Permissions","Repair ownership and permissions for this site?")||!e.isConnected)return;e.setAttribute("aria-busy","true"),(await k.post(`/sites/${t}/fix-permissions`,void 0,6e5))?.status==="repaired"&&u.success("Site permissions repaired")}catch(a){u.error(a.name==="AbortError"?"Permission repair timed out":a.message)}finally{e.removeAttribute("aria-busy"),e.disabled=!1}}}async function Uo(e){if(!await P("Delete Site",`This will stop and permanently remove the pod and all its data. Are you sure?

A final backup will be created before deletion. This may take a moment.`))return;_("Deleting Site","Creating final backup and removing the pod \u2014 please wait...");let a;try{a=await fetch(`/api/sites/${e}`,{method:"DELETE",headers:{"X-CSRF-Token":window.KP?.csrf??""}})}catch{}if(E(),a?.status===403||a?.status===409){let i=await a.json().catch(()=>null);u.error(i?.error||(a.status===403?"Site deletion is forbidden":"Site is busy \u2014 try again when its current job finishes"));return}if(a?.ok&&a.headers.get("Content-Type")?.includes("gzip")){let o=(a.headers.get("Content-Disposition")??"").match(/filename="([^"]+)"/)?.[1]??`${e}_final.tar.gz`,r=await a.blob(),l=document.createElement("a");l.href=URL.createObjectURL(r),l.download=o,l.click(),URL.revokeObjectURL(l.href),u.success("Site deleted. Final backup downloaded."),L.go("sites");return}let s=!1,n=0;for(;!s&&n<10;){try{await new Promise(o=>setTimeout(o,2e3)),s=!(await k.get("/sites")).find(o=>o.ID===parseInt(e))}catch{}n++}s?(u.success("Site deleted. Final backup saved to S3."),L.go("sites")):u.error("Delete failed - site still exists after 20s")}if(window.KP?.user?.role===99){let e=document.getElementById("kp-resource-warning"),t=document.getElementById("kp-resource-warning-msg"),a=async()=>{try{let s=await k.get("/settings/resource-warning");s?.active&&e&&t?(t.textContent=`${s.current_mb}MB used, threshold ${s.threshold_mb}MB \u2014 throttling ${s.offender}.`,e.style.display=""):e&&(e.style.display="none")}catch{}};a(),setInterval(a,3e4)}window.addEventListener("hashchange",e=>{if(e.newURL!==window.location.href)return;let{view:t,params:a}=Ne();L.go(t,a)});(()=>{let e=document.getElementById("kp-totop");if(!e)return;let t=()=>{e.classList.toggle("is-visible",window.scrollY>150)};window.addEventListener("scroll",t,{passive:!0}),t(),e.addEventListener("click",()=>{window.scrollTo({top:0,behavior:"smooth"})})})();(()=>{let e=document.querySelectorAll(".kp-logout-link");e.length&&e.forEach(t=>{t.addEventListener("click",async a=>{a.preventDefault(),await fetch("/logout",{method:"POST",headers:{"X-CSRF-Token":window.KP?.csrf??""}}),window.location.href="/login"})})})();(()=>{let e=document.querySelectorAll(".kp-panel-update-btn");e.length&&e.forEach(t=>{t.addEventListener("click",async a=>{if(a.preventDefault(),!!await P("Update PodNest","PodNest will update and restart, and the panel will be unavailable for a minute or two. Continue?"))try{await k.post("/settings/panel-update"),e.forEach(s=>{s.disabled=!0}),u.success("The update has been queued, please wait a minute or 2 and refresh")}catch(s){u.error(s.message)}})})})();(()=>{let e=document.getElementById("kp-bn-more"),t=document.getElementById("kp-bn-more-menu"),a=document.getElementById("kp-bn-backdrop");if(!e||!t||!a)return;let s=n=>{t.hidden=!n,a.hidden=!n,e.classList.toggle("kp-bn-open",n)};e.addEventListener("click",()=>s(t.hidden)),a.addEventListener("click",()=>s(!1)),t.addEventListener("click",n=>{n.target.closest("[data-view]")&&s(!1)})})();(()=>{let e=document.querySelectorAll(".kp-pair-code-link");e.length&&e.forEach(t=>{t.addEventListener("click",async a=>{a.preventDefault();try{Fo(await k.post("/nodes/pair-code"))}catch(s){u.error(s.message)}})})})();function Fo({code:e,url:t,expires_in:a}){let s="kp-pair-code-modal";document.getElementById(s)?.remove();let n=`
        <div id="${s}" uk-modal>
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
        </div>`;document.body.insertAdjacentHTML("beforeend",n);let i=document.getElementById(s),o=document.getElementById("kp-pair-code-ttl"),r=a,l=()=>{if(r<=0){o.textContent="\u2014 expired",clearInterval(c);return}o.textContent=`${Math.floor(r/60)}:${String(r%60).padStart(2,"0")}`,r--},c=setInterval(l,1e3);l(),i.addEventListener("hidden",()=>{clearInterval(c),setTimeout(()=>i.remove(),300)},{once:!0}),UIkit.modal(i).show()}var{view:Wo,params:jo}=Ne();L.go(Wo,jo);})();
