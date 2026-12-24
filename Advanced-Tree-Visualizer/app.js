'use strict';

// ---------- Shared interface and SVG drawing ----------
const $ = (id) => document.getElementById(id);
const svgNS = 'http://www.w3.org/2000/svg';
const state = { tab: 'rb', highlight: new Set(), rb: null, avl: null, interval: null, segment: null, dsu: null, rbPlayback: null };

const descriptions = {
  rb: ['SELF-BALANCING BINARY SEARCH TREE','Red-Black Tree','A binary search tree that uses red/black colouring and rotations to keep its height logarithmic.','Search · Insert · Delete: O(log n)','Why Red-Black Trees?','Colour rules and rotations prevent the tree from becoming a long chain.'],
  avl: ['HEIGHT-BALANCED BINARY SEARCH TREE','AVL Tree','A self-balancing binary search tree that maintains a balance factor of -1, 0 or +1 at every node.','Search · Insert · Delete: O(log n)','Why AVL Trees?','AVL trees maintain strict height balance using single and double rotations after updates.'],
  interval: ['AUGMENTED, SELF-BALANCING SEARCH TREE','Interval Tree','Stores intervals and uses each subtree maximum endpoint to efficiently prune overlap searches.','Insert: O(log n) · Search: O(log n + k)','Why Interval Trees?','They are useful for finding overlapping time ranges, memory regions, bookings and geometric intervals.'],
  segment: ['RANGE QUERY DATA STRUCTURE','Segment Tree','Stores aggregate information for array segments and supports efficient range queries and point updates.','Build: O(n) · Query / Update: O(log n)','Why Segment Trees?','Each node represents an index range. This version stores range sums and updates one array position at a time.'],
  union: ['DISJOINT SET FOREST','Union-Find (DSU)','Maintains a collection of disjoint sets using parent links, path compression and union by rank.','Amortized: O(α(n))','Why Union-Find?','It efficiently tracks connected components and whether two elements belong to the same set.']
};

function setStatus(message, type='') { const el=$('status'); el.textContent=message; el.className='status-line '+type; }
function setMetrics(count, operation, result, complexity, note) {
  $('metric-count').textContent=count; $('metric-operation').textContent=operation;
  $('metric-result').textContent=result; $('metric-complexity').textContent=complexity;
  $('metric-explanation').textContent=note;
}
function setTab(tab) {
  if (tab !== 'rb') pauseRBPlayback();
  state.tab=tab;
  document.querySelectorAll('.nav-tab').forEach(b=>{const active=b.dataset.tab===tab;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));});
  document.querySelectorAll('[id^="toolbar-"]').forEach(el=>el.classList.toggle('hidden',el.id!==`toolbar-${tab}`));
  $('rb-animation-panel').classList.toggle('hidden',tab!=='rb');
  const d=descriptions[tab]; $('section-kicker').textContent=d[0]; $('section-title').textContent=d[1];
  $('section-description').textContent=d[2]; $('complexity-chip').textContent=d[3];
  $('concept-title').textContent=d[4]; $('concept-text').textContent=d[5];
  $('legend').innerHTML=tab==='rb'?'<span><i class="dot red"></i> Red node</span><span><i class="dot dark"></i> Black node</span>':
    tab==='interval'?'<span><i class="dot blue"></i> Interval node</span><span>Label below node: subtree maximum endpoint</span>':
    tab==='segment'?'<span><i class="dot green"></i> Segment sum</span><span>Label below node: covered index range</span>':
    tab==='union'?'<span><i class="dot" style="background:#a78bfa"></i> Set representative</span><span><i class="dot blue"></i> Child element</span>':'<span><i class="dot green"></i> AVL node</span><span>Label below node: node height</span>';
  $('tree-svg').innerHTML=''; $('empty-state').classList.remove('hidden');
  setStatus('Choose an operation or load the example data.');
  setMetrics('0 nodes','Waiting','Ready for input',d[3].split(' · ')[0],'No data loaded');
  if(tab==='rb') drawRB(); if(tab==='avl') drawAVL(); if(tab==='interval') drawInterval(); if(tab==='segment') drawSegment(); if(tab==='union') drawDSU();
}
document.querySelectorAll('.nav-tab').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.tab)));
function svgEl(tag,attrs={}) { const e=document.createElementNS(svgNS,tag); Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v))); return e; }
function drawTree(root, opts={}) {
  const svg=$('tree-svg'); svg.innerHTML='';
  if(!root){ $('empty-state').classList.remove('hidden'); return; }
  $('empty-state').classList.add('hidden');
  const nil=opts.nil||null, children=opts.children||((n)=>[n.left,n.right].filter(Boolean));
  const label=opts.label||((n)=>String(n.value)); const color=opts.color||(()=> '#2995e8');
  const caption=opts.caption||(()=> ''); const radius=opts.radius||25;
  const nodes=[]; let cursor=0,maxDepth=0;
  function layout(n,depth){if(!n||n===nil)return; const kids=children(n); if(kids[0])layout(kids[0],depth+1); n._x=65+cursor*92;n._y=58+depth*94;cursor++;maxDepth=Math.max(maxDepth,depth);nodes.push(n);if(kids[1])layout(kids[1],depth+1);}
  layout(root,0);
  const width=Math.max(640,cursor*92+65),height=Math.max(330,(maxDepth+1)*94+72);
  svg.setAttribute('width',width);svg.setAttribute('height',height);svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
  nodes.forEach(n=>children(n).filter(Boolean).forEach(ch=>svg.appendChild(svgEl('line',{x1:n._x,y1:n._y,x2:ch._x,y2:ch._y,class:'edge'}))));
  nodes.forEach(n=>{
    const g=svgEl('g'); const isHi=state.highlight.has(n.value) || state.highlight.has(n.low+'|'+n.high) || state.highlight.has(n.leftIndex+'|'+n.rightIndex);
    g.appendChild(svgEl('circle',{cx:n._x,cy:n._y,r:radius,fill:color(n),class:isHi?'highlight-ring':'node-ring'}));
    const t=svgEl('text',{x:n._x,y:n._y,class:'node-label'});t.textContent=label(n);g.appendChild(t);
    const cap=caption(n);if(cap){const c=svgEl('text',{x:n._x,y:n._y+radius+15,class:'node-caption'});c.textContent=cap;g.appendChild(c);}svg.appendChild(g);
  });
}
function readInt(id){const raw=$(id).value.trim();if(raw===''||!Number.isSafeInteger(Number(raw)))return null;return Number(raw);}
function reportValue(id){const v=readInt(id);if(v===null)setStatus('Enter a valid whole number.','error');return v;}

// ---------- Red-Black Tree (CLRS insertion and deletion) ----------
const RED=0, BLACK=1;
class RBNode { constructor(value,color=RED){this.value=value;this.color=color;this.left=null;this.right=null;this.parent=null;} }
class RBTree {
  constructor(){this.NIL=new RBNode(null,BLACK);this.NIL.left=this.NIL.right=this.NIL.parent=this.NIL;this.root=this.NIL;this.trace=null;}
  snapshot(){const copy=n=>n===this.NIL?null:{value:n.value,color:n.color,left:copy(n.left),right:copy(n.right)};return copy(this.root);}
  record(message){if(this.trace)this.trace.push({root:this.snapshot(),message});}
  leftRotate(x){const pivot=x.value,y=x.right;x.right=y.left;if(y.left!==this.NIL)y.left.parent=x;y.parent=x.parent;if(x.parent===this.NIL)this.root=y;else if(x===x.parent.left)x.parent.left=y;else x.parent.right=y;y.left=x;x.parent=y;this.record(`Left rotation at ${pivot}.`);}
  rightRotate(y){const pivot=y.value,x=y.left;y.left=x.right;if(x.right!==this.NIL)x.right.parent=y;x.parent=y.parent;if(y.parent===this.NIL)this.root=x;else if(y===y.parent.right)y.parent.right=x;else y.parent.left=x;x.right=y;y.parent=x;this.record(`Right rotation at ${pivot}.`);}
  insert(value){let p=this.NIL,x=this.root;while(x!==this.NIL){p=x;if(value===x.value)return false;x=value<x.value?x.left:x.right;}const z=new RBNode(value);z.left=z.right=this.NIL;z.parent=p;if(p===this.NIL)this.root=z;else if(value<p.value)p.left=z;else p.right=z;this.record(`Inserted ${value} as a RED node.`);this.insertFix(z);return true;}
  insertFix(z){while(z.parent.color===RED){if(z.parent===z.parent.parent.left){let y=z.parent.parent.right;if(y.color===RED){const parent=z.parent.value,uncle=y.value,grand=z.parent.parent.value;z.parent.color=BLACK;y.color=BLACK;z.parent.parent.color=RED;this.record(`Recolouring case: parent ${parent} and uncle ${uncle} become BLACK; grandparent ${grand} becomes RED.`);z=z.parent.parent;}else{if(z===z.parent.right){z=z.parent;this.leftRotate(z);}const parent=z.parent.value,grand=z.parent.parent.value;z.parent.color=BLACK;z.parent.parent.color=RED;this.record(`Recolouring: parent ${parent} becomes BLACK and grandparent ${grand} becomes RED.`);this.rightRotate(z.parent.parent);}}else{let y=z.parent.parent.left;if(y.color===RED){const parent=z.parent.value,uncle=y.value,grand=z.parent.parent.value;z.parent.color=BLACK;y.color=BLACK;z.parent.parent.color=RED;this.record(`Recolouring case: parent ${parent} and uncle ${uncle} become BLACK; grandparent ${grand} becomes RED.`);z=z.parent.parent;}else{if(z===z.parent.left){z=z.parent;this.rightRotate(z);}const parent=z.parent.value,grand=z.parent.parent.value;z.parent.color=BLACK;z.parent.parent.color=RED;this.record(`Recolouring: parent ${parent} becomes BLACK and grandparent ${grand} becomes RED.`);this.leftRotate(z.parent.parent);}}}this.root.color=BLACK;this.record(`Root ${this.root.value} is BLACK. Red-Black properties are restored.`);}
  minimum(x){while(x.left!==this.NIL)x=x.left;return x;}
  transplant(u,v){if(u.parent===this.NIL)this.root=v;else if(u===u.parent.left)u.parent.left=v;else u.parent.right=v;v.parent=u.parent;}
  find(value){let x=this.root;while(x!==this.NIL&&x.value!==value)x=value<x.value?x.left:x.right;return x;}
  delete(value){const z=this.find(value);if(z===this.NIL)return false;let y=z,yColor=y.color,x;if(z.left===this.NIL){x=z.right;this.transplant(z,z.right);}else if(z.right===this.NIL){x=z.left;this.transplant(z,z.left);}else{y=this.minimum(z.right);yColor=y.color;x=y.right;if(y.parent===z)x.parent=y;else{this.transplant(y,y.right);y.right=z.right;y.right.parent=y;}this.transplant(z,y);y.left=z.left;y.left.parent=y;y.color=z.color;}if(yColor===BLACK)this.deleteFix(x);return true;}
  deleteFix(x){while(x!==this.root&&x.color===BLACK){if(x===x.parent.left){let w=x.parent.right;if(w.color===RED){w.color=BLACK;x.parent.color=RED;this.leftRotate(x.parent);w=x.parent.right;}if(w.left.color===BLACK&&w.right.color===BLACK){if(w!==this.NIL)w.color=RED;x=x.parent;}else{if(w.right.color===BLACK){w.left.color=BLACK;if(w!==this.NIL)w.color=RED;this.rightRotate(w);w=x.parent.right;}w.color=x.parent.color;x.parent.color=BLACK;w.right.color=BLACK;this.leftRotate(x.parent);x=this.root;}}else{let w=x.parent.left;if(w.color===RED){w.color=BLACK;x.parent.color=RED;this.rightRotate(x.parent);w=x.parent.left;}if(w.right.color===BLACK&&w.left.color===BLACK){if(w!==this.NIL)w.color=RED;x=x.parent;}else{if(w.left.color===BLACK){w.right.color=BLACK;if(w!==this.NIL)w.color=RED;this.leftRotate(w);w=x.parent.left;}w.color=x.parent.color;x.parent.color=BLACK;w.left.color=BLACK;this.rightRotate(x.parent);x=this.root;}}}x.color=BLACK;this.NIL.color=BLACK;}
  values(){const a=[];const walk=n=>{if(n===this.NIL)return;walk(n.left);a.push(n.value);walk(n.right);};walk(this.root);return a;}
}
state.rb=new RBTree();
function drawRB(){const t=state.rb;if(t.root===t.NIL){drawTree(null);return;}drawTree(t.root,{nil:t.NIL,children:n=>[n.left===t.NIL?null:n.left,n.right===t.NIL?null:n.right],label:n=>n.value,color:n=>n.color===RED?'#ef4444':'#26364b'});setMetrics(`${t.values().length} nodes`,'Red-Black Tree',`Root: ${t.root.value}`,'O(log n)','Height remains logarithmic');}
function drawRBFrame(frame){if(!frame||!frame.root){drawTree(null);setMetrics('0 nodes','Animation','Empty tree','O(log n)','Waiting for insertion');return;}drawTree(frame.root,{label:n=>n.value,color:n=>n.color===RED?'#ef4444':'#26364b'});let count=0;const walk=n=>{if(!n)return;count++;walk(n.left);walk(n.right);};walk(frame.root);setMetrics(`${count} nodes`,'Animated insertion',frame.message,'O(log n)','Showing an actual intermediate Red-Black Tree state');}
function updateRBPlaybackControls(){const p=state.rbPlayback,loaded=!!(p&&p.frames.length);$('rb-play').disabled=!loaded||p.index>=p.frames.length-1&&p.playing;$('rb-pause').disabled=!loaded||!p.playing;$('rb-previous').disabled=!loaded||p.index<=0;$('rb-next').disabled=!loaded||p.index>=p.frames.length-1;$('rb-restart').disabled=!loaded;$('rb-step-counter').textContent=loaded?`Step ${p.index+1} of ${p.frames.length}`:'No animation loaded';}
function pauseRBPlayback(){const p=state.rbPlayback;if(p&&p.timer){clearInterval(p.timer);p.timer=null;}if(p)p.playing=false;if($('rb-play'))updateRBPlaybackControls();}
function showRBPlaybackFrame(index){const p=state.rbPlayback;if(!p)return;p.index=Math.max(0,Math.min(index,p.frames.length-1));const frame=p.frames[p.index];drawRBFrame(frame);$('rb-step-explanation').textContent=frame.message;$('status').textContent=`Animation step ${p.index+1}/${p.frames.length}: ${frame.message}`;updateRBPlaybackControls();}
function playRBPlayback(){const p=state.rbPlayback;if(!p)return;if(p.index>=p.frames.length-1)showRBPlaybackFrame(0);pauseRBPlayback();p.playing=true;const delay=Number($('rb-speed').value)||1000;p.timer=setInterval(()=>{if(p.index>=p.frames.length-1){pauseRBPlayback();return;}showRBPlaybackFrame(p.index+1);},delay);updateRBPlaybackControls();}
function buildRBAnimation(){pauseRBPlayback();const raw=$('rb-sequence').value.trim(),values=raw.split(',').map(s=>s.trim()===''?NaN:Number(s));if(!raw||values.length>25||values.some(v=>!Number.isSafeInteger(v))){setStatus('Enter 1–25 comma-separated whole numbers.','error');return;}if(new Set(values).size!==values.length){setStatus('The sequence contains duplicate values. Please use unique numbers.','error');return;}const tree=new RBTree(),frames=[{root:null,message:'Start with an empty Red-Black Tree.'}];for(const value of values){tree.trace=[];tree.insert(value);frames.push(...tree.trace.map(f=>({root:f.root,message:f.message})));}tree.trace=null;state.rb=tree;state.rbPlayback={frames,index:0,timer:null,playing:false,values};state.highlight.clear();showRBPlaybackFrame(0);setStatus(`Animation created for ${values.length} insertions and ${frames.length} teaching steps. Playback started automatically.`,'success');playRBPlayback();}
$('rb-build-animation').onclick=buildRBAnimation;
$('rb-play').onclick=playRBPlayback;
$('rb-pause').onclick=pauseRBPlayback;
$('rb-previous').onclick=()=>{pauseRBPlayback();if(state.rbPlayback)showRBPlaybackFrame(state.rbPlayback.index-1);};
$('rb-next').onclick=()=>{pauseRBPlayback();if(state.rbPlayback)showRBPlaybackFrame(state.rbPlayback.index+1);};
$('rb-restart').onclick=()=>{pauseRBPlayback();if(state.rbPlayback)showRBPlaybackFrame(0);};
$('rb-speed').onchange=()=>{if(state.rbPlayback&&state.rbPlayback.playing)playRBPlayback();};
$('rb-insert').onclick=()=>{pauseRBPlayback();state.rbPlayback=null;const v=reportValue('rb-value');if(v===null)return;if(!state.rb.insert(v)){setStatus('Duplicate values are not allowed.','error');return;}$('rb-value').value='';state.highlight=new Set([v]);setStatus(`Inserted ${v}; red-black properties restored.`,'success');drawRB();updateRBPlaybackControls();};
$('rb-delete').onclick=()=>{pauseRBPlayback();state.rbPlayback=null;const v=reportValue('rb-value');if(v===null)return;if(!state.rb.delete(v)){setStatus(`${v} was not found.`,'error');return;}$('rb-value').value='';state.highlight.clear();setStatus(`Deleted ${v}; tree rebalanced.`,'success');drawRB();updateRBPlaybackControls();};
$('rb-example').onclick=()=>{pauseRBPlayback();state.rbPlayback=null;state.rb=new RBTree();[10,20,30,15,25,5,1,40].forEach(v=>state.rb.insert(v));state.highlight.clear();setStatus('Example loaded: 8 values inserted.','success');drawRB();updateRBPlaybackControls();};
$('rb-reset').onclick=()=>{pauseRBPlayback();state.rbPlayback=null;state.rb=new RBTree();state.highlight.clear();setStatus('Red-Black Tree reset.');drawRB();updateRBPlaybackControls();};

// ---------- AVL Tree ----------
class AVLNode{constructor(value){this.value=value;this.left=null;this.right=null;this.height=1;}}
const height=n=>n?n.height:0;const balance=n=>n?height(n.left)-height(n.right):0;const fixHeight=n=>{n.height=1+Math.max(height(n.left),height(n.right));return n;};
function rotateRight(y){const x=y.left,t=x.right;x.right=y;y.left=t;fixHeight(y);return fixHeight(x);}
function rotateLeft(x){const y=x.right,t=y.left;y.left=x;x.right=t;fixHeight(x);return fixHeight(y);}
function avlBalance(n){fixHeight(n);const b=balance(n);if(b>1){if(balance(n.left)<0)n.left=rotateLeft(n.left);return rotateRight(n);}if(b< -1){if(balance(n.right)>0)n.right=rotateRight(n.right);return rotateLeft(n);}return n;}
function avlInsert(n,v){if(!n)return new AVLNode(v);if(v===n.value)return n;if(v<n.value)n.left=avlInsert(n.left,v);else n.right=avlInsert(n.right,v);return avlBalance(n);}
function avlMin(n){return n.left?avlMin(n.left):n;}
function avlDelete(n,v){if(!n)return null;if(v<n.value)n.left=avlDelete(n.left,v);else if(v>n.value)n.right=avlDelete(n.right,v);else{if(!n.left||!n.right)return n.left||n.right;const s=avlMin(n.right);n.value=s.value;n.right=avlDelete(n.right,s.value);}return avlBalance(n);}
function avlFind(n,v){while(n&&n.value!==v)n=v<n.value?n.left:n.right;return n;}
function avlCount(n){return n?1+avlCount(n.left)+avlCount(n.right):0;}
state.avl=null;
function drawAVL(){drawTree(state.avl,{label:n=>n.value,color:()=> '#168f72',caption:n=>`h=${n.height}`});setMetrics(`${avlCount(state.avl)} nodes`,'AVL Tree',state.avl?`Root: ${state.avl.value}`:'Empty','O(log n)','Balance factor is -1, 0 or +1');}
$('avl-insert').onclick=()=>{const v=reportValue('avl-value');if(v===null)return;if(avlFind(state.avl,v)){setStatus('Duplicate values are not allowed.','error');return;}state.avl=avlInsert(state.avl,v);state.highlight=new Set([v]);$('avl-value').value='';setStatus(`Inserted ${v}; AVL rotations applied where needed.`,'success');drawAVL();};
$('avl-delete').onclick=()=>{const v=reportValue('avl-value');if(v===null)return;if(!avlFind(state.avl,v)){setStatus(`${v} was not found.`,'error');return;}state.avl=avlDelete(state.avl,v);state.highlight.clear();$('avl-value').value='';setStatus(`Deleted ${v}; AVL tree rebalanced.`,'success');drawAVL();};
$('avl-example').onclick=()=>{state.avl=null;[30,20,40,10,25,35,50,5].forEach(v=>state.avl=avlInsert(state.avl,v));state.highlight.clear();setStatus('AVL example loaded.');drawAVL();};
$('avl-reset').onclick=()=>{state.avl=null;state.highlight.clear();setStatus('AVL Tree reset.');drawAVL();};

// ---------- Interval AVL Tree, augmented with max endpoint ----------
class IntervalNode{constructor(low,high){this.low=low;this.high=high;this.max=high;this.left=null;this.right=null;this.height=1;}}
const iHeight=n=>n?n.height:0;function iUpdate(n){if(!n)return n;n.height=1+Math.max(iHeight(n.left),iHeight(n.right));n.max=Math.max(n.high,n.left?n.left.max:-Infinity,n.right?n.right.max:-Infinity);return n;}
function iRotateRight(y){const x=y.left,t=x.right;x.right=y;y.left=t;iUpdate(y);return iUpdate(x);}function iRotateLeft(x){const y=x.right,t=y.left;y.left=x;x.right=t;iUpdate(x);return iUpdate(y);}
function iBalance(n){iUpdate(n);const b=iHeight(n.left)-iHeight(n.right);if(b>1){if(iHeight(n.left.left)<iHeight(n.left.right))n.left=iRotateLeft(n.left);return iRotateRight(n);}if(b< -1){if(iHeight(n.right.right)<iHeight(n.right.left))n.right=iRotateRight(n.right);return iRotateLeft(n);}return n;}
function intervalKey(n){return `${n.low}|${n.high}`;}
function iInsert(n,low,high){if(!n)return new IntervalNode(low,high);if(low<n.low||(low===n.low&&high<n.high))n.left=iInsert(n.left,low,high);else if(low!==n.low||high!==n.high)n.right=iInsert(n.right,low,high);else return n;return iBalance(n);}
function iMin(n){return n.left?iMin(n.left):n;}
function iDelete(n,low,high){if(!n)return null;if(low<n.low||(low===n.low&&high<n.high))n.left=iDelete(n.left,low,high);else if(low>n.low||(low===n.low&&high>n.high))n.right=iDelete(n.right,low,high);else{if(!n.left||!n.right)return n.left||n.right;const s=iMin(n.right);n.low=s.low;n.high=s.high;n.right=iDelete(n.right,s.low,s.high);}return iBalance(n);}
function iSearch(n,low,high,out=[]){if(!n)return out;if(n.low<=high&&n.high>=low)out.push(n);if(n.left&&n.left.max>=low)iSearch(n.left,low,high,out);if(n.right&&n.low<=high)iSearch(n.right,low,high,out);return out;}
function iCount(n){return n?1+iCount(n.left)+iCount(n.right):0;}
state.interval=null;
function drawInterval(){drawTree(state.interval,{label:n=>`[${n.low},${n.high}]`,color:()=> '#287fca',caption:n=>`max=${n.max}`,radius:31});setMetrics(`${iCount(state.interval)} intervals`,'Interval Tree',state.interval?`Root max: ${state.interval.max}`:'Empty','O(log n) insert','AVL-balanced; augmented with max endpoint');}
$('int-insert').onclick=()=>{const l=readInt('int-low'),h=readInt('int-high');if(l===null||h===null){setStatus('Enter integer start and end values.','error');return;}if(l>h){setStatus('Start must be less than or equal to end.','error');return;}const before=iCount(state.interval);state.interval=iInsert(state.interval,l,h);if(iCount(state.interval)===before){setStatus('This interval already exists.','error');return;}state.highlight=new Set([`${l}|${h}`]);$('int-low').value='';$('int-high').value='';setStatus(`Inserted interval [${l}, ${h}].`,'success');drawInterval();};
$('int-search').onclick=()=>{const l=readInt('int-query-low'),h=readInt('int-query-high');if(l===null||h===null||l>h){setStatus('Enter a valid search range (start ≤ end).','error');return;}const hits=iSearch(state.interval,l,h);state.highlight=new Set(hits.map(intervalKey));setStatus(hits.length?`Found ${hits.length} overlap(s): ${hits.map(n=>`[${n.low}, ${n.high}]`).join(', ')}`:'No overlapping intervals found.',hits.length?'success':'');drawInterval();};
$('int-example').onclick=()=>{state.interval=null;[[15,20],[10,30],[17,19],[5,20],[12,15],[30,40]].forEach(([l,h])=>state.interval=iInsert(state.interval,l,h));state.highlight.clear();setStatus('Example loaded. Search [14, 16] to see overlapping intervals.','success');$('int-query-low').value=14;$('int-query-high').value=16;drawInterval();};
$('int-reset').onclick=()=>{state.interval=null;state.highlight.clear();setStatus('Interval Tree reset.');drawInterval();};

// ---------- Segment Tree: range sum and point update ----------
class SegmentNode{constructor(left,right,sum){this.leftIndex=left;this.rightIndex=right;this.sum=sum;this.left=null;this.right=null;}}
function buildSegment(a,l,r){if(l===r)return new SegmentNode(l,r,a[l]);const m=(l+r)>>1,n=new SegmentNode(l,r,0);n.left=buildSegment(a,l,m);n.right=buildSegment(a,m+1,r);n.sum=n.left.sum+n.right.sum;return n;}
function querySegment(n,l,r,used=[]){if(!n||r<n.leftIndex||l>n.rightIndex)return 0;if(l<=n.leftIndex&&n.rightIndex<=r){used.push(n);return n.sum;}return querySegment(n.left,l,r,used)+querySegment(n.right,l,r,used);}
function updateSegment(n,index,value){if(n.leftIndex===n.rightIndex){n.sum=value;return;}if(index<=n.left.rightIndex)updateSegment(n.left,index,value);else updateSegment(n.right,index,value);n.sum=n.left.sum+n.right.sum;}
function segmentCount(n){return n?1+segmentCount(n.left)+segmentCount(n.right):0;}
state.segment={array:[],root:null};
function drawSegment(){drawTree(state.segment.root,{label:n=>String(n.sum),color:()=> '#138b69',caption:n=>`[${n.leftIndex},${n.rightIndex}]`,radius:27});setMetrics(`${state.segment.array.length} array items`, 'Segment Tree',state.segment.root?`Total sum: ${state.segment.root.sum}`:'Empty','O(log n) query/update',`${segmentCount(state.segment.root)} tree nodes`);}
$('seg-build').onclick=()=>{const raw=$('seg-array').value.trim();const a=raw.split(',').map(s=>s.trim()===''?NaN:Number(s));if(!raw||a.length>32||a.some(v=>!Number.isFinite(v))){setStatus('Enter 1–32 comma-separated numbers.','error');return;}state.segment={array:a,root:buildSegment(a,0,a.length-1)};state.highlight.clear();setStatus(`Built Segment Tree for ${a.length} values.`,'success');drawSegment();};
$('seg-query').onclick=()=>{if(!state.segment.root){setStatus('Build the Segment Tree first.','error');return;}const l=readInt('seg-left'),r=readInt('seg-right');if(l===null||r===null||l<0||r>=state.segment.array.length||l>r){setStatus('Enter a valid inclusive index range.','error');return;}const used=[],sum=querySegment(state.segment.root,l,r,used);state.highlight=new Set(used.map(n=>`${n.leftIndex}|${n.rightIndex}`));setStatus(`Sum of indexes ${l} through ${r} = ${sum}.`,'success');drawSegment();};
$('seg-update').onclick=()=>{if(!state.segment.root){setStatus('Build the Segment Tree first.','error');return;}const i=readInt('seg-index'),vraw=$('seg-value').value.trim(),v=Number(vraw);if(i===null||vraw===''||!Number.isFinite(v)||i<0||i>=state.segment.array.length){setStatus('Enter a valid index and numeric value.','error');return;}state.segment.array[i]=v;updateSegment(state.segment.root,i,v);state.highlight.clear();setStatus(`Updated index ${i} to ${v}.`,'success');drawSegment();};
$('seg-example').onclick=()=>{$('seg-array').value='1, 3, 5, 7, 9, 11';state.segment.array=[1,3,5,7,9,11];state.segment.root=buildSegment(state.segment.array,0,5);$('seg-left').value=1;$('seg-right').value=3;state.highlight.clear();setStatus('Example loaded. Query indexes 1 to 3; expected sum is 15.','success');drawSegment();};
$('seg-reset').onclick=()=>{state.segment={array:[],root:null};state.highlight.clear();setStatus('Segment Tree reset.');drawSegment();};

// ---------- Disjoint Set Union ----------
class DSU{constructor(items){this.items=items;this.parent=items.map((_,i)=>i);this.rank=items.map(()=>0);}find(i){if(this.parent[i]!==i)this.parent[i]=this.find(this.parent[i]);return this.parent[i];}union(a,b){let x=this.find(a),y=this.find(b);if(x===y)return false;if(this.rank[x]<this.rank[y])[x,y]=[y,x];this.parent[y]=x;if(this.rank[x]===this.rank[y])this.rank[x]++;return true;}reset(){this.parent=this.items.map((_,i)=>i);this.rank=this.items.map(()=>0);}}
state.dsu=null;
function drawDSU(){
  const svg=$('tree-svg');svg.innerHTML='';const d=state.dsu;
  if(!d){$('empty-state').classList.remove('hidden');setMetrics('0 elements','Union-Find','No sets','O(α(n))','Create a set first');return;}
  $('empty-state').classList.add('hidden');
  const children=new Map();
  for(let i=0;i<d.items.length;i++){const p=d.parent[i];if(p!==i){if(!children.has(p))children.set(p,[]);children.get(p).push(i);}}
  const roots=d.items.map((_,i)=>i).filter(i=>d.parent[i]===i);
  const positions=new Map();let groupX=45,maxDepth=0;
  function widthOf(i){const kids=children.get(i)||[];if(!kids.length)return 1;return kids.reduce((sum,k)=>sum+widthOf(k),0);}
  function place(i,depth,left){const kids=children.get(i)||[];maxDepth=Math.max(maxDepth,depth);if(!kids.length){const x=left+42;positions.set(i,{x,y:55+depth*92});return 1;}let cursor=left;let childCenters=[];for(const k of kids){const w=widthOf(k);place(k,depth+1,cursor);const descendantLeaves=[];function collect(j){const js=children.get(j)||[];if(!js.length)descendantLeaves.push(positions.get(j).x);else js.forEach(collect);}collect(k);childCenters.push((Math.min(...descendantLeaves)+Math.max(...descendantLeaves))/2);cursor+=w*84;}const x=(Math.min(...childCenters)+Math.max(...childCenters))/2;positions.set(i,{x,y:55+depth*92});return cursor-left;}
  for(const root of roots){const w=widthOf(root);place(root,0,groupX);groupX+=w*84+55;}
  const width=Math.max(640,groupX),height=Math.max(320,(maxDepth+1)*92+70);svg.setAttribute('width',width);svg.setAttribute('height',height);svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
  for(let i=0;i<d.items.length;i++){if(d.parent[i]!==i){const a=positions.get(d.parent[i]),b=positions.get(i);svg.appendChild(svgEl('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,class:'edge'}));}}
  for(let i=0;i<d.items.length;i++){const p=positions.get(i),isRoot=d.parent[i]===i;const g=svgEl('g');g.appendChild(svgEl('circle',{cx:p.x,cy:p.y,r:24,fill:isRoot?'#8056c9':'#287fca',class:state.highlight.has(d.items[i])?'highlight-ring':'node-ring'}));const t=svgEl('text',{x:p.x,y:p.y,class:'node-label'});t.textContent=String(d.items[i]);g.appendChild(t);const c=svgEl('text',{x:p.x,y:p.y+39,class:'node-caption'});c.textContent=isRoot?`root · rank ${d.rank[i]}`:`parent ${d.items[d.parent[i]]}`;g.appendChild(c);svg.appendChild(g);}
  const count=roots.length;setMetrics(`${d.items.length} elements`,'Disjoint Set Union',`${count} disjoint set(s)`,'O(α(n)) amortized','Path compression + union by rank');
}
$('uf-create').onclick=()=>{const raw=$('uf-elements').value.trim(),items=raw.split(',').map(s=>s.trim()===''?NaN:Number(s));if(!raw||items.length>30||items.some(v=>!Number.isSafeInteger(v))||new Set(items).size!==items.length){setStatus('Enter 1–30 unique whole-number elements.','error');return;}state.dsu=new DSU(items);state.highlight.clear();setStatus(`Created ${items.length} separate sets.`,'success');drawDSU();};
function getDSUIndices(){if(!state.dsu){setStatus('Create the sets first.','error');return null;}const a=readInt('uf-a'),b=readInt('uf-b');if(a===null||b===null){setStatus('Enter both elements.','error');return null;}const i=state.dsu.items.indexOf(a),j=state.dsu.items.indexOf(b);if(i<0||j<0){setStatus('Both values must exist in the created sets.','error');return null;}return [i,j];}
$('uf-union').onclick=()=>{const pair=getDSUIndices();if(!pair)return;const [a,b]=pair,merged=state.dsu.union(a,b);state.highlight=new Set([state.dsu.items[state.dsu.find(a)],state.dsu.items[state.dsu.find(b)]]);setStatus(merged?`Merged the sets containing ${state.dsu.items[a]} and ${state.dsu.items[b]}.`:'These elements are already in the same set.', 'success');drawDSU();};
$('uf-find').onclick=()=>{const pair=getDSUIndices();if(!pair)return;const [a,b]=pair,ra=state.dsu.find(a),rb=state.dsu.find(b);state.highlight=new Set([state.dsu.items[ra],state.dsu.items[rb]]);setStatus(`${state.dsu.items[a]} has representative ${state.dsu.items[ra]}; ${state.dsu.items[b]} has representative ${state.dsu.items[rb]}. ${ra===rb?'They are connected.':'They are not connected.'}`,'success');drawDSU();};
$('uf-example').onclick=()=>{state.dsu=new DSU([0,1,2,3,4,5,6]);state.dsu.union(0,1);state.dsu.union(2,3);state.dsu.union(0,2);$('uf-elements').value='0, 1, 2, 3, 4, 5, 6';$('uf-a').value=0;$('uf-b').value=3;state.highlight.clear();setStatus('Example loaded: {0,1,2,3}, {4}, {5}, {6}.','success');drawDSU();};
$('uf-reset').onclick=()=>{if(!state.dsu){setStatus('Create the sets first.','error');return;}state.dsu.reset();state.highlight.clear();setStatus('Every element is now in its own set.','success');drawDSU();};

// Start with a populated Red-Black Tree so the first screen is not empty.
$('rb-example').click();
