"use strict";
const $ = id => document.getElementById(id);
const root = document.documentElement;
const repo = "https://github.com/LiyangAlbert/IMVML-Benchmark";
const zh = () => root.lang === "zh-CN";
const tr = (en, cn) => zh() ? cn : en;
const labels = {
  guide:["Guide","使用指南"], version:["Data release","数据版本"],
  title1:["Incomplete multi-view","不完整多视图"],title2:["multi-label learning","多标签学习"],
  subtitle:["Precomputed features and fixed splits for reproducible experiments.","提供预提取特征和固定划分，便于复现实验。"],
  datasets:["Datasets","数据集"],dataset:["Dataset","数据集"],allCommand:["Batch download","批量下载"],
  samples:["Samples","样本"],views:["Views","视图"],labels:["Labels","标签"],size:["Feature size","特征大小"],
  details:["Details","数据详情"],viewRate:["Missing views","视图缺失"],labelRate:["Missing labels","标签缺失"],
  seed:["Split seed","划分种子"],features:["Features","特征数据"],index:["Index","划分索引"],
  copy:["Copy command","复制命令"],usage:["Setup","使用方法"],purpose:["Research use","学术研究用途"],
  terms:["Data policy","使用说明"],manifest:["Manifest","文件清单"]
};
const paths = {
 book:'<path d="M12 6C8 3 4 4 2 5v14c4-2 7-1 10 1 3-2 6-3 10-1V5c-2-1-6-2-10 1v14"/>',
 language:'<path d="M3 5h12m-6-3v3M5 8q2 5 8 8M13 5q-1 8-10 13m9 3 5-12 5 12m-8-4h6"/>',
 moon:'<path d="M21 13a9 9 0 1 1-10-10 8 8 0 0 0 10 10Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
 github:'<path fill="currentColor" stroke="none" d="M12 .8a11.4 11.4 0 0 0-3.6 22.2c.6.1.8-.3.8-.6v-2.2c-3.2.7-3.9-1.3-3.9-1.3-.5-1.4-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1 1.8 2.6 1.3 3.4 1 .1-.7.4-1.3.7-1.6-2.5-.3-5.2-1.2-5.2-5.6 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.7.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.3-5.2 5.6.4.4.8 1.1.8 2.1v3.2c0 .3.2.7.8.6A11.4 11.4 0 0 0 12 .8Z"/>',
 external:'<path d="M7 17 18 6M7 6h11v11"/>', diagonal:'<path d="m9 6 6 6-6 6"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>', tag:'<path d="m3 3 9 .1L21 12l-9 9-9-9Z"/><circle cx="8" cy="8" r="1"/>',
 terminal:'<path d="m4 5 7 7-7 7m9 0h7"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5a2 2 0 0 0-2-2H6q-3 0-3 3v7a2 2 0 0 0 2 2"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',check:'<path d="m5 12 4 4L19 6"/>'
};
function icon(k){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>';
}
document.querySelectorAll("[data-i]").forEach(el=>el.innerHTML=icon(el.dataset.i));
const palette = {
  corel5k:["#5fc6ff","#2262e9"],pascal07:["#53dfca","#009d91"],
  mirflickr:["#bda3ff","#7252db"],object:["#ffc473","#ed8439"]
};
function badge(id){
  const [a,b]=palette[id];
  const marks={
    corel5k:'<path d="m6 24 9-12 5 7 3-4 7 9Z" fill="white" opacity=".9"/><circle cx="24" cy="9.5" r="2.8" fill="white"/>',
    pascal07:'<circle cx="14" cy="14" r="7" fill="white" opacity=".89"/><circle cx="22" cy="21.5" r="7" fill="white" opacity=".67"/>',
    mirflickr:'<path d="M9 13 18 8l9 5-9 5Z" fill="white"/><path d="M9 18l9 5 9-5M9 23l9 5 9-5" opacity=".9" fill="none" stroke="white" stroke-width="2" stroke-linejoin="round"/>',
    object:'<path d="m18 7 10 5.5-10 6-10-6Z" fill="white"/><path d="M8 14.5 17 20v9l-9-5Z" fill="white" opacity=".8"/><path d="m28 14.5-9 5.5v9l9-5Z" fill="white" opacity=".55"/>'
  };
  return `<svg viewBox="0 0 36 36" aria-hidden="true"><defs><linearGradient id="g${id}" x1="0" y1="0" x2=".65" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect x="1" y="1" width="34" height="34" rx="9" fill="url(#g${id})"/><rect x="1.5" y="1.5" width="33" height="33" rx="8.5" stroke="white" stroke-opacity=".22" fill="none"/>${marks[id]}</svg>`;
}
const size = n => (n >= 1048576 ? (n / 1048576).toFixed(1)+" MiB" : Math.round(n/1024)+" KiB");
const num = x => x.toLocaleString("en-US");
const esc = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
let manifest, data, seed = "all", time;
function pref(k,v){try{localStorage.setItem("imv-"+k,v)} catch{}}
function describe(el,text){el.title=text;el.setAttribute("aria-label",text)}
function translate(){
  document.querySelectorAll("[data-t]").forEach(e=>e.textContent=tr(...labels[e.dataset.t]));
  $("language").querySelector("span").textContent=tr("中文","EN");
  describe($("language"),tr("简体中文","English"));
  ["guide","copy","close","seed","rows"].forEach((k,i)=>describe($(k),[tr(...labels.guide),tr(...labels.copy),tr("Close","关闭"),tr(...labels.seed),tr(...labels.datasets)][i]));
  const dark = root.dataset.theme==="dark";
  describe($("theme"),dark?tr("Light mode","浅色模式"):tr("Dark mode","深色模式"));
  $("theme").querySelector("i").innerHTML=icon(dark?"sun":"moon");
}
$("language").onclick=()=>{
  root.lang=tr("zh-CN","en"); pref("lang",root.lang);translate(); if(data)render();
};
$("theme").onclick=()=>{
  root.dataset.theme=root.dataset.theme==="light"?"dark":"light";pref("theme",root.dataset.theme);translate();
};
function render(){
  $("rows").innerHTML=manifest.datasets.map(d=>`<button type="button" class="grid row" data-id="${d.id}" aria-pressed="${d===data}">
    <span class="label">${badge(d.id)}${d.name}</span><span>${num(d.samples)}</span><span>${d.views}</span><span>${d.labels}</span><span>${size(d.data.bytes)}</span><i>${icon("diagonal")}</i>
  </button>`).join("");
  $("rows").querySelectorAll("button").forEach((el,i)=>{
    const d=manifest.datasets[i];
    el.setAttribute("aria-label",[d.name,d.samples+" "+tr(...labels.samples),d.views+" "+tr(...labels.views),d.labels+" "+tr(...labels.labels),size(d.data.bytes)].join(", "));
  });
  $("seed").innerHTML=["all",...data.splits.map(s=>s.seed)].map(s=>`<button data-seed="${s}">${s==="all"?tr("All","全部"):s}</button>`).join("");
  update();
}
function update(){
  const split=data.splits.find(s=>String(s.seed)===seed) || data.splits[0];
  const colors=["#397bf1","#72c6f6","#97a9e8"];
  const names=[tr("Train","训练"),tr("Val","验证"),tr("Test","测试")];
  $("name").textContent=data.name;
  $("rows").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.id===data.id));
  $("seed").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.seed===seed));
  $("partition").innerHTML='<div class="bar">'+split.counts.map((n,i)=>`<span style="flex:${n};background:${colors[i]}"></span>`).join("")+
  '</div><div class="splits">'+split.counts.map((n,i)=>`<span><i style="background:${colors[i]}"></i>${names[i]} <b>${num(n)}</b></span>`).join("")+"</div>";
  $("lmr").textContent=(split.lmr*100)+"%";
  $("fmr").textContent=(split.fmr*100)+"%";
  for(const [link,item] of [[$("feature"),data.data],[$("index"),seed==="all"?data.index_zip:split]]){
    link.href=manifest.base_url+item.file; link.download=item.file; link.title=item.file;
    link.querySelector("small").textContent=item.file.split(".").pop().toUpperCase()+" · "+size(item.bytes);
  }
  $("command").innerHTML="<b>python</b> download.py --dataset "+data.id+(seed==="all"?"":" --seed "+seed);
  $("command").setAttribute("aria-live","polite");
}
function locationState(){
  const args=new URLSearchParams(location.search);
  data=manifest.datasets.find(d=>d.id===args.get("dataset"))||manifest.datasets[0];
  seed=data.splits.some(s=>String(s.seed)===args.get("seed"))?args.get("seed"):"all";
  render();
}
function saveSelection(){
  const query="?dataset="+data.id+(seed==="all"?"":"&seed="+seed);
  history.replaceState(null,"",query);update();
}
$("rows").onclick=e=>{
  const btn=e.target.closest("[data-id]");if(!btn)return;
  data=manifest.datasets.find(d=>d.id===btn.dataset.id);
  saveSelection();
  if(matchMedia("(max-width:680px)").matches && $("feature").getBoundingClientRect().bottom>innerHeight){
    $("download").scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
  }
};
$("seed").onclick=e=>{if(e.target.dataset.seed){seed=e.target.dataset.seed;saveSelection()}};
function notice(msg){
  const el=$("notice");
  ($("modal").open?$("modal"):document.body).appendChild(el);
  el.textContent=msg;el.classList.add("visible");clearTimeout(time);
  time=setTimeout(()=>el.classList.remove("visible"),1750);
}
async function copy(str){
  try{await navigator.clipboard.writeText(str)}
  catch{
    const area=document.createElement("textarea");
    area.value=str;area.style.cssText="position:fixed;opacity:0;left:-5000px";
    ($("modal").open?$("modal"):document.body).appendChild(area);area.select();
    let ok=false;try{ok=document.execCommand("copy")}catch{}area.remove();
    if(!ok){window.prompt(tr("Copy this command","请手动复制命令"),str);return}
  }
  notice(tr("Command copied","命令已复制"));
}
$("copy").onclick=()=>copy($("command").textContent);
const line=str=>`<div class="line"><code>${esc(str)}</code><button class="square" aria-label="${tr(...labels.copy)}"><i>${icon("copy")}</i></button></div>`;
const h=str=>"<h3>"+str+"</h3>";
const p=str=>"<p>"+str+"</p>";
const ext=(u,l)=>`<a class="textlink" href="${u}" target="_blank" rel="noopener">${l}<i>${icon("external")}</i></a>`;
function dialog(title,body){
  $("mt").textContent=title;$("mb").innerHTML=body;
  $("modal").showModal();$("modal").scrollTop=0;
}
$("mb").onclick=e=>{const b=e.target.closest("button");if(b)copy(b.previousElementSibling.textContent)};
$("close").onclick=()=>$("modal").close();
$("modal").onclick=e=>{if(e.target===$("modal")){
 const r=$("modal").getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$("modal").close();
}};
function guide(all){
 const id=data?.id||"corel5k";
 const cmd=all?"python download.py --all":($("command").textContent||"python download.py --dataset "+id);
 dialog(all?tr("Download all datasets","下载全部数据集"):tr("Quick start","使用指南"),
   h(tr("1. Get the downloader","1. 获取下载脚本"))+
   p(tr("Extract the ZIP and open a terminal in the folder containing download.py. You only need Python 3.9 or later.","解压后，在 download.py 所在文件夹打开终端。只需 Python 3.9 或以上版本。"))+
   ext(repo+"/releases/download/datasets-v1.0/imvml-bench-cli.zip",tr("Download the script and manifest · 5.4 KiB","下载脚本和文件清单 · 5.4 KiB"))+
   h(all?tr("2. Download all 16 MAT files","2. 下载全部 16 个 MAT 文件"):tr("2. Download your selection","2. 下载所选数据"))+
   line(cmd)+p(tr("Files are verified with SHA-256. Run the command again to resume. Verified files are skipped.","脚本校验 SHA-256，重跑可续传并跳过校验通过的文件。"))+
   h(tr("Other options","其他选项"))+
   p(tr("For a single split without features, use","只获取一组划分，不下载特征"))+line("python download.py --dataset "+id+" --only index --seed "+(seed==="all"?"1":seed))+
   p(tr("For features only, add --only data. Use --list to see all options for datasets and seeds.","仅获取特征可加 --only data。使用 --list 查看数据集与种子。"))+
   h(tr("Manual downloads","手动下载"))+
   p(tr("Save the feature MAT file in data/. Extract the Index ZIP at the project root. For "+(data?.name||"Corel5k")+", save a single Index MAT file in Index/"+(data?.stem||"corel5k_six_view")+"/.","将特征 MAT 文件放到 data/。将 Index ZIP 解压到项目根目录。"+(data?.name||"Corel5k")+" 的单个划分 MAT 文件请存到 Index/"+(data?.stem||"corel5k_six_view")+"/。"))+
   ext(repo+"#readme",tr("Full documentation","完整说明"))+
   ext("https://github.com/LiyangAlbert/LGRL",tr("LGRL · ICML 2026","LGRL · ICML 2026")));
}
$("usage").onclick=$("guide").onclick=()=>guide(false);
$("all").onclick=()=>guide(true);
$("details").onclick=()=>{
 const d=data;
 dialog(d.name+" · "+tr("Dataset details","数据详情"),
  h(tr("Feature dimensions","视图维度"))+
  '<table><tbody>'+d.dimensions.map((v,i)=>`<tr><td>${esc(d.feature_names[i])}</td><td>${num(v)}</td></tr>`).join("")+"</tbody></table>"+
  h(tr("Fixed splits","固定划分"))+
  p(tr("Each seed (1, 2 or 3) defines a fixed train, validation and test split. The nominal missing rates are 50% for views and 50% for training labels. Each sample retains at least one view.","种子 1、2、3 分别对应独立的训练、验证和测试划分。视图与训练标签的目标缺失率均为 50%，每个样本至少保留一个视图。"))+
  (d.unlabeled_rows?p(tr("The original "+d.unlabeled_rows+" rows without positive labels are kept to preserve index alignment.","保留原始数据中 "+d.unlabeled_rows+" 个没有正标签的样本，确保索引与样本逐行对应。")):"")+
  h(tr("Feature file","特征文件"))+p(esc(d.data.file))+
  h("SHA-256")+'<code>'+d.data.sha256+"</code><br>"+
  ext("datasets.json",tr("All file checksums","全部文件校验值")));
};
$("license").onclick=()=>dialog(tr("Data policy","使用说明"),
  p(tr("These precomputed features and splits are provided for academic research. Each dataset remains subject to its original terms. Please cite the original dataset and any methods used.","预提取特征与划分供学术研究使用。各数据集沿用原始授权条款，请引用原始数据集及使用的方法。"))+
  p(tr("The MIT license covers the repository code only. Check with the original rights holders before redistribution or commercial use.","MIT 许可仅适用于仓库代码。再次分发或商业使用前，请向原始权利人确认授权。"))+
  ext(repo+"/blob/main/LICENSE",tr("Code license","代码许可")));
translate();
fetch("datasets.json").then(r=>{if(!r.ok)throw Error();return r.json()}).then(m=>{
 manifest=m; $("n").textContent=m.datasets.length;$("sha").href=m.base_url+"SHA256SUMS";
 locationState();$("loading").hidden=true;$("library").hidden=false;
}).catch(()=>{$("loading").innerHTML=ext(repo+"/releases/tag/datasets-v1.0",tr("Open dataset files on GitHub","在 GitHub 查看数据文件"))});
