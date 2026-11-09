
/* ===== Ảnh: sửa đường dẫn tại các mảng dưới đây ===== */
const STATS=[['14,820','','Kỹ sư theo học'],['4.9','/5.0','1,420 đánh giá'],['12','','Khóa học • 180+ bài Lab']];
const FEATS=[['movie','Video VOD chuẩn Studio','Học mọi lúc với bài giảng chất lượng Studio.'],['science','180+ bài Lab thực hành','Transaction phân tán, Saga Orchestration, Outbox Pattern.'],['verified','Chứng chỉ số Ed25519','Cấp chứng chỉ số bất biến, xác minh trực tuyến.']];
const CERTS=[['Microservices','Kiến Trúc Microservices Chịu Tải Cao','https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Certificate-Micro.png'],
            ['Kafka Streaming','Kafka & Event-Driven Architecture','https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Certificate-Kafka.png'],
            ['Cloud Native','Kubernetes & Istio Service Mesh','https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Certificate-Clound.png']];
const INSTR={nam:['TS. Nguyễn Hoàng Nam','Kiến trúc sư trưởng','Microservices • DDD • PostgreSQL','https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Man-1.png'],
            duc:['ThS. Trần Minh Đức','Giảng viên chuyên môn','Observability • Kubernetes • CI/CD','https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Man-2.png'],
            thanh:['KS. Đinh Thị Nguyệt Thanh','Giảng viên chuyên môn','Kafka • Event Sourcing • Clean Architecture','https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Women-2.png'],
            bao:['KS. Lê Quốc Bảo','Giảng viên chuyên môn','API Security • gRPC & REST','https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Man-3.png']};
const REVIEWS=[['Trương Ngọc Ánh','"Trong suốt khóa học, anh Huy và anh Min luôn hỗ trợ tụi em rất tận tình, sửa bài cực kỳ có tâm. Đặc biệt là anh Huy thường xuyên chỉ ra những lỗi dễ mắc, giúp tụi em biết cách tránh nhằm đạt điểm oan. Giờ học của anh Huy rất cuốn vì anh giảng dễ hiểu, truyền đạt gần gũi. Với hai kỹ năng em thấy khó nhất là writing và speaking, anh luôn feedback chi tiết, góp ý rõ ràng và khích lệ tụi em nên em hiểu rõ điểm mạnh, điểm yếu của mình để cải thiện dần. Tài liệu của khóa học rất đa dạng, sát với đề thi thật. Sau khóa này, em thay đổi nhiều về cách tiếp cận writing và speaking. Quan trọng nhất là em không còn thấy sợ hay áp lực mỗi lần viết hoặc nói nữa. Nhờ vậy mà điểm thi thật cũng xứng đáng với mục tiêu em đặt ra. Cảm ơn anh Huy, anh Min, các thầy cô và trung tâm đã đồng hành và giúp em đạt được band 8.0 ạ"','https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/student-1.png','4.9'],
              ['Nguyễn Minh Khang','"Khóa Microservices giúp mình hiểu cách chia hệ thống thành các service có ranh giới rõ ràng, thay vì chỉ tách nhỏ theo cảm tính. Phần thực hành với Docker, API Gateway và Kafka rất sát thực tế; mình đặc biệt thích bài toán Saga vì thấy rõ cách xử lý giao dịch phân tán và lỗi giữa các dịch vụ. Sau khóa học, mình tự tin hơn khi thiết kế và theo dõi một hệ thống nhiều service. Bài giảng dễ hiểu, bài tập có hướng dẫn và giảng viên hỗ trợ rất nhiệt tình."','https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/student-2.png','5.0'],
              ['Nguyễn Lê Bình An','"Trước đây mình thường lúng túng khi xác định ranh giới giữa các service và chọn cách để chúng giao tiếp với nhau. Khóa học giải thích từng bước qua ví dụ thực tế, từ thiết kế API đến xử lý lỗi và đảm bảo dữ liệu nhất quán trong hệ thống phân tán. Phần thực hành giúp mình hiểu rõ hơn cách áp dụng các pattern như Saga, thay vì chỉ nhớ lý thuyết. Mình đã tự tin hơn khi bắt đầu thiết kế một hệ thống Microservices có thể mở rộng và dễ bảo trì."','https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/student-3.png','4.8']];

/* ===== Bộ ảnh trực tuyến chất lượng cao cho các khóa học ===== */
const COURSE_IMAGES = {
  'c-01': 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&auto=format&fit=crop&q=80',
  'c-02': 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80',
  'c-03': 'https://images.unsplash.com/photo-1618401471353-b98aedd04e11?w=800&auto=format&fit=crop&q=80',
  'c-04': 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=800&auto=format&fit=crop&q=80',
  'c-05': 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&auto=format&fit=crop&q=80',
  'c-06': 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=800&auto=format&fit=crop&q=80',
  'c-07': 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=800&auto=format&fit=crop&q=80',
  'c-08': 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80',
  'c-09': 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80',
  'c-10': 'https://images.unsplash.com/photo-1618401471353-b98aedd04e11?w=800&auto=format&fit=crop&q=80',
  'c-11': 'https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=800&auto=format&fit=crop&q=80',
  'c-12': 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80'
};

/* ===== Dataset khóa học (c: category, d: difficulty, h: hours, i: instructor, p: price) ===== */
const C=(id,title,desc,c,cl,d,h,i,r,rv,en,p)=>({
  id,
  title,
  desc,
  c,
  cl,
  d,
  h,
  i,
  r,
  rv,
  en,
  p,
  img: COURSE_IMAGES[id] || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80'
});

const courseDataset=[
C('c-01','Thiết Kế Kiến Trúc Microservices Chịu Tải Cao (High-Throughput)','Transaction phân tán, Saga Orchestration, Outbox Pattern và Event-Driven với Apache Kafka.','microservices','MICROSERVICES','advanced',48,'nam',4.9,1420,14820,2490000),
C('c-02','Distributed Tracing & Observability với OpenTelemetry & Grafana','Truy vết lỗi vi mô qua hàng chục microservice với W3C TraceContext, Prometheus và Loki.','cloud','OBSERVABILITY','advanced',32,'duc',4.8,820,8210,1890000),
C('c-03','Nhập Môn Apache Kafka & Event-Driven Architecture Cơ Bản','Hiểu rõ Partition, Offset, Consumer Group và cơ chế Guaranteed Delivery At-Least-Once.','events','KAFKA STREAMING','beginner',12,'thanh',4.9,2150,21500,0),
C('c-04','Quản Trị Transaction Phân Tán với Saga & Outbox Pattern','Giải quyết triệt để vấn đề mất tính toàn vẹn dữ liệu trong giao dịch đa dịch vụ ngân hàng.','database','DISTRIBUTED TX','advanced',40,'nam',5.0,940,9450,2790000),
C('c-05','Bảo Mật Hệ Thống Phân Tán: OAuth2, OIDC & Zero-Trust Architecture','Thiết kế API Gateway bảo mật, JWT Token Rotation, Redis Blacklist và mã hóa nội bộ mTLS.','security','API SECURITY','advanced',28,'bao',4.8,630,6320,2190000),
C('c-06','Triển Khai Hạ Tầng Microservices với Kubernetes & Istio Service Mesh','Quản lý lưu lượng mạng, Circuit Breaking, Rate Limiting và Blue-Green Deployment thực chiến.','cloud','KUBERNETES','advanced',45,'duc',4.9,1120,11200,2990000),
C('c-07','Tối Ưu Hóa Hiệu Năng CSDL PostgreSQL ở Quy Mô Hàng Triệu Bản Ghi','Indexing thông minh, Partitioning bảng, Connection Pooling và Read-Write Replica tối ưu.','database','POSTGRES INTERNALS','intermediate',24,'nam',4.7,790,7890,1590000),
C('c-08','Thiết Kế RESTful & gRPC High-Performance API cho Người Mới Bắt Đầu','Chuẩn hóa thiết kế API hợp đồng, Protocol Buffers, tối ưu serialize và xử lý RFC 7807.','security','GRPC & REST','beginner',14,'bao',4.8,1670,16700,0),
C('c-09','Event Sourcing & CQRS Thực Chiến với Axon Framework & Kafka','Lưu trữ biến cố bất biến (Append-Only Log), Replay State và tối ưu hóa mô hình đọc ghi tách biệt.','events','EVENT SOURCING','advanced',36,'thanh',4.9,540,5420,2690000),
C('c-10','CI/CD Pipeline Tự Động Hóa Cho Hệ Thống Microservices','Xây dựng đường ống kiểm thử tự động, quét lỗ hổng bảo mật và triển khai liên tục qua ArgoCD.','cloud','DEVOPS CI/CD','intermediate',20,'duc',4.7,890,8900,1390000),
C('c-11','Nền Tảng Thiết Kế Hướng Miền (Domain-Driven Design - DDD)','Khái niệm Ubiquitous Language, Bounded Context, Aggregates và phân rã hệ thống lớn mạch lạc.','microservices','DOMAIN DRIVEN','beginner',10,'nam',4.9,2540,25400,0),
C('c-12','Clean Architecture & Modular Monolith Transition Strategy','Phương pháp tái cấu trúc ứng dụng Monolith sang kiến trúc module độc lập trước khi tách Service.','microservices','CLEAN ARCHITECTURE','intermediate',18,'thanh',4.8,910,9150,1790000)];

const DIFF={advanced:'Chuyên sâu',intermediate:'Trung cấp',beginner:'Nền tảng'};
const money=n=>n?n.toLocaleString('en-US')+' đ':'MIỄN PHÍ';
const durCat=h=>h<15?'short':h<=35?'medium':'long';
const $=id=>document.getElementById(id);

function toast(t){
  if(window.showToast) {
    window.showToast('Thông báo', t, 'info');
    return;
  }
  const e=$('toast');
  if(e) {
    e.textContent=t;
    e.classList.remove('hidden');
    setTimeout(()=>e.classList.add('hidden'),2500);
  }
}

/* ===== Chuyển view Trang chủ / Khóa học ===== */
function route(){
  const h=location.hash||'#trang-chu';
  const courses=h==='#khoa-hoc'||h==='#danh-sach';
  if(h==='#lien-he'){
    const contactEl=$('lien-he');
    if(contactEl) contactEl.scrollIntoView({behavior:'smooth'});
    document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav==='contact'));
    return;
  }
  const vHome=$('view-home');
  const vCourses=$('view-courses');
  if(vHome && vCourses) {
    vHome.classList.toggle('on',!courses);
    vCourses.classList.toggle('on',courses);
  }
  document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===(courses?'courses':'home')));
  window.scrollTo({top:0});
  if(h==='#danh-sach')setTimeout(()=>{ const el=$('danh-sach'); if(el) el.scrollIntoView(); },0);
}
addEventListener('hashchange',route);
window.route = route;

function scrollToSearch(){
  const isCourses=$('view-courses') && $('view-courses').classList.contains('on');
  if(!isCourses){
    location.hash='#danh-sach';
  } else {
    const ds = $('danh-sach');
    if (ds) ds.scrollIntoView({behavior:'smooth'});
  }
  setTimeout(()=>{
    const q=$('q');
    if(q){
      q.focus();
      q.parentElement.classList.add('ring-4','ring-brand-200','border-brand-500');
      setTimeout(()=>q.parentElement.classList.remove('ring-4','ring-brand-200','border-brand-500'),1500);
    }
  },350);
}

/* ===== Render các khối tĩnh ===== */
function renderStatic(){
  const statGrid = $('statGrid');
  if(statGrid) statGrid.innerHTML=STATS.map(s=>`<div class="relative overflow-hidden bg-teal-soft rounded-2xl p-8"><span class="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-white/50"></span><div class="relative"><div class="text-6xl sm:text-7xl font-extrabold text-brand-500 leading-none">${s[0]}<span class="text-3xl sm:text-4xl">${s[1]||'+'}</span></div><div class="mt-4 text-lg sm:text-xl font-bold text-teal-ink">${s[2]}</div></div></div>`).join('');
  
  const featList = $('featList');
  if(featList) featList.innerHTML=FEATS.map(f=>`<div class="flex items-center gap-3.5 bg-[#F6F8FB] rounded-xl p-3.5"><span class="w-10 h-10 rounded-lg bg-brand-50 text-brand-500 flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-xl">${f[0]}</span></span><div><div class="text-sm sm:text-base font-bold text-navy-900">${f[1]}</div><div class="text-xs sm:text-sm text-[#6E6E7A] mt-0.5">${f[2]}</div></div></div>`).join('');
  
  const certGrid = $('certGrid');
  if(certGrid) certGrid.innerHTML=CERTS.map(c=>`<a href="/certificate-verify" class="card"><div class="ph aspect-[16/10]"><img src="${c[2]}" alt="" /></div><div class="p-5 space-y-2"><div class="flex items-center justify-between"><span class="badge badge-red text-xs font-bold">${c[0]}</span><span class="material-symbols-outlined text-green-600 text-lg">verified</span></div><div class="text-base font-bold text-navy-900">${c[1]}</div><div class="text-xs text-[#6E6E7A]">Cấp bởi BrainZone • Xác minh trực tuyến</div></div></a>`).join('');
  
  const instGrid = $('instGrid');
  if(instGrid) instGrid.innerHTML=Object.values(INSTR).map(t=>`<div class="card"><div class="ph aspect-[4/5]"><img src="${t[3]}" alt="${t[0]}" /></div><div class="p-4 space-y-1"><div class="text-sm sm:text-base font-bold text-navy-900">${t[0]}</div><div class="text-xs sm:text-sm font-semibold text-brand-500">${t[1]}</div><div class="text-xs text-[#6E6E7A]">${t[2]}</div></div></div>`).join('');
  
  const slides = $('slides');
  if(slides) slides.innerHTML=REVIEWS.map((r,i)=>`<div class="slide ${i?'':'on'} bg-teal-soft rounded-3xl p-8 sm:p-14 md:grid-cols-[1fr_240px] gap-8 items-center mx-4"><div><div class="text-7xl leading-none text-teal-ink/30 font-serif h-10">“</div><div class="text-xl sm:text-2xl font-extrabold text-teal-ink"><span class="uline">${r[0]}</span></div><p class="mt-4 text-sm sm:text-base leading-relaxed text-[#3F3F49]">${r[1]}</p></div><div class="relative mx-auto"><div class="ph w-48 h-48 sm:w-56 sm:h-56 rounded-full border-4 border-white"><img src="${r[2]}" alt="" /></div><div class="absolute -bottom-1 -right-1 w-18 h-18 rounded-full bg-brand-500 text-white flex flex-col items-center justify-center shadow-lg p-2"><b class="text-xl leading-none">${r[3]}</b><span class="text-[9px] font-bold mt-0.5">ĐÁNH GIÁ</span></div></div></div>`).join('');
  
  const dots = $('dots');
  if(dots) dots.innerHTML=REVIEWS.map((_,i)=>`<button onclick="showSlide(${i})" class="dot w-2 h-2 rounded-full ${i?'bg-slate-300':'bg-brand-500'}"></button>`).join('');
  
  fixImgs();
}

let cur=0;
function showSlide(i){
  cur=(i+REVIEWS.length)%REVIEWS.length;
  document.querySelectorAll('.slide').forEach((s,k)=>s.classList.toggle('on',k===cur));
  document.querySelectorAll('.dot').forEach((d,k)=>{
    d.classList.toggle('bg-brand-500',k===cur);
    d.classList.toggle('bg-slate-300',k!==cur);
  });
}
const goSlide=n=>showSlide(cur+n);
setInterval(()=>{
  const vh = $('view-home');
  if(vh && vh.classList.contains('on')) goSlide(1);
},7000);

/* ===== Catalog: lọc, sắp xếp, phân trang ===== */
let catalogPage=1,filtered=[...courseDataset];const PER=6;
function quickSearch(k){
  const q = $('q');
  if(q) q.value=k;
  catalogPage=1;
  applyFilters();
}

function setLayout(list){
  const grid = $('courseGrid');
  if(grid) grid.classList.toggle('list',list);
  const vL = $('vList');
  const vG = $('vGrid');
  if(vL) vL.className='w-10 h-10 rounded-xl flex items-center justify-center transition-colors shadow-xs '+(list?'bg-brand-500 text-white':'text-[#6E6E7A] hover:bg-slate-100');
  if(vG) vG.className='w-10 h-10 rounded-xl flex items-center justify-center transition-colors shadow-xs '+(list?'text-[#6E6E7A] hover:bg-slate-100':'bg-brand-500 text-white');
}

function resetFilters(){
  const q = $('q');
  if(q) q.value='';
  ['fCat','fDiff','fDur','fInst','fPrice'].forEach(i=>{
    const el = $(i);
    if(el) el.value='all';
  });
  const fSort = $('fSort');
  if(fSort) fSort.value='rating';
  catalogPage=1;
  const netErr = $('netErr');
  if(netErr) netErr.classList.add('hidden');
  applyFilters();
  toast('Đã đặt lại bộ lọc');
}

function applyFilters(){
  const qEl = $('q');
  const q = qEl ? qEl.value.toLowerCase().trim() : '';
  const f = {
    c: $('fCat') ? $('fCat').value : 'all',
    d: $('fDiff') ? $('fDiff').value : 'all',
    h: $('fDur') ? $('fDur').value : 'all',
    i: $('fInst') ? $('fInst').value : 'all',
    p: $('fPrice') ? $('fPrice').value : 'all'
  };
  const s = $('fSort') ? $('fSort').value : 'rating';
  
  filtered=courseDataset.filter(c=>(f.c==='all'||c.c===f.c)&&(f.d==='all'||c.d===f.d)&&(f.h==='all'||durCat(c.h)===f.h)&&(f.i==='all'||c.i===f.i)&&(f.p==='all'||(f.p==='free')===(c.p===0))&&(!q||[c.title,c.desc,INSTR[c.i][0],c.cl].some(t=>t.toLowerCase().includes(q))));
  const sorts={rating:(a,b)=>b.r-a.r||b.rv-a.rv,newest:(a,b)=>b.id.localeCompare(a.id),popular:(a,b)=>b.en-a.en,price_asc:(a,b)=>a.p-b.p,price_desc:(a,b)=>b.p-a.p};
  filtered.sort(sorts[s]);
  render();
}

function render(){
  const n=filtered.length,pages=Math.ceil(n/PER)||1;catalogPage=Math.min(Math.max(1,catalogPage),pages);
  const empty = $('empty');
  const grid = $('courseGrid');
  const pager = $('pager');
  if(empty) empty.classList.toggle('hidden',n>0);
  if(grid) grid.classList.toggle('hidden',n===0);
  if(pager) pager.classList.toggle('hidden',n===0);
  
  const a=(catalogPage-1)*PER,b=Math.min(a+PER,n);
  const summary = $('summary');
  if(summary) summary.innerHTML=n?`Hiển thị ${a+1} - ${b} trong tổng số ${n} khóa học phù hợp`:'Tìm thấy 0 khóa học phù hợp';
  
  if(grid) {
    grid.innerHTML=filtered.slice(a,b).map(c=>`<article class="card"><div class="ph aspect-video"><img src="${c.img}" alt="${c.title}" /><span class="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-white text-xs sm:text-sm font-extrabold text-brand-500 shadow-sm">${DIFF[c.d]}</span><button onclick="this.firstElementChild.classList.toggle('text-brand-500')" class="absolute top-3 right-3 w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center hover:scale-105 transition-transform"><span class="material-symbols-outlined text-[#6E6E7A]" style="font-size:20px">favorite</span></button></div><div class="p-6 flex-1 flex flex-col gap-3"><div class="text-xs sm:text-sm font-extrabold text-brand-500 uppercase tracking-wider">${c.cl}</div><h3 class="text-lg sm:text-xl font-bold text-navy-900 leading-snug line-clamp-2"><a href="/course-detail" class="hover:text-brand-500">${c.title}</a></h3><p class="text-sm sm:text-base text-[#6E6E7A] line-clamp-2 leading-relaxed">${c.desc}</p><div class="flex items-center gap-2.5 text-sm sm:text-base text-[#17171C]"><span class="inst-avatar ph w-7 h-7 sm:w-8 sm:h-8 rounded-full shrink-0"><img src="${INSTR[c.i][3]}" alt="" /></span><span class="font-semibold">${INSTR[c.i][0]}</span></div><div class="flex items-center gap-4 text-sm sm:text-base text-[#6E6E7A] font-medium"><span class="flex items-center gap-1.5"><span class="material-symbols-outlined text-lg sm:text-xl">schedule</span>${c.h} giờ</span><span class="flex items-center gap-1.5"><span class="material-symbols-outlined text-amber-500 text-lg sm:text-xl">star</span>${c.r.toFixed(1)} (${c.rv.toLocaleString()})</span></div><div class="mt-auto pt-4 border-t border-[#ECECF1] flex items-center justify-between"><span class="text-xl sm:text-2xl font-black font-mono ${c.p?'text-navy-900':'text-green-600'}">${money(c.p)}</span><a href="/course-detail" class="w-11 h-11 rounded-xl bg-brand-50 text-brand-500 hover:bg-brand-500 hover:text-white flex items-center justify-center transition-colors shadow-xs"><span class="material-symbols-outlined text-xl">arrow_forward</span></a></div></div></article>`).join('');
  }
  
  const go=p=>`catalogPage=${p};render();const ds=$('danh-sach');if(ds)ds.scrollIntoView({behavior:'smooth'})`;
  let nums='';for(let i=1;i<=pages;i++)nums+=`<button class="pg ${i===catalogPage?'on':''}" onclick="${go(i)}">${i}</button>`;
  if(pager) {
    pager.innerHTML=`<div class="text-sm sm:text-base font-medium text-[#6E6E7A]">Trang ${catalogPage} / ${pages} • ${n} khóa học</div><div class="flex items-center gap-2"><button class="pg" ${catalogPage===1?'disabled style="opacity:.4"':''} onclick="${go(catalogPage-1)}">‹</button>${nums}<button class="pg" ${catalogPage===pages?'disabled style="opacity:.4"':''} onclick="${go(catalogPage+1)}">›</button></div>`;
  }
  fixImgs();
}

function simulateNetworkError(){
  const netErr = $('netErr');
  const grid = $('courseGrid');
  const pager = $('pager');
  if(netErr) netErr.classList.remove('hidden');
  if(grid) grid.classList.add('hidden');
  if(pager) pager.classList.add('hidden');
  toast('Mô phỏng: Course Service không phản hồi sau 5 giây.');
}

function retryConnection(){
  const netErr = $('netErr');
  if(netErr) netErr.classList.add('hidden');
  toast('Đã kết nối lại');
  applyFilters();
}

/* Xử lý ảnh: Không bao giờ ẩn mất ảnh, gán ảnh fallback nếu lỗi */
function fixImgs(){
  document.querySelectorAll('img').forEach(im=>{
    im.onerror = function() {
      if (this.src !== 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80') {
        this.src = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80';
      }
    };
  });
}

// Gắn toàn bộ hàm vào window cho React components & inline events
window.renderStatic = renderStatic;
window.applyFilters = applyFilters;
window.render = render;
window.fixImgs = fixImgs;
window.showSlide = showSlide;
window.goSlide = goSlide;
window.scrollToSearch = scrollToSearch;
window.quickSearch = quickSearch;
window.setLayout = setLayout;
window.resetFilters = resetFilters;
window.simulateNetworkError = simulateNetworkError;
window.retryConnection = retryConnection;

renderStatic();
applyFilters();
route();
fixImgs();
